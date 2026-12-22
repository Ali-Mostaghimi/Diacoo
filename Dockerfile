# One image for the whole web app: Django serves the API, the React build and
# the signed links for uploaded photos. Used by docker-compose.yml and Liara.
ARG DOCKER_REGISTRY=docker.io

FROM ${DOCKER_REGISTRY}/library/node:24-alpine AS frontend
WORKDIR /frontend
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY frontend/ ./
RUN npm run build

# Installs the Python packages and collects the static files, so that pip's
# leftovers stay out of the final image. Liara stops builds after about five
# minutes, pushing the image included, so its size matters.
FROM ${DOCKER_REGISTRY}/library/python:3.12-alpine AS backend
ENV PYTHONDONTWRITEBYTECODE=1
WORKDIR /app
COPY backend/requirements.txt .
RUN pip install --no-cache-dir --no-compile --prefix=/install -r requirements.txt \
    && cd /install/lib/python3.12/site-packages \
    && find django rest_framework rest_framework_simplejwt -path '*/locale/*' -prune \
        ! -name fa ! -name en ! -name '*.py' -exec rm -rf {} + \
    && cp -a /install/. /usr/local/
COPY backend/ .
RUN DJANGO_SECRET_KEY=collectstatic-only python manage.py collectstatic --noinput
COPY --from=frontend /frontend/dist /app/frontend_dist
COPY docker-entrypoint.sh /install/bin/docker-entrypoint.sh
RUN chmod +x /install/bin/docker-entrypoint.sh

FROM ${DOCKER_REGISTRY}/library/python:3.12-alpine

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    MEDIA_ROOT=/app/data/media \
    FRONTEND_DIST=/app/frontend_dist

WORKDIR /app

# The entrypoint needs the full setpriv; the one in BusyBox cannot change users.
RUN apk add --no-cache setpriv \
    && addgroup -S django && adduser -S -G django django \
    && mkdir -p "$MEDIA_ROOT" && chown -R django:django /app

COPY --from=backend /install /usr/local
COPY --from=backend --chown=django:django /app /app

EXPOSE 8000

ENTRYPOINT ["docker-entrypoint.sh"]
CMD ["sh", "-c", "python manage.py migrate --noinput && python manage.py createcachetable && exec gunicorn DiacooBackendApi.wsgi:application --bind 0.0.0.0:8000 --workers ${GUNICORN_WORKERS:-2} --timeout ${GUNICORN_TIMEOUT:-60} --access-logfile -"]
