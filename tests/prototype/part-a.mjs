#!/usr/bin/env node
// Part A — POS stock visibility & quantity validation, billing totals & discounts,
// duplicate checkout prevention, held bills, payment methods, walk-in identity,
// stock movement classification, storage failure handling, keyboard shortcuts.
//
// Usage (from the repository root):
//   node tests/prototype/part-a.mjs [--port=4384]
//   YAAZHI_TEST_PORT=4400 node tests/prototype/part-a.mjs
//
// Requires a current production build: `npm run build:shared && npm run build:frontend`.

import { runSuite } from './lib/runner.mjs';
import { SEED_FIXTURES_SOURCE, SNAPSHOT_SOURCE } from './lib/fixtures.mjs';

const PORT = 4384;

await runSuite({
  name: 'part-a',
  port: PORT,
  body: async (h) => {
    const ev = (expr) => h.evaluate(expr);

    const waitToast = (needle, timeout = 8000) =>
      h.waitFor(
        async () => {
          const t = await ev('toastText()');
          return t && t.indexOf(needle) !== -1 ? t : null;
        },
        { timeout, label: `toast containing ${JSON.stringify(needle)}` }
      );

    const clearToast = async () => {
      try {
        await h.waitFor(async () => (await ev('toastText()')) === '', {
          timeout: 6000,
          label: 'toast cleared',
        });
      } catch {
        // A stale toast is tolerated; every assertion matches a fresh needle.
      }
    };

    const addProduct = (name) => h.act(`addBy(${JSON.stringify(name)})`, 120);

    // Always open the modal in single-payment/Cash state: PaymentModal keeps its
    // mode and method between opens, which would otherwise leak across checks.
    const openPayment = async () => {
      await h.act(
        `(() => { var b = btn('Proceed to Payment'); if (!b) throw new Error('Proceed to Payment button missing'); b.click(); return true; })()`,
        320
      );
      await h.act(
        `(() => {
          var b = Array.prototype.slice.call(document.querySelectorAll('.modal button'))
            .find(function (x) { return (x.innerText || '').trim() === 'Single Payment'; });
          if (!b) throw new Error('Single Payment button not found');
          b.click();
          return true;
        })()`,
        80
      );
      await h.act(
        `(() => {
          var b = Array.prototype.slice.call(document.querySelectorAll('.modal button'))
            .find(function (x) { return (x.innerText || '').trim() === 'Cash'; });
          if (!b) throw new Error('Cash method button not found');
          b.click();
          return true;
        })()`,
        60
      );
    };

    const closeInvoice = () =>
      h.act(
        `(() => {
          var b = Array.prototype.slice.call(document.querySelectorAll('.modal button'))
            .find(function (x) { return (x.innerText || '').trim() === 'Close'; });
          if (b) b.click();
          return !!b;
        })()`,
        220
      );

    /** Add one unit, open payment, tender/confirm, then close the invoice modal. */
    const checkout = async (product, { method, received, split } = {}) => {
      await clearToast();
      await addProduct(product);
      await openPayment();
      if (split) {
        await h.act(`(() => { payMethod('Split (Cash + UPI)'); return true; })()`, 80);
      } else if (method && method !== 'Cash') {
        await h.act(`(() => { payMethod(${JSON.stringify(method)}); return true; })()`, 80);
      }
      if (received !== undefined) {
        await h.act(`(() => { payReceived(${received}); return true; })()`, 80);
      }
      const before = await ev(`(lsJson('yaazhi_sales_v1') || []).length`);
      await h.act(`payConfirm()`, 320);
      await waitToast('completed & stock updated');
      const after = await ev(`(lsJson('yaazhi_sales_v1') || []).length`);
      if (after !== before + 1) {
        throw new Error(`checkout(${product}) wrote ${after - before} invoices (expected 1)`);
      }
      const invoice = await ev('lastInvoice()');
      await closeInvoice();
      return invoice;
    };

    // ---------------------------------------------------------------- setup --
    await h.goto('/');
    await h.waitFor(
      async () => (await ev(`document.body.innerText.indexOf('Billing & Inventory Management System') !== -1`)),
      { label: 'foundation home render' }
    );
    await ev(SEED_FIXTURES_SOURCE);
    await ev(`setConfig(true, false)`);

    // ------------------------------------------- A-01..A-04 foundation/routes --
    await h.check(
      'A-01 foundation home renders Yaazhi branding, sidebar navigation and logo',
      `(function () {
        var t = txt();
        var links = all('aside .bis-nav-link');
        var logo = document.querySelector('aside img[alt="Yaazhi Super Store"]');
        return t.indexOf('Billing & Inventory Management System') !== -1
          && links.length >= 10
          && !!logo
          && !!document.querySelector('a.bis-nav-link[href="/billing"]');
      })()`
    );

    await h.goto('/billing');
    await h.waitFor(async () => (await ev(`!!tab('POS Billing')`)), { label: 'billing page render' });

    await h.nav('/sales');
    await h.check(
      'A-02 /sales opens the billing view with the Sales History tab active',
      `(function () {
        var t = tab('Sales History');
        return location.pathname === '/sales'
          && txt().indexOf('POS Billing & Sales Management') !== -1
          && !!t && t.classList.contains('active')
          && !!tab('POS Billing');
      })()`
    );
    await h.check(
      'A-03 historical invoice PC-HIST-1 is visible in Sales History',
      `txt().indexOf('PC-HIST-1') !== -1 && txt().indexOf('Walk-in Customer') !== -1`
    );

    await h.nav('/inventory');
    await h.check(
      'A-04 inventory exposes the approved tabs and hides the excluded transfer tab',
      `(function () {
        var names = all('.bis-segmented-tab').map(function (b) {
          return (b.innerText || '').replace(/\\s+/g, ' ').trim();
        });
        var want = ['Current Stock', 'Stock In', 'Stock Out', 'Adjustment', 'Low Stock', 'History', 'Valuation'];
        var missing = want.filter(function (w) {
          return !names.some(function (n) { return n.indexOf(w) === 0; });
        });
        var hasTransfer = names.some(function (n) { return n.indexOf('Transfer') !== -1; });
        return missing.length === 0 && !hasTransfer;
      })()`
    );

    // -------------------------------------- A-05..A-11 stock visibility / qty --
    await h.nav('/billing');
    await h.waitFor(async () => (await ev(`!!pcard('Sentinel PC')`)), { label: 'POS product grid' });

    await h.check(
      'A-05 POS product card shows available stock for Sentinel PC',
      `(function () { var c = pcard('Sentinel PC'); return !!c && c.innerText.indexOf('Stock: 10') !== -1; })()`
    );
    await h.check(
      'A-06 zero-stock product shows Stock: 0 with a disabled Add button',
      `(function () {
        var c = pcard('Out Of Stock Item');
        if (!c) return false;
        var b = Array.prototype.slice.call(c.querySelectorAll('button')).find(function (x) {
          return x.innerText.indexOf('+ Add') !== -1;
        });
        return c.innerText.indexOf('Stock: 0') !== -1 && !!b && b.disabled === true;
      })()`
    );

    await addProduct('Sentinel PC');
    await h.check(
      'A-07 adding an available product places it in the cart',
      `!!cartRow('Sentinel PC') && cartSummaryLine() === 'Subtotal (1 items, 1 qty)'`
    );

    await h.act(`setCartQty('Sentinel PC', 99)`, 120);
    await h.check(
      'A-08 quantity above available stock is rejected with a clear message',
      `alertText().indexOf('Cannot exceed available stock (10).') !== -1`
    );

    await h.act(`setCartQty('Sentinel PC', -1)`, 120);
    await h.check(
      'A-09 negative quantity is rejected as invalid for the unit',
      `alertText().indexOf('Invalid quantity for this unit.') !== -1`
    );

    await h.act(`setCartQty('Sentinel PC', 1)`, 120);
    await h.waitFor(async () => (await ev(`alertText()`)) === '', { label: 'qty alert cleared' });
    await h.check(
      'A-10 cart quantity settles back to a valid value after both rejections',
      `(function () {
        var row = cartRow('Sentinel PC');
        return !!row && row.querySelector('input').value === '1'
          && cartSummaryLine() === 'Subtotal (1 items, 1 qty)';
      })()`
    );

    // ----------------------------------------- A-11..A-15 totals and discounts --
    await addProduct('Sentinel PC');
    await h.check(
      'A-11 two units produce a 200.00 pre-discount bill',
      `cartSummaryLine() === 'Subtotal (1 items, 2 qty)' && grandTotal() === '₹200.00'`
    );

    await h.act(`set(discountInput(), '10')`, 120);
    await h.check('A-12 fixed discount of 10 reduces the bill to 190.00', `grandTotal() === '₹190.00'`);

    await h.act(`discountToggle()`, 120);
    await h.check(
      'A-13 switching to percentage applies 10% and yields 180.00',
      `grandTotal() === '₹180.00' && discountInput().value === '10'`
    );

    await h.act(`set(discountInput(), '150')`, 120);
    await h.check(
      'A-14 discount above 100% is rejected and payment is blocked',
      `txt().indexOf('Enter a percentage from 0 to 100.') !== -1
        && btn('Proceed to Payment').disabled === true`
    );

    await h.act(`set(discountInput(), '10')`, 120);
    await h.check(
      'A-15 restoring a valid discount re-enables payment at 180.00',
      `grandTotal() === '₹180.00' && btn('Proceed to Payment').disabled === false`
    );

    // ------------------------------------ A-16..A-26 payment methods & identity --
    await openPayment();
    await h.check(
      'A-16 payment modal opens showing the payable grand total',
      `txt().indexOf('Complete Payment') !== -1 && txt().indexOf('₹180.00') !== -1`
    );

    await h.act(`(() => { payMethod('Cash'); return true; })()`, 90);
    await h.act(`(() => { payReceived(200); return true; })()`, 90);
    await h.check('A-17 tendering 200.00 against 180.00 shows change of 20.00', `payChange() === '₹20.00'`);

    await clearToast();
    const cashBefore = await ev(`(lsJson('yaazhi_sales_v1') || []).length`);
    await h.act(`payConfirm()`, 320);
    await waitToast('completed & stock updated');
    await h.check(
      'A-18 completed Cash sale records tender, change and walk-in identity',
      `(function () {
        var inv = lastInvoice();
        var sales = lsJson('yaazhi_sales_v1') || [];
        return sales.length === ${cashBefore + 1}
          && inv.paymentMethod === 'Cash'
          && inv.amountReceived === 200
          && inv.changeAmount === 20
          && inv.customerId === 'cust-walkin'
          && inv.customerName === 'Walk-in Customer'
          && inv.status === 'Completed';
      })()`
    );
    const cashInvoice = await ev('lastInvoice()');
    await closeInvoice();

    const upi = await checkout('Fresh Milk 500ml', { method: 'UPI' });
    await h.check(
      'A-19 UPI sale completes with paymentMethod UPI',
      `lastInvoice().invoiceNumber === ${JSON.stringify(upi.invoiceNumber)} && lastInvoice().paymentMethod === 'UPI'`
    );

    const card = await checkout('Fresh Milk 500ml', { method: 'Card' });
    await h.check(
      'A-20 Card sale completes with paymentMethod Card',
      `lastInvoice().invoiceNumber === ${JSON.stringify(card.invoiceNumber)} && lastInvoice().paymentMethod === 'Card'`
    );

    const bank = await checkout('Fresh Milk 500ml', { method: 'Bank Transfer' });
    await h.check(
      'A-21 Bank Transfer sale completes with paymentMethod Bank Transfer',
      `lastInvoice().invoiceNumber === ${JSON.stringify(bank.invoiceNumber)} && lastInvoice().paymentMethod === 'Bank Transfer'`
    );

    const splitInvoice = await checkout('Fresh Milk 500ml', { split: true });
    await h.check(
      'A-22 split tender completes with paymentMethod "Cash + UPI"',
      `lastInvoice().invoiceNumber === ${JSON.stringify(splitInvoice.invoiceNumber)} && lastInvoice().paymentMethod === 'Cash + UPI'`
    );

    await h.tabClick('Sales History');
    await h.waitFor(async () => (await ev(`txt().indexOf('PC-LEGACY-1') !== -1`)), {
      label: 'sales history rows',
    });
    await h.check(
      'A-23 legacy uppercase CASH invoice is normalised to the Cash label',
      `(function () {
        var rows = all('tbody tr').filter(function (r) {
          return (r.innerText || '').indexOf('PC-LEGACY-1') !== -1;
        });
        return rows.length === 1 && rows[0].innerText.indexOf('Cash') !== -1;
      })()`
    );

    await h.act(`selectBy('Payment Method', 'UPI')`, 220);
    await h.check(
      'A-24 payment-method filter isolates the UPI invoice',
      `(function () {
        var t = txt();
        return t.indexOf(${JSON.stringify(upi.invoiceNumber)}) !== -1
          && t.indexOf('PC-HIST-1') === -1
          && t.indexOf('PC-LEGACY-1') === -1
          && t.indexOf('No sales invoices found') === -1;
      })()`
    );

    await h.act(`selectBy('Payment Method', 'Cash')`, 220);
    await h.check(
      'A-25 Cash filter matches the new Cash sale, the seeded Cash invoice and the legacy CASH invoice',
      `(function () {
        var t = txt();
        return t.indexOf(${JSON.stringify(cashInvoice.invoiceNumber)}) !== -1
          && t.indexOf('PC-LEGACY-1') !== -1
          && t.indexOf('PC-HIST-1') !== -1
          && t.indexOf(${JSON.stringify(upi.invoiceNumber)}) === -1;
      })()`
    );
    await h.act(`selectBy('Payment Method', 'All Methods')`, 220);

    // ------------------------------------------------- A-26..A-29 hold/resume --
    await h.tabClick('POS Billing');
    await h.waitFor(async () => (await ev(`!!pcard('Fresh Milk 500ml')`)), { label: 'pos tab' });
    const milkBeforeHold = await ev(`stock()['fix-milk-500']`);
    await addProduct('Fresh Milk 500ml');
    await h.act(`set(discountInput(), '5')`, 120);
    await clearToast();
    await h.act(`(() => { btn('Hold (F4)').click(); return true; })()`, 280);
    await waitToast('placed on hold');
    await h.check(
      'A-26 holding a bill empties the cart, keeps stock untouched and records the hold',
      `(function () {
        var held = lsJson('yaazhi_held_bills_v1') || [];
        var fresh = held.filter(function (b) {
          return b.reason === 'Counter Hold' && b.items.length === 1 && b.billDiscount === 5;
        });
        return fresh.length >= 1
          && !cartRow('Fresh Milk 500ml')
          && stock()['fix-milk-500'] === ${milkBeforeHold}
          && cartEmpty();
      })()`
    );

    await h.tabClick('Held Bills');
    await h.waitFor(async () => (await ev(`txt().indexOf('Held At') !== -1`)), { label: 'held bills table' });
    await h.check(
      'A-27 held bills list the seeded fixture alongside the newly held cart',
      `txt().indexOf('HOLD-PC-1') !== -1 && txt().indexOf('Counter Hold') !== -1`
    );

    await h.act(
      `(() => {
        var target = Array.prototype.slice.call(document.querySelectorAll('tbody tr')).find(function (r) {
          return (r.innerText || '').indexOf('Counter Hold') !== -1;
        });
        if (!target) return false;
        var b = Array.prototype.slice.call(target.querySelectorAll('button')).find(function (x) {
          return (x.innerText || '').trim().indexOf('Resume') === 0;
        });
        if (!b) return false;
        b.click();
        return true;
      })()`,
      800 // ActionTriggerButton fires after its 350ms hold delay
    );
    await waitToast('Resumed held bill');
    await h.check(
      'A-28 resuming restores the cart, its discount and returns to the POS tab',
      `!!cartRow('Fresh Milk 500ml')
        && discountInput().value === '5'
        && !!tab('POS Billing') && tab('POS Billing').classList.contains('active')
        && grandTotal() === '₹25.00'`
    );

    // ------------------------------------------- A-29..A-31 clear & duplicates --
    await h.act(`(() => { btn('Clear (F8)').click(); return true; })()`, 280);
    await h.check(
      'A-29 Clear (F8) opens an explicit confirmation dialog',
      `txt().indexOf('Clear Cart?') !== -1 && txt().indexOf('Remove all items from the current bill?') !== -1`
    );
    await h.act(
      `(() => {
        var b = Array.prototype.slice.call(document.querySelectorAll('.modal button'))
          .find(function (x) { return (x.innerText || '').trim() === 'Clear'; });
        if (!b) return false;
        b.click();
        return true;
      })()`,
      240
    );
    await h.check('A-30 confirming Clear empties the cart and resets the discount',
      `cartEmpty() && discountInput().value === '0'`);

    await addProduct('Fresh Milk 500ml');
    await openPayment();
    await clearToast();
    const dupBefore = await ev(`(lsJson('yaazhi_sales_v1') || []).length`);
    const dupStockBefore = await ev(`stock()['fix-milk-500']`);
    await h.act(
      `(() => {
        var b = Array.prototype.slice.call(document.querySelectorAll('.modal button')).find(function (x) {
          return (x.innerText || '').indexOf('Confirm & Generate Bill') !== -1;
        });
        if (!b || b.disabled) return false;
        b.click();
        b.click();
        return true;
      })()`,
      450
    );
    await waitToast('completed & stock updated');
    await h.check(
      'A-31 a double Confirm click writes exactly one invoice and one stock deduction',
      `(function () {
        var sales = lsJson('yaazhi_sales_v1') || [];
        return sales.length === ${dupBefore + 1}
          && sales[0].paymentMethod === 'Cash'
          && stock()['fix-milk-500'] === ${dupStockBefore - 1};
      })()`
    );
    await closeInvoice();

    // ----------------------------------------- A-32..A-36 storage failure paths --
    await addProduct('Fresh Milk 500ml');
    await openPayment();
    await clearToast();
    const rejectBefore = await ev(`(lsJson('yaazhi_sales_v1') || []).length`);
    const rejectStock = await ev(`stock()['fix-milk-500']`);
    await ev(`(() => { var s = svc.loadStockMap(); s['fix-milk-500'] = 0; svc.saveStockMap(s); return true; })()`);
    await h.act(`payConfirm()`, 320);
    await waitToast('Insufficient stock');
    await h.check(
      'A-32 depleted stock is rejected before any write and no invoice is created',
      `(function () {
        var sales = lsJson('yaazhi_sales_v1') || [];
        return sales.length === ${rejectBefore} && stock()['fix-milk-500'] === 0;
      })()`
    );
    await h.check(
      'A-33 the rejection message names the product and its remaining quantity',
      `toastText().indexOf('Insufficient stock for Fresh Milk 500ml (Available: 0).') !== -1`
    );
    await ev(
      `(() => { var s = svc.loadStockMap(); s['fix-milk-500'] = ${rejectStock}; svc.saveStockMap(s); return true; })()`
    );
    await clearToast();
    await h.act(`payConfirm()`, 320);
    await waitToast('completed & stock updated');
    await h.check(
      'A-34 retrying after restoring stock completes the same bill exactly once',
      `(function () {
        var sales = lsJson('yaazhi_sales_v1') || [];
        return sales.length === ${rejectBefore + 1}
          && stock()['fix-milk-500'] === ${rejectStock - 1};
      })()`
    );
    await closeInvoice();

    // First-write failure on the stock key: known and safe to retry.
    await addProduct('Fresh Milk 500ml');
    await openPayment();
    await clearToast();
    const fwBefore = await ev(`(lsJson('yaazhi_sales_v1') || []).length`);
    const fwStock = await ev(`stock()['fix-milk-500']`);
    await ev(`failWriteOnce('yaazhi_stock_v1')`);
    await h.act(`payConfirm()`, 320);
    await waitToast('Could not save stock');
    await h.check(
      'A-35 a first-write storage failure is reported as a retryable rejection',
      `(function () {
        var sales = lsJson('yaazhi_sales_v1') || [];
        return sales.length === ${fwBefore} && stock()['fix-milk-500'] === ${fwStock};
      })()`
    );
    await ev(`clearFailWrite()`);
    await clearToast();
    await h.act(`payConfirm()`, 320);
    await waitToast('completed & stock updated');
    await h.check(
      'A-36 retry after a first-write failure succeeds without a duplicate invoice',
      `(lsJson('yaazhi_sales_v1') || []).length === ${fwBefore + 1}`
    );
    await closeInvoice();

    // Movement-write failure: uncertain state that must never be auto-retried.
    await addProduct('Fresh Milk 500ml');
    await openPayment();
    await clearToast();
    const mwBefore = await ev(`(lsJson('yaazhi_sales_v1') || []).length`);
    const mwStock = await ev(`stock()['fix-milk-500']`);
    await ev(`failWrite('yaazhi_stock_tx_v1')`);
    await h.act(`payConfirm()`, 450);
    await h.waitFor(
      async () => (await ev(`document.body.innerText.indexOf('Checkout may be partially saved') !== -1`)),
      { label: 'uncertain checkout banner' }
    );
    await h.check(
      'A-37 a movement-write failure raises the partial-save warning and blocks auto-retry',
      `(function () {
        var t = document.body.innerText;
        var sales = lsJson('yaazhi_sales_v1') || [];
        return sales.length === ${mwBefore}
          && t.indexOf('Do not retry') !== -1
          && t.indexOf('Reconcile stock, movements and invoices before continuing.') !== -1;
      })()`
    );
    await ev(`clearFailWrite()`);
    await h.reload();
    await h.waitFor(async () => (await ev(`!!tab('POS Billing')`)), { label: 'billing after reload' });
    await ev(
      `(() => { var s = svc.loadStockMap(); s['fix-milk-500'] = ${mwStock}; svc.saveStockMap(s); return true; })()`
    );

    // -------------------------------------- A-38..A-41 stock movement history --
    await h.nav('/inventory');
    await h.tabClick('History');
    await h.waitFor(async () => (await ev(`txt().indexOf('All Transaction Types') !== -1`)), {
      label: 'inventory history tab',
    });
    await h.check(
      'A-38 history shows every required stock movement classification',
      `(function () {
        var t = txt();
        var want = ['PURCHASE_IN', 'SALE_OUT', 'SALE_RETURN_IN', 'SALE_RETURN_DAMAGED', 'ADJUSTMENT_OUT'];
        return want.every(function (w) { return t.indexOf(w) !== -1; });
      })()`
    );

    await h.act(`(() => { typeFilter('Adjustment Out'); return true; })()`, 280);
    await h.check(
      'A-39 filtering by Adjustment Out returns only adjustment-out rows',
      `(function () {
        var rows = all('tbody tr');
        if (rows.length === 0) return false;
        return rows.every(function (r) { return r.innerText.indexOf('ADJUSTMENT_OUT') !== -1; })
          && rows.some(function (r) { return r.innerText.indexOf('ADJ-FIX-1') !== -1; });
      })()`
    );
    await h.act(`(() => { typeFilter('All Transaction Types'); return true; })()`, 280);

    await h.tabClick('Adjustment');
    await h.waitFor(async () => (await ev(`txt().indexOf('Stock Adjustment') !== -1`)), {
      label: 'adjustment tab',
    });
    const adjBefore = await ev(`stock()['sent-pc']`);
    await h.act(`(() => { setv('input[type="number"]', ${adjBefore + 2}); return true; })()`, 160);
    await h.act(`(() => { btn('Save Adjustment').click(); return true; })()`, 280);
    await h.act(
      `(() => {
        var b = Array.prototype.slice.call(document.querySelectorAll('.modal button'))
          .find(function (x) { return (x.innerText || '').trim() === 'Confirm'; });
        if (!b) return false;
        b.click();
        return true;
      })()`,
      400
    );
    await h.check(
      'A-40 a manual adjustment writes a typed ledger row and updates the balance',
      `(function () {
        var txs = lsJson('yaazhi_stock_tx_v1') || [];
        var hit = txs.filter(function (t) {
          return t.productId === 'sent-pc' && t.type === 'ADJUSTMENT_IN' && t.quantityChange === 2;
        });
        return stock()['sent-pc'] === ${adjBefore + 2} && hit.length === 1;
      })()`
    );

    // ---------------------------------------------- A-41..A-43 shortcuts / data --
    await h.nav('/billing');
    await h.waitFor(async () => (await ev(`!!pcard('Sentinel PC')`)), { label: 'billing for shortcuts' });
    await h.act(`(() => { key('F2'); return true; })()`, 180);
    await h.check(
      'A-41 F2 moves focus to the product search box',
      `!!document.activeElement && document.activeElement.type === 'search'
        && document.activeElement.placeholder.indexOf('Search product') !== -1`
    );

    const sentStock = await ev(`stock()['sent-pc']`);
    await addProduct('Sentinel PC');
    await h.act(`(() => { key('F4'); return true; })()`, 800);
    await waitToast('placed on hold');
    await h.check(
      'A-42 F4 holds the active cart without deducting stock',
      `cartEmpty() && stock()['sent-pc'] === ${sentStock}`
    );

    await addProduct('Sentinel PC');
    await h.act(`(() => { key('F6'); return true; })()`, 380);
    await h.check('A-43 F6 opens the payment modal for the active cart', `txt().indexOf('Complete Payment') !== -1`);
    await h.act(`(() => { btn('Cancel').click(); return true; })()`, 220);

    const snapshot = await ev(SNAPSHOT_SOURCE);
    await h.check(
      'A-44 historical invoices, returns and suppliers are preserved after the run',
      `(function () {
        var sales = lsJson('yaazhi_sales_v1') || [];
        var hist = sales.filter(function (s) {
          return s.invoiceNumber === 'PC-HIST-1' || s.invoiceNumber === 'PC-LEGACY-1';
        });
        var rets = lsJson('yaazhi_sales_returns_v1') || [];
        var sup = lsJson('yaazhi_suppliers_v1') || [];
        return hist.length === 2 && rets.length === 1 && sup.length === 1
          && hist.every(function (s) { return s.grandTotal === 250 && s.status === 'Completed'; });
      })()`
    );
    console.log(`part-a storage keys snapshotted: ${Object.keys(JSON.parse(snapshot)).length}`);
  },
});
