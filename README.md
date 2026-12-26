<div align="center">

<img src="frontend/public/favicon.svg" width="72" alt="Diacoo logo" />

# Diacoo · دیاکو

**A simple daily companion for people living with diabetes.**

Log blood glucose, meals, insulin, activity, sleep and mood in a few taps,
and get reminded at the right time of day.

[![CI](https://github.com/Ali-Mostaghimi/Diacoo/actions/workflows/ci.yml/badge.svg)](https://github.com/Ali-Mostaghimi/Diacoo/actions/workflows/ci.yml)

[فارسی](#فارسی) · [Features](#features) · [Quick start](#quick-start) · [Deployment](#deployment) · [Project structure](#project-structure)

</div>

<p align="center">
  <img src="docs/screenshots/dashboard.png" width="200" alt="Today dashboard, light theme" />
  <img src="docs/screenshots/dashboard-dark.png" width="200" alt="Today dashboard, dark theme" />
  <img src="docs/screenshots/insights.png" width="200" alt="Glucose trends" />
  <img src="docs/screenshots/history.png" width="200" alt="History" />
</p>

## Features

- **Bilingual**: Persian (right-to-left, Solar Hijri dates, Persian digits) and
  English (left-to-right). Each account remembers its language.
- **Light and dark themes**, following the phone's setting or chosen by hand.
- **Separate accounts**: every user signs in and sees only their own data.
  Their daily routine is stored on the server, not on the device.
- **Today dashboard**: latest glucose with its range (low, in range, high), the
  next reminder, today's totals, a 7-day glucose chart and the day's plan,
  with each step marked as logged or not.
- **Quick logging** of blood glucose, meals (with a photo), insulin, activity
  and mood. Forms start from the current time and the user's usual doses.
- **History** of the last 14 days, grouped by day and filterable by type.
  Entries can be edited or deleted.
- **Trends**: 7- or 30-day average, time in target range, lowest and highest
  values, the low/in-range/high split and the average by time of day.
- **Onboarding** that turns the user's routine and insulin plan into daily
  reminders, editable later from the profile.
- **Meal reminders that learn**: the reminder to log a meal comes 5 minutes before
  its average time over the last 14 days, ignoring one-off times. Until a meal has
  been logged three times, the time from the routine is used. Glucose reminders
  before and after meals and NovoRapid, 15 minutes after a meal, follow the same time.
- **Android app** that wraps the web app in a WebView and fires native
  notifications with their own sound for reminders. Meal photos come from the
  camera or the gallery.
- **Logging from the notification**: glucose, insulin doses, meals,
  activity and mood can be entered inside the reminder itself, without opening the app.
- **Nothing lost on a weak connection**: the Android app first saves a new
  entry in a local database, then WorkManager sends it and keeps trying, also
  after the app is closed. The app shows what has not been sent yet.

<details>
<summary>More screenshots</summary>
<p align="center">
  <img src="docs/screenshots/welcome.png" width="200" alt="Welcome" />
  <img src="docs/screenshots/auth.png" width="200" alt="Sign in" />
  <img src="docs/screenshots/add-sheet.png" width="200" alt="Add an entry" />
  <img src="docs/screenshots/log-glucose.png" width="200" alt="Log blood glucose" />
  <img src="docs/screenshots/log-insulin-dark.png" width="200" alt="Log insulin, dark theme" />
  <img src="docs/screenshots/profile.png" width="200" alt="Profile and settings" />
  <img src="docs/screenshots/insights-dark.png" width="200" alt="Trends, dark theme" />
  <img src="docs/screenshots/onboarding-dark.png" width="200" alt="Onboarding, dark theme" />
</p>
</details>

## Install the Android app

Download **[Diacoo.apk](https://github.com/Ali-Mostaghimi/Diacoo/releases/latest/download/Diacoo.apk)**
from the [latest release](https://github.com/Ali-Mostaghimi/Diacoo/releases/latest)
on your phone and open it. Android asks once to allow installing apps from
your browser or file manager.

From then on the app updates itself (Android 7 and later): it looks for a new
release a few times a day, downloads it in the background and shows a
notification, or a dialog when the app is open. All that is left is to confirm
Android's installation prompt.

## Tech stack

| Part | Stack |
| --- | --- |
| [`backend/`](backend) | Python 3.12, Django 6, Django REST Framework, Simple JWT, PostgreSQL, Gunicorn |
| [`frontend/`](frontend) | React, TypeScript, Vite, Zustand, Vazirmatn font |
| [`android/`](android) | Kotlin, Android WebView, AlarmManager notifications, SQLite and WorkManager uploads |

## Quick start

You need [Docker](https://docs.docker.com/get-docker/) with Compose.

```bash
git clone https://github.com/Ali-Mostaghimi/Diacoo.git
cd Diacoo
cp .env.example .env   # then edit the secrets
docker compose up --build -d
```

Open <http://localhost>. One container runs Django, which serves the API,
the built web app and the meal photos; PostgreSQL runs in a second one. Data
and uploaded photos live in Docker volumes.

### Running the parts separately

**Backend**

```bash
cd backend
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
export DJANGO_DEBUG=True   # local development only
# needs a running PostgreSQL; configure it with DATABASE_URL or POSTGRES_*
python manage.py migrate
python manage.py createcachetable
python manage.py runserver
python manage.py test   # also needs PostgreSQL
```

**Frontend**

```bash
cd frontend
npm install
npm run dev   # proxies /api to Django on localhost:8000
```

**Android**

Open `android/` in Android Studio. The package name is `ir.diacooapp`.
Debug builds load the web app from `http://10.0.2.2:8686/` (the host machine
as seen from the emulator) and release builds from `https://diacooapp.ir/`;
both are set in `android/app/build.gradle.kts`. Release builds only allow
HTTPS.

To change the reminder sound, for example to a recorded voice, replace
`android/app/src/main/res/raw/diacoo_reminder.wav` and keep the name.

Every push to `main` that changes `android/` builds a signed release APK and
publishes it as a [GitHub release](https://github.com/Ali-Mostaghimi/Diacoo/releases)
(workflow `android-release.yml`, also runnable by hand). Every release reaches
all installed apps through its `latest.json`, so push only what users should
get. It needs these
repository settings:

| Name | Kind | Value |
| --- | --- | --- |
| `ANDROID_KEYSTORE_BASE64` | secret | the release keystore, base64-encoded |
| `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_PASSWORD` | secret | its passwords |
| `ANDROID_KEY_ALIAS` | secret | the key alias |
| `ANDROID_WEB_APP_URL` | variable | address the app opens; defaults to `https://diacooapp.ir/` |

Keep a backup of the keystore: without it, no update can be installed over
the published app.

## Tests

Every push and pull request runs all of them on GitHub Actions; deployment
to Liara waits until they pass.

| Part | What is tested | Run locally |
| --- | --- | --- |
| Backend | API, per-user data isolation, sign-in security, private photos (Django tests on PostgreSQL) | `cd backend && python manage.py test` |
| Frontend | Glucose ranges, dates, reminder plan, translations, API client, store, time picker, sign-in, session guard (Vitest) | `cd frontend && npm test` |
| End to end | Sign-up and onboarding, logging and editing, meal photos, privacy between users, language, sign-out (Playwright on the Docker image) | `docker compose up -d`, then `cd frontend && npm run test:e2e` |
| Android | Reminder parsing, storage, alarm scheduling, notifications, reboot, JavaScript bridge, camera and photo picker, logging from reminders, unsent entries (Robolectric) | `cd android && ./gradlew testDebugUnitTest` |

The end-to-end tests expect the app on `http://localhost:8686` (set
`APP_PORT=8686` and raise `THROTTLE_LOGIN`/`THROTTLE_REGISTER`, as CI does,
or point `E2E_BASE_URL` elsewhere). `npx playwright install chromium` fetches
the browser once, or use an installed Chrome with `E2E_BROWSER_CHANNEL=chrome`.
The frontend needs Node 22.12 or newer.

## Configuration

The defaults are the safe ones, so production needs only the secret, the
database and the host names.

| Variable | Default | Description |
| --- | --- | --- |
| `DJANGO_SECRET_KEY` | none | Required unless `DJANGO_DEBUG=True` |
| `DJANGO_DEBUG` | `False` | Set `True` only for local development |
| `DJANGO_ALLOWED_HOSTS` | `localhost,127.0.0.1` | Comma-separated host names |
| `CSRF_TRUSTED_ORIGINS` | | For example `https://diacooapp.ir` (needed by the admin over HTTPS) |
| `DJANGO_HTTPS` | `False` | `True` behind an HTTPS proxy: secure cookies and HSTS |
| `NUM_PROXIES` | `1` | Reverse proxies in front of the app, used to find the client IP for throttling |
| `DATABASE_URL` | | `postgresql://user:password@host:5432/name`; wins over `POSTGRES_*` |
| `POSTGRES_DB`, `POSTGRES_USER`, `POSTGRES_PASSWORD` | `diacoo` | Database credentials |
| `POSTGRES_HOST`, `POSTGRES_PORT` | `localhost`, `5432` | Database location |
| `MEDIA_ROOT` | `backend/media` | Where meal photos are stored |
| `MAX_UPLOAD_MB` | `10` | Largest accepted photo |
| `JWT_ACCESS_MINUTES`, `JWT_REFRESH_DAYS` | `30`, `30` | Token lifetimes |
| `JWT_UPLOAD_DAYS` | `180` | Lifetime of the Android app's upload token, which can only add entries |
| `THROTTLE_LOGIN`, `THROTTLE_REGISTER` | `10/min`, `10/hour` | Per-IP limits on sign-in and sign-up |
| `CORS_ALLOWED_ORIGINS` | | Only if the web app is served from another origin |
| `DOCKER_REGISTRY` | `docker.io` | Registry for base images |

### Security notes

- Every API endpoint except sign-up and sign-in needs a JWT, and each user
  only ever sees their own entries.
- Passwords go through Django's validators (length, common passwords,
  numeric-only, similarity to the username).
- Sign-in and sign-up are rate limited per IP. Refresh tokens rotate, and
  signing out revokes the refresh token on the server.
- Meal photos are never public. The API returns links that are signed and
  expire after six hours.

### Behind restricted networks

If Docker Hub or the Google/Maven repositories are not reachable, you can
switch to mirrors without changing any file in the repository:

```bash
# Docker base images
DOCKER_REGISTRY=docker-mirror.liara.ir docker compose up --build -d

# Android dependencies
cd android && ./gradlew assembleDebug -PuseIranianMirrors=true
```

## Deployment

- **Liara**: [docs/LIARA.md](docs/LIARA.md). GitHub Actions runs the tests on
  every push and deploys `main` to Liara when they pass.
- **Any server with Docker** (for example a VPS): [docs/DOCKER.md](docs/DOCKER.md).

## Project structure

```
.
├── backend/            Django REST API (users, tracking)
├── frontend/           React + Vite web app
├── android/            Android WebView app with native reminders
├── docs/               Deployment notes and screenshots
├── .github/workflows/  Tests and deployment to Liara
├── Dockerfile          One image: builds the web app and runs Django
├── docker-compose.yml  PostgreSQL + the app, for a server with Docker
├── liara.json          Liara app settings
└── .env.example
```

## Contributing

Issues and pull requests are welcome. Please keep each pull request focused
on one change and describe how you tested it.

## Disclaimer

Diacoo is a logging and reminder tool. It is **not** a medical device and does
not give medical advice. Always follow your doctor's guidance for insulin
doses and treatment.

## License

[MIT](LICENSE)

---

## فارسی

**دیاکو** یک همراه روزانه برای افراد مبتلا به دیابت است. با آن می‌توانید قند خون،
وعده‌های غذایی، انسولین، فعالیت بدنی، خواب و حال روحی را در چند ثانیه ثبت کنید
و در زمان مناسب یادآوری بگیرید.

برنامه دو زبانه است (فارسی و انگلیسی)، تم روشن و تیره دارد و اطلاعات هر کاربر
جداگانه روی سرور ذخیره می‌شود. داشبورد امروز، تاریخچه با امکان ویرایش و حذف، و
صفحه روند قند خون (میانگین، درصد در محدوده هدف و نمودار) از امکانات آن است.

این مخزن شامل سه بخش است: بک‌اند (Django و PostgreSQL)، فرانت‌اند (React) و
اپ اندروید. برای اجرای کامل پروژه کافی است Docker داشته باشید:

```bash
cp .env.example .env
docker compose up --build -d
```

**اپ اندروید:** فایل
[Diacoo.apk](https://github.com/Ali-Mostaghimi/Diacoo/releases/latest/download/Diacoo.apk)
را روی گوشی دانلود و باز کنید. اندروید یک بار اجازه‌ی نصب از این منبع را می‌خواهد.
نسخه‌های بعدی روی همین نسخه نصب می‌شوند.

برای راه‌اندازی روی لیارا با GitHub Actions، راهنمای [docs/LIARA.md](docs/LIARA.md)
و برای سرور شخصی (VPS) راهنمای [docs/DOCKER.md](docs/DOCKER.md) را ببینید.

اگر به Docker Hub یا مخازن گوگل دسترسی ندارید، از mirror استفاده کنید:
`DOCKER_REGISTRY=docker-mirror.liara.ir` برای Docker و
`-PuseIranianMirrors=true` برای Gradle.
