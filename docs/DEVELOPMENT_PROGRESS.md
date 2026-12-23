# DEVELOPMENT_PROGRESS.md — Yaazhi Super Store ERP

**Architecture version:** 1.0 · **Approved:** 18 December 2026 · **Branch:** `mani`
**Last updated:** 22 December 2026 · **Current phase:** 01B + 01B-SR1 **technically accepted** (162/162) → **Phase 01C unauthorized, not started** · **Side task:** GitHub Pages deployed and verified (owner-directed, not a Phase 01 batch)

> **Phase 00B conditional acceptance: APPROVED (20 Dec 2026).** Phase 01 is authorised to begin. Outstanding manual QA is carried forward into integration testing and UAT.
> **Phase 01A ACCEPTED by the owner: 22 Dec 2026** — all mandatory checks pass. **Phase 01B approved to proceed.** Acceptance is limited to Phase 01A scope (repository hygiene, environment & connectivity); it is **not** production readiness, not UAT, and does not close any outstanding security, manual-QA, infrastructure or pending-policy item.
> **FINAL OWNER ACCEPTANCE, 22 Dec 2026 — Phase 01B, Phase 01B-SR1 and SR1-OPEN-01 technically accepted** on the final reports and **162/162** automated checks (155 original + 7 parser tests; 23 configuration, 5 DTO, 4 readiness, 123 prototype, 7 request-parsing). All six targeted advisories resolved (body-parser ×2, qs ×4); **14 production advisories across 10 affected packages remain** under the temporary development-only disposition ([security register](PHASE_01B_SECURITY.md)). Scope: development/technical completion only. **Production remains blocked.** Local PostgreSQL and Neon credential rotations are owner-pending. All production, infrastructure, manual-QA, UAT and pending-policy restrictions remain active. **Phase 01C is unauthorized and not started.**
> **Hosting:** Render initial deployment succeeded (`https://yaazhi-erp-cloud-api.onrender.com`, `/api/health` → 200, commit `29a24cc`). **GitHub Pages deployed 22 Dec 2026** — `https://manikandanrajaboopathi.github.io/SuperMarket_ERP/`, built from `mani` @ `992d93b` (run `50996044608`, success; live smoke 41/41). See [`HOSTING_DEPLOYMENT_PLAN.md`](HOSTING_DEPLOYMENT_PLAN.md) (ADR-024, ADR-025).

Companion: [`DEVELOPMENT_ROADMAP.md`](DEVELOPMENT_ROADMAP.md) · [`DECISION_LOG.md`](DECISION_LOG.md) · [`TESTING_CHECKLIST.md`](TESTING_CHECKLIST.md)

> Update this file at the end of every phase and whenever a gate is passed or a blocker appears. Never mark unexecuted tests as passed.

---

## 1. Phase status

| Phase | Name | Status | Gate |
|---|---|---|---|
| 00 | Codebase audit | ✅ Complete | ✅ Passed |
| 00A | Architecture & documentation | ✅ Complete | ✅ Passed (approved 18 Dec 2026) |
| 00B | Critical prototype stabilization | ✅ Implementation complete (T1–T11 + Part C); permanent suites 123/123 | ✅ **Owner conditional acceptance APPROVED 20 Dec 2026** (ADR-022); manual QA carried into integration testing & UAT |
| 01 | Foundation, connectivity, sync PoC & test harness | 🟡 **01A + 01B + 01B-SR1 accepted (22 Dec 2026, 162/162)**; 01C–01H not started | **01B acceptance gate ✅ passed** (01B, SR1, SR1-OPEN-01); **01C requires separate authorization** and its schema/migration review gate |
| 02–17 | Implementation phases | ⛔ Not started | each requires explicit owner approval |

Parts A, B and C changes are confined to the frontend prototype and progress/testing documentation. No backend implementation, schema, migration or dependency changes.

## 2. Completed work

### Phase 00 — Codebase audit (18 Dec 2026)
- Read-only audit of frontend (React/Vite/Bootstrap, 6 modules, `localStorage` persistence), backend (NestJS scaffold, unused), Prisma stub, workspace config.
- Deliverable: [`PROJECT_CODEBASE_AUDIT.md`](PROJECT_CODEBASE_AUDIT.md) (historical record — do not rewrite).
- Known prototype defects catalogued (stock key mismatch, discount mode mismatch, tender enum drift, walk-in id mismatch, duplicate-checkout risk, orphan demo seeds).

### Phase 00A — Architecture & documentation (18 Dec 2026)
- Architecture proposal reviewed and **approved: version 1.0** with corrections (see [`PROJECT_ARCHITECTURE_REVIEW.md`](PROJECT_ARCHITECTURE_REVIEW.md) — Approved Architecture Revision).
- Permanent documentation set created:
  [`AGENTS.md`](../AGENTS.md) · [`ARCHITECTURE.md`](ARCHITECTURE.md) · [`DATABASE_DESIGN.md`](DATABASE_DESIGN.md) · [`BUSINESS_RULES.md`](BUSINESS_RULES.md) · [`API_CONTRACTS.md`](API_CONTRACTS.md) · [`DEVELOPMENT_ROADMAP.md`](DEVELOPMENT_ROADMAP.md) · [`DEVELOPMENT_PROGRESS.md`](DEVELOPMENT_PROGRESS.md) (this file) · [`DECISION_LOG.md`](DECISION_LOG.md) · [`TESTING_CHECKLIST.md`](TESTING_CHECKLIST.md).
- Verification: file set complete, cross-links resolve, decisions consistent, audit file unchanged.

## 3. Active work

### Phase 00B Part A — checkpoint from `mani` at `c227d36`

- T1 complete: baseline builds passed. T2 complete: POS uses `loadStockMap`, refreshes after stock changes and checks quantities again before writing. Counted goods require whole units; measured quantities support up to three decimals.
- T3 complete: canonical `cust-walkin` in selection, holds and new invoices. Existing history retained.
- T4 complete: cart, held estimate, payment, change and invoice use one calculation. Temporary POS convention: sum existing line totals including applicable tax, apply fixed or percentage discount in rupees to two decimals, round payable to whole rupees. Line tax is not reallocated. Older holds without a mode default to fixed. Replace with approved server pricing in Phase 08; statutory and discount policies are still pending.
- T5 complete: single/split methods aligned; legacy uppercase labels mapped for display/filtering without rewriting history. No external verification.
- T6 complete: synchronous lock plus disabled confirmation. Known pre-write rejection permits retry. After an uncertain write, stop and reconcile stock, movements and invoices before continuing. The lock lasts only for the mounted POS; refresh/navigation or another tab can bypass it. No atomicity, concurrency guarantee or server idempotency.
- T7 complete: separate purchase, sale, resalable/non-resalable return and signed adjustment types in writers/history. Non-resalable returns have zero sellable delta. Legacy classifications remain as stored.

Modified under `apps/frontend/src/`: `pages/billing/{BillingPage,HeldBillsTab,InvoiceModal,PaymentModal,PosBillingTab,SalesHistoryTab,SalesSummaryTab}.tsx`, `pages/customers/CustomerListTab.tsx`, `pages/inventory/{InventoryPage,StockHistoryValuationTab}.tsx`, `services/{billingService,salesReturnService}.ts`, `types/{billing,purchase}.ts`. Documentation: this file and [TESTING_CHECKLIST.md](TESTING_CHECKLIST.md).

Owner decisions recorded for pending work only:

- T8: empty coherent first run. Optional explicitly development-only demo with consistent product references. No automatic seeding into existing data, clearing storage or changing existing records.
- T9: hide customer credit and Store Credit; never convert historical Store Credit to cash. Refund/exchange settlement remains pending Phase 09.
- T10: hide batch, expiry and transfer UI. T11: full phase regression and sign-off.
- No backend, auth/RBAC, authoritative inventory, loyalty or sync work in 00B. Login accepts non-empty input and routes are public; prototype only.

### Phase 00B Part B — T8–T11 complete (18 Dec 2026)

- T8 complete: fresh browser starts empty and coherent. Loaders are read-pure (never write on read), so an absent key stays absent while an intentionally empty dataset (`[]`) persists; canonical walk-in customer and the five reference categories are preserved. Demo data is available only through the explicit development-only `window.__yaazhiSeedDemo()` helper: it refuses to write when any guarded operational key already holds data, its dataset is internally consistent (ledger Σ == stock balance, every sale/return/held item resolves to a demo product), and the production bundle contains no registration (tree-shaken; guarded by `import.meta.env.DEV`).
- T9 complete: customer credit UI hidden — no opening-balance/credit-limit inputs, no outstanding cards or columns, no record-payment or payment-history surfaces. Store Credit removed from new refund options while historical Store Credit records remain untouched. Zero/even-difference exchange settlement is blocked with a clear message (refund policy pending Phase 09); additional-payable exchanges complete as Cash. Supplier payables and supplier payments are untouched.
- T10 complete: batch, expiry and transfer UI hidden — transfer/expiry tabs, Stock Transfer button, Near Expiry card and batch modal are gone; Low Stock, Adjustment, History and Valuation tabs verified working. Components retained for future phases; stored batch/transfer data is preserved but no longer reachable through the UI.
- T11 complete: full regression — three builds exit 0 before and after, `git diff --check` clean, Part A smoke re-run 32/32 on the final build, Part B smoke 42 checks passed (first-run emptiness, sentinel-data preservation, hidden credit/inventory UI, return and exchange flows, demo-helper refusal, product/customer/supplier/purchase UI flows), development-server helper harness 8/8.

Modified under `apps/frontend/src/`: `main.tsx`, `services/{billingService,customerService,purchaseService,salesReturnService,productService}.ts`, new `services/demoDataService.ts`, `pages/customers/{CustomerFormModal,CustomerListTab,CustomerReportsTab,CustomerDashboardTab,CustomerProfileModal,CustomersPage}.tsx`, `pages/returns/{CreateReturnTab,ExchangeTab}.tsx`, `pages/inventory/InventoryPage.tsx`. Documentation: this file and [TESTING_CHECKLIST.md](TESTING_CHECKLIST.md).

### Phase 00B Part C — Optional POS billing & barcode configuration complete (18 Dec 2026)

- Feature configuration: new centralized `services/featureConfigService.ts` (`yaazhi_feature_config_v1`; defaults `posBillingEnabled: false`, `barcodeRequired: false`; merge-preserving save so unrelated settings are never overwritten; change events + `storage` subscription so changes propagate without manual refresh; active-checkout registry) and new `pages/settings/SettingsPage.tsx` (immediate-save switches, ON/OFF badges with `Disabled (default)` label, guard warning). Feature availability is independent of user permissions.
- POS disabled (default): POS nav hidden (desktop aside + offcanvas), checkout surfaces hidden, direct `/billing` redirected to `/`, new POS sales/returns/exchange creation and F2/F4/F6/F8 shortcuts blocked with a checkout-blocked banner; read-only invoice history, held bills, stock, payments, products, purchases, suppliers, inventory, customers, adjustments, low-stock, reports and supplier payables all keep working. Manual stock-out writes a stock movement only — never a sales invoice.
- Barcode optional (default): name/SKU search works for barcode-less products; blank barcodes never duplicate-error; CSV import accepts blank barcodes. Barcode-required mode: POS shows a `Barcode required` badge, disables Add for products without a non-empty barcode, still allows barcoded products; Products page shows a noncompliant-product warning count. No fictional barcode generation and no product modification. Stock movements reference Product IDs, never barcodes; SKU stays a unique operational id, Product ID canonical; Product ↔ ProductBarcode 0..* documented only.
- Active checkout preservation: cart persists in sessionStorage (`yaazhi_pos_cart_v1`) across navigation and reload; POS cannot be disabled while an active checkout exists (warning notice, config unchanged) until the cart is completed, held or explicitly cleared — data is never silently discarded.
- Verification: Part C harness **49/49** covering all 19 required checks; Part A regression re-run **52/52**, Part B **42/42**, Part B dev-server **8/8** on the final build; `build:shared`/`build:frontend`/`build:backend` exit 0; `git diff --check` clean. The original `/tmp/opencode` harness files were lost in a 19 Dec 2026 `/tmp` cleanup and were recreated this session — results are from the recreated harnesses (reported honestly).
- Modified under `apps/frontend/src/`: new `services/featureConfigService.ts`, new `pages/settings/SettingsPage.tsx`; `routes/AppRoutes.tsx`, `components/layout/AppLayout.tsx`, `pages/billing/{BillingPage,PosBillingTab}.tsx`, `pages/returns/{SalesReturnsPage,ReturnDashboardTab}.tsx`, `pages/products/{ProductFormModal,ProductsPage,ImportExportModal}.tsx`. No backend, Prisma schema, migration or dependency changes. Documentation: this file, [TESTING_CHECKLIST.md](TESTING_CHECKLIST.md), and Part C amendments across `AGENTS.md`, `ARCHITECTURE.md`, `DATABASE_DESIGN.md`, `BUSINESS_RULES.md` (new §13), `API_CONTRACTS.md`, `DEVELOPMENT_ROADMAP.md`, `DECISION_LOG.md` (ADR-018), `PROJECT_ARCHITECTURE_REVIEW.md`.

### Phase 01A — repository hygiene, environment & connectivity (20–22 Dec 2026) ✅ COMPLETE · ✅ **OWNER-ACCEPTED 22 Dec 2026**

Approved scope: repository hygiene, environment configuration, documentation reconciliation and **non-destructive** compatibility verification only. No frontend/backend/shared source, no Prisma schema, no migrations, no DB objects or roles, no dependencies, no manifest/lockfile changes, no commits (ADR-022).

Completed 20 Dec 2026:
- Resolved the committed merge-conflict markers in `.gitignore` and `README.md` (merged both sides; `.env`/`.env.*` ignored with `!.env.example` tracking, `backups/` + dump patterns added, `.opencode/` ignored, Prisma migration sources and `tests/prototype/` stay tracked).
- Rebuilt `.env.example` with safe placeholders, sectioned by *required for 01A*, *required for runtime*, *reserved for later phases* (`SHADOW_DATABASE_URL`, `TEST_DATABASE_URL`, `CLOUD_DATABASE_URL`, `ENABLE_CLOUD_SIM=false`), *reserved for Phase 02* (JWT) and *optional integration* (`GEMINI_API_KEY` — still referenced by `products.controller.ts`, therefore preserved). Added `TZ=Asia/Kolkata`.
- Reconciled approved decisions **D1–D5, R1** and the additional Phase 01 corrections across `DECISION_LOG.md` (ADR-019…022), `DATABASE_DESIGN.md`, `ARCHITECTURE.md`, `API_CONTRACTS.md`, `DEVELOPMENT_ROADMAP.md`.
- Recorded the owner-run database provisioning procedure (roles/databases, interactive passwords, cross-database limitations, read-only verification) in `DATABASE_DESIGN.md` §8 — **prepared, not executed**.

Completed 21 Dec 2026 (owner provisioned root `.env` and a Neon cloud environment):
- Verified `.env` exists, mode **600**, Git-ignored; `.env.example` still trackable; **no credential value printed anywhere**.
- Verified `DATABASE_URL` / `SHADOW_DATABASE_URL` are structurally valid and policy-compliant: both local (`127.0.0.1:5432`), **different databases** (`yaazhi_dev` vs `yaazhi_shadow`), never Neon; `ENABLE_CLOUD_SIM=false`; `TZ=Asia/Kolkata`.
- Verified `CLOUD_DATABASE_URL` without exposing credentials: **Neon** endpoint (AWS Singapore), database `neondb`, role `neondb_owner`, `sslmode=require`.
- Verified **Neon** with read-only queries: `current_database()=neondb`, `current_user=neondb_owner`, `PostgreSQL 18.7`, `CONNECT=true`, `public` schema `USAGE=true`/`CREATE=true`, **0 tables** (nothing provisioned by us).
- `npx prisma validate` → **exit 0** ("Environment variables loaded from .env", schema valid); `npx prisma generate` → **exit 0** (Client v6.19.3, 110 ms).
- Added optional `CLOUD_DIRECT_DATABASE_URL` placeholder to `.env.example` (reserved for future Prisma cloud migrations; not set in `.env`); documented Neon/Render and the local-vs-cloud rules (ADR-023).
- **Local and shadow connectivity BLOCKED**: PostgreSQL is listening on `127.0.0.1:5432` and role `yaazhi_dev_user` exists, but authentication fails (`FATAL: password authentication failed for user "yaazhi_dev_user"`) with the password stored in `.env` — the stored password does not match the role password. `.env` was **not** modified.

Completed 22 Dec 2026 (owner corrected local PostgreSQL authentication; HEAD moved to `29a24cc` — the owner committed the 13 Phase 01A files and pushed, tree clean, `mani` in sync with `origin/mani`):
- **Local `yaazhi_dev` authenticated** via PG18 `psql`: `current_database()=yaazhi_dev`, `current_user=yaazhi_dev_user`, **PostgreSQL 18.6 (Ubuntu 18.6-0ubuntu0.26.04.1)**, `CONNECT=true`, `public.USAGE=true` / `public.CREATE=true`, `tables=0`.
- **Shadow `yaazhi_shadow` authenticated**: `current_database()=yaazhi_shadow`, same role, same version, `CONNECT=true`, `public.USAGE=true` / `public.CREATE=true`, `tables=0`.
- **Role privileges verified (both databases):** `super=false createdb=false createrole=false replication=false canlogin=true bypassrls=false`, `is_superuser=false`. Cross-role check confirms `yaazhi_dev_user` only — no superuser/CREATEDB/CREATEROLE/replication rights.
- **Database identities:** `yaazhi_dev` owner `yaazhi_dev_user`, `yaazhi_shadow` owner `yaazhi_dev_user`, both `public CONNECT=false` (least privilege); **dev-vs-shadow identity comparison PASS** (different databases).
- **Neon re-verified:** `neondb` / `neondb_owner` / **PostgreSQL 18.7**, `CONNECT=true`, `public` USAGE+CREATE, `tables=0`; role flags show `createdb=true createrole=true replication=true bypassrls=true` → **owner role confirmed as too privileged to be the runtime role** (ADR-024 / hosting plan §4 S6).
- `npx prisma validate` → **exit 0**; `npx prisma generate --schema=prisma/schema.prisma` → **exit 0** (Client v6.19.3).
- **Prisma runtime query round-trip achieved:** `PrismaClient.$queryRawUnsafe('select current_database(), current_user')` → `[{"db":"yaazhi_dev","usr":"yaazhi_dev_user"}]`, exit 0. **Model-level queries remain unavailable — the schema still has no models; the zero-model limitation is preserved** (no temporary model was added).
- Environment security re-verified: `.env` mode **600**, Git-ignored (`.gitignore:16`), 9 keys, no duplicates, no encoding issues; `DATABASE_URL`/`SHADOW_DATABASE_URL` local and not Neon; `CLOUD_DATABASE_URL` Neon + `sslmode=require`; `ENABLE_CLOUD_SIM=false`; `TZ=Asia/Kolkata`.
- Builds re-verified green: `build:shared` / `build:backend` / `build:frontend` all **exit 0**.
- Hosting readiness audit completed (plan only): `docs/HOSTING_DEPLOYMENT_PLAN.md` created; ADR-024 recorded. **No** source, schema, migration, dependency, workflow or deployment changes.

**Phase 01A status: COMPLETE — all mandatory checks pass. ACCEPTED by the owner on 22 Dec 2026; Phase 01B approved to proceed.**

#### Phase 01A acceptance record (22 Dec 2026)

- **Accepted by:** project owner (FocusOwl), via written approval that also approved the consolidated Phase 01B implementation plan.
- **Scope of acceptance:** Phase 01A only — repository hygiene, `.env`/`.env.example` correctness, local + shadow + Neon connectivity, Prisma validate/generate, build verification, hosting readiness audit.
- **Explicitly NOT implied by this acceptance:** production readiness · UAT · closure of outstanding security tasks · completion of manual QA · finalization of infrastructure decisions (Render database target, Neon pooled endpoint, least-privilege runtime role) · resolution of any pending business policy (GST, discounts, loyalty economics, refund tender, pricing, session duration, sync scope) · acceptance of Phase 01B or any later batch.
- **Carried forward unchanged:** every row in §4 Blockers & open items except the 01A gate row itself.

### GitHub Pages deployment preparation (22 Dec 2026, owner-directed — outside the Phase 01 batch order)

Not a Phase 01 batch; carried out at the owner's request alongside the Render deployment. **No backend, Prisma, migration, Neon or test-harness change.** Decisions recorded as ADR-025; details in [`HOSTING_DEPLOYMENT_PLAN.md`](HOSTING_DEPLOYMENT_PLAN.md).

Committed as `07b7155` on `mani` and pushed; deployed 22 Dec 2026:
- `apps/frontend/vite.config.ts` — `base: process.env.VITE_BASE_PATH || '/'`; local base `/` preserved.
- `apps/frontend/src/App.tsx` — deployment-specific router: `HashRouter` only when `VITE_ROUTER_MODE === 'hash'`, otherwise `BrowserRouter`.
- `apps/frontend/src/pages/auth/LoginPage.tsx` (5) and `ProductsPage.tsx` (1) — `'/images/…'` → `` `${import.meta.env.BASE_URL}images/…` ``.
- `apps/frontend/index.html` — `<link rel="icon" href="data:,">` (removes the static-host `/favicon.ico` 404; no visual change).
- `.github/workflows/deploy-frontend.yml` — **new**: `workflow_dispatch` only, `refs/heads/mani` only, `contents: read` / `pages: write` / `id-token: write`, `concurrency: github-pages` (`cancel-in-progress: false`), root `npm ci`, `build:shared` then `build:frontend` with `VITE_BASE_PATH=/SuperMarket_ERP/` + `VITE_ROUTER_MODE=hash`, uploads **only** `apps/frontend/dist`, no secrets.

Owner-reported infrastructure state: Render backend live at `https://yaazhi-erp-cloud-api.onrender.com` (`GET /api/health`, commit `29a24cc`); GitHub Pages source set to **GitHub Actions**; target branch `mani`.

### Phase 01B — NestJS core foundation, API standards, Swagger & baseline HTTP security (22 Dec 2026) ✅ TECHNICALLY ACCEPTED

Approved scope: backend foundation only. **Not** performed: Prisma schema/migration changes, DB create/reset, auth/RBAC, business modules, frontend source changes, workflow changes, `.env` credential edits, Neon connection, sync implementation, Render/Pages deploys, commits/pushes, any change to `main`, or the start of Phase 01C. Decisions: ADR-026 (HTTP & runtime foundation) and ADR-027 (dependencies & verification approach).

**Installed (ADR-020 designations, owner-approved):** `@nestjs/swagger@7.4.2` and `helmet@8.3.1` (exact) in `apps/backend`; root `overrides` `js-yaml@4.3.3` and `lodash@4.18.1` to clear the advisories the install exposed. Production audit improved 13 (9 high, 4 moderate) → 12 (7 high, 5 moderate). No framework upgrade, no unrelated dependency touched.

**New backend source** (`apps/backend/src/`):

- `common/config/env.validation.ts` — dependency-free, side-effect-free validator run **before** `NestFactory.create`: `APP_RUNTIME_MODE` isolation (C4), approved local/LAN host allowlist (IP literals only, no DNS), independent `DATABASE_URL`/`SHADOW_DATABASE_URL` checks, `host`/`hostaddr` bypass rejection, `CORS_ORIGINS`→`CORS_ORIGIN`→dev-default→production-empty allowlist, Swagger default, `LOG_LEVEL`/`PORT`/`TZ`/`ENABLE_CLOUD_SIM` rules, and value-free `EnvValidationError` (code + `issues[]` of `{variable, rule}` only, single-line stack).
- `common/logger/redact.ts` + `common/logger/json-logger.service.ts` — secret redaction (URL credentials, `Bearer`/`Basic`, `?key=`-style params, secret-looking keys; nested objects depth-limited and cycle-safe; stacks dropped entirely) and a JSON-lines `NestLoggerService` with level gating.
- `common/middleware/request-id.middleware.ts` + `common/middleware/access-log.middleware.ts` — `X-Request-Id` generation/echo/validation and one structured access line per completed response via `res.on('finish')`.
- `common/filters/all-exceptions.filter.ts` + `common/dto/api-error.codes.ts` — the single `{statusCode, code, message, details?, requestId}` error body, `VALIDATION_FAILED` with `details.violations`, `INTERNAL_ERROR` with no stack, deliberate `503` bodies passed through unchanged.
- `health/{health.controller.ts, readiness.service.ts, health.module.ts}` — `GET /api/health` (version-neutral, DB-independent), `/api/health/live`, `/api/health/ready` using `` $queryRaw`SELECT 1` `` with a 2000 ms budget, 1000 ms result TTL and a single-flight guard; `scope: "connectivity"` states explicitly what it does and does not prove.
- `products/dto/ai-detect.request.ts` — class-validator DTO for the existing prototype endpoint (the Gemini key moved from the query string to the `x-goog-api-key` header).

**Modified:** `main.ts` (env gate → transport-aware Helmet → request id → access log → CORS allowlist → `setGlobalPrefix('api')` → URI versioning `defaultVersion: '1'` → `ValidationPipe` with explicit `validatorPackage`/`transformerPackage` → exception filter → shutdown hooks → gated Swagger → explicit `listen(port, host)`), `app.module.ts` (AppController dropped, `HealthModule` added, `ConfigModule.forRoot` envFilePath unchanged), `database/prisma.service.ts` (a database failure at startup is logged and swallowed — it must never terminate the process), `products/products.controller.ts` (v1 versioning + Swagger decorators + header API key), `.env.example` (new optional placeholders). **Deleted:** `src/app.controller.ts` (replaced by `health/`).

**Tests:** `apps/backend/tests/config/env.validation.test.ts` — 22 checks on Node's built-in `node:test`, **zero dependencies added** (Phase 01D keeps jest per ADR-021). New scripts: root `typecheck` / `test:config`, backend `typecheck` / `test:config`.

**Verification (executed 22 Dec 2026):** typecheck exit 0 · `nest build` exit 0 · `prisma validate` exit 0 (schema untouched) · `npm ci --dry-run` exit 0 · `git diff --check` clean · configuration suite **22/22** · permanent prototype suites **123/123** · boot, health, liveness, readiness (up and down), `/api/v1` vs `/api/vv1` 404 proof, Swagger on/off, transport-aware headers, CORS allowlist (GitHub Pages still excluded), request-id handling, error contract, 60 + 200 concurrent readiness probes, cloud-mode fail-closed, public-host rejection, graceful SIGTERM and a full secret-free log scan — all **PASS**. Items not executed are recorded as **NOT RUN** or **NOT CAPTURED** in [`TESTING_CHECKLIST.md`](TESTING_CHECKLIST.md); none is marked passed.

**Regression found during verification:** installing `@nestjs/swagger` pulled in `@nestjs/mapped-types`, whose optional peer range (`class-validator ^0.13 ‖ ^0.14`) conflicts with the app's `^0.15.1`, so npm stopped hoisting `class-validator` to the root `node_modules` and `ValidationPipe` terminated the process at bootstrap. Fixed with explicit `validatorPackage`/`transformerPackage` — **no dependency change**. Restoring the hoist needs owner approval (see §4).

Modified under `apps/backend/`: `main.ts`, `app.module.ts`, `app.controller.ts` (deleted), `database/prisma.service.ts`, `products/products.controller.ts`, new `common/**`, new `health/**`, new `products/dto/`, new `tests/config/`. Repo root: `package.json` (scripts + overrides), `package-lock.json`, `.env.example`. Documentation: this file, `DECISION_LOG.md` (ADR-026, ADR-027), `ARCHITECTURE.md`, `DATABASE_DESIGN.md`, `API_CONTRACTS.md`, `TESTING_CHECKLIST.md`, `HOSTING_DEPLOYMENT_PLAN.md`. **No frontend file, no workflow file, no Prisma schema and no `.env` value was changed.**

### Phase 01B technical closure — accepted by owner

22 Dec 2026: clean install and boot verified. Keep the workspace pipe factory; no root hoist. Replaced unrestricted forwarded-protocol trust with default-deny exact peer checks. Local TLS proxy and Chrome Swagger checks passed. Configuration 23/23, DTO 5/5, readiness 4/4 including mock query counts and timeout recovery. Prototype 123/123 on final sequential run (initial parallel Part C failure). See [closure verification](TESTING_CHECKLIST.md#01b-closure-verification) for exits; these results supersede earlier 01B counts, proxy behavior and outstanding local TLS/query-count checks. No 01C work authorised.

## 4. Blockers & open items

| Item | Type | Where |
|---|---|---|
| ~~**Phase 01A acceptance gate**~~ — **RESOLVED 22 Dec 2026**: owner accepted Phase 01A and approved Phase 01B. Acceptance is scoped to 01A only and does **not** imply production readiness; all security, manual-QA, infrastructure and pending-policy items below remain open. | ✅ **resolved** | this file §1 · DECISION_LOG change history |
| ~~**Phase 01B acceptance gate**~~ — **RESOLVED 22 Dec 2026**: owner accepted Phase 01B, Phase 01B-SR1 and SR1-OPEN-01 on 162/162 automated checks; six targeted advisories resolved. Technical/development scope only — production, infrastructure, manual-QA, UAT and pending-policy items below remain open. | ✅ **resolved** | this file §1 · TESTING_CHECKLIST · DECISION_LOG |
| **Owner rotation pending:** previously exposed local development credential (primary/shadow) and Neon. Verify fresh connections and old credential revocation privately. | Pending confirmation | Owner only |
| **Production hold:** six parser findings cleared locally; 10 affected production packages, 14 GHSAs remain. Temporary development-only disposition. | Open | [Security review](PHASE_01B_SECURITY.md) |
| Explicit workspace pipe verified; avoid mapped-type validation inheritance until compatibility is verified. | Constraint | ADR-027 D3 amendment |
| ~~GitHub Pages not deployable yet~~ — **resolved 22 Dec 2026**: default branch stays `main`; **only** the workflow file was added to `main` (`80a4d62`, single-file commit, content identical to `mani`), then dispatched with `--ref mani`. The workflow's `GITHUB_REF != refs/heads/mani` guard keeps `main` fail-closed. The `github-pages` environment initially allowed only `main` (deploy rejected: *"Branch `mani` is not allowed"*); `mani` was added to its branch policy → `["main","mani"]`. | ✅ **resolved** | ADR-025 · HOSTING_DEPLOYMENT_PLAN §3.1 |
| ~~Render Auto-Deploy not verifiable from here~~ — **resolved 22 Dec 2026**: owner confirmed auto-deploy **disabled** before the push; the push to `mani` (`29a24cc..992d93b`) did not redeploy the backend. | ✅ **resolved** | Step 2 safety check |
| **Render service database unverified** — commit `29a24cc` has a single NestJS app reading `DATABASE_URL`; the owner must confirm which database it is bound to and that no local credential was entered in Render | 🚧 **owner verification** (ADR-024 §7 decision 1) | HOSTING_DEPLOYMENT_PLAN §1, §7 |
| Owner-run provisioning of `yaazhi_test` / `yaazhi_restore_test` | 🚧 deferred to 01D / 01G | DATABASE_DESIGN §8 |
| **Render deployment blocked** — what database the Render-hosted backend uses is undecided; the repo has a single NestJS app with no cloud entry point | 🟡 decision required before any Render deploy (ADR-024) | HOSTING_DEPLOYMENT_PLAN §7 decision 1 |
| GitHub Pages: source branch (`mani` vs `main`), Vite base path / custom domain, deep-link strategy | ⏳ owner decisions | HOSTING_DEPLOYMENT_PLAN §7 decisions 2–4 |
| Neon **pooled** endpoint not confirmed (configured URL appears to be the direct endpoint); least-privilege runtime role not created (`neondb_owner` has createdb/createrole/replication/bypassrls) | 🚧 owner action before any hosted backend (ADR-024) | HOSTING_DEPLOYMENT_PLAN §1.4, §4 S6 |
| GST/statutory policy | ⏳ pending policy | BUSINESS_RULES §12 → Phase 03 |
| Discount/rounding policy | ⏳ pending policy | Phase 03 |
| Loyalty economics | ⏳ pending policy | Phase 07 |
| Purchase/GST/freight policies | ⏳ pending policy | Phase 05 |
| Refund tender / unverified e-payment / damaged-return accounting | ⏳ pending policy | Phase 09 |
| Pricing mode default & rounding | ⏳ pending policy | Phase 08 |
| Session duration policy | ⏳ pending policy | Phase 02 |
| Counter volume, server hardware/OS, client hardware, terminal count, daily billing volume | ⏳ deferred infrastructure decision (ADR-022) — before production sizing/deployment only | Phase 01 / deployment |
| Sync scope/freshness | ⏳ pending decision (providers decided: Neon + Render + GitHub Pages, ADR-023/024) | Phase 11–12 |
| Backup retention/RPO/RTO | ⏳ pending decision | Phase 14 |
| `.opencode/plans/PROJECT_CODEBASE_AUDIT.md` is tracked although `.opencode/` is now ignored | ⚠️ observation — untracking needs owner instruction | `.gitignore` |
| `showToast` auto-hide timer not cancelled (`SalesReturnsPage`, `PurchasesPage`) | 🧾 non-blocking technical debt (ADR-022) | frontend prototype |

## 5. Test results

| When | What | Result |
|---|---|---|
| Phase 00 | `npm ci`, `prisma generate`, `build:frontend/backend/shared` | ✅ exit 0 |
| Phase 00 | lint/test scripts | ⚠️ none exist yet (harness arrives Phase 01) |
| Phase 00A | documentation verification | ✅ passed |
| Phase 00B Part A | `npm run build:shared`, `npm run build:frontend`, `npm run build:backend` before and after | All exit 0; existing Vite >500 kB chunk warning |
| Phase 00B Part A | Isolated headless Chrome smoke checks | 32 passed; remaining manual QA in [checklist](TESTING_CHECKLIST.md) |
| Phase 00B Part B | `npm run build:shared`, `npm run build:frontend`, `npm run build:backend` before and after + `git diff --check` | All exit 0; diff check clean; existing Vite >500 kB chunk warning |
| Phase 00B Part B | Headless Chrome Part B smoke (first run, data preservation, hidden UI, return/exchange, inventory tabs, demo helper, UI flows) | 42 passed |
| Phase 00B Part B | Development-server demo-helper harness (opt-in seed, refusal on re-run) | 8 passed |
| Phase 00B Part B | Part A regression re-run on final build | 32 passed |
| Phase 00B Part C | `npm run build:shared`, `npm run build:frontend`, `npm run build:backend` + `git diff --check` | All exit 0; diff check clean; existing Vite >500 kB chunk warning |
| Phase 00B Part C | Headless Chrome Part C verification harness (19 required checks: defaults off, persistence, route block, barcode-independent workflows, enable/disable, active-checkout preservation, read-only access, regressions, branding/layout) | 49 passed |
| Phase 00B Part C | Part A/B regression re-runs on final build (harnesses recreated after `/tmp` cleanup of 19 Dec 2026) | Part A 52/52; Part B 42/42; Part B dev-server 8/8 |
| 19 Dec 2026 | Permanent regression suites in `tests/prototype/` — full rebuild (`build:shared`, `build:frontend`, `build:backend`) then all four suites run from the repository root, each in its own headless Chrome profile | ✅ Part A **44/44**, Part B **31/31**, Part B dev **8/8**, Part C **40/40** — **123/123**, exit 0; `git diff --check` clean; no manifest/lockfile changes |
| 20 Dec 2026 (01A) | `npx prisma validate` | ❌ then `P1012 DATABASE_URL` (no `.env`) — **superseded 21 Dec** |
| 20 Dec 2026 (01A) | `npx prisma generate` / `prisma version` | ✅ exit 0 · Client v6.19.3 · binaryTarget `debian-openssl-1.1.x` · Node v24.21.0 · TS 5.9.3 |
| 20 Dec 2026 (01A) | Conflict-marker scan · `.env` ignore rules · `.env.example` tracking · `git diff --check` | ✅ no conflict markers; `.env`/nested `.env*` ignored; `.env.example` trackable; diff check clean |
| 20 Dec 2026 (01A) | `build:shared`, `build:frontend`, `build:backend` | ✅ all exit 0 (frontend `dist/assets/index-*.js` 516.19 kB, existing >500 kB chunk warning only) |
| 21 Dec 2026 (01A) | `.env` presence, permissions, Git ignore, `.env.example` trackability | ✅ exists, mode **600**, ignored by `.gitignore:16`, `.env.example` trackable; 9 keys, no duplicates, no stray whitespace/control characters |
| 21 Dec 2026 (01A) | `DATABASE_URL` / `SHADOW_DATABASE_URL` policy check (sanitised — no credentials printed) | ✅ both `postgresql://` on `127.0.0.1:5432`, users present, **different databases** `yaazhi_dev` vs `yaazhi_shadow`, neither is a Neon host |
| 21 Dec 2026 (01A) | `CLOUD_DATABASE_URL` inspection (sanitised) | ✅ Neon host `ep-…ap-southeast-1.aws.neon.tech`, db `neondb`, user `neondb_owner`, `sslmode=require`, password present |
| 21 Dec 2026 (01A) | Neon read-only queries via PG18 `psql` | ✅ `current_database()=neondb` · `current_user=neondb_owner` · **PostgreSQL 18.7** · `CONNECT=true` · `public.USAGE=true` `public.CREATE=true` · `tables=0` |
| 21 Dec 2026 (01A) | `npx prisma validate` | ✅ **exit 0** — "Environment variables loaded from .env"; schema valid |
| 21 Dec 2026 (01A) | `npx prisma generate --schema=prisma/schema.prisma` | ✅ **exit 0** — Prisma Client **v6.19.3** generated in 110 ms (schema still has no models) |
| 21 Dec 2026 (01A) | Local dev DB connectivity (`current_database()`, `current_user`, version, CONNECT, `public` USAGE/CREATE, `pg_roles` flags) | ⛔ then **BLOCKED** — `FATAL: password authentication failed for user "yaazhi_dev_user"` — **resolved 22 Dec, superseded below** |
| 21 Dec 2026 (01A) | Shadow DB connectivity + dev-vs-shadow identity comparison | ⛔ then **BLOCKED** — same authentication failure — **resolved 22 Dec, superseded below** |
| 21 Dec 2026 (01A) | `ENABLE_CLOUD_SIM` / `TZ` / cloud-host policy | ✅ `ENABLE_CLOUD_SIM=false`, `TZ=Asia/Kolkata`, local DB not replaced by Neon |
| 22 Dec 2026 (01A) | `.env` security (mode, Git ignore, key set) after owner correction | ✅ mode **600**, ignored at `.gitignore:16`, 9 keys, no duplicates, no encoding issues |
| 22 Dec 2026 (01A) | Local `yaazhi_dev` authenticated queries (identity, version, CONNECT, schema privileges, role flags, `pg_roles`) | ✅ `yaazhi_dev` / `yaazhi_dev_user` / **PostgreSQL 18.6** / `CONNECT=true` / `public` USAGE+CREATE / `super=false createdb=false createrole=false replication=false canlogin=true bypassrls=false` / `tables=0` |
| 22 Dec 2026 (01A) | Shadow `yaazhi_shadow` authenticated queries (same set) | ✅ `yaazhi_shadow` / `yaazhi_dev_user` / **PostgreSQL 18.6** / `CONNECT=true` / `public` USAGE+CREATE / same least-privilege role flags / `tables=0` |
| 22 Dec 2026 (01A) | **dev-vs-shadow identity comparison** | ✅ **PASS** — `yaazhi_dev` ≠ `yaazhi_shadow`; both owned by `yaazhi_dev_user`; `public CONNECT=false` on both |
| 22 Dec 2026 (01A) | Neon re-verification (identity, version, CONNECT, schema privileges, role flags) | ✅ `neondb` / `neondb_owner` / **PostgreSQL 18.7** / `CONNECT=true` / USAGE+CREATE / `tables=0`; role flags `createdb=true createrole=true replication=true bypassrls=true` → owner role must not become the runtime role (ADR-024) |
| 22 Dec 2026 (01A) | `npx prisma validate` | ✅ **exit 0** — schema valid, `.env` loaded |
| 22 Dec 2026 (01A) | `npx prisma generate --schema=prisma/schema.prisma` | ✅ **exit 0** — Prisma Client **v6.19.3** |
| 22 Dec 2026 (01A) | **Prisma runtime read-only query** (`$queryRawUnsafe`) | ✅ **exit 0** — `[{"db":"yaazhi_dev","usr":"yaazhi_dev_user"}]`; **model-level queries still unavailable (zero-model schema preserved)** |
| 22 Dec 2026 (01A) | `build:shared` / `build:backend` / `build:frontend` re-run | ✅ all **exit 0** |
| 22 Dec 2026 (01A) | Tracked-file secret sweep + conflict-marker scan + `git status` | ✅ no credentials in tracked files (only `.env.example` placeholders); no conflict markers; tree clean; HEAD `29a24cc` in sync with `origin/mani` |
| 22 Dec 2026 (01A) | Hosting readiness audit (render commands, health endpoint, CORS, host binding, Pages facts) | ✅ documented in [`HOSTING_DEPLOYMENT_PLAN.md`](HOSTING_DEPLOYMENT_PLAN.md) — **plan only, nothing deployed** |
| 22 Dec 2026 (Pages prep) | `VITE_BASE_PATH` unset vs `/SuperMarket_ERP/` builds | ✅ local build keeps `src="/assets/…"`; Pages build emits `/SuperMarket_ERP/assets/…` and `url(/SuperMarket_ERP/assets/bootstrap-icons-….woff2)` |
| 22 Dec 2026 (Pages prep) | 6 absolute `/images/…` literals after the change | ✅ Pages build → `"/SuperMarket_ERP/images/…"`; **0** un-prefixed leftovers; local build unchanged (`"/images/…"`) |
| 22 Dec 2026 (Pages prep) | `npm run build:shared` / `build:frontend` / `build:backend` + `npx prisma validate` | ✅ all exit 0 |
| 22 Dec 2026 (Pages prep) | Permanent suites vs the **default** build | ✅ **123/123** — part-a 44, part-b 31, part-b-dev 8, part-c 40 (all exit 0) |
| 22 Dec 2026 (Pages prep) | **Pages simulation** — `dist` served at `/SuperMarket_ERP/` with **no** history fallback | ✅ **38/38** — assets/fonts/images 200; deep path 404 (fallback not needed); home, `#/sales` deep link, refresh keeps route, login + logo + video, empty-state image, settings + app logo, no overflow at 1440px/390px, localStorage survives reload, **0 failed/4xx requests**, **0 credentials in bundle** |
| 22 Dec 2026 (Pages prep) | Workflow YAML structure + secret sweep | ✅ parsed; `workflow_dispatch` only; `mani`-only; correct permissions/concurrency/artifact path; no secret-like strings |
| 22 Dec 2026 (Pages prep) | `git diff --check` / conflict markers / protected paths | ✅ clean; 0 markers; `apps/backend`, `prisma`, `tests`, manifests, `.env`, `.env.example`, `.gitignore`, `README.md` untouched |
| 22 Dec 2026 (01B) | Dependency compatibility check + `npm install --workspace=apps/backend --save-exact @nestjs/swagger@7.4.2 helmet@8.3.1` | ✅ peers/engines verified first; install exit 0 |
| 22 Dec 2026 (01B) | Security overrides `js-yaml@4.3.3` / `lodash@4.18.1` + `npm audit --omit=dev` | ✅ production audit **13 (9 high, 4 moderate) → 12 (7 high, 5 moderate)**; `lodash` and `js-yaml` no longer flagged. Full-tree audit **baseline NOT CAPTURED** (reported as such); post-install full tree 25 (3 low, 11 moderate, 11 high) |
| 22 Dec 2026 (01B) | `npm ci --dry-run` · `git diff --check` | ✅ exit 0 · ✅ no whitespace errors |
| 22 Dec 2026 (01B) | `npm run typecheck` · `npm run build:backend` · `npx prisma validate` | ✅ exit 0 · ✅ exit 0 · ✅ exit 0 (schema untouched, zero models preserved) |
| 22 Dec 2026 (01B) | `npm run test:config` (`node --test`, zero dependencies) | ✅ **22/22** across 5 suites — host allowlist, runtime-mode isolation incl. `CLOUD_DATABASE_URL` never read, database URL rules, environment rules, secret protection |
| 22 Dec 2026 (01B) | Boot (development) + `GET /api/health` (C5) + `/api/health/live` + `/api/health/ready` | ✅ all **PASS**; legacy body preserved (`billing-inventory-backend`, ISO timestamp); readiness `scope:"connectivity"` |
| 22 Dec 2026 (01B) | Readiness with the database unreachable | ✅ **PASS** — `503 DATABASE_UNAVAILABLE`, `/api/health` still `200`, process alive, bounded ~25 ms, repeat probe also `503` |
| 22 Dec 2026 (01B) | C1 URI versioning (`/api/v1` vs `/api/vv1` vs unversioned) | ✅ **PASS** — `400` / **404** / **404** |
| 22 Dec 2026 (01B) | Swagger on (dev) / off (production) + OpenAPI paths + asset reachability + inline-script check | ✅ **PASS** — `/api/docs`, `-json`, `-yaml` `200`; 4 documented paths; assets `200` same-origin; **0 inline `<script>`** so CSP holds |
| 22 Dec 2026 (01B) | C3 transport-aware headers (plain HTTP vs `X-Forwarded-Proto: https`) | ✅ **PASS** — no `upgrade-insecure-requests`/HSTS on HTTP; both present when forwarded as HTTPS |
| 22 Dec 2026 (01B) | CORS allowlist (localhost allowed, GitHub Pages excluded, unknown origin blocked, no-`Origin` allowed) | ✅ **PASS** |
| 22 Dec 2026 (01B) | `X-Request-Id` generation / echo / malformed replacement; structured error contract | ✅ **PASS** — `VALIDATION_FAILED` with `details.violations`, `NOT_FOUND`, both with `requestId`, no stack |
| 22 Dec 2026 (01B) | Readiness non-accumulation (60 then 200 concurrent probes) | ✅ **PASS** — all `200`, no error lines, process alive. Direct single-query observation **NOT RUN** (no instrumentation added); single-flight verified by code inspection |
| 22 Dec 2026 (01B) | C4 fail-closed cloud mode; public/cloud host rejected in development **and** production; `host=` bypass rejected | ✅ all **PASS**, exit 1 each, **no credential or host material in the output** |
| 22 Dec 2026 (01B) | Graceful `SIGTERM`; secret-free log scan; `.env` untouched | ✅ exited in ~200 ms · ✅ no `postgres://`/`password`/`secret`/`bearer`/`api_key`/role-name matches · `.env` never modified or printed |
| 22 Dec 2026 (01B) | Permanent suites `tests/prototype/{part-a,part-b,part-b-dev,part-c}.mjs` | ✅ **123/123** (44 + 31 + 8 + 40), all exit 0 |
| 22 Dec 2026 (01B) | Real TLS termination behind a proxy · `npm audit fix` · Render redeploy with 01B code · Pages redeploy · `db push`/`migrate`/schema/role/database changes · auth/RBAC/business-rule suites · lint | ⛔ **NOT RUN / NOT PERFORMED** — out of scope, prohibited, or no tooling exists; none is marked passed |
| Phase 01+ | per-phase suites | ⏳ not run (no suite exists) |

Phase 01+ automated business-rule suites remain **NOT RUN**.

### Permanent prototype suites (`tests/prototype/`, 19 Dec 2026)

The temporary `/tmp/opencode` harnesses (destroyed in the 19 Dec 2026 `/tmp` cleanup) were replaced by repository-owned suites — `tests/prototype/{part-a,part-b,part-b-dev,part-c}.mjs` plus `lib/{cdp,harness,runner,fixtures}.mjs` and `README.md`. They use no extra dependencies (raw CDP over the page WebSocket, Vite's transitive `esbuild`, the system Chrome) and were rebuilt from the application source, then executed against the current production build:

| Suite | Scope | Result |
|---|---|---|
| `part-a.mjs` | Phase 00B Part A — POS cart, pricing, discounts, stock deduction, payment flows, failure injection, idempotency | ✅ 44/44 (44.8 s) |
| `part-b.mjs` | Phase 00B Part B — first-run emptiness, read-pure loaders, excluded credit & batch/transfer surfaces, returns/exchange, supplier payables, product/customer/supplier/purchase UI flows | ✅ 31/31 (24.1 s) |
| `part-b-dev.mjs` | Development-only `window.__yaazhiSeedDemo`: guarded opt-in, refused on re-run, ledger-consistent dataset | ✅ 8/8 (3.3 s) |
| `part-c.mjs` | Phase 00B Part C — feature-flag defaults, persistence, route blocking, barcode-independent workflows, enable/disable transitions, active-checkout preservation, read-only sales history, branding/local assets | ✅ 40/40 (16.5 s) |

Counts vs the historical runs (52 / 42 / 8 / 49 = 151): these are **reconstructions**, not the original files. They assert the same invariants, but several original single-element assertions were combined into one outcome check per flow, so Part A is 44, Part B 31 and Part C 40. Part B dev matches at 8. Nothing was dropped silently and no assertion was weakened to make a suite pass; the per-suite mapping is recorded in [`TESTING_CHECKLIST.md`](TESTING_CHECKLIST.md).

Two harness defects were found and fixed during reconstruction (both in `tests/prototype/lib/`, no application change): the value-setter helper assumed `<input>`/`<textarea>` and threw on native `<select>`, and `Harness.check` did not await promise-returning expressions. Two reconstructed checks had wrong premises and were corrected to the invariant the application actually guarantees: several loaders normalise their key to an empty container on first read (so "no business records", not "no key"), and the product payload carries `openingBalance`/`creditLimit` as preserved `0` defaults that the hidden form never lets the user set. One observed application quirk, reported but **not** changed: `showToast` in `SalesReturnsPage` and `PurchasesPage` does not cancel its previous auto-hide timer, so two notices within 3.5 s can clear the second one early — the affected assertions therefore wait on the deterministic outcome (receipt modal, storage change, inline `role="alert"` notice) instead of the toast.

## 6. Environment notes

- Workspace: npm workspaces (`apps/frontend`, `apps/backend`, `packages/shared`); Prisma schema at repo root `prisma/schema.prisma`; Prisma CLI and NestJS `ConfigModule` both resolve the **single root `.env`** — never create `prisma/.env` (Prisma P1008 conflict).
- PostgreSQL 18.6 at `127.0.0.1:5432`; databases `yaazhi_dev` + `yaazhi_shadow` owned by `yaazhi_dev_user` (no superuser/CREATEDB/CREATEROLE/replication; PUBLIC revoked). Client binaries used explicitly from `/usr/lib/postgresql/18/bin/` — **the default PATH resolves to an older PostgreSQL 16 client**, so scripts must call the PG18 paths directly; do not modify the global PATH.
- **Root `.env` exists** (owner-created, mode 600, Git-ignored) and carries `DATABASE_URL`, `SHADOW_DATABASE_URL`, `CLOUD_DATABASE_URL`, `ENABLE_CLOUD_SIM=false`, `TZ=Asia/Kolkata`, `NODE_ENV`, `PORT`, `CORS_ORIGIN`, `VITE_API_BASE_URL`. **Local authentication now works** (owner corrected it 22 Dec 2026). `.env` is never modified by the assistant and its values are never printed.
- **Cloud/hosting providers selected (ADR-023, ADR-024):** **Neon** PostgreSQL, AWS Singapore — cloud sync/reporting DB `neondb` on **PostgreSQL 18.7**; **Render** — planned backend host (blocked until a cloud entry point + its database are decided); **GitHub Pages** — static frontend demo and future cloud reporting UI; repo `ManikandanRajaboopathi/SuperMarket_ERP` (PUBLIC, default branch `main`, dev branch `mani`). Endpoint identifiers and credentials stay only in the owner's root `.env`. Neon is **never** `DATABASE_URL`/`SHADOW_DATABASE_URL`; local operations stay internet-independent; `ENABLE_CLOUD_SIM=false`; local and cloud Prisma migration histories stay separate. The Neon **owner role is not the runtime role** (it has createdb/createrole/replication/bypassrls). Full plan: [`HOSTING_DEPLOYMENT_PLAN.md`](HOSTING_DEPLOYMENT_PLAN.md).
- Installed and verified: Prisma **6.19.3** (supported for PostgreSQL 18), NestJS 10.4, TypeScript 5.9.3, Node 24.21.0. **Phase 01A changed no dependency. Phase 01B added exactly `@nestjs/swagger@7.4.2` and `helmet@8.3.1` (exact) in `apps/backend`, plus root `overrides` `js-yaml@4.3.3` and `lodash@4.18.1`** (ADR-027); no framework upgrade and no unrelated package was touched.
- **Backend runtime mode (Phase 01B, ADR-026 C4):** `APP_RUNTIME_MODE` defaults to `local` and is the only mode that runs. `DATABASE_URL`/`SHADOW_DATABASE_URL` must be local/LAN IP literals in every `NODE_ENV`; `CLOUD_DATABASE_URL` is never read locally; `cloud` fails closed until Phase 01F. **Consequence: Phase 01B code cannot be redeployed to Render until Phase 01F.**
- **Two physical `rxjs` copies exist in the lockfile** (root 7.8.2, `apps/backend` 7.8.1 — pre-existing). Application code must not import `rxjs`/`rxjs/operators` directly; access logging therefore uses an Express middleware rather than a Nest interceptor (ADR-027 D5).
- **`class-validator` is nested under `apps/backend`, not hoisted to the root** since the `@nestjs/swagger` install (ADR-027 D3). `ValidationPipe` is given explicit `validatorPackage`/`transformerPackage`; any new code needing `class-validator` from a root package must not assume it resolves there.
- Builds verified green in 01A and 01B; re-verify after any dependency-affecting change (deps require approval).
- Frontend prototype runs entirely on `localStorage` demo data and makes **no backend API calls**; integration replaces this path phase by phase while preserving UI.
- `yaazhi_test` (01D) and `yaazhi_restore_test` (01G) are **not provisioned yet**; the local `yaazhi_cloud_dev` block in `DATABASE_DESIGN.md` §8 is now **optional** (cloud side is Neon) — see ADR-023.

## 7. Next milestone

**01B + 01B-SR1 + SR1-OPEN-01 technically accepted (22 Dec 2026, 162/162). Local Git checkpoint created on `mani`; no push, no deploy. Production remains blocked.**

Awaiting the owner:

1. ~~Review 01B-SR1 for final owner acceptance~~ — ✅ **accepted 22 Dec 2026**. **Phase 01C remains unauthorized and not started**; it requires separate owner authorization plus its **schema + migration review gate**.
2. Confirm local and Neon rotations (owner-pending) and review the [security register](PHASE_01B_SECURITY.md). Keep explicit workspace validation (ADR-027 D3 amendment).
3. ~~Commit and push the GitHub Pages preparation, then run the workflow~~ — ✅ **done 22 Dec 2026**. Site: `https://manikandanrajaboopathi.github.io/SuperMarket_ERP/` (run `50996044608`, success; live smoke 41/41; permanent suites 123/123). Re-deploy: `gh workflow run deploy-frontend.yml --ref mani` (requires the workflow file to remain on `main`, and `mani` to remain an allowed branch in the `github-pages` environment).
4. **Confirm the Render service's `DATABASE_URL`** (which database it is bound to) and that no local credential was entered in Render — [`HOSTING_DEPLOYMENT_PLAN.md`](HOSTING_DEPLOYMENT_PLAN.md) §7 decision 1. Note that Phase 01B code **cannot** be redeployed to Render until Phase 01F: the `local` runtime rejects cloud database hosts (ADR-026 C4). Render keeps its pre-01B build for now.
5. Later owner actions that do **not** block Phase 01C: Neon pooled endpoint + least-privilege runtime role (§4 S6), `yaazhi_test` (before 01D) and `yaazhi_restore_test` (before 01G) per `DATABASE_DESIGN.md` §8.
