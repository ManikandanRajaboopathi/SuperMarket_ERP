# DEVELOPMENT_ROADMAP.md — Yaazhi Super Store ERP

**Architecture version:** 1.0 · **Approved:** 18 December 2026 · **Branch:** `mani`
**Status:** Approved sequence. Each phase stops at its **owner approval gate** — do not auto-continue.

Companion: [`DEVELOPMENT_PROGRESS.md`](DEVELOPMENT_PROGRESS.md) · [`BUSINESS_RULES.md`](BUSINESS_RULES.md) · [`TESTING_CHECKLIST.md`](TESTING_CHECKLIST.md) · [`DECISION_LOG.md`](DECISION_LOG.md)

---

## 0. Working assumptions

- **Effort:** ~30–45 working days at 5–6 h/day, AI-assisted (FocusOwl). Phases 00/00A already done; 00B + 01–17 remain (~28–42 days).
- **Model mix:** free/efficient models for CRUD, UI wiring, docs and boilerplate; stronger reasoning models for DB schema/migrations, auth/RBAC, inventory/valuation, GST/pricing, POS checkout, loyalty, returns and sync — the correctness-critical paths.
- **Gates:** every phase ends with completion criteria + explicit owner approval. Pending policies must be resolved before their assigned phase.
- **Testing:** starts Phase 01 and continues every phase (real PostgreSQL for tx/concurrency). New test dependencies need approval before install.
- **UI preservation:** branding, Bootstrap theme, layouts and shared components are never redesigned as part of backend integration.

Legend: 🟢 business requirement · 🟡 approved technical decision · ⏳ pending policy.

---

## Phase 00 — Codebase audit ✅ COMPLETE
- **Objective:** Document the prototype as-is.
- **Scope:** Read-only audit of frontend/backend/DB/config.
- **Deliverable:** `docs/PROJECT_CODEBASE_AUDIT.md`.
- **Completion:** ✅ Report delivered. **Gate:** passed.

## Phase 00A — Architecture & engineering documentation ✅ COMPLETE
- **Objective:** Approve architecture v1.0 and establish permanent docs.
- **Scope:** `AGENTS.md` + 9 docs under `docs/`; approved revision appended to `PROJECT_ARCHITECTURE_REVIEW.md`.
- **Exclusions:** no code, schema, migrations, deps, commits.
- **Completion:** ✅ Docs written, verified. **Gate:** passed — architecture approved 18 Dec 2026.

## Phase 00B — Critical prototype stabilization ✅ IMPLEMENTATION COMPLETE (Parts A+B+C) — ✅ OWNER CONDITIONAL ACCEPTANCE (20 Dec 2026)
- **Objective:** Classify and contain prototype defects **before** API integration, without heavy investment in soon-to-be-replaced `localStorage` logic.
- **Scope:** triage known defects into four buckets — (a) immediate stabilization (e.g. stock storage-key mismatch `yaazhi_inventory_stock_v1` vs `yaazhi_stock_v1`), (b) fix during authoritative API integration (percent-vs-flat discount, `'Cash'` vs `'CASH'` tender drift, walk-in id mismatch, duplicate checkout risk), (c) hide because excluded from MVP (batch/expiry tabs, transfer tab, customer credit fields), (d) defer. Orphan demo seeds removed or clearly marked.
- **Part C (delivered):** optional POS billing + optional product barcode as prototype-level feature flags (both default off) via centralized `featureConfigService` + Settings page; POS-disabled hiding/route-blocking with active-checkout preservation (never silently discarded); barcode-required flag+block at POS without inventing barcodes; barcode-independent product/purchase/inventory workflows; amendments across the 11 architecture docs (ADR-018). No database, migration or API changes.
- **Database/migrations:** none.
- **APIs:** none.
- **UI:** preserve branding; prefer hide/disable over delete.
- **Tests:** smoke checks that triaged defects behave as classified; record results. Permanent suites in [`tests/prototype/`](../tests/prototype/) — **123/123** (19 Dec 2026).
- **Completion criteria:** every known defect classified and documented; (a)-bucket fixed and verified; exclusions hidden; build still green.
- **Gate:** owner approval — **conditional acceptance granted 20 Dec 2026** (ADR-022); outstanding manual QA carried into integration testing and UAT.

## Phase 01 — Foundation, connectivity, sync PoC & test harness
- **Objective:** Solid base: config, logging, DB connectivity, migrations, permanent backend test infra, basic backup/restore, minimal sync proof of concept.
- **Approved execution order (ADR-021):**

  | Batch | Scope |
  |---|---|
  | **01A** | Repository hygiene, environment configuration & database connectivity verification |
  | **01B** | NestJS core foundation, API standards, Swagger/OpenAPI & baseline HTTP security (Helmet) |
  | **01C** | Prisma foundation models & incremental migrations — **separate schema + migration review gate** |
  | **01D** | Permanent backend testing infrastructure (unit + integration vs **real PostgreSQL**) |
  | **01E** | Transaction primitives, idempotency, outbox, audit & safe foundation seed |
  | **01F** | Isolated local→cloud synchronization PoC (separate cloud process, disabled by default) |
  | **01G** | Backup & isolated restore verification |
  | **01H** | Final regression, documentation & acceptance |

  **Status (22 Dec 2026): 01A ✅ accepted; 01B ✅ + 01B-SR1 ✅ + SR1-OPEN-01 ✅ technically accepted by the owner (final 162/162; six targeted advisories resolved; 14 production advisories/10 packages remain).** Production blocked; local PostgreSQL and Neon rotations owner-pending; **01C unauthorized and not started** (separate authorization + schema/migration review gate required). [Hosting plan](HOSTING_DEPLOYMENT_PLAN.md) (ADR-024; GitHub Pages deployed 22 Dec 2026; Render keeps its pre-01B build until Phase 01F).

- **Scope:** root `prisma/schema.prisma` foundation models — `Branch`, `LocalServer`, `StoreSettings` (both flags default `false`), `AuditLog`, `OutboxEvent`, `IdempotencyRecord`, `SequenceCounter`, `SyncCheckpoint` (ADR-019); env validation; health endpoints; uniform error model; correlation IDs; Swagger/OpenAPI foundation; Helmet baseline; permanent test harness; safe dev seeds; basic backup/restore verification; **isolated local→cloud sync PoC** (atomic outbox, rollback, duplicate handling, lost-ack recovery, gap-free ordered checkpoints — no paid cloud).
- **Exclusions:** business modules, cloud dashboard, production backup automation, settings API/authorization/frontend integration.
- **Deferred infrastructure decisions:** client hardware, terminal count, daily billing volume — required before production sizing/deployment, **not** blocking Phase 01A (ADR-022).
- **Tests:** forward migration replay on a disposable database, outbox atomicity, idempotency-record uniqueness, checkpoint contiguity, backup restore drill (ADR-019 R1 — Prisma has **no** automatic down migrations).
- **Completion criteria:** foundation migration applied; test suite runs green from one CI-like command; sync PoC demonstrates listed properties; restore drill documented.
- **Gate:** owner approves foundation + Phase 02.

## Phase 02 — Authentication & dynamic RBAC
- **Objective:** Locally managed auth and DB-driven permissions.
- **Scope:** `User/Role/Permission/UserRole/RolePermission/Session`; login/logout/me/password; permission middleware; last-admin protection; audit of auth/RBAC changes; admin UI for roles/users; permission-aware frontend gating (cosmetic only).
- **Pending decisions:** session duration/refresh policy (gate).
- **APIs:** `/auth/*`, `/rbac/*` (API_CONTRACTS.md §3).
- **Tests:** login/revocation offline; permission enforcement server-side (403 on missing perm); last-admin removal blocked; concurrency on role edits.
- **Completion criteria:** all auth/RBAC endpoints enforced + tested; sessions work with internet disabled.
- **Gate:** owner approves Phase 03.

## Phase 03 — Products, barcodes, pricing, GST foundation
- **Objective:** Product master with multi-barcode, effective-dated prices, tax classification.
- **Scope:** `Category/Unit/TaxCategory/Product/ProductBarcode/ProductPrice`; product & barcode UI; HSN/tax category fields; inclusive/exclusive price support; **resolve GST/statutory + discount/rounding policies** before gate.
- **Pending decisions:** ⏳ GST/statutory requirements, FY definition, HSN/tax categories; ⏳ discount eligibility/stacking/rounding — **must be resolved to pass gate**.
- **APIs:** `/products/*`, categories/units/tax-categories, `/products/:id/prices`, `/products/:id/barcodes`.
- **Tests:** duplicate barcode rejected; SKU uniqueness; price effective-dating; server-side validation.
- **Completion criteria:** policies recorded in DECISION_LOG; product CRUD + barcodes live; build green.
- **Gate:** owner approves policies + Phase 04.

## Phase 04 — Inventory ledger & MWA valuation
- **Objective:** Authoritative stock with non-negative enforcement and MWA.
- **Scope:** `StockBalance`, `StockMovement`; adjustments endpoint with audit; balance/ledger UI; invariant tests.
- **Business rules:** BUSINESS_RULES.md §1 (all ✅ rules enforced in DB+backend).
- **Tests:** negative stock fails (no clamp); `Balance == Σ movements`; same-txn movement+balance; concurrent deduction race; MWA correctness.
- **Completion criteria:** invariants hold under concurrency tests; inventory UI reads server data.
- **Gate:** owner approves Phase 05.

## Phase 05 — Purchases & supplier payables
- **Objective:** Goods receipt, stock intake, payables, payments.
- **Scope:** `Supplier/PurchaseReceipt/PurchaseLine/SupplierPayment/SupplierPaymentAllocation`; receipt posting (sequence + stock + payable in one txn); reversal; supplier payment UI; **resolve purchase policies** before gate.
- **Pending decisions:** ⏳ purchase cost/GST/freight; ⏳ supplier advance/overpayment; ⏳ purchase-return valuation — **gate requires resolution**.
- **Tests:** posting writes stock+payable atomically; allocation never negative; reversal correctness; historical snapshots preserved.
- **Completion criteria:** policies recorded; end-to-end receipt→stock→payment tested.
- **Gate:** owner approves Phase 06.

## Phase 06 — Customers
- **Objective:** Customer master (no credit features).
- **Scope:** `Customer` CRUD + search UI; tax fields for statutory invoices; exclude credit/receivables fields (hide, don't design).
- **Tests:** validation; search; exclusion confirmed (no credit fields surface).
- **Completion criteria:** customer module live; no receivables functionality present.
- **Gate:** owner approves Phase 07.

## Phase 07 — Loyalty points
- **Objective:** Mandatory loyalty: earn, redeem, reverse — transactional safety.
- **Scope:** `LoyaltyAccount`, `LoyaltyTransaction`; earn/redeem wired into sale/return transactions (hooks ready for Phase 08/09); adjustment endpoint + UI; **resolve loyalty economics** before gate.
- **Pending decisions:** ⏳ earn rate, redemption value/limits, expiry, return treatment, insufficient-points reversal — **gate requires resolution**.
- **Tests:** non-negative balance; concurrent over-redemption impossible; earn/redeem atomicity with sale txn (integration test with real PG).
- **Completion criteria:** policies recorded; loyalty ledger tested under concurrency.
- **Gate:** owner approves Phase 08.

## Phase 08 — POS sales & checkout
- **Objective:** Production checkout: server pricing, idempotency, stock deduction, invoice numbering, payments.
- **Scope:** `Invoice/InvoiceLine/Payment`; `POST /sales` (Idempotency-Key + fingerprint); pricing engine; branch+FY sequences; quote endpoint; POS UI wired to API (replace `localStorage` path); reversal flow; **resolve default pricing mode/rounding** before gate.
- **Pending decisions:** ⏳ pricing mode default + invoice rounding; ⏳ tender list confirmation.
- **Tests:** duplicate checkout impossible (same key replay + concurrent); stock deducted once; sequence uniqueness under concurrency; totals server-authoritative; offline checkout; posted invoice immutable.
- **Completion criteria:** checkout green end-to-end on LAN with internet disconnected; idempotency & concurrency tests pass.
- **Gate:** owner approves Phase 09.

## Phase 09 — Returns & refunds
- **Objective:** Capped returns, condition-aware restock, refunds.
- **Scope:** `SalesReturn/SalesReturnLine/Refund`; caps; condition handling; reversal; **resolve refund tender + unverified-payment + damaged-return accounting** before gate.
- **Pending decisions:** ⏳ refund tender rules; ⏳ unverified e-payment acceptance; ⏳ damaged-return write-off accounting — **gate requires resolution**.
- **Tests:** qty/amount caps; damaged/expired do not restock sellable; concurrent double-return impossible; refund ≤ eligible value.
- **Completion criteria:** policies recorded; cap & concurrency tests pass; POS return flow live.
- **Gate:** owner approves Phase 10.

## Phase 10 — Local reports
- **Objective:** Sales, inventory, purchase, loyalty reporting from committed local data.
- **Scope:** `/reports/*`; report pages reusing existing UI patterns; export (CSV/PDF as local capability — no CDN).
- **Tests:** totals reconcile with source documents; read-only.
- **Completion criteria:** four report families usable offline.
- **Gate:** owner approves Phase 11.

## Phase 11 — Synchronization (local → cloud)
- **Objective:** Production sync worker: durable, ordered, idempotent, visible.
- **Scope:** PostgreSQL-backed worker (no Redis/Kafka); stream ordering; checkpoints; retries/backoff; failed-event admin UI; recovery procedures; PoC from Phase 01 promoted to production path; **resolve sync scope/freshness** with Phase 12.
- **Tests:** at-least-once + duplicate delivery; lost-ack recovery; gap-free checkpoints; local ops during cloud outage; restore + missing-txn handling.
- **Completion criteria:** sync reliability suite green; failed events visible & retryable.
- **Gate:** owner approves Phase 12.

## Phase 12 — Cloud read-only reporting
- **Objective:** Cloud projections + monitoring dashboards.
- **Scope:** cloud ingest (idempotent), read-only projections, freshness/monitoring views; provider selection (⏳ pending: cloud provider). **Cloud never authoritative.**
- **Tests:** duplicate event ingestion; projection correctness; read-only enforcement.
- **Completion criteria:** dashboards reflect local data within agreed freshness; no cloud write path to operational data.
- **Gate:** owner approves Phase 13.

## Phase 13 — Outage & failure testing
- **Objective:** Prove offline and degraded-mode guarantees.
- **Scope:** internet-down checkout; cloud-down sync retry; LAN scenarios (partial); payment `RECORDED`-not-`VERIFIED`; chaos-style test scripts.
- **Tests:** full offline suite; no external asset requests at runtime (bundle audit); checkout unaffected by sync failures.
- **Completion criteria:** outage matrix documented with pass/fail evidence.
- **Gate:** owner approves Phase 14.

## Phase 14 — Backup, restore & disaster recovery
- **Objective:** Production-grade recovery.
- **Scope:** encrypted automated backups; retention (⏳ pending), RPO/RTO (⏳ pending); off-site; DR test; recovery runbooks (invoice sequences, sync checkpoints, missing transactions).
- **Tests:** timed restore drill; post-restore invariant checks; sequence/checkpoint recovery scenarios.
- **Completion criteria:** DR runbook exercised end-to-end with recorded timing.
- **Gate:** owner approves Phase 15.

## Phase 15 — Server & LAN failure handling
- **Objective:** Documented, tested behaviour when the local server or LAN fails.
- **Scope:** failure detection, counter-side messaging (no independent terminal DB — deferred), restart/recovery procedures, data-loss prevention via backups.
- **Tests:** server restart mid-transaction; connection-loss UX; recovery without corruption.
- **Completion criteria:** failure playbook validated; explicit statement of MVP limits (no offline-on-terminal billing).
- **Gate:** owner approves Phase 16.

## Phase 16 — Integration, security & performance hardening
- **Objective:** End-to-end correctness, security review, load sanity.
- **Scope:** full regression; security pass (authn/authz, input validation, secrets, audit coverage); performance baseline at expected counter count (⏳ volume decision from Phase 01); accessibility/UX polish without redesign.
- **Tests:** complete suite; penetration-style checks; load smoke (checkout under N concurrent counters).
- **Completion criteria:** zero known severity-1/2 defects; security checklist signed off.
- **Gate:** owner approves Phase 17.

## Phase 17 — Hybrid deployment & cutover
- **Objective:** Deploy the approved hybrid topology and hand over.
- **Scope:** store server install, LAN counters, backup schedules live, sync to production cloud, monitoring, operator training, cutover checklist.
- **Tests:** production smoke (billing, returns, loyalty, sync, backup); rollback plan rehearsed.
- **Completion criteria:** store operating on ERP with backups + sync verified for 1 week.
- **Gate:** owner acceptance — project complete.

---

## Summary table

| Phase | Focus | Est. days | Status |
|---|---|---|---|
| 00 | Audit | — | ✅ done |
| 00A | Architecture & docs | — | ✅ done |
| 00B | Prototype stabilization | 1–2 | ✅ impl. complete — QA pending |
| 01 | Foundation + test harness + sync PoC | 3–4 | not started |
| 02 | Auth & RBAC | 2–3 | not started |
| 03 | Products/pricing/GST foundation | 3–4 | not started |
| 04 | Inventory & MWA | 3–4 | not started |
| 05 | Purchases & payables | 3–4 | not started |
| 06 | Customers | 1 | not started |
| 07 | Loyalty | 2–3 | not started |
| 08 | POS checkout | 4–5 | not started |
| 09 | Returns & refunds | 3–4 | not started |
| 10 | Local reports | 2–3 | not started |
| 11 | Sync production | 3–4 | not started |
| 12 | Cloud reporting | 2–3 | not started |
| 13 | Outage testing | 2 | not started |
| 14 | Backup/DR | 2–3 | not started |
| 15 | Server/LAN failure | 1–2 | not started |
| 16 | Hardening | 2–3 | not started |
| 17 | Deployment & cutover | 2–3 | not started |
| | **Total remaining** | **~40–57 → target 30–45** at 5–6 h/day | |

(Working-day totals are AI-assisted estimates; parallelizable doc/UI work compresses toward 30, correctness-heavy DB/POS/sync testing pushes toward 45+.)
