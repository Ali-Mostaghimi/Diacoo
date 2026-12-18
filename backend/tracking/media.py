"""Short-lived signed links for uploaded files.

Meal photos are health data, so they are not published under /media/. The API
returns a link that carries a signature and stops working after
MEDIA_URL_MAX_AGE seconds. An <img> tag can use it without an auth header.
"""

import mimetypes
from pathlib import PurePosixPath

from django.conf import settings
from django.core import signing
from django.core.files.storage import default_storage
from django.http import FileResponse, Http404
from django.urls import reverse

SALT = 'diacoo.media'


def signed_media_url(name):
    if not name:
        return None
    token = signing.dumps(name, salt=SALT, compress=True)
    return reverse('signed-media', args=[token])


def serve_signed_media(request, token):
    try:
        name = signing.loads(token, salt=SALT, max_age=settings.MEDIA_URL_MAX_AGE)
    except signing.BadSignature:
        raise Http404
    path = PurePosixPath(name)
    if path.is_absolute() or '..' in path.parts or not default_storage.exists(name):
        raise Http404

    content_type, _ = mimetypes.guess_type(name)
    response = FileResponse(default_storage.open(name, 'rb'), content_type=content_type or 'application/octet-stream')
    response['Cache-Control'] = f'private, max-age={settings.MEDIA_URL_MAX_AGE}'
    response['X-Content-Type-Options'] = 'nosniff'
    return response
