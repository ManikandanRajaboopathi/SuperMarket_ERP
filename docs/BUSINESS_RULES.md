# BUSINESS_RULES.md — Yaazhi Super Store ERP

**Architecture version:** 1.0 · **Approved:** 18 December 2026 · **Branch:** `mani`
**Status:** Approved invariants; business **policies** marked pending are NOT decided.

Companion: [`ARCHITECTURE.md`](ARCHITECTURE.md) · [`DATABASE_DESIGN.md`](DATABASE_DESIGN.md) · [`API_CONTRACTS.md`](API_CONTRACTS.md) · [`DECISION_LOG.md`](DECISION_LOG.md)

Legend: ✅ approved rule · ⏳ pending policy (phase assigned) · deferred (excluded from MVP).

Rules marked ✅ are enforced in **DB + backend** (never UI-only) and tested per [`TESTING_CHECKLIST.md`](TESTING_CHECKLIST.md).

---

## 1. Stock & inventory (✅ unless noted)

1. ✅ Stock is deducted only on **confirmed, committed sales** — never on cart add or hold.
2. ✅ Negative stock is **prohibited**; stock-reducing operations **fail** (no clamping).
3. ✅ `StockBalance == Σ StockMovement` per branch+product, always (tested invariant).
4. ✅ Every stock change writes a typed `StockMovement` row **in the same transaction**.
5. ✅ Valuation: **moving weighted-average (MWA)**; unit cost `NUMERIC(18,6)`.
6. ✅ Damaged/expired returns do **not** increase sellable stock (movement type `DAMAGED_RETURN` or no restock).
7. ✅ Product-level quantity tracking in MVP. Batch/expiry: deferred (migration + policy required later).
8. ⏳ Adjustment/`OPENING` stock requires permission and writes an audit entry (policy detail Phase 04).

## 2. Sales / checkout (✅ unless noted)

1. ✅ One checkout request = **one invoice, one stock deduction, one loyalty award** (idempotency key + request fingerprint).
2. ✅ Totals computed by the **server-authoritative pricing engine**; cart displays are provisional.
3. ✅ Invoice numbers: branch-aware **financial-year sequences allocated transactionally** — never array length or timestamps.
4. ✅ Posted invoices are immutable; corrections via **authorized reversal + replacement** (never destructive edit).
5. ✅ Offline checkout never depends on cloud/network.
6. ⏳ Discount eligibility, stacking and rounding rules — **pending** (Phase 03 gate).
7. ⏳ GST-inclusive vs exclusive display per product/transaction — both supported ✅; default mode & rounding **pending** (Phase 03/08).
8. ⏳ Tender acceptance when electronic payment is unverified (outage) — **pending** (Phase 09 gate).

## 3. Returns & refunds (✅ unless noted)

1. ✅ Return quantity cap: `≤ original invoice qty − prior returned qty` per line.
2. ✅ Refund cap: `≤ eligible return value` (tax/discount treatment per policy).
3. ✅ Return condition recorded (`SELLABLE|DAMAGED|EXPIRED`); only sellable restocks.
4. ✅ Returns reference the original invoice; historical snapshots preserved.
5. ⏳ Refund tender rules (cash vs original tender vs mixed) — **pending** (Phase 09).
6. ⏳ Restocking valuation for damaged returns (write-off accounting) — **pending** (Phase 09).

## 4. Purchasing & suppliers (✅ unless noted)

1. ✅ Supplier payables and payment allocations in scope; allocation balance never negative.
2. ✅ Purchase receipts immutable once posted; corrections via reversal/replacement.
3. ✅ Historical snapshots (HSN, tax rate, supplier GSTIN) stored on receipt lines.
4. ⏳ Purchase cost basis, GST treatment, freight allocation — **pending** (Phase 05).
5. ⏳ Supplier advance / over-payment handling — **pending** (Phase 05).
6. ⏳ Purchase-return valuation — **pending** (Phase 05).

## 5. Customers & loyalty

1. ✅ Customer credit sales, receivables, collections: **excluded** (deferred).
2. ✅ Loyalty points mandatory in MVP: earn on sale, redeem at checkout, reverse on return (mechanism ✅).
3. ✅ Loyalty commits **inside** the sale/return transaction; concurrent over-redemption impossible; balance non-negative.
4. ⏳ Earning rate, redemption value/limits, expiry policy, treatment on returns, insufficient-points reversal — **pending** (Phase 07 gate).

## 6. Auth & RBAC (✅ unless noted)

1. ✅ Dynamic, database-driven roles/permissions — no hardcoded business roles.
2. ✅ Every protected endpoint enforces permissions **server-side**; frontend hiding is cosmetic.
3. ✅ Block removal of the last effective administrator (transactional check).
4. ✅ Sessions locally managed, revocable, functional without internet.
5. ⏳ Session duration/refresh policy — **pending** (Phase 02).

## 7. Numbering, time & documents (✅)

1. ✅ Branch-aware, financial-year document numbering for invoices, returns, purchase receipts (allocated transactionally).
2. ✅ Business timezone `Asia/Kolkata`; financial year boundary per statutory convention (FY definition confirmed with GST policy, Phase 03).
3. ✅ Posted financial documents corrected only via reversal + replacement; audited.

## 8. Synchronization (✅ unless noted)

1. ✅ Transactional outbox: business record + `OutboxEvent` commit atomically; rollback loses both.
2. ✅ At-least-once delivery; cloud processing idempotent; ordered `branchId+serverId+streamEpoch+sequenceNumber`.
3. ✅ Checkpoints never skip gaps; retries with backoff; failed events visible.
4. ✅ One-way local→cloud only; cloud is read-only reporting.
5. ✅ Cloud unavailability never blocks a local transaction.
6. ✅ External network calls never run inside long-running operational DB transactions.
7. ⏳ Cloud reporting data scope & freshness targets — **pending** (Phase 12).

## 9. Backup & recovery (✅ unless noted)

1. ✅ Independent encrypted backups; **tested restore**; sync ≠ backup.
2. ✅ Recovery procedures must handle: restored invoice sequences, sync checkpoints, transactions missing from a restored DB (documented Phase 14; basic dev verification Phase 01).
3. ⏳ Retention, RPO, RTO, off-site policy — **pending** (Phase 14).

## 10. Offline & payments (✅ unless noted)

1. ✅ Essential assets local (bundles, fonts, icons, Bootstrap, images, barcode gen, receipt printing) — no CDN.
2. ✅ External AI/cloud/e-payment verification optional, never required for billing.
3. ✅ Payment **recording** ≠ **verification**; never auto-mark `VERIFIED` while offline.
4. ⏳ Which tenders may be accepted unverified; settlement/reconciliation flow — **pending** (Phase 09).

## 11. Explicitly excluded (deferred, do not implement)

Customer credit/receivables · independent terminal offline billing · batch/expiry enforcement · multi-branch transfers · cross-branch loyalty · cloud-authoritative writes · destructive edits of posted documents.

## 12. Pending policy register

| Policy | Assign phase | Gate |
|---|---|---|
| GST/statutory invoice requirements, FY definition, HSN/tax categories | 03 (confirm), 08 (apply) | Phase 03 gate |
| Discount eligibility/stacking/rounding | 03 | Phase 03 gate |
| Default pricing mode + invoice rounding | 08 | Phase 08 gate |
| Loyalty earn/redeem/expiry/return/reversal economics | 07 | Phase 07 gate |
| Purchase cost/GST/freight/advance/return valuation | 05 | Phase 05 gate |
| Refund tender rules, unverified e-payment acceptance, damaged-return accounting | 09 | Phase 09 gate |
| Session duration/refresh | 02 | Phase 02 gate |
| Counter count/volume, server hardware/OS, client hardware, terminal count, daily billing volume | deferred (ADR-022) | before production sizing/deployment — **does not block Phase 01A** |
| Cloud provider, sync scope/freshness | 11–12 | Phase 11/12 gate |
| Backup retention/RPO/RTO | 14 | Phase 14 gate |

No pending policy may be silently assumed in code — see [`DECISION_LOG.md`](DECISION_LOG.md).

## 13. Feature configuration — optional POS billing & product barcode (✅ prototype implemented; backend enforcement pending)

1. POS Billing is optional and **disabled by default**. When disabled: POS nav and checkout surfaces are hidden, direct route access is blocked, and creation of new POS sales, returns and exchanges is blocked; read-only invoices, held bills, history, stock, payments, reports and all non-POS workflows remain fully available.
2. Manual stock-out (inventory adjustment) is never a sales invoice and never creates invoice, payment or loyalty effects.
3. Product barcodes are **optional by default**: blank barcodes are valid, never duplicate-error, and accepted by CSV import. When barcode-required mode is enabled, POS flags and blocks products without a non-empty barcode (add disabled) — barcodes are never invented and products are never modified to comply. Products page shows the noncompliant count.
4. Feature changes save immediately, persist across reloads, propagate to all open views without manual refresh, and never overwrite unrelated settings.
5. An active POS checkout is never silently discarded: the cart survives navigation and reload; POS cannot be disabled while an active checkout exists until it is completed, held or explicitly cleared.
6. Feature availability is independent of user permissions; permissions still govern what users may do wherever permission-gated endpoints exist.
7. Stock movements and operational records reference **Product IDs, never barcodes**. SKU is a unique operational identifier; Product ID is canonical; `Product` ↔ `ProductBarcode` is 0..*.
8. Prototype enforcement (frontend `featureConfigService`, `yaazhi_feature_config_v1`) is temporary. A **minimal `StoreSettings` row** (both flags default `false`) is part of the Phase 01 foundation schema (ADR-019). Before production, backend `StoreSettings` must enforce these rules server-side: authorized changes, audit logging, sync to cloud, defaults off — see [`API_CONTRACTS.md`](API_CONTRACTS.md) settings section and ADR-018/ADR-019.
