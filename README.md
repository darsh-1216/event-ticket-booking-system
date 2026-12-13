# StagePass — Event Ticket Booking System

A full-stack **MERN** (MongoDB, Express.js, React.js, Node.js) event discovery and ticket booking application built with strict **Test-Driven Development (Red-Green-Refactor)**, atomic concurrency-safe seat management, JWT role-based access control, and a responsive Tailwind CSS UI.

---

## Features

### User Features
- **Authentication**: Register (always assigned `user` role) and sign in with JWT persistence.
- **Upcoming Events Dashboard**: Browse upcoming events sorted chronologically with formatted pricing, dates, and live seat counts.
- **Multi-Criteria Search & Filtering**: Debounced name search, venue partial match, category filter (`concert`, `conference`, `sports`, `theatre`), date range, and price range with pagination.
- **Ticket Booking**: Interactive booking modal with quantity stepper (`1` to `seatsAvailable`), live total calculation, automatic disablement for sold-out or already-started events, and instant seat updates.
- **My Bookings**: View personal booking history (newest first) with historical price snapshots, status badges (`confirmed` / `cancelled`), and confirmation-guarded cancellation for upcoming confirmed bookings.

### Admin Features
- **Role-Protected Admin Panel**: Accessible only to authenticated `admin` accounts.
- **Event Lifecycle Management**: Create events with unique `eventCode`, edit event details, delete events (blocked with `409 Conflict` if confirmed bookings exist), and atomically add seats (`add-seats`).
- **Admin Seeding CLI**: Seed an initial admin account securely via environment variables (`npm run seed:admin`).

---

## Technology Stack

- **Backend**: Node.js (ES6+ Modules), Express.js, Mongoose, MongoDB Atlas, Zod, JWT (`jsonwebtoken`), `bcryptjs`, `helmet`, `express-rate-limit`
- **Frontend**: React 19 (Vite), React Router DOM, Tailwind CSS v4 (`@tailwindcss/vite`), Axios, Lucide React
- **Testing & Quality**: Jest + Supertest (backend), Vitest + React Testing Library + jsdom (frontend), ESLint, Prettier

---

## Architecture & Folder Structure

The backend uses a strict layered architecture (`routes -> controllers -> services -> models`) with centralized error normalization and validation:

```text
event-ticket-booking-system/
├── backend/
│   ├── src/
│   │   ├── config/
│   │   │   └── database.js        # MongoDB Atlas connection (dev/prod vs test isolation)
│   │   ├── controllers/           # Thin HTTP request/response handlers
│   │   ├── middleware/            # Auth, RBAC, Zod validation, sanitize, rateLimit, error/404
│   │   ├── models/                # Mongoose schemas & indexes (User, Event, Booking)
│   │   ├── routes/                # Express route definitions
│   │   ├── scripts/
│   │   │   └── seedAdmin.js       # Admin account seeder (npm run seed:admin)
│   │   ├── services/              # Core business logic & atomic DB updates
│   │   ├── utils/                 # AppError, asyncHandler, injectable clock
│   │   ├── validators/            # Zod schemas
│   │   ├── app.js                 # Express app (importable without starting HTTP listener)
│   │   └── server.js              # Connects DB first, then starts HTTP server
│   ├── tests/                     # Jest + Supertest suites & test helpers
│   ├── jest.config.js             # Coverage thresholds (90%+) & sequential test DB config
│   └── .env.example
├── frontend/
│   ├── src/
│   │   ├── api/                   # Axios instance, JWT interceptor, 401 handler
│   │   ├── components/            # Navbar, EventCard, EventFilters, BookingModal, ConfirmDialog, Guards
│   │   ├── context/               # AuthContext with localStorage persistence
│   │   ├── pages/                 # Login, Register, EventsDashboard, MyBookings, AdminEvents
│   │   ├── utils/                 # Currency/date formatters
│   │   └── App.jsx                # SPA router
│   ├── vitest.config.js
│   └── .env.example
├── docs/
│   ├── screenshots/               # Application screenshots
│   └── test-report.md             # Full backend & frontend test and coverage report
├── prompts/
│   └── README.txt                 # Placeholder for author's exported AI chat history
└── README.md
```

---

## Prerequisites & Local Setup

### Prerequisites
- **Node.js** v18+ (tested on v25.4.0) and **npm**
- **MongoDB Atlas** cluster (or local MongoDB instance) with separate databases for development (`event_ticket_booking`) and testing (`event_ticket_booking_test`)

### 1. Clone & Install Dependencies

```bash
git clone https://github.com/darsh-1216/event-ticket-booking-system.git
cd event-ticket-booking-system

cd backend && npm install
cd ../frontend && npm install
```

### 2. Environment Configuration

Copy the example environment files and populate your credentials:

```bash
# Backend
cp backend/.env.example backend/.env

# Frontend
cp frontend/.env.example frontend/.env
```

#### `backend/.env` Variables
| Variable | Description | Example |
| --- | --- | --- |
| `PORT` | Backend HTTP port | `5000` |
| `MONGODB_URI` | MongoDB Atlas URI for dev/prod | `mongodb+srv://user:pass@cluster.mongodb.net/event_ticket_booking` |
| `MONGODB_TEST_URI` | Dedicated MongoDB test URI | `mongodb+srv://user:pass@cluster.mongodb.net/event_ticket_booking_test` |
| `CLIENT_URL` | Allowed CORS frontend origin | `http://localhost:5173` |
| `JWT_SECRET` | Secret key for signing JWTs | `replace_with_a_strong_random_secret` |
| `JWT_EXPIRES_IN` | JWT expiration window | `7d` |
| `ADMIN_NAME` | Seeded admin display name | `System Admin` |
| `ADMIN_EMAIL` | Seeded admin login email | `admin@example.com` |
| `ADMIN_PASSWORD` | Seeded admin password | `replace_with_strong_admin_password` |

#### `frontend/.env` Variables
| Variable | Description | Example |
| --- | --- | --- |
| `VITE_API_URL` | Backend REST API base URL | `http://localhost:5000/api` |

### 3. Seed an Admin Account

```bash
cd backend
npm run seed:admin
```

### 4. Run Development Servers

```bash
# Terminal 1 — Backend (http://localhost:5000)
cd backend
npm run dev

# Terminal 2 — Frontend (http://localhost:5173)
cd frontend
npm run dev
```

### 5. Run Tests, Coverage & Linting

```bash
# Backend tests, coverage & lint
cd backend
npm test
npm run test:coverage
npm run lint

# Frontend tests, coverage, lint & production build
cd frontend
npm test
npm run test:coverage
npm run lint
npm run build
```

---

## API Documentation

Base URL: `http://localhost:5000/api`

All protected endpoints require `Authorization: Bearer <token>`.
Standard error shape:

```json
{
  "success": false,
  "message": "Descriptive error message",
  "errors": [{ "field": "tickets", "message": "At least 1 ticket must be booked" }]
}
```

### Health & Auth

| Method | Endpoint | Auth / Role | Request Body | Responses |
| --- | --- | --- | --- | --- |
| `GET` | `/health` | Public | — | `200` `{ status: "ok", message }` |
| `POST` | `/auth/register` | Public | `{ name, email, password }` | `201` `{ success: true, data: { user, token } }`, `400`, `409` |
| `POST` | `/auth/login` | Public | `{ email, password }` | `200` `{ success: true, data: { user, token } }`, `400`, `401` |

### Events

| Method | Endpoint | Auth / Role | Request / Query | Responses |
| --- | --- | --- | --- | --- |
| `GET` | `/events` | Auth (`user`/`admin`) | `?page=1&limit=12` | `200` `{ success: true, data: [...], pagination }`, `400`, `401` |
| `GET` | `/events/search` | Auth (`user`/`admin`) | `?name=&venue=&category=&startDate=&endDate=&minPrice=&maxPrice=&page=1&limit=12` | `200` `{ success: true, data: [...], pagination }`, `400`, `401` |
| `POST` | `/events` | Admin | `{ eventCode, name, venue, category, date, ticketPrice, seatsAvailable }` | `201` `{ success: true, data: event }`, `400`, `401`, `403`, `409` |
| `PUT` | `/events/:id` | Admin | Partial event fields | `200` `{ success: true, data: event }`, `400`, `401`, `403`, `404`, `409` |
| `DELETE` | `/events/:id` | Admin | — | `200` `{ success: true, message, data }`, `400`, `401`, `403`, `404`, `409` |
| `POST` | `/events/:id/add-seats` | Admin | `{ seats }` (int `>= 1`) | `200` `{ success: true, data: event }`, `400`, `401`, `403`, `404` |

### Bookings

| Method | Endpoint | Auth / Role | Request Body | Responses |
| --- | --- | --- | --- | --- |
| `POST` | `/events/:id/book` | Auth (`user`/`admin`) | `{ tickets }` (int `>= 1`) | `201` `{ success: true, data: booking }`, `400`, `401`, `404`, `409` |
| `GET` | `/bookings/me` | Auth (`user`/`admin`) | — | `200` `{ success: true, data: [...] }`, `401` |
| `POST` | `/bookings/:id/cancel` | Owner only | — | `200` `{ success: true, data: booking }`, `400`, `401`, `403`, `404`, `409` |

---

## Business Rules & Design Decisions

1. **Atomic Seat Reservation (`findOneAndUpdate`) & Compensating Rollback**:
   - Booking uses `Event.findOneAndUpdate({ _id, date: { $gt: now }, seatsAvailable: { $gte: tickets } }, { $inc: { seatsAvailable: -tickets } })` so concurrent requests can never oversell seats.
   - If `Booking.create()` fails after seats are decremented, a compensating `$inc` rollback restores the seats immediately.
2. **Atomic Double-Cancel Prevention**:
   - Cancellation atomically transitions `status` via `Booking.findOneAndUpdate({ _id, user, status: 'confirmed' }, { $set: { status: 'cancelled' } })` so simultaneous cancel requests cannot refund seats twice.
3. **Price Snapshot Immutability**:
   - `totalPrice` is calculated and stored at booking creation time (`ticketPrice * tickets`); later admin price edits never alter historical bookings.
4. **Event Deletion Rule**:
   - Deleting an event with active `confirmed` bookings is blocked with `409 Conflict` so ticket holders are not silently orphaned. Events with no bookings or only `cancelled` bookings can be deleted cleanly.
5. **Event Seat Updates**:
   - `PUT /api/events/:id` prevents negative `seatsAvailable` (enforcing integer `>= 0`); routine capacity increases are performed atomically via `POST /api/events/:id/add-seats`.
6. **Unique Event Code & Route Ordering**:
   - `eventCode` is normalized to uppercase and enforced via a unique MongoDB index (`409` error handling).
   - Static `/api/events/search` is registered before `/api/events/:id` routes, and regex special characters in `name`/`venue` are escaped before querying.
7. **Deterministic Mockable Clock**:
   - `src/utils/clock.js` provides an injectable `now()` provider used across event listing, search, booking, and cancellation cutoffs so time-based tests remain deterministic without monkeypatching `Date`.
8. **MongoDB Atlas SRV Resolution Resilience**:
   - `src/config/database.js` connects using `MONGODB_URI` (or `MONGODB_TEST_URI` when `NODE_ENV=test`), and includes a DNS-over-HTTPS SRV/TXT fallback specifically when Node's `c-ares` resolver receives `ECONNREFUSED` on Windows environments.

---

## TDD Process & Test Report

This project was developed slice-by-slice following strict **Red → Green → Refactor** discipline:
- **`test:` commits** introduce failing tests verified against the missing/incomplete behavior first.
- **`feat:` commits** implement the minimal code required to turn the full suite green.
- **`refactor:` commits** clean up duplication and structure while keeping all tests green.

Inspect the progression in Git history:

```bash
git log --oneline
```

### Summary Results
- **Backend**: **15/15 suites, 78/78 tests passing** — **98.29% Statements / 98.22% Lines / 100% Functions**
- **Frontend**: **10/10 suites, 32/32 tests passing** — **87.59% Statements / 89.74% Lines**

See [docs/test-report.md](docs/test-report.md) for the full breakdown and coverage tables.

---

## Screenshots

Screenshots are stored in `docs/screenshots/` *(capture/add live browser screenshots using `docs/screenshots/` filenames below)*:
- `docs/screenshots/login.png` — Login & Registration view
- `docs/screenshots/dashboard.png` — Upcoming Events dashboard
- `docs/screenshots/search-filter.png` — Search & multi-filter results
- `docs/screenshots/booking-modal.png` — Ticket quantity selector & booking confirmation modal
- `docs/screenshots/my-bookings.png` — My Bookings with conditional cancellation
- `docs/screenshots/admin-panel.png` — Admin Event Management panel
- `docs/screenshots/mobile-view.png` — Responsive mobile layout

---

## My AI Usage

### Tools Used
- **Antigravity** (AI coding agent) for iterative TDD implementation, debugging, and refactoring across the backend and frontend.
- **ChatGPT / Claude** for initial assessment breakdown, edge-case brainstorming, and structuring vertical TDD slices.
- *[Author placeholder: add exact personal sessions, dates, and any additional tools used here.]*

### How AI Was Used
1. **Planning & Slice Decomposition**: Broke the assessment requirements into 25 small vertical slices across backend APIs, concurrency/security edge cases, and React SPA components.
2. **Test Drafting (Red Phase)**: Drafted Supertest/Jest integration tests (including `Promise.all` concurrency tests and mockable clock checks) and Vitest/React Testing Library component tests prior to writing implementation code.
3. **Implementation & Refactoring**: Generated Mongoose schemas, Zod validators, Express services/controllers, Axios interceptors, and Tailwind UI components, followed by extracting shared helpers (`AuthLayout`, `AlertBanner`, `buildAuthResponse`, `findPaginatedUpcomingEvents`).
4. **Debugging**: Diagnosed Windows `c-ares` `querySrv ECONNREFUSED` errors against MongoDB Atlas, React 19 ESLint compiler purity/effect rules (`react-hooks/set-state-in-effect`, `react-hooks/purity`), and Vitest `mockResolvedValueOnce` queue leakage across tests.

### Where I Reviewed & Corrected AI Output
- Verified every Red phase actually failed for the intended assertion/missing route rather than syntax or import mistakes.
- Corrected Vitest mock cleanup (`vi.resetAllMocks()` instead of `vi.clearAllMocks()`), fixed Jest worker isolation (`maxWorkers: 1`) so suites sharing `event_ticket_booking_test` do not clear each other's data mid-run, and updated `express-rate-limit` to named imports to eliminate runtime deprecation warnings.
- Reviewed security boundaries to ensure `.env` credentials were never logged or committed to Git.
- *[Author placeholder: add your personal observations, edits, and reflections on reviewing the AI output here.]*

### Reflection on AI Impact
- **Benefits**: Significantly accelerated boilerplate scaffolding, comprehensive edge-case test generation, and cross-stack consistency between backend Zod schemas and frontend form validation.
- **Limits & Risks**: AI-generated tests can still suffer from brittle text matchers or shared-mock state leaks if not carefully isolated, and environment-specific issues (like Windows DNS behavior or React 19 compiler lint rules) still require hands-on engineering diagnosis.

> Full exported AI conversation logs are stored in the [`prompts/`](prompts/README.txt) folder.

---

## Deployment

- **Deployment URL:** https://event-ticket-booking-system-jet.vercel.app/

### Admin Login Credentials

| Field | Credentials |
|---|---|
| Email | `admin@eventbooking.local` |
| Password | `Admin@123456!` |

