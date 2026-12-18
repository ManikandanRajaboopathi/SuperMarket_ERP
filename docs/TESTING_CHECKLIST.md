# TESTING_CHECKLIST.md — Yaazhi Super Store ERP

**Architecture version:** 1.0 · **Approved:** 18 December 2026 · **Branch:** `mani`
**Status:** Test **plan** initialized — all automated tests `NOT RUN` until their phase creates them.

Companion: [`DEVELOPMENT_ROADMAP.md`](DEVELOPMENT_ROADMAP.md) · [`BUSINESS_RULES.md`](BUSINESS_RULES.md) · [`DEVELOPMENT_PROGRESS.md`](DEVELOPMENT_PROGRESS.md)

Rules: testing starts Phase 01 and continues every phase — never first-test at final integration. Transaction/concurrency behaviour runs against **real PostgreSQL**, not mocks. New test dependencies need approval before install. **Never mark an unexecuted test as passed.** Statuses: `NOT RUN` · `PASS` · `FAIL` · `BLOCKED`.

---

## 1. Global test infrastructure (Phase 01)

| # | Item | Status |
|---|---|---|
| 1.1 | Unit test harness configured (framework choice approved before install) | NOT RUN |
| 1.2 | Integration harness against disposable real PostgreSQL | NOT RUN |
| 1.3 | CI-like single command runs full suite | NOT RUN |
| 1.4 | Safe dev seed factory (clearly non-production) | NOT RUN |
| 1.5 | Backup → restore drill script + recorded run | NOT RUN |
| 1.6 | Sync PoC suite: outbox atomicity, rollback loses both, duplicate delivery, lost-ack recovery, gap-free ordered checkpoints, offline local ops | NOT RUN |

## 2. By phase

### Phase 00B — Prototype stabilization
- 2.0.1 Stock storage-key mismatch fixed and verified · NOT RUN
- 2.0.2 Discount percent-vs-flat classified & handled · NOT RUN
- 2.0.3 Tender enum drift (`'Cash'`/`'CASH'`) classified · NOT RUN
- 2.0.4 Walk-in id mismatch classified · NOT RUN
- 2.0.5 Duplicate-checkout risk classified (fixed in 08) · NOT RUN
- 2.0.6 Orphan demo seeds removed/marked · NOT RUN
- 2.0.7 Excluded features hidden (batch/expiry, transfer, credit fields) · NOT RUN
- 2.0.8 Production build green after triage · NOT RUN

### Phase 02 — Auth & RBAC
- Login success/failure; logout revokes session · NOT RUN
- Session works with internet disabled · NOT RUN
- Missing permission → 403 server-side (every protected endpoint) · NOT RUN
- Last-admin removal blocked transactionally (concurrent attempt) · NOT RUN
- Role/permission edits audited · NOT RUN
- Concurrent role updates (optimistic concurrency) · NOT RUN

### Phase 03 — Products
- Duplicate barcode rejected (global unique) · NOT RUN
- Duplicate SKU per branch rejected · NOT RUN
- Multiple barcodes per product allowed · NOT RUN
- Price effective-dating (from/to windows) · NOT RUN
- DTO validation on all inputs · NOT RUN

### Phase 04 — Inventory
- Negative stock attempt fails — **no clamping** · NOT RUN
- `StockBalance == Σ StockMovement` after mixed ops · NOT RUN
- Movement row + balance update atomic (rollback test) · NOT RUN
- Concurrent deductions: no oversell (real PG race test) · NOT RUN
- MWA cost correctness across receipts at different costs · NOT RUN
- Adjustment requires permission + writes audit · NOT RUN

### Phase 05 — Purchases
- Receipt posting: sequence + stock + payable in one txn · NOT RUN
- Reversal restores stock/payable correctly · NOT RUN
- Payment allocation never makes payable negative (concurrent) · NOT RUN
- Historical snapshots (HSN/rate/GSTIN) immutable after edit · NOT RUN
- Sequence uniqueness under concurrency · NOT RUN

### Phase 06 — Customers
- Validation & search · NOT RUN
- No credit/receivables fields present in API/UI · NOT RUN

### Phase 07 — Loyalty
- Earn/redeem/reverse ledger correctness · NOT RUN
- Balance never negative (boundary + concurrent redeem) · NOT RUN
- Redeem commits inside sale transaction (atomicity) · NOT RUN
- Concurrent over-redemption impossible (race test) · NOT RUN
- Idempotent loyalty award on checkout replay · NOT RUN

### Phase 08 — POS checkout
- Server-authoritative totals vs provisional cart · NOT RUN
- Same `Idempotency-Key` + same fingerprint → single invoice (replay) · NOT RUN
- Same key + different fingerprint → 409 mismatch · NOT RUN
- Concurrent identical checkouts → exactly one invoice/stock deduction/loyalty award · NOT RUN
- Stock deducted once, only on commit; cart/hold never deducts · NOT RUN
- Invoice number uniqueness per branch+FY under concurrency · NOT RUN
- Posted invoice immutable (no update path) · NOT RUN
- Offline checkout with zero internet · NOT RUN
- Reversal + replacement flow audited · NOT RUN

### Phase 09 — Returns
- Qty cap: original − prior returns (boundary, concurrent double-return) · NOT RUN
- Refund ≤ eligible value · NOT RUN
- Damaged/expired returns do not increase sellable stock · NOT RUN
- Refund tender rules per resolved policy · NOT RUN
- Unverified e-payment never auto-`VERIFIED` offline · NOT RUN
- Return/reversal idempotency · NOT RUN

### Phase 10 — Reports
- Report totals reconcile with source documents · NOT RUN
- Read-only (no mutations via report endpoints) · NOT RUN
- Works offline · NOT RUN

### Phase 11 — Sync
- Business record + outbox atomic (rollback loses both) · NOT RUN
- At-least-once: duplicate upload processed idempotently · NOT RUN
- Lost acknowledgement → redelivery without gap · NOT RUN
- Checkpoint never skips sequence gaps · NOT RUN
- Backoff retry; failed events visible + retryable (audited) · NOT RUN
- Cloud outage: local checkout unaffected · NOT RUN
- Restore with missing transactions handled per runbook · NOT RUN

### Phase 12 — Cloud reporting
- Duplicate event ingestion idempotent · NOT RUN
- Projections match local source docs · NOT RUN
- Cloud strictly read-only (no operational write path) · NOT RUN

### Phase 13 — Outage & failure
- Full offline suite (billing, auth, inventory, loyalty) · NOT RUN
- Bundle audit: zero runtime CDN/external requests · NOT RUN
- Payment `RECORDED` not `VERIFIED` during outage · NOT RUN
- Sync failure never surfaces on checkout path · NOT RUN

### Phase 14 — Backup/DR
- Timed restore drill meets recorded RPO/RTO (once set) · NOT RUN
- Post-restore invariants: balances, sequences, checkpoints · NOT RUN
- Missing-transaction recovery scenario · NOT RUN
- Backup encrypted; restore documented · NOT RUN

### Phase 15 — Server/LAN failure
- Server restart mid-transaction: no corruption · NOT RUN
- Counter connection-loss UX (no independent terminal DB) · NOT RUN
- Recovery playbook executed · NOT RUN

### Phase 16 — Hardening
- Full regression suite green · NOT RUN
- Security: authn/authz matrix, input validation, secrets scan, audit coverage · NOT RUN
- Load smoke: checkout at expected counter concurrency · NOT RUN
- Zero known severity-1/2 defects · NOT RUN

### Phase 17 — Deployment
- Production smoke: sale, return, loyalty, sync, backup · NOT RUN
- Rollback plan rehearsed · NOT RUN
- One-week operating verification · NOT RUN

## 3. Business-rule traceability

| Rule (BUSINESS_RULES.md) | First tested in |
|---|---|
| §1.1–1.4 stock deduction/ledger/non-negative | Phase 04 |
| §1.5 MWA valuation | Phase 04 |
| §2.1–2.3 idempotent checkout, server totals, FY sequence | Phase 08 |
| §2.4 posted docs immutable (reversal) | Phase 08 |
| §3.1–3.3 return/refund caps, condition restock | Phase 09 |
| §4.x payables & snapshots | Phase 05 |
| §5.3 loyalty atomicity/non-negative | Phase 07/08 |
| §6.x RBAC/offline sessions | Phase 02 |
| §8.x sync invariants | Phase 01 PoC → Phase 11 |
| §9.x backup ≠ backup-substitute, restore drills | Phase 01 → Phase 14 |
| §10.x offline assets, recording ≠ verification | Phase 13 (assets) / Phase 09 (payments) |

## 4. Sign-off

| Gate | Evidence | Date |
|---|---|---|
| Phase 00 builds | `npm ci` + builds exit 0 | 18 Dec 2026 |
| Phase 00A docs verification | link/consistency checks | 18 Dec 2026 |
| Phase 01+ suites | to be recorded per phase in DEVELOPMENT_PROGRESS.md | — |
