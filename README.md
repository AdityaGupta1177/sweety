# Sweety — Blood Glucose Tracker

A full-stack web app built with **Node.js, Express, PostgreSQL, and React (Vite + plain CSS)** where a diabetes patient can sign up, log up to 4 blood glucose readings per day, and view daily and monthly reports.

## Features

- **Authentication:** Sign up and log in with `bcrypt` password hashing and JWT (`Authorization: Bearer <token>`). Every user can only view, edit, and delete their own readings.
- **Readings CRUD:** Add, view, edit, and delete readings across 4 daily slots (`Morning (fasting)`, `After breakfast`, `After lunch`, `After dinner`) with values in `mg/dl`.
- **Dual Validation (API + PostgreSQL):**
  - Value is required → `"Please enter a glucose value."`
  - Whole number between `40` and `600` → `"Value must be between 40 and 600 mg/dl."`
  - One reading per slot per day → `"You already have an After lunch reading for this date."`
  - Max 4 readings per day → `"You can add only 4 readings per day."`
  - No future dates → `"Date cannot be in the future."`
- **Reports (for any selected date):**
  - **Daily** (selected date, including slot-ordered list of readings)
  - **Month-to-date** (1st of selected month → selected date)
  - **Monthly** (whole previous calendar month, handles January → December wrap-around)
  - Shows **Highest**, **Lowest**, **Average** (rounded to 1 decimal), **Count**, and a friendly empty state when there are no readings.
- **Landing page:** Public overview at `/` with project summary, features, and Sign up / Log in buttons. Logging out returns users to `/`.

## Project Structure

```text
sweety/
├── .env.example
├── .gitignore
├── README.md
├── backend/
│   ├── .env.example
│   ├── package.json
│   ├── jest.config.js
│   ├── database/
│   │   ├── migrations/001_init.sql
│   │   ├── migrate.js
│   │   └── seed.js
│   ├── src/
│   │   ├── config/        # env.js, db.js
│   │   ├── constants/     # slots.js
│   │   ├── controllers/   # authController, readingsController, reportsController
│   │   ├── middleware/    # auth.js, errorHandler.js
│   │   ├── routes/        # authRoutes, readingsRoutes, reportsRoutes
│   │   ├── utils/         # dates.js, validation.js
│   │   ├── app.js
│   │   └── server.js
│   └── tests/             # auth.test.js, readings.test.js, reports.test.js
└── frontend/
    ├── .env.example
    ├── package.json
    ├── vite.config.js
    └── src/
        ├── api/client.js
        ├── context/AuthContext.jsx
        ├── components/    # Navbar, ProtectedRoute, ReadingForm, ReadingList, ReportCard
        ├── pages/         # LandingPage, LoginPage, RegisterPage, DashboardPage, ReportsPage
        ├── utils/dates.js
        ├── App.jsx
        └── index.css
```

## Prerequisites

- **Node.js** 18+ (tested with Node 22)
- **PostgreSQL** 14+ (local install or Docker Desktop)

## Setup & Installation

### 1. Clone and install dependencies

```bash
git clone <your-repo-url>
cd sweety

cd backend && npm install
cd ../frontend && npm install
```

### 2. Set up PostgreSQL

Using Docker (example uses host port `5433` if `5432` is already in use; change to `5432` if free):

```bash
docker run -d --name sweety-postgres -e POSTGRES_PASSWORD=postgres -e POSTGRES_DB=sweety -p 5433:5432 postgres:16
docker exec -it sweety-postgres psql -U postgres -c "CREATE DATABASE sweety_test;"
```

### 3. Configure environment variables

Copy `backend/.env.example` to `backend/.env` and update the values:

```env
PORT=5000
NODE_ENV=development
CLIENT_URL=http://localhost:5173
DATABASE_URL=postgres://postgres:postgres@localhost:5433/sweety
TEST_DATABASE_URL=postgres://postgres:postgres@localhost:5433/sweety_test
JWT_SECRET=replace_with_a_long_random_secret_string
JWT_EXPIRES_IN=7d
APP_TIMEZONE=UTC
```

*(For `frontend/`, `.env` is optional in development because Vite proxies `/api` to `http://localhost:5000`.)*

### 4. Run migrations and seed demo data

```bash
cd backend
npm run migrate
npm run seed
```

Demo account created by the seed script:
- **Email:** `demo@sweety.app`
- **Password:** `Password123!`

## Running the App

**Terminal 1 — Backend API (`http://localhost:5000`):**
```bash
cd backend
npm run dev
```

**Terminal 2 — Frontend (`http://localhost:5173`):**
```bash
cd frontend
npm run dev
```

Open `http://localhost:5173` in your browser.

## Running Tests

Make sure `TEST_DATABASE_URL` in `backend/.env` points to your test database (`sweety_test`):

```bash
cd backend
npm test
```

The Jest + Supertest suite covers:
- Registration, `bcrypt` hashing, duplicate email (`409`), login, and JWT middleware protection
- All 5 reading validation rules with exact error messages
- Full CRUD and strict cross-user ownership isolation (`404`)
- Daily, Month-to-date, and Monthly reports (including 1-decimal rounding, January wrap-around, and empty state)

## API Summary

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `GET` | `/api/health` | No | Health & DB connectivity check |
| `POST` | `/api/auth/register` | No | Register user & return JWT |
| `POST` | `/api/auth/login` | No | Log in & return JWT |
| `GET` | `/api/auth/me` | Yes | Current authenticated user |
| `GET` | `/api/readings` | Yes | List readings (optional `?date=`, `?from=&to=`, `?page=1&limit=20`) |
| `GET` | `/api/readings/:id` | Yes | Get single reading (owner only) |
| `POST` | `/api/readings` | Yes | Create reading |
| `PUT` | `/api/readings/:id` | Yes | Update reading (owner only) |
| `DELETE` | `/api/readings/:id` | Yes | Delete reading (owner only) |
| `GET` | `/api/reports?date=YYYY-MM-DD` | Yes | Daily, Month-to-date & Monthly reports |

## Notes & Assumptions

- **Date & timezone handling:** `reading_date` is stored as a PostgreSQL `DATE` (`YYYY-MM-DD`). The `pg` driver's DATE parser is overridden (`types.setTypeParser(1082, (val) => val)`) so dates always stay exact `'YYYY-MM-DD'` strings without timezone shifting. The server validates "Date cannot be in the future." against `APP_TIMEZONE` (defaults to `UTC`; can be set to e.g. `Asia/Kolkata`).
- **4-per-day & duplicate-slot ordering:** Because there are exactly 4 allowed slot values and a `UNIQUE (user_id, reading_date, slot)` DB constraint, PostgreSQL strictly caps readings at 4/day. On `POST`, the API checks the daily count (`>= 4`) *before* checking duplicate slot so a full day always returns `"You can add only 4 readings per day."`.
- **Ownership isolation:** Every `/api/readings/:id` query filters by `WHERE id = $1 AND user_id = $2` and returns `404` when not found, preventing cross-user access or ID probing.
- **Reports math:** Previous calendar month is computed using pure `(year, month)` integer arithmetic so January wraps cleanly to December of the previous year. Averages are rounded to 1 decimal using PostgreSQL `ROUND(AVG(value)::numeric, 1)`.
- **What I'd improve with more time:**
  - Add Redis caching for report results (invalidated on reading changes) and a BullMQ daily reminder job for users with fewer than 4 readings.
  - Add a doctor role allowing assigned doctors to view their patients' reports.
  - Add rate limiting, Helmet security headers, and refresh tokens stored in `httpOnly` cookies.
  - Support CSV export of monthly reports and optional notes/meal tags per reading.
  - Add a monthly line chart (e.g., Recharts) to visualize reading trends and spot spikes or drops over time.
