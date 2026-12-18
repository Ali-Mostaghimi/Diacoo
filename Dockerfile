# One image for the whole web app: Django serves the API, the React build and
# the signed links for uploaded photos. Used by docker-compose.yml and Liara.
ARG DOCKER_REGISTRY=docker.io

FROM ${DOCKER_REGISTRY}/library/node:24-alpine AS frontend
WORKDIR /frontend
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY frontend/ ./
RUN npm run build

FROM ${DOCKER_REGISTRY}/library/python:3.12-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    MEDIA_ROOT=/app/data/media \
    FRONTEND_DIST=/app/frontend_dist

WORKDIR /app

RUN addgroup --system django && adduser --system --ingroup django django

COPY backend/requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY backend/ .
COPY --from=frontend /frontend/dist /app/frontend_dist
COPY docker-entrypoint.sh /usr/local/bin/docker-entrypoint.sh

RUN DJANGO_SECRET_KEY=collectstatic-only python manage.py collectstatic --noinput \
    && mkdir -p "$MEDIA_ROOT" \
    && chown -R django:django /app \
    && chmod +x /usr/local/bin/docker-entrypoint.sh

EXPOSE 8000

ENTRYPOINT ["docker-entrypoint.sh"]
CMD ["sh", "-c", "python manage.py migrate --noinput && python manage.py createcachetable && exec gunicorn DiacooBackendApi.wsgi:application --bind 0.0.0.0:8000 --workers ${GUNICORN_WORKERS:-2} --timeout ${GUNICORN_TIMEOUT:-60} --access-logfile -"]
