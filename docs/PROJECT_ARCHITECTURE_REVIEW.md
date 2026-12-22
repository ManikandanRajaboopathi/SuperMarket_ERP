# Yaazhi Super Store ERP — Phase 00A
## Confirmed Business Requirements and Revised Architecture Plan

**Date:** 18 December 2026  
**Prepared for:** Yaazhi Super Store / FocusOwl  
**Status:** Architecture **approved** — version 1.0 (see Approved Architecture Revision below)  
**Baseline:** `docs/PROJECT_CODEBASE_AUDIT.md`  
**Development branch:** `mani`

---

# APPROVED ARCHITECTURE REVISION — Version 1.0

**Approval date:** 18 December 2026 · **Approver:** Project owner · **Architecture version:** 1.0  
**Development organization:** FocusOwl · **Current phase:** Phase 00A documentation finalization complete

The project owner has reviewed and approved the Phase 00A architecture proposal with the decisions and corrections recorded below. This section is the authoritative approval record; the analysis that follows is preserved as the supporting technical rationale.

## Approved foundation decisions (18 December 2026)

🟢 Business requirement or 🟡 approved technical decision, as marked.

| # | Decision | Class |
|---|---|---|
| 1 | Project: Yaazhi Super Store ERP; development organization: FocusOwl | 🟢 |
| 2 | Frontend: existing React, TypeScript, Vite and Bootstrap application | 🟢 |
| 3 | Backend: NestJS modular monolith; ORM: Prisma; database: PostgreSQL | 🟡 |
| 4 | Repository: existing npm workspace monorepo; development branch `mani` | 🟡 |
| 5 | Preserve existing Yaazhi branding, theme, layouts and reusable UI components | 🟢 |
| 6 | MVP supports one active store; database foundation is branch-aware | 🟢 |
| 7 | Hybrid local and cloud deployment | 🟢 |
| 8 | Local PostgreSQL is the authoritative operational database | 🟡 |
| 9 | Billing counters access the local ERP server through the store LAN | 🟢 |
| 10 | Billing, authentication, inventory, loyalty and local operational workflows continue without internet connectivity | 🟢 |
| 11 | Independent terminal billing during local server or LAN failure is deferred and excluded from MVP | 🟢 |
| 12 | One authorized active operational server per branch | 🟡 |
| 13 | Cloud business access is read-only reporting and monitoring | 🟡 |
| 14 | Initial synchronization direction is local → cloud | 🟡 |
| 15 | Transactional outbox synchronization using PostgreSQL | 🟡 |
| 16 | At-least-once event delivery with idempotent cloud processing | 🟡 |
| 17 | No cloud dependency during local checkout | 🟢 |
| 18 | Product-level quantity tracking for MVP | 🟢 |
| 19 | Moving weighted-average inventory valuation | 🟡 |
| 20 | Negative inventory is prohibited | 🟢 |
| 21 | GST-inclusive and GST-exclusive pricing both supported | 🟢 |
| 22 | Customer credit sales, receivables and collections excluded | 🟢 |
| 23 | Supplier payables and payment allocations remain in scope | 🟢 |
| 24 | Customer loyalty points mandatory in MVP | 🟢 |
| 25 | Dynamic database-driven roles and permissions | 🟢 |
| 26 | Locally managed, revocable authentication sessions | 🟡 |
| 27 | Multiple unique barcodes may be assigned to one product | 🟢 |
| 28 | UUID-based record identifiers | 🟡 |
| 29 | Branch-aware, financial-year-based document numbering | 🟡 |
| 30 | Business timezone: `Asia/Kolkata` | 🟢 |
| 31 | Posted financial documents corrected via authorized reversal and replacement, never destructive editing | 🟡 |
| 32 | Independent encrypted backups and tested restoration | 🟡 |
| 33 | Future multi-branch, batch and expiry tracking must remain possible without replacing the core inventory ledger | 🟢 |
| 34 | Prohibited: microservices, Redis, Kafka, independent terminal databases, Electron, unnecessary infrastructure | 🟡 |

## Approved review corrections

1. **Phase 00B — Critical prototype stabilization** inserted between Phase 00A and Phase 01. Existing frontend defects are classified as: immediate stabilization · fix during authoritative API integration · hide because excluded from MVP · defer to a future release. Heavy investment in temporary `localStorage` business logic that will be replaced by backend APIs is to be avoided. The existing UI is preserved, and prototype functionality must not be mistaken for production-ready functionality. Fixes are not part of the documentation task.
2. **Early synchronization validation** in Phase 01: a minimal end-to-end synchronization proof of concept in an isolated development environment, validating atomic business-record + outbox persistence, transaction rollback, durable delivery, duplicate-event handling, lost-acknowledgement recovery, ordered checkpoint advancement and internet-independent local operations. The full worker, cloud projections and monitoring dashboard remain later phases. No paid cloud infrastructure required for the PoC.
3. **Incremental database migrations**: no single complete-ERP migration. Foundation models, module-specific migrations, foreign-key dependencies, migration review gates, safe development seeding and production migration/backup procedures. Each phase introduces only its own models and approved dependencies.
4. **Continuous automated testing** from Phase 01 onward: unit, integration, PostgreSQL transaction, concurrency and end-to-end tests. Final integration testing must not be the first time business rules are tested. Transaction/concurrency behaviour uses real PostgreSQL. New test dependencies require explicit approval before installation.
5. **Backup and recovery**: basic development backup and restore verification during Phase 01. Production backup automation, off-site retention, point-in-time recovery and disaster-recovery testing remain dedicated later phases. Synchronization is never a substitute for a recoverable operational backup. Recovery procedures documented for restored invoice sequences, synchronization checkpoints and transactions missing from a restored database.
6. **Offline assets and integrations**: all essential frontend assets local (JS/CSS bundles, fonts, icons, Bootstrap, product images, branding, barcode generation, receipt printing). External AI detection, cloud integrations and electronic payment verification must not become mandatory dependencies for local billing.
7. **Electronic payments**: payment recording is distinguished from external payment verification. UPI/card/bank payments are never automatically marked externally verified during an internet outage. Payment-state transitions, uncertain outcomes, reconciliation and refund settlement are documented; the exact acceptance policy remains pending.
8. **GST and statutory invoice foundation**: explicit support for HSN/applicable tax classification, product tax category, GST rate snapshots, CGST/SGST/IGST components, place of supply, GSTIN and applicable customer tax information, financial-year document numbering, taxable value, discount allocation, invoice rounding, historical invoice/return snapshots and applicable statutory invoice fields. No invented GST rates or statutory policies; store-specific requirements pending accountant/owner confirmation.
9. **Idempotency and transaction safety**: idempotency records associate the operation key with a canonical request fingerprint; reusing a key with a different payload is rejected. Consistent database lock ordering, bounded transaction retries and concurrency protection across inventory balances, loyalty accounts, original-invoice return quantities, supplier payment allocations, document sequences and synchronization stream counters. Duplicate checkout, duplicate refunds, over-redemption and overselling are prevented. External network calls never run inside long-running operational transactions.
10. **Future extensibility**: minimal branch-aware foundations and centralized inventory interfaces are preserved. Multi-branch administration, inter-branch transfers, batch allocation, expiry tracking and cross-branch loyalty are not implemented during MVP. Future introduction paths are documented and will require migrations and explicit business policies.

## Remaining pending business policies

Unresolved (must not be silently approved): applicable GST and statutory invoice requirements · discount eligibility and rounding rules · loyalty earning rate · loyalty redemption value and limits · loyalty expiry policy · loyalty treatment during returns · insufficient-points reversal policy · supplier advance and excess-payment policy · purchase cost and GST treatment · freight/additional purchase-charge allocation · purchase-return valuation details · damaged-return accounting · refund tender rules · unverified electronic payment acceptance · expected counter count and transaction volume · local server hardware and OS · cloud provider · backup retention, RPO and RTO · cloud reporting data scope and freshness targets.

Each pending decision is assigned to a phase in [`DEVELOPMENT_ROADMAP.md`](DEVELOPMENT_ROADMAP.md) and tracked in [`DECISION_LOG.md`](DECISION_LOG.md).

## Revised phase sequence

`00 Audit (completed) → 00A Architecture (completed) → 00B Prototype stabilization (ready for planning) → 01 Foundation → 02 Auth/RBAC → 03 Products/Pricing → 04 Inventory → 05 Purchases/Suppliers → 06 Customers → 07 Loyalty → 08 POS Sales → 09 Returns/Refunds → 10 Local Reports → 11 Sync → 12 Cloud Reporting → 13 Outage Testing → 14 Backup/DR → 15 Server/LAN Failure → 16 Integration/Security → 17 Hybrid Deployment`

Full detail: [`DEVELOPMENT_ROADMAP.md`](DEVELOPMENT_ROADMAP.md).

## Current approval status

| Item | Status |
|---|---|
| Phase 00 codebase audit | ✅ Complete (`PROJECT_CODEBASE_AUDIT.md`) |
| Phase 00A architecture proposal | ✅ Approved — version 1.0 |
| Phase 00A permanent documentation | ✅ Complete (this revision + the nine engineering documents) |
| Phase 00B prototype stabilization | ⏳ Ready for planning — not started |
| Implementation Phases 01–17 | ⛔ Not started — each requires explicit owner approval |
| Pending business policies | ⚪ Open — see above and `DECISION_LOG.md` |

---

# 1. Executive Summary

Based on the confirmed business requirements, I recommend adopting a **local-first, branch-aware, hybrid ERP architecture**.

The local store server will be the authoritative operational system. Billing counters will communicate with it through the store's LAN, while a cloud deployment will receive synchronized operational records for remote reporting and monitoring.

This architecture provides:

- Internet-independent billing.
- Centralized inventory across billing counters.
- Transactionally consistent sales, purchases, refunds and loyalty points.
- Dynamic staff authorization without internet dependency.
- Cloud-based business visibility.
- A foundation for future multi-branch operations.
- Future batch and expiry tracking without replacing the stock ledger.

The existing React, TypeScript, Bootstrap, NestJS, Prisma and PostgreSQL technology stack remains appropriate for these requirements.

**A complete frontend redesign, microservices architecture, Redis, Kafka and external messaging infrastructure are unnecessary for the proposed MVP.**

The previous Phase 00 audit remains a historical record of the existing implementation. Phase 00A supersedes conflicting architectural assumptions and development recommendations, rather than rewriting the audit findings.

---

# 2. Confirmed Business Requirements

The following classification will be used throughout the architecture documentation.

| Status | Meaning |
|---|---|
| 🟢 Confirmed | Business requirement explicitly approved by the project owner |
| 🟡 Proposed | Recommended technical design awaiting approval |
| 🔵 Future | Architecture extension point outside MVP implementation |
| 🔴 Excluded | Explicitly excluded from MVP |
| ⚪ Pending | Requires further business or technical confirmation |

## 2.1 Requirements baseline

| Requirement | Decision | Status |
|---|---|---|
| Store operations | Single store | 🟢 Confirmed |
| Database foundation | Branch-aware | 🟢 Confirmed |
| Active branches during MVP | One default active branch | 🟢 Confirmed |
| Deployment | Hybrid local and cloud | 🟢 Confirmed |
| Internet-independent billing | Required | 🟢 Confirmed |
| Independent terminal offline billing | Scope undecided | ⚪ Pending |
| Inventory tracking | Product-level quantity | 🟢 Confirmed |
| GST-inclusive pricing | Supported | 🟢 Confirmed |
| GST-exclusive pricing | Supported | 🟢 Confirmed |
| Customer credit sales | Not required | 🔴 Excluded |
| Customer receivables | Not required | 🔴 Excluded |
| Customer loyalty points | Required in MVP | 🟢 Confirmed |
| Supplier payables | Required | 🟢 Confirmed |
| Staff authorization | Dynamic roles and permissions | 🟢 Confirmed |
| Inventory valuation | Weighted-average costing | 🟡 Proposed |
| Synchronization direction | Local → Cloud initially | 🟡 Proposed |
| Cloud operational writes | Disabled initially | 🟡 Proposed |
| Synchronization mechanism | Transactional outbox | 🟢 Required design |
| Batch tracking | Outside MVP | 🔵 Future |
| Expiry tracking | Outside MVP | 🔵 Future |
| Multi-branch operations | Outside MVP | 🔵 Future |
| Inter-branch transfers | Outside MVP | 🔵 Future |
| Consolidated branch reporting | Outside MVP | 🔵 Future |
| Multi-warehouse workflows | Outside MVP | 🔴 Excluded |

---

## 2.2 Changes from Phase 00 recommendations

These revisions are particularly important because they affect database design before the first migration.

| Previous audit recommendation | Revised Phase 00A direction |
|---|---|
| Customer credit-limit enforcement | Remove from MVP |
| Customer payment collection | Remove from MVP |
| Customer outstanding ledger | Remove from MVP |
| Loyalty as an optional future feature | Mandatory MVP module |
| Batch capture during purchase receipt | Exclude from MVP |
| Expiry validation during POS checkout | Future extension |
| Warehouse/location-level stock | Branch and product-level stock |
| Operational stock transfers | Exclude from MVP |
| Static `UserRole` authorization | Database-driven RBAC |
| General PostgreSQL deployment | Local operational PostgreSQL plus cloud reporting PostgreSQL |
| Cloud synchronization considered later | Design outbox and synchronization boundaries during foundation |
| Single-store-only database structure | Branch-aware foundation with one active branch |
| Simple invoice count/sequence | Branch-aware, transaction-safe document numbering |

The defects identified in Phase 00 still remain valid unless explicitly superseded by these business decisions.

---

# 3. Recommended System Architecture

## 3.1 High-level architecture

🟡 **Proposed technical architecture**

```text
                  YAAZHI SUPER STORE
               LOCAL STORE ENVIRONMENT

 ┌─────────────────────────────────────────────────────┐
 │                                                     │
 │  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐  │
 │  │ Counter 01  │  │ Counter 02  │  │ Admin PC    │  │
 │  │ Browser POS │  │ Browser POS │  │ Browser ERP │  │
 │  └──────┬──────┘  └──────┬──────┘  └──────┬──────┘  │
 │         │                │                │         │
 │         └────────────────┼────────────────┘         │
 │                          │                          │
 │                      Store LAN                      │
 │                          │                          │
 │             ┌────────────▼────────────┐             │
 │             │      LOCAL SERVER       │             │
 │             │                         │             │
 │             │ React Production Build  │             │
 │             │ NestJS Operational API  │             │
 │             │ Local Authentication    │             │
 │             │ Pricing & GST Engine    │             │
 │             │ Inventory Engine        │             │
 │             │ Loyalty Engine          │             │
 │             │ Synchronization Worker  │             │
 │             └────────────┬────────────┘             │
 │                          │                          │
 │             ┌────────────▼────────────┐             │
 │             │    Local PostgreSQL     │             │
 │             │                         │             │
 │             │ Operational Records     │             │
 │             │ Stock & Loyalty Ledger  │             │
 │             │ Transactional Outbox    │             │
 │             │ Audit Logs              │             │
 │             └─────────────────────────┘             │
 │                                                     │
 └──────────────────────────┬──────────────────────────┘
                            │
                   Outbound HTTPS Sync
                    When internet exists
                            │
 ┌──────────────────────────▼──────────────────────────┐
 │                  CLOUD ENVIRONMENT                  │
 │                                                     │
 │            ┌──────────────────────────┐             │
 │            │ NestJS Cloud API         │             │
 │            │ Sync Event Receiver      │             │
 │            │ Idempotency Processing   │             │
 │            │ Reporting & Monitoring   │             │
 │            └────────────┬─────────────┘             │
 │                         │                           │
 │            ┌────────────▼─────────────┐             │
 │            │ Cloud PostgreSQL         │             │
 │            │ Reporting Data           │             │
 │            │ Sync Checkpoints         │             │
 │            │ Processed Events         │             │
 │            └────────────┬─────────────┘             │
 │                         │                           │
 │            ┌────────────▼─────────────┐             │
 │            │ Owner / Remote Admin     │             │
 │            │ Read-only Dashboard      │             │
 │            └──────────────────────────┘             │
 │                                                     │
 └─────────────────────────────────────────────────────┘
```

## 3.2 System of record

The most important architectural principle is that **local PostgreSQL is the authoritative source of operational business data**.

| Operation | Authoritative system |
|---|---|
| Product registration | Local PostgreSQL |
| Purchase receipt | Local PostgreSQL |
| Inventory balances | Local PostgreSQL |
| Stock movements | Local PostgreSQL |
| POS checkout | Local PostgreSQL |
| Invoice numbering | Local PostgreSQL |
| Customer registration | Local PostgreSQL |
| Loyalty earning and redemption | Local PostgreSQL |
| Sales returns | Local PostgreSQL |
| Refunds | Local PostgreSQL |
| Supplier payments | Local PostgreSQL |
| Staff authorization | Local PostgreSQL |
| Local operational reports | Local PostgreSQL |
| Remote reporting | Cloud PostgreSQL replica/projection |
| Synchronization monitoring | Local and cloud synchronization metadata |

Billing must never wait for cloud synchronization acknowledgement.

## 3.3 Recommended backend structure

Retain NestJS as a **modular monolith**, with independently deployable processes where necessary.

| Runtime | Responsibility |
|---|---|
| Local operational API | All ERP business operations |
| Local synchronization worker | Delivery of committed events |
| Cloud ingestion API | Authentication and event processing |
| Cloud reporting API | Authorized read-only reporting |
| React frontend | Local ERP and cloud reporting interfaces |

These runtimes may share the existing TypeScript monorepo, common contracts and selected business utilities.

Separating runtime responsibilities does not require independently developed microservices.

### Proposed logical organization

```text
apps/
├── frontend/                  Existing React application
└── backend/
    └── src/
        ├── common/
        ├── config/
        ├── database/
        ├── auth/
        ├── users/
        ├── roles/
        ├── branches/
        ├── products/
        ├── suppliers/
        ├── purchases/
        ├── inventory/
        ├── pricing/
        ├── billing/
        ├── sales-returns/
        ├── customers/
        ├── loyalty/
        ├── reports/
        ├── audit/
        └── sync/

packages/
└── shared/
    ├── contracts/
    ├── permissions/
    └── domain-types/

prisma/
└── schema.prisma
```

This is a proposed logical structure, not an instruction to create directories during Phase 00A.

---

# 4. Offline Billing Architecture

## 4.1 Internet-independent LAN operation

🟢 **Confirmed requirement**

Billing counters must continue operating when internet connectivity fails, provided the local server, local database and store LAN remain available.

No active cloud connection should be necessary for:

- Staff login.
- Permission checks.
- Barcode lookup.
- Product search.
- Pricing and GST calculations.
- Stock availability validation.
- Cash billing.
- Invoice generation.
- Held bills.
- Loyalty redemption.
- Loyalty earning.
- Sales returns.
- Local printing.
- Purchase entry.
- Local reporting.

The frontend's JavaScript, CSS, Bootstrap assets, fonts, branding and other operational resources must be served locally.

External CDNs, third-party login services and cloud-hosted configuration must not become mandatory runtime dependencies.

## 4.2 Failure-mode matrix

| Failure scenario | Expected MVP behaviour |
|---|---|
| Internet unavailable | Local ERP continues |
| Cloud API unavailable | Local ERP continues; events accumulate |
| Cloud PostgreSQL unavailable | Local ERP continues; events retry |
| Cloud synchronization worker stopped | Local ERP continues; admin warning |
| Internet restored | Synchronization automatically resumes |
| One billing counter computer fails | Other counters continue |
| Barcode scanner fails | Manual product search remains available |
| Receipt printer fails | Sale remains recorded; authorized reprint available |
| Local server unavailable | Centralized billing unavailable; recovery procedure required |
| Local PostgreSQL unavailable | Operational writes stop safely |
| Store LAN unavailable | Affected counters cannot reach the central server |
| Local server disk exhausted | Operational writes may fail; alert and recovery required |
| Store-wide power failure | UPS and controlled recovery strategy required |

### Electronic payment limitation

Internet-independent ERP operation does not automatically guarantee that UPI, bank transfers or card authorization will function without internet access.

The ERP must distinguish:

- Payment recorded.
- Payment externally verified.
- Payment pending verification.
- Payment failed.

Rules for accepting externally unverified electronic payments during an internet outage require business approval.

## 4.3 Independent terminal-level offline billing

⚪ **Pending decision**

There are two materially different meanings of offline billing.

| Capability | LAN-independent of internet | Independent terminal offline |
|---|---|---|
| Internet required | No | No |
| Local server required | Yes | No |
| LAN required | Yes | No |
| Central stock validation | Available | Temporarily unavailable |
| Concurrent stock protection | Centralized | Requires additional controls |
| Loyalty balance validation | Centralized | Requires reservation or restrictions |
| Invoice numbering | Centralized | Requires distributed numbering |
| Data reconciliation | Straightforward | Conflict resolution required |
| Implementation complexity | Moderate | High |

Independent terminal operation would require additional architecture, potentially including:

- Durable terminal databases.
- Offline authentication leases.
- Terminal-specific invoice series.
- Stock allocation or overselling policies.
- Local transaction queues.
- Duplicate prevention across disconnected terminals.
- Loyalty redemption restrictions.
- Conflict resolution.
- Secure local data storage.

**Recommendation:** Proceed with the architecture for confirmed internet-independent LAN operation. Keep the independent-terminal requirement explicitly unresolved until the owner confirms the required behaviour during local server or LAN failure.

Do not introduce a browser-based offline transaction database as part of the current MVP without additional approval.

---

# 5. Branch-Aware Database Foundation

## 5.1 Design principle

🟢 **Confirmed requirement**

The MVP operates as one store, but the database must accommodate additional branches later.

The application should create one default active branch during initial authorized setup.

In the MVP:

- Staff do not select branches during normal operations.
- Cashiers operate against their assigned branch and counter.
- Inventory queries are automatically branch-scoped.
- Document numbering is branch-aware.
- Multi-branch administration screens remain inactive.
- Branch identity is resolved by the authenticated server context.

The frontend must not be trusted to determine the branch of an operational transaction.

## 5.2 Minimal branch foundation

### Branch

Proposed fields:

| Field | Purpose |
|---|---|
| `id` | Globally unique UUID |
| `code` | Unique stable branch code |
| `name` | Business display name |
| `address` | Store address |
| `gstin` | Branch tax registration, where applicable |
| `timezone` | Business date calculation |
| `active` | Operational status |
| `createdAt` | Creation timestamp |
| `updatedAt` | Modification timestamp |

A separate organization, franchise or tenant-management hierarchy is not necessary for this MVP.

## 5.3 Shared versus branch-specific records

### Shared business masters

These records should not be permanently owned by a single branch.

| Entity | Reason |
|---|---|
| Product | Future shared product catalogue |
| ProductCategory | Shared classification |
| ProductBarcode | Consistent product lookup |
| Customer | Future shared customer identity |
| Supplier | Potential shared supplier relationships |
| Permission | Application-wide permission catalogue |
| Role | Reusable role definitions |
| User | Staff identity independent of branch assignment |

### Branch-specific operational records

| Entity | Branch association |
|---|---|
| StockBalance | Required |
| StockMovement | Required |
| StockAdjustment | Required |
| PurchaseInvoice | Required |
| PurchaseReturn | Required |
| SupplierPayment | Required |
| SalesInvoice | Required |
| HeldBill | Required |
| SalesReturn | Required |
| Exchange | Required |
| Payment | Required, directly or through enforced parent |
| Refund | Required, directly or through enforced parent |
| Counter | Required |
| CashierSession | Required |
| LoyaltyTransaction | Required for origin and auditing |
| SequenceCounter | Required |
| AuditLog | Required for operational actions |
| LocalServer | Required |
| OutboxEvent | Required |
| SyncCheckpoint | Required |

Child records may inherit branch identity through parent relationships where unambiguous. Where branch IDs are stored redundantly, database constraints should enforce consistency.

## 5.4 Record identification

🟡 **Proposed**

Use UUID-based primary identifiers for operational and synchronization records.

Examples:

```text
Product.id        → UUID
Customer.id       → UUID
SalesInvoice.id   → UUID
StockMovement.id  → UUID
OutboxEvent.id    → UUID
LocalServer.id    → UUID
```

UUIDs support globally unique identifiers and reduce cross-server collision risks.

User-facing invoice numbers remain separate from internal UUIDs.

### Example invoice numbering

```text
INV-YSS01-2026-000001
INV-YSS01-2026-000002

Future:
INV-YSS02-2026-000001
```

The exact document format, financial-year boundary and numbering policy remain pending.

A proposed uniqueness constraint is:

```text
(branchId, documentType, fiscalPeriod, sequenceNumber)
```

Number allocation must use a transaction-safe sequence mechanism, never array length or browser timestamps.

---

# 6. Revised Database Design

The existing `prisma/schema.prisma` remains an empty schema scaffold. The following is a proposed logical model inventory, not an implemented schema.

## 6.1 Identity and authorization

| Model | Purpose |
|---|---|
| `User` | Staff account |
| `Role` | Custom business role |
| `Permission` | Application-defined permission |
| `UserRole` | User-to-role assignment with branch scope |
| `RolePermission` | Role-to-permission assignment |
| `Session` | Authenticated session and revocation |
| `AuditLog` | Traceability of sensitive operations |

## 6.2 Store foundation

| Model | Purpose |
|---|---|
| `Branch` | Store identity and future branch support |
| `Counter` | Billing terminal identity |
| `CashierSession` | Staff responsibility for counter activity |
| `SequenceCounter` | Transaction-safe document numbering (canonical name, ADR-019 D1 — supersedes `DocumentSequence`) |
| `LocalServer` | Registered operational server identity |
| `StoreSettings` | Approved operational configuration |

## 6.3 Products and pricing

| Model | Purpose |
|---|---|
| `ProductCategory` | Product classifications |
| `Product` | Shared product master |
| `ProductBarcode` | Unique barcode-to-product mapping |
| `TaxRate` | Configurable tax rate definitions |
| `PricingPolicy` | Versioned calculation and rounding configuration |

Product-level pricing fields should include:

- Selling price.
- Purchase price, where applicable.
- MRP.
- Unit of measurement.
- Tax rate reference.
- Tax-inclusive or tax-exclusive pricing mode.
- Minimum stock threshold.
- Active status.

Branch-specific product prices can later be introduced through a separate override model if required. They are not necessary for the MVP.

## 6.4 Purchases and suppliers

| Model | Purpose |
|---|---|
| `Supplier` | Supplier master |
| `PurchaseInvoice` | Supplier purchase document |
| `PurchaseItem` | Purchased product and cost snapshot |
| `PurchaseReturn` | Returned purchase document |
| `PurchaseReturnItem` | Original purchase-line relationship |
| `SupplierPayment` | Payment to supplier |
| `SupplierPaymentAllocation` | Allocation of payments against invoices |
| `SupplierLedgerEntry` | Payable, credit and payment traceability |

Supplier financial activity remains fully in scope.

## 6.5 Inventory

| Model | Purpose |
|---|---|
| `StockBalance` | Current per-branch, per-product quantity and valuation |
| `StockMovement` | Immutable typed inventory ledger |
| `StockAdjustment` | Authorized manual quantity adjustment |

The MVP does not require:

- `StockBatch`
- `BatchAllocation`
- `Warehouse`
- `StockTransfer`
- `ExpiryTracking`

These are future extensions.

## 6.6 POS billing and sales

| Model | Purpose |
|---|---|
| `SalesInvoice` | Completed sale and financial snapshot |
| `SalesInvoiceItem` | Historical line-level data |
| `SalePayment` | Individual payment tender |
| `HeldBill` | Suspended transaction |
| `HeldBillItem` | Suspended item details |
| `IdempotencyRecord` | Duplicate transaction prevention |

Split payments should be represented as individual tender rows rather than one combined payment-method string.

## 6.7 Sales returns and refunds

| Model | Purpose |
|---|---|
| `SalesReturn` | Original invoice-linked return |
| `SalesReturnItem` | Original invoice-line-linked return |
| `Refund` | Refund amount and settlement status |
| `Exchange` | Relationship between return and replacement sale |

## 6.8 Customers and loyalty

| Model | Purpose |
|---|---|
| `Customer` | Customer profile |
| `LoyaltyAccount` | Current loyalty balance |
| `LoyaltyTransaction` | Immutable points ledger |
| `LoyaltyPolicy` | Versioned earning and redemption configuration |

The following are excluded from the MVP:

- Customer credit-limit enforcement.
- Customer receivable invoices.
- Customer outstanding balance collection.
- Customer credit-payment records.
- Customer credit sales.

Cash, electronic payments and authorized loyalty redemption must settle the completed customer sale according to approved tender rules.

## 6.9 Synchronization

| Model | Database | Purpose |
|---|---|---|
| `OutboxEvent` | Local | Durable business event awaiting delivery |
| `SyncCheckpoint` | Local | Last acknowledged synchronization position |
| `LocalServer` | Local | Local source identity and stream metadata |
| `RegisteredServer` | Cloud | Authorized local server identity |
| `ProcessedEvent` | Cloud | Cloud deduplication record |
| `CloudSyncCheckpoint` | Cloud | Last contiguous processed sequence |

The cloud database should contain reporting projections and required historical information. It does not necessarily require a complete duplicate of every local operational table.

---

## 6.10 Database precision and constraints

🟡 Proposed starting precision, subject to expected transaction volumes and monetary limits.

| Data | PostgreSQL type |
|---|---|
| Financial amounts | `NUMERIC(18,2)` |
| Product quantities | `NUMERIC(18,3)` |
| Unit cost and weighted-average cost | `NUMERIC(18,6)` |
| Tax percentages | `NUMERIC(9,4)` |
| Calculation intermediates | Higher-precision decimal arithmetic |
| Loyalty points | Configurable exact numeric precision |
| Identifiers | `UUID` |
| Operational timestamps | `TIMESTAMPTZ` |
| Business dates | `DATE` |
| Event ordering | `BIGINT` |
| Event payloads | `JSONB` |

JavaScript floating-point arithmetic should not be authoritative for financial or inventory calculations.

Recommended constraints include:

```text
UNIQUE Product.sku

UNIQUE ProductBarcode.barcode

UNIQUE StockBalance(branchId, productId)

UNIQUE Counter(branchId, code)

UNIQUE RolePermission(roleId, permissionId)

UNIQUE UserRole(userId, roleId, branchId)

UNIQUE OutboxEvent(branchId, serverId, streamEpoch, sequenceNumber)

UNIQUE ProcessedEvent(eventId)

UNIQUE LoyaltyAccount(customerId)

UNIQUE IdempotencyRecord(branchId, operation, idempotencyKey)
```

Additional constraints should cover positive transaction quantities, valid financial values, referential integrity and the approved negative-stock policy.

---

# 7. Transactional Outbox Synchronization Architecture

## 7.1 Why the transactional outbox is appropriate

A direct cloud API call during checkout creates a dependency between local operations and internet availability.

Consider these failure cases:

| Situation | Potential failure |
|---|---|
| Local sale saved, cloud request fails | Missing cloud sale |
| Cloud sale saved, local transaction fails | Cloud contains an invalid sale |
| Cloud request times out after success | Duplicate cloud records on retry |
| Internet unavailable for several hours | Billing interruption or lost synchronization |

The transactional outbox addresses these scenarios by saving the business transaction and its synchronization event in the same local PostgreSQL transaction.

## 7.2 Transaction boundary

```text
Cashier confirms payment
          │
          ▼
Begin local PostgreSQL transaction
          │
          ├── Validate authenticated user and permissions
          ├── Validate idempotency key
          ├── Resolve branch and counter
          ├── Validate product availability
          ├── Calculate authoritative invoice totals
          ├── Validate accepted payment
          ├── Allocate invoice number
          ├── Create sales invoice
          ├── Create sales invoice items
          ├── Create payment records
          ├── Deduct inventory
          ├── Append stock movements
          ├── Process loyalty redemption
          ├── Process loyalty earning
          ├── Append audit record
          └── Insert durable outbox event
          │
          ▼
Commit local transaction
          │
          ▼
Return successful invoice to cashier
          │
          ▼
Background worker synchronizes later
```

If any mandatory local database operation fails, the entire transaction rolls back.

Cloud availability does not determine whether the local transaction commits.

External payment-provider operations, where applicable, require separate payment-state and reconciliation handling because an external provider cannot participate atomically in a PostgreSQL transaction.

---

## 7.3 Proposed OutboxEvent structure

| Field | Purpose |
|---|---|
| `id` | Globally unique event UUID |
| `branchId` | Originating branch |
| `serverId` | Originating local server |
| `streamEpoch` | Authorized synchronization stream generation |
| `sequenceNumber` | Ordered event position within stream |
| `eventType` | Business event classification |
| `schemaVersion` | Event payload contract version |
| `aggregateType` | Business entity classification |
| `aggregateId` | Business record UUID |
| `aggregateVersion` | Record revision |
| `transactionId` | Related business operation |
| `payload` | Immutable synchronization payload |
| `payloadHash` | Integrity and duplicate consistency check |
| `status` | Synchronization lifecycle status |
| `attemptCount` | Number of delivery attempts |
| `nextAttemptAt` | Scheduled retry time |
| `leaseUntil` | Recovery from interrupted worker processing |
| `lastError` | Sanitized error information |
| `createdAt` | Local creation timestamp |
| `acknowledgedAt` | Durable cloud acknowledgement timestamp |

The event's business payload must remain immutable. Delivery status and retry metadata may change.

### Example event types

```text
PRODUCT_CREATED
PRODUCT_UPDATED

SUPPLIER_CREATED
PURCHASE_POSTED
PURCHASE_RETURN_POSTED
SUPPLIER_PAYMENT_RECORDED

STOCK_ADJUSTED

SALE_COMPLETED
SALE_RETURN_COMPLETED
EXCHANGE_COMPLETED
REFUND_SETTLED

CUSTOMER_CREATED
CUSTOMER_UPDATED

LOYALTY_ADJUSTED
```

A completed sale event should contain sufficient related data to apply the corresponding cloud reporting updates consistently.

The cloud must not independently recalculate loyalty, taxes or financial values using newer policies.

---

## 7.4 Synchronization worker

🟡 **Proposed implementation**

Use a PostgreSQL-backed background worker within the existing NestJS technology ecosystem.

No Redis, Kafka or external message broker is proposed.

The worker will:

1. Check for pending events.
2. Obtain a bounded delivery lease.
3. Read the next ordered event or contiguous batch.
4. Connect to the cloud ingestion API.
5. Deliver the event.
6. Validate the cloud acknowledgement.
7. Mark acknowledged events as synchronized.
8. Update the synchronization checkpoint.
9. Schedule retries for unsuccessful deliveries.
10. Recover abandoned leases after crashes.

Database locks should not be held during network requests.

A single ordered stream per authorized local server is the recommended starting point for the MVP. Parallel delivery can be introduced later if measured transaction volume requires it.

---

## 7.5 Event processing states

```text
PENDING
   │
   ▼
PROCESSING
   │
   ├──────────► ACKNOWLEDGED
   │
   ├──────────► RETRY_WAIT
   │                 │
   │                 └──────► PENDING
   │
   └──────────► BLOCKED
                       │
                       ▼
             Authorized investigation
                       │
                       ▼
                Controlled retry
```

A synchronization failure must never silently discard a business event.

`BLOCKED` events must remain visible until resolved through an authorized and audited recovery operation.

## 7.6 Automatic retries

Proposed retry policy:

- Exponential backoff.
- Randomized retry intervals to avoid simultaneous retry storms.
- Configurable maximum delay.
- Recovery after temporary internet failure.
- Separate handling for authentication and incompatible event schemas.
- Escalation to administrators for persistent failures.

Example illustrative intervals:

```text
5 seconds
15 seconds
30 seconds
1 minute
5 minutes
15 minutes
```

These are suggested operational defaults, not approved production values.

---

## 7.7 Idempotent cloud event processing

Synchronization will use **at-least-once delivery with idempotent cloud processing**.

This accommodates the common scenario where cloud processing succeeds but the previous acknowledgement is lost.

### Cloud processing sequence

```text
Receive event
      │
      ▼
Authenticate local server
      │
      ▼
Validate server, branch and active stream
      │
      ▼
Validate event contract and integrity
      │
      ▼
Begin cloud PostgreSQL transaction
      │
      ├── Check whether event UUID already exists
      │
      ├── If already processed:
      │      Validate matching event identity/hash
      │      Return existing acknowledgement
      │
      ├── Otherwise:
      │      Validate expected sequence
      │      Apply reporting projection changes
      │      Record processed event
      │      Advance contiguous checkpoint
      │
      ▼
Commit cloud database transaction
      │
      ▼
Return durable acknowledgement
```

A duplicate delivery must never create duplicate:

- Sales.
- Purchase entries.
- Stock movements.
- Loyalty awards.
- Refunds.
- Payment records.

If the same event identifier arrives with different content, processing must stop for investigation rather than treating the payload as a normal retry.

---

## 7.8 Event ordering and versioning

Three independent concepts are required.

| Concept | Purpose |
|---|---|
| Stream sequence | Ordering between committed events |
| Aggregate version | Prevent older entity revisions overwriting newer data |
| Event schema version | Compatibility between software releases |

### Proposed stream identity

```text
branchId + serverId + streamEpoch + sequenceNumber
```

The MVP should use a transactionally allocated ordered sequence, rather than relying solely on timestamps or an ordinary PostgreSQL sequence that can introduce gaps or commit-order inversion.

For the initial single-store workload, a short transactional lock on a per-stream counter can provide contiguous committed ordering. The performance impact must be tested.

### Checkpoint rule

If cloud processing has acknowledged events:

```text
1001
1002
1003
1005
```

The contiguous checkpoint remains:

```text
1003
```

It must not advance past missing event `1004`.

For strict ordered MVP processing, event `1005` should normally wait until the preceding gap is resolved.

A blocked event may delay subsequent cloud reporting updates, but it must not block local billing.

---

## 7.9 Initial database synchronization

The initial synchronization must support an existing populated local database.

Recommended procedure:

1. Register the local server and branch with the cloud.
2. Establish an authorized synchronization stream.
3. Capture a transactionally consistent local database snapshot.
4. Record the matching committed outbox watermark.
5. Export approved master and operational datasets.
6. Import the snapshot into cloud staging tables or projections.
7. Validate record counts, identifiers, balances and financial totals.
8. Publish the cloud reporting snapshot atomically.
9. Begin event delivery from the next sequence after the snapshot watermark.
10. Reconcile the resulting cloud state.

Operational transactions committed while the snapshot is being transferred must remain in the outbox and be delivered afterward.

The initial synchronization must not require clearing the operational database.

---

## 7.10 Synchronization security

| Control | Proposed design |
|---|---|
| Communication | HTTPS with certificate validation |
| Local server identity | Registered server UUID and independently protected credentials |
| Authentication | Mutual TLS or equivalent approved machine authentication |
| Authorization | Server restricted to its assigned branch and stream |
| Connectivity | Outbound connections initiated by local server |
| Database access | No public direct access to local PostgreSQL |
| Credential rotation | Supported |
| Credential revocation | Supported |
| Payload validation | Versioned event contracts |
| Replay protection | UUID, sequence and processed-event records |
| Secret storage | Protected server-side configuration |
| Audit | Record enrollment, failures, resets and recovery actions |

The cloud reporting database should not receive local password hashes, active local session secrets or unnecessary sensitive customer information.

Cloud reporting users require a separate approved authentication and authorization arrangement.

---

## 7.11 Admin synchronization dashboard

The administrative interface should expose synchronization health without unnecessarily redesigning the existing Yaazhi theme.

### Proposed dashboard

| Metric | Example display |
|---|---|
| Internet connectivity | Connected / Disconnected |
| Cloud reachability | Available / Unavailable |
| Worker status | Running / Stopped |
| Overall sync status | Healthy / Delayed / Blocked |
| Pending events | 128 |
| Failed events | 2 |
| Oldest pending event | 14 minutes ago |
| Last acknowledged sync | 10:42 AM |
| Last local sequence | 15,420 |
| Cloud checkpoint | 15,292 |
| Estimated lag | 128 events |
| Local disk capacity | 62% used |
| Last successful reconciliation | Today, 9:00 AM |
| Last successful backup | Today, 2:00 AM |

Authorized administrators may receive actions such as:

- Retry synchronization.
- Inspect sanitized failure details.
- Trigger reconciliation.
- View synchronization history.
- Review blocked events.

Deleting or skipping failed events should not be an ordinary dashboard action.

Cloud reports must clearly display their **data freshness timestamp** so owners do not mistakenly interpret stale reports as current operational figures.

---

# 8. Backup, Disaster Recovery and Reconciliation

## 8.1 Synchronization is not a backup

This distinction must be included explicitly in the architecture documentation.

| Synchronization | Backup |
|---|---|
| Maintains cloud reporting records | Preserves recoverable database state |
| May replicate incorrect business operations | Allows recovery to previous points in time |
| May exclude sensitive operational tables | Must protect all necessary operational data |
| Supports remote reports | Supports disaster recovery |
| Optimized for data propagation | Optimized for restoration |

A cloud reporting database cannot automatically be treated as a complete operational database backup.

## 8.2 Proposed backup strategy

🟡 Recommended starting design:

- Scheduled encrypted PostgreSQL backups.
- PostgreSQL write-ahead log archiving where required for point-in-time recovery.
- Local backup storage separate from the operational database disk.
- Encrypted off-site backup copies.
- Configurable retention periods.
- Backup checksums and integrity verification.
- Automated backup failure alerts.
- Periodic restoration exercises.
- Separate protection for configuration and encryption-key recovery.
- Backup of product images and other externally stored business assets.

A 3-2-1 backup strategy is recommended where practical.

### Recovery objectives requiring approval

| Objective | Meaning |
|---|---|
| RPO | Maximum acceptable amount of lost business data |
| RTO | Maximum acceptable duration of operational interruption |
| Backup frequency | Frequency of recoverable database copies |
| Retention | How long historical backups must be retained |
| Restore test frequency | How often disaster recovery is demonstrated |

These values must be selected based on business impact and available infrastructure.

## 8.3 Local server recovery

A proposed recovery sequence:

1. Isolate the failed or replaced server.
2. Prevent two operational servers from simultaneously accepting transactions for the same branch.
3. Restore the latest validated operational backup.
4. Replay available PostgreSQL recovery logs.
5. Verify sales, invoice numbering, stock and loyalty invariants.
6. Compare restored synchronization state with the cloud checkpoint.
7. Identify missing or already processed records.
8. Reconcile discrepancies through an authorized recovery procedure.
9. Establish a new stream generation when necessary.
10. Resume billing and synchronization after recovery validation.

### Important recovery consideration

If the cloud checkpoint is ahead of the restored local database, the system must not blindly resume event numbering or overwrite cloud history.

The recovery process must identify:

- Transactions present only in the cloud reporting projection.
- Locally committed transactions missing from cloud reporting.
- Unsynchronized transactions potentially lost with the failed disk.
- Restored invoice sequences.
- Duplicate identifiers.
- Divergent stock or loyalty balances.

A new synchronization stream generation prevents restored or replaced servers from accidentally reusing historical event positions.

---

# 9. Inventory Architecture Revision

## 9.1 MVP inventory scope

🟢 **Confirmed product-level quantity tracking**

| Feature | MVP status |
|---|---|
| Current stock | Included |
| Stock in | Included |
| Stock out | Included |
| Purchase receipt | Included |
| Purchase return | Included |
| Sales deduction | Included |
| Resalable customer return | Included |
| Damaged return handling | Included |
| Manual stock adjustment | Included |
| Low-stock alerts | Included |
| Stock movement history | Included |
| Inventory valuation | Included |
| Stock reconciliation | Included |
| Batch management | Excluded |
| Expiry tracking | Excluded |
| FIFO/FEFO allocation | Excluded |
| Inter-branch transfer | Excluded |
| Multi-warehouse management | Excluded |

## 9.2 StockBalance

Proposed logical structure:

```text
StockBalance
├── id
├── branchId
├── productId
├── quantity
├── averageUnitCost
├── inventoryValue
├── version
├── createdAt
└── updatedAt
```

Unique balance identity:

```text
(branchId, productId)
```

Example:

| Branch | Product | Quantity |
|---|---|---:|
| YSS01 | Rice 5 Kg | 120 |
| YSS01 | Milk 1 Litre | 48 |
| YSS01 | Cooking Oil | 75 |

Future branches can maintain independent stock balances against the same product master.

## 9.3 Typed stock movement ledger

The existing frontend restricts stock transactions to:

```text
PURCHASE_IN
PURCHASE_RETURN_OUT
```

This limitation is documented in:

`apps/frontend/src/types/purchase.ts:101-109`

It must eventually be replaced with a proper inventory-domain movement model.

### Proposed movement types

| Movement type | Quantity effect |
|---|---:|
| `OPENING_STOCK` | Positive |
| `PURCHASE_RECEIPT` | Positive |
| `PURCHASE_RETURN` | Negative |
| `SALE` | Negative |
| `SALE_RETURN_RESALABLE` | Positive |
| `MANUAL_STOCK_IN` | Positive |
| `MANUAL_STOCK_OUT` | Negative |
| `ADJUSTMENT_INCREASE` | Positive |
| `ADJUSTMENT_DECREASE` | Negative |
| `DAMAGE_WRITE_OFF` | Negative for previously sellable stock |
| `CORRECTION_REVERSAL` | Opposite of original movement |

Each movement should contain:

- Branch.
- Product.
- Signed quantity change.
- Movement type.
- Source document and source line.
- Unit cost snapshot.
- Total valuation change.
- Reason, where applicable.
- Authorized staff member.
- Counter or cashier session, where applicable.
- Effective business date.
- Creation timestamp.
- Reversal reference, when applicable.

Posted movements should be immutable. Corrections should be recorded through compensating entries.

### Stock consistency invariant

```text
Current stock quantity
    =
Sum of all committed stock movement quantities
```

This invariant applies independently to every branch and product combination.

## 9.4 Damaged-return handling

Damaged products returned by customers must not increase sellable stock.

Example:

```text
Original sale:
    Stock before sale        10
    Quantity sold             2
    Remaining stock           8

Customer returns:
    1 damaged item

Sellable stock after return   8
```

The damaged return must be traceable through the return item and its disposition record or inventory audit event.

It must not deduct the same sold unit a second time.

A separate damage write-off is appropriate when an item previously counted as sellable inventory becomes damaged.

The precise accounting treatment of damaged returns requires approval.

---

## 9.5 Weighted-average inventory valuation

🟡 **Proposed decision — requires approval**

Weighted-average costing is a suitable candidate for Yaazhi's product-level supermarket inventory model because it provides consistent cost valuation without requiring batch allocation.

### Example

Existing inventory:

```text
100 units × ₹40 = ₹4,000
```

New purchase:

```text
50 units × ₹46 = ₹2,300
```

Updated inventory:

```text
Total quantity = 150 units

Total inventory value = ₹6,300

Weighted-average cost
    = ₹6,300 / 150
    = ₹42 per unit
```

If 20 units are sold:

```text
Cost of goods sold = 20 × ₹42
                   = ₹840

Remaining quantity = 130

Remaining value = ₹5,460
```

### Advantages

- Suitable for quantity-based inventory.
- Supports gross-profit reporting.
- Avoids batch allocation complexity.
- Reduces sensitivity to individual purchase-price changes.
- Allows inventory valuation to remain independent of selling-price changes.

### Decisions still required

- Treatment of purchase discounts.
- Treatment of freight and additional charges.
- Recoverable versus non-recoverable GST.
- Purchase-return valuation.
- Resalable sales-return cost restoration.
- Backdated purchase transactions.
- Inventory adjustment cost.
- Rounding and residual-value handling.
- Zero-stock average cost reset policy.

The recommendation is to retain historical unit cost on each sale line so that resalable returns can restore the original recognized cost where approved.

Weighted-average valuation must remain a proposed accounting policy until formally accepted.

---

# 10. Future Batch and Expiry Extension

## 10.1 MVP approach

The MVP inventory engine operates exclusively on product-level quantities.

The proposed inventory service should provide centralized business operations such as:

```text
Receive purchase
Return purchase
Deduct sale
Restore resalable sale return
Record manual stock change
Adjust counted stock
Reconcile stock
```

Other modules must not directly manipulate stock balances.

This allows the inventory engine to introduce future allocation policies without rewriting every billing and purchase workflow.

## 10.2 Future model extensions

🔵 **Future only**

```text
Product
    │
    ├── Tracking mode
    │      ├── QUANTITY
    │      └── BATCH
    │
    ├── StockBalance
    │
    └── StockBatch
           ├── Batch number
           ├── Manufacturing date
           ├── Expiry date
           ├── Branch
           ├── Product
           └── Batch quantity

StockMovement
    └── StockMovementAllocation
           ├── StockMovement reference
           ├── StockBatch reference
           └── Allocated quantity
```

The current `StockMovement` ledger remains the authoritative inventory movement history.

Future batch allocation rows explain how a particular movement affected individual batches.

For example:

```text
Sale movement: -10 units

Future batch allocations:
    Batch A: -4
    Batch B: -6
```

The total allocated quantity must equal the original stock movement quantity.

FIFO and FEFO can subsequently be implemented as allocation strategies. They should not be confused with the underlying inventory valuation method.

## 10.3 Future migration strategy

When enabling batch tracking for an existing product:

1. Select the product and branch.
2. Temporarily prevent concurrent stock mutations for that product.
3. Reconcile the existing stock balance and movement ledger.
4. Capture the physical batch breakdown.
5. Create future batch records.
6. Allocate the existing quantity across verified batches.
7. Validate the total batch quantity against the existing product balance.
8. Preserve historical inventory movements.
9. Record an audited tracking-mode conversion.
10. Enable batch-based allocation for subsequent transactions.

Unknown expiry dates must not be fabricated.

If verified physical batch information is unavailable, the owner must approve how legacy unclassified quantities are handled before batch tracking is activated.

## 10.4 Existing frontend component preservation

| Existing component | MVP treatment |
|---|---|
| `CurrentStockTab.tsx` | Retain |
| `StockInOutTab.tsx` | Retain |
| `StockAdjustmentTransferTab.tsx` | Retain adjustment functionality; hide transfer functionality |
| `LowStockExpiryTab.tsx` | Retain low-stock functionality; hide batch and expiry features |
| `StockHistoryValuationTab.tsx` | Retain and later connect to authoritative ledger |
| `InventoryPage.tsx` | Hide unsupported tabs and associated KPI cards |

Unsupported features should be hidden or disabled behind controlled capability configuration.

No unnecessary component deletion is recommended.

---

# 11. Centralized Pricing and GST Architecture

## 11.1 Pricing engine

🟢 Both GST-inclusive and GST-exclusive products must be supported, including within the same invoice.

🟡 Introduce a server-authoritative pricing engine in NestJS.

```text
POS Cart / Purchase / Return
            │
            ▼
      Pricing Service
            │
            ├── Product price resolution
            ├── Quantity validation
            ├── Line discounts
            ├── Bill discounts
            ├── Discount allocation
            ├── GST calculation
            ├── Tax component allocation
            ├── Rounding
            └── Invoice totals
```

The frontend may display a provisional calculation or request an authoritative pricing quotation.

The backend must always validate or recalculate the final price during checkout.

This resolves the existing conflicting implementations identified in:

- `apps/frontend/src/pages/billing/PosBillingTab.tsx`
- `apps/frontend/src/pages/billing/BillingPage.tsx`
- `apps/frontend/src/pages/returns/CreateReturnTab.tsx`
- `apps/frontend/src/pages/returns/ExchangeTab.tsx`

## 11.2 GST-inclusive pricing

For an eligible discounted amount that already includes GST:

```text
Taxable Value = Inclusive Amount / (1 + GST Rate)

GST Amount = Inclusive Amount − Taxable Value
```

Illustrative example only:

```text
Inclusive amount = ₹118
Illustrative GST rate = 18%

Taxable value = ₹100
GST = ₹18
Total = ₹118
```

## 11.3 GST-exclusive pricing

```text
GST Amount = Taxable Value × GST Rate

Total Amount = Taxable Value + GST Amount
```

Illustrative example only:

```text
Exclusive price = ₹100
Illustrative GST rate = 18%

GST = ₹18
Total = ₹118
```

These examples demonstrate the pricing modes. They do not establish approved GST rates or tax policies.

## 11.4 Proposed calculation pipeline

```text
1. Resolve product and approved selling price
2. Validate quantity and unit precision
3. Determine applicable GST mode and rate
4. Calculate extended line value
5. Apply eligible line-level discount
6. Calculate eligible bill-discount base
7. Resolve percentage or fixed bill discount
8. Allocate bill discount across eligible lines
9. Calculate taxable value per line
10. Calculate applicable tax components
11. Apply approved rounding rules
12. Calculate invoice total
13. Apply approved loyalty treatment
14. Determine final amount payable
15. Validate payment settlement
```

The precise position of loyalty redemption depends on whether it is legally and commercially treated as a discount or a payment instrument.

This must be resolved before finalizing tax calculation order.

## 11.5 Bill-level discount allocation

🟡 Proposed method: proportional allocation across eligible lines using an approved common discount basis.

Example:

| Item | Eligible value | Allocated discount |
|---|---:|---:|
| Product A | ₹100 | ₹10 |
| Product B | ₹300 | ₹30 |
| Product C | ₹600 | ₹60 |
| **Total** | **₹1,000** | **₹100** |

The engine must guarantee:

```text
Sum of allocated line discounts
    =
Approved invoice-level discount
```

Any rounding residual should be assigned through a deterministic allocation rule.

For invoices containing different GST rates or pricing modes, the eligible allocation basis must be standardized before proportional allocation.

The following policies remain pending:

- Discount before or after GST.
- Tax treatment of invoice discounts.
- Discount eligibility for zero-rated or exempt items.
- Treatment of fixed versus percentage discounts.
- Maximum allowed discount.
- Manager approval thresholds.
- Invoice rounding convention.

## 11.6 Historical invoice snapshots

Each completed invoice must preserve sufficient historical information to reproduce the transaction even if product masters later change.

### Invoice-line snapshot

- Product name.
- SKU.
- Barcode.
- Unit.
- Quantity.
- Original unit price.
- Selling-price mode.
- GST rate.
- Taxable value.
- Line discount.
- Allocated bill discount.
- Tax component amounts.
- Final line value.
- Recognized unit cost.
- Loyalty allocation where applicable.

### Invoice-header snapshot

- Branch identity.
- Store name and address.
- Applicable GST registration.
- Invoice number.
- Business date.
- Cashier and counter.
- Subtotal.
- Total discounts.
- Total tax.
- Rounding.
- Grand total.
- Payment breakdown.
- Loyalty earned and redeemed.
- Calculation-policy version.

Historical invoices should not be recalculated using current product prices or subsequently modified tax policies.

## 11.7 Refund and exchange calculations

Refund calculations must reference the original invoice line rather than the current product master.

The engine must account for:

- Original quantity.
- Previously returned quantity.
- Original effective selling price.
- Allocated discounts.
- Original tax amounts.
- Original loyalty consumption and earning.
- Previously settled refunds.
- Remaining refundable amount.

An exchange consists of two linked operations:

1. A return valued using the original transaction.
2. A replacement sale valued using the applicable approved current pricing policy.

The financial difference must be calculated centrally and posted through the authorized settlement flow.

---

# 12. Loyalty Points Architecture — Mandatory MVP Module

## 12.1 Objectives

The loyalty system must support:

- Customer identification.
- Configurable points earning.
- Configurable redemption.
- Balance validation.
- Immutable loyalty history.
- Returns and refund adjustments.
- Concurrent transaction protection.
- Duplicate award prevention.
- Customer profile visibility.

Loyalty is part of the financial transaction lifecycle, not an asynchronous marketing calculation performed after checkout.

## 12.2 Proposed loyalty models

### LoyaltyAccount

```text
LoyaltyAccount
├── id
├── customerId
├── availablePoints
├── version
├── createdAt
└── updatedAt
```

### LoyaltyTransaction

```text
LoyaltyTransaction
├── id
├── accountId
├── branchId
├── transactionType
├── pointsChange
├── balanceAfter
├── salesInvoiceId
├── salesReturnId
├── originalTransactionId
├── policyVersion
├── monetaryValueSnapshot
├── sourceOperationId
├── createdBy
├── createdAt
└── reason
```

### LoyaltyPolicy

```text
LoyaltyPolicy
├── id
├── version
├── earningConfiguration
├── redemptionConfiguration
├── eligibilityConfiguration
├── expiryConfiguration
├── reversalConfiguration
├── effectiveFrom
├── active
└── createdAt
```

The policy configuration must be validated and versioned.

Historical loyalty entries must retain the original calculation basis.

## 12.3 Loyalty movement types

| Type | Points effect |
|---|---:|
| `EARN` | Positive |
| `REDEEM` | Negative |
| `EARN_REVERSAL` | Negative |
| `REDEMPTION_RESTORE` | Positive |
| `MANUAL_ADJUSTMENT` | Positive or negative |
| `EXPIRY` | Negative, only if expiry is later approved |
| `CORRECTION_REVERSAL` | Opposite of the referenced entry |

## 12.4 Loyalty earning workflow

```text
Customer selected
        │
        ▼
Validate loyalty eligibility
        │
        ▼
Calculate eligible purchase value
        │
        ▼
Apply configured earning policy
        │
        ▼
Complete sale transaction
        │
        ├── Save invoice
        ├── Save payment
        ├── Deduct inventory
        ├── Append EARN ledger entry
        ├── Update loyalty balance
        └── Create outbox event
        │
        ▼
Commit
```

Points must not be awarded for:

- Cart additions.
- Held bills.
- Failed payments.
- Abandoned transactions.
- Rolled-back sales.

## 12.5 Loyalty redemption workflow

The backend must:

1. Validate the customer account.
2. Retrieve the applicable loyalty policy.
3. Validate the requested number of points.
4. Recalculate redemption eligibility.
5. Lock or conditionally update the loyalty account.
6. Prevent redemption beyond the permitted balance.
7. Save the redemption ledger entry.
8. Commit the redemption within the sale transaction.

The frontend's displayed points balance is informational until the server confirms the redemption.

## 12.6 Concurrent redemption protection

Example:

```text
Customer available points: 500

Counter 01 requests redemption: 400
Counter 02 requests redemption: 300
```

Without concurrency protection, both counters could accept their requests.

With the proposed design:

```text
Counter 01 acquires account lock
Counter 01 redeems 400
Remaining balance: 100

Counter 02 revalidates available balance
Counter 02 redemption of 300 is rejected
```

The database must enforce transactional balance updates.

## 12.7 Duplicate award prevention

A loyalty entry must have a unique business source reference.

For example:

```text
Account + Source Invoice + Loyalty Action
```

The actual uniqueness constraint must accommodate partial returns and separately authorized adjustments.

Repeated delivery of the same checkout request must return the original completed transaction rather than awarding points again.

## 12.8 Return and refund loyalty adjustments

Illustrative example:

```text
Original sale:
    Earned points:   100
    Redeemed points:  40
```

A full return may require:

```text
Reverse earned points:      -100
Restore redeemed points:     +40
```

Actual treatment depends on the approved policy.

Partial returns should use the original line-level earning and redemption allocations. Cumulative reversals must not exceed the original loyalty transactions.

A return transaction must atomically commit:

- Return records.
- Applicable refund obligation.
- Sellable stock restoration, if appropriate.
- Earned-point reversal.
- Redeemed-point restoration, where applicable.
- Audit record.
- Synchronization event.

### Insufficient balance scenario

A customer earns 100 points and subsequently spends them before returning the original product.

Possible policies include:

- Allowing a negative loyalty balance.
- Recovering the points' approved monetary equivalent from the refund.
- Requiring manager authorization.
- Recording a recoverable points deficit.

⚪ This remains a business decision. A customer receivable must not be introduced implicitly through the loyalty implementation.

## 12.9 Loyalty configuration requiring approval

| Configuration | Status |
|---|---|
| Purchase amount required to earn points | Pending |
| Value of one redeemed point | Pending |
| Minimum purchase eligibility | Pending |
| Minimum redemption quantity | Pending |
| Maximum redemption per bill | Pending |
| Percentage-based redemption limit | Pending |
| Points expiry | Pending |
| Earning on discounted products | Pending |
| Earning on loyalty-funded purchases | Pending |
| GST-inclusive or exclusive earning basis | Pending |
| Partial return adjustments | Pending |
| Insufficient-balance reversal policy | Pending |
| Manual adjustment permissions | Pending |
| Customer verification for redemption | Pending |

## 12.10 Frontend integration

Preserve the existing customer and POS interfaces, adding approved capabilities within the current theme.

| Existing area | Proposed loyalty functionality |
|---|---|
| POS customer selector | Display available points |
| POS payment modal | Apply approved redemption |
| Invoice receipt | Show earned, redeemed and remaining points |
| Customer list | Display loyalty balance |
| Customer profile | Loyalty transaction history |
| Customer reports | Loyalty activity and redemption reports |
| Admin settings | Earning and redemption configuration |

The existing `loyaltyPoints` field in the frontend prototype is insufficient. The authoritative source must be the loyalty account and transaction ledger.

---

# 13. Dynamic Role-Based Access Control

## 13.1 Authorization model

🟢 Dynamic custom roles and permissions are required.

The previous static role set in `packages/shared/src/index.ts` is insufficient as an authoritative authorization model.

The proposed database relationship is:

```text
User
  │
  └── UserRole ────────── Branch
          │
          ▼
        Role
          │
          ▼
    RolePermission
          │
          ▼
      Permission
```

Users may hold multiple roles.

Roles may contain multiple permissions.

Assignments should have an explicit branch scope, even though the MVP has one default active branch.

## 13.2 Permission design

The application should define a stable permission catalogue while administrators create custom roles and assign permissions through the admin interface.

Illustrative permission keys:

| Module | Permission examples |
|---|---|
| Products | `products.view`, `products.create`, `products.update`, `products.deactivate` |
| Barcodes | `barcodes.generate`, `barcodes.print` |
| Purchases | `purchases.view`, `purchases.create`, `purchases.post`, `purchases.reverse` |
| Suppliers | `suppliers.view`, `suppliers.manage`, `suppliers.pay` |
| Inventory | `inventory.view`, `inventory.stock_in`, `inventory.stock_out`, `inventory.adjust` |
| Valuation | `inventory.view_cost`, `inventory.view_valuation` |
| Billing | `billing.create`, `billing.hold`, `billing.resume`, `billing.checkout` |
| Discounts | `billing.discount`, `billing.override_discount` |
| Sales | `sales.view`, `sales.reprint`, `sales.reverse` |
| Returns | `returns.create`, `returns.approve` |
| Refunds | `refunds.process`, `refunds.approve` |
| Customers | `customers.view`, `customers.create`, `customers.update` |
| Loyalty | `loyalty.view`, `loyalty.redeem`, `loyalty.adjust`, `loyalty.configure` |
| Reports | `reports.sales`, `reports.purchase`, `reports.profit`, `reports.gst` |
| Users | `users.view`, `users.manage` |
| Roles | `roles.view`, `roles.create`, `roles.update`, `roles.assign` |
| Synchronization | `sync.view`, `sync.retry`, `sync.reconcile` |
| Backup | `backup.view`, `backup.execute`, `backup.restore` |
| Audit | `audit.view` |
| Settings | `settings.view`, `settings.manage` |

The permission catalogue should be application-controlled because each permission must correspond to an implemented authorization check.

Administrators can create arbitrary role combinations without modifying application source code.

## 13.3 Example custom roles

These are illustrative, not fixed roles.

| Role | Example access |
|---|---|
| Store Owner | Full authorized business and administrative access |
| Store Manager | Purchase approvals, returns, inventory and reports |
| Senior Cashier | Billing, authorized discounts and eligible refunds |
| Cashier | Checkout, held bills and customer lookup |
| Inventory Assistant | Receiving, stock viewing and approved stock operations |
| Accountant | Supplier payments and financial reports |
| Auditor | Read-only reports and audit history |

The business may introduce new roles such as `Evening Supervisor` or `Weekend Cashier` through configuration.

## 13.4 Backend enforcement

Every protected business request must follow:

```text
Authenticate session
        │
        ▼
Validate active user
        │
        ▼
Resolve branch and counter context
        │
        ▼
Resolve effective permissions
        │
        ▼
Validate requested action
        │
        ▼
Apply business-level restrictions
        │
        ▼
Execute transaction and audit
```

The frontend should reflect permissions through:

- Navigation visibility.
- Route access.
- Action button visibility.
- Form controls.
- Restricted financial information.
- Approval workflows.

The backend remains authoritative regardless of frontend visibility.

## 13.5 Local authentication

🟢 Authentication must work when the internet is unavailable.

🟡 Recommended approach:

- Local user account database.
- Secure password hashing.
- Locally managed and revocable sessions.
- Secure session cookies or another approved local authentication mechanism.
- Local password reset procedure.
- Local role and permission resolution.
- Immediate or bounded permission-change propagation.
- Active session revocation when an account is disabled.

A mutable authorization model should avoid relying on indefinitely cached role information embedded in long-lived tokens.

If JWTs are selected, token lifetime, session revocation and permission-version validation must be designed accordingly.

## 13.6 Prevent removal of the last administrator

The system must prevent:

- Deactivation of the final authorized administrator.
- Removal of their last administrative role.
- Deletion of the final administrative role.
- Removal of critical permissions from the final effective administrator.
- Concurrent administrative actions that collectively remove all recovery access.

The safeguard must evaluate effective permissions, not just a role named `ADMIN`.

The check must execute transactionally with suitable locking so two administrators cannot simultaneously remove each other's administrative access.

Sensitive authorization changes must generate audit records.

---

# 14. Customer Management Revision

The customer module should become CRM and loyalty management rather than customer credit accounting.

## 14.1 Retained capabilities

- Customer registration.
- Customer editing.
- Mobile number lookup.
- Duplicate mobile validation.
- Customer activation and deactivation.
- Purchase history.
- Return history.
- Customer profiles.
- Customer reports.
- Loyalty points.
- Loyalty transaction history.
- Customer import and export.

## 14.2 Excluded capabilities

- Credit limits.
- Opening receivable balances.
- Customer debt management.
- Outstanding payment collection.
- Customer credit invoices.
- Credit payment reminders.

## 14.3 Existing frontend treatment

| Existing file | Proposed future treatment |
|---|---|
| `CustomerFormModal.tsx` | Hide opening balance and credit-limit fields |
| `CustomerProfileModal.tsx` | Preserve profile structure; dedicate appropriate tabs to loyalty and activity |
| `CustomersPage.tsx` | Remove dependency on customer receivable workflows |
| `CustomerDashboardTab.tsx` | Replace receivable KPIs with approved customer and loyalty metrics |
| `CustomerReportsTab.tsx` | Expand purchase and loyalty analytics |
| `customerService.ts` | Eventually connect to customer and loyalty APIs |

Supplier outstanding balances and supplier payments remain unaffected by this revision.

---

# 15. Operational Transaction Boundaries

The proposed architecture requires business services to participate in a shared PostgreSQL transaction when processing a single business operation.

| Operation | Records that must commit together |
|---|---|
| Purchase receipt | Purchase document, items, stock balances, movements, cost valuation, supplier payable, audit, outbox |
| Purchase return | Return items, stock deductions, supplier adjustments, valuation, audit, outbox |
| Supplier payment | Payment, allocations, supplier ledger, audit, outbox |
| Manual stock adjustment | Adjustment, stock balance, movement, audit, outbox |
| POS checkout | Invoice, items, payments, stock, loyalty, number allocation, audit, outbox |
| Hold bill | Held-bill records and applicable audit/outbox; no stock deduction |
| Resume bill | Exclusive claim or version validation; no stock deduction |
| Sales return | Return records, stock disposition, refund obligation, loyalty reversals, audit, outbox |
| Exchange | Original return, replacement sale, inventory changes, settlement difference, loyalty, audit, outbox |
| Manual loyalty adjustment | Points balance, immutable loyalty ledger, audit, outbox |
| Role modification | Role permissions, last-admin validation, authorization version, audit |

External refund provider settlement may complete later. Its financial state transitions must be independently idempotent and reconciled.

## 15.1 Multi-counter concurrency

The local API must enforce:

- Transactional stock availability checks.
- Consistent locking order across multiple products.
- Conditional stock updates.
- Atomic loyalty updates.
- Unique invoice numbering.
- Idempotent checkout requests.
- Safe transaction retries.
- Duplicate source-document prevention.
- Exclusive held-bill resumption.

Example:

```text
Available stock: 1 unit

Counter 01 confirms sale: 1 unit
Counter 02 confirms sale: 1 unit

Expected result:
    One transaction succeeds.
    One transaction receives insufficient stock.
    Final balance is zero.
    Exactly one successful invoice exists.
```

Frontend stock availability checks improve usability but do not guarantee correctness.

---

# 16. Revised API Architecture

🟡 Proposed API groupings.

## 16.1 Local operational APIs

| Domain | Representative endpoints |
|---|---|
| Authentication | `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me` |
| Sessions | `GET /api/sessions`, `POST /api/sessions/:id/revoke` |
| Users | `GET /api/users`, `POST /api/users`, `PATCH /api/users/:id` |
| Roles | `GET /api/roles`, `POST /api/roles`, `PATCH /api/roles/:id` |
| Permissions | `GET /api/permissions`, `PUT /api/roles/:id/permissions` |
| User roles | `PUT /api/users/:id/roles` |
| Products | `GET /api/products`, `POST /api/products`, `PATCH /api/products/:id` |
| Barcode lookup | `GET /api/products/barcode/:code` |
| Suppliers | `GET /api/suppliers`, `POST /api/suppliers` |
| Purchases | `POST /api/purchases`, `POST /api/purchases/:id/post` |
| Purchase returns | `POST /api/purchase-returns` |
| Supplier payments | `POST /api/supplier-payments` |
| Inventory | `GET /api/inventory/balances`, `GET /api/inventory/movements` |
| Adjustments | `POST /api/inventory/adjustments` |
| Valuation | `GET /api/inventory/valuation` |
| Reconciliation | `GET /api/inventory/reconciliation` |
| Pricing | `POST /api/pricing/quote` |
| Checkout | `POST /api/sales/checkout` |
| Invoice history | `GET /api/sales`, `GET /api/sales/:id` |
| Held bills | `POST /api/held-bills`, `POST /api/held-bills/:id/resume` |
| Returns | `GET /api/sales/:id/return-eligibility`, `POST /api/returns` |
| Exchanges | `POST /api/exchanges` |
| Refunds | `POST /api/refunds/:id/settle` |
| Customers | `GET /api/customers`, `POST /api/customers` |
| Loyalty | `GET /api/customers/:id/loyalty` |
| Loyalty history | `GET /api/customers/:id/loyalty/transactions` |
| Loyalty policy | `GET /api/loyalty/policy`, `POST /api/loyalty/policies` |
| Loyalty adjustment | `POST /api/loyalty/adjustments` |
| Sync status | `GET /api/sync/status`, `GET /api/sync/failures` |
| Sync management | `POST /api/sync/retry`, `POST /api/sync/reconcile` |
| Audit | `GET /api/audit-logs` |
| Reports | `GET /api/reports/sales`, `GET /api/reports/gst` |

Loyalty earning and redemption should normally be submitted as part of the checkout operation rather than independent client-triggered financial mutations.

## 16.2 Cloud APIs

| Endpoint | Responsibility |
|---|---|
| `POST /api/sync/v1/events` | Receive authorized event batches |
| `GET /api/sync/v1/checkpoint` | Return authenticated stream checkpoint |
| `POST /api/sync/v1/snapshots` | Establish initial synchronization |
| `POST /api/sync/v1/reconciliation` | Validate synchronized datasets |
| `GET /api/reports/sales` | Remote sales reporting |
| `GET /api/reports/inventory` | Remote stock visibility |
| `GET /api/reports/purchases` | Remote purchase reporting |
| `GET /api/reports/loyalty` | Authorized loyalty analytics |
| `GET /api/monitoring/branches` | Registered source status |
| `GET /api/monitoring/sync` | Synchronization health |

Cloud business users receive read-only reporting access.

Machine-authenticated ingestion routes are the controlled exception required to receive local operational data.

## 16.3 Cross-cutting API requirements

- UUID record identifiers.
- Versioned synchronization contracts.
- Validated request DTOs.
- Explicit decimal serialization.
- Consistent error codes.
- Pagination and filtering.
- Server-authoritative business totals.
- Idempotency keys for financial writes.
- Correlation identifiers.
- Permission enforcement.
- Audit traceability.
- Optimistic version checks where appropriate.
- Swagger/OpenAPI documentation.

---

# 17. Future Multi-Branch Hybrid Architecture

🔵 **Future extension — outside MVP**

```text
   Branch 01                  Branch 02
 ┌───────────────┐          ┌───────────────┐
 │ Local Server  │          │ Local Server  │
 │ PostgreSQL    │          │ PostgreSQL    │
 │ Outbox        │          │ Outbox        │
 └───────┬───────┘          └───────┬───────┘
         │                          │
         └────────────┬─────────────┘
                      │
                      ▼
              ┌───────────────┐
              │ Cloud Server  │
              │ Sync Receiver │
              │ Reporting DB  │
              └───────────────┘
```

The proposed MVP foundations already support:

- Globally unique UUID identifiers.
- Branch-specific operational documents.
- Branch-specific inventory balances.
- Server-specific synchronization streams.
- Branch-scoped staff authorization.
- Shared product and customer identities.
- Branch-aware document numbering.

However, UUIDs and branch IDs alone do not solve all distributed business problems.

## 17.1 Shared master-data synchronization

Future multi-branch operations must define:

- Who owns the product master.
- Who approves price changes.
- Whether branches may override product pricing.
- How customer duplicate identities are resolved.
- Whether supplier definitions are shared.
- Which changes can be initiated locally or centrally.

A controlled cloud-to-branch command channel may eventually be required.

## 17.2 Cross-branch loyalty redemption

A customer may purchase at one branch and redeem points at another.

During disconnected operation, two branches might independently spend the same points.

Possible future strategies include:

- Central online redemption authorization.
- Branch-specific redemption allocations.
- Reserved points balances.
- Restricted cross-branch offline redemption.

This requires an explicit business policy before multi-branch loyalty can safely be enabled.

## 17.3 Inter-branch transfers

Future transfer workflows would require:

- Transfer request.
- Dispatch authorization.
- Source stock deduction.
- In-transit inventory.
- Destination receipt.
- Quantity discrepancy handling.
- Cancellation and reversal records.
- Inter-server synchronization.

These models and workflows are intentionally deferred.

## 17.4 Future bidirectional synchronization

One-way synchronization cannot support:

- Remote product editing propagated back to the store.
- Centralized price changes pushed to multiple branches.
- Remote operational corrections.
- Cross-branch stock movements.
- Globally coordinated loyalty balances.

Bidirectional synchronization should later be designed through:

- Explicit ownership of each business entity.
- Versioned inbound commands or events.
- Local durable inbox processing.
- Idempotent command execution.
- Conflict-resolution policies.
- Source identity and event lineage.
- Prevention of synchronization feedback loops.
- Authorized reconciliation workflows.

Uncontrolled two-way table replication is not recommended for inventory, payments or loyalty balances.

Financial corrections should remain explicit business transactions rather than last-write-wins record replacement.

---

# 18. Revised Development Roadmap

The following phases supersede the earlier implementation ordering.

Each phase requires its own approval before implementation.

## Phase 00A — Business Requirements and Architecture Revision

**Status:** Current planning phase.

- Confirm revised scope.
- Review hybrid operation.
- Review branch-aware schema.
- Approve inventory valuation policy.
- Resolve loyalty and pricing questions.
- Finalize architecture documentation.

**Acceptance:** Approved requirements baseline and architecture decisions.

---

## Phase 01 — Database and Backend Foundation

**Prerequisite:** Phase 00A approval.

**Scope:**

- Branch and counter foundation.
- UUID identifiers.
- Database precision and constraints.
- Transaction management.
- Document sequence mechanism.
- Idempotency foundation.
- Audit logging foundation.
- Synchronization outbox schema.
- Server identity and stream metadata.
- Outbox event-writing transaction boundaries.
- API response and error conventions.
- Environment validation.
- Initial automated testing infrastructure.

**Acceptance criteria:**

- One default active branch can be initialized.
- Operational records support branch scope.
- Rollback removes both business changes and outbox events.
- Duplicate operation protections work.
- Database schema receives explicit review before migration.

**Risks and testing:** Schema rework, ordering conflicts, sequence contention and rollback correctness.

---

## Phase 02 — Authentication and Dynamic RBAC

**Prerequisite:** Phase 01.

**Scope:**

- Local authentication.
- Users and sessions.
- Dynamic role administration.
- Permission catalogue.
- Branch-scoped assignments.
- API guards.
- Protected frontend routes.
- Last-administrator protection.

**Acceptance criteria:**

- Staff can authenticate without internet.
- Unauthorized API operations are rejected.
- Role changes affect effective access.
- Final administrator cannot be removed.

**Risks and testing:** Permission escalation, stale sessions, concurrent role changes and unauthorized direct API access.

---

## Phase 03 — Product, Barcode and Pricing Foundation

**Prerequisites:** Phases 01–02.

**Scope:**

- Product and category masters.
- Barcode uniqueness.
- Scanner lookup.
- Inclusive and exclusive GST.
- Pricing engine.
- Versioned pricing configuration.
- Centralized discount calculations.

**Acceptance criteria:**

- Duplicate SKU and barcode protection.
- Mixed GST-mode invoice calculations.
- Consistent quote and final sale calculations.
- Approved rounding examples pass.

**Risks and testing:** Tax compliance, rounding differences, unsupported barcode formats and pricing overrides.

---

## Phase 04 — Inventory Engine

**Prerequisites:** Phases 01–03.

**Scope:**

- Product-level stock balances.
- Typed movements.
- Manual stock in/out.
- Adjustments.
- Inventory cost valuation.
- Reconciliation.
- Low-stock alerts.

**Acceptance criteria:**

- Every stock change has a corresponding movement.
- Concurrent requests cannot oversell.
- Balances reconcile with the movement ledger.
- Approved valuation rules are applied consistently.

**Risks and testing:** Race conditions, quantity precision, cost drift and reversal consistency.

---

## Phase 05 — Purchase and Supplier Management

**Prerequisites:** Phases 01–04.

**Scope:**

- Supplier management.
- Purchase posting.
- Purchase returns.
- Supplier payment allocation.
- Supplier payable ledger.
- Inventory receiving integration.

**Acceptance criteria:**

- Purchase receipt updates stock and payables atomically.
- Purchase returns validate original and available quantities.
- Supplier invoices reconcile with payments.
- Corrections preserve historical records.

**Risks and testing:** Duplicate supplier invoices, overpayments, backdated entries and incorrect cost updates.

---

## Phase 06 — Customer Management

**Prerequisites:** Phases 01–02.

**Scope:**

- Customer registration.
- Mobile lookup and validation.
- Customer profiles.
- Customer import/export.
- Customer identity integration with billing.
- Removal of unsupported customer credit workflows from active MVP interfaces.

**Acceptance criteria:**

- Customer identities are consistent across modules.
- Duplicate mobile handling follows approved rules.
- Customer credit functionality is inactive.

**Risks and testing:** Duplicate identities, incorrect walk-in linkage and personal-data exposure.

---

## Phase 07 — Loyalty Points Engine

**Prerequisites:** Phases 01, 02, 03 and 06.

**Scope:**

- Loyalty policy configuration.
- Customer account balances.
- Immutable points ledger.
- Redemption validation.
- Earning calculations.
- Reversal and restoration rules.
- Manual adjustment authorization.

**Acceptance criteria:**

- Repeated requests do not duplicate points.
- Concurrent over-redemption is prevented.
- Balance reconciles with the ledger.
- Loyalty operations can participate in the caller's database transaction.

**Risks and testing:** Double spending, policy changes, insufficient-balance reversals and rounding.

---

## Phase 08 — POS Billing and Sales

**Prerequisites:** Phases 01–07.

**Scope:**

- Barcode-based billing.
- Multi-counter checkout.
- Centralized pricing.
- Invoice numbering.
- Held bills.
- Split payments.
- Inventory deduction.
- Loyalty earning and redemption.
- Receipt generation.
- Sales history and summaries.
- Transactional synchronization event creation.

**Acceptance criteria:**

- Cart total equals confirmed invoice total.
- Held bills do not deduct stock.
- Double submission creates one sale.
- Concurrent sales against limited stock remain correct.
- Invoice, stock, payment, loyalty and outbox records commit together.

**Risks and testing:** High-frequency checkout races, rounding errors, payment uncertainty and printer failure.

---

## Phase 09 — Sales Returns, Refunds and Exchanges

**Prerequisite:** Phase 08.

**Scope:**

- Original invoice eligibility.
- Partial returns.
- Condition-based stock restoration.
- Damaged-return handling.
- Refund settlement.
- Exchange processing.
- Loyalty reversal and restoration.
- Historical tax calculations.

**Acceptance criteria:**

- Excess returns are rejected.
- Refunds do not exceed the remaining eligible amount.
- Exchanges cannot partially commit.
- Damaged returns do not inflate sellable inventory.
- Loyalty reversals are correctly linked and bounded.

**Risks and testing:** Over-refunds, duplicate returns, historical price changes and inconsistent loyalty reversals.

---

## Phase 10 — Local Reports and Dashboards

**Prerequisites:** Phases 04–09.

**Scope:**

- Sales and purchase reports.
- GST reporting.
- Inventory valuation.
- Supplier payable reports.
- Customer reports.
- Loyalty reports.
- Gross-profit reporting.
- Permission-aware dashboards.

**Acceptance criteria:**

- Reports reconcile with source documents and ledgers.
- Date boundaries follow the approved business timezone.
- Unauthorized staff cannot access restricted financial information.

**Risks and testing:** Aggregate inconsistencies, incorrect reporting dates and unauthorized data visibility.

---

## Phase 11 — Local-to-Cloud Synchronization

**Prerequisites:** Phase 01 outbox foundation and completed operational modules.

**Scope:**

- Cloud ingestion API.
- Background synchronization worker.
- Initial snapshot transfer.
- Server authentication.
- Automatic retries.
- Event ordering.
- Idempotent cloud processing.
- Checkpoints.
- Failed-event dashboard.
- Cloud reconciliation.

**Acceptance criteria:**

- Internet outages do not block checkout.
- Pending events survive process and server restarts.
- Repeated events do not duplicate cloud records.
- Reporting projections reconcile after synchronization recovery.
- Missing events prevent unsafe checkpoint advancement.

**Risks and testing:** Lost acknowledgements, incompatible event versions, out-of-order delivery, blocked events and growing backlog.

---

## Phase 12 — Cloud Reporting and Monitoring

**Prerequisite:** Phase 11.

**Scope:**

- Owner authentication.
- Cloud read-only dashboards.
- Remote business reporting.
- Synchronization freshness indicators.
- Branch/server health monitoring.
- Restricted data visibility.

**Acceptance criteria:**

- Cloud users cannot issue operational business writes.
- Cloud reports identify their last synchronization time.
- Cloud failure has no operational effect on local billing.

**Risks and testing:** Stale data interpretation, excessive customer-data replication and incorrect cloud permissions.

---

## Phase 13 — Internet Outage and Recovery Testing

**Prerequisites:** Phases 08–12.

**Scope:**

- Internet disconnected before startup.
- Internet disconnected during checkout.
- Extended internet outage.
- Cloud API failure.
- Cloud database failure.
- Worker restart.
- Synchronization backlog recovery.
- Credentials and certificate failure testing.

**Acceptance criteria:**

- Local authentication continues.
- Cash billing continues.
- Local stock and loyalty operations remain consistent.
- Restoration of internet resumes synchronization.
- No duplicate business records are created.

**Risks and testing:** Hidden external dependencies, backlog growth and incorrectly reported payment confirmation.

---

## Phase 14 — Backup and Disaster Recovery

**Prerequisites:** Stable operational schema and synchronization design.

**Scope:**

- Encrypted backups.
- Off-site backup copies.
- Point-in-time recovery.
- Restore procedure.
- Replacement-server registration.
- Cloud checkpoint reconciliation.
- Historical sequence recovery.
- Recovery documentation.

**Acceptance criteria:**

- A verified backup can restore an independent test installation.
- Recovered inventory and loyalty balances reconcile.
- Restored invoice numbering avoids duplication.
- Approved RPO and RTO targets are demonstrated.

**Risks and testing:** Corrupt backups, missing encryption keys, unsynchronized transaction loss and checkpoint divergence.

---

## Phase 15 — Local Server and LAN Failure Scenarios

**Prerequisite:** Phase 14.

**Scope:**

- Local server shutdown.
- PostgreSQL interruption.
- LAN switch failure.
- Counter isolation.
- UPS scenarios.
- Disk capacity exhaustion.
- Server replacement.
- Operational recovery procedures.

**Acceptance criteria:**

- No false transaction success is presented.
- Ambiguous checkout results can be resolved through idempotency and invoice lookup.
- Recovery does not duplicate financial records.
- Staff have a documented failure procedure.

**Risks and testing:** Central-server dependency, network partitions and split-brain operation.

Independent terminal billing remains a separate scope decision.

---

## Phase 16 — Integration Testing and Security Hardening

**Prerequisites:** All operational modules and synchronization.

**Scope:**

- Full integration testing.
- Permission matrix testing.
- Financial invariant testing.
- Concurrent billing tests.
- Session security.
- API validation.
- Secret management.
- Dependency review.
- Audit integrity.
- Performance testing.

**Acceptance criteria:**

- Critical business invariants pass.
- No known release-blocking authorization or financial defects remain.
- Approved counter-concurrency and transaction-performance targets are met.

**Risks and testing:** Cross-module regressions, privilege errors and operational performance under load.

---

## Phase 17 — Hybrid Deployment and Production Readiness

**Prerequisites:** Phases 13–16 passed.

**Scope:**

- Local production server deployment.
- Cloud deployment.
- LAN configuration.
- Automated startup.
- Local HTTPS.
- Monitoring.
- Backup scheduling.
- Deployment and rollback runbooks.
- Staff training.
- Cutover planning.

**Acceptance criteria:**

- Store installation can be reproduced from documented instructions.
- Local billing works during an internet outage.
- Cloud reporting synchronizes successfully.
- Backup and recovery procedures are demonstrated.
- Authorized business acceptance testing is completed.

**Risks and testing:** Configuration drift, failed upgrades, insufficient hardware and incomplete operational training.

---

# 19. Proposed Documentation Updates

The repository contains `docs/PROJECT_CODEBASE_AUDIT.md` (historical baseline) and this architecture review. The nine engineering documents listed below have since been **created as permanent repository documentation** (Phase 00A finalization, 18 December 2026): `AGENTS.md`, `docs/ARCHITECTURE.md`, `docs/DATABASE_DESIGN.md`, `docs/BUSINESS_RULES.md`, `docs/API_CONTRACTS.md`, `docs/DEVELOPMENT_ROADMAP.md`, `docs/DEVELOPMENT_PROGRESS.md`, `docs/DECISION_LOG.md`, `docs/TESTING_CHECKLIST.md`. The outlines that follow record the intended content of those documents and remain valid as their scope description.

## 19.1 `AGENTS.md`

**Purpose:** Persistent engineering instructions for future development sessions.

Proposed contents:

1. Project identity and ownership.
2. Approved technology stack.
3. Existing frontend preservation requirements.
4. Local-first hybrid operation.
5. Branch-aware database requirements.
6. Mandatory transaction boundaries.
7. Stock ledger invariants.
8. Pricing and GST authority.
9. Loyalty transaction requirements.
10. Dynamic RBAC requirements.
11. Transactional outbox rules.
12. Prohibited MVP features.
13. Dependency approval policy.
14. Migration approval policy.
15. Testing requirements.
16. Documentation maintenance rules.
17. Git and deployment restrictions.

Important proposed engineering rules:

- Never use browser localStorage as the authoritative operational database.
- Never deduct stock on cart addition or hold.
- Never award loyalty points outside the authoritative transaction.
- Never depend on cloud availability for local checkout.
- Never implement customer receivables as part of the MVP.
- Never hardcode business roles.
- Never introduce batch or multi-branch workflows without approval.
- Preserve existing Yaazhi branding and Bootstrap components.

---

## 19.2 `docs/PROJECT_ARCHITECTURE_REVIEW.md`

**Purpose:** Explain how the existing prototype transitions into the approved ERP architecture.

Proposed contents:

- Phase 00 baseline.
- Confirmed requirements.
- Superseded assumptions.
- Current architecture limitations.
- Hybrid architecture evaluation.
- Branch-aware foundation.
- Future extensibility assessment.
- Technology suitability.
- Architectural risks.
- Alternatives and trade-offs.
- Outstanding approval decisions.
- Recommended implementation sequence.

---

## 19.3 `docs/ARCHITECTURE.md`

**Purpose:** Authoritative system architecture reference.

Proposed contents:

- System context diagram.
- Local deployment topology.
- Cloud deployment topology.
- Module boundaries.
- Application runtime responsibilities.
- Local source-of-truth rules.
- Internet outage operation.
- Server and LAN failure behaviour.
- Authentication architecture.
- Inventory architecture.
- Pricing and tax engine.
- Loyalty architecture.
- Transactional outbox design.
- Synchronization security.
- Initial synchronization.
- Reconciliation and recovery.
- Backup architecture.
- Future multi-branch and batch extensions.

---

## 19.4 `docs/DATABASE_DESIGN.md`

**Purpose:** Database design specification before Prisma implementation.

Proposed contents:

- Proposed entity-relationship diagrams.
- Model inventory.
- Primary and foreign keys.
- UUID strategy.
- Branch scope.
- Decimal precision.
- Timestamp and business-date policy.
- Unique constraints and indexes.
- Stock ledger invariants.
- Inventory valuation design.
- Invoice numbering.
- Sales and purchase snapshots.
- Loyalty accounts and ledger.
- Dynamic roles and permissions.
- Idempotency records.
- Outbox and checkpoint tables.
- Cloud reporting projections.
- Audit history.
- Correction and reversal strategy.
- Future batch migration strategy.
- Future branch expansion strategy.

---

## 19.5 `docs/BUSINESS_RULES.md`

**Purpose:** Central business rule catalogue.

Each rule should have a stable identifier and approval status.

Example identifiers:

| Rule ID | Business rule |
|---|---|
| `INV-001` | Stock deduction occurs only on completed sale |
| `INV-002` | Held bills do not affect stock |
| `INV-003` | Stock balance reconciles with movement ledger |
| `INV-004` | Damaged customer returns do not increase sellable stock |
| `POS-001` | Duplicate checkout is prevented |
| `POS-002` | Pricing is server-authoritative |
| `GST-001` | Both inclusive and exclusive GST are supported |
| `RET-001` | Return quantity cannot exceed remaining eligible quantity |
| `RET-002` | Refund is limited to approved remaining value |
| `LOY-001` | Loyalty points are awarded on eligible completed sales |
| `LOY-002` | Concurrent over-redemption is prevented |
| `LOY-003` | Loyalty changes participate in the sale or return transaction |
| `CRM-001` | Customer credit sales are excluded |
| `RBAC-001` | Business actions require backend permission validation |
| `RBAC-002` | Last authorized administrator is protected |
| `SYNC-001` | Cloud unavailability must not prevent local billing |
| `SYNC-002` | Required business events commit with business records |
| `BR-001` | Operational data is branch-aware |

Additional sections should cover calculation examples, exceptions, policy versions and unresolved business decisions.

---

## 19.6 `docs/API_CONTRACTS.md`

**Purpose:** Frontend/backend integration agreement.

Proposed contents:

- API conventions.
- Session authentication.
- Permission requirements.
- Branch-context resolution.
- Request and response formats.
- Monetary and quantity serialization.
- Error codes.
- Validation rules.
- Pagination.
- Idempotency requirements.
- Checkout contract.
- Pricing quotation contract.
- Loyalty contract.
- Inventory mutation contracts.
- Refund and exchange contracts.
- Synchronization event envelopes.
- Cloud acknowledgements.
- Checkpoint contracts.
- API versioning.
- Compatibility policy.

---

## 19.7 `docs/DEVELOPMENT_ROADMAP.md`

**Purpose:** Dependency-aware implementation and release plan.

Proposed contents:

- Phase 00 audit status.
- Phase 00A architecture revision.
- Phases 01–17.
- Dependencies.
- Scope and exclusions.
- Acceptance criteria.
- Risks.
- Testing checkpoints.
- Approval gates.
- Deployment readiness criteria.
- Future extension backlog.

---

## 19.8 `docs/DECISION_LOG.md`

**Purpose:** Record confirmed requirements separately from technical recommendations.

Proposed initial entries:

| Decision ID | Decision | Status |
|---|---|---|
| `ADR-001` | Single-store MVP | Confirmed |
| `ADR-002` | Hybrid local/cloud deployment | Confirmed |
| `ADR-003` | Internet-independent LAN billing | Confirmed |
| `ADR-004` | Local PostgreSQL operational authority | Proposed |
| `ADR-005` | Transactional outbox synchronization | Required design |
| `ADR-006` | Initial one-way cloud synchronization | Proposed |
| `ADR-007` | Read-only cloud reporting | Proposed |
| `ADR-008` | Quantity-only MVP inventory | Confirmed |
| `ADR-009` | Weighted-average valuation | Pending approval |
| `ADR-010` | GST-inclusive and exclusive product pricing | Confirmed |
| `ADR-011` | Customer credit exclusion | Confirmed |
| `ADR-012` | Mandatory customer loyalty | Confirmed |
| `ADR-013` | Dynamic custom RBAC | Confirmed |
| `ADR-014` | Branch-aware database foundation | Confirmed |
| `ADR-015` | UUID-based record identifiers | Required design |
| `ADR-016` | Future batch allocation extension | Future |
| `ADR-017` | Independent terminal offline billing | Pending |
| `ADR-018` | PostgreSQL-backed synchronization worker | Proposed |
| `ADR-019` | Modular monolith architecture | Proposed |
| `ADR-020` | Backup and recovery objectives | Pending |

Each decision should document the context, rationale, consequences, approval authority and date.

---

## 19.9 `docs/TESTING_CHECKLIST.md`

**Purpose:** Maintain a release-oriented validation catalogue.

Proposed test categories:

- Authentication.
- Dynamic role and permission enforcement.
- Last-administrator protection.
- Product and barcode uniqueness.
- Scanner input.
- Purchase posting.
- Supplier payments.
- Inventory reconciliation.
- Weighted-average valuation.
- Inclusive and exclusive GST.
- Fixed and percentage discounts.
- Concurrent sales.
- Duplicate checkout.
- Held bills.
- Receipt printing.
- Returns and exchanges.
- Loyalty earning and redemption.
- Loyalty reversals.
- Concurrent over-redemption.
- Internet outages.
- Cloud API failures.
- Synchronization idempotency.
- Out-of-order events.
- Lost acknowledgements.
- Initial synchronization.
- Failed-event recovery.
- Backup restoration.
- Local server failure.
- LAN failure.
- Database restart.
- Hybrid deployment.

---

# 20. Mandatory Architectural Testing Scenarios

The following tests should become release-blocking acceptance criteria when their corresponding features are implemented.

| Test ID | Scenario | Expected result |
|---|---|---|
| `TX-001` | Sale fails after inventory mutation | All database changes roll back |
| `TX-002` | Outbox insert fails during checkout | Entire checkout rolls back safely |
| `TX-003` | Same checkout request submitted twice | One completed invoice |
| `INV-001` | Two counters sell the last unit | Exactly one succeeds |
| `INV-002` | Bill placed on hold | Stock unchanged |
| `INV-003` | Purchase return exceeds available quantity | Rejected |
| `INV-004` | Damaged customer return | Sellable stock unchanged |
| `INV-005` | Ledger reconciliation | Ledger sum equals stock balance |
| `GST-001` | Mixed GST modes | Approved totals reproduced |
| `GST-002` | Percentage discount | Quote, checkout and receipt agree |
| `GST-003` | Partial refund after bill discount | Original allocated discount respected |
| `LOY-001` | Double checkout submission | Points awarded once |
| `LOY-002` | Concurrent redemption | Over-redemption prevented |
| `LOY-003` | Return after points earning | Approved reversal applied |
| `LOY-004` | Failed sale with redemption | No permanent points deduction |
| `RBAC-001` | Cashier calls restricted endpoint directly | Access denied |
| `RBAC-002` | Last administrator removal attempted | Rejected |
| `OFF-001` | Internet disconnected before login | Local login succeeds |
| `OFF-002` | Internet loss during checkout | Local cash sale completes |
| `SYNC-001` | Cloud unavailable for extended period | Events remain durable |
| `SYNC-002` | Cloud commits but acknowledgement is lost | Retry creates no duplicate |
| `SYNC-003` | Missing sequence detected | Checkpoint does not skip missing event |
| `SYNC-004` | Synchronization worker crashes | Unfinished deliveries recover |
| `SYNC-005` | Initial snapshot during active billing | No committed sales lost |
| `DR-001` | Restore from validated backup | Operational invariants verified |
| `DR-002` | Cloud ahead of restored server | Controlled reconciliation required |
| `LAN-001` | Counter loses LAN after checkout request | Transaction outcome resolved safely |
| `LAN-002` | Local server becomes unavailable | No false sale confirmation |

These are proposed test cases. None have been executed as part of Phase 00A.

---

# 21. Outstanding Decisions Requiring Approval

The revised architecture resolves the principal scope questions. The following decisions remain open.

## 21.1 Priority A — Foundation decisions

These should be resolved before finalizing the database and operational architecture.

| ID | Decision | Recommendation |
|---|---|---|
| `D-01` | Authoritative operational system | Local PostgreSQL |
| `D-02` | Initial cloud synchronization direction | One-way local → cloud |
| `D-03` | Cloud business access | Read-only reporting and monitoring |
| `D-04` | Independent terminal offline billing | Explicitly confirm required, deferred or excluded |
| `D-05` | Inventory valuation | Moving weighted-average cost |
| `D-06` | Negative inventory | Reject stock-reducing operations that would create negative balances |
| `D-07` | Timezone | Confirm `Asia/Kolkata` |
| `D-08` | Invoice numbering | Branch-aware financial-year sequence |
| `D-09` | Local authentication | Locally managed revocable sessions |
| `D-10` | Posted document corrections | Audited reversal and replacement |
| `D-11` | Product barcode mapping | Support multiple unique barcodes per product |
| `D-12` | Local server identity | One authorized active operational server per MVP branch |

## 21.2 Priority B — Pricing and accounting decisions

| Decision | Status |
|---|---|
| Applicable GST rates and tax classifications | Pending |
| CGST, SGST and IGST determination | Pending |
| GST treatment of line discounts | Pending |
| GST treatment of bill discounts | Pending |
| Loyalty redemption tax treatment | Pending |
| Invoice rounding precision and method | Pending |
| Purchase cost treatment of GST | Pending |
| Freight and additional charge allocation | Pending |
| Purchase return valuation | Pending |
| Damaged-return accounting | Pending |
| Supplier advance and excess-payment policy | Pending |
| Cash refund versus original tender rules | Pending |
| Electronic payment handling during outages | Pending |

Tax and statutory invoice policies should be confirmed against the store's applicable accounting and GST requirements.

## 21.3 Priority C — Loyalty decisions

The loyalty mechanism is confirmed, but its commercial configuration remains open.

The project owner should confirm:

1. How much eligible spending earns one point?
2. What monetary value does one point represent?
3. Is there a minimum purchase requirement?
4. Is there a minimum redemption balance?
5. What is the maximum redemption per invoice?
6. Can a customer pay the entire invoice using points?
7. Do points expire?
8. Are points earned on discounted purchases?
9. Are points earned on amounts settled through loyalty redemption?
10. Is earning calculated before or after GST?
11. How are insufficient-balance return reversals handled?
12. Is customer verification required before redemption?
13. Who may manually adjust points?

## 21.4 Priority D — Infrastructure and recovery decisions

| Decision | Required confirmation |
|---|---|
| Local server hardware | Dedicated server, mini PC or existing computer |
| Local server operating system | Linux or another approved environment |
| Expected billing counters | Peak simultaneous active counters |
| Daily invoice volume | Expected regular and peak volume |
| Longest expected internet outage | Synchronization storage requirements |
| Cloud provider | Hosting and database provider |
| Cloud reporting freshness | Acceptable synchronization delay |
| Backup frequency | Recovery-point target |
| Maximum store downtime | Recovery-time target |
| Standby server | Required or deferred |
| UPS capacity | Supported runtime |
| Cloud data scope | Required customer, financial and staff information |
| Backup retention | Operational and statutory retention requirements |

---

# 22. Final Architectural Recommendation

I recommend the following architecture as the Phase 00A approval baseline.

| Architecture area | Recommended direction |
|---|---|
| Application architecture | NestJS modular monolith |
| Frontend | Existing React, TypeScript and Bootstrap application |
| Operational database | Local PostgreSQL |
| ORM | Existing Prisma stack |
| Deployment | Hybrid local and cloud |
| Billing operation | Internet-independent LAN billing |
| Independent terminal operation | Pending explicit decision |
| Cloud purpose | Read-only reporting and monitoring |
| Synchronization | PostgreSQL transactional outbox |
| Delivery semantics | At-least-once delivery with idempotent processing |
| Inventory | Branch-specific product quantities |
| Inventory history | Immutable typed stock ledger |
| Inventory valuation | Weighted-average costing, subject to approval |
| Pricing | Server-authoritative calculation engine |
| GST | Inclusive and exclusive per product |
| Customer management | CRM and loyalty, without customer credit |
| Loyalty | Configurable transactional points ledger |
| Authorization | Dynamic database-driven RBAC |
| Branch support | One active branch with branch-aware foundation |
| Batch tracking | Future allocation extension |
| Business document correction | Audited compensating transactions |
| Backup | Independent encrypted backup and tested restoration |
| External message queues | Unnecessary for current scope |

This approach addresses Yaazhi's immediate supermarket operations while avoiding the cost of implementing a full distributed multi-branch ERP prematurely.

---

## Phase 00A Completion Status

| Activity | Status |
|---|---|
| Confirmed requirements incorporated | ✅ Completed |
| Previous architectural assumptions revised | ✅ Completed |
| Hybrid architecture evaluated | ✅ Completed |
| Internet-independent billing defined | ✅ Completed |
| Terminal offline scope distinguished | ✅ Completed |
| Transactional outbox architecture designed | ✅ Completed |
| Branch-aware database foundation proposed | ✅ Completed |
| Inventory scope revised | ✅ Completed |
| Future batch extension designed | ✅ Completed |
| Weighted-average valuation evaluated | ✅ Completed |
| Pricing and GST architecture proposed | ✅ Completed |
| Loyalty architecture proposed | ✅ Completed |
| Dynamic RBAC architecture proposed | ✅ Completed |
| Backup and recovery strategy proposed | ✅ Completed |
| Revised development roadmap prepared | ✅ Completed |
| Nine documentation files planned | ✅ Completed |
| Pending business decisions identified | ✅ Completed |
| Documentation files written | ✅ Completed (Phase 00A finalization, 18 December 2026) |
| Application implementation | ⏸ Not started — Phase 00B requires explicit approval |
| Prisma schema modifications | ⏸ Not started |
| Database migrations | ⏸ Not executed |
| Infrastructure provisioning | ⏸ Not started |

**Phase 00A is complete and approved (architecture version 1.0).** The permanent engineering documentation set now exists in this repository. Application implementation, Prisma schema changes, migrations and infrastructure provisioning remain unauthorized until the project owner explicitly approves Phase 00B.

The next recommended action is to review [`DEVELOPMENT_PROGRESS.md`](DEVELOPMENT_PROGRESS.md) and approve **Phase 00B — Critical prototype stabilization** per [`DEVELOPMENT_ROADMAP.md`](DEVELOPMENT_ROADMAP.md). Implementation of Phase 01 begins only after Phase 00B passes its approval gate and the pending business policies assigned to Phase 01 are resolved.

## Phase 00B Part C Amendment — Optional POS Billing & Barcode Configuration (approved requirement, implemented 18 December 2026)

This amendment records an approved requirement delivered in Phase 00B Part C. It introduces **no change** to topology, stack, migration scope or financial/inventory invariants:

- **POS Billing is an optional store feature, default OFF**, centrally configurable. When disabled the system hides POS surfaces, blocks direct route access and blocks creation of new POS sales/returns/exchanges, while read-only invoice history, held bills, stock, payments and all non-POS workflows remain available. Manual stock-out is never a sales invoice.
- **Product barcodes are optional by default.** A barcode-required policy may be enabled per store; POS then flags and blocks products without a non-empty barcode. Barcodes are never invented, blank barcodes never duplicate-error, and product, purchase and inventory workflows never require a barcode. Stock movements reference Product IDs, never barcodes; `Product` ↔ `ProductBarcode` is 0..*.
- **Active checkout protection:** the POS cart is preserved across navigation and reload and must be completed, held or explicitly cleared before POS can be disabled — data is never silently discarded.
- **Backend enforcement pending:** before production, store feature configuration must become an authorized, audited, synchronized backend setting (`StoreSettings`, defaults off). The prototype uses a centralized localStorage feature config (`yaazhi_feature_config_v1`) with both flags defaulting to false.

Recorded as ADR-018 in [`DECISION_LOG.md`](DECISION_LOG.md); rules in [`BUSINESS_RULES.md`](BUSINESS_RULES.md) §13; future endpoint in [`API_CONTRACTS.md`](API_CONTRACTS.md).
