# Deploying to Liara

Diacoo runs on [Liara](https://liara.ir) as **one Docker app**: Django serves
the API, the web app and the meal photos. Next to it you need a PostgreSQL
database and a small disk for the photos. GitHub Actions deploys every push to
`main` once the tests pass.

The steps below happen once, in the Liara console and in the GitHub repository
settings.

## 1. Create the app, database and disk

1. **App**: create a new app on the **Docker** platform, in the Iran region,
   with the smallest plan. The app name (for example `diacoo`) must be unique
   on Liara; you will need it in step 4.
2. **Database**: create a **PostgreSQL** database with the smallest plan, on
   the same private network as the app. Public access can stay off.
   Under the database's connection page, copy the **private network** URI. It
   looks like `postgresql://root:PASSWORD@HOST:5432/postgres`.
3. **Disk**: in the app, create a disk named **`media`** (1 GB is plenty).
   `liara.json` mounts it at `/app/data/media`.

## 2. Set the environment variables

In the app's settings, add:

| Variable | Value |
| --- | --- |
| `DJANGO_SECRET_KEY` | a long random value: `python3 -c "import secrets; print(secrets.token_urlsafe(50))"` |
| `DATABASE_URL` | the private-network URI from step 1.2 |
| `DJANGO_ALLOWED_HOSTS` | `diacooapp.ir,www.diacooapp.ir,APP-NAME.liara.run` |
| `CSRF_TRUSTED_ORIGINS` | `https://diacooapp.ir,https://www.diacooapp.ir,https://APP-NAME.liara.run` |
| `DJANGO_HTTPS` | `True` |
| `NUM_PROXIES` | `1` |

Replace `APP-NAME` with the app's name. Do not set `DJANGO_DEBUG`.

## 3. Connect the domain

1. In the app's **Domains** section, add `diacooapp.ir` and `www.diacooapp.ir`.
2. At your domain registrar, set the DNS records Liara shows (or move the
   domain's DNS to Liara).
3. Turn on the free SSL certificate for both names and the option that
   redirects HTTP to HTTPS.

The Android release build opens `https://diacooapp.ir/`.

## 4. Connect GitHub Actions

In the GitHub repository, open **Settings → Secrets and variables → Actions**:

- **Secret** `LIARA_API_TOKEN`: the API token from
  <https://console.liara.ir/API>. Never commit it.
- **Variable** `LIARA_APP_NAME`: the app's name from step 1.1.

From now on every push to `main` runs the tests and, if they pass, deploys
the app. To deploy without a new commit, open **Actions → CI and deploy → Run
workflow**. Until `LIARA_APP_NAME` is set, the deploy job is skipped.

On start the container applies database migrations, so there is no manual
migration step.

## 5. Create an admin user (optional)

The Django admin is at `/admin/`. To create a user for it, open a shell in the
app (in the console, or `liara shell --app APP-NAME` with the Liara CLI) and run:

```sh
python manage.py createsuperuser
```

## Checks after the first deploy

- `https://diacooapp.ir/` shows the welcome page, and you can sign up and
  log a meal with a photo.
- Too many wrong passwords in a row show a "too many attempts" message.
  If that message shows up for everyone at once, Liara puts more than one
  proxy in front of the app: raise `NUM_PROXIES` to `2`.
- Turn on Liara's database backups for the PostgreSQL database.

## Moving to a VPS later

The same `Dockerfile` runs anywhere. [DOCKER.md](DOCKER.md) shows how to run
it with Docker Compose on a server. Export the database with `pg_dump`, copy
the photos from the `media` disk, and point the domain's DNS at the new
server. The Android app keeps working, since it only knows the domain.
