# Docker deployment

## Run both services

Copy the example environment file and replace the secret and domain values:

```sh
cp .env.example .env
docker compose up --build -d
```

For production, keep `DJANGO_ALLOWED_HOSTS` limited to the actual public
domains. For local Android Emulator development, use:

```env
DJANGO_ALLOWED_HOSTS=localhost,127.0.0.1,10.0.2.2
```

Nginx forwards the original request host to Django, so hosts not listed here
are rejected instead of being silently treated as `localhost`.

The web application is available at `http://localhost` by default. Nginx serves
the React build and proxies `/api/` and `/media/` requests to Django. PostgreSQL data is
persisted in the `postgres_data` volume and uploaded media in `backend_data`.

To inspect or stop the deployment:

```sh
docker compose logs -f
docker compose down
```

## Build the images separately

Backend:

```sh
docker build -t diacoo-backend ./backend
docker run --rm -p 8000:8000 \
  -e DJANGO_SECRET_KEY='replace-me' \
  -e DJANGO_DEBUG=False \
  -e DJANGO_ALLOWED_HOSTS=localhost,127.0.0.1 \
  -e POSTGRES_HOST=host.docker.internal \
  -e POSTGRES_PASSWORD='your-db-password' \
  diacoo-backend
```

Frontend (use the public backend URL when the services are deployed on
different origins):

```sh
docker build -t diacoo-frontend \
  --build-arg VITE_API_BASE_URL=https://api.example.com/api \
  ./frontend
docker run --rm -p 8080:80 diacoo-frontend
```

The bundled Nginx configuration resolves a Compose service named `backend`.
When deploying the frontend independently, replace that upstream in
`frontend/nginx.conf` or provide an equivalent reverse proxy.

## Using a registry mirror

Base images come from Docker Hub by default. If it is unreachable, set
`DOCKER_REGISTRY` in `.env` (for example `docker-mirror.liara.ir`), or pass
`--build-arg DOCKER_REGISTRY=...` when building an image on its own.
