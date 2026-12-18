# Running Diacoo with Docker

The root `Dockerfile` builds a single image: it compiles the React app and runs
Django with Gunicorn. Django serves the API, the web app and the signed links
for meal photos. `docker-compose.yml` adds PostgreSQL.

## On your computer

```sh
cp .env.example .env    # set DJANGO_SECRET_KEY at least
docker compose up --build -d
```

Open <http://localhost> (or the port in `APP_PORT`). For the Android emulator
use `APP_PORT=8686` and add `10.0.2.2` to `DJANGO_ALLOWED_HOSTS`.

```sh
docker compose logs -f app
docker compose exec app python manage.py test
docker compose down          # add -v to also delete the data
```

## On a server (VPS)

The app should only be reachable through a reverse proxy that handles HTTPS.
[Caddy](https://caddyserver.com) gets and renews certificates by itself.

1. Install Docker, clone the repository and create `.env`:

   ```env
   DJANGO_SECRET_KEY=...long random value...
   DJANGO_ALLOWED_HOSTS=diacooapp.ir,www.diacooapp.ir
   CSRF_TRUSTED_ORIGINS=https://diacooapp.ir,https://www.diacooapp.ir
   DJANGO_HTTPS=True
   NUM_PROXIES=1
   POSTGRES_PASSWORD=...strong password...
   APP_PORT=127.0.0.1:8080
   ```

   `APP_PORT=127.0.0.1:8080` keeps the app off the public network; only Caddy
   reaches it.

2. `docker compose up --build -d`

3. Point the domain at the server and give Caddy this `Caddyfile`:

   ```caddyfile
   diacooapp.ir, www.diacooapp.ir {
       request_body max_size 12MB
       reverse_proxy 127.0.0.1:8080
   }
   ```

### Backups

Everything worth keeping is in two volumes: the database and the photos.
Back up the database every day, for example from cron:

```sh
docker compose exec -T db pg_dump -U diacoo diacoo | gzip > backup-$(date +%F).sql.gz
```

Restore into a fresh stack with
`gunzip -c backup.sql.gz | docker compose exec -T db psql -U diacoo diacoo`.

## Using a registry mirror

Base images come from Docker Hub by default. If it is unreachable, set
`DOCKER_REGISTRY` in `.env` (for example `docker-mirror.liara.ir`), or pass
`--build-arg DOCKER_REGISTRY=...` to `docker build`.
