<div align="center">

# 🗺️ ATLAS

### Company & Product Directory
### دایرکتوری شرکتها و محصولات

<p align="center">
  <img src="https://img.shields.io/badge/FastAPI-0.115-009688?logo=fastapi&logoColor=white" />
  <img src="https://img.shields.io/badge/PostgreSQL-16-4169E1?logo=postgresql&logoColor=white" />
  <img src="https://img.shields.io/badge/SQLAlchemy-2.0-D71F00?logo=sqlalchemy&logoColor=white" />
  <img src="https://img.shields.io/badge/Alembic-7E57C2?logo=alembic&logoColor=white" />
  <img src="https://img.shields.io/badge/Three.js-000000?logo=threedotjs&logoColor=white" />
  <img src="https://img.shields.io/badge/GSAP-88CE02?logo=greensock&logoColor=white" />
  <img src="https://img.shields.io/badge/JWT%20Auth-000000?logo=jsonwebtokens&logoColor=white" />
  <img src="https://img.shields.io/badge/i18n-FA%20%7C%20EN%20%7C%20AR-E4405F" />
  <img src="https://img.shields.io/badge/RTL%20%26%20LTR-6C5CE7" />
</p>

<br/>

<a href="./Screenshot%202026-08-15%20160620.png"><img src="./Screenshot%202026-08-15%20160620.png" alt="ATLAS — Homepage" width="49%" /></a>
<a href="./Screenshot%202026-08-15%20160704.png"><img src="./Screenshot%202026-08-15%20160704.png" alt="ATLAS — Directory pages" width="49%" /></a>

<br/>
<sub>نمایی از وبسایت &nbsp;·&nbsp; ATLAS interface preview</sub>

</div>

---

## فهرست · Table of Contents

- 🇮🇷 [فارسی](#persian)
- 🇬🇧 [English](#english)

---

<a id="persian"></a>
## 🇮🇷 فارسی

<div dir="rtl">

### درباره پروژه

**ATLAS** یک **مرجعِ بینالمللی و سطحبالای معرفی شرکتها و محصولات** است؛ محیطی زیبا، مدرن و چندزبانه که بازدیدکنندگان میتوانند در آن شرکتها، محصولات، گالری تصاویر، ویدیوهای معرفی و کاتالوگهای قابل دانلود را کشف کنند.

این پروژه یک **فروشگاه آنلاین نیست** — خبری از سبد خرید و پرداخت نیست؛ تمرکز کامل روی **معرفی و کشف (Discovery)** است؛ هم برای بازدیدکننده و هم برای صاحبان شرکتها.

### ✨ امکانات

- 🏢 **پروفایل کامل شرکت** — لوگو، کاور، توضیحات، وبسایت، شبکههای اجتماعی، سال تأسیس، کشور، شهر، آدرس و شماره غرفه
- 📦 **محصولات با رسانههای غنی** — گالری تصاویر، ویدیوی دمو و فایلهای قابل دانلود (کاتالوگ، دیتاشیت و سایر)
- 🔍 **جستجوی پیشرفته** — جستجوی سراسری شرکتها و محصولات با فیلتر کشور، دستهبندی، برند و شماره غرفه (مبتنی بر افزونهٔ `pg_trgm`)
- 🗂️ **دستهبندی موضوعی** — هوش مصنوعی، زیرساخت ابری، انرژی تجدیدپذیر، تجهیزات صنعتی، فناوری پزشکی و …
- 🔐 **احراز هویت امن** — ثبتنام و ورود با JWT (Access + Refresh)، تغییر و بازیابی رمز عبور
- 📊 **داشبورد شرکت** — آمار محصولات (منتشرشده / پیشنویس) و لیست محصولات اخیر
- 🖼️ **آپلود فایل** — تصویر (تا ۱۰ مگابایت)، ویدیو (تا ۲۰۰ مگابایت) و سند PDF (تا ۵۰ مگابایت)
- 🌐 **چندزبانه (i18n)** — فارسی (پیشفرض و راستچین)، انگلیسی و عربی؛ تغییر زبان آنی بدون بارگذاری مجدد
- 🎨 **انیمیشن و رابط کاربری** — هیروی سهبعدی با Three.js، اسکرول انیمیشن با GSAP و اسلایدر Swiper
- 📱 **کاملاً واکنشگرا** — هماهنگ با موبایل، تبلت و دسکتاپ + پشتیبانی کامل RTL/LTR

### 🛠️ تکنولوژیها

| لایه | تکنولوژی |
|---|---|
| Backend | Python · FastAPI · Uvicorn |
| ORM | SQLAlchemy 2 (Async) · Alembic |
| Database | PostgreSQL 16 · pg_trgm |
| Auth | PyJWT · bcrypt · Refresh Token |
| Frontend | HTML5 · CSS3 · Vanilla JavaScript (ES Modules) |
| Animation | Three.js · GSAP · ScrollTrigger · Swiper |
| Icons & Fonts | Phosphor Icons · Vazirmatn · Tajawal · Inter |
| Infra | Docker Compose · Uvicorn · Python http.server |
### 🏗️ ساختار پروژه

```text
company_web/
├─ backend/                    🐍 FastAPI
│  ├─ app/
│  │  ├─ core/                 # تنظیمات · امنیت (JWT, bcrypt)
│  │  ├─ database/             # session · base (SQLAlchemy Async)
│  │  ├─ models/               # User · Company · Product · Category
│  │  ├─ schemas/              # Pydantic v2
│  │  ├─ repositories/         # لایه دسترسی به داده
│  │  ├─ services/             # منطق کسبوکار (auth, company, product, search, mailer, media)
│  │  ├─ routers/              # نقاط پایانی API
│  │  ├─ dependencies/         # DI احراز هویت
│  │  ├─ middleware/           # CORS
│  │  ├─ main.py               # نقطه ورود FastAPI
│  │  └─ seed.py               # دادههای دمو
│  ├─ alembic/                 # مهاجرتهای دیتابیس
│  ├─ requirements.txt
│  └─ run.py
├─ frontend/                   🎨 SPA استاتیک (بدون فریمورک)
│  ├─ css/                     # tokens · base · components · pages · rtl
│  ├─ js/                      # core · components · pages · three
│  ├─ locales/                 # fa.json · en.json · ar.json
│  └─ *.html                   # ۱۸ صفحهٔ کامل
├─ docker-compose.yml          # PostgreSQL 16
├─ run_project.py              # اجرای همزمان Backend + Frontend
└─ README.md
```

### 🚀 راهاندازی (شروع سریع)

**۱) پیشنیازها**

- Python 3.12+
- PostgreSQL 16 — محلی یا از طریق Docker

**۲) راهاندازی دیتابیس (Docker)**

```bash
docker compose up -d
```

> در حالت Docker، پورت میزبان `5433` است؛ در فایل `backend/.env` مقدار `DATABASE_URL` را هماهنگ کنید:
>
> `postgresql+psycopg://postgres:postgres@localhost:5433/marketplace3`

**۳) نصب وابستگیهای Backend**

```bash
cd backend
python -m venv .venv
.venv\Scripts\activate          # Windows
# source .venv/bin/activate     # Linux / macOS
pip install -r requirements.txt
```

**۴) فایل محیط (Environment)**

```bash
copy .env.example .env          # Windows
cp .env.example .env            # Linux / macOS
```

سپس مقدار `SECRET_KEY` و در صورت نیاز `DATABASE_URL` را در `.env` اصلاح کنید.

**۵) مهاجرت دیتابیس و بارگذاری دادههای دمو**

```bash
alembic upgrade head
python -m app.seed
```

**۶) اجرای پروژه**

روش اول — **اجرای یکجای همهچیز** (پیشنهادی):

```bash
python run_project.py
```

این اسکریپت Backend را روی `http://127.0.0.1:8000` و Frontend را روی `http://127.0.0.1:5500` بالا میآورد.

روش دوم — اجرای دستی:

```bash
# ترمینال ۱ — Backend
cd backend
python run.py

# ترمینال ۲ — Frontend
cd frontend
python -m http.server 5500
```

> 💡 Backend بهصورت استاتیک خودِ فرانتاند را هم سرو میکند؛ کافیست `http://127.0.0.1:8000` را باز کنید.

### 🔑 اکانتهای دمو

| ایمیل | رمز عبور | شرکت |
|---|---|---|
| demo@nexatech.io | `Demo1234` | NexaTech Industries — سانفرانسیسکو |
| demo@aurorapower.com | `Demo1234` | Aurora Renewable Energy — برلین |
| demo@medilife.de | `Demo1234` | MediLife Medical — لندن |
| demo@citydrive.auto | `Demo1234` | CityDrive Automotive |

### 📚 مستندات API (Swagger)

با اجرای Backend، مستندات تعاملی API در دسترس است:

- **Swagger UI:** `http://127.0.0.1:8000/api/v1/docs`
- **OpenAPI JSON:** `http://127.0.0.1:8000/api/v1/openapi.json`

| گروه | مسیرها (پیشوند: `/api/v1`) |
|---|---|
| Auth | `/auth/register` `/auth/login` `/auth/refresh` `/auth/logout` `/auth/me` `/auth/forgot-password` `/auth/reset-password` `/auth/change-password` |
| Companies | `/companies` `/companies/countries` `/companies/{slug}` · مدیریت: `/companies` (POST) `/companies/me` `/companies/me/logo` `/companies/me/cover` |
| Products | `/products` `/products/search` `/products/{slug}` `/products/{slug}/related` · مدیریت و آپلود رسانه توسط مالک |
| Categories | `/categories` |
| Search | `/search?q=&kind=&country=&category_id=&brand=&booth_number=` |
| Media | `/media/image` `/media/video` `/media/doc` |
| Dashboard | `/dashboard` (آمار و خلاصهٔ شرکت) |

### 🗺️ نقشه راه

- [x] جستجو، دستهبندی و پروفایل شرکتها و محصولات
- [x] رسانههای غنی (تصویر، ویدیو، سند قابل دانلود)
- [x] سه زبان فارسی / انگلیسی / عربی + RTL/LTR
- [x] احراز هویت کامل، بازیابی و تغییر رمز عبور
- [x] داشبورد مدیریتی شرکت و دادههای دمو
- [ ] نقشهٔ نمایشگاهی و نمایش غرفهها
- [ ] گزارشگیری و آمار بازدید

</div>

---
<a id="english"></a>
## 🇬🇧 English

<div dir="ltr">

### About the Project

**ATLAS** is a **premium international directory for companies & products** — a beautiful, modern, multilingual web platform where visitors can discover companies, their products, image galleries, video demos and downloadable catalogs.

It is **not an online store** — no cart, no checkout. The entire focus is **pure discovery**, designed for both visitors and company owners.

### ✨ Features

- 🏢 **Rich company profiles** — logo, cover, description, website, social links, founding year, country, city, address and booth number
- 📦 **Products with rich media** — image galleries, demo videos and downloadable files (catalog / datasheet / other)
- 🔍 **Advanced global search** — companies & products filtered by country, category, brand and booth number (powered by `pg_trgm`)
- 🗂️ **Curated categories** — AI, Cloud Infrastructure, Renewable Energy, Industrial Machinery, MedTech and more
- 🔐 **Secure authentication** — JWT access + refresh tokens, password change & reset flows
- 📊 **Company dashboard** — product stats (published / drafts) and recent products
- 🖼️ **File uploads** — images (up to 10 MB), videos (up to 200 MB) and PDF documents (up to 50 MB)
- 🌐 **Trilingual (i18n)** — Persian (default, RTL), English and Arabic; instant language switch without a page reload
- 🎨 **Delightful UI** — 3D Three.js hero, GSAP scroll animations and Swiper sliders
- 📱 **Fully responsive** — mobile / tablet / desktop with full RTL/LTR support

### 🛠️ Tech Stack

| Layer | Technology |
|---|---|
| Backend | Python · FastAPI · Uvicorn |
| ORM | SQLAlchemy 2 (async) · Alembic |
| Database | PostgreSQL 16 · pg_trgm |
| Auth | PyJWT · bcrypt · refresh tokens |
| Frontend | HTML5 · CSS3 · Vanilla JavaScript (ES modules) |
| Animation | Three.js · GSAP · ScrollTrigger · Swiper |
| Icons & Fonts | Phosphor Icons · Vazirmatn · Tajawal · Inter |
| Infra | Docker Compose · Uvicorn · Python http.server |

### 🏗️ Project Structure

```text
company_web/
├─ backend/                    🐍 FastAPI
│  ├─ app/
│  │  ├─ core/                 # config · security (JWT, bcrypt)
│  │  ├─ database/             # session · base (SQLAlchemy async)
│  │  ├─ models/               # User · Company · Product · Category
│  │  ├─ schemas/              # Pydantic v2
│  │  ├─ repositories/         # data-access layer
│  │  ├─ services/             # business logic (auth, company, product, search, mailer, media)
│  │  ├─ routers/              # REST API endpoints
│  │  ├─ dependencies/         # auth dependency injection
│  │  ├─ middleware/           # CORS
│  │  ├─ main.py               # FastAPI entrypoint
│  │  └─ seed.py               # demo data seeder
│  ├─ alembic/                 # database migrations
│  ├─ requirements.txt
│  └─ run.py
├─ frontend/                   🎨 framework-free static SPA
│  ├─ css/                     # tokens · base · components · pages · rtl
│  ├─ js/                      # core · components · pages · three
│  ├─ locales/                 # fa.json · en.json · ar.json
│  └─ *.html                   # 18 pages
├─ docker-compose.yml          # PostgreSQL 16
├─ run_project.py              # one-command launcher (backend + frontend)
└─ README.md
```
### 🚀 Quick Start

**1) Prerequisites**

- Python 3.12+
- PostgreSQL 16 — either local or via Docker

**2) Start the database (Docker)**

```bash
docker compose up -d
```

> In Docker mode the host port is `5433` — make sure `DATABASE_URL` in `backend/.env` matches:
>
> `postgresql+psycopg://postgres:postgres@localhost:5433/marketplace3`

**3) Install backend dependencies**

```bash
cd backend
python -m venv .venv
.venv\Scripts\activate          # Windows
# source .venv/bin/activate     # Linux / macOS
pip install -r requirements.txt
```

**4) Environment file**

```bash
copy .env.example .env          # Windows
cp .env.example .env            # Linux / macOS
```

Then adjust `SECRET_KEY` (and `DATABASE_URL` if needed) inside `.env`.

**5) Migrate & seed**

```bash
alembic upgrade head
python -m app.seed
```

**6) Run the project**

Option A — **everything with one command** (recommended):

```bash
python run_project.py
```

It starts the Backend at `http://127.0.0.1:8000` and the Frontend at `http://127.0.0.1:5500`.

Option B — manually:

```bash
# Terminal 1 — Backend
cd backend
python run.py

# Terminal 2 — Frontend
cd frontend
python -m http.server 5500
```

> 💡 The backend also serves the frontend as static files — just open `http://127.0.0.1:8000`.

### 🔑 Demo Accounts

| Email | Password | Company |
|---|---|---|
| demo@nexatech.io | `Demo1234` | NexaTech Industries — San Francisco |
| demo@aurorapower.com | `Demo1234` | Aurora Renewable Energy — Berlin |
| demo@medilife.de | `Demo1234` | MediLife Medical — London |
| demo@citydrive.auto | `Demo1234` | CityDrive Automotive |

### 📚 API Documentation (Swagger)

- **Swagger UI:** `http://127.0.0.1:8000/api/v1/docs`
- **OpenAPI JSON:** `http://127.0.0.1:8000/api/v1/openapi.json`

| Group | Routes (prefix: `/api/v1`) |
|---|---|
| Auth | `/auth/register` `/auth/login` `/auth/refresh` `/auth/logout` `/auth/me` `/auth/forgot-password` `/auth/reset-password` `/auth/change-password` |
| Companies | `/companies` `/companies/countries` `/companies/{slug}` · owner: `/companies` (POST) `/companies/me` `/companies/me/logo` `/companies/me/cover` |
| Products | `/products` `/products/search` `/products/{slug}` `/products/{slug}/related` · owner management + media uploads |
| Categories | `/categories` |
| Search | `/search?q=&kind=&country=&category_id=&brand=&booth_number=` |
| Media | `/media/image` `/media/video` `/media/doc` |
| Dashboard | `/dashboard` (company stats & overview) |

### 🗺️ Roadmap

- [x] Search, categories, company & product profiles
- [x] Rich media — images, videos, downloadable documents
- [x] Persian / English / Arabic with RTL/LTR support
- [x] Full authentication, password reset & change
- [x] Company dashboard & demo data
- [ ] Exhibition map & booth display
- [ ] Analytics & visit tracking

</div>

---

<p align="center">
  Made with ❤️ &nbsp;·&nbsp; ساخته شده با عشق
</p>
