# DECISION_LOG.md — Yaazhi Super Store ERP (ADR log)

**Architecture version:** 1.0 · **Approved:** 18 December 2026 · **Branch:** `mani`
**Rule:** This file wins for decision status. Supersede — never silently delete — old ADRs. Statuses: `ACCEPTED` · `PENDING` (not decided, must not be assumed) · `DEFERRED` (excluded from MVP) · `SUPERSEDED`.

Companion: [`ARCHITECTURE.md`](ARCHITECTURE.md) · [`BUSINESS_RULES.md`](BUSINESS_RULES.md) · [`DEVELOPMENT_ROADMAP.md`](DEVELOPMENT_ROADMAP.md)

---

## ADR-001 — Foundation stack ✅ ACCEPTED (18 Dec 2026)
**Context:** Existing prototype uses React+TS+Vite+Bootstrap and a NestJS/Prisma scaffold. **Decision:** React, TypeScript, Vite, Bootstrap frontend; NestJS modular monolith; Prisma; PostgreSQL; npm workspaces monorepo; development branch `mani`; organization FocusOwl. **Consequences:** no stack changes; prohibited: microservices, Redis, Kafka, external queues, Electron, terminal DBs.

## ADR-002 — Topology: hybrid, local-authoritative ✅ ACCEPTED
**Decision:** Local store server with PostgreSQL is the authoritative operational system; counters use the store LAN; cloud receives one-way local→cloud sync for **read-only** reporting/monitoring. One authorized active operational server per branch. **Consequences:** cloud never authoritative; cloud outage never blocks checkout.

## ADR-003 — Offline-first local operations ✅ ACCEPTED
**Decision:** Billing, authentication, inventory, loyalty and local workflows work with no internet. All essential frontend assets served locally (no CDN). External AI/cloud/e-payment verification optional only. **Consequences:** bundle audit in Phase 13; independent terminal billing during LAN/server failure is **DEFERRED** (excluded from MVP).

## ADR-004 — Single-store MVP, branch-aware database ✅ ACCEPTED
**Decision:** MVP runs one active store; every operational table carries `branchId` (UUID); document numbering is branch-aware. **Consequences:** future multi-branch requires migrations + policies — foundation ≠ zero-migration.

## ADR-005 — Synchronization: transactional outbox ✅ ACCEPTED
**Decision:** PostgreSQL-backed transactional outbox; at-least-once delivery; idempotent cloud processing; ordered streams (`branchId+serverId+streamEpoch+sequenceNumber`); gap-free checkpoints; retries with backoff; visible failed events. **Consequences:** no Redis/Kafka; sync ≠ backup (ADR-013).

## ADR-006 — Inventory: product-level, non-negative, MWA ✅ ACCEPTED
**Decision:** Product-level quantity in MVP; moving weighted-average valuation (`NUMERIC(18,6)`); negative stock prohibited (fail, never clamp); typed ledger `StockMovement` same-txn as `StockBalance`; `Balance == Σ movements`. **Consequences:** batch/expiry **DEFERRED** (migration + policy later; ledger designed to accept it).

## ADR-007 — Pricing & tax foundation ✅ ACCEPTED / policies PENDING
**Decision (accepted):** both GST-inclusive and GST-exclusive pricing supported; HSN/tax classification, tax-rate snapshots, CGST/SGST/IGST components, place of supply, GSTIN fields, FY numbering, historical snapshots form the statutory foundation. **PENDING:** actual GST rates, FY definition, discount/rounding rules, default pricing mode — **no invented rates** (Phases 03/08 gates).

## ADR-008 — Customer credit excluded; supplier payables included ✅ ACCEPTED
**Decision:** customer credit sales, receivables, collections **DEFERRED** (hide, don't build). Supplier payables + payment allocations remain in scope with non-negative allocation guard. **Consequences:** no credit UI fields; purchase policies pending (ADR-015).

## ADR-009 — Loyalty mandatory in MVP ✅ ACCEPTED / economics PENDING
**Decision:** earn/redeem/reverse points; commits inside sale/return transaction; non-negative balance; concurrent over-redemption impossible. **PENDING:** earn rate, redemption value/limits, expiry, return treatment, insufficient-points reversal (Phase 07 gate).

## ADR-010 — Dynamic DB-driven RBAC ✅ ACCEPTED
**Decision:** `User/Role/Permission/UserRole/RolePermission/Session`; no hardcoded business roles; server-side enforcement on every protected endpoint; last-admin protection transactional; locally managed revocable sessions (offline). **PENDING:** session duration/refresh (Phase 02 gate).

## ADR-011 — Identifier & numbering scheme ✅ ACCEPTED
**Decision:** UUID primary keys; branch-aware financial-year document sequences allocated **transactionally** via `SequenceCounter` — never array length or timestamps; multiple unique barcodes per product; business timezone `Asia/Kolkata`.

## ADR-012 — Corrections: reversal + replacement ✅ ACCEPTED
**Decision:** posted financial documents are immutable; corrections via authorized, audited reversal and replacement. Destructive edits prohibited. **Consequences:** reversal endpoints in Phases 08/09.

## ADR-013 — Backup ≠ sync ✅ ACCEPTED / retention PENDING
**Decision:** independent encrypted backups with **tested restore** mandatory; sync is never a substitute. Basic dev backup/restore verification in Phase 01; production automation/DR in Phase 14. **PENDING:** retention, RPO, RTO, off-site (Phase 14 gate).

## ADR-014 — Phase 00B inserted; incremental migrations; continuous testing ✅ ACCEPTED
**Decision (18 Dec 2026 corrections):** Phase 00B (prototype stabilization, classify four defect buckets, no heavy `localStorage` investment) sits between 00A and 01. Migrations are incremental per phase with review gates — never one complete-ERP migration. Automated testing starts Phase 01 and runs every phase against real PostgreSQL for tx/concurrency; final integration is not the first test. New test dependencies require approval. Early sync PoC in Phase 01 (isolated, no paid cloud). Offline asset review; payment recording ≠ verification; idempotency keys with canonical fingerprints, lock ordering, bounded retries; extensibility preserved but not implemented.

## ADR-015 — Pending policy register ⏳ PENDING (not decided)
Must be resolved before the assigned phase; never silently assumed:

| Policy | Phase |
|---|---|
| GST/statutory invoice requirements, FY definition, HSN/tax categories | 03 (confirm) / 08 (apply) |
| Discount eligibility, stacking, rounding | 03 |
| Default pricing mode + invoice rounding | 08 |
| Loyalty earn/redeem/expiry/return/reversal economics | 07 |
| Purchase cost/GST/freight/advance/overpayment/purchase-return valuation | 05 |
| Refund tender rules; unverified e-payment acceptance; damaged-return write-off | 09 |
| Session duration/refresh | 02 |
| Counter count/transaction volume; server hardware/OS | 01 |
| Cloud provider; sync data scope & freshness | 11–12 |
| Backup retention/RPO/RTO | 14 |

## ADR-016 — Deferred features (explicit) ⏸ DEFERRED
Independent terminal offline billing · customer credit/receivables · batch & expiry enforcement · multi-branch operation & transfers · cross-branch loyalty · cloud-authoritative transactions. Each returns only with a new ADR, migrations and resolved business policies.

## ADR-017 — Roadmap & effort estimate ✅ ACCEPTED
**Decision:** sequence 00✅ → 00A✅ → 00B → 01…17 with owner gates per phase (see DEVELOPMENT_ROADMAP.md); ~30–45 working days at 5–6 h/day AI-assisted; free/efficient models for CRUD/UI/docs, stronger reasoning models for DB/auth/inventory/GST/POS/loyalty/returns/sync correctness paths.

## ADR-018 — Optional POS billing & product barcode (prototype feature flags) ✅ ACCEPTED
**Decision:** POS Billing and Product Barcode are optional store features, both **default OFF** in the prototype, controlled by a centralized frontend feature config (`yaazhi_feature_config_v1` via `featureConfigService`; Settings page switches; changes propagate without refresh; unrelated settings never overwritten; feature availability independent of user permissions). Disabled POS hides nav/checkout and blocks new POS sales/returns/exchange creation while keeping read-only invoices, held bills, history, stock, payments, reports and all non-POS workflows; an active checkout persists in sessionStorage (`yaazhi_pos_cart_v1`) and POS cannot be disabled until the cart is completed, held or explicitly cleared — never silently discarded. Barcode-optional mode supports blank barcodes (no duplicate errors, CSV import accepts blanks, name/SKU lookup); barcode-required mode flags and blocks non-empty-barcode-missing products at POS without generating fictional barcodes or modifying products. Stock movements reference Product IDs, never barcodes; SKU stays a unique operational id, Product ID canonical; `Product` ↔ `ProductBarcode` 0..*.
**Consequences:** prototype-level enforcement only — backend `StoreSettings` endpoints must be authorized, audited and outbox-synced before production (see API_CONTRACTS settings section); no Prisma schema or migration changes in 00B; product/purchase/inventory workflows remain barcode-independent; backend enforcement phase remains owner-gated.

## ADR-019 — Phase 01 foundation corrections (D1–D5, R1) ✅ ACCEPTED (20 Dec 2026)
Approved by the project owner together with conditional Phase 00B closure. These supersede the conflicting wording in `DATABASE_DESIGN.md`, `ARCHITECTURE.md`, `API_CONTRACTS.md` and `PROJECT_ARCHITECTURE_REVIEW.md`; those documents were reconciled to match.

| Ref | Decision |
|---|---|
| **D1** | **`SequenceCounter`** is the canonical model name for financial document numbering; remaining `DocumentSequence` references are reconciled. Financial document numbering and synchronization event numbering stay **separate concepts** (outbox events do not consume `SequenceCounter`). |
| **D2** | Outbox stream sequence identity is **`branchId + serverId + streamEpoch + sequenceNumber`**, enforced by relational constraints. Local and cloud checkpoints use the **same** stream identity convention. |
| **D3** | `IdempotencyRecord` uses explicit fields **`branchId`, `operation`, `idempotencyKey`, `requestFingerprint`, `responseSnapshot`, `status`** with unique scope **`(branchId, operation, idempotencyKey)`**. Same key + same fingerprint replays the committed result; same key + different fingerprint ⇒ `409 IDEMPOTENCY_FINGERPRINT_MISMATCH`. Concurrency safety and atomic persistence of the business result are mandatory. |
| **D4** | A minimal **`SyncCheckpoint`** model is included in the Phase 01 foundation schema for the isolated sync PoC. Full production synchronization remains a later phase. |
| **D5** | Outbox sequence numbers come from a **transactional `LocalServer` stream counter**: the counter increment and the `OutboxEvent` insert happen in the **same business transaction**, so rollback reverts both. **Ordinary PostgreSQL sequences are not used** for gap-free transactional outbox numbering. |
| **R1** | **Migration convention:** forward migrations only, disposable-database migration replay, and backup/restore verification. Prisma does **not** provide automatic down migrations. Prisma shadow databases are managed internally by the migration workflow and are never treated as the primary migration target. Migration SQL is reviewed before it is applied. **No `db push`** for approved application schema evolution. |

**Additional approved corrections (same approval):**
- Separate dedicated database roles for development, testing, cloud simulation and restore.
- **No** destructive test override that permits development-database resets.
- Test guards validate **both** the configured URLs and the **actual connected database identity**.
- Local ERP and the cloud simulator run as **separate processes**.
- Local and cloud Prisma schemas use **separate migration directories**.
- The cloud simulator is **disabled by default** and restricted to development/test environments.
- A minimal `StoreSettings` model belongs in the foundation schema: `posBillingEnabled` default `false`, `barcodeRequired` default `false`. Settings API, authorization, audit enforcement and frontend integration remain **later tasks** (ADR-018).
- Swagger/OpenAPI foundation and HTTP security foundation (compatible Helmet configuration) are approved.
- **Permanent backend test infrastructure precedes transaction implementation.**
- Failed synchronization events are **never** silently skipped.
- Cloud ingestion **rejects duplicate event identities with mismatched payload hashes**.
- Checkpoints advance **only** across contiguous acknowledged sequences.
- **Lost-acknowledgement recovery is mandatory.**
- Local business operations must **never** depend on cloud availability.

## ADR-020 — Approved future dependencies ✅ ACCEPTED (20 Dec 2026)
Compatible versions of `jest`, `ts-jest`, `@types/jest`, `@nestjs/testing`, `supertest`, `@types/supertest`, `@nestjs/swagger` and `helmet` are approved. Compatibility with the existing NestJS 10, TypeScript 5.9 and Node.js 24 must be verified **before** installation — never install blindly-latest versions. Each package is installed only in its designated implementation batch. **No dependency installation was authorised for Phase 01A.** Redis, Kafka, additional database engines and unnecessary infrastructure are **not** approved.

## ADR-021 — Phase 01 execution sequence ✅ ACCEPTED (20 Dec 2026)
**01A** repository hygiene, environment & connectivity → **01B** NestJS core foundation, API standards, Swagger & baseline HTTP security → **01C** Prisma foundation models & incremental migrations (separate schema + migration review gate) → **01D** permanent backend testing infrastructure → **01E** transaction primitives, idempotency, outbox, audit & safe foundation seed → **01F** isolated local→cloud sync PoC → **01G** backup & isolated restore verification → **01H** final regression, documentation & acceptance.
**Supersedes** the earlier 01A–01H grouping in the Phase 01 implementation plan (testing harness moved to 01D, transactions to 01E).

## ADR-022 — Phase 00B conditional acceptance & deferred infrastructure ✅ ACCEPTED (20 Dec 2026)
- Phase 00B **implementation complete**; permanent regression suites **123/123** (19 Dec 2026) previously executed and passed.
- **Owner conditional acceptance: APPROVED.** Phase 01 is authorised to begin.
- Outstanding **manual QA is carried forward** into integration testing and UAT (see `TESTING_CHECKLIST.md` §2.0) — no unexecuted manual test is marked passed.
- The `showToast` auto-hide timer defect (`SalesReturnsPage`, `PurchasesPage`) is preserved as **non-blocking technical debt**.
- **Deferred infrastructure decisions:** client hardware, terminal count and daily billing volume are **unconfirmed**. They do not block Phase 01A and must be confirmed before production sizing and deployment. No values may be invented for them.

---

## ADR-023 — Cloud infrastructure providers: Neon + Render ✅ ACCEPTED (21 Dec 2026)
**Decision:** the selected cloud infrastructure is **Neon** (serverless PostgreSQL, AWS Singapore) for the cloud synchronization and read-only reporting database, and **Render** as the planned backend host. Endpoint identifiers and credentials live only in the owner's root `.env` (`CLOUD_DATABASE_URL`, optional `CLOUD_DIRECT_DATABASE_URL`) and are never committed.

**Constraints (unchanged, restated as binding):**
- Local PostgreSQL remains the **authoritative operational database**. `DATABASE_URL` and `SHADOW_DATABASE_URL` must always point at local PostgreSQL — **never** at Neon.
- Neon is reserved for cloud sync + reporting; it is never authoritative for billing, stock, loyalty or auth.
- Local operations, including checkout, stay independent of internet availability.
- `ENABLE_CLOUD_SIM` stays `false`; no cloud synchronization is implemented yet.
- Local and cloud Prisma schemas and migration histories stay **separate** (`prisma/migrations/` vs a future cloud migration directory).
- An **optional** `CLOUD_DIRECT_DATABASE_URL` (direct/unpooled Neon endpoint) is reserved for future Prisma cloud migrations; Prisma migrate must not run through the pooler.

**Consequences:** cloud database provisioning is owner-managed in Neon, so no local `yaazhi_cloud_dev` role/database is required for the cloud side (see `DATABASE_DESIGN.md` §8 note); no cloud credentials are needed to start local development.

## ADR-024 — Hosting topology: GitHub Pages + Render + GitHub repository ✅ ACCEPTED (22 Dec 2026)
**Decision:** the full selected hosting topology is **Neon** (cloud sync/reporting database, AWS Singapore), **Render** (backend host), **GitHub Pages** (React frontend demo and future cloud reporting UI) and **GitHub** `ManikandanRajaboopathi/SuperMarket_ERP` (PUBLIC, development branch `mani`). The deployment readiness audit and proposed workflow live in [`HOSTING_DEPLOYMENT_PLAN.md`](HOSTING_DEPLOYMENT_PLAN.md) — plan only, nothing deployed.

**Binding constraints recorded with this decision:**
- The **local operational backend is never deployed against Neon**, and the local `DATABASE_URL` / `SHADOW_DATABASE_URL` are never replaced. Local database credentials are never given to Render.
- The repository holds a **single NestJS application** today; a **separate cloud entry point** must exist before any Render deployment (see the hosting plan §1.5).
- GitHub Pages serves a **static, unauthenticated prototype demo**. Public frontend hosting is **not** authenticated cloud reporting readiness (Phase 02 auth + Phase 12 reporting are separate, later deliverables).
- Build-time `VITE_*` variables are public once bundled and must **never** carry credentials, tokens or database URLs.
- The Phase 01F synchronization PoC stays **isolated from hosted Neon** by default, and cloud integration testing never resets or modifies the hosted Neon database.
- The Neon **owner role (`neondb_owner`) is not the final least-privilege runtime role** — an owner-managed least-privilege role must be created before any hosted backend runs. Phase 01A created no roles.
- Local and cloud Prisma migration histories stay separate (ADR-019 R1); the direct/unpooled Neon endpoint is reserved for cloud migrations, the pooled endpoint for runtime.

**Not decided (owner, tracked in the hosting plan §7):** which database the Render-hosted backend uses (**blocks Render**), Pages source branch (`mani` vs `main`), Vite base path / custom domain, deep-link strategy, Neon pooled-endpoint confirmation, least-privilege role name, Render instance/region/cost.

**Consequences:** GitHub Pages can be prepared and deployed independently of Render and of the database; Render stays blocked until the cloud entry point and its database are decided.

## ADR-025 — GitHub Pages deployment configuration ✅ ACCEPTED (22 Dec 2026)
**Decision:** the frontend is prepared for GitHub Pages with the **smallest deployment-specific changes**, leaving local development and all existing behaviour untouched.

| Ref | Decision |
|---|---|
| **P1** | **Base path `/SuperMarket_ERP/`** is applied only through `VITE_BASE_PATH`, read by `apps/frontend/vite.config.ts` as `base: process.env.VITE_BASE_PATH || '/'`. Unset ⇒ the existing local base `/` (dev, preview and regression suites) is preserved exactly. |
| **P2** | **Routing is deployment-specific:** `App.tsx` uses `HashRouter` only when `VITE_ROUTER_MODE === 'hash'`, otherwise `BrowserRouter`. The Pages workflow sets `hash`; local development, preview and every permanent regression suite leave it unset, so their URLs and assertions are unchanged. No `404.html` history fallback is used. |
| **P3** | **Static asset paths** in app source use `` `${import.meta.env.BASE_URL}images/…` `` (6 occurrences: `LoginPage.tsx` ×5, `ProductsPage.tsx` ×1). Bundled assets, CSS font URLs and `public/**` already resolve correctly once `base` is set. |
| **P4** | `<link rel="icon" href="data:,">` was added to `index.html` so static hosting does not 404 on `/favicon.ico`; no favicon is displayed, exactly as before. |
| **P5** | The workflow **`.github/workflows/deploy-frontend.yml`** triggers on **`workflow_dispatch` only**, is **restricted to `refs/heads/mani`**, requests `contents: read` / `pages: write` / `id-token: write`, uses `concurrency: github-pages` with `cancel-in-progress: false`, installs with `npm ci` at the repository root, builds `shared` then `frontend`, and uploads **only** `apps/frontend/dist`. It contains **no secrets**. |
| **P6** | The GitHub Pages demo is a **static, unauthenticated prototype**: it makes no network calls, ships no `VITE_API_BASE_URL`, and is **not** authenticated cloud reporting readiness (ADR-024). |

**Consequences:** local development, `vite preview` and the permanent suites (123/123) are unaffected; the Pages build is verified separately (38/38 against a simulated `/SuperMarket_ERP/` static host with no history fallback, then **41/41 against the live site** after deployment).

**Deployment record (22 Dec 2026):** committed as `07b7155` on `mani` and pushed (`29a24cc..992d93b`). Because the default branch is `main` and `workflow_dispatch` only registers when the workflow file exists on the default branch, **only** `.github/workflows/deploy-frontend.yml` was added to `main` as a single minimal commit (`80a4d62`, content hash identical to `mani`, no merge, default branch unchanged) — owner-approved, and fail-closed because the workflow refuses any ref other than `mani`. The first deploy job was then rejected by the `github-pages` environment policy (allowed only `main`); `mani` was added to that policy (`["main","mani"]`, reversible) and run [`50996044608`](https://github.com/ManikandanRajaboopathi/SuperMarket_ERP/actions/runs/50996044608) succeeded (build 34s, deploy 11s), deploying `mani` @ `992d93b`.

**Open (unchanged):** the database behind the Render service (§7 decision 1 of the hosting plan), the Neon pooled endpoint and the least-privilege runtime role.

## ADR-026 — Phase 01B HTTP & runtime foundation ✅ ACCEPTED (22 Dec 2026)
**Decision:** the Phase 01B backend foundation implements the owner's mandatory corrections C1–C6 exactly as written.

| Ref | Decision |
|---|---|
| **C1** | URI versioning with `defaultVersion: '1'` (**not** `'v1'`). Business routes are `/api/v1/…`; Nest prefixes the version with `v`, so a `defaultVersion` of `'v1'` would produce `/api/vv1/…` — that form is verified to 404. Health is `VERSION_NEUTRAL`, so `/api/health*` carries no version segment. |
| **C2** | Readiness uses the Prisma tagged template `` $queryRaw`SELECT 1` `` — never `$queryRawUnsafe`. Liveness is DB-independent; a database outage must not terminate the process; readiness returns `503` on failure; the query runs with a 2000 ms budget and a 1000 ms result TTL plus a single-flight guard so repeated probes never accumulate unbounded pending queries. The JS timeout does **not** claim to cancel the query. DB errors and connection details are never surfaced. With the current zero-model schema, readiness proves **connectivity only** — not migration or schema readiness. |
| **C3** | Helmet configured by **actual transport**, not `NODE_ENV`. Only direct TLS or the trusted proxy boundary below enables HSTS and CSP `upgrade-insecure-requests`. Helmet stays enabled; no Swagger CSP exception. |
| **C4** | `APP_RUNTIME_MODE` ∈ {`local`,`cloud`}, default `local`. `local` rejects public/cloud database targets in **every** `NODE_ENV`, validates `DATABASE_URL` and `SHADOW_DATABASE_URL` independently, rejects `host`/`hostaddr` query options that would bypass the validated host, and **never reads, parses or connects to `CLOUD_DATABASE_URL`**. Approved hosts are literal `localhost`, loopback IPs, RFC1918 IPv4 literals and `[::1]`/`::ffff:<loopback>` — IP literals only, no hostnames and no DNS. `cloud` fails closed with `CLOUD_RUNTIME_NOT_IMPLEMENTED` until Phase 01F. The existing Render deployment is unchanged. |
| **C5** | `GET /api/health` keeps its status, field names, `service: "billing-inventory-backend"` and ISO-8601 timestamp format. Byte equality is not required for dynamic values. `/api/health/live` and `/api/health/ready` are additive. |
| **C6** | Startup validation runs on the resolved root environment **before** `NestFactory.create`, after `ConfigModule.forRoot()` has already loaded root `.env`. Env precedence and `envFilePath: ['../../.env','.env']` are unchanged. `JWT_SECRET` and Phase 02 variables are **not** required in 01B. Raw env values, DB URLs, credentials, auth headers and cookies are never printed; nested objects, exception messages and stacks are redacted. The owner's `.env` is never modified. |

**Supporting decisions:**
- **CORS allowlist:** `CORS_ORIGINS` → `CORS_ORIGIN` → (non-production) `http://localhost:5173`, `http://127.0.0.1:5173` → `[]` in production. Requests without an `Origin` are allowed (local tooling, `curl`, Prisma CLI). The GitHub Pages origin stays **excluded** until frontend API integration is approved. `credentials: true` is retained but only ever combined with the allowlist.
- **Swagger:** gated by `ENABLE_SWAGGER`, default **on** outside production and **off** in production, served at `/api/docs`, `/api/docs-json`, `/api/docs-yaml` under the global `/api` prefix from the bundled `swagger-ui-dist`. `swagger-ui-express` is **not** required. The generated HTML contains no inline `<script>` (verified: 3 script tags, all with `src`), so the default CSP `script-src 'self'` holds without any relaxation.
- **Error contract:** one uniform body `{statusCode, code, message, details?, requestId}` produced by a single `@Catch()` filter; `400 VALIDATION_FAILED` carries `details.violations`; `5xx` carries `INTERNAL_ERROR` with **no** stack; `503` bodies raised deliberately (readiness) pass through unchanged.
- **Observability:** a `X-Request-Id` middleware (inbound values accepted only when matching `/^[A-Za-z0-9._:-]{1,128}$/`, otherwise a UUID is generated, always echoed and CORS-exposed) plus one structured JSON access-log line per completed response via an Express middleware (`res.on('finish')`), not a Nest interceptor.
- **Validation:** global `ValidationPipe` with `whitelist`, `forbidNonWhitelisted`, `transform`, `stopAtFirstError`.

**Consequences:** local development boots with the existing root `.env` unchanged; a Render redeploy with 01B code is **not** possible until Phase 01F because the `local` runtime rejects cloud database hosts — Render keeps its pre-01B build and its `/api/health` is unaffected.

## ADR-027 — Phase 01B dependencies, security overrides & verification approach ✅ ACCEPTED (22 Dec 2026)
**Decision:** install exactly the ADR-020 packages designated for 01B, resolve the advisories they expose with pinned same-major overrides, and verify configuration with **zero new dependencies**.

| Ref | Decision |
|---|---|
| **D1** | Installed with `npm install --workspace=apps/backend --save-exact @nestjs/swagger@7.4.2 helmet@8.3.1`. Compatibility verified before install: `@nestjs/swagger@7.4.2` peers on `@nestjs/common|core ^9‖^10` (satisfied by 10.4.22), `class-validator`, `class-transformer`, `reflect-metadata` present; `helmet@8.3.1` engines `node>=18`, zero deps and zero peers. `@fastify/static` is an optional peer and is unused on the Express platform. **No major framework upgrade.** |
| **D2** | Root `package.json` `overrides`: `js-yaml` **4.3.3** and `lodash` **4.18.1**. `@nestjs/swagger@7.4.2` hard-pins `js-yaml@4.1.0` (5 advisories, 3 HIGH) and `@nestjs/config` pulls `lodash@4.17.21` (1 HIGH + 1 MODERATE). Both overrides are patched, same-major versions. **No unrelated dependency was upgraded.** Production audit improved from **13 (9 high, 4 moderate)** to **12 (7 high, 5 moderate)**; `lodash` and `js-yaml` are no longer flagged. `@nestjs/swagger` still appears transitively via a pre-existing `@nestjs/core` advisory whose fix is a Nest 12 major — **not approved**. |
| **D3** | **Regression found and fixed:** installing `@nestjs/swagger` pulled in `@nestjs/mapped-types`, whose *optional* peer range is `class-validator ^0.13 ‖ ^0.14`, incompatible with the app's `^0.15.1`. npm therefore stopped hoisting `class-validator` to the root `node_modules`, so `ValidationPipe`'s `require('class-validator')` (resolved from `@nestjs/common`) failed and Nest's `loadPackage` called `process.exit(1)` — the process died at bootstrap with no other output. **Fix, with no dependency change:** `ValidationPipe` is given explicit `validatorPackage` / `transformerPackage` resolved from the backend workspace, where `class-validator@0.15.1` actually lives. `@nestjs/swagger` and `@nestjs/mapped-types` never hard-require `class-validator` (mapped-types guards with `isClassValidatorAvailable()`), so nothing else is affected. **Open (owner approval required):** declare `class-validator` at the workspace root to restore hoisting and remove the need for explicit packages. |
| **D4** | Configuration tests run on Node's built-in `node:test` + `node:assert/strict` in `apps/backend/tests/config/env.validation.test.ts`, executed by `npm run test:config`. **Zero dependencies added**; Phase 01D keeps ownership of jest/supertest per ADR-021. Node v24.21.0 strips the TypeScript types at load time (`process.features.typescript === 'strip'`), so the `.ts` suite runs directly. |
| **D5** | Access logging uses an Express middleware instead of a Nest interceptor: this repository already carries two physical `rxjs` copies (pre-existing lockfile state, root 7.8.2 vs `apps/backend` 7.8.1), so importing `rxjs/operators` in application code would mix two library instances at runtime. A middleware needs no `rxjs` import. **No dependency was changed to achieve this.** |
| **D6** | `.env.example` documents `APP_RUNTIME_MODE`, `HOST`, `LOG_LEVEL`, `ENABLE_SWAGGER` and `CORS_ORIGINS` as optional placeholders equal to their built-in defaults. The owner's root `.env` was **not** modified. |

**Consequences:** the backend boots, validates configuration before Nest initialisation, and serves versioned routes, health/readiness and gated Swagger with no new test framework; the `class-validator` placement remains a latent constraint that Phase 02 must not rediscover.

### 01B technical closure amendments (22 Dec 2026, owner technical acceptance 155/155)

- **01B-SR1, owner-approved extension to ADR-026/027:** under `@nestjs/platform-express@10.4.22` override only body-parser 1.20.9 and Express 4.22.3; lock compatible qs 6.16.3. Reassess overrides whenever the adapter changes. Reject unsupported incoming encodings before Nest body parsing (415); retain default parsers and permanent HTTP tests. [Residual register](PHASE_01B_SECURITY.md) approved temporarily for development only under its feature gates. Production blocked. **SR1-OPEN-01 resolved:** `AllExceptionsFilter` maps the specific body-parser `entity.too.large` + 413 shape to `413 PAYLOAD_TOO_LARGE`; a bare status is never trusted and unknown exceptions keep the sanitized 500.
- **FINAL OWNER ACCEPTANCE (22 Dec 2026):** Phase 01B, Phase 01B-SR1 and SR1-OPEN-01 technically accepted on **162/162** automated checks; six targeted advisories resolved; 14 production advisories across 10 packages remain under temporary development-only disposition; local PostgreSQL and Neon rotations owner-pending; all production, infrastructure, manual-QA and UAT restrictions active. **Phase 01C unauthorized and not started.**

- **ADR-026 C3 supersession:** the initial unchecked forwarded-header rule is withdrawn. No proxy trusted by default. Only set `TRUSTED_PROXY_IP` after owner approval of one dedicated loopback/private IPv4 peer that overwrites client headers and has restricted ingress. Match the socket peer (including IPv4-mapped form), never `X-Forwarded-For`; accept a single `https` token only. No global Express proxy trust. A shared NAT or untrusted local process sharing the address defeats this boundary. No Render peer approved.
- **ADR-027 D3 supersession:** withdraw the root-hoisting proposal. Retain `class-validator@0.15.1` and `class-transformer@0.5.1` in the backend; use `createValidationPipe()` for explicit workspace resolution. Nest common and Swagger accept validator `*`; mapped-types 2.0.5 optionally accepts only 0.13/0.14. Clean install confirmed validator resolves from the app but not common or mapped-types. Direct DTO validation works; mapped-type helpers can silently omit inherited validation. Avoid those helpers until compatible peers and inheritance tests are approved.
- **ADR-027 D5 clarification:** Angular DevKit 17.3.11 pins RxJS 7.8.1; npm's existing workspace placement satisfies backend `^7.8.1` there, while root Nest `^7.1.0` resolves 7.8.2. Ranges overlap; this is lockfile placement, not a mandatory incompatible runtime range. Separate constructors can break `instanceof`, split global state and cause protected-member TypeScript errors across operator boundaries. Retain Express access logging. Revisit deduplication with tests at an approved dependency review; no forced override.
- **ADR-027 D2 clarification:** npm proposes Nest 12, but the SSE advisory is patched from 11.1.18. See [production advisory register](PHASE_01B_SECURITY.md) for exposure and approval-dependent options.

## Change history

| Date | Change |
|---|---|
| 18 Dec 2026 | ADR-001…017 created with architecture v1.0 approval (Phase 00A). |
| 18 Dec 2026 | ADR-018 added — Phase 00B Part C, optional POS billing & barcode feature flags. |
| 20 Dec 2026 | ADR-019…022 added — Phase 01 foundation corrections (D1–D5, R1), approved future dependencies, Phase 01 sequence, Phase 00B conditional acceptance & deferred infrastructure. |
| 21 Dec 2026 | ADR-023 added — Neon (AWS Singapore) selected as the cloud database, Render as the planned backend host. |
| 22 Dec 2026 | ADR-024 added — full hosting topology (Neon + Render + GitHub Pages + GitHub repo/branch) and hosting safeguards; `HOSTING_DEPLOYMENT_PLAN.md` created (plan only). |
| 22 Dec 2026 | ADR-025 added — GitHub Pages deployment configuration (base path, deployment-specific hash router, asset path fixes, manual `mani`-only workflow). Render initial deployment recorded by the owner. |
| 22 Dec 2026 | **Phase 01A accepted by the owner** (scoped to 01A only — not production readiness; all outstanding security, manual-QA, infrastructure and pending-policy items remain open) and **Phase 01B implementation approved**, with mandatory corrections C1–C6 (URI versioning `defaultVersion: '1'`, Prisma `$queryRaw` readiness, transport-aware Helmet, `APP_RUNTIME_MODE` database isolation with fail-closed cloud mode, legacy health compatibility, environment loading & secret protection). |
| 22 Dec 2026 | ADR-026 added — Phase 01B HTTP & runtime foundation (C1–C6 implementation: versioning, health/readiness, transport-aware security headers, runtime isolation, CORS allowlist, Swagger gating, error contract, request id + structured access log). ADR-027 added — Phase 01B dependencies & security (`@nestjs/swagger@7.4.2` + `helmet@8.3.1`, `js-yaml`/`lodash` overrides, `class-validator` hoisting regression and its fix, zero-dependency `node:test` configuration suite, middleware instead of interceptor because of the two physical `rxjs` copies). |
| 22 Dec 2026 | **FINAL OWNER ACCEPTANCE — Phase 01B, Phase 01B-SR1 and SR1-OPEN-01 technically accepted** on 162/162 automated checks; six targeted advisories resolved (body-parser ×2, qs ×4); 14 production advisories across 10 packages remain under temporary development-only disposition; local PostgreSQL and Neon credential rotations owner-pending; all production, infrastructure, manual-QA and UAT restrictions active; **Phase 01C unauthorized and not started**. Local Git checkpoint only — no push, no deploy. |
