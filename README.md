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

> **Note:** Playwright end-to-end tests (`npm test`) are not added yet (planned in a later ticket).
