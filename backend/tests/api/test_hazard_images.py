import io
import re

import pytest
from PIL import Image, PngImagePlugin
from sqlalchemy import func, select
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from app.core.config import settings
from app.models import ActivityLog, HazardReport, ReportImage

HAZARDS = '/api/hazards'


def photo(fmt='PNG', size=(16, 16), metadata=False):
    buffer = io.BytesIO()
    options = {}
    if metadata:
        info = PngImagePlugin.PngInfo()
        info.add_text('private_test_metadata', 'remove this metadata')
        options['pnginfo'] = info
    with Image.new('RGB', size, (35, 100, 170)) as image:
        image.save(buffer, format=fmt, **options)
    return buffer.getvalue()


def create_with_image(site, name='photo.png', data=None, mime='image/png', actor='owner'):
    return site.request('POST', HAZARDS, actor, data={k: str(v) for k, v in site.payload().items()},
                        files={'image': (name, photo() if data is None else data, mime)})


def upload(site, report_id, actor='owner', name='photo.png', data=None, mime='image/png'):
    return site.request('POST', f'{HAZARDS}/{report_id}/images', actor,
                        files={'image': (name, photo() if data is None else data, mime)})


def test_image_upload_at_creation_and_existing(hazard_site):
    s = hazard_site
    raw = photo(metadata=True) + b'APPENDED_TEST_PAYLOAD'
    response = create_with_image(s, 'original private name.png', raw)
    assert response.status_code == 201, response.text
    row = response.json()
    assert len(row['images']) == 1
    first = row['images'][0]
    assert first['mime_type'] == 'image/png' and first['report_id'] == row['report_id']
    served = s.client.get(first['image_url'])
    assert served.status_code == 200 and served.headers['content-type'] == 'image/png'
    assert served.headers['x-content-type-options'] == 'nosniff' and served.headers['cache-control'] == 'private, no-store'
    assert len(served.content) == first['byte_size']
    assert b'APPENDED_TEST_PAYLOAD' not in served.content and b'private_test_metadata' not in served.content
    with Image.open(io.BytesIO(served.content)) as decoded:
        decoded.load()
        assert decoded.format == 'PNG' and decoded.size == (16, 16)
    for fmt, ext, mime in [('JPEG', 'jpg', 'image/jpeg'), ('WEBP', 'webp', 'image/webp')]:
        result = upload(s, row['report_id'], name=f'photo.{ext}', data=photo(fmt), mime=mime)
        assert result.status_code == 201, result.text
        assert s.client.get(result.json()['image_url']).headers['content-type'] == mime
    listed = s.client.get(f'{HAZARDS}/{row["report_id"]}/images').json()
    assert len(listed) == 3 and listed[0] == first
    assert 'storage_key' not in first and 'filename' not in first
    with s.factory() as db:
        stored = list(db.scalars(select(ReportImage)))
        assert len(stored) == 3
        for image in stored:
            assert re.fullmatch(r'[a-f0-9]{32}\.(jpg|png|webp)', image.storage_key)
            assert (s.uploads / image.storage_key).is_file()
    assert len(list(s.uploads.iterdir())) == 3
    detail = s.client.get(f'{HAZARDS}/{row["report_id"]}').json()
    assert len(detail['images']) == 3 and len(detail['updates']) == 2


@pytest.mark.parametrize('name,mime,kind,expected', [
    ('payload.exe', 'image/png', 'png', 415), ('fake.png', 'image/png', 'exe', 415),
    ('fake.jpg', 'image/jpeg', 'png', 415), ('mismatch.png', 'image/jpeg', 'png', 415),
    ('vector.svg', 'image/svg+xml', 'svg', 415), ('broken.png', 'image/png', 'truncated', 415),
    ('../outside.png', 'image/png', 'png', 415), ('..\\outside.png', 'image/png', 'png', 415),
    ('empty.png', 'image/png', 'empty', 422),
])
def test_invalid_images_are_atomic(hazard_site, name, mime, kind, expected):
    s = hazard_site
    contents = {'png': photo(), 'exe': b'MZ\x00\x00executable', 'svg': b'<svg xmlns="http://www.w3.org/2000/svg"/>',
                'truncated': photo()[:30], 'empty': b''}
    response = create_with_image(s, name, contents[kind], mime)
    assert response.status_code == expected, response.text
    assert s.client.get(HAZARDS).json()['total'] == 0
    assert not s.uploads.exists() or not list(s.uploads.iterdir())


def test_oversize_and_dimension_rejection(hazard_site, monkeypatch):
    s = hazard_site
    monkeypatch.setattr(settings, 'max_image_size_mb', 1)
    oversized = b'x' * (1024 * 1024 + 1)
    assert create_with_image(s, data=oversized).status_code == 413  # file limit
    assert create_with_image(s, data=oversized + b'x' * (128 * 1024)).status_code == 413  # request body limit
    assert create_with_image(s, data=photo(size=(4096, 4096))).status_code == 413  # decoded dimensions
    assert s.client.get(HAZARDS).json()['total'] == 0
    assert not s.uploads.exists() or not list(s.uploads.iterdir())
    # The streaming guard also enforces the cap without a Content-Length header.
    boundary = 'testboundary'
    def body():
        yield f'--{boundary}\r\nContent-Disposition: form-data; name="image"; filename="big.png"\r\nContent-Type: image/png\r\n\r\n'.encode()
        for _ in range(18):
            yield b'x' * 65536
        yield f'\r\n--{boundary}--\r\n'.encode()
    response = s.client.post(HAZARDS, content=body(), headers={**s.tokens['owner'], 'Content-Type': f'multipart/form-data; boundary={boundary}'})
    assert response.status_code == 413, response.text


def test_image_permissions_and_deletion(hazard_site):
    s = hazard_site
    first = create_with_image(s).json()
    other = s.create(actor='other')
    image = first['images'][0]
    path = image['image_url']
    report_id = first['report_id']
    assert upload(s, report_id, actor='other').status_code == 403
    assert upload(s, report_id, actor='suspended').status_code == 403
    assert s.request('DELETE', path, 'other').status_code == 403
    assert s.client.delete(path).status_code == 401
    assert s.client.get(f'{HAZARDS}/{other["report_id"]}/images/{image["image_id"]}').status_code == 404
    assert s.moderate(report_id, 'archived').status_code == 200
    assert s.client.get(path).status_code == 404
    assert s.request('GET', path, 'other').status_code == 404
    assert s.request('GET', path, 'owner').status_code == 200
    assert s.request('DELETE', path, 'owner').status_code == 409
    assert s.request('DELETE', path, 'admin').status_code == 204
    assert s.request('GET', path, 'admin').status_code == 404
    assert not list(s.uploads.iterdir())
    with s.factory() as db:
        assert db.get(ReportImage, image['image_id']) is None
        assert db.scalar(select(ActivityLog).where(ActivityLog.action_type == 'delete_report_image')).admin_id == s.ids['admin']
    history = s.request('GET', f'{HAZARDS}/{report_id}/updates', 'owner').json()
    assert 'removed' in history[0]['update_note'] and history[0]['user_name'] == 'admin'
    own = upload(s, other['report_id'], 'other').json()
    assert s.request('DELETE', own['image_url'], 'other').status_code == 204
    assert s.client.get(own['image_url']).status_code == 404


def test_image_limit_and_unsafe_storage_key(hazard_site, monkeypatch):
    s = hazard_site
    monkeypatch.setattr(settings, 'max_images_per_report', 1)
    row = create_with_image(s).json()
    assert upload(s, row['report_id']).status_code == 409
    assert len(list(s.uploads.iterdir())) == 1
    image = row['images'][0]
    outside = s.uploads.parent / 'private-test.txt'
    outside.write_text('must never be served')
    with s.factory() as db:
        item = db.get(ReportImage, image['image_id'])
        item.storage_key = '../private-test.txt'
        db.commit()
    response = s.client.get(image['image_url'])
    assert response.status_code == 404 and 'must never be served' not in response.text
    assert s.request('DELETE', image['image_url'], 'owner').status_code == 204
    assert outside.read_text() == 'must never be served'


def test_symlink_not_served(hazard_site):
    s = hazard_site
    row = create_with_image(s).json()
    image = row['images'][0]
    with s.factory() as db:
        key = db.get(ReportImage, image['image_id']).storage_key
    path = s.uploads / key
    outside = s.uploads.parent / 'secret-test.txt'
    outside.write_text('not an image')
    path.unlink()
    try:
        path.symlink_to(outside)
    except (OSError, NotImplementedError):
        pytest.skip('Symlinks not supported on this platform')
    assert s.client.get(image['image_url']).status_code == 404
    assert s.request('DELETE', image['image_url'], 'owner').status_code == 204
    assert outside.read_text() == 'not an image'


def test_rollback_cleans_file_and_hides_database_errors(hazard_site, monkeypatch):
    s = hazard_site
    def failed_commit(self):
        raise SQLAlchemyError('private internal test error')
    with monkeypatch.context() as m:
        m.setattr(Session, 'commit', failed_commit)
        response = create_with_image(s)
    assert response.status_code == 503 and response.json() == {'detail': 'Database operation failed'}
    assert not s.uploads.exists() or not list(s.uploads.iterdir())
    with s.factory() as db:
        assert db.scalar(select(func.count()).select_from(HazardReport)) == 0
        assert db.scalar(select(func.count()).select_from(ReportImage)) == 0


def test_default_five_megabyte_limit(hazard_site):
    s = hazard_site
    assert create_with_image(s, data=b'x' * (5 * 1024 * 1024 + 1)).status_code == 413
    assert s.client.get(HAZARDS).json()['total'] == 0
    assert not s.uploads.exists() or not list(s.uploads.iterdir())
