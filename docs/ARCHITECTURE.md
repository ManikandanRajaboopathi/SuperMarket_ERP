# ARCHITECTURE.md — Yaazhi Super Store ERP

**Architecture version:** 1.0 · **Approved:** 18 December 2026 · **Branch:** `mani`
**Development organization:** FocusOwl · **Status:** Approved — authoritative system design

Companion documents: [`DATABASE_DESIGN.md`](DATABASE_DESIGN.md) · [`BUSINESS_RULES.md`](BUSINESS_RULES.md) · [`API_CONTRACTS.md`](API_CONTRACTS.md) · [`DEVELOPMENT_ROADMAP.md`](DEVELOPMENT_ROADMAP.md) · [`DECISION_LOG.md`](DECISION_LOG.md) · rationale: [`PROJECT_ARCHITECTURE_REVIEW.md`](PROJECT_ARCHITECTURE_REVIEW.md)

Legend: 🟢 business requirement · 🟡 approved technical decision · proposed implementation detail · deferred/out of MVP scope.

---

## 1. Purpose and scope

Yaazhi Super Store ERP is a supermarket billing and inventory management system: products, barcodes, purchases, inventory, POS billing, sales returns, customers and loyalty — with locally authoritative operations and cloud read-only reporting.

**In scope (MVP):** local POS billing offline-capable · products/pricing/GST classification · inventory with non-negative stock · purchases & supplier payables · customers & loyalty points · returns/refunds with caps · local reports · dynamic RBAC · local→cloud sync for reporting · backups.

**Out of scope (deferred):** customer credit sales/receivables · independent terminal billing during LAN/server failure · batch/expiry tracking · multi-branch operation & transfers · cross-branch loyalty · cloud-authoritative transactions · microservices/Redis/Kafka/Electron.

## 2. Architecture style

🟡 **NestJS modular monolith** with Prisma + PostgreSQL on a local store server. Modules: `auth`, `rbac`, `products`, `inventory`, `purchases`, `customers`, `loyalty`, `sales`, `returns`, `reports`, `sync`, `audit`. One deployable backend; internal module boundaries enforced by import discipline, not network calls.

Frontend: React + TypeScript + Vite + Bootstrap 5.3 SPA served from the same local server (or LAN-reachable static host), talking to the backend over LAN HTTP(S).

## 3. System topology

```
[ Billing counter A ]--[ Billing counter B ]--[ Admin workstation ]
        | LAN (store)                        |
        +-----------[ Local Store Server ]---+
                    | PostgreSQL (authoritative)
                    | Outbox worker (PostgreSQL-backed)
                    | Static frontend + API
                    | Backups (encrypted, independent)
                    v  one-way sync (at-least-once, idempotent)
             [ Cloud: read-only reporting / monitoring ]
```

- 🟢 One active operational server per branch; counters access it over the store LAN.
- 🟢 Local PostgreSQL is the authoritative operational database.
- 🟡 Cloud receives one-way local→cloud synchronization; cloud is read-only reporting/monitoring — never authoritative for billing, stock, loyalty or auth.
- 🟢 No cloud dependency at checkout: local billing, auth, inventory and loyalty work with zero internet.
- 🟡 **Selected cloud infrastructure (ADR-023, ADR-024):** **Neon** PostgreSQL (AWS Singapore) hosts the cloud synchronization/reporting database; **Render** is the planned backend host; **GitHub Pages** serves the React frontend demo and the future cloud reporting UI. Neon is reached only by the sync worker and read-only reporting paths — never by checkout, and never as `DATABASE_URL`/`SHADOW_DATABASE_URL`. Local and cloud Prisma schemas keep separate migration histories. The local operational backend is **never** deployed against Neon, and the Neon owner role is **not** the runtime role. Deployment readiness plan: [`HOSTING_DEPLOYMENT_PLAN.md`](HOSTING_DEPLOYMENT_PLAN.md).

## 4. Runtime environments

| Environment | Purpose |
|---|---|
| Development | Local machine; safe seeds; isolated sync PoC |
| Store (production) | Local store server + LAN counters; internet optional except for sync/reporting |
| Cloud | **Neon** PostgreSQL (AWS Singapore) — reporting DB + monitoring; receives sync only. Planned backend host: **Render** (ADR-023); frontend demo / future reporting UI: **GitHub Pages** (ADR-024) |

Single-store MVP: exactly one active branch in production. All operational tables still carry `branchId` (UUID) for future multi-branch support.

### Runtime mode isolation (ADR-026 C4)

The process declares `APP_RUNTIME_MODE` ∈ {`local`,`cloud`}, default **`local`**.

- **`local` (the only mode that runs today):** `DATABASE_URL` and `SHADOW_DATABASE_URL` must target `localhost`, a loopback IP or an RFC1918 private IP **literal** in every `NODE_ENV` — hostnames (including cloud provider hostnames) and `host=`/`hostaddr=` query options are rejected, so no DNS lookup and no redirect past the validated host is possible. **`CLOUD_DATABASE_URL` is never read, parsed or connected to.** Startup fails closed before Nest initialisation if any rule is broken.
- **`cloud`:** fails closed with `CLOUD_RUNTIME_NOT_IMPLEMENTED` until the dedicated cloud runtime exists (Phase 01F). It is not a partially-working mode.

Consequence: a Render redeploy of Phase 01B code is **not** possible until 01F, because the cloud host is not an approved `local` target. The existing Render service keeps its pre-01B build.

## 5. Module responsibilities

| Module | Owns | Key invariants (see BUSINESS_RULES.md) |
|---|---|---|
| auth | Users, sessions, login/logout, revocation | Local sessions; revocable without internet |
| rbac | Roles, permissions, role↔permission, user↔role | Dynamic DB-driven; last-admin protection |
| products | Products, categories, units, HSN/tax category, barcodes | Multiple unique barcodes per product |
| inventory | StockBalance, StockMovement ledger, valuation | Balance == Σ movements; non-negative; MWA valuation |
| purchases | Purchase orders/receipts, supplier payables, payments | Non-negative payable allocation; historical snapshots |
| customers | Customer master, contact, tax fields | Excludes credit/receivables |
| loyalty | Points balance, earn/redeem/adjust ledger | Earn/redeem commit inside sale/return txn; non-negative |
| sales | Cart validation, pricing engine, checkout, invoices | Server-authoritative totals; idempotent checkout; branch-aware numbering |
| returns | Return/refund documents, caps, tender handling | Qty/amount caps; damaged/expired not restocked |
| reports | Local sales, inventory, purchase, loyalty reports | Read-only over committed data |
| sync | Outbox writer, stream worker, checkpoints | Atomic outbox; ordered gaps; idempotent upload |
| audit | AuditLog for sensitive actions | Auth, RBAC, reversal, refund, sync recovery |
| settings | Store-level feature toggles (POS billing, barcode policy) — prototype: frontend `featureConfigService`; foundation: minimal `StoreSettings` persistence in Phase 01 (ADR-019); enforcement: authorized/audited/synced `StoreSettings` API (later) | Default off; changes authorized, audited, synced; feature availability ≠ user permission |

## 6. Key flows

### 6.1 Checkout (offline-capable)
1. Client sends `POST /sales` with `Idempotency-Key` + canonical payload.
2. Server: validate RBAC → recompute totals with pricing engine (server-authoritative) → allocate invoice number (branch + financial year, transactional) → create Invoice + lines → deduct stock (StockBalance + StockMovement, non-negative check) → award loyalty (if policy enabled) → write OutboxEvent — **all in one DB transaction**.
3. Commit → respond with invoice. On duplicate key/fingerprint mismatch → structured error. Network/cloud never involved.

### 6.2 Return
Caps enforced against `original qty − prior returns` and eligible value; restock only for sellable-condition returns; refund recorded per tender rules (policy pending — Phase 09). Outbox event written atomically.

### 6.3 Local → cloud sync
1. Business txn commits with `OutboxEvent` (same DB transaction; rollback loses both).
2. Worker claims events in stream order (`branchId + serverId + streamEpoch + sequenceNumber`), uploads with at-least-once semantics.
3. Cloud dedupes by event id (idempotent processing); checkpoints advance only after durable ack — never skipping gaps; failures retry with backoff and surface as failed events.
4. Sync is **not** a backup (see §9).

### 6.4 Correction of posted documents
Authorized reversal + replacement only; never destructive edit of posted financial documents. Audited.

## 7. Offline and asset policy

- 🟢 All essential frontend assets served locally: JS/CSS bundles, fonts, icons, Bootstrap, logos, product images, barcode generation, receipt printing. No CDN at runtime.
- 🟡 External AI detection, cloud APIs and e-payment verification are optional integrations — never prerequisites for local billing.
- Payment recording ≠ external verification: a UPI/card/bank payment is never marked externally verified while offline (policy on acceptance of unverified payments pending — assigned Phase 09).

## 8. Security

- JWT (or equivalent) session tokens with server-side `Session` records; logout/revocation works offline.
- Passwords hashed (bcrypt/argon2 — implementation detail); env validated at startup; no secrets in repo.
- class-validator DTOs on every input; structured error responses.
- RBAC enforced server-side on every protected endpoint; frontend hiding is cosmetic only.
- AuditLog on: auth events, RBAC changes, reversals, refunds, sync recovery.

**Baseline HTTP security (implemented in Phase 01B, ADR-026):**

- Helmet on every response. HSTS and CSP `upgrade-insecure-requests` require TLS or a single HTTPS declaration from the explicitly approved direct proxy peer (ADR-026 C3 closure). `TRUSTED_PROXY_IP` defaults to no trust. Restrict ingress and require header replacement at that peer. No Swagger CSP exception.
- 01B-SR1: after request ID, CORS and access logging, accept only absent or single `identity` request encoding before Nest's default JSON and extended form body parsers. Keep both 100 KiB limits and the existing validation pipe. See [API contract](API_CONTRACTS.md).
- Origin allowlist for CORS; requests without an `Origin` are allowed; `credentials: true` only ever combined with the allowlist.
- Global `ValidationPipe` (`whitelist`, `forbidNonWhitelisted`, `transform`, `stopAtFirstError`).
- `X-Request-Id` correlation on every response and in every error body and log line.
- Startup environment validation **before** Nest initialisation; failure emits a value-free JSON line and exits 1 — raw env values, DB URLs, credentials, auth headers and cookies are never printed.
- Swagger UI disabled in production by default.
- Structured JSON access/error logging with secret redaction (`common/logger/redact.ts`).

## 9. Backup vs sync (explicit)

| | Backup | Sync |
|---|---|---|
| Purpose | Disaster recovery | Reporting/monitoring freshness |
| Reversible | Restorable point-in-time | Not a restore mechanism |
| Required for | Business continuity | Cloud dashboards only |

Synchronization is never a substitute for a recoverable backup. Independent encrypted backups + tested restore are mandatory (Phase 01 basic verification; Phase 14 production hardening).

## 10. Future extensibility (not implemented)

- Multi-branch admin, inter-branch transfers, cross-branch loyalty: will require migrations + explicit business policies. Foundation exists (UUID keys, `branchId` everywhere, centralized inventory interfaces) — **not zero-migration**.
- Batch/expiry: `StockMovement` rows and inventory interfaces are designed so batch/expiry columns can be added; MVP tracks product-level quantity only.
- POS Billing and Product Barcode are optional store features, **default off**, implemented as prototype-level frontend flags (`yaazhi_feature_config_v1` via `featureConfigService`, Settings page toggles; active checkout preserved in sessionStorage `yaazhi_pos_cart_v1`). A **minimal `StoreSettings` row** (both flags default `false`) is part of the Phase 01 foundation schema (ADR-019); the settings **API, authorization, audit enforcement and frontend integration remain pending** — see [`DECISION_LOG.md`](DECISION_LOG.md) ADR-018 and ADR-019.
- Deferred items are tracked in [`DECISION_LOG.md`](DECISION_LOG.md).

## 11. Explicitly prohibited

Microservices · Redis · Kafka or external message queues · Electron · independent terminal databases · cloud-authoritative billing · destructive edits of posted documents · negative stock · `Float` money/quantity · CDN-dependent frontends.

## 12. Environments, config, observability

- Config via env with startup validation **before** `NestFactory.create`: `APP_RUNTIME_MODE`, `DATABASE_URL`, `SHADOW_DATABASE_URL`, `TZ=Asia/Kolkata`, `NODE_ENV`, `PORT`, `HOST`, `LOG_LEVEL`, `CORS_ORIGIN(S)`, `ENABLE_SWAGGER`, `ENABLE_CLOUD_SIM`; JWT secret is required from Phase 02 onward (not in Phase 01B). The single root `.env` is loaded by `ConfigModule` (`envFilePath: ['../../.env','.env']`) with process environment winning; validation never prints a value.
- Structured JSON logs (no secrets/tokens/PANs; redaction in `common/logger/redact.ts`) with one access line per completed response and `X-Request-Id` correlation. `LOG_LEVEL` gates verbosity.
- Health: `GET /api/health` (liveness, DB-independent), `GET /api/health/live`, `GET /api/health/ready` (DB connectivity only, `scope: "connectivity"`). A database outage never terminates the process and never affects liveness. Failed sync events visible in admin UI (Phase 11).
- Error model: HTTP status + code + message + optional details + `requestId` (see API_CONTRACTS.md).
- API documentation: `/api/docs` (Swagger UI), on outside production, off in production.
