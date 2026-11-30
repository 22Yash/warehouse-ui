# Warehouse Management System UI

React + TypeScript + Vite frontend for the 5x5 Warehouse Management System.

- Design & decisions: [DESIGN.md](./DESIGN.md)
- AI usage log: [AI_USAGE.md](./AI_USAGE.md)

## Supported Runtime

- **Node.js:** `v26.13.1` (verified with `npm 11.20.0`)

## Local Setup

```powershell
npm install
```

## Environment Variables

See `.env.example` for placeholders:

- `HOST`: Dev server host (defaults to `127.0.0.1` in `vite.config.ts`)
- `PORT`: Dev server port (defaults to `5173` in `vite.config.ts`; `strictPort: true` fails if already in use)
- `VITE_API_BASE_URL`: Backend API origin (falls back to `API_BASE_URL`, then `REACT_APP_API_BASE_URL`, then `http://127.0.0.1:8000`). **Fixed at dev-server start (`npm start`) or production build time (`npm run build`)**, not dynamically at browser runtime.

## Routes

- `/login` — Sign-in page
- `/` — 5×5 Warehouse Map with 3-second polling, Load dialog, pallet detail panel, and Unload confirmation (all authenticated roles; Load/Unload for `TECHNICIAN` and `ADMIN` only)
- `/shuttle` — Read-only Shuttle Status page with battery indicator and manual refresh (all authenticated roles)
- `/dashboard` — Auditor dashboard with summary stat cards, 7-day occupancy chart + table toggle, sortable/filterable pallet table, and recent activity (`AUDITOR` and `ADMIN` only)
- `/admin/users` — User administration: create Auditor/Technician, change role, deactivate/reactivate, and reset password (`ADMIN` only)

## Run Locally

```powershell
$env:HOST = "127.0.0.1"
$env:PORT = "5173"
$env:VITE_API_BASE_URL = "http://127.0.0.1:8000"
npm start
```

## Playwright End-to-End Tests

Install the Chromium browser once before running tests locally:

```powershell
npx playwright install chromium
```

Set the UI/API target URLs and disposable `EVAL_*` credentials matching your seeded backend (never commit real passwords), then run `npm test`:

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

### Reporting

`playwright.config.ts` uses `[['list'], ['json', { outputFile: process.env.PLAYWRIGHT_JSON_OUTPUT_FILE || 'test-results/results.json' }]]` so `npm test` always emits a **full JSON report** (not failure-only), respecting `PLAYWRIGHT_JSON_OUTPUT_FILE` when supplied by an evaluator and writing to gitignored `test-results/results.json` otherwise.

### Test Coverage

- `T1`: Technician UI login and Load dialog submission updates the map cell to Occupied with the pallet number.
- `T2`: Auditor sees no Load button, receives `403` on direct `POST /api/pallets/load/`, and technician visiting `/dashboard` sees `"Not authorized"`.
- `T3`: Direct API `409 location_occupied` leaves existing stock intact, and UI Load dialog shows `"was just taken, choose another"` when a selected shelf is occupied during polling.
- `T4`: Two separate browser contexts verify an auditor's open map reflects a newly loaded pallet within 6 seconds without fixed sleeps.
- `T5`: Technician selects an occupied cell, confirms Unload, and verifies the cell returns to Free.

### Recorded Test Results

| Command | Environment | Passed | Failed | Skipped | Notes |
|---|---|---|---|---|---|
| `npm test` | Local Chromium (`127.0.0.1:5173` ↔ `127.0.0.1:8000`) | _TBD (run locally)_ | _TBD_ | _TBD_ | _Fill after running `npm test`_ |

### Known Gaps

- No Playwright E2E test for the `/admin/users` UI workflows (covered by backend API tests in `warehouse-api`).
- No automated mobile viewport (`360px`) or keyboard/focus-trap Playwright spec (verified manually).
- No automated Shuttle (`/shuttle`) or Dashboard (`/dashboard`) UI E2E spec (covered by backend API tests).
- True concurrent multi-process database race conditions on PostgreSQL are not exercised by sequential (`workers: 1`) Playwright runs.
