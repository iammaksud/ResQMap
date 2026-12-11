"""Bound Phase 4 request bodies before multipart parsing or image decoding."""
from starlette.responses import JSONResponse

from app.core.config import settings


class HazardBodyLimit:
    def __init__(self, app):
        self.app = app

    async def __call__(self, scope, receive, send):
        if scope['type'] != 'http' or scope['method'] not in ('POST', 'PATCH', 'PUT', 'DELETE') or not (
            scope['path'] == '/api/hazards' or scope['path'].startswith('/api/hazards/') or
            scope['path'].startswith('/api/admin/hazards/')
        ):
            return await self.app(scope, receive, send)
        headers = dict(scope['headers'])
        content_type = headers.get(b'content-type', b'').lower()
        multipart = content_type.startswith(b'multipart/form-data')
        # Allow bounded form headers/fields in addition to exactly one file.
        limit = (settings.max_image_size_mb * 1024 * 1024 if multipart else 0) + 64 * 1024
        try:
            length = int(headers.get(b'content-length', b'0'))
        except ValueError:
            return await JSONResponse({'detail': 'Invalid content length'}, status_code=400)(scope, receive, send)
        if length < 0:
            return await JSONResponse({'detail': 'Invalid content length'}, status_code=400)(scope, receive, send)
        if length > limit:
            return await JSONResponse({'detail': 'Request body exceeds the allowed size'}, status_code=413)(scope, receive, send)
        body = bytearray()
        while True:
            message = await receive()
            if message['type'] == 'http.disconnect':
                return
            chunk = message.get('body', b'')
            if len(body) + len(chunk) > limit:
                return await JSONResponse({'detail': 'Request body exceeds the allowed size'}, status_code=413)(scope, receive, send)
            body.extend(chunk)
            if not message.get('more_body', False):
                break
        data = bytes(body)
        del body
        delivered = False

        async def replay():
            nonlocal delivered
            if not delivered:
                delivered = True
                return {'type': 'http.request', 'body': data, 'more_body': False}
            return await receive()

        return await self.app(scope, replay, send)
