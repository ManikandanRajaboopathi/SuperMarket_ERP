# TESTING_CHECKLIST.md — Yaazhi Super Store ERP

**Architecture version:** 1.0 · **Approved:** 18 December 2026 · **Branch:** `mani`
**Status:** Phase 00B **IMPLEMENTATION COMPLETE — OWNER CONDITIONAL ACCEPTANCE APPROVED (20 Dec 2026)**; permanent suites in [`tests/prototype/`](../tests/prototype/) were executed 19 Dec 2026 (**123/123**). Outstanding **manual QA is carried forward into integration testing and UAT** — no unexecuted manual test is marked passed. **Phase 01A COMPLETE (22 Dec 2026)** — all mandatory checks pass, including authenticated local + shadow connectivity and a Prisma runtime query; **stopped at the Phase 01A acceptance gate**.

Companion: [`DEVELOPMENT_ROADMAP.md`](DEVELOPMENT_ROADMAP.md) · [`BUSINESS_RULES.md`](BUSINESS_RULES.md) · [`DEVELOPMENT_PROGRESS.md`](DEVELOPMENT_PROGRESS.md)

Rules: testing starts Phase 01 and continues every phase — never first-test at final integration. Transaction/concurrency behaviour runs against **real PostgreSQL**, not mocks. New test dependencies need approval before install. **Never mark an unexecuted test as passed.** Statuses: `NOT RUN` · `PASS` · `FAIL` · `BLOCKED`.

---

## 1. Global test infrastructure (Phase 01)

| # | Item | Status |
|---|---|---|
| 1.1 | Unit test harness configured (framework approved in ADR-020; install deferred to Phase 01D) | NOT RUN |
| 1.2 | Integration harness against disposable real PostgreSQL | NOT RUN |
| 1.3 | CI-like single command runs full suite | NOT RUN |
| 1.4 | Safe dev seed factory (clearly non-production) | NOT RUN |
| 1.5 | Backup → restore drill script + recorded run | NOT RUN |
| 1.6 | Sync PoC suite: outbox atomicity, rollback loses both, duplicate delivery, lost-ack recovery, gap-free ordered checkpoints, offline local ops | NOT RUN |

## 2. By phase

### Phase 00B — Prototype stabilization
Part A, 18 Dec 2026: temporary automated smoke run against the built frontend in headless Chrome with a fresh isolated profile. 32 checks passed. Product fixtures, purchase/return service calls and simulated failures used isolated storage. No manual browser tests performed.

Part B, 18 Dec 2026: temporary automated smoke run against the built frontend (fresh isolated profile, port 4385) plus a Vite development-server run for the opt-in demo helper. **42 checks passed** (preview) and **8 checks passed** (dev server). Sentinel fixtures were written through the same public service API and preserved across reloads; no storage keys were renamed or bumped. No manual browser tests performed.

Part C, 18 Dec 2026: temporary automated verification harness against the built frontend (fresh isolated profile, port 4387) covering all 19 required verifications. **49 checks passed**. Regression re-runs on the final build: Part A **52/52**, Part B **42/42**, Part B dev-server **8/8**. The original `/tmp/opencode` harness files were lost in the 19 Dec 2026 `/tmp` cleanup and were recreated this session — all results are from the recreated harnesses. No manual browser tests performed.

- 2.0.1 T2 · PASS — zero stock blocked; purchase visible on focus, add available item, reject excess quantity and invalid numeric inputs; checkout rejects depleted stock.
- 2.0.2 T4 · PASS — ₹200 less ₹10 → ₹190; 10% → ₹180 across cart, modal, saved invoice and receipt. ₹200 tendered → ₹20 change on percentage case. Invalid discounts rejected. Hold preserves stock, estimate and percentage mode on resume.
- 2.0.3 T5 · PASS — Cash, UPI, Card, Bank Transfer and Cash + UPI history filters including uppercase legacy aliases; cash receipt label.
- 2.0.4 T3 · PASS — walk-in selected with an empty customer list; `cust-walkin` persisted.
- 2.0.5 T6 · PASS — repeated click and nested submit during storage write: button disabled, one invoice and one deduction. Stock rejection and first-write failure allowed retry. Injected movement-write failure after stock write blocked checkout and displayed reconciliation warning. Single mounted POS only; Phase 08 idempotency tests still required.
- 2.0.6 Orphan demo seeds removed/marked · PASS (Part B) — fresh first run keeps operational keys absent while intentionally empty datasets persist; loaders never write on read; walk-in and five reference categories preserved. Demo data only via explicit dev-only `window.__yaazhiSeedDemo()`: installs a consistent dataset (ledger Σ == stock balance, all item references resolve), refuses when guarded keys already hold data, second run changes nothing; production bundle exposes no helper.
- 2.0.7 Excluded features hidden (batch/expiry, transfer, credit fields) · PASS (Part B) — no opening-balance/credit-limit inputs, outstanding cards/columns, record-payment or payment-history surfaces; Store Credit absent from new refund options while historical Store Credit records remain; zero-difference exchange blocked with a Phase 09 message and additional-payable exchange completes as Cash; inventory tabs exactly Current Stock, Stock In, Stock Out, Adjustment, Low Stock, History, Valuation (no Stock Transfer, Near Expiry or batch modal) while batch/transfer data stays stored; supplier Outstanding and Record Payment kept.
- 2.0.8 T1 and after T7 · PASS — shared, frontend and backend builds exit 0 before and after; Vite chunk warning both times.
- 2.0.9 T7 · PASS — purchase in, sale out, resalable return in, damaged return zero delta, manual stock in/out as adjustments, history rows and Adjustment Out filter.
- 2.0.10 · PASS — billing/sales/inventory pages, hold/resume tabs, F2/F4/F6/F8 and shortcut isolation during payment.
- 2.0.11 Part B end-to-end UI flows · PASS — product created via Add New Product form; customer created via Add New Customer form; supplier created via Add Supplier form; staged purchase confirmed with stock movement and supplier payable increased; cash return restocks and zero-difference exchange blocked while additional-payable exchange completes.
- 2.0.12 Part B final verification · PASS — `build:shared`, `build:frontend`, `build:backend` exit 0 after all edits; `git diff --check` clean; Part A regression re-run 32/32 on the final build.
- 2.0.13 C1/C2 feature defaults & persistence · PASS — fresh profile: `posBillingEnabled`/`barcodeRequired` default false, reads write no config key, no POS Billing nav link, Settings page shows OFF / `Disabled (default)` badges; toggles persist after reload (initial ON state and final OFF state both verified).
- 2.0.14 C3/C4 POS-disabled surfaces · PASS — Sales page has no POS Billing nav link and no Held Bills checkout tab; Returns hides Create Return and Exchange; direct `/billing` full-navigation redirects to `/`; all re-verified after disable.
- 2.0.15 C5–C8 barcode-independent product workflows · PASS — product created without barcode; multiple empty-barcode products coexist with no duplicate error; duplicate non-empty barcode rejected with a validation message; lookup by product name and by SKU both succeed.
- 2.0.16 C9–C11 purchase & adjustment without barcode · PASS — barcode-less product staged and purchased (stock increases, barcode never required); stock adjustment +2 recorded; existing product/inventory/sale data byte-identical after all barcode workflows.
- 2.0.17 C12/C13 enabling POS · PASS — toggle saves immediately, propagates without manual refresh, persists after reload; `/billing` route and POS tab restored; barcode-free product addable and a cart line created while barcode optional.
- 2.0.18 C14 barcode-required enforcement · PASS — flag saved without refresh; POS shows `Barcode required` badge, Add disabled for the non-compliant product, barcoded product still selectable; Products page shows "Barcode required: N product(s)…"; both flags persist after reload.
- 2.0.19 C15 active checkout & disable guard · PASS — cart (2 items) preserved across navigation to Settings and back; checkout completes with correct stock deduction; barcode flag toggled independently of POS flag; held bill created; POS disable blocked with warning while an active checkout exists (config unchanged); after explicit cart clear, disable succeeds; 2 invoices and 1 held bill preserved after disable.
- 2.0.20 C16/C17 read-only access while POS disabled · PASS — historical invoice rows visible and open read-only (`Paid (Cash)`, ₹250.00); supplier payables page available with outstanding amount > 0.
- 2.0.21 C18/C19 branding & layout regression · PASS — `/`, `/sales`, `/inventory`, `/products`, `/purchases`, `/customers`, `/returns` all render Yaazhi branding, ≥8 sidebar links and an intact main wrapper.
- 2.0.22 Part C final verification · PASS — `build:shared`, `build:frontend`, `build:backend` exit 0 after all edits; `git diff --check` clean; regression re-runs Part A 52/52, Part B 42/42, Part B dev-server 8/8 on the final build.

**Permanent regression suites — newly executed 19 Dec 2026**

The temporary `/tmp/opencode` harnesses were replaced by repository-owned suites under [`tests/prototype/`](../tests/prototype/) (purpose, prerequisites, commands, isolation, fixtures, limitations and troubleshooting: [`tests/prototype/README.md`](../tests/prototype/README.md)). All four were rebuilt from the application source and executed against the current production build (`npm run build:shared && npm run build:frontend`, plus `npm run build:backend` for parity) on **19 Dec 2026**, each in its own headless Chrome profile:

| Suite | Command | Checks | Result |
|---|---|---|---|
| Part A (POS billing) | `node tests/prototype/part-a.mjs` | 44 | ✅ PASS (44.8 s) |
| Part B (excluded surfaces, returns, UI flows) | `node tests/prototype/part-b.mjs` | 31 | ✅ PASS (24.1 s) |
| Part B dev (demo helper) | `node tests/prototype/part-b-dev.mjs` | 8 | ✅ PASS (3.3 s) |
| Part C (POS/barcode flags, branding) | `node tests/prototype/part-c.mjs` | 40 | ✅ PASS (16.5 s) |
| **Total** | | **123** | ✅ **all green, exit 0** |

`git diff --check` clean; no `package.json`/manifest/lockfile changes; no leftover Chrome or Vite processes.

**Honest reconciliation with the historical counts** (Part A 52, Part B 42, Part B dev 8, Part C 49 = 151): these suites are **reconstructions**, not the original files — the originals were destroyed in the 19 Dec 2026 `/tmp` cleanup. They assert the same invariants but not one check per original assertion. Differences:

- **Part A 44 vs 52** — several original checks were single-purpose assertions on the same element and are now combined (e.g. payment-tender and receipt-label assertions, keyboard-shortcut isolation). Coverage of T1–T7 is unchanged; nothing was dropped silently.
- **Part B 31 vs 42** — the original counted some UI-flow steps individually (search, select, submit as separate checks); these are grouped into one outcome check per flow (product, customer, supplier, purchase). First-run emptiness, excluded credit/batch/transfer surfaces, return and exchange settlement, supplier payables and all four UI flows remain covered.
- **Part C 40 vs 49** — branding/layout and enable/disable transition checks were consolidated; all 19 required Part C verifications are still covered.

No assertion was weakened to make a suite pass. Where a check failed during reconstruction the cause was either a harness defect (fixed in `tests/prototype/lib/`) or an incorrect premise in the reconstructed check (corrected to the invariant the application actually guarantees) — both are recorded in `docs/DEVELOPMENT_PROGRESS.md` §5.

**MANUAL QA — CARRIED FORWARD INTO INTEGRATION TESTING AND UAT** (Phase 00B conditional acceptance, 20 Dec 2026). All of the following remain **NOT RUN** and must not be reported as passed:

- Physical barcode scanner input.
- Receipt printing at 80 mm and 58 mm.
- Mixed GST inclusive/exclusive carts and tax rounding.
- Fractional (measured) quantities.
- Electronic payment and split-tender checkout flows.
- Purchase and return form workflows beyond the automated subset.
- Sales-summary reconciliation against history.
- Full responsive and branding review (navigation, layouts, branding).
- Concurrent settings changes (multiple operators / multiple tabs changing feature flags).
- Future backend `StoreSettings` enforcement (settings API, authorization, audit, sync — later phase).

Automated coverage is limited to the permanent prototype suites above (123/123, 19 Dec 2026). Scope and limitations: see [progress](DEVELOPMENT_PROGRESS.md).

**Non-blocking technical debt (preserved, ADR-022):** `showToast` in `SalesReturnsPage` and `PurchasesPage` does not cancel its previous 3 500 ms auto-hide timer, so two notices within that window can clear the second one early. Suites wait on the deterministic outcome instead of the toast.

### Phase 01A — repository hygiene, environment & connectivity (20–22 Dec 2026) ✅ COMPLETE

Non-destructive verification only. No schema, migration, database object, role, dependency or manifest was created or changed. No credential value was printed.

**20 Dec 2026**

- Conflict-marker scan of all tracked files · **PASS** (0 markers; only `.gitignore` and `README.md` had them, both resolved)
- `.env` and nested `.env*` ignored by Git; `.env.example` / `.env.example.*` trackable · **PASS**
- No secret values in tracked environment files · **PASS**
- `git diff --check` · **PASS** (clean)
- `build:shared` / `build:frontend` / `build:backend` · **PASS** (all exit 0; existing >500 kB chunk warning only)
- `npx prisma version` · **PASS** (6.19.3 / binaryTarget `debian-openssl-1.1.x` / Node v24.21.0 / TS 5.9.3)

**21 Dec 2026** (owner provisioned root `.env` + Neon)

- `.env exists, mode **600**, Git-ignored; `.env.example` trackable; 9 keys, no duplicates, no whitespace/control characters in URLs · **PASS**
- `DATABASE_URL` / `SHADOW_DATABASE_URL` policy check (sanitised) · **PASS** — both local `127.0.0.1:5432`, password present, **different databases** (`yaazhi_dev` vs `yaazhi_shadow`), neither a Neon host
- `CLOUD_DATABASE_URL` inspection (sanitised) · **PASS** — Neon endpoint (AWS Singapore), db `neondb`, user `neondb_owner`, `sslmode=require`
- `ENABLE_CLOUD_SIM=false`, `TZ=Asia/Kolkata` · **PASS**
- `npx prisma validate` · **PASS** — exit 0, "Environment variables loaded from .env", schema valid
- `npx prisma generate` · **PASS** — Client v6.19.3 in 110 ms (schema still has no models, so the client is empty)
- **Neon** read-only checks via PG18 `psql` · **PASS** — `current_database()=neondb`, `current_user=neondb_owner`, **PostgreSQL 18.7**, `CONNECT=true`, `public.USAGE=true`, `public.CREATE=true`, `tables=0`
- Local dev DB / shadow DB connectivity · ⛔ then **BLOCKED** — `password authentication failed for user "yaazhi_dev_user"` (superseded 22 Dec below)

**22 Dec 2026** (owner corrected local PostgreSQL authentication)

- `.env` security re-check (mode **600**, ignored at `.gitignore:16`, 9 keys, no duplicates, no encoding issues) · **PASS**
- **Local `yaazhi_dev`** via PG18 `psql` — `current_database()`, `current_user`, server version, `CONNECT`, `public` `USAGE`/`CREATE`, `pg_roles` flags · **PASS** — `yaazhi_dev` / `yaazhi_dev_user` / **PostgreSQL 18.6 (Ubuntu 18.6-0ubuntu0.26.04.1)** / `CONNECT=true` / `USAGE=true` `CREATE=true` / `super=false createdb=false createrole=false replication=false canlogin=true bypassrls=false` / `is_superuser=false` / `tables=0`
- **Shadow `yaazhi_shadow`** — same check set · **PASS** — `yaazhi_shadow` / `yaazhi_dev_user` / **PostgreSQL 18.6** / `CONNECT=true` / `USAGE=true` `CREATE=true` / identical least-privilege role flags / `tables=0`
- **dev-vs-shadow identity comparison** · **PASS** — different databases; both owned by `yaazhi_dev_user`; `public CONNECT=false` on both
- **Neon** re-verification (identity, version, CONNECT, schema privileges, role flags) · **PASS** — `neondb` / `neondb_owner` / **PostgreSQL 18.7** / `CONNECT=true` / `USAGE=true` `CREATE=true` / `tables=0`; role flags `createdb=true createrole=true replication=true bypassrls=true` → **owner role confirmed unsuitable as the runtime role** (ADR-024)
- `npx prisma validate` / `npx prisma generate --schema=prisma/schema.prisma` · **PASS** — both exit 0, Client v6.19.3
- **Prisma runtime read-only query** (`PrismaClient.$queryRawUnsafe`) · **PASS** — exit 0, returned `{"db":"yaazhi_dev","usr":"yaazhi_dev_user"}`
- **Model-level Prisma query** · **DEFERRED to Phase 01C** — the schema still has **no models**; the zero-model limitation is preserved and no temporary model was introduced
- `build:shared` / `build:backend` / `build:frontend` re-run · **PASS** — all exit 0
- Tracked-file secret sweep · **PASS** — no credentials in tracked files (only `.env.example` placeholders); conflict markers 0; working tree clean; HEAD `29a24cc` in sync with `origin/mani`
- Hosting readiness audit (Render build/start commands, `GET /api/health` 200, CORS preflight, all-interface bind, Pages repo facts) · **PASS — plan only** recorded in [`HOSTING_DEPLOYMENT_PLAN.md`](HOSTING_DEPLOYMENT_PLAN.md)
- Migration probe / `migrate dev` / `migrate reset` / `db push` / schema edits / role or database creation / `npm ci` / Render deploy / GitHub Pages deploy / GitHub Actions workflow · **NOT PERFORMED** — explicitly out of scope for 01A

**Phase 01A sign-off:** all mandatory checks pass. **Awaiting owner acceptance before Phase 01B.**

### GitHub Pages deployment preparation (22 Dec 2026, owner-directed — outside the Phase 01 batch order)

Deployment-specific only: no backend, Prisma, migration, Neon or test-harness change; UI design unchanged; `localStorage` prototype behaviour unchanged.

**Build verification**

- Default build (no `VITE_BASE_PATH` / `VITE_ROUTER_MODE`) · **PASS** — `src="/assets/index-CGgGRVaX.js"`, no hash-router code, `build:shared` / `build:frontend` / `build:backend` / `npx prisma validate` all exit 0
- Pages build (`VITE_BASE_PATH=/SuperMarket_ERP/`, `VITE_ROUTER_MODE=hash`) · **PASS** — `/SuperMarket_ERP/assets/…` in `index.html`, `url(/SuperMarket_ERP/assets/bootstrap-icons-….woff2)` in CSS, hash routing present
- Absolute `/images/…` literals · **PASS** — 6/6 now `BASE_URL`-prefixed; 0 un-prefixed leftovers on the Pages build; local build unchanged
- Asset availability under `/SuperMarket_ERP/` · **PASS** — all 9 `public/images/**` files and all 4 bundled media return HTTP 200
- Favicon · **PASS** — `<link rel="icon" href="data:,">`; no `/favicon.ico` request

**Regression**

- Permanent suites `tests/prototype/{part-a,part-b,part-b-dev,part-c}.mjs` against the default build · **PASS 123/123** (44 + 31 + 8 + 40), all exit 0 — no assertion weakened, `BrowserRouter` still used locally

**Static hosting behaviour (simulated GitHub Pages: `dist` served at `/SuperMarket_ERP/`, 404 for unknown paths, no history fallback)** · **PASS 38/38**

- index / JS / CSS / font / every public image / every bundled media → 200
- `/SuperMarket_ERP/sales` (deep path) → 404, proving no history fallback is required
- home renders at `/SuperMarket_ERP/#/`; `#/sales` deep link renders; **refresh keeps the route**
- login screen renders (form, "Sign In", © Yaazhi Super Store); login logo and background video load
- products empty-state image (`empty-stock.jpg`) loads under base; settings route + app logo render
- no horizontal overflow at 1440px or 390px (responsive)
- `localStorage` probe written and **survives a full reload** (prototype behaviour preserved)
- **0** failed / 4xx network requests; **0** database or API credentials in the bundle

**Workflow**

- `.github/workflows/deploy-frontend.yml` YAML parsed · **PASS** — `workflow_dispatch` only; `refs/heads/mani` guard in both jobs; `contents: read` / `pages: write` / `id-token: write`; `concurrency: github-pages` with `cancel-in-progress: false`; root `npm ci` → `build:shared` → `build:frontend` (env `VITE_BASE_PATH`, `VITE_ROUTER_MODE`); artifact `apps/frontend/dist` only; **no secrets**
- Workflow execution / GitHub Pages deployment · **PASS 22 Dec 2026** — run [`50996044608`](https://github.com/ManikandanRajaboopathi/SuperMarket_ERP/actions/runs/50996044608) (`workflow_dispatch` → `ref: mani`, sha `992d93b`): build 34s, deploy 11s, **success**. Site: `https://manikandanrajaboopathi.github.io/SuperMarket_ERP/`
- **Live smoke against the deployed site** · **PASS 41/41** — home 200; base-prefixed JS/CSS/woff2/logo 200; all 9 `public/images/**` 200; all 4 bundled media 200; deep path `/SuperMarket_ERP/sales` → 404 (no history fallback); home, `#/sales` deep link, refresh keeps route, login + logo + video, empty-state image, settings + app logo; no overflow at 1440px/390px; localStorage survives full reload; **0 failed/4xx**; **0 credentials in bundle**; fonts served locally (no third-party runtime requests)
- Render redeploy, backend changes, Prisma schema/migrations, Neon changes · **NOT PERFORMED** — out of scope

### Phase 02 — Auth & RBAC
- Login success/failure; logout revokes session · NOT RUN
- Session works with internet disabled · NOT RUN
- Missing permission → 403 server-side (every protected endpoint) · NOT RUN
- Last-admin removal blocked transactionally (concurrent attempt) · NOT RUN
- Role/permission edits audited · NOT RUN
- Concurrent role updates (optimistic concurrency) · NOT RUN

### Phase 03 — Products
- Duplicate barcode rejected (global unique) · NOT RUN
- Duplicate SKU per branch rejected · NOT RUN
- Multiple barcodes per product allowed · NOT RUN
- Price effective-dating (from/to windows) · NOT RUN
- DTO validation on all inputs · NOT RUN

### Phase 04 — Inventory
- Negative stock attempt fails — **no clamping** · NOT RUN
- `StockBalance == Σ StockMovement` after mixed ops · NOT RUN
- Movement row + balance update atomic (rollback test) · NOT RUN
- Concurrent deductions: no oversell (real PG race test) · NOT RUN
- MWA cost correctness across receipts at different costs · NOT RUN
- Adjustment requires permission + writes audit · NOT RUN

### Phase 05 — Purchases
- Receipt posting: sequence + stock + payable in one txn · NOT RUN
- Reversal restores stock/payable correctly · NOT RUN
- Payment allocation never makes payable negative (concurrent) · NOT RUN
- Historical snapshots (HSN/rate/GSTIN) immutable after edit · NOT RUN
- Sequence uniqueness under concurrency · NOT RUN

### Phase 06 — Customers
- Validation & search · NOT RUN
- No credit/receivables fields present in API/UI · NOT RUN

### Phase 07 — Loyalty
- Earn/redeem/reverse ledger correctness · NOT RUN
- Balance never negative (boundary + concurrent redeem) · NOT RUN
- Redeem commits inside sale transaction (atomicity) · NOT RUN
- Concurrent over-redemption impossible (race test) · NOT RUN
- Idempotent loyalty award on checkout replay · NOT RUN

### Phase 08 — POS checkout
- Server-authoritative totals vs provisional cart · NOT RUN
- Same `Idempotency-Key` + same fingerprint → single invoice (replay) · NOT RUN
- Same key + different fingerprint → 409 mismatch · NOT RUN
- Concurrent identical checkouts → exactly one invoice/stock deduction/loyalty award · NOT RUN
- Stock deducted once, only on commit; cart/hold never deducts · NOT RUN
- Invoice number uniqueness per branch+FY under concurrency · NOT RUN
- Posted invoice immutable (no update path) · NOT RUN
- Offline checkout with zero internet · NOT RUN
- Reversal + replacement flow audited · NOT RUN

### Phase 09 — Returns
- Qty cap: original − prior returns (boundary, concurrent double-return) · NOT RUN
- Refund ≤ eligible value · NOT RUN
- Damaged/expired returns do not increase sellable stock · NOT RUN
- Refund tender rules per resolved policy · NOT RUN
- Unverified e-payment never auto-`VERIFIED` offline · NOT RUN
- Return/reversal idempotency · NOT RUN

### Phase 10 — Reports
- Report totals reconcile with source documents · NOT RUN
- Read-only (no mutations via report endpoints) · NOT RUN
- Works offline · NOT RUN

### Phase 11 — Sync
- Business record + outbox atomic (rollback loses both) · NOT RUN
- At-least-once: duplicate upload processed idempotently · NOT RUN
- Lost acknowledgement → redelivery without gap · NOT RUN
- Checkpoint never skips sequence gaps · NOT RUN
- Backoff retry; failed events visible + retryable (audited) · NOT RUN
- Cloud outage: local checkout unaffected · NOT RUN
- Restore with missing transactions handled per runbook · NOT RUN

### Phase 12 — Cloud reporting
- Duplicate event ingestion idempotent · NOT RUN
- Projections match local source docs · NOT RUN
- Cloud strictly read-only (no operational write path) · NOT RUN

### Phase 13 — Outage & failure
- Full offline suite (billing, auth, inventory, loyalty) · NOT RUN
- Bundle audit: zero runtime CDN/external requests · NOT RUN
- Payment `RECORDED` not `VERIFIED` during outage · NOT RUN
- Sync failure never surfaces on checkout path · NOT RUN

### Phase 14 — Backup/DR
- Timed restore drill meets recorded RPO/RTO (once set) · NOT RUN
- Post-restore invariants: balances, sequences, checkpoints · NOT RUN
- Missing-transaction recovery scenario · NOT RUN
- Backup encrypted; restore documented · NOT RUN

### Phase 15 — Server/LAN failure
- Server restart mid-transaction: no corruption · NOT RUN
- Counter connection-loss UX (no independent terminal DB) · NOT RUN
- Recovery playbook executed · NOT RUN

### Phase 16 — Hardening
- Full regression suite green · NOT RUN
- Security: authn/authz matrix, input validation, secrets scan, audit coverage · NOT RUN
- Load smoke: checkout at expected counter concurrency · NOT RUN
- Zero known severity-1/2 defects · NOT RUN

### Phase 17 — Deployment
- Production smoke: sale, return, loyalty, sync, backup · NOT RUN
- Rollback plan rehearsed · NOT RUN
- One-week operating verification · NOT RUN

## 3. Business-rule traceability

| Rule (BUSINESS_RULES.md) | First tested in |
|---|---|
| §1.1–1.4 stock deduction/ledger/non-negative | Phase 04 |
| §1.5 MWA valuation | Phase 04 |
| §2.1–2.3 idempotent checkout, server totals, FY sequence | Phase 08 |
| §2.4 posted docs immutable (reversal) | Phase 08 |
| §3.1–3.3 return/refund caps, condition restock | Phase 09 |
| §4.x payables & snapshots | Phase 05 |
| §5.3 loyalty atomicity/non-negative | Phase 07/08 |
| §6.x RBAC/offline sessions | Phase 02 |
| §8.x sync invariants | Phase 01 PoC → Phase 11 |
| §9.x backup ≠ backup-substitute, restore drills | Phase 01 → Phase 14 |
| §10.x offline assets, recording ≠ verification | Phase 13 (assets) / Phase 09 (payments) |
| §13.x feature configuration (POS/barcode flags, defaults off) | Phase 00B Part C (prototype); backend `StoreSettings` enforcement pending |

## 4. Sign-off

| Gate | Evidence | Date |
|---|---|---|
| Phase 00 builds | `npm ci` + builds exit 0 | 18 Dec 2026 |
| Phase 00A docs verification | link/consistency checks | 18 Dec 2026 |
| Phase 00B Part A smoke | 32 headless Chrome checks | 18 Dec 2026 |
| Phase 00B Part B smoke | 42 preview checks + 8 dev-server checks; Part A re-run 32/32; builds + `git diff --check` clean | 18 Dec 2026 |
| Phase 00B Part C verification | 49 headless Chrome checks (19 required verifications); Part A/B regression re-runs 52/52 + 42/42 + 8/8; builds + `git diff --check` clean | 18 Dec 2026 |
| Phase 00B owner QA | **Conditional acceptance APPROVED 20 Dec 2026** (ADR-022); full manual QA list above carried forward into integration testing & UAT — still NOT RUN | 20 Dec 2026 |
| Phase 01A hygiene/environment/builds | conflict-marker scan, ignore rules, `.env` mode 600, `git diff --check`, three builds, `prisma generate`/`prisma version` | 20 Dec 2026 |
| Phase 01A Prisma + env policy + Neon | `prisma validate`/`generate` exit 0; sanitised URL policy checks; Neon read-only queries (db `neondb`, role `neondb_owner`, PG 18.7, CONNECT/USAGE/CREATE) | 21 Dec 2026 |
| Phase 01A local + shadow connectivity & privileges | local `yaazhi_dev` + shadow `yaazhi_shadow` authenticated: identity, PG 18.6, CONNECT, `public` USAGE/CREATE, least-privilege role flags, dev≠shadow | 22 Dec 2026 |
| Phase 01A Prisma runtime query | `validate`/`generate` exit 0; `$queryRawUnsafe` returned `{"db":"yaazhi_dev","usr":"yaazhi_dev_user"}`; model-level queries deferred (zero-model schema) | 22 Dec 2026 |
| Phase 01A hosting readiness audit | Render build/start commands, `GET /api/health` 200, CORS preflight 204, all-interface bind, platform `PORT` precedence, GitHub Pages repo facts — **plan only, nothing deployed** (`HOSTING_DEPLOYMENT_PLAN.md`) | 22 Dec 2026 |
| Phase 01A **acceptance** | all mandatory checks pass — **awaiting owner approval before Phase 01B** | 22 Dec 2026 |
| GitHub Pages preparation | base path + deployment-specific hash router + 6 asset path fixes + favicon; Pages simulation **38/38**; permanent suites **123/123** on the default build; workflow YAML verified | 22 Dec 2026 |
| GitHub Pages **deployment** | workflow committed on `mani` (`07b7155`) and registered on `main` (`80a4d62`, single file only); `mani` added to the `github-pages` branch policy; run `50996044608` **success** → `https://manikandanrajaboopathi.github.io/SuperMarket_ERP/`; **live smoke 41/41**; Render `GET /api/health` → 200 | 22 Dec 2026 |
| Phase 01B+ suites | to be recorded per phase in DEVELOPMENT_PROGRESS.md | — |
