# AGENTS.md — Yaazhi Super Store ERP

**Architecture version:** 1.0 · **Approved:** 18 December 2026 · **Development branch:** `mani`
**Development organization:** FocusOwl

## Read before any change

Before modifying anything, read in this order:

1. [`docs/DEVELOPMENT_PROGRESS.md`](docs/DEVELOPMENT_PROGRESS.md) — current phase, status, blockers.
2. [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) — authoritative system design.
3. [`docs/BUSINESS_RULES.md`](docs/BUSINESS_RULES.md) — invariants and rule status.
4. [`docs/DATABASE_DESIGN.md`](docs/DATABASE_DESIGN.md) — models, migrations, constraints.
5. [`docs/DEVELOPMENT_ROADMAP.md`](docs/DEVELOPMENT_ROADMAP.md) — phase scope and approval gates.
6. [`docs/DECISION_LOG.md`](docs/DECISION_LOG.md) — approved vs pending decisions.
7. [`docs/PROJECT_CODEBASE_AUDIT.md`](docs/PROJECT_CODEBASE_AUDIT.md) — historical record of the prototype; do not rewrite it.

If a change touches APIs or tests, also read [`docs/API_CONTRACTS.md`](docs/API_CONTRACTS.md) and [`docs/TESTING_CHECKLIST.md`](docs/TESTING_CHECKLIST.md).

## Approved architecture (do not change without owner approval)

- **Stack:** React + TypeScript + Vite + Bootstrap frontend · NestJS modular monolith · Prisma · PostgreSQL · npm workspaces monorepo. No stack changes.
- **Not allowed:** microservices, Redis, Kafka, external message queues, Electron, independent terminal databases.
- **Topology:** hybrid. Local store server is the authoritative operational system; billing counters use the store LAN; cloud receives one-way local→cloud synchronization for read-only reporting and monitoring.
- **Offline:** local billing, authentication, inventory and loyalty must work with no internet. Cloud must never be required for checkout.
- **Single store MVP:** one active branch, but the database is branch-aware (UUID keys, branch-scoped operational records, branch-aware document numbering).
- **No destructive shortcuts:** posted financial documents are corrected via authorized reversal and replacement, never destructive edit.

Full rationale: [`docs/PROJECT_ARCHITECTURE_REVIEW.md`](docs/PROJECT_ARCHITECTURE_REVIEW.md).

## Source of truth

| Topic | Document |
|---|---|
| System design | [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) |
| Database & migrations | [`docs/DATABASE_DESIGN.md`](docs/DATABASE_DESIGN.md) |
| Business rules | [`docs/BUSINESS_RULES.md`](docs/BUSINESS_RULES.md) |
| API contracts | [`docs/API_CONTRACTS.md`](docs/API_CONTRACTS.md) |
| Roadmap & gates | [`docs/DEVELOPMENT_ROADMAP.md`](docs/DEVELOPMENT_ROADMAP.md) |
| Live status | [`docs/DEVELOPMENT_PROGRESS.md`](docs/DEVELOPMENT_PROGRESS.md) |
| Decisions (ADR) | [`docs/DECISION_LOG.md`](docs/DECISION_LOG.md) |
| Tests | [`docs/TESTING_CHECKLIST.md`](docs/TESTING_CHECKLIST.md) |
| Hosting & deployment (plan only) | [`docs/HOSTING_DEPLOYMENT_PLAN.md`](docs/HOSTING_DEPLOYMENT_PLAN.md) |

If documents disagree, the ADR status in `DECISION_LOG.md` wins for decisions; `ARCHITECTURE.md` wins for design. Report the conflict — do not silently pick one.

## Repository conventions

- npm workspaces: `apps/frontend`, `apps/backend`, `packages/shared`. Prisma schema lives at `prisma/schema.prisma` (repo root).
- Never commit `.env`, secrets, credentials or real API keys. Use `.env.example` placeholders only.
- Do not install, upgrade or remove dependencies without explicit approval (including test/tooling packages).
- Keep TypeScript `strict` settings; do not weaken compiler options to make code pass.

## UI preservation

- Preserve Yaazhi branding, colors, Bootstrap 5.3 theme, layouts and reusable components (`AppLayout`, `PillNav`, `CustomSelect`, `ActionTriggerButton`, modals, tabs).
- Prefer hiding or disabling excluded features over deleting components (e.g. batch/expiry tabs, transfer tab, customer credit fields).
- Do not redesign existing pages as part of backend integration.

## Database and migration rules

- The Prisma schema changes only inside an approved implementation phase, with a migration review gate first.
- Incremental migrations only: each phase introduces only the models it needs and their approved dependencies. Never create the whole ERP schema in one migration.
- Money `NUMERIC(18,2)`; quantities `NUMERIC(18,3)`; unit cost `NUMERIC(18,6)`. Never `Float` for money/quantity.
- UUID primary keys on operational records. Unique constraints per `DATABASE_DESIGN.md`.
- Never run `db push` or destructive migration commands against a shared/production database without approval.
- Development seeding must be safe and clearly separated from production data.
- **Single root `.env`** is the one local configuration source (Prisma CLI and NestJS `ConfigModule` both resolve it). Never create `prisma/.env` — Prisma errors `P1008` when the same variable exists in two checked locations. Keep `.env` ignored and `.env.example` tracked with placeholders only.
- Migration SQL is reviewed before it is applied. Prisma provides no automatic down migrations — rollback is forward repair, disposable-database replay and backup/restore verification (ADR-019 R1).

## Financial and inventory invariants (enforced in DB + backend, never only in UI)

1. Stock is deducted only on confirmed, committed sales — never on cart add or hold.
2. Negative stock is prohibited; stock-reducing operations must fail rather than clamp.
3. `StockBalance == Σ StockMovement` per branch and product, always.
4. Every stock change writes a typed ledger row in the same transaction.
5. One checkout request = one invoice, one stock deduction, one loyalty award (idempotency).
6. Returns are capped at original qty minus prior returns; refunds capped at eligible value.
7. Damaged/expired returns do not increase sellable stock.
8. Invoice numbers are branch-aware financial-year sequences allocated transactionally — never array length or timestamps.
9. Totals are calculated by the server-authoritative pricing engine; cart displays are provisional.
10. Loyalty earning/redemption commits inside the sale/return transaction; concurrent over-redemption impossible.
11. Cloud unavailability never blocks a local transaction.
12. External network calls never run inside long-running operational DB transactions.

## Offline rules

- Frontend bundles, fonts, icons, Bootstrap, logos and product images must be served locally. No CDN or external service may be required at runtime.
- External AI detection, cloud APIs and electronic payment verification are optional integrations, never prerequisites for local billing.
- Never mark a UPI/card/bank payment as externally verified during an outage; recording ≠ verification.

## Optional POS features (Phase 00B Part C)

- POS Billing and Product Barcode are optional prototype features, both **default off**, controlled by the centralized `featureConfigService` (`yaazhi_feature_config_v1` in localStorage; `SettingsPage` toggles; changes propagate without refresh; unrelated settings never overwritten).
- Never enable either flag by default, never write the config key as a side effect of reading, and never treat a barcode as a required product field. Barcode-required mode flags and blocks non-compliant POS products — it never generates fictional barcodes.
- The active POS checkout persists in sessionStorage (`yaazhi_pos_cart_v1`) so navigation never silently discards data; POS cannot be disabled while an active checkout exists.
- Backend enforcement (authorized, audited, synced `StoreSettings`) arrives in a later phase — prototype restrictions only; see `docs/DECISION_LOG.md` ADR-018.

## Dynamic RBAC

- Roles and permissions are database-driven (`User`, `Role`, `Permission`, `UserRole`, `RolePermission`, `Session`). No hardcoded business roles.
- Every protected API endpoint enforces permissions server-side; frontend hides what it may not do, but the backend is authoritative.
- Block removal of the last effective administrator (transactional check on effective permissions).
- Auth is locally managed and revocable; sessions must work without internet.

## Synchronization requirements

- Transactional outbox: business record and `OutboxEvent` commit in the same local transaction; failure rolls both back.
- UUID ids, stream ordering (`branchId + serverId + streamEpoch + sequenceNumber`), idempotent cloud processing, checkpoints that never skip gaps, retries with backoff, visible failed events.
- One-way local→cloud only. Cloud is read-only reporting. No Redis/Kafka — PostgreSQL-backed worker.
- Synchronization is not a backup. Never substitute sync for a recoverable backup.

## Testing rules

- Testing starts in Phase 01 and continues in every phase. Never leave business rules untested until a final integration phase.
- Transaction and concurrency behaviour is tested against real PostgreSQL, not mocks.
- New test dependencies require approval before installation.
- Record results honestly in `docs/DEVELOPMENT_PROGRESS.md` and `docs/TESTING_CHECKLIST.md`. Never mark unexecuted tests as passed.
- Reuse the permanent prototype suites in [`tests/prototype/`](tests/prototype/) — `part-a.mjs`, `part-b.mjs`, `part-b-dev.mjs`, `part-c.mjs` plus `lib/` and `README.md` — instead of writing new temporary harnesses. They own their fixtures and run from the repository root against the built frontend (or, for `part-b-dev.mjs`, a Vite dev server). Never weaken an assertion to make a suite pass; report a real regression and request approval before changing application behaviour.

## Security

- No secrets in code, docs, commits or logs. Validate env config at startup.
- Validate all inputs with class-validator DTOs; use structured error responses.
- Sensitive actions (auth, RBAC changes, reversals, refunds, sync recovery) are audited.

## Git restrictions

- Development branch: `mani`. Do not switch branches, force-push, amend published commits, or commit/push unless explicitly instructed.
- Never stage unrelated working-tree changes. One phase = reviewable, checkpointed commits when the owner requests them.

## Phase execution rules

- Phases run in order: 00 (done) → 00A (done) → 00B (conditionally accepted) → 01…17. Phase 01 runs as batches **01A–01H** per ADR-021. See the roadmap.
- Each phase has an explicit completion and approval gate. Stop at the gate; do not auto-continue to the next phase.
- Update `docs/DEVELOPMENT_PROGRESS.md` after each approved phase.
- Pending business policies (GST, loyalty economics, refund tender rules, etc.) must be resolved before their assigned phase — never silently assume a policy.

## Documentation maintenance

- Keep documents concise; link instead of duplicating.
- Distinguish: 🟢 business requirement · 🟡 approved technical decision · proposed implementation detail · deferred/out-of-scope.
- Do not describe proposed functionality as implemented. Do not claim future multi-branch/batch support requires zero migration — say what foundation exists and what migrations remain.
- Update `DECISION_LOG.md` when a decision changes; supersede old ADRs explicitly rather than deleting them.
