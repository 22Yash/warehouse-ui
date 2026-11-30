# System Design: Warehouse Management System

## 1. Interpretation of the Brief

This application manages a 5×5 shuttle warehouse (`A–E` by `1–5`). **A1 is a transient transfer point** where pallets enter and leave; the other **24 cells are storage locations**, each holding at most one pallet. Load and Unload complete immediately in software, and unloading removes a pallet from stock without a separate tray-clear step.

Business rules and role checks are enforced on the Django REST Framework API and backed by database constraints. The React + TypeScript UI mirrors those rules for usability. Local evaluation runs on SQLite (`SQLITE_PATH`); hosted deployment uses free HTTPS hosting (no payment card required) and a persistent Neon Postgres database.

---

## 2. Architecture and Data Relationships

- **Frontend (`warehouse-ui`):** React + TypeScript + Vite SPA communicating over JSON/HTTPS. Polls `/api/locations/` every 3 seconds while the tab is visible (using sequential `setTimeout`, `AbortController`, and immediate refetch after Load/Unload).
- **Backend (`warehouse-api`):** Django + DRF with thin views and domain logic in `warehouse/services.py`. SQLite locally (defaulting `SQLITE_PATH` to a local file and creating its parent directory if missing); Postgres via `DATABASE_URL` when hosted.

### Data Model

1. **`User` (custom `AbstractUser`):** `role` (`ADMIN` | `AUDITOR` | `TECHNICIAN`), `is_active` for soft deactivation.
2. **`Location` (25 rows):** `code` (`A1`–`E5`), `column`, `row`, `is_transfer_point` (`True` only on `A1`). Storing all 25 cells makes the map a simple loop with no special case for `A1`, keeps `StockMovement` foreign keys real, and lets grid changes happen in data rather than code. Capacity (`24`) is derived from non-transfer-point rows.
3. **`Pallet`:** `pallet_number`, `barcode`, `product_name`, `quantity`, `status` (`IN_STOCK` | `UNLOADED`), nullable `location` FK (`PROTECT`), `loaded_at`, `loaded_by`, `unloaded_at`, `unloaded_by`. Occupancy is derived from `IN_STOCK` rows so it cannot drift. On unload, rows are kept as `UNLOADED` with `location = null` so movement logs and fallback dashboard history keep their source record.
4. **`StockMovement` (append-only):** `pallet` FK, `action` (`LOAD` | `UNLOAD`), `from_location` FK, `to_location` FK, `performed_by` FK, `performed_at`.
5. **`Shuttle`:** `identifier`, `status`, `battery_percent` (`0–100`), `updated_at`.
6. **`DailyOccupancy`:** `date` (unique), `occupied`, `capacity`.

### Database Constraints (UI → API → DB)

The UI validates for fast feedback, `services.py` validates rules and fast-paths conflicts, and the database is the final lock:
- Conditional `UniqueConstraint`s (`status="IN_STOCK"`) on `Pallet(location)`, `Pallet(pallet_number)`, and `Pallet(barcode)` — guarantees one pallet per shelf under races while letting unloaded numbers/barcodes return later.
- `CheckConstraint`s for `IN_STOCK` ↔ non-null `location` / `UNLOADED` ↔ null `location`, `quantity >= 1`, `0 <= battery_percent <= 100`, and `0 <= occupied <= capacity`.
- Transfer-point guard (`A1` cannot hold stock) lives in `services.py` and is covered by tests.

---

## 3. Important Workflows, Permissions, and Failure Handling

- **Auth & Permissions:** DRF `TokenAuthentication` (`Authorization: Token <key>`), stored in `localStorage`. Default permission is `IsAuthenticated` (also set explicitly on `LocationListView`, `PalletDetailView`, `ShuttleListView`, `LogoutView`, and `MeView`); only `GET /health/` (runs `SELECT 1`) and `POST /api/auth/login/` are `AllowAny`. `IsTechnicianOrAdmin` gates Load/Unload; `IsAuditorOrAdmin` gates `/api/dashboard/*`; `IsAdminRole` gates `/api/users/*`. Django admin is mounted only when `DEBUG = True`.
- **User Admin & Safeguards:** Admin UI creates and assigns only `AUDITOR` and `TECHNICIAN` (admins are seeded via `seed_demo`). Removing access sets `is_active = False` to preserve stock attribution. The last active admin cannot be deactivated or demoted. Logout, deactivation, password reset, and role change delete the user's tokens.
- **Load:** Checks auth (`401`), role (`403`), field validation (`400`), location exists and is not `A1` (`400`), and fast-path occupied/duplicate stock (`409`). Creates `Pallet` and `StockMovement` (`A1 → destination`) inside `transaction.atomic()`, wrapped in `try / except IntegrityError` **outside** the atomic block. On `IntegrityError`, re-queries current DB state to build the specific `409` without parsing DB error text.
- **Unload:** Requires pallet `id` and the `location` code seen on screen. Inside `transaction.atomic()`, runs a conditional update on `(id, status="IN_STOCK", location__code)`. If `1` row updates, logs `StockMovement` (`location → A1`). If `0` rows update, re-queries and returns one of **three** distinct `409` codes:
  - `location_holds_other_pallet`: the specified location now holds a different `IN_STOCK` pallet.
  - `already_unloaded`: the pallet is already in `UNLOADED` state.
  - `pallet_not_at_location`: the pallet is still `IN_STOCK`, but is now recorded at another location.
- **Shuttle:** `GET /api/shuttles/` is read-only (`405` on writes) with loading, retry, and empty (`"No shuttle configured"`) UI states.
- **Validation & Error Contract:** `pallet_number` (`3–30` chars), `barcode` (`3–64`), `product_name` (`1–100`), `quantity` (integer `1–10,000`), `username` (`<= 150`), password (`12–128` chars, no whitespace). **Known behaviour:** `pallet_number` and `barcode` are stored trimmed but case-sensitive as entered, so `PLT-1` and `plt-1` are distinct values. API errors normalize to `{ code, message, fields }`: `400` shows inline field errors; `401` clears token and redirects to `/login` (except login form failures); `403` shows `"Not authorized"`; `409` refreshes the map while keeping Load form inputs; network/`5xx` errors retain last known data with a retry banner.
- **Seeding & Playwright:** `seed_demo` requires all six `EVAL_*` variables, upserts demo users, 25 locations, 1 shuttle, and 6 prior `DailyOccupancy` rows, and seeds sample pallets only when `Pallet` has zero rows (including unloaded rows). Playwright runs Chromium with `workers: 1`, no `webServer`, `EVAL_*` credentials, `list` + full `json` reporter (`PLAYWRIGHT_JSON_OUTPUT_FILE` or `test-results/results.json`), and 5 repeatable tests (Load, Auditor `403`, occupied `409`, two-session `<6s` sync assertion for the 3s poll, Unload).

---

## 4. Meaning of the Historical Chart

- **Daily value:** End-of-day occupied storage count in `Asia/Kolkata` (`timezone.localdate()`); `free = capacity - occupied`.
- **Window:** Today plus the previous 6 calendar days (7 bars, vertical scale derived from `capacity` = `24` in the seeded 5×5 grid, inline segment counts with short `<16px` segment counts shown above the bar stack, and a table view toggle).
- **Data sources:** **Today** is computed live from `IN_STOCK` pallets so it always matches the live occupied card. For **past days**, seeded `DailyOccupancy` rows take priority; any unseeded past day in the window is computed from `Pallet.loaded_at` / `unloaded_at` at that day's end. This keeps the chart working over 14+ hosted days without re-seeding or a scheduler.

---

## 5. Assumptions

- Admins can also perform Load and Unload (`"Access every feature"`).
- Shuttle status and battery are static database values, not updated by Load or Unload.
- The `12–128` character, no-whitespace password rule applied to all users is my own choice, extending the brief's demo-password rule for consistency.
- Load/Unload operations are instantaneous with no partial-failure hardware states.

---

## 6. Trade-offs and Known Limitations

- **DRF Token in `localStorage`:** Simple cross-origin auth and immediate DB revocation, at the cost of XSS readability (mitigated by text-only React rendering) and **no automatic token expiry**.
- **No login rate limiting** (deferred).
- **Cold-start `/api/auth/me/` failure on startup:** On a non-401 failure of `/api/auth/me/` (timeout or network error), the user state is cleared for that session and `ProtectedRoute` sends the user to `/login` without an explanation; the stored token is not deleted.
- **Last-admin guard under concurrency:** `accounts/services.py` locks only the target user row with `select_for_update()` (a no-op on SQLite) without locking all other active admin rows, so it is not race-proof under truly concurrent requests.
- **Postgres race proof scope:** PostgreSQL conflict handling (`IntegrityError` outside `transaction.atomic()`) was proven by a patched-fast-path unit test on SQLite (`test_race_bypassing_fast_path_hits_db_constraint_and_returns_clean_409`) plus sequential hosted checks against Neon Postgres, not by concurrent multi-request races against Postgres.
- **Retaining `UNLOADED` rows & single `role` field:** Preserves audit history and keeps permissions simple, at the cost of table growth and code changes if extra roles were ever needed.
- **3-second polling:** Meets the 5-second sync target simply, with up to ~3s lag and extra fetches on tab focus.
- **Hybrid 7-day history:** Initial 6-day sample history (`SAMPLE_HISTORY_OCCUPIED`) is synthetic, same-day load+unload cycles do not appear in end-of-day snapshots, and re-running `seed_demo` on a later day re-samples past days relative to `timezone.localdate()`.
- **Sequential Playwright (`workers: 1`):** Avoids self-inflicted shelf races; has no automated `/admin/users` or mobile (`360px`) E2E tests and was not run against the hosted app.
- **Free-tier sleep:** Render free web service sleeps after about 15 minutes idle, so the first request can take about 50 seconds.

---

## 7. Local vs. Hosted Differences

| Area | Local Evaluation | Hosted Deployment |
|---|---|---|
| **Database** | SQLite via `SQLITE_PATH` | Managed persistent Neon Postgres via `DATABASE_URL` |
| **Server & Runtime** | `python manage.py runserver --noreload`; Vite dev server (`npm start`) | `gunicorn config.wsgi:application --bind 0.0.0.0:$PORT`; static build (`npm run build`) |
| **DEBUG & Admin** | `DEBUG=True` (Django `/admin/` enabled) | `DEBUG=False` (Django `/admin/` disabled, JSON-only DRF) |
| **CORS & HTTPS** | Local `http://127.0.0.1:5173` / `localhost` | HTTPS; exact `CORS_ALLOWED_ORIGINS` (`https://` origin, no trailing slash); `TRUST_PROXY_SSL=true` |
| **Cold Start** | Instant local responses | Render free web service sleeps after ~15 min idle (~50s first request) |
| **Timezone** | `TIME_ZONE = "Asia/Kolkata"`, `USE_TZ = True` | `TIME_ZONE = "Asia/Kolkata"`, `USE_TZ = True` (Postgres stores UTC; Django converts to `Asia/Kolkata` for daily chart cutoffs) |
| **Locking & Queries** | SQLite file lock (`select_for_update()` is a no-op); ASCII `LIKE` is case-insensitive | Postgres row locks; `LIKE` is case-sensitive; different `IntegrityError` wording (handled by state re-query) |

SPA fallback for deep links works without a repo config file; I verified `/login` and `/dashboard` load directly in a private window.

---

## 8. Hosting Choices

- **API — Render free web service** (`https://warehouse-api-yash.onrender.com`): No payment card required according to Render's pricing/signup terms when checked; supports Python `3.14` + `gunicorn` and `/health/` checks, with ~15-minute idle sleep.
- **Database — Neon free Postgres**: Managed persistent Postgres with no payment card required and **no database expiry** (chosen over Render free Postgres, which expires after 30 days).
- **UI — Cloudflare (Workers static assets, *.workers.dev)** (`https://warehouse-ui.yashadoke.workers.dev/`): Free, no card was required at signup when checked, no sleep for static assets, and `VITE_API_BASE_URL` baked at build time. SPA fallback for deep links works without a repo config file; I verified `/login` and `/dashboard` load directly in a private window.

---

## 9. Deferred Work

WebSockets/SSE, token expiry/refresh rotation, login rate limiting, request idempotency keys, CSV/JSON audit export, table pagination, multi-shuttle support, and a nightly snapshot scheduler.

---

## 10. Credits

- **Frontend (`warehouse-ui/package.json`):** `react` (`^19.3.1`), `react-dom` (`^19.3.1`), `react-router-dom` (`^7.18.7`), `vite` (`^8.4.0`), `@vitejs/plugin-react` (`^6.3.0`), `typescript` (`^7.0.2`), `@types/node` (`^26.6.11`), `@types/react` (`^19.3.3`), `@types/react-dom` (`^19.3.0`), `@playwright/test` (`^1.65.1`).
  - **Charting & styling:** Hand-built SVG stacked bar chart (**no** charting library) and plain mobile-first CSS in `src/styles/app.css` (**no** UI component library, CSS framework, or state library).
- **Backend (`warehouse-api/requirements.txt`):** `Django==6.1.3`, `djangorestframework==3.18.3`, `django-cors-headers==4.9.0`, `dj-database-url==3.1.2`, `psycopg==3.3.9`, `psycopg-binary==3.3.9`, `gunicorn==27.0.1`, `asgiref==3.13.0`, `sqlparse==0.6.1`, `tzdata==2026.6`.
- **My contribution:** Code was written with AI assistance and reviewed, corrected, and tested by me. All domain interpretation, schema and constraint design, workflow/concurrency logic, security rules, and final verification decisions are my own.
