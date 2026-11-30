# AI Usage Log

This log documents AI assistance used across design, implementation, testing, and documentation for the whole project (`warehouse-api` and `warehouse-ui`), how outputs were verified, and what I reviewed and corrected myself.

---

## 1. Tools Used and What Each Supported

- **Antigravity IDE AI agent:** Used for reviewing the assessment brief (`notes/Design_Round.md`) against planning docs, structuring architectural/security trade-offs, drafting `warehouse-api` (Django/DRF models, constraints, services, views, serializers, migrations, unit tests) and `warehouse-ui` (React/TypeScript pages, dialogs, hooks, CSS, Playwright E2E tests), and drafting `README.md`, `DESIGN.md`, and `AI_USAGE.md`.
- **Claude:** Used for planning and reviewing design decisions, edge cases, and documentation consistency.

---

## 2. Verification Performed

- **Automated backend tests (`warehouse-api`):** Ran `python manage.py test` (52 Django unit/integration tests covering constraints, permissions, Load/Unload transactions, 409 conflicts, patched fast-path race simulation, `seed_demo`, dashboard endpoints, and hosting/SSL config) on SQLite — all 52 passed.
- **Frontend build & Playwright typecheck (`warehouse-ui`):** Ran `npm run build` (`tsc -b && vite build`) and `tsc -p tsconfig.playwright.json --noEmit` — both exited cleanly with 0 errors.
- **Playwright E2E runs (`warehouse-ui`):** Ran `npm test` locally in Chromium against the local Django API on SQLite on `2026-11-30`:
  - Run 1: `5 passed in 58.2s` (`T1 9.9s`, `T2 10.7s`, `T3 11.5s`, `T4 10.8s`, `T5 7.0s`).
  - Run 2 (straight after): `5 passed` (`T1 12.4s`, `T2 20.3s`, `T3 14.8s`, `T4 14.4s`, `T5 9.4s`).
  - `afterEach` cleanup left seeded data unchanged. Playwright was not run against the hosted app.
- **Manual checks I performed (local & hosted):**
  - Signed in and tested all three roles (`demo_admin`, `demo_auditor`, `demo_technician`) both locally and on the hosted app (`https://warehouse-ui.yashadoke.workers.dev/`).
  - Manually verified Load, Unload, two-tab `409` conflict cases, token revocation, and responsive phone layout.
  - Verified hosted API behaviour directly against Render + Neon Postgres: technician load (`201`), duplicate load (`409`), auditor forbidden (`403`), unload (`200`), and dashboard history (`200`).

---

## 3. Corrections Made During Review

1. **Load dialog Destination dropdown bug:** Hand-testing showed the Destination `<select>` kept closing every 3 seconds when background polling ran. Root cause was `useFocusTrap`'s `useEffect` depending on an unstable `onClose` callback and re-focusing on every poll re-render. Fixed at the root cause in `src/hooks/useFocusTrap.ts` (keeping callbacks in refs so the effect depends only on `[active, containerRef]`) and memoized destination options in `src/components/stock/LoadDialog.tsx`.
2. **Removed `.python-version` file:** Deleted a `.python-version` file added by the agent because pyenv-style tools could fail on an evaluator machine without that exact Python patch installed; updated `warehouse-api/README.md` to set `PYTHON_VERSION` on Render instead.
3. **Corrected Python version claim for Django 6.1:** The agent initially stated Django `6.1` supports Python `3.15`. Checked the official Django `6.1` release notes (`3.12–3.14`) and corrected the README.
4. **Post-audit security, UX, and documentation fixes:** After an audit of the finished submission, directed fixes for: blocking `Esc`/backdrop/Close from dismissing dialogs (`LoadDialog`, `UnloadConfirmDialog`, `CreateUserDialog`, `ResetPasswordDialog`, `ConfirmUserActionDialog`) while `submitting` is true via a shared `useGuardedClose` hook; adding explicit `permission_classes = [IsAuthenticated]` to `LocationListView`, `PalletDetailView`, `ShuttleListView`, `LogoutView`, and `MeView`; commenting out `DATABASE_URL` in `warehouse-api/.env.example`; and documenting all six `EVAL_*` variables and `migrate` -> `seed_demo` -> `runserver` order in both PowerShell and bash in `warehouse-api/README.md`.
5. **Post-audit chart & login fixes:** Also fixed `OccupancyChart.tsx` so bar segments shorter than `16px` still show their values cleanly above the stack, and added client-side blank-input validation in `LoginPage.tsx` so empty submits show an inline error without calling the API.

---

## 4. What Remains Uncertain / Untested

- **True concurrent PostgreSQL races:** Conditional `UniqueConstraint` fallback (`IntegrityError` outside `transaction.atomic()`) was exercised by a patched-fast-path unit test on SQLite plus sequential checks on Neon Postgres, not by simultaneous concurrent requests against Postgres. Likewise, the last-active-admin guard (`accounts/services.py`) is known not to lock all active admin rows under concurrency.
- **E2E coverage boundaries:** Playwright (`workers: 1`) was run only locally on SQLite, not against the hosted deployment, and does not cover `/admin/users`, `/shuttle`, `/dashboard`, keyboard focus-trap automation, or `360px` mobile viewports (these rely on Django tests and manual testing).
- **Hosted free-tier behaviour:** Render cold-start duration (~50s after ~15 min idle) and no-card free-tier terms reflect what was observed at deployment time and depend on external provider policies.

---

## 5. Credits & My Contribution

- **Libraries used (`warehouse-ui/package.json`):** `react` (`^19.3.1`), `react-dom` (`^19.3.1`), `react-router-dom` (`^7.18.7`), `vite` (`^8.4.0`), `@vitejs/plugin-react` (`^6.3.0`), `typescript` (`^7.0.2`), `@types/node` (`^26.6.11`), `@types/react` (`^19.3.3`), `@types/react-dom` (`^19.3.0`), `@playwright/test` (`^1.65.1`). Charting is a custom hand-built SVG component (no charting library), and styling is plain CSS in `src/styles/app.css` (no UI component library or CSS framework). No external UI/code templates were used.
- **Libraries used (`warehouse-api/requirements.txt`):** `Django==6.1.3`, `djangorestframework==3.18.3`, `django-cors-headers==4.9.0`, `dj-database-url==3.1.2`, `psycopg==3.3.9`, `psycopg-binary==3.3.9`, `gunicorn==27.0.1`, `asgiref==3.13.0`, `sqlparse==0.6.1`, `tzdata==2026.6`.
- **My contribution:** All architectural, schema, concurrency, and security decisions, code reviews, bug identification, manual local and hosted testing, and final acceptance of all code and documentation.
