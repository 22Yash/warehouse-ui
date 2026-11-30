# Warehouse Management System UI

React + TypeScript + Vite single-page application for managing a 5x5 shuttle warehouse (`A1`–`E5`). Supports role-based login, a live-polling 5x5 warehouse map with Load/Unload workflows (`A1` transfer point excluded from storage), shuttle status viewing, an auditor occupancy dashboard with 7-day history and table views, and admin user management.

## Links

- **UI repository:** https://github.com/22Yash/warehouse-ui
- **API repository:** https://github.com/22Yash/warehouse-api
- **API README:** https://github.com/22Yash/warehouse-api#readme (or `../warehouse-api/README.md` when both repos are checked out side by side)
- **Hosted UI:** https://warehouse-ui.yashadoke.workers.dev/
- **Hosted Login URL:** https://warehouse-ui.yashadoke.workers.dev/login
- **Hosted API:** https://warehouse-api-yash.onrender.com (health check: https://warehouse-api-yash.onrender.com/health/)
- **Design & Decisions:** [DESIGN.md](./DESIGN.md)
- **AI Usage Log:** [AI_USAGE.md](./AI_USAGE.md)

## Demo Users

Passwords are provided only in the submission form and are never committed to either repository.

| Role | Username | Access Summary |
|---|---|---|
| `ADMIN` | `demo_admin` | Full access: Map, Load/Unload, Shuttle, Dashboard, User Management |
| `AUDITOR` | `demo_auditor` | Read-only Map, Shuttle, and Auditor Dashboard (no Load/Unload) |
| `TECHNICIAN` | `demo_technician` | Map with Load/Unload and Shuttle (no Dashboard or User Management) |

## Supported Runtimes

- **Node.js:** `v26.13.1`
- **Python (for `warehouse-api`):** `3.14` (Django `6.1` officially supports Python `3.12–3.14`)

## Routes

- `/login` — Sign-in page
- `/` — 5x5 Warehouse Map with 3-second polling, Load dialog, pallet detail panel, and Unload confirmation (all authenticated roles; Load/Unload for `TECHNICIAN` and `ADMIN` only)
- `/shuttle` — Read-only Shuttle Status page with battery indicator and manual refresh (all authenticated roles)
- `/dashboard` — Auditor dashboard with summary stat cards, 7-day occupancy chart + table toggle, sortable/filterable pallet table, and recent activity (`AUDITOR` and `ADMIN` only)
- `/admin/users` — User administration: create Auditor/Technician, change role, deactivate/reactivate, and reset password (`ADMIN` only)

## How to Run Locally

1. **Start the backend API** (see https://github.com/22Yash/warehouse-api#readme for full setup, PowerShell/bash env examples, and required `EVAL_*` variables). In `warehouse-api`, run in order:

   ```powershell
   # Set DEBUG="True", SECRET_KEY, and all six EVAL_* variables in your shell first
   python manage.py migrate --noinput
   python manage.py seed_demo
   python manage.py runserver 127.0.0.1:8000 --noreload
   ```

2. **Install UI dependencies and start the dev server** in `warehouse-ui`:

   ```powershell
   npm install
   $env:HOST = "127.0.0.1"
   $env:PORT = "5173"
   $env:VITE_API_BASE_URL = "http://127.0.0.1:8000"
   npm start
   ```

   (`export HOST=127.0.0.1 PORT=5173 VITE_API_BASE_URL=http://127.0.0.1:8000` on bash.)

## Environment Variables

See `.env.example` for local dev placeholders (never commit `.env`):

| Variable | Scope | Meaning & Precedence |
|---|---|---|
| `HOST` | Vite dev server | Host interface to bind (`vite.config.ts`; defaults to `127.0.0.1`). |
| `PORT` | Vite dev server | Port to bind (`vite.config.ts`; defaults to `5173`, `strictPort: true`). |
| `VITE_API_BASE_URL` | Vite dev/build | **1st** API URL precedence in `vite.config.ts` (`process.env`, then `.env*`). Fixed at `npm start` or `npm run build` time, not browser runtime; trailing slashes are stripped. |
| `API_BASE_URL` | Vite + Playwright | **2nd** API URL fallback in `vite.config.ts`; primary backend origin for Playwright helper requests (`tests/helpers/env.ts`, default `http://127.0.0.1:8000`). |
| `REACT_APP_API_BASE_URL` | Vite dev/build | **3rd** API URL fallback in `vite.config.ts` (if both above are unset, defaults to `http://127.0.0.1:8000`). |
| `UI_BASE_URL` | Playwright | **1st** UI target URL precedence in `playwright.config.ts`. |
| `BASE_URL` | Playwright | **2nd** UI target URL fallback in `playwright.config.ts` (defaults to `http://127.0.0.1:5173`). |
| `PLAYWRIGHT_JSON_OUTPUT_FILE` | Playwright | Output path for Playwright's full `json` reporter (defaults to `test-results/results.json`). |
| `EVAL_ADMIN_USERNAME`, `EVAL_ADMIN_PASSWORD` | Seed + Playwright | Disposable admin credentials matching the seeded backend. |
| `EVAL_AUDITOR_USERNAME`, `EVAL_AUDITOR_PASSWORD` | Seed + Playwright | Disposable auditor credentials matching the seeded backend. |
| `EVAL_TECHNICIAN_USERNAME`, `EVAL_TECHNICIAN_PASSWORD` | Seed + Playwright | Disposable technician credentials matching the seeded backend. |

## Playwright End-to-End Tests

Install Chromium once before running the tests locally:

```powershell
npx playwright install chromium
```

Set target URLs and disposable `EVAL_*` credentials matching your seeded backend, then run:

```powershell
$env:UI_BASE_URL = "http://127.0.0.1:5173"
$env:API_BASE_URL = "http://127.0.0.1:8000"
$env:EVAL_ADMIN_USERNAME = "demo_admin"
$env:EVAL_ADMIN_PASSWORD = "<your-local-admin-password>"
$env:EVAL_AUDITOR_USERNAME = "demo_auditor"
$env:EVAL_AUDITOR_PASSWORD = "<your-local-auditor-password>"
$env:EVAL_TECHNICIAN_USERNAME = "demo_technician"
$env:EVAL_TECHNICIAN_PASSWORD = "<your-local-technician-password>"
npm test
```

`playwright.config.ts` runs Chromium with `workers: 1`, `fullyParallel: false`, `retries: 0`, and `[['list'], ['json', ...]]`, writing a full JSON report to `PLAYWRIGHT_JSON_OUTPUT_FILE` (or `test-results/results.json`).

### Test Coverage

- `T1`: Technician logs in through the UI, loads a pallet into a free shelf, and confirms the map cell shows Occupied with the pallet number.
- `T2`: Auditor sees no Load button and gets `403` on direct `POST /api/pallets/load/`; technician navigating to `/dashboard` sees `"Not authorized"`.
- `T3`: Direct `POST /api/pallets/load/` to an occupied shelf returns `409 location_occupied` without overwriting stock, and the Load dialog clears the destination and warns `"was just taken, choose another"` when a selected shelf fills during polling.
- `T4`: Two separate browser contexts verify an auditor's open map reflects a pallet loaded via API within 6 seconds without fixed sleeps.
- `T5`: Technician opens an occupied cell panel, confirms Unload, and verifies the cell returns to Free.

### Recorded Test Results

Cleanup (`afterEach` unload via API) left seeded data unchanged. Playwright was run against the local SQLite backend and has not been run against the hosted app.

| Command | Environment | Passed | Failed | Skipped | Notes |
|---|---|---|---|---|---|
| `npm test` (Run 1, 2026-11-30) | Local Chromium (`127.0.0.1:5173` ↔ `127.0.0.1:8000`, SQLite) | 5 | 0 | 0 | Total `58.2s` (`T1 9.9s`, `T2 10.7s`, `T3 11.5s`, `T4 10.8s`, `T5 7.0s`). |
| `npm test` (Run 2, 2026-11-30) | Local Chromium (`127.0.0.1:5173` ↔ `127.0.0.1:8000`, SQLite) | 5 | 0 | 0 | Run straight after Run 1 (`T1 12.4s`, `T2 20.3s`, `T3 14.8s`, `T4 14.4s`, `T5 9.4s`). |

### Known Gaps

- No Playwright E2E test for `/admin/users` UI workflows (covered by Django API tests in `warehouse-api`).
- No Playwright E2E test for `/shuttle` or `/dashboard` UI pages (covered by Django API tests).
- No automated mobile (`360px`) viewport or keyboard focus-trap Playwright tests (verified by hand).
- Sequential (`workers: 1`) local runs do not exercise multi-process concurrent PostgreSQL races.
- Playwright was not run against the hosted deployment.

## Hosting Notes

- **API:** Hosted on a Render free web service (`https://warehouse-api-yash.onrender.com`, health endpoint `/health/`). Free-tier instances sleep after about 15 minutes of idle time; the first wake request can take about 50 seconds.
- **Database:** Hosted on Neon free Postgres (`DATABASE_URL` configured in Render).
- **UI:** Hosted on Cloudflare (Workers static assets, *.workers.dev) (`https://warehouse-ui.yashadoke.workers.dev/`), built with `VITE_API_BASE_URL` pointing to the hosted API (free, no card was required at signup when checked, no sleep for static assets).
- **SPA deep-link fallback:** SPA fallback for deep links works without a repo config file; I verified `/login` and `/dashboard` load directly in a private window.
- **Hosted DB initialization:** Migrations (`python manage.py migrate --noinput`) and demo seeding (`python manage.py seed_demo`) were run once from a developer machine against the Neon `DATABASE_URL` in a temporary shell session (no credentials stored in files).

## Known Limitations

- Auth tokens are stored in `localStorage` and do not auto-expire (revoked server-side on logout, deactivation, role change, or password reset).
- No login rate limiting is implemented.
- On a non-401 failure of `/api/auth/me/` (timeout or network error) at startup, the user state is cleared for that session and `ProtectedRoute` sends the user to `/login` without an explanation; the stored token is not deleted.
- The last-active-admin guard (`accounts/services.py`) checks for other active admins without locking all active admin rows (and SQLite ignores `select_for_update()`), so it is not race-proof under truly concurrent requests.
- Playwright runs sequentially on `workers: 1`, has no admin-user or mobile viewport E2E specs, and was not run against the hosted app.
- PostgreSQL duplicate/conflict race recovery (`IntegrityError` outside `transaction.atomic()`) was proven by a patched-fast-path unit test on SQLite plus sequential hosted checks against Neon Postgres, not by concurrent multi-request races against Postgres.
- The 6-day seed history is synthetic (`SAMPLE_HISTORY_OCCUPIED`); re-running `seed_demo` on a later calendar day overwrites the previous 6 days relative to the current date.
- Render free-tier hosting sleeps after about 15 minutes idle, causing ~50-second first-request cold starts.
