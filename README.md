<div align="center">

<img src="frontend/public/favicon.svg" width="72" alt="Diacoo logo" />

# Diacoo · دیاکو

**A simple daily companion for people living with diabetes.**

Log blood glucose, meals, insulin, activity, sleep and mood in a few taps,
and get reminded at the right time of day.

[فارسی](#فارسی) · [Features](#features) · [Quick start](#quick-start) · [Project structure](#project-structure)

</div>

<p align="center">
  <img src="docs/screenshots/dashboard.png" width="200" alt="Today dashboard in Persian, light theme" />
  <img src="docs/screenshots/dashboard-en-dark.png" width="200" alt="Today dashboard in English, dark theme" />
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
- **Android app** that wraps the web app in a WebView and fires native
  notifications for reminders.

<details>
<summary>More screenshots</summary>
<p align="center">
  <img src="docs/screenshots/welcome.png" width="200" alt="Welcome" />
  <img src="docs/screenshots/auth.png" width="200" alt="Sign in" />
  <img src="docs/screenshots/add-sheet.png" width="200" alt="Add an entry" />
  <img src="docs/screenshots/log-glucose.png" width="200" alt="Log blood glucose" />
  <img src="docs/screenshots/log-insulin-en-dark.png" width="200" alt="Log insulin, dark theme" />
  <img src="docs/screenshots/profile.png" width="200" alt="Profile and settings" />
  <img src="docs/screenshots/insights-en-dark.png" width="200" alt="Trends, dark theme" />
  <img src="docs/screenshots/onboarding-en-dark.png" width="200" alt="Onboarding, dark theme" />
</p>
</details>

## Tech stack

| Part | Stack |
| --- | --- |
| [`backend/`](backend) | Python 3.12, Django 6, Django REST Framework, Simple JWT, PostgreSQL, Gunicorn |
| [`frontend/`](frontend) | React, TypeScript, Vite, Zustand, Vazirmatn font, served by Nginx |
| [`android/`](android) | Kotlin, Android WebView, AlarmManager notifications |

## Quick start

You need [Docker](https://docs.docker.com/get-docker/) with Compose.

```bash
git clone https://github.com/Ali-Mostaghimi/diacoo.git
cd diacoo
cp .env.example .env   # then edit the secrets
docker compose up --build -d
```

Open <http://localhost>. Nginx serves the web app and proxies `/api/` to
Django; PostgreSQL data and uploaded media live in Docker volumes.

See [docs/DOCKER.md](docs/DOCKER.md) for deployment details.

### Running the parts separately

**Backend**

```bash
cd backend
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
# needs a running PostgreSQL; configure it with POSTGRES_* variables
python manage.py migrate
python manage.py runserver
python manage.py test   # also needs PostgreSQL
```

**Frontend**

```bash
cd frontend
npm install
npm run dev
```

**Android**

Open `android/` in Android Studio. Debug builds load the web app from
`http://10.0.2.2:8686/` (the host machine as seen from the emulator); set
`WEB_APP_URL` for release builds in `android/app/build.gradle.kts`.

## Configuration

| Variable | Default | Description |
| --- | --- | --- |
| `DJANGO_SECRET_KEY` | dev-only value | **Set this in production.** |
| `DJANGO_DEBUG` | `True` (`False` in Compose) | Django debug mode |
| `DJANGO_ALLOWED_HOSTS` | `*` | Comma-separated host names |
| `CORS_ALLOW_ALL_ORIGINS` / `CORS_ALLOWED_ORIGINS` | | CORS policy |
| `POSTGRES_DB`, `POSTGRES_USER`, `POSTGRES_PASSWORD` | `diacoo` | Database credentials |
| `POSTGRES_HOST`, `POSTGRES_PORT` | `localhost`, `5432` | Database location |
| `MEDIA_ROOT` | `backend/media` | Where meal photos are stored |
| `DOCKER_REGISTRY` | `docker.io` | Registry for base images |

### Behind restricted networks

If Docker Hub or the Google/Maven repositories are not reachable, you can
switch to mirrors without changing any file in the repository:

```bash
# Docker base images
DOCKER_REGISTRY=docker-mirror.liara.ir docker compose up --build -d

# Android dependencies
cd android && ./gradlew assembleDebug -PuseIranianMirrors=true
```

## Project structure

```
.
├── backend/            Django REST API (users, tracking)
├── frontend/           React + Vite web app
├── android/            Android WebView app with native reminders
├── docs/               Deployment notes and screenshots
├── docker-compose.yml  PostgreSQL + backend + frontend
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

اگر به Docker Hub یا مخازن گوگل دسترسی ندارید، از mirror استفاده کنید:
`DOCKER_REGISTRY=docker-mirror.liara.ir` برای Docker و
`-PuseIranianMirrors=true` برای Gradle.
