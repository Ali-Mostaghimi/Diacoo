"""
Django settings for DiacooBackendApi project.

Everything that differs between a laptop and a server comes from environment
variables. The defaults are the safe ones: set DJANGO_DEBUG=True for local
development.
"""

from datetime import timedelta
import os
import re
from pathlib import Path
from urllib.parse import unquote, urlparse

from django.core.exceptions import ImproperlyConfigured

BASE_DIR = Path(__file__).resolve().parent.parent


def env_bool(name, default=False):
    return os.getenv(name, str(default)).strip().lower() in ('1', 'true', 'yes', 'on')


def env_list(name, default=''):
    return [item.strip() for item in os.getenv(name, default).split(',') if item.strip()]


DEBUG = env_bool('DJANGO_DEBUG', False)

DEV_SECRET_KEY = 'django-insecure-dev-only-change-me'
SECRET_KEY = os.getenv('DJANGO_SECRET_KEY', DEV_SECRET_KEY)
if not DEBUG and SECRET_KEY == DEV_SECRET_KEY:
    raise ImproperlyConfigured('Set DJANGO_SECRET_KEY, or DJANGO_DEBUG=True for local development.')

ALLOWED_HOSTS = env_list('DJANGO_ALLOWED_HOSTS', 'localhost,127.0.0.1')

INSTALLED_APPS = [
    'django.contrib.admin',
    'django.contrib.auth',
    'django.contrib.contenttypes',
    'django.contrib.sessions',
    'django.contrib.messages',
    'django.contrib.staticfiles',
    'corsheaders',
    'rest_framework',
    'rest_framework_simplejwt',
    'rest_framework_simplejwt.token_blacklist',
    'users',
    'tracking',
]

MIDDLEWARE = [
    'django.middleware.security.SecurityMiddleware',
    'whitenoise.middleware.WhiteNoiseMiddleware',
    'corsheaders.middleware.CorsMiddleware',
    'django.contrib.sessions.middleware.SessionMiddleware',
    'django.middleware.locale.LocaleMiddleware',
    'django.middleware.common.CommonMiddleware',
    'django.middleware.csrf.CsrfViewMiddleware',
    'django.contrib.auth.middleware.AuthenticationMiddleware',
    'django.contrib.messages.middleware.MessageMiddleware',
    'django.middleware.clickjacking.XFrameOptionsMiddleware',
]

ROOT_URLCONF = 'DiacooBackendApi.urls'

TEMPLATES = [
    {
        'BACKEND': 'django.template.backends.django.DjangoTemplates',
        'DIRS': [],
        'APP_DIRS': True,
        'OPTIONS': {
            'context_processors': [
                'django.template.context_processors.request',
                'django.contrib.auth.context_processors.auth',
                'django.contrib.messages.context_processors.messages',
            ],
        },
    },
]

WSGI_APPLICATION = 'DiacooBackendApi.wsgi.application'


def database_settings():
    """DATABASE_URL (postgresql://user:pass@host:5432/name) wins over POSTGRES_*."""
    url = os.getenv('DATABASE_URL')
    if url:
        parsed = urlparse(url)
        if parsed.scheme not in ('postgres', 'postgresql'):
            raise ImproperlyConfigured('DATABASE_URL must be a postgresql:// URL.')
        name = unquote(parsed.path.lstrip('/'))
        user = unquote(parsed.username or '')
        password = unquote(parsed.password or '')
        host = parsed.hostname or 'localhost'
        port = str(parsed.port or 5432)
    else:
        name = os.getenv('POSTGRES_DB', 'diacoo')
        user = os.getenv('POSTGRES_USER', 'diacoo')
        password = os.getenv('POSTGRES_PASSWORD', 'diacoo')
        host = os.getenv('POSTGRES_HOST', 'localhost')
        port = os.getenv('POSTGRES_PORT', '5432')

    return {
        'ENGINE': 'django.db.backends.postgresql',
        'NAME': name,
        'USER': user,
        'PASSWORD': password,
        'HOST': host,
        'PORT': port,
        'CONN_MAX_AGE': int(os.getenv('POSTGRES_CONN_MAX_AGE', '60')),
        'CONN_HEALTH_CHECKS': True,
    }


DATABASES = {'default': database_settings()}

# Shared by all Gunicorn workers, so login throttling counts every request.
CACHES = {
    'default': {
        'BACKEND': 'django.core.cache.backends.db.DatabaseCache',
        'LOCATION': 'django_cache',
    }
}

AUTH_PASSWORD_VALIDATORS = [
    {'NAME': 'django.contrib.auth.password_validation.UserAttributeSimilarityValidator'},
    {'NAME': 'django.contrib.auth.password_validation.MinimumLengthValidator'},
    {'NAME': 'django.contrib.auth.password_validation.CommonPasswordValidator'},
    {'NAME': 'django.contrib.auth.password_validation.NumericPasswordValidator'},
]

LANGUAGE_CODE = 'fa'
LANGUAGES = [
    ('fa', 'Persian'),
    ('en', 'English'),
]
TIME_ZONE = 'Asia/Tehran'
USE_I18N = True
USE_TZ = True

STATIC_URL = '/static/'
STATIC_ROOT = BASE_DIR / 'staticfiles'
STORAGES = {
    'default': {
        'BACKEND': 'django.core.files.storage.FileSystemStorage',
    },
    'staticfiles': {
        'BACKEND': 'whitenoise.storage.CompressedManifestStaticFilesStorage',
    },
}

# Uploaded meal photos. They are never served from a public URL: the API hands
# out short-lived signed links instead (see tracking.media).
MEDIA_ROOT = Path(os.getenv('MEDIA_ROOT', BASE_DIR / 'media'))
MEDIA_URL_MAX_AGE = int(os.getenv('MEDIA_URL_MAX_AGE', str(6 * 60 * 60)))
MAX_UPLOAD_MB = int(os.getenv('MAX_UPLOAD_MB', '10'))
DATA_UPLOAD_MAX_MEMORY_SIZE = MAX_UPLOAD_MB * 1024 * 1024

# The built React app. When it exists (as in the Docker image), Django serves
# it at the site root, so the API and the web app share one origin.
FRONTEND_DIST = Path(os.getenv('FRONTEND_DIST', BASE_DIR / 'frontend_dist'))
if FRONTEND_DIST.is_dir():
    WHITENOISE_ROOT = FRONTEND_DIST
    WHITENOISE_INDEX_FILE = True


def whitenoise_immutable_file_test(path, url):
    # Vite names its bundles like assets/index-B1x9Qm2a.js.
    return url.startswith('/assets/') or bool(re.match(r'^.+\.[0-9a-f]{12}\..+$', url))


WHITENOISE_IMMUTABLE_FILE_TEST = whitenoise_immutable_file_test

DEFAULT_AUTO_FIELD = 'django.db.models.BigAutoField'

# Only needed when the web app is served from another origin than the API.
CORS_ALLOW_ALL_ORIGINS = env_bool('CORS_ALLOW_ALL_ORIGINS', False)
CORS_ALLOWED_ORIGINS = env_list('CORS_ALLOWED_ORIGINS')
CSRF_TRUSTED_ORIGINS = env_list('CSRF_TRUSTED_ORIGINS')

# Behind an HTTPS reverse proxy (Liara, or Caddy/Nginx with a certificate).
if env_bool('DJANGO_HTTPS', False):
    SECURE_PROXY_SSL_HEADER = ('HTTP_X_FORWARDED_PROTO', 'https')
    SECURE_SSL_REDIRECT = env_bool('DJANGO_SSL_REDIRECT', False)
    SESSION_COOKIE_SECURE = True
    CSRF_COOKIE_SECURE = True
    SECURE_HSTS_SECONDS = int(os.getenv('DJANGO_HSTS_SECONDS', str(30 * 24 * 60 * 60)))
SECURE_CONTENT_TYPE_NOSNIFF = True
SECURE_REFERRER_POLICY = 'same-origin'

REST_FRAMEWORK = {
    'DEFAULT_AUTHENTICATION_CLASSES': (
        'rest_framework_simplejwt.authentication.JWTAuthentication',
    ),
    'DEFAULT_PERMISSION_CLASSES': (
        'rest_framework.permissions.IsAuthenticated',
    ),
    'DEFAULT_THROTTLE_RATES': {
        'login': os.getenv('THROTTLE_LOGIN', '10/min'),
        'register': os.getenv('THROTTLE_REGISTER', '10/hour'),
        'refresh': os.getenv('THROTTLE_REFRESH', '30/min'),
    },
    # Number of reverse proxies in front of Gunicorn. The client address is
    # then read from X-Forwarded-For and cannot be spoofed by the client.
    'NUM_PROXIES': int(os.getenv('NUM_PROXIES', '1')),
}

# For the Android app's background uploads (see users.tokens). Renewed whenever
# the app is opened. Long, because reminders can be answered without opening it.
UPLOAD_TOKEN_LIFETIME = timedelta(days=int(os.getenv('JWT_UPLOAD_DAYS', '180')))

SIMPLE_JWT = {
    'ACCESS_TOKEN_LIFETIME': timedelta(minutes=int(os.getenv('JWT_ACCESS_MINUTES', '30'))),
    'REFRESH_TOKEN_LIFETIME': timedelta(days=int(os.getenv('JWT_REFRESH_DAYS', '30'))),
    'ROTATE_REFRESH_TOKENS': True,
    'BLACKLIST_AFTER_ROTATION': True,
    'UPDATE_LAST_LOGIN': True,
    'AUTH_HEADER_TYPES': ('Bearer',),
}
