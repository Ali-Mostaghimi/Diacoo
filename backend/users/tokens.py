"""The token the Android app uses to send saved entries in the background.

The app cannot share the web app's refresh token for this: refresh tokens
rotate, so a refresh in the background would sign the user out of the web app.
An upload token never changes, and it can only add entries, not read them.
"""

from django.conf import settings
from rest_framework_simplejwt.authentication import JWTAuthentication
from rest_framework_simplejwt.exceptions import InvalidToken, TokenError
from rest_framework_simplejwt.tokens import Token


class UploadToken(Token):
    token_type = 'upload'
    lifetime = settings.UPLOAD_TOKEN_LIFETIME


class UploadTokenAuthentication(JWTAuthentication):
    """Accepts upload tokens and leaves every other token to the next class."""

    def authenticate(self, request):
        try:
            return super().authenticate(request)
        except InvalidToken:
            return None

    def get_validated_token(self, raw_token):
        try:
            return UploadToken(raw_token)
        except TokenError as error:
            raise InvalidToken(str(error))
