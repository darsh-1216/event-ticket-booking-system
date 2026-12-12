# Test & Coverage Report — Event Ticket Booking System

## Summary

| Suite | Command | Test Files / Suites | Total Tests | Passed | Failed |
| --- | --- | --- | --- | --- | --- |
| Backend (Jest + Supertest) | `cd backend && npm run test:coverage` | 15 | 78 | 78 | 0 |
| Frontend (Vitest + RTL) | `cd frontend && npm run test:coverage` | 10 | 32 | 32 | 0 |
| **Total** | — | **25** | **110** | **110** | **0** |

---

## Backend Test Suites & Coverage

Command:

```bash
cd backend
npm run test:coverage
```

Database target: MongoDB Atlas (`event_ticket_booking_test` via `MONGODB_TEST_URI`, isolated from `event_ticket_booking`).

### Backend Suites (15/15 Passed, 78/78 Tests Passed)
- `tests/health.test.js` — Test DB isolation & `GET /api/health`
- `tests/coreInfrastructure.test.js` — `AppError`, `asyncHandler`, mockable clock, `notFoundHandler`, `errorHandler`
- `tests/auth.register.test.js` — Registration, bcrypt hashing, email normalization, role forcing (`user`), 409 duplicate email, validation
- `tests/auth.login.test.js` — Login, JWT payload verification, uniform 401 message, validation
- `tests/auth.middleware.test.js` — Missing/malformed/tampered/expired/orphaned JWTs, RBAC `authorizeRoles`
- `tests/events.create.test.js` — Admin event creation, unique `eventCode` index & 409 handling, field/date validation
- `tests/events.list.test.js` — Upcoming-only filtering, ascending date sort, pagination, auth required
- `tests/events.search.test.js` — Name/venue regex-safe search, category/date/price filters, combined queries, range validation
- `tests/events.update.test.js` — Partial updates, ObjectId validation, 404, duplicate `eventCode` 409, non-negative constraints
- `tests/events.delete.test.js` — Admin delete, 409 conflict when confirmed bookings exist, allows delete with cancelled bookings
- `tests/events.addSeats.test.js` — Atomic seat increments (`$inc`), whole-number `>= 1` validation
- `tests/bookings.book.test.js` — Ticket count validation, sold-out/past-event rejection, price snapshot invariance, `Promise.all` concurrency safety, compensating rollback
- `tests/bookings.me.test.js` — User isolation, newest-first sorting, populated event fields
- `tests/bookings.cancel.test.js` — Owner-only 403, past-event cutoff, atomic `confirmed -> cancelled` transition, concurrent double-cancel protection, rollback on refund failure
- `tests/e2e.security.test.js` — Helmet headers, NoSQL operator sanitization, auth rate limiting, full E2E lifecycle

### Backend Coverage Table (Jest V8 / Istanbul)

| Scope | % Stmts | % Branch | % Funcs | % Lines |
| --- | --- | --- | --- | --- |
| **All files** | **98.29%** | **87.00%** | **100.00%** | **98.22%** |
| `src/app.js` | 100.00% | 50.00% | 100.00% | 100.00% |
| `src/controllers/*` | 100.00% | 100.00% | 100.00% | 100.00% |
| `src/middleware/*` | 97.82% | 85.89% | 100.00% | 97.70% |
| `src/models/*` | 96.66% | 50.00% | 100.00% | 96.66% |
| `src/routes/*` | 100.00% | 100.00% | 100.00% | 100.00% |
| `src/services/*` | 99.11% | 88.73% | 100.00% | 99.09% |
| `src/utils/*` | 91.30% | 50.00% | 100.00% | 88.88% |
| `src/validators/*` | 100.00% | 100.00% | 100.00% | 100.00% |

Configured Jest `coverageThreshold`: **90%** minimum for statements, functions, and lines globally and per layer (`services`, `controllers`, `middleware`).

---

## Frontend Test Suites & Coverage

Command:

```bash
cd frontend
npm run test:coverage
```

### Frontend Suites (10/10 Passed, 32/32 Tests Passed)
- `src/api/client.test.js` — Bearer token injection, 401 session clearing, auth endpoint exemption
- `src/context/AuthContext.test.jsx` — Session hydration, admin role detection, login/logout, corrupted storage recovery
- `src/components/NavigationAndRoutes.test.jsx` — `ProtectedRoute`, `AdminRoute`, role-based `Navbar` links & logout
- `src/pages/AuthPages.test.jsx` — Login/Register validation, loading states, API error display, redirects
- `src/pages/EventsDashboardPage.test.jsx` — Loading skeletons, formatted cards, empty state, error retry
- `src/pages/EventsDashboardPage.search.test.jsx` — 300ms debounced search, category/venue/price filters, clear filters, range validation
- `src/components/BookingModal.test.jsx` — Disabled `Book` buttons (sold out / started), ticket stepper, live seat decrement, modal error alert
- `src/pages/MyBookingsPage.test.jsx` — Empty state, conditional `Cancel booking` visibility, confirm dialog, live status transition
- `src/pages/AdminEventsPage.test.jsx` — Create/edit event validation, add-seats workflow, delete confirmation dialog
- `src/App.test.jsx` — End-to-end router shell & auth redirects

### Frontend Coverage Table (Vitest `@vitest/coverage-v8`)

| Scope | % Stmts | % Branch | % Funcs | % Lines |
| --- | --- | --- | --- | --- |
| **All files** | **87.59%** | **79.42%** | **84.84%** | **89.74%** |
| `src/App.jsx` | 100.00% | 100.00% | 100.00% | 100.00% |
| `src/api/client.js` | 88.09% | 76.66% | 77.77% | 90.00% |
| `src/components/*` | 85.00% | 78.75% | 71.05% | 87.09% |
| `src/context/AuthContext.jsx` | 96.66% | 87.50% | 100.00% | 96.42% |
| `src/pages/*` | 87.42% | 80.09% | 88.57% | 89.61% |
| `src/utils/formatters.js` | 88.88% | 66.66% | 100.00% | 100.00% |

---

## Live End-to-End Sanity Verification

Verified against running backend (`http://localhost:5000`) + frontend (`http://localhost:5173`) connected to MongoDB Atlas (`event_ticket_booking`):
- Frontend Vite dev server responded `HTTP 200`
- `GET /api/health` returned `ok`
- Seeded admin (`npm run seed:admin`) logged in (`role: admin`) and created `SANITY-01`
- Registered test user booked 2 tickets (`totalPrice: 100`), cancelled booking (`status: cancelled`), and admin cleaned up the sanity event

