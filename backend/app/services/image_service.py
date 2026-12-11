"""Validate, re-encode, store and authorize access to hazard photos."""
import io
import logging
import os
import re
import struct
from pathlib import Path
from uuid import uuid4
import warnings

from fastapi import HTTPException
from fastapi.responses import FileResponse
from PIL import Image, ImageOps, UnidentifiedImageError
from sqlalchemy import select

from app.core.config import settings
from app.models import ReportImage
from app.services import hazard_service as hazards

logger = logging.getLogger(__name__)
FORMATS = {'.jpg': ('JPEG', 'image/jpeg', '.jpg'), '.jpeg': ('JPEG', 'image/jpeg', '.jpg'),
           '.png': ('PNG', 'image/png', '.png'), '.webp': ('WEBP', 'image/webp', '.webp')}
SAFE_KEY = re.compile(r'[a-f0-9]{32}\.(?:jpg|png|webp)\Z')
MAX_PIXELS = 16_000_000
MAX_SIDE = 8192


def limit_bytes():
    return settings.max_image_size_mb * 1024 * 1024


def prepare(upload):
    """Bound input size, check suffix/MIME/decoded format, and strip metadata/trailing data."""
    filename = upload.filename or ''
    if '/' in filename or '\\' in filename or '\x00' in filename:
        raise HTTPException(415, 'Invalid image filename')
    accepted = FORMATS.get(Path(filename).suffix.lower())
    if accepted is None or upload.content_type != accepted[1]:
        raise HTTPException(415, 'Only JPEG, PNG and WebP images are accepted')
    data = upload.file.read(limit_bytes() + 1)
    if len(data) > limit_bytes():
        raise HTTPException(413, 'Image exceeds the configured size limit')
    if not data:
        raise HTTPException(422, 'Image is empty')
    fmt, mime, suffix = accepted
    try:
        with warnings.catch_warnings():
            warnings.simplefilter('error', Image.DecompressionBombWarning)
            with Image.open(io.BytesIO(data)) as source:
                if source.format != fmt:
                    raise HTTPException(415, 'Image content does not match its extension and MIME type')
                w, h = source.size
                if min(w, h) < 1 or max(w, h) > MAX_SIDE or w * h > MAX_PIXELS:
                    raise HTTPException(413, 'Image dimensions exceed the allowed limit')
                if getattr(source, 'n_frames', 1) != 1:
                    raise HTTPException(415, 'Animated images are not supported')
                source.verify()
            with Image.open(io.BytesIO(data)) as source:
                source.load()
                oriented = ImageOps.exif_transpose(source)
                mode = 'RGBA' if fmt != 'JPEG' and ('A' in oriented.getbands() or 'transparency' in oriented.info) else 'RGB'
                # A fresh pixel-only image cannot carry EXIF, GPS, comments or appended payloads.
                with Image.new(mode, oriented.size) as clean:
                    clean.paste(oriented.convert(mode))
                    result = io.BytesIO()
                    options = {'quality': 85} if fmt in ('JPEG', 'WEBP') else {}
                    clean.save(result, format=fmt, **options)
                    sanitized = result.getvalue()
    except HTTPException:
        raise
    except (Image.DecompressionBombError, Image.DecompressionBombWarning):
        raise HTTPException(413, 'Image dimensions exceed the allowed limit') from None
    except (UnidentifiedImageError, OSError, ValueError, SyntaxError, EOFError, OverflowError, TypeError, struct.error, IndexError, KeyError):
        raise HTTPException(415, 'Image content is invalid or corrupted') from None
    if len(sanitized) > limit_bytes():
        raise HTTPException(413, 'Re-encoded image exceeds the configured size limit')
    return sanitized, mime, suffix


def storage_root():
    try:
        root = (Path(settings.upload_dir).expanduser() / 'hazard_images').resolve()
        executable_dir = Path(__file__).resolve().parents[1]
        if root == executable_dir or executable_dir in root.parents:
            raise HTTPException(503, 'Image storage is unavailable')
        root.mkdir(parents=True, exist_ok=True, mode=0o700)
        return root
    except OSError:
        raise HTTPException(503, 'Image storage is unavailable') from None


def path_for(key):
    if not SAFE_KEY.fullmatch(key):
        raise HTTPException(404, 'Image not found')
    root = storage_root()
    path = root / key
    try:
        if path.is_symlink() or path.resolve().parent != root:
            raise HTTPException(404, 'Image not found')
    except OSError:
        raise HTTPException(404, 'Image not found') from None
    return path


def cleanup(path):
    try:
        path.unlink(missing_ok=True)
    except OSError:
        # No public static mount: an orphan cannot be retrieved without a DB record.
        logger.error('Unable to remove an orphaned hazard image; storage reconciliation required')


def store(db, report, prepared):
    """Caller owns the DB transaction and must clean up the file if commit fails."""
    existing = list(db.scalars(select(ReportImage.image_id).where(ReportImage.report_id == report.report_id).with_for_update()))
    if len(existing) >= settings.max_images_per_report:
        raise HTTPException(409, 'Maximum images per report reached')
    data, mime, suffix = prepared
    key = uuid4().hex + suffix
    path = path_for(key)
    created = False
    try:
        fd = os.open(path, os.O_WRONLY | os.O_CREAT | os.O_EXCL | getattr(os, 'O_NOFOLLOW', 0), 0o600)
        created = True
        with os.fdopen(fd, 'wb') as out:
            out.write(data)
        image = ReportImage(report_id=report.report_id, storage_key=key, mime_type=mime, byte_size=len(data))
        db.add(image)
        db.flush()
        return image, path
    except OSError:
        if created:
            cleanup(path)
        raise HTTPException(503, 'Image storage is unavailable') from None
    except Exception:
        if created:
            cleanup(path)
        raise


def add(db, report_id, actor, prepared):
    row = hazards.get_report(db, report_id, actor, lock=True)
    hazards.permitted_edit(row, actor)
    path = None
    try:
        image, path = store(db, row, prepared)
        hazards.history(db, row, actor, f'Image #{image.image_id} added.')
        if hazards.is_admin(actor):
            hazards.audit(db, row, actor, 'add_report_image', None, {'image_id': image.image_id})
        db.commit()
    except Exception:
        db.rollback()
        if path is not None:
            cleanup(path)
        raise
    return hazards.image_view(image)


def listing(db, report_id, actor):
    hazards.get_report(db, report_id, actor)
    return [hazards.image_view(i) for i in db.scalars(select(ReportImage).where(ReportImage.report_id == report_id).order_by(ReportImage.image_id))]


def get_image(db, report_id, image_id, *, lock=False):
    stmt = select(ReportImage).where(ReportImage.report_id == report_id, ReportImage.image_id == image_id)
    if lock:
        stmt = stmt.with_for_update()
    image = db.scalar(stmt)
    if image is None:
        raise HTTPException(404, 'Image not found')
    return image


def access(db, report_id, image_id, actor):
    hazards.get_report(db, report_id, actor)
    image = get_image(db, report_id, image_id)
    path = path_for(image.storage_key)
    if not path.is_file() or image.mime_type not in {v[1] for v in FORMATS.values()}:
        raise HTTPException(404, 'Image not found')
    return FileResponse(path, media_type=image.mime_type, headers={
        'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff',
        'Content-Security-Policy': "default-src 'none'; sandbox",
    })


def delete(db, report_id, image_id, actor):
    row = hazards.get_report(db, report_id, actor, lock=True)
    hazards.permitted_edit(row, actor, allow_closed_admin=True)
    image = get_image(db, report_id, image_id, lock=True)
    try:
        path = path_for(image.storage_key)
    except HTTPException:
        path = None
        logger.warning('Invalid or unavailable image storage path during deletion')
    hazards.history(db, row, actor, f'Image #{image_id} removed.', refresh=False)
    if hazards.is_admin(actor):
        hazards.audit(db, row, actor, 'delete_report_image', {'image_id': image_id}, None)
    db.delete(image)
    db.commit()
    # Delete only after committing the authorization-protected metadata removal.
    if path is not None:
        cleanup(path)
