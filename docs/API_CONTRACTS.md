# API_CONTRACTS.md — Yaazhi Super Store ERP

**Architecture version:** 1.0 · **Approved:** 18 December 2026 · **Branch:** `mani`
**Status:** Approved contract **shape**; endpoints below are the planned surface — implementation arrives phase by phase. No endpoint exists until its phase is implemented.

Companion: [`ARCHITECTURE.md`](ARCHITECTURE.md) · [`BUSINESS_RULES.md`](BUSINESS_RULES.md) · [`DATABASE_DESIGN.md`](DATABASE_DESIGN.md) · [`TESTING_CHECKLIST.md`](TESTING_CHECKLIST.md)

---

## 1. Conventions

- Base path: `/api/v1`. JSON requests/responses. NestJS + class-validator DTOs; **server validates everything**.
- Auth: `Authorization: Bearer <token>` from local session login. Offline-capable.
- Money/quantity over the wire: **strings** for decimal-safe transport (e.g. `"12.50"`), converted to `NUMERIC` server-side. Never binary floats.
- Dates: ISO-8601; business dates interpreted in `Asia/Kolkata`.
- All mutating endpoints enforce RBAC **server-side** (permission codes below).

### Error model (structured, uniform)

```json
{ "statusCode": 409, "code": "IDEMPOTENCY_KEY_REUSED", "message": "human readable", "details": { } }
```

| HTTP | Typical codes |
|---|---|
| 400 | `VALIDATION_FAILED`, `INVALID_STATE` |
| 401 | `UNAUTHENTICATED`, `SESSION_EXPIRED` |
| 403 | `FORBIDDEN` |
| 404 | `NOT_FOUND` |
| 409 | `IDEMPOTENCY_KEY_REUSED`, `IDEMPOTENCY_FINGERPRINT_MISMATCH`, `INSUFFICIENT_STOCK`, `SEQUENCE_CONFLICT`, `DUPLICATE_BARCODE`, `LAST_ADMIN` |
| 422 | `RETURN_CAP_EXCEEDED`, `REFUND_CAP_EXCEEDED`, `NEGATIVE_STOCK`, `LOYALTY_INSUFFICIENT` |
| 503 | `SYNC_UNAVAILABLE` (sync endpoints only — never checkout) |

### Idempotency (mutations that create financial/loyalty/stock effects)

- Header `Idempotency-Key: <uuid>` + canonical request fingerprint (hash of the canonicalised request).
- Same key + same fingerprint → returns the **originally committed result** (replay-safe).
- Same key + different fingerprint → `409 IDEMPOTENCY_FINGERPRINT_MISMATCH`.
- Record lives in `IdempotencyRecord` with explicit fields `branchId`, `operation`, `idempotencyKey`, `requestFingerprint`, `responseSnapshot`, `status`; **unique `(branchId, operation, idempotencyKey)`** (ADR-019 D3).
- Concurrency safety and **atomic persistence of the business result** with the idempotency record are mandatory — a duplicate in-flight request must not produce a second effect.

### Optimistic concurrency

Document updates that are allowed pre-posting use `If-Match`/version field → `409 VERSION_CONFLICT`. Posted documents have no update endpoint (reversal only).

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
