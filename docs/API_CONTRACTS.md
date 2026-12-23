# API_CONTRACTS.md — Yaazhi Super Store ERP

**Architecture version:** 1.0 · **Approved:** 18 December 2026 · **Branch:** `mani`
**Status:** Approved contract **shape**; endpoints below are the planned surface — implementation arrives phase by phase. No endpoint exists until its phase is implemented.
**Implemented today:** the Phase 01B foundation endpoints in §1a (health, liveness, readiness, product AI detection stub) and the conventions/error model below. Everything else is still planned only.

Companion: [`ARCHITECTURE.md`](ARCHITECTURE.md) · [`BUSINESS_RULES.md`](BUSINESS_RULES.md) · [`DATABASE_DESIGN.md`](DATABASE_DESIGN.md) · [`TESTING_CHECKLIST.md`](TESTING_CHECKLIST.md)

---

## 1. Conventions

- Base path: `/api/v1`. JSON requests/responses. NestJS + class-validator DTOs; **server validates everything**.
- **Versioning (ADR-026 C1):** URI versioning with `defaultVersion: '1'`, so business routes are literally `/api/v1/…`. Nest inserts the `v` itself — a `defaultVersion` of `'v1'` would yield `/api/vv1/…`, which must 404 (verified). Health endpoints are `VERSION_NEUTRAL` and therefore carry **no** version segment.
- **Request id:** every response carries `X-Request-Id`. An inbound value is honoured only when it matches `^[A-Za-z0-9._:-]{1,128}$`; otherwise a UUID is generated. It is echoed on the response and CORS-exposed, and appears as `requestId` in every error body and access-log line.
- **Security headers (ADR-026 C3):** Helmet on every response. Only direct TLS or `X-Forwarded-Proto: https` from the configured immediate proxy peer enables CSP `upgrade-insecure-requests` and HSTS. Default: no trusted proxy. CSP is never relaxed for Swagger.
- **CORS:** allowlist from `CORS_ORIGINS` → `CORS_ORIGIN` → (non-production) `http://localhost:5173`, `http://127.0.0.1:5173` → `[]` in production. Requests without an `Origin` are allowed. `credentials: true` is only ever combined with the allowlist.
- **Documentation:** Swagger UI at `/api/docs` (JSON `/api/docs-json`, YAML `/api/docs-yaml`), enabled outside production and **disabled in production** unless `ENABLE_SWAGGER=true` (ADR-026).
- Auth: `Authorization: Bearer <token>` from local session login. Offline-capable.
- Money/quantity over the wire: **strings** for decimal-safe transport (e.g. `"12.50"`), converted to `NUMERIC` server-side. Never binary floats.
- Dates: ISO-8601; business dates interpreted in `Asia/Kolkata`.
- All mutating endpoints enforce RBAC **server-side** (permission codes below).

### Error model (structured, uniform)

```json
{ "statusCode": 409, "code": "IDEMPOTENCY_KEY_REUSED", "message": "human readable", "details": { }, "requestId": "uuid" }
```

`requestId` is present on every error produced after the request-id middleware runs. `details` is omitted when there is nothing further to say. `5xx` responses never carry a stack trace or a database message.

| HTTP | Typical codes |
|---|---|
| 400 | `VALIDATION_FAILED` (with `details.violations[]`), `INVALID_STATE` |
| 401 | `UNAUTHENTICATED`, `SESSION_EXPIRED` |
| 403 | `FORBIDDEN` |
| 404 | `NOT_FOUND` |
| 409 | `IDEMPOTENCY_KEY_REUSED`, `IDEMPOTENCY_FINGERPRINT_MISMATCH`, `INSUFFICIENT_STOCK`, `SEQUENCE_CONFLICT`, `DUPLICATE_BARCODE`, `LAST_ADMIN` |
| 422 | `RETURN_CAP_EXCEEDED`, `REFUND_CAP_EXCEEDED`, `NEGATIVE_STOCK`, `LOYALTY_INSUFFICIENT` |
| 500 | `INTERNAL_ERROR` (message only — no stack, no details) |
| 503 | `SYNC_UNAVAILABLE` (sync endpoints only — never checkout) · `DATABASE_UNAVAILABLE` (readiness only) |
| — | startup-only: `ENV_VALIDATION_FAILED`, `CLOUD_RUNTIME_NOT_IMPLEMENTED` (returned as a value-free JSON line on stderr; the process exits 1) |

### Idempotency (mutations that create financial/loyalty/stock effects)

- Header `Idempotency-Key: <uuid>` + canonical request fingerprint (hash of the canonicalised request).
- Same key + same fingerprint → returns the **originally committed result** (replay-safe).
- Same key + different fingerprint → `409 IDEMPOTENCY_FINGERPRINT_MISMATCH`.
- Record lives in `IdempotencyRecord` with explicit fields `branchId`, `operation`, `idempotencyKey`, `requestFingerprint`, `responseSnapshot`, `status`; **unique `(branchId, operation, idempotencyKey)`** (ADR-019 D3).
- Concurrency safety and **atomic persistence of the business result** with the idempotency record are mandatory — a duplicate in-flight request must not produce a second effect.

### Optimistic concurrency

Document updates that are allowed pre-posting use `If-Match`/version field → `409 VERSION_CONFLICT`. Posted documents have no update endpoint (reversal only).

## 1a. Implemented endpoints (Phase 01B)

**Incoming encoding (01B-SR1):** omit `Content-Encoding` or send a single `identity` token (case-insensitive, HTTP outer whitespace permitted). Empty, duplicate, combined, compressed and other unsupported values return `415 UNSUPPORTED_CONTENT_ENCODING` in the standard error envelope before body parsing. `Accept-Encoding` is independent. Normal CORS preflight remains enabled. Both default parsers enforce 100 KiB; bodies above the limit are rejected before routing with `413 PAYLOAD_TOO_LARGE` (`Request body exceeds the permitted size`, request ID, no stack).

| Method | Path | Status | Response |
|---|---|---|---|
| GET | `/api/health` | ✅ live (unchanged contract, C5) | `200 {"status":"ok","service":"billing-inventory-backend","timestamp":"<ISO-8601>"}` — never touches the database |
| GET | `/api/health/live` | ✅ live (additive) | `200` same body plus `uptimeSeconds` |
| GET | `/api/health/ready` | ✅ live (additive) | `200 {"status":"ready","service":"…","timestamp":"…","scope":"connectivity","checks":{"database":{"status":"up","latencyMs":18}}}` · on failure `503 {"statusCode":503,"code":"DATABASE_UNAVAILABLE","message":"Database is not reachable","details":{"checks":{"database":{"status":"down","reason":"unreachable"}}},"requestId":"…"}` |
| POST | `/api/v1/products/ai-detect` | ✅ live (prototype stub) | `{ imageBase64: string }` → `{ detected: false }` / AI result when `GEMINI_API_KEY` is set; `400 VALIDATION_FAILED` on a non-string `imageBase64` |
| GET | `/api/docs`, `/api/docs-json`, `/api/docs-yaml` | ✅ live outside production | Swagger UI / OpenAPI document |

**Readiness scope (ADR-026 C2):** `scope: "connectivity"` is explicit — with the current zero-model schema the check proves the database is reachable, **not** that migrations or schema are in place. Readiness is bounded (2000 ms budget, 1000 ms result TTL, single-flight) and a database outage never affects liveness or terminates the process.

**Not implemented:** every other endpoint in §3, including `auth`, `rbac`, `products` CRUD, `inventory`, `purchases`, `customers`, `loyalty`, `sales`, `returns`, `reports` and `sync`.

## 2. Permission codes (dynamic RBAC)

`auth.login` (implicit) · `products.read/write` · `inventory.read/adjust` · `purchases.read/write/pay` · `customers.read/write` · `loyalty.read/adjust` · `sales.create/read` · `returns.create/read` · `reports.read` · `rbac.manage` · `sync.manage` · `audit.read` · `settings.manage`.
Roles are DB rows; codes are stable identifiers.

## 3. Endpoint surface (by module)

### auth (Phase 02)
| Method | Path | Notes |
|---|---|---|
| POST | `/auth/login` | username/password → token + user + permissions |
| POST | `/auth/logout` | revokes current session (works offline) |
| GET | `/auth/me` | current user, roles, permissions |
| POST | `/auth/password` | change own password |

### rbac (Phase 02)
| GET/POST/PATCH | `/rbac/roles`, `/rbac/roles/:id` | list/create/update roles |
| GET/PUT | `/rbac/roles/:id/permissions` | replace role permission set |
| GET/POST/PATCH/DELETE | `/rbac/users`, `/rbac/users/:id` | user admin; cannot remove last admin (`409 LAST_ADMIN`) |
| GET/PUT | `/rbac/users/:id/roles` | assign roles |
| GET | `/rbac/permissions` | permission catalog |

### settings (future — not implemented; prototype `featureConfigService` today)
| GET/PATCH | `/settings/features` | store feature toggles `posBillingEnabled`, `barcodeRequired` (both default `false`); permission `settings.manage`; audited; outbox-synced (cloud read-only mirror). Until this endpoint exists the prototype uses `featureConfigService` (`yaazhi_feature_config_v1`) — see ADR-018. |

### products (Phase 03)
| GET/POST/PATCH | `/products`, `/products/:id` | CRUD; `isActive` deactivation |
| GET/POST/DELETE | `/products/:id/barcodes` | multiple unique barcodes |
| GET/POST/PATCH | `/products/categories`, `/units`, `/tax-categories` | master data |
| GET/POST | `/products/:id/prices` | effective-dated prices (incl/excl tax) |

### inventory (Phase 04)
| GET | `/inventory/balances` | branch+product balances |
| GET | `/inventory/movements` | ledger, filterable |
| POST | `/inventory/adjustments` | permission `inventory.adjust`; audit + movement row |

### purchases (Phase 05)
| GET/POST | `/purchases/receipts`, `/purchases/receipts/:id` | create/read; POST = post receipt (sequence + stock + payable) |
| POST | `/purchases/receipts/:id/reverse` | authorized reversal |
| GET/POST | `/suppliers` | supplier master |
| GET/POST | `/suppliers/:id/payments` | payment + allocations (non-negative payable) |

### customers (Phase 06)
| GET/POST/PATCH | `/customers`, `/customers/:id` | master data only; no credit fields |

### loyalty (Phase 07)
| GET | `/loyalty/accounts/:customerId` | balance + history |
| POST | `/loyalty/adjustments` | permission `loyalty.adjust`; audited |

### sales (Phase 08)
| POST | `/sales` | **checkout**: `Idempotency-Key` required; server pricing; one invoice + stock + loyalty in one txn |
| GET | `/sales/invoices`, `/sales/invoices/:id` | read posted invoices |
| POST | `/sales/invoices/:id/reversal` | reversal + replacement flow |
| POST | `/sales/quote` | provisional totals (no side effects) |

### returns (Phase 09)
| POST | `/returns` | caps enforced; condition; stock restock rules; `Idempotency-Key` |
| GET | `/returns`, `/returns/:id` | read |
| POST | `/returns/:id/reversal` | authorized reversal |

### reports (Phase 10)
| GET | `/reports/sales`, `/reports/inventory`, `/reports/purchases`, `/reports/loyalty` | local, read-only, committed data |

### sync (Phase 11; minimal foundation + isolated PoC in Phase 01)
| GET | `/sync/status` | checkpoint, pending/failed counts |
| GET | `/sync/events` | failed/pending event visibility |
| POST | `/sync/retry/:id` | retry failed event (audited; `sync.manage`) |
| *(internal)* | outbox worker → cloud ingest | not a local browser API; at-least-once, idempotent |

Synchronization contract (ADR-019):

- Stream identity for events **and** checkpoints is `branchId + serverId + streamEpoch + sequenceNumber`.
- Checkpoints advance **only across contiguous acknowledged sequences**; gaps are never skipped.
- **Failed events are never silently skipped** — they stay visible (`status = FAILED`, `lastError`) and are retryable.
- Cloud ingestion is idempotent by event identity; a **duplicate event identity carrying a mismatched payload hash is rejected**.
- **Lost-acknowledgement recovery is mandatory**: if the cloud processed an event the local side still shows as `PENDING`, the resend must remain idempotent.
- Local business operations must succeed with the cloud unavailable; `503 SYNC_UNAVAILABLE` is confined to sync endpoints.
- The cloud simulator runs as a **separate process**, is **disabled by default** (`ENABLE_CLOUD_SIM=false`) and is restricted to development/test environments.

## 4. Request/response examples (canonical shapes)

### POST /sales (checkout)
```json
// headers: Idempotency-Key: 6f1c…
{
  "branchId": "uuid", "customerId": "uuid|null",
  "pricingMode": "INCLUSIVE",
  "lines": [ { "productId": "uuid", "quantity": "2.000", "lineDiscount": "0.00" } ],
  "tenders": [ { "tender": "CASH", "amount": "100.00" } ],
  "loyaltyRedeem": { "points": "0" }
}
// 201 →
{
  "invoiceId": "uuid", "invoiceNumber": "INV/2026-27/000143",
  "subtotal": "95.00", "discountTotal": "0.00", "taxTotal": "5.00",
  "roundingAdjustment": "0.00", "grandTotal": "100.00",
  "stockDeducted": true, "loyaltyAwarded": "5"
}
```

### POST /returns (cap violation)
```json
// 422 →
{ "statusCode": 422, "code": "RETURN_CAP_EXCEEDED",
  "message": "Return quantity exceeds original sale minus prior returns",
  "details": { "productId": "uuid", "requested": "5.000", "allowed": "3.000" } }
```

## 5. Offline & failure semantics

- Checkout, login, inventory, loyalty endpoints: **must succeed with zero internet**; they never call cloud.
- Sync endpoints may return `503 SYNC_UNAVAILABLE` when cloud unreachable — this never affects §checkout.
- Electronic payments: response `verificationStatus: "RECORDED"` when offline; never `"VERIFIED"` (BUSINESS_RULES.md §10).

## 6. Compatibility rules

- Additive changes preferred; breaking changes require version bump + DECISION_LOG entry.
- Response money fields are strings; clients must not assume float math.
- Permission codes are stable identifiers — renaming is a breaking change.
- Endpoints are implemented only in their roadmap phase; absence ≠ forgotten (see DEVELOPMENT_PROGRESS.md).
