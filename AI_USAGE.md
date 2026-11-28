# AI Usage Log

This is a running log of AI assistance used across design, implementation, testing, and documentation.

---

## 2026-11-28 — Design Review and Documentation Drafting

- **Tool used:** Antigravity IDE AI agent.
- **Tasks supported:**
  - Reviewed the assessment brief (`notes/Design_Round.md`) against draft planning documents (`01-PRD.md` through `05-Feature-Ticket-List.md`) to identify contradictions, missed requirements, and open design ambiguities.
  - Structured trade-offs across the 15 architectural, security, testing, and deployment decision areas.
  - Drafted [DESIGN.md](./DESIGN.md) and initialized this `AI_USAGE.md` log.
- **How outputs were checked & corrections made:**
  - Reviewed every contradiction, missing requirement, and recommendation personally against the brief.
  - Corrected/refined key decisions before approving `DESIGN.md`: restricted admin UI role assignment to `AUDITOR` and `TECHNICIAN` only (admins seeded via `seed_demo`); restricted sample pallet seeding to when `Pallet` has zero rows; required `IntegrityError` handling outside `transaction.atomic()` with state re-querying instead of parsing DB error strings; required separate `409` messages for already-unloaded vs. replaced-pallet cases on Unload; designed hybrid 7-day history fallback using `Pallet.loaded_at` / `unloaded_at` for unseeded past days; enforced no-payment-card hosting filter and case-sensitive trimmed storage for `pallet_number`/`barcode`.
  - Trimmed `DESIGN.md` to remove duplicated error tables and unverified doc assumptions.
- **Verification / remaining uncertainty:**
  - No application code, migrations, tests, or deployments have been written or run yet.
  - Exact Django `UniqueConstraint`/`CheckConstraint` syntax, SQLite vs. Postgres constraint behaviour, Playwright `json` reporter `outputFile` fallback behaviour, and live free-tier hosting terms remain to be verified directly against official docs and provider pages during implementation.
