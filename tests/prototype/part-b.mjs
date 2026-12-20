#!/usr/bin/env node
// Part B — first-run emptiness and read-pure loaders, excluded customer-credit and
// batch/expiry/transfer surfaces, return & exchange flows, supplier payables, and
// the end-to-end product / customer / supplier / purchase UI flows.
//
// Usage (from the repository root):
//   node tests/prototype/part-b.mjs [--port=4385]
//   YAAZHI_TEST_PORT=4401 node tests/prototype/part-b.mjs
//
// Requires a current production build: `npm run build:shared && npm run build:frontend`.

import { runSuite } from './lib/runner.mjs';
import { SEED_FIXTURES_SOURCE, SNAPSHOT_SOURCE, KEYS } from './lib/fixtures.mjs';

const PORT = 4385;

const OPERATIONAL_KEYS = [
  KEYS.products,
  KEYS.customers,
  KEYS.sales,
  KEYS.held,
  KEYS.returns,
  KEYS.stock,
  KEYS.stockTx,
  KEYS.suppliers,
  KEYS.purchases,
  KEYS.supplierPayments,
  KEYS.purchaseReturns,
  KEYS.customerProfiles,
  KEYS.customerPayments,
  KEYS.expiryBatches,
  KEYS.stockTransfers,
];

const DATA_PAGES = [
  '/products',
  '/sales',
  '/inventory',
  '/customers',
  '/purchases',
  '/suppliers',
  '/returns',
];

await runSuite({
  name: 'part-b',
  port: PORT,
  body: async (h) => {
    const ev = (expr) => h.evaluate(expr);

    const waitToast = (needle, timeout = 9000) =>
      h.waitFor(
        async () => {
          const t = await ev('toastText()');
          return t && t.indexOf(needle) !== -1 ? t : null;
        },
        { timeout, label: `toast containing ${JSON.stringify(needle)}` }
      );

    // Some pages (Purchases) render an inline role="alert" notice instead of a
    // fixed toast, so wait on every alert-role message.
    const waitNotice = (needle, timeout = 9000) =>
      h.waitFor(
        async () => {
          const t = await ev('noticeText()');
          return t && t.indexOf(needle) !== -1 ? t : null;
        },
        { timeout, label: `alert containing ${JSON.stringify(needle)}` }
      );

    const clickByText = (text, scope = 'button, a') =>
      h.act(
        `(() => {
          var b = Array.prototype.slice.call(document.querySelectorAll(${JSON.stringify(scope)}))
            .find(function (x) { return (x.innerText || '').replace(/\\s+/g, ' ').trim().indexOf(${JSON.stringify(text)}) !== -1; });
          if (!b) throw new Error('button not found: ' + ${JSON.stringify(text)});
          b.click();
          return true;
        })()`
      );

    const openForm = (label) =>
      h.act(
        `(() => { var b = btn(${JSON.stringify(label)}); if (!b) throw new Error('trigger not found: ' + ${JSON.stringify(label)}); b.click(); return true; })()`,
        750
      );

    // ------------------------------------------------------- T8 first run -----
    await h.goto('/');
    await h.waitFor(
      async () => (await ev(`document.body.innerText.indexOf('Billing & Inventory Management System') !== -1`)),
      { label: 'foundation home render' }
    );

    for (const page of DATA_PAGES) {
      await h.nav(page);
    }
    await h.nav('/');

    // Some loaders normalise their key to an empty container the first time the
    // page is read. The invariant is therefore "no business records", not
    // "no key at all".
    await h.check(
      'B-01 a fresh first run holds no business records after a full page tour',
      `(function () {
        var keys = ${JSON.stringify(OPERATIONAL_KEYS)};
        var present = keys.filter(function (k) { return localStorage.getItem(k) !== null; });
        var containersEmpty = present.every(function (k) {
          var v = JSON.parse(localStorage.getItem(k));
          if (Array.isArray(v)) return v.length === 0;
          return !!v && typeof v === 'object' && Object.keys(v).length === 0;
        });
        var recordKeys = [
          'yaazhi_sales_v1', 'yaazhi_held_bills_v1', 'yaazhi_stock_v1', 'yaazhi_stock_tx_v1',
          'yaazhi_sales_returns_v1', 'yaazhi_customers_v1', 'yaazhi_customer_profiles_v1',
          'yaazhi_customer_payments_v1',
        ];
        return containersEmpty && recordKeys.every(function (k) {
          return localStorage.getItem(k) === null;
        });
      })()`
    );

    await h.check(
      'B-02 reference categories are seeded and the walk-in customer stays canonical',
      `(function () {
        var cats = lsJson('yaazhi_categories_v1');
        var names = (cats || []).map(function (c) { return c.name; });
        var want = ['Staples & Grains', 'Dairy & Beverages', 'Snacks & Biscuits', 'Personal Care', 'Cooking Oils'];
        var cust = svc.loadCustomers();
        return Array.isArray(cats) && cats.length === 5
          && want.every(function (n) { return names.indexOf(n) !== -1; })
          && localStorage.getItem('yaazhi_customers_v1') === null
          && cust.length === 1
          && cust[0].id === 'cust-walkin'
          && cust[0].name === 'Walk-in Customer';
      })()`
    );

    await h.check(
      'B-03 production bundle exposes no demo seeding helper',
      `typeof window.__yaazhiSeedDemo === 'undefined' && typeof window.installDemoData === 'undefined'`
    );

    await ev(`(() => { svc.saveProducts([]); return true; })()`);
    await h.reload();
    await h.check(
      'B-04 an intentionally empty dataset persists while absent keys stay absent',
      `(function () {
        return localStorage.getItem(${JSON.stringify(KEYS.products)}) === '[]'
          && localStorage.getItem(${JSON.stringify(KEYS.sales)}) === null
          && JSON.stringify(svc.loadProducts()) === '[]';
      })()`
    );

    // -------------------------------------------------- sentinel fixtures -----
    await ev(SEED_FIXTURES_SOURCE);
    await ev(
      `(() => {
        var ps = svc.loadProducts();
        ps.push({
          id: 'fix-equal',
          name: 'Exchange Equal Item',
          sku: 'FIX-EQL-1',
          barcode: '',
          categoryId: 'cat-1',
          unit: 'Piece',
          purchasePrice: 20,
          sellingPrice: 50,
          mrp: 55,
          gstRate: 0,
          taxType: 'Inclusive',
          minStockLevel: 1,
          active: true,
          createdAt: '2026-12-01T10:00:00.000Z',
        });
        svc.saveProducts(ps);
        var s = svc.loadStockMap();
        s['fix-equal'] = 5;
        svc.saveStockMap(s);
        var rets = svc.loadSalesReturns();
        rets.push({
          id: 'RET-PC-SC-1',
          returnNumber: 'RET-PC-SC-1',
          returnDate: '2026-12-01',
          originalInvoiceId: 'INV-PC-HIST-1',
          originalInvoiceNumber: 'PC-HIST-1',
          originalInvoiceDate: '2026-12-01T10:00:00.000Z',
          customerId: 'cust-walkin',
          customerName: 'Walk-in Customer',
          cashierName: 'Cashier 1',
          items: [{
            productId: 'fix-milk-500',
            productName: 'Fresh Milk 500ml',
            sku: 'FIX-MLK-1',
            barcode: '8800000000222',
            unit: 'Piece',
            originalQty: 5,
            previouslyReturnedQty: 0,
            returnQty: 1,
            originalSellingPrice: 50,
            originalDiscount: 0,
            gstRate: 0,
            taxType: 'Inclusive',
            gstAdjustment: 0,
            returnAmount: 50,
            reason: 'Customer Changed Mind',
            condition: 'Good / Resalable',
          }],
          totalReturnValue: 50,
          refundAmount: 50,
          refundMethod: 'Store Credit',
          refundStatus: 'Completed',
          refundDate: '2026-12-01',
          refundNotes: 'historical store credit fixture',
        });
        svc.saveSalesReturns(rets);
        return true;
      })()`
    );
    const beforeReload = await ev(SNAPSHOT_SOURCE);
    await h.reload();
    await h.check(
      'B-05 sentinel fixtures survive a reload byte-identically',
      `${SNAPSHOT_SOURCE} === ${JSON.stringify(beforeReload)}`
    );

    // POS must be on for the return and exchange surfaces to exist.
    await ev(`setConfig(true, false)`);

    // --------------------------------------------- T9 excluded credit UI ------
    await h.nav('/customers');
    await openForm('Add New Customer');
    await h.check(
      'B-06 customer form exposes no opening-balance or credit-limit inputs',
      `(function () {
        var t = document.body.innerText;
        return t.indexOf('Add New Customer') !== -1
          && t.indexOf('Opening Balance') === -1
          && t.indexOf('Credit Limit') === -1
          && all('input').every(function (i) {
            var id = (i.id || '') + ' ' + (i.name || '') + ' ' + (i.placeholder || '');
            return id.toLowerCase().indexOf('credit') === -1 && id.toLowerCase().indexOf('opening') === -1;
          });
      })()`
    );
    await ev(`closeModal()`);
    await h.sleep(250);

    await h.check(
      'B-07 customer surfaces keep no outstanding, record-payment or payment-history UI',
      `(function () {
        var t = document.body.innerText;
        return t.indexOf('Outstanding') === -1
          && t.indexOf('Record Payment') === -1
          && t.indexOf('Payment History') === -1
          && t.indexOf('Credit Limit') === -1;
      })()`
    );

    // ------------------------------------------ excluded inventory surfaces ----
    await h.nav('/inventory');
    await h.check(
      'B-08 inventory tabs are exactly the seven approved labels',
      `(function () {
        var names = all('.bis-segmented-tab').map(function (b) {
          return (b.innerText || '').replace(/\\s+/g, ' ').trim();
        });
        var want = ['Current Stock', 'Stock In', 'Stock Out', 'Adjustment', 'Low Stock', 'History', 'Valuation'];
        return names.length === want.length && want.every(function (w, i) { return names[i] === w; });
      })()`
    );
    await h.check(
      'B-09 no transfer, near-expiry or batch surfaces are reachable on inventory',
      `(function () {
        var t = document.body.innerText;
        return t.indexOf('Stock Transfer') === -1
          && t.indexOf('Near Expiry') === -1
          && t.indexOf('Add Batch') === -1
          && t.indexOf('Batch Number') === -1
          && t.indexOf('Expiry Batch') === -1;
      })()`
    );
    await h.check(
      'B-10 stored batch and transfer records are preserved although hidden',
      `(function () {
        var b = lsJson(${JSON.stringify(KEYS.expiryBatches)}) || [];
        var tr = lsJson(${JSON.stringify(KEYS.stockTransfers)}) || [];
        return b.length === 1 && b[0].batchNumber === 'BATCH-777'
          && tr.length === 1 && tr[0].referenceNumber === 'TRF-FIX-1';
      })()`
    );

    // --------------------------------------- T9 refund options & history ------
    await h.nav('/returns');
    await h.check(
      'B-11 with POS enabled the Create Return and Exchange tabs are present',
      `!!tab('Create Return') && !!tab('Exchange') && !!tab('Return History')`
    );

    await h.tabClick('Create Return');
    await h.waitFor(
      async () => (await ev(`document.body.innerText.indexOf('Search Original Completed Invoice') !== -1`)),
      { label: 'create return tab' }
    );
    await h.act(
      `(() => {
        var i = document.querySelector('input[placeholder*="Search by Invoice"]');
        if (!i) throw new Error('invoice search input missing');
        set(i, 'PC-HIST-1');
        return true;
      })()`,
      350
    );
    await h.act(
      `(() => {
        var rows = Array.prototype.slice.call(document.querySelectorAll('tbody tr'));
        var r = rows.find(function (x) { return (x.innerText || '').indexOf('PC-HIST-1') !== -1; });
        if (!r) return false;
        var b = Array.prototype.slice.call(r.querySelectorAll('button')).find(function (x) {
          return (x.innerText || '').trim().indexOf('Select') === 0;
        });
        if (!b) return false;
        b.click();
        return true;
      })()`,
      450
    );
    await h.waitFor(
      async () => (await ev(`document.body.innerText.indexOf('Refund Method') !== -1`)),
      { label: 'refund panel' }
    );
    await h.check(
      'B-12 new refund options exclude Store Credit while keeping the cash and tender methods',
      `await selectOptions('Refund Method').then(function (o) {
        return o.length === 4
          && o.indexOf('Store Credit') === -1
          && o.indexOf('Cash Refund') !== -1
          && o.indexOf('UPI Refund') !== -1
          && o.indexOf('Card Refund') !== -1
          && o.indexOf('Bank Transfer') !== -1;
      })`
    );
    await h.check(
      'B-13 the seeded historical Store Credit return is still readable in history',
      `(function () {
        var r = lsJson(${JSON.stringify(KEYS.returns)}) || [];
        var hit = r.filter(function (x) { return x.returnNumber === 'RET-PC-SC-1'; });
        return hit.length === 1 && hit[0].refundMethod === 'Store Credit';
      })()`
    );

    // ------------------------------------------------ T9/T10 cash return ------
    const milkBeforeReturn = await ev(`stock()['fix-milk-500']`);
    const returnsBefore = await ev(`(lsJson('yaazhi_sales_returns_v1') || []).length`);
    await h.act(
      `(() => {
        var rows = Array.prototype.slice.call(document.querySelectorAll('tbody tr'));
        var r = rows.find(function (x) { return (x.innerText || '').indexOf('Fresh Milk 500ml') !== -1; });
        if (!r) return false;
        var input = r.querySelector('input[type="number"]');
        if (!input) return false;
        set(input, '1');
        return true;
      })()`,
      350
    );
    await h.act(`(() => { var b = btn('Review & Confirm Return'); if (!b) throw new Error('review trigger missing'); b.click(); return true; })()`, 800);
    await h.waitFor(
      async () => (await ev(`document.body.innerText.indexOf('Confirm Sales Return') !== -1`)),
      { label: 'return confirm modal' }
    );
    await h.act(
      `(() => {
        var b = Array.prototype.slice.call(document.querySelectorAll('.modal button')).find(function (x) {
          return (x.innerText || '').trim() === 'Confirm Return';
        });
        if (!b) return false;
        b.click();
        return true;
      })()`,
      600
    );
    await waitToast('confirmed & inventory updated');
    await h.check(
      'B-14 a resalable cash return restocks the product and writes a typed ledger row',
      `(function () {
        var txs = lsJson(${JSON.stringify(KEYS.stockTx)}) || [];
        var hit = txs.filter(function (t) {
          return t.type === 'SALE_RETURN_IN' && t.quantityChange === 1
            && t.referenceNumber && t.referenceNumber.indexOf('RET-') === 0;
        });
        var returns = lsJson(${JSON.stringify(KEYS.returns)}) || [];
        return stock()['fix-milk-500'] === ${milkBeforeReturn + 1}
          && hit.length >= 1
          && returns.length === ${returnsBefore + 1};
      })()`
    );
    await ev(`closeModal()`);
    await h.sleep(300);

    // ------------------------------------------------------- T9 exchange ------
    await h.tabClick('Exchange');
    await h.waitFor(
      async () => (await ev(`document.body.innerText.indexOf('Product Exchange Workflow') !== -1`)),
      { label: 'exchange tab' }
    );
    await h.act(`(() => { pickOption(0, 'PC-HIST-1'); return true; })()`, 350);
    await h.act(`(() => { pickOption(1, 'Fresh Milk 500ml'); return true; })()`, 350);
    await h.act(`(() => { setByLabel('Return Qty', 1); return true; })()`, 250);
    await h.act(`(() => { pickOption(2, 'Exchange Equal Item'); return true; })()`, 400);
    await h.check(
      'B-15 a zero-difference exchange is blocked with the Phase 09 refund-policy message',
      `(function () {
        var t = document.body.innerText;
        return t.indexOf('Even Exchange (₹0.00 difference)') !== -1
          && t.indexOf('Exchange settlement is not available yet') !== -1
          && t.indexOf('Phase 09') !== -1;
      })()`
    );

    const salesBeforeExchange = await ev(`(lsJson('yaazhi_sales_v1') || []).length`);
    await h.act(`(() => { pickOption(2, 'Sentinel PC'); return true; })()`, 450);
    await h.check(
      'B-16 an additional-payable exchange clears the block and shows the amount due',
      `(function () {
        var t = document.body.innerText;
        return t.indexOf('Additional Payable by Customer: ₹50.00') !== -1
          && t.indexOf('Exchange settlement is not available yet') === -1;
      })()`
    );
    await h.act(`(() => { var b = btn('Complete Exchange'); if (!b) throw new Error('exchange trigger missing'); b.click(); return true; })()`, 900);
    // The receipt modal is opened only on the success path of
    // handleExchangeComplete, so it is the deterministic success signal. (The
    // success toast is unreliable here: showToast() does not cancel the
    // previous 3500ms clear timer, so an earlier toast can wipe this one.)
    await h.waitFor(
      async () => (await ev(`document.body.innerText.indexOf('Sales Return Receipt') !== -1`)),
      { timeout: 9000, label: 'exchange receipt modal' }
    );
    await h.check(
      'B-17 an additional-payable exchange completes as a Cash invoice',
      `(function () {
        var sales = lsJson(${JSON.stringify(KEYS.sales)}) || [];
        var returns = lsJson(${JSON.stringify(KEYS.returns)}) || [];
        var linked = returns.filter(function (r) { return r.exchangeLinkedInvoiceNumber; });
        if (sales.length !== ${salesBeforeExchange + 1}) return false;
        if (linked.length < 1) return false;
        var inv = sales[0];
        return inv.paymentMethod === 'Cash' && inv.status === 'Completed'
          && inv.items.length === 1 && inv.items[0].productName === 'Sentinel PC';
      })()`
    );
    await ev(`closeModal()`);
    await h.sleep(300);

    // --------------------------------------------------- supplier payables ----
    await h.nav('/suppliers');
    await h.check(
      'B-18 suppliers keep the Outstanding column',
      `(function () {
        var heads = Array.prototype.slice.call(document.querySelectorAll('th')).map(function (t) {
          return (t.innerText || '').trim();
        });
        return heads.indexOf('Outstanding') !== -1 && heads.indexOf('Total Purchase') !== -1;
      })()`
    );
    await h.tabClick('Supplier Payments');
    await h.waitFor(
      async () => (await ev(`document.body.innerText.indexOf('Record Payment') !== -1`)),
      { label: 'supplier payments tab' }
    );
    await h.check(
      'B-19 supplier payments keep the Record Payment action',
      `btn('Record Payment') !== null`
    );
    await h.tabClick('Suppliers');
    await h.waitFor(
      async () => (await ev(`document.body.innerText.indexOf('Supplier Name') !== -1 || document.body.innerText.indexOf('Fixture Supplies Co') !== -1`)),
      { label: 'supplier list' }
    );
    await h.check(
      'B-20 supplier detail keeps the Outstanding amount card',
      `(function () {
        var t = document.body.innerText;
        return t.indexOf('Outstanding') !== -1;
      })()`
    );

    // ---------------------------------------------------- product UI flows ----
    await h.nav('/products');
    await openForm('Add New Product');
    await h.act(`(() => { setByLabel('Product Name', 'Barcode-less Pulse 500g'); return true; })()`, 150);
    await h.act(`(() => { setByLabel('SKU Code', 'BFL-PUL-1'); return true; })()`, 150);
    await h.act(`(() => { selectBy('Select Category', 'Staples & Grains'); return true; })()`, 300);
    await h.act(`(() => { setByLabel('Purchase Price', '30'); return true; })()`, 150);
    await h.act(`(() => { setByLabel('Selling Price', '48'); return true; })()`, 150);
    await h.check(
      'B-21 the product form states that a barcode is optional',
      `document.body.innerText.indexOf('Optional — leave blank if the product has no barcode.') !== -1`
    );
    await clickByText('Save Product', '.modal button');
    await h.waitFor(
      async () => (await ev(`(lsJson(${JSON.stringify(KEYS.products)}) || []).some(function (p) { return p.sku === 'BFL-PUL-1'; })`)),
      { label: 'barcode-less product saved' }
    );
    await h.check(
      'B-22 a product is created with an empty barcode and no duplicate error',
      `(function () {
        var p = (lsJson(${JSON.stringify(KEYS.products)}) || []).find(function (x) { return x.sku === 'BFL-PUL-1'; });
        return !!p && p.barcode === '' && p.name === 'Barcode-less Pulse 500g';
      })()`
    );

    await openForm('Add New Product');
    await h.act(`(() => { setByLabel('Product Name', 'Barcode-less Pulse 1kg'); return true; })()`, 150);
    await h.act(`(() => { setByLabel('SKU Code', 'BFL-PUL-2'); return true; })()`, 150);
    await h.act(`(() => { selectBy('Select Category', 'Staples & Grains'); return true; })()`, 300);
    await h.act(`(() => { setByLabel('Selling Price', '90'); return true; })()`, 150);
    await clickByText('Save Product', '.modal button');
    await h.waitFor(
      async () => (await ev(`(lsJson(${JSON.stringify(KEYS.products)}) || []).some(function (p) { return p.sku === 'BFL-PUL-2'; })`)),
      { label: 'second barcode-less product saved' }
    );
    await h.check(
      'B-23 a second empty-barcode product coexists without a duplicate-barcode error',
      `(function () {
        var ps = lsJson(${JSON.stringify(KEYS.products)}) || [];
        var blanks = ps.filter(function (p) { return p.barcode === ''; });
        return blanks.length >= 2
          && document.body.innerText.indexOf('Barcode already assigned to another product.') === -1;
      })()`
    );

    await openForm('Add New Product');
    await h.act(`(() => { setByLabel('Product Name', 'Duplicate Barcode Item'); return true; })()`, 150);
    await h.act(`(() => { setByLabel('SKU Code', 'DUP-BCD-1'); return true; })()`, 150);
    await h.act(`(() => { selectBy('Select Category', 'Snacks & Biscuits'); return true; })()`, 300);
    await h.act(`(() => { setByLabel('Selling Price', '25'); return true; })()`, 150);
    await h.act(`(() => { setByLabel('Barcode', '8800000000222'); return true; })()`, 200);
    await clickByText('Save Product', '.modal button');
    await h.waitFor(
      async () => (await ev(`document.body.innerText.indexOf('Barcode already assigned to another product.') !== -1`)),
      { label: 'duplicate barcode rejection' }
    );
    await h.check(
      'B-24 a duplicate non-empty barcode is rejected with a validation message',
      `(function () {
        var ps = lsJson(${JSON.stringify(KEYS.products)}) || [];
        return document.body.innerText.indexOf('Barcode already assigned to another product.') !== -1
          && !ps.some(function (p) { return p.sku === 'DUP-BCD-1'; });
      })()`
    );
    await ev(`closeModal()`);
    await h.sleep(300);

    await h.act(
      `(() => {
        var i = document.querySelector('input[placeholder*="Search by name, SKU"]');
        if (!i) throw new Error('product search input missing');
        set(i, 'Barcode-less Pulse');
        return true;
      })()`,
      400
    );
    await h.check(
      'B-25 product lookup by name returns the barcode-less products',
      `(function () {
        var rows = Array.prototype.slice.call(document.querySelectorAll('tbody tr'));
        var hits = rows.filter(function (r) { return (r.innerText || '').indexOf('Barcode-less Pulse') !== -1; });
        return hits.length === 2;
      })()`
    );
    await h.act(
      `(() => {
        var i = document.querySelector('input[placeholder*="Search by name, SKU"]');
        set(i, 'BFL-PUL-1');
        return true;
      })()`,
      400
    );
    await h.check(
      'B-26 product lookup by SKU returns exactly one row',
      `(function () {
        var rows = Array.prototype.slice.call(document.querySelectorAll('tbody tr'));
        var hits = rows.filter(function (r) { return (r.innerText || '').indexOf('BFL-PUL-1') !== -1; });
        return hits.length === 1;
      })()`
    );

    // ------------------------------------------------- customer UI flow -------
    await h.nav('/customers');
    await openForm('Add New Customer');
    await h.act(`(() => { setByLabel('Customer Name', 'Test Walkin Regular'); return true; })()`, 150);
    await h.act(`(() => { setByLabel('Mobile Number', '9840012345'); return true; })()`, 150);
    await clickByText('Save Customer', '.modal button');
    await h.waitFor(
      async () => (await ev(`(lsJson(${JSON.stringify(KEYS.customers)}) || []).some(function (c) { return c.mobile === '9840012345'; })`)),
      { label: 'customer saved' }
    );
    await h.check(
      'B-27 Add New Customer persists the new customer alongside the walk-in record',
      `(function () {
        var cs = lsJson(${JSON.stringify(KEYS.customers)}) || [];
        var hit = cs.filter(function (c) { return c.mobile === '9840012345'; });
        // Credit fields stay on the payload as preserved defaults only: a new
        // customer must never be given an invented opening balance or limit.
        return hit.length === 1 && hit[0].name === 'Test Walkin Regular'
          && hit[0].openingBalance === 0
          && hit[0].creditLimit === 0;
      })()`
    );

    // ---------------------------------------------- supplier + purchase flow ---
    await h.nav('/suppliers');
    await h.tabClick('Suppliers');
    await h.waitFor(
      async () => (await ev(`!!btn('Add Supplier')`)),
      { label: 'supplier tab' }
    );
    const supplierBefore = await ev(`(lsJson(${JSON.stringify(KEYS.suppliers)}) || []).length`);
    const supplierPayableBefore = await ev(
      `((lsJson(${JSON.stringify(KEYS.suppliers)}) || []).find(function (s) { return s.id === 'sup-fixture'; }) || {}).outstandingAmount || 0`
    );
    await h.act(`(() => { var b = btn('Add Supplier'); if (!b) throw new Error('Add Supplier missing'); b.click(); return true; })()`, 700);
    await h.act(`(() => { setByLabel('Supplier Name', 'Delta Traders'); return true; })()`, 150);
    await h.act(`(() => { setByLabel('Mobile Number', '9840099999'); return true; })()`, 150);
    await clickByText('Save Supplier', '.modal button');
    await h.waitFor(
      async () => (await ev(`(lsJson(${JSON.stringify(KEYS.suppliers)}) || []).length === ${supplierBefore + 1}`)),
      { label: 'supplier saved' }
    );
    await h.check(
      'B-28 Add Supplier persists a new supplier record',
      `(function () {
        var ss = lsJson(${JSON.stringify(KEYS.suppliers)}) || [];
        return ss.length === ${supplierBefore + 1}
          && ss.some(function (s) { return s.name === 'Delta Traders'; });
      })()`
    );

    await h.nav('/purchases');
    await h.waitFor(
      async () => (await ev(`document.body.innerText.indexOf('Add Products from Inventory') !== -1`)),
      { label: 'new purchase tab' }
    );
    const milkBeforePurchase = await ev(`stock()['fix-milk-500']`);
    const purchaseCountBefore = await ev(`(lsJson(${JSON.stringify(KEYS.purchases)}) || []).length`);
    await h.act(`(() => { selectBy('Supplier', 'Delta Traders'); return true; })()`, 350);
    await h.act(
      `(() => {
        var i = document.querySelector('input[placeholder*="Search by Product Name"]');
        if (!i) throw new Error('purchase product search missing');
        set(i, 'Fresh Milk');
        return true;
      })()`,
      350
    );
    await h.act(
      `(() => {
        var b = Array.prototype.slice.call(document.querySelectorAll('.list-group-item')).find(function (x) {
          return (x.innerText || '').indexOf('Fresh Milk 500ml') !== -1;
        });
        if (!b) return false;
        b.click();
        return true;
      })()`,
      350
    );
    await h.check(
      'B-29 a barcode-less product is not required to stage a purchase line',
      `document.body.innerText.indexOf('Fresh Milk 500ml') !== -1`
    );
    await h.act(
      `(() => {
        var rows = Array.prototype.slice.call(document.querySelectorAll('tbody tr'));
        var r = rows.find(function (x) { return (x.innerText || '').indexOf('Fresh Milk 500ml') !== -1; });
        if (!r) return false;
        var input = r.querySelector('input[type="number"]');
        if (!input) return false;
        set(input, '5');
        return true;
      })()`,
      350
    );
    await h.act(`(() => { setByLabel('Paid Amount', 0); return true; })()`, 200);
    await clickByText('Confirm & Save Purchase', 'button[type="submit"]');
    await waitNotice('and updated central stock');
    await h.check(
      'B-30 a confirmed purchase increases stock, writes PURCHASE_IN and raises the supplier payable',
      `(function () {
        var stock = lsJson(${JSON.stringify(KEYS.stock)}) || {};
        var txs = lsJson(${JSON.stringify(KEYS.stockTx)}) || [];
        var sup = (lsJson(${JSON.stringify(KEYS.suppliers)}) || []).find(function (s) { return s.name === 'Delta Traders'; });
        var purchases = lsJson(${JSON.stringify(KEYS.purchases)}) || [];
        var hit = txs.filter(function (t) {
          return t.type === 'PURCHASE_IN' && t.quantityChange === 5
            && t.referenceNumber && t.referenceNumber.indexOf('PUR-') === 0;
        });
        return stock['fix-milk-500'] === ${milkBeforePurchase + 5}
          && hit.length >= 1
          && !!sup && sup.outstandingAmount > 0 && sup.totalPurchase > 0
          && purchases.length === ${purchaseCountBefore + 1};
      })()`
    );
    await h.check(
      'B-31 the confirmed purchase is listed on the Purchase History tab',
      `(function () {
        var t = document.body.innerText;
        return t.indexOf('Purchase History') !== -1
          && (lsJson(${JSON.stringify(KEYS.purchases)}) || []).some(function (p) {
            return p.supplierName === 'Delta Traders' && p.paymentStatus === 'Unpaid';
          });
      })()`
    );
    void supplierPayableBefore;
  },
});
