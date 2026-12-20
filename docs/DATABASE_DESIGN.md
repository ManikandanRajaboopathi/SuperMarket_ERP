# DATABASE_DESIGN.md — Yaazhi Super Store ERP

**Architecture version:** 1.0 · **Approved:** 18 December 2026 · **Branch:** `mani`
**Status:** Approved design — no schema exists yet beyond the empty Prisma stub (`prisma/schema.prisma`).

Companion: [`ARCHITECTURE.md`](ARCHITECTURE.md) · [`BUSINESS_RULES.md`](BUSINESS_RULES.md) · [`API_CONTRACTS.md`](API_CONTRACTS.md) · [`DEVELOPMENT_ROADMAP.md`](DEVELOPMENT_ROADMAP.md)

> ⚠️ **No migration has been run.** Models below are the approved target design, introduced **incrementally** — each implementation phase adds only its own models and approved dependencies. Never create the whole ERP schema in one migration.

---

## 1. Conventions

| Rule | Value |
|---|---|
| Primary keys | UUID (`uuid_generate_v4()`/Prisma `@default(uuid())`) on all operational records |
| Money | `NUMERIC(18,2)` — never `Float` |
| Quantity | `NUMERIC(18,3)` — never `Float` |
| Unit cost / MWA rate | `NUMERIC(18,6)` |
| Rates/percentages | `NUMERIC(9,4)` or integer basis points (per-rule) |
| Branch scoping | Every operational record carries `branchId UUID NOT NULL` |
| Timestamps | `createdAt`/`updatedAt TIMESTAMPTZ`; business dates in `Asia/Kolkata` |
| Deactivation | Prefer `isActive BOOLEAN` over row deletion for master data |
| Financial docs | Immutable after posting; corrected via reversal + replacement rows |
| Product references | Operational records (`StockMovement`, `InvoiceLine`, purchase lines…) reference **Product IDs — never barcodes**; SKU is a unique operational id, Product ID is canonical |
| Naming | `snake_case` tables/columns; Prisma model mapping provided at migration time |

## 2. Migration strategy (approved)

1. **Incremental only** — Phase 01 foundation models, then each phase its own migration(s) with FK dependencies declared in order.
2. **Migration review gate** — schema changes only inside an approved phase, reviewed before `migrate dev`.
3. **No `db push`** against shared/production DBs; no destructive migration without approval.
4. **Safe seeds** — development-only, clearly separated from production data.
5. **Future features need migrations** — batch/expiry columns, multi-branch tables etc. will require explicit migrations; foundation is designed to allow them without replacing the inventory ledger (not "zero migration").

## 3. Model groups by phase

### Phase 01 — Foundation
- `Branch` — id, code, name, address, gstin?, timezone (default `Asia/Kolkata`), isActive. MVP seeds one active branch.
- `AuditLog` — id, branchId, actorUserId?, action, entityType, entityId?, metadata JSONB, ip?, createdAt.
- `OutboxEvent` — id, branchId, streamType, entityId, eventType, payload JSONB, streamEpoch, sequenceNumber, status (`PENDING|SENT|FAILED`), attempts, lastError?, createdAt, sentAt?. **Unique** `(branchId, streamEpoch, sequenceNumber)`; append-only.
- `IdempotencyRecord` — id, scope, operationKey, requestFingerprint (hash), responseSnapshot?, status, createdAt. **Unique** `(scope, operationKey)`; fingerprint mismatch ⇒ reject.
- `SequenceCounter` — branchId, documentType, financialYear, lastValue. **PK/unique** `(branchId, documentType, financialYear)`; allocated inside the business transaction (never array length/timestamps).

### Phase 02 — Auth & RBAC
- `User` — id, branchId?, username (unique), passwordHash, displayName, email?, phone?, isActive, mustChangePassword?, createdAt/updatedAt.
- `Role` — id, name (unique), description?, isSystem?.
- `Permission` — id, code (unique, e.g. `sales.create`), description?.
- `UserRole` — userId + roleId (unique pair).
- `RolePermission` — roleId + permissionId (unique pair).
- `Session` — id, userId, tokenHash, issuedAt, expiresAt, revokedAt?, ip?, userAgent?. Works offline; revocable locally.

### Phase 03 — Products & pricing
- `Category` — id, branchId, name, parentId? (tree), isActive.
- `Unit` — id, name, symbol (e.g. kg, pc).
- `TaxCategory` — id, code, name, description (HSN/applicable classification placeholder; rates **pending** policy — no invented GST rates).
- `Product` — id, branchId, sku (unique per branch), name, categoryId?, unitId, taxCategoryId?, hsnCode?, isBatchTracked? (reserved, unused in MVP), isActive, createdAt/updatedAt.
- `ProductBarcode` — id, productId, barcode (unique globally). **Multiple unique barcodes per product** (one row per barcode): `Product` ↔ `ProductBarcode` is **0..\*** — barcodes are optional (NULL/blank barcodes exempt from uniqueness; never a duplicate error). Barcode-required mode is a POS sale-time policy, not a schema constraint; no fictional barcodes are generated.
- `ProductPrice` — id, productId, priceType (`MRP|SELLING`…), sellingPriceExclTax?, sellingPriceInclTax?, effectiveFrom, effectiveTo? — supports both GST-inclusive and GST-exclusive pricing display.

### Phase 04 — Inventory
- `StockBalance` — branchId + productId (**unique pair**), quantity `NUMERIC(18,3)`, avgCost `NUMERIC(18,6)`, updatedAt. Non-negative enforced (CHECK + transactional guard).
- `StockMovement` — id, branchId, productId, type (`PURCHASE_RECEIPT|SALE|SALE_RETURN|DAMAGED_RETURN|ADJUSTMENT|OPENING`), quantityChange (signed), unitCost `NUMERIC(18,6)?`, refType, refId, createdAt. Append-only ledger; **`StockBalance == Σ StockMovement`** per branch+product (tested invariant).

### Phase 05 — Purchases & suppliers
- `Supplier` — id, branchId, name, contact fields, gstin?, address?, isActive.
- `PurchaseReceipt` — id, branchId, supplierId, receiptNumber (branch+FY sequence), date, status (`DRAFT|POSTED|REVERSED`), subtotal, taxTotal, freight?, grandTotal, createdAt. Historical snapshots: supplier GSTIN, HSN, tax rates copied onto lines.
- `PurchaseLine` — id, receiptId, productId, quantity, unitCost, taxRateSnapshot?, hsnSnapshot?, lineTotal.
- `SupplierPayment` — id, branchId, supplierId, amount, tender, date, reference?, createdAt.
- `SupplierPaymentAllocation` — paymentId + purchaseReceiptId + amount; allocations never exceed payable (non-negative balance guard).

### Phase 06 — Customers
- `Customer` — id, branchId, name, phone?, email?, address?, gstin? (tax fields for statutory invoices), isActive. **No credit limit / receivables columns — excluded from MVP.**

### Phase 07 — Loyalty
- `LoyaltyAccount` — customerId (unique), branchId, pointsBalance `NUMERIC(18,3)` (non-negative), updatedAt.
- `LoyaltyTransaction` — id, accountId, type (`EARN|REDEEM|ADJUST|EXPIRY|REVERSAL`), pointsChange (signed), refType, refId, idempotencyKey?, createdAt. Earn/redeem rows written in the same DB transaction as the sale/return.

### Phase 08 — Sales (POS)
- `Invoice` — id, branchId, invoiceNumber (unique per branch+FY), customerId?, servedBy (userId), status (`POSTED|REVERSED`), pricingMode (`INCLUSIVE|EXCLUSIVE`), subtotal, discountTotal, taxTotal, roundingAdjustment, grandTotal, tenderSummary JSONB, loyaltyPointsAwarded?, loyaltyPointsRedeemed?, createdAt. Immutable once posted.
- `InvoiceLine` — id, invoiceId, productId, quantity, unitPrice (snapshot), discount, taxRateSnapshot, taxAmount, lineTotal, hsnSnapshot?.
- `Payment` — id, invoiceId, tender (`CASH|UPI|CARD|BANK|OTHER`), amount, externalRef?, verificationStatus (`RECORDED|VERIFIED|FAILED` — never `VERIFIED` while offline), createdAt.

### Phase 09 — Returns & refunds
- `SalesReturn` — id, branchId, returnNumber (branch+FY sequence), invoiceId, customerId?, status (`POSTED|REVERSED`), condition (`SELLABLE|DAMAGED|EXPIRED`), subtotal, taxTotal, refundTotal, createdAt.
- `SalesReturnLine` — returnId + productId + quantity + amounts; **qty ≤ original invoice qty − prior returns**.
- `Refund` — id, returnId, tender, amount, verificationStatus?, createdAt; refund total ≤ eligible return value.

### Phase 11 — Sync
- `SyncCheckpoint` — branchId + streamType (+ streamEpoch) → lastAckedSequence, updatedAt. Advances only after durable ack; never skips gaps.
- (Cloud side, out of local schema scope: event store + read-only projections.)

## 4. ERD (grouped)

### Foundation + Auth/RBAC

```mermaid
erDiagram
    Branch ||--o{ AuditLog : scopes
    Branch ||--o{ OutboxEvent : scopes
    User ||--o{ UserRole : ""
    Role ||--o{ UserRole : ""
    Role ||--o{ RolePermission : ""
    Permission ||--o{ RolePermission : ""
    User ||--o{ Session : ""
    User ||--o{ AuditLog : acts
```

### Products + Inventory + Sales

```mermaid
erDiagram
    Category ||--o{ Product : ""
    Unit ||--o{ Product : ""
    TaxCategory ||--o{ Product : ""
    Product ||--o{ ProductBarcode : ""
    Product ||--o{ ProductPrice : ""
    Product ||--o{ StockBalance : ""
    Product ||--o{ StockMovement : ""
    Invoice ||--o{ InvoiceLine : ""
    Invoice ||--o{ Payment : ""
    Product ||--o{ InvoiceLine : ""
    Customer ||--o{ Invoice : ""
    Customer ||--o{ LoyaltyAccount : ""
    LoyaltyAccount ||--o{ LoyaltyTransaction : ""
```

### Purchases + Returns

```mermaid
erDiagram
    Supplier ||--o{ PurchaseReceipt : ""
    PurchaseReceipt ||--o{ PurchaseLine : ""
    Supplier ||--o{ SupplierPayment : ""
    SupplierPayment ||--o{ SupplierPaymentAllocation : ""
    PurchaseReceipt ||--o{ SupplierPaymentAllocation : ""
    Invoice ||--o{ SalesReturn : ""
    SalesReturn ||--o{ SalesReturnLine : ""
    SalesReturn ||--o{ Refund : ""
```

## 5. Database-enforced invariants

1. `CHECK (StockBalance.quantity >= 0)` — and application transactional guard (double enforcement).
2. Unique `StockBalance(branchId, productId)`; ledger row written in same txn as balance update.
3. Unique invoice/return/receipt numbers per `(branchId, documentType, financialYear)` via `SequenceCounter`.
4. Unique barcodes (`ProductBarcode.barcode`); unique SKU per branch.
5. Non-negative `LoyaltyAccount.pointsBalance`.
6. Append-only: `StockMovement`, `LoyaltyTransaction`, `OutboxEvent`, `AuditLog` (no UPDATE/DELETE of history in app role; enforced by code review + tests).
7. Posted financial documents immutable — corrections are new reversal/replacement rows.
8. `IdempotencyRecord` unique `(scope, operationKey)` with stored request fingerprint.

## 6. Indexing (starting point)

- All FK columns; `Invoice(branchId, createdAt)`, `Invoice(branchId, invoiceNumber)` unique; `StockMovement(branchId, productId, createdAt)`; `OutboxEvent(status, branchId, sequenceNumber)` partial on `PENDING/FAILED`; `Session(tokenHash)`; `ProductBarcode(barcode)`; `LoyaltyTransaction(accountId, createdAt)`.

## 7. Deferred schema work (explicit, not zero-migration)

- **Store settings (`StoreSettings`):** store-level feature toggles (`posBillingEnabled`, `barcodeRequired`, both default `false`) — prototype today via frontend `featureConfigService` (`yaazhi_feature_config_v1`); future table (key/value per branch, `updatedBy`, `updatedAt`) must be authorized, audited and outbox-synced before production — phase assignment pending (see ADR-018).
- **Batch/expiry:** add `StockBatch`, batch columns on `StockMovement`/`StockBalance` — future migration + policy.
- **Multi-branch:** inter-branch transfer documents, branch admin tables — future migration + policy.
- **Statutory invoice extras:** columns confirmed once GST policy is approved (Phase 03/08 gates) — no invented fields beyond the approved foundation list.
