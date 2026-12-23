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
2. **Migration review gate** — schema changes only inside an approved phase, reviewed before `migrate dev`. Migration **SQL is read and reviewed before it is applied** (ADR-019 R1).
3. **Forward migrations only (R1)** — Prisma provides **no automatic down migrations**. Rollback is achieved by forward repair, disposable-database migration **replay** and **backup/restore verification**. Do not assume `migrate down` exists.
4. **Shadow database** — Prisma manages `SHADOW_DATABASE_URL` internally for `migrate dev`. It is **never** the primary migration target and is never migrated by hand.
5. **No `db push`** against any application schema; no destructive migration without approval.
6. **Separate migration directories** for the local ERP schema (`prisma/migrations/`) and the cloud-simulator schema (`prisma/cloud/migrations/`) (ADR-019).
7. **Safe seeds** — development-only, clearly separated from production data.
8. **Future features need migrations** — batch/expiry columns, multi-branch tables etc. will require explicit migrations; foundation is designed to allow them without replacing the inventory ledger (not "zero migration").

## 3. Model groups by phase

### Phase 01 — Foundation
Terminology: the canonical financial-document sequence model is **`SequenceCounter`** (ADR-019 D1). Historical `DocumentSequence` references mean the same model and are reconciled. Outbox event numbering is a **separate** concept and never consumes `SequenceCounter`.

- `Branch` — id, code, name, address, gstin?, timezone (default `Asia/Kolkata`), isActive. MVP seeds one active branch.
- `LocalServer` — id, code/label, isActive, `streamEpoch` (current stream generation), `nextSequence BIGINT` (transactional outbox counter, ADR-019 D5). Single active server in the single-store MVP; source of the `serverId` component of the stream identity.
- `StoreSettings` — branchId (PK/FK), `posBillingEnabled BOOLEAN NOT NULL DEFAULT false`, `barcodeRequired BOOLEAN NOT NULL DEFAULT false`, updatedBy?, updatedAt. **Minimal persistence only** (ADR-019); settings API, authorization, audit enforcement and frontend integration are later tasks (ADR-018).
- `AuditLog` — id, branchId, actorUserId?, action, entityType, entityId?, metadata JSONB, ip?, createdAt.
- `OutboxEvent` — id, branchId, **serverId** (FK → `LocalServer`), streamType, entityId, eventType, payload JSONB, streamEpoch, sequenceNumber BIGINT, status (`PENDING|SENT|FAILED`), attempts, lastError?, createdAt, sentAt?. **Unique** `(branchId, serverId, streamEpoch, sequenceNumber)` (ADR-019 D2); **append-only**. Sequence allocated by the `LocalServer` stream counter **inside the same transaction** as the business row (ADR-019 D5).
- `IdempotencyRecord` — id, **branchId, operation, idempotencyKey, requestFingerprint, responseSnapshot?, status**, createdAt. **Unique** `(branchId, operation, idempotencyKey)` (ADR-019 D3). Same key + same fingerprint ⇒ replay the committed result; same key + different fingerprint ⇒ reject with `IDEMPOTENCY_FINGERPRINT_MISMATCH`.
- `SequenceCounter` — branchId, documentType, financialYear, lastValue. **PK/unique** `(branchId, documentType, financialYear)`; allocated inside the business transaction (never array length or timestamps).
- `SyncCheckpoint` — branchId + streamType + streamEpoch → lastAckedSequence, updatedAt. **Minimal foundation instance** for the Phase 01 isolated sync PoC (ADR-019 D4); advances only across contiguous acknowledged sequences and never skips gaps. Full production synchronization remains a later phase.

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
- `SyncCheckpoint` — **defined in the Phase 01 foundation** (minimal instance, ADR-019 D4); Phase 11 adds the production worker and monitoring around it. Key: branchId + streamType + streamEpoch → lastAckedSequence, updatedAt. Same stream identity convention as the outbox (`branchId + serverId + streamEpoch + sequenceNumber`, ADR-019 D2). Advances only after durable ack; never skips gaps; only across **contiguous** acknowledged sequences.
- (Cloud side, out of local schema scope: event store with `RegisteredServer`, `ProcessedEvent` — duplicate event identity with a **mismatched payload hash is rejected** — and read-only projections + `CloudSyncCheckpoint`, ADR-019.)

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
8. `IdempotencyRecord` unique `(branchId, operation, idempotencyKey)` with stored `requestFingerprint` (ADR-019 D3).
9. `OutboxEvent` unique `(branchId, serverId, streamEpoch, sequenceNumber)`; `sequenceNumber` allocated transactionally from `LocalServer.nextSequence` (ADR-019 D2/D5) — no Postgres sequence, no gaps after rollback.
10. Test/cloud/restore roles cannot connect to or modify `yaazhi_dev` / `yaazhi_shadow` (ADR-019, provisioning in §8).

## 6. Indexing (starting point)

- All FK columns; `Invoice(branchId, createdAt)`, `Invoice(branchId, invoiceNumber)` unique; `StockMovement(branchId, productId, createdAt)`; `OutboxEvent(status, branchId, sequenceNumber)` partial on `PENDING/FAILED`; `Session(tokenHash)`; `ProductBarcode(barcode)`; `LoyaltyTransaction(accountId, createdAt)`.

## 7. Deferred schema work (explicit, not zero-migration)

- **Store settings (`StoreSettings`):** store-level feature toggles (`posBillingEnabled`, `barcodeRequired`, both **default `false`**) now belong in the **Phase 01 foundation schema** as minimal persistence (ADR-019). The prototype frontend flag (`yaazhi_feature_config_v1` via `featureConfigService`) remains authoritative until the settings API, authorization, audit enforcement and frontend integration are implemented — all later tasks (ADR-018, ADR-019).
- **Batch/expiry:** add `StockBatch`, batch columns on `StockMovement`/`StockBalance` — future migration + policy.
- **Multi-branch:** inter-branch transfer documents, branch admin tables — future migration + policy.
- **Statutory invoice extras:** columns confirmed once GST policy is approved (Phase 03/08 gates) — no invented fields beyond the approved foundation list.

## 8. Owner-run database provisioning (Phase 01D / 01F / 01G)

🟡 **Approved procedure (ADR-019).** These statements are prepared for the project owner and are **executed manually only, immediately before the batch that needs them**. Nothing in this repository runs them automatically. Passwords are configured **interactively** (`\password`) — never written into a script, file, chat or commit.

> **ADR-023 (21 Dec 2026):** the cloud database is **Neon** (AWS Singapore), provisioned and owned by the project owner in the Neon console — no local SQL is required for the cloud side, and Neon credentials live only in the owner's root `.env` (`CLOUD_DATABASE_URL`, optional `CLOUD_DIRECT_DATABASE_URL`). Local PostgreSQL remains authoritative; `DATABASE_URL`/`SHADOW_DATABASE_URL` must never point at Neon. The `yaazhi_cloud_user` / `yaazhi_cloud_dev` block below is therefore **optional** — only if the Phase 01F isolated PoC runs without internet (confirm at the 01F gate). `yaazhi_test` (01D) and `yaazhi_restore_test` (01G) are still required locally.

Run as the PostgreSQL superuser, interactively:

```bash
/usr/lib/postgresql/18/bin/psql -h 127.0.0.1 -U postgres -d postgres
```

Then, in order (each `\password` prompts locally — type the password, do not echo it):

```sql
-- Phase 01D — disposable integration-test database
CREATE ROLE yaazhi_test_user LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION;
CREATE DATABASE yaazhi_test OWNER yaazhi_test_user;
\password yaazhi_test_user
REVOKE ALL ON DATABASE yaazhi_test FROM PUBLIC;
GRANT ALL ON DATABASE yaazhi_test TO yaazhi_test_user;

-- Phase 01F — OPTIONAL local cloud-simulator database.
-- ADR-023 (21 Dec 2026): the production cloud side is Neon (AWS Singapore), which the
-- owner provisions directly. This local block is only needed if the Phase 01F isolated
-- PoC is run without internet; confirm at the 01F gate before executing it.
CREATE ROLE yaazhi_cloud_user LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION;
CREATE DATABASE yaazhi_cloud_dev OWNER yaazhi_cloud_user;
\password yaazhi_cloud_user
REVOKE ALL ON DATABASE yaazhi_cloud_dev FROM PUBLIC;
GRANT ALL ON DATABASE yaazhi_cloud_dev TO yaazhi_cloud_user;

-- Phase 01G — restore-verification database
CREATE ROLE yaazhi_restore_user LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION;
CREATE DATABASE yaazhi_restore_test OWNER yaazhi_restore_user;
\password yaazhi_restore_user
REVOKE ALL ON DATABASE yaazhi_restore_test FROM PUBLIC;
GRANT ALL ON DATABASE yaazhi_restore_test TO yaazhi_restore_user;

-- Cross-database lockdown for the already-provisioned development databases
REVOKE ALL ON DATABASE yaazhi_dev FROM PUBLIC;
REVOKE ALL ON DATABASE yaazhi_shadow FROM PUBLIC;
```

**Cross-database limitations (documented, not a defect):**

- PostgreSQL has no cross-database privileges. A role can only act on a database it has been granted `CONNECT` on, so `yaazhi_test_user` / `yaazhi_cloud_user` / `yaazhi_restore_user` cannot reach `yaazhi_dev` or `yaazhi_shadow` **provided no `GRANT CONNECT` is ever issued for them on those databases**.
- Roles are cluster-wide objects: never reuse these role names for another project, and never grant them on another project's database.
- **Do not** change privileges on `academy_erp`, `academy_erp_test`, `focuscalendar` or any other unrelated database.
- The development role `yaazhi_dev_user` keeps `LOGIN`, `NOSUPERUSER`, `NOCREATEDB`, `NOCREATEROLE`, `NOREPLICATION`. **Do not** grant it global `CREATEDB` for convenience.

**Read-only verification after provisioning:**

```sql
SELECT rolname, rolsuper, rolcreatedb, rolcreaterole, rolreplication, rolcanlogin
  FROM pg_roles
 WHERE rolname IN ('yaazhi_dev_user','yaazhi_test_user','yaazhi_cloud_user','yaazhi_restore_user')
 ORDER BY rolname;

SELECT datname, datacl FROM pg_database
 WHERE datname IN ('yaazhi_dev','yaazhi_shadow','yaazhi_test','yaazhi_cloud_dev','yaazhi_restore_test')
 ORDER BY datname;

-- As each new role (must FAIL with "permission denied" / "does not exist"):
--   /usr/lib/postgresql/18/bin/psql -h 127.0.0.1 -U yaazhi_test_user -d yaazhi_dev -c 'select 1'
```

## 9. Runtime database target enforcement (Phase 01B, ADR-026 C4)

Enforced in code before Nest initialisation (`apps/backend/src/common/config/env.validation.ts`) — **not** a convention and **not** a UI-only rule. No schema, migration, role or database object is created or changed by this section.

**Approved targets** — the host of `DATABASE_URL` and `SHADOW_DATABASE_URL` must be one of:

| Accepted | Rejected |
|---|---|
| `localhost` | any other hostname (`neon.tech`, `ep-….neon.tech`, `db.example.com`) |
| IPv4 loopback literal (`127.0.0.0/8`) | any public IPv4 literal (`203.0.113.10`, `0.0.0.0`) |
| RFC1918 IPv4 literal (`10/8`, `172.16/12`, `192.168/16`) | out-of-range `172.15/…`, `172.32/…`, `192.169/…`, `11/8` |
| `::1`, `[::1]`, `::ffff:127.0.0.1` | `::ffff:<public>` |
| — | `localhost.` (trailing dot), `0x7f000001`, `127.0.0.1.evil.example.com` |

**Rules:**

- **IP literals only — no hostnames and no DNS.** This keeps local startup independent of external name resolution and makes a cloud host impossible to express.
- Applied in **every** `NODE_ENV`, including production.
- `DATABASE_URL` and `SHADOW_DATABASE_URL` are validated **independently**, and the shadow must differ from the primary.
- Query options `host=` and `hostaddr=` are rejected on either URL — they would redirect the connection past the validated host.
- **`CLOUD_DATABASE_URL` is never read, parsed or connected to** in `local` mode. It is not part of this contract.
- `APP_RUNTIME_MODE=cloud` fails closed with `CLOUD_RUNTIME_NOT_IMPLEMENTED` until Phase 01F.

**Failure behaviour:** a single JSON line on stderr naming only the offending **variable** and a fixed rule text (never a value, host, user or password), then exit code 1.

**Consequence for hosting:** Phase 01B code cannot run on Render against a cloud database until Phase 01F introduces the cloud runtime. The deployed Render service keeps its pre-01B build; its `/api/health` is unaffected.
