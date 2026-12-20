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

---

## Change history

| Date | Change |
|---|---|
| 18 Dec 2026 | ADR-001…017 created with architecture v1.0 approval (Phase 00A). |
| 18 Dec 2026 | ADR-018 added — Phase 00B Part C, optional POS billing & product barcode feature flags. |
