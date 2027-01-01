# Sweety – Blood Glucose Tracker

A clean, responsive full-stack web application built for tracking daily blood glucose readings and reviewing accurate daily, month-to-date, and monthly summary reports.

> **Disclaimer:** Sweety is a personal record-keeping application built for educational and technical assessment purposes. It does not provide medical diagnoses, risk classifications, or treatment advice.

---

## Features

- **User Authentication & Sessions**
  - Registration with full name, email, password (12+ characters, max 72 UTF-8 bytes), and confirm password validation.
  - Secure password hashing with `bcryptjs` (salt rounds: `12`).
  - Session-based authentication using `express-session` + PostgreSQL (`connect-pg-simple`) with HTTP-only cookies, 1-hour expiry, and session regeneration on login.
  - Login persists across browser refreshes and handles expired sessions (`401`) gracefully.
- **Daily Blood Glucose Tracking (Overview)**
  - Illustrated **Latest reading** hero card and 3 daily KPI cards: **Average** (1 decimal place), **Highest**, and **Lowest**.
  - Supports four daily meal time slots: **Morning (fasting)**, **After breakfast**, **After lunch**, and **After dinner** (stored canonically in PostgreSQL as `Morning fasting`, `After breakfast`, `After lunch`, `After dinner`).
  - Compact `Daily readings` card with a `0 of 4`–`4 of 4` counter, 4-segment progress bar, and inline edit/`+ Add` controls.
  - Accessible Add/Edit modal with a **2×2 icon slot selector**, native date picker (`DateStepper`), integer **40–600 mg/dL** validation, no future dates, duplicate/max-4 protection, and delete confirmation dialog.
  - Inline **Glucose trend** area chart with **7 days** / **30 days** toggle powered by real PostgreSQL data.
  - Uses local calendar dates (`YYYY-MM-DD`) end to end to prevent UTC timezone shifts.
- **Logbook (`/logbook`)**
  - View all saved readings grouped by date with daily counts.
  - Filter by meal slot (`All slots`, `Morning (fasting)`, `After breakfast`, `After lunch`, `After dinner`).
  - Add, edit, and delete readings directly from the logbook.
- **Reporting Module (`/reports`)**
  - Protected `GET /api/reports?date=YYYY-MM-DD&period=daily|month-to-date|monthly` endpoint powered by PostgreSQL aggregate functions (`COUNT`, `MAX`, `MIN`, `ROUND(AVG(...), 1)`).
  - Exact calendar range logic:
    - **Daily:** selected date
    - **Month-to-date:** 1st of the selected month through the selected date
    - **Previous month (`monthly`):** full previous calendar month (handles January → December rollback, leap years, and 28/29/30/31-day months)
  - Displays summary cards (**Average**, **Highest**, **Lowest**, **Readings**), report date range, friendly empty states, **Export CSV** download, a **desktop table**, and **compact mobile cards** (no horizontal scrolling on mobile).
- **Interactive Trend Charts (Bonus)**
  - Built with **Recharts**: toggle between the **Daily avg** soft-gradient area chart (`DailyAverageChart`) and the **By slot** multi-line chart (`GlucoseTrendChart`) with date labels on the X-axis, `mg/dL` on the Y-axis, interactive tooltips, and blank gaps for missing slots (never plotted as zero).
- **Strict Data Isolation**
  - Every protected route uses `requireAuth` and obtains `user_id` exclusively from `req.session.userId`. All SQL queries are parameterized.

---

## Technology Stack

| Layer | Technology |
| --- | --- |
| Frontend | React 19, Vite 8, React Router 7, Tailwind CSS v4, Lucide React, Recharts |
| Backend | Node.js (ES Modules), Express 5, `express-session`, `connect-pg-simple`, `bcryptjs`, `cors`, `dotenv` |
| Database | PostgreSQL 17 (`pg` connection pool) |

---

## Project Architecture

```text
React Frontend (Vite)
  │  fetch() with credentials: 'include'
  ▼
Express 5 REST API (Node.js)
  ├── /api/auth/*      (register, login, logout, me)
  ├── /api/readings/*  (protected CRUD via requireAuth)
  ├── /api/reports     (protected SQL aggregates via requireAuth)
  └── /api/health, /api/db-health
  │  Parameterized SQL via pg Pool
  ▼
PostgreSQL 17 (sweety_db)
  ├── users            (accounts with bcrypt password hashes)
  ├── readings         (unique per user_id, reading_date, time_slot; CHECK 40–600)
  └── session          (persistent HTTP-only session store, auto-created)
```

---

## Folder Structure

```text
Sweety-Glucose-Tracker/
├── .gitignore
├── README.md
├── screenshots/                     # Application screenshots
├── client/                          # React + Vite + Tailwind CSS frontend
│   ├── index.html
│   ├── package.json
│   ├── package-lock.json
│   ├── vite.config.js
│   ├── .env.example
│   └── src/
│       ├── components/
│       │   ├── AppHeader.jsx
│       │   ├── ConfirmDeleteModal.jsx
│       │   ├── DailyAverageChart.jsx
│       │   ├── DateStepper.jsx
│       │   ├── GlucoseTrendChart.jsx
│       │   ├── ProtectedRoute.jsx
│       │   ├── ReadingCard.jsx
│       │   ├── ReadingModal.jsx
│       │   ├── SunriseLandscape.jsx
│       │   └── SweetyLogo.jsx
│       ├── context/
│       │   └── AuthContext.jsx
│       ├── pages/
│       │   ├── DashboardPage.jsx    # Overview page (/dashboard)
│       │   ├── LogbookPage.jsx      # Full history & slot filters (/logbook)
│       │   ├── LoginPage.jsx
│       │   ├── RegisterPage.jsx
│       │   └── ReportsPage.jsx      # Reports, charts & CSV export (/reports)
│       ├── services/
│       │   └── api.js
│       ├── utils/
│       │   ├── dateUtils.js
│       │   └── validation.js
│       ├── App.jsx
│       ├── index.css
│       └── main.jsx
└── server/                          # Node.js + Express.js backend
    ├── .gitignore
    ├── .env.example
    ├── package.json
    ├── package-lock.json
    └── src/
        ├── config/
        │   └── db.js
        ├── controllers/
        │   ├── authController.js
        │   ├── readingController.js
        │   └── reportController.js
        ├── db/
        │   ├── init.sql
        │   ├── initDb.js
        │   ├── seed.js
        │   └── testConnection.js
        ├── middleware/
        │   └── authMiddleware.js
        ├── routes/
        │   ├── authRoutes.js
        │   ├── readingRoutes.js
        │   └── reportRoutes.js
        ├── tests/
        │   └── reportTests.js
        └── index.js
```

---

## Prerequisites

- **Node.js** (v18+ recommended; tested with v26)
- **npm** (included with Node.js)
- **PostgreSQL** (tested with PostgreSQL 17.12)
- Optional: **pgAdmin 4** or `psql` CLI

---

## PostgreSQL Database Setup

Create an empty database named `sweety_db`.

**Option A — pgAdmin 4:**
1. Open pgAdmin 4 and connect to your PostgreSQL server.
2. Right-click **Databases** → **Create** → **Database...**
3. Enter `sweety_db` and click **Save**.

**Option B — `psql` CLI:**
```bash
psql -h localhost -p 5432 -U postgres -d postgres -c "CREATE DATABASE sweety_db;"
```

*(On Windows, if `psql` is not in your `PATH`, use `"C:\Program Files\PostgreSQL\17\bin\psql.exe"`.)*

---

## Environment Variable Setup

### Backend (`server/.env`)

Copy `server/.env.example` to `server/.env`:

- **Windows (PowerShell):**
  ```powershell
  cd server
  Copy-Item .env.example .env
  ```
- **macOS / Linux / Git Bash:**
  ```bash
  cd server
  cp .env.example .env
  ```

Update `server/.env` with your local values:

| Variable | Example | Description |
| --- | --- | --- |
| `PORT` | `5000` | Express server port |
| `NODE_ENV` | `development` | Set to `production` behind HTTPS |
| `CLIENT_URL` | `http://localhost:5173` | Frontend origin allowed by CORS (change to `http://localhost:5174` if running Vite on port `5174`) |
| `DB_HOST` | `localhost` | PostgreSQL host |
| `DB_PORT` | `5432` | PostgreSQL port |
| `DB_NAME` | `sweety_db` | Database name |
| `DB_USER` | `postgres` | PostgreSQL username |
| `DB_PASSWORD` | `your_password_here` | Your local PostgreSQL password |
| `SESSION_SECRET` | *(random 64-char hex)* | Secret for signing HTTP-only session cookies |

Generate a strong `SESSION_SECRET`:
```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

> **Preventing CORS Errors:** `CLIENT_URL` in `server/.env` must match the exact URL where the Vite frontend runs (for example, `http://localhost:5173` or `http://localhost:5174`). Never commit `.env` files to Git.

### Frontend (`client/.env`, optional)

The frontend defaults to `http://localhost:5000/api`. Only create `client/.env` (from `client/.env.example`) if your backend runs on a different URL or port:
```env
VITE_API_URL=http://localhost:5000/api
```

---

## Backend Installation & Execution

```bash
cd server
npm install
npm run db:init      # Creates users and readings tables
npm run db:test      # Verifies PostgreSQL connection and tables
npm run db:seed      # Optional: loads fictional demo account & sample readings
npm run dev          # Starts server at http://localhost:5000
```

For production mode:
```bash
npm start
```

Check health endpoints in your browser:
- `http://localhost:5000/api/health`
- `http://localhost:5000/api/db-health`

---

## Frontend Installation & Execution

Open a **second terminal window**:

```bash
cd client
npm install
npm run dev
```

Open `http://localhost:5173` in your browser.

If port `5173` is already occupied by another app:
1. Set `CLIENT_URL=http://localhost:5174` in `server/.env` and restart the backend.
2. Start Vite on port `5174`:
   ```bash
   npm run dev -- --port 5174 --strictPort
   ```

To build the production bundle:
```bash
npm run build
npm run preview
```

---

## Seed Script & Demo Account

Run the reusable, idempotent seed script inside `server/`:

```bash
npm run db:seed
```

What it does:
- Creates a fictional demo account if it does not already exist (password hashed with `bcryptjs`).
- Inserts realistic fictional glucose readings covering all four meal slots for the **previous full calendar month** and the **current month up to today** (never inserts future dates).
- Uses `ON CONFLICT ... DO NOTHING` so running it multiple times creates **zero duplicates** and **never deletes or overwrites existing user data**.

### Demo Account Login

| Field | Value |
| --- | --- |
| Email | `demo@sweety.local` |
| Password | `SweetyDemo2027!` |

*(You can also register your own account on the `/register` page.)*

---

## API Endpoint Documentation

All protected routes require a valid HTTP-only session cookie (`sweety.sid`).

### Health

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Public | Confirms the Express server is running |
| `GET` | `/api/db-health` | Public | Confirms PostgreSQL connectivity |

### Authentication

| Method | Endpoint | Auth | Request Body | Responses |
| --- | --- | --- | --- | --- |
| `POST` | `/api/auth/register` | Public | `{ name, email, password }` | `201` user, `400` validation error, `409` duplicate email |
| `POST` | `/api/auth/login` | Public | `{ email, password }` | `200` user + sets `sweety.sid` cookie, `400` missing/invalid, `401` invalid credentials |
| `POST` | `/api/auth/logout` | Public | — | `200` destroys session and clears cookie |
| `GET` | `/api/auth/me` | Required | — | `200` current user (no password), `401` unauthenticated |

### Glucose Readings

Allowed `time_slot` values: `Morning fasting`, `After breakfast`, `After lunch`, `After dinner`.

| Method | Endpoint | Auth | Body / Query | Responses |
| --- | --- | --- | --- | --- |
| `POST` | `/api/readings` | Required | `{ reading_date, time_slot, glucose_value }` | `201` reading, `400` invalid/future/max 4, `409` duplicate slot |
| `GET` | `/api/readings` | Required | Optional `?date=YYYY-MM-DD` | `200` `{ readings: [...] }`, `400` invalid date |
| `PUT` | `/api/readings/:id` | Required | Any of `{ reading_date, time_slot, glucose_value }` | `200` updated reading, `400` invalid, `404` not found/not owner, `409` duplicate slot |
| `DELETE` | `/api/readings/:id` | Required | — | `200` deleted reading, `400` invalid ID, `404` not found/not owner |

### Reports

| Method | Endpoint | Auth | Query Parameters | Responses |
| --- | --- | --- | --- | --- |
| `GET` | `/api/reports` | Required | `date=YYYY-MM-DD` and `period=daily\|month-to-date\|monthly` | `200` `{ period, selected_date, start_date, end_date, total_readings, highest, lowest, average, readings }`, `400` invalid params |

---

## Automated Testing Commands

Run the reusable backend report test suite (with the backend server running on port `5000`):

```bash
cd server
npm run test:reports
```

This tests:
- Daily, month-to-date, and monthly (previous month) date ranges and calculations
- January → December year transition
- Leap year (`2024-02-29`) and non-leap year (`2025-02-28`) February handling
- Average rounding to one decimal place
- Empty reports, invalid dates/periods, and unauthenticated `401` responses
- User data isolation between two separate accounts
- Live recalculation after updating and deleting readings
- Automatic cleanup of only its own temporary test records

Verify database connection and frontend build:
```bash
cd server && npm run db:test
cd client && npm run build
```

---

## Screenshots & Demo Video

- **Screen Recording (Demo):** [Watch on Google Drive](https://drive.google.com/file/d/1dZX940-fqkundUay39i_4LgDU1sfDpg2/view?usp=sharing)

| Login Page | Registration Page |
| --- | --- |
| ![Login Page](screenshots/login-page.png) | ![Registration Page](screenshots/register-page.png) |

| Dashboard (Desktop) | Add Reading Modal |
| --- | --- |
| ![Dashboard](screenshots/dashboard.png) | ![Add Reading Modal](screenshots/add-reading-modal.png) |

| Daily Report | Month-to-date Report |
| --- | --- |
| ![Daily Report](screenshots/report-daily.png) | ![Month-to-date Report](screenshots/report-month-to-date.png) |

| Monthly Report (Previous Month) | Interactive Trend Chart |
| --- | --- |
| ![Monthly Report](screenshots/report-monthly.png) | ![Trend Chart](screenshots/trend-chart.png) |

### Mobile Dashboard (`390×844`)

![Mobile Dashboard](screenshots/mobile-dashboard.png)

---

## Notes

### Assumptions & Design Decisions

- **Glucose unit:** All values are stored and displayed as integers in **mg/dL** within `40–600`, enforced on both frontend and backend (including a PostgreSQL `CHECK` constraint).
- **Four daily slots:** Exactly four named meal slots are supported per user per day, enforced via application validation and a PostgreSQL `UNIQUE (user_id, reading_date, time_slot)` constraint. The UI displays `Morning (fasting)` while storing the canonical value `Morning fasting` in PostgreSQL.
- **Session authentication over JWT in `localStorage`:** HTTP-only cookies backed by PostgreSQL (`connect-pg-simple`) prevent client-side JavaScript from accessing session tokens and support reliable server-side logout and session regeneration on login.
- **Local calendar dates:** `DATE` values are returned using `TO_CHAR(reading_date, 'YYYY-MM-DD')` and processed as local calendar dates in React so dates never shift backward across timezones.
- **Honest missing data:** In reports and trend charts, missing readings are omitted (`undefined`, `connectNulls={false}`) instead of filled with `0`.
- **No medical advice:** Sweety strictly records and summarizes values without categorizing readings as "normal" or "diabetic".
- **Privacy on cross-user access:** Updating or deleting another user's reading ID returns `404` rather than `403` to avoid confirming whether an ID exists.
- **Client-side CSV export:** Exporting from `/reports` generates a downloadable CSV directly from the currently loaded report readings with formula-safe quoting for commas/newlines.

### Future Improvements

- Server-side pagination on `GET /api/readings?page=1&limit=20` for large multi-year logbooks
- PDF export for monthly reports
- Code-splitting the Recharts bundle with `React.lazy` to reduce initial JS chunk size
- Frontend component tests with React Testing Library (reading form & validation)
- Redis caching for report aggregates (invalidated on reading create/update/delete)
- Password reset flow via email verification and optional BullMQ daily reminder jobs
- Docker Compose setup for one-command PostgreSQL + backend + frontend startup
- Optional doctor role to view assigned patients' reports
