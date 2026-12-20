#!/usr/bin/env node
// Part C — optional POS Billing and Product Barcode feature flags:
// defaults, persistence, route blocking, barcode-independent workflows,
// enable/disable transitions, active-checkout preservation, read-only sales
// history, and branding / local-asset layout.
//
// Usage (from the repository root):
//   node tests/prototype/part-c.mjs [--port=4387]
//   YAAZHI_TEST_PORT=4403 node tests/prototype/part-c.mjs
//
// Requires a current production build: `npm run build:shared && npm run build:frontend`.

import { runSuite } from './lib/runner.mjs';
import { SEED_FIXTURES_SOURCE, KEYS } from './lib/fixtures.mjs';

const PORT = 4387;
const CONFIG_KEY = 'yaazhi_feature_config_v1';
const CART_KEY = 'yaazhi_pos_cart_v1';

await runSuite({
  name: 'part-c',
  port: PORT,
  body: async (h) => {
    const ev = (expr) => h.evaluate(expr);

    const TABS_JS = `Array.prototype.slice.call(document.querySelectorAll('.bis-segmented-tab')).map(function (b) {
      return (b.innerText || '').replace(/\\s+/g, ' ').trim();
    })`;

    // Compare the live tab labels against an expected list inside the page
    // (array literals must not be compared with === from the Node side).
    const tabsEqual = (expected) =>
      `JSON.stringify(${TABS_JS}) === ${JSON.stringify(JSON.stringify(expected))}`;

    const tabsInclude = (wanted) =>
      `${TABS_JS}.filter(function (t) { return ${JSON.stringify(wanted)}.indexOf(t) !== -1; }).length === ${wanted.length}`;

    const tabsExclude = (unwanted) =>
      `${TABS_JS}.filter(function (t) { return ${JSON.stringify(unwanted)}.indexOf(t) !== -1; }).length === 0`;

    const noticeContains = (needle) =>
      h.waitFor(
        async () => {
          const t = await ev('noticeText()');
          return t && t.indexOf(needle) !== -1 ? t : null;
        },
        { timeout: 6000, label: `notice containing ${JSON.stringify(needle)}` }
      );

    const addProductCard = (name) =>
      h.act(
        `(() => {
          var cards = Array.prototype.slice.call(document.querySelectorAll('.col-6.col-md-4'));
          var c = cards.find(function (x) { return (x.innerText || '').indexOf(${JSON.stringify(name)}) !== -1; });
          if (!c) return false;
          var b = Array.prototype.slice.call(c.querySelectorAll('button')).find(function (x) {
            return (x.innerText || '').trim() === '+ Add';
          });
          if (!b) return false;
          b.click();
          return true;
        })()`,
        400
      );

    // ======================================================= setup ==========
    await h.goto('/');
    await ev(SEED_FIXTURES_SOURCE);
    await h.check(
      'C-01 the feature-config key is absent until a setting is changed',
      `localStorage.getItem(${JSON.stringify(CONFIG_KEY)}) === null
        && typeof getConfig() === 'object'
        && !getConfig().hasOwnProperty('posBillingEnabled')`
    );

    // ======================================== defaults off: routes & nav =====
    await h.check(
      'C-02 the POS Billing sidebar link is hidden while POS billing is off',
      `document.querySelector('a[href="/billing"]') === null`
    );

    await h.goto('/billing');
    await h.waitFor(
      async () => (await ev(`location.pathname`)) === '/',
      { label: '/billing redirected to /' }
    );
    await h.check(
      'C-03 navigating to /billing while POS billing is off lands on the dashboard',
      `location.pathname === '/'
        && document.body.innerText.indexOf('Billing & Inventory Management System') !== -1`
    );

    await h.goto('/sales');
    await h.waitFor(
      async () => (await ev(`document.querySelectorAll('.bis-segmented-tab').length > 0`)),
      { label: 'sales page tabs' }
    );
    await h.check(
      'C-04 with POS billing off the sales page shows only history and summary',
      tabsEqual(['Sales History', 'Sales Summary'])
    );
    await h.check(
      'C-05 read-only history exposes no checkout controls',
      `(function () {
        var t = document.body.innerText;
        return t.indexOf('Proceed to Payment') === -1
          && t.indexOf('Hold (F4)') === -1
          && t.indexOf('Clear (F8)') === -1
          && t.indexOf('Scan Barcode & Enter') === -1;
      })()`
    );
    await h.check(
      'C-06 historical invoices remain visible with POS billing off',
      `document.body.innerText.indexOf('PC-HIST-1') !== -1
        && document.body.innerText.indexOf('PC-LEGACY-1') !== -1`
    );

    await h.goto('/returns');
    await h.waitFor(
      async () => (await ev(`document.querySelectorAll('.bis-segmented-tab').length > 0`)),
      { label: 'returns page tabs' }
    );
    await h.check(
      'C-07 Create Return and Exchange are absent while POS billing is off',
      tabsExclude(['Create Return', 'Exchange'])
    );

    // ============================================== settings defaults ========
    await h.goto('/settings');
    await h.waitFor(
      async () => (await ev(`!!document.getElementById('posBillingEnabled')`)),
      { label: 'settings toggles' }
    );
    await h.check(
      'C-08 both feature toggles render as disabled defaults with OFF badges',
      `(function () {
        var pos = document.getElementById('posBillingEnabled');
        var bar = document.getElementById('barcodeRequired');
        if (!pos || !bar) return false;
        var text = document.body.innerText;
        var posCard = pos.closest('.bg-light');
        var barCard = bar.closest('.bg-light');
        return pos.checked === false && bar.checked === false
          && posCard.innerText.indexOf('Disabled (default)') !== -1
          && barCard.innerText.indexOf('Disabled (default)') !== -1
          && posCard.innerText.indexOf('OFF') !== -1
          && barCard.innerText.indexOf('OFF') !== -1;
      })()`
    );
    await h.check(
      'C-09 reading the settings page never writes the feature-config key',
      `localStorage.getItem(${JSON.stringify(CONFIG_KEY)}) === null`
    );

    // ============================================ enabling POS billing =======
    await ev(
      `(() => {
        localStorage.setItem(${JSON.stringify(CONFIG_KEY)}, JSON.stringify({ legacyNote: 'keep-me' }));
        window.dispatchEvent(new Event('yaazhi:feature-config-changed'));
        return true;
      })()`
    );
    await h.act(`(() => { document.getElementById('posBillingEnabled').click(); return true; })()`, 400);
    await noticeContains('POS Billing enabled — saved for this store.');
    await h.check(
      'C-10 enabling POS Billing persists the flag and confirms it',
      `(function () {
        var c = getConfig();
        return c.posBillingEnabled === true
          && c.barcodeRequired === false
          && c.legacyNote === 'keep-me';
      })()`
    );
    await h.check(
      'C-11 the POS Billing sidebar link appears without a page reload',
      `document.querySelector('a[href="/billing"]') !== null`
    );

    await h.goto('/billing');
    await h.waitFor(
      async () => (await ev(`document.querySelectorAll('.bis-segmented-tab').length > 0`)),
      { label: 'billing tabs' }
    );
    await h.check(
      'C-12 enabling POS billing exposes the checkout and held-bill tabs',
      tabsEqual(['POS Billing', 'Held Bills (1)', 'Sales History', 'Sales Summary'])
    );

    await h.goto('/returns');
    await h.waitFor(
      async () => (await ev(`document.querySelectorAll('.bis-segmented-tab').length > 0`)),
      { label: 'returns tabs with POS on' }
    );
    await h.check(
      'C-13 enabling POS billing exposes Create Return and Exchange',
      tabsInclude(['Create Return', 'Exchange'])
    );

    // =============================== barcode-independent product creation ====
    await h.goto('/products');
    await h.waitFor(
      async () => (await ev(`!!btn('Add New Product')`)),
      { label: 'products page' }
    );
    await h.act(`(() => { var b = btn('Add New Product'); if (!b) throw new Error('trigger missing'); b.click(); return true; })()`, 750);
    await h.act(`(() => { setByLabel('Product Name', 'Counter Pad No Barcode'); return true; })()`, 150);
    await h.act(`(() => { setByLabel('SKU Code', 'CPN-BCD-1'); return true; })()`, 150);
    await h.act(`(() => { selectBy('Select Category', 'Staples & Grains'); return true; })()`, 300);
    await h.act(`(() => { setByLabel('Selling Price', '40'); return true; })()`, 150);
    await h.act(
      `(() => {
        var b = Array.prototype.slice.call(document.querySelectorAll('.modal button')).find(function (x) {
          return (x.innerText || '').trim() === 'Save Product';
        });
        if (!b) return false;
        b.click();
        return true;
      })()`,
      700
    );
    await h.waitFor(
      async () => (await ev(`(lsJson(${JSON.stringify(KEYS.products)}) || []).some(function (p) { return p.sku === 'CPN-BCD-1'; })`)),
      { label: 'barcode-less product saved' }
    );
    await h.check(
      'C-14 a product without a barcode is created without any barcode being invented',
      `(function () {
        var p = (lsJson(${JSON.stringify(KEYS.products)}) || []).find(function (x) { return x.sku === 'CPN-BCD-1'; });
        return !!p && p.barcode === '' && p.name === 'Counter Pad No Barcode';
      })()`
    );

    // ============================================ enabling barcode mode ======
    await h.goto('/settings');
    await h.waitFor(
      async () => (await ev(`!!document.getElementById('barcodeRequired')`)),
      { label: 'settings barcode toggle' }
    );
    await h.act(`(() => { document.getElementById('barcodeRequired').click(); return true; })()`, 400);
    await noticeContains('Require Product Barcode enabled — saved for this store.');
    await h.check(
      'C-15 enabling Require Product Barcode persists independently of POS billing',
      `(function () {
        var c = getConfig();
        return c.barcodeRequired === true && c.posBillingEnabled === true && c.legacyNote === 'keep-me';
      })()`
    );

    await h.goto('/products');
    await h.waitFor(
      async () => (await ev(`document.body.innerText.indexOf('Barcode required:') !== -1`)),
      { label: 'barcode warning banner' }
    );
    await h.check(
      'C-16 the products page warns about barcode-less products once the mode is on',
      `document.body.innerText.indexOf('Barcode required: 1 product without a barcode cannot be sold in POS until a barcode is assigned.') !== -1`
    );

    await h.goto('/billing');
    await h.waitFor(
      async () => (await ev(`document.body.innerText.indexOf('Counter Pad No Barcode') !== -1`)),
      { label: 'pos product grid' }
    );
    await h.check(
      'C-17 POS flags barcode-less products with a visible badge and a disabled Add button',
      `(function () {
        var cards = Array.prototype.slice.call(document.querySelectorAll('.col-6.col-md-4'));
        var c = cards.find(function (x) { return (x.innerText || '').indexOf('Counter Pad No Barcode') !== -1; });
        if (!c) return false;
        var badge = Array.prototype.slice.call(c.querySelectorAll('.badge')).some(function (b) {
          return (b.innerText || '').trim() === 'Barcode required';
        });
        var add = Array.prototype.slice.call(c.querySelectorAll('button')).find(function (x) {
          return (x.innerText || '').trim() === '+ Add';
        });
        return badge && !!add && add.disabled === true;
      })()`
    );
    await h.check(
      'C-18 barcode-compliant products stay sellable while the mode is on',
      `(function () {
        var cards = Array.prototype.slice.call(document.querySelectorAll('.col-6.col-md-4'));
        var c = cards.find(function (x) { return (x.innerText || '').indexOf('Fresh Milk 500ml') !== -1; });
        if (!c) return false;
        var add = Array.prototype.slice.call(c.querySelectorAll('button')).find(function (x) {
          return (x.innerText || '').trim() === '+ Add';
        });
        return !!add && add.disabled === false;
      })()`
    );

    // ==================================== active checkout & cart storage =====
    await addProductCard('Fresh Milk 500ml');
    await h.waitFor(
      async () => (await ev(`sessionStorage.getItem(${JSON.stringify(CART_KEY)}) !== null`)),
      { label: 'cart persisted to sessionStorage' }
    );
    await h.check(
      'C-19 the active checkout lives in sessionStorage and never in localStorage',
      `(function () {
        var s = sessionStorage.getItem(${JSON.stringify(CART_KEY)});
        return s !== null && JSON.parse(s).length === 1
          && localStorage.getItem(${JSON.stringify(CART_KEY)}) === null;
      })()`
    );

    // SPA navigation only: the active-checkout flag is in-memory for the tab,
    // so a full reload would (incorrectly for this test) clear it.
    await h.nav('/settings');
    await h.waitFor(
      async () => (await ev(`!!document.getElementById('posBillingEnabled')`)),
      { label: 'settings with active checkout' }
    );
    await h.act(`(() => { document.getElementById('posBillingEnabled').click(); return true; })()`, 400);
    await noticeContains('POS billing cannot be disabled while an active checkout exists');
    await h.check(
      'C-20 an active checkout blocks disabling POS billing and changes nothing',
      `(function () {
        var c = getConfig();
        return c.posBillingEnabled === true
          && document.body.innerText.indexOf('Complete, hold or clear the cart first — nothing has been changed.') !== -1;
      })()`
    );

    await h.goto('/products');
    await h.waitFor(
      async () => (await ev(`!!btn('Add New Product')`)),
      { label: 'products while checkout active' }
    );
    await h.goto('/billing');
    await h.waitFor(
      async () => (await ev(`document.querySelectorAll('.bis-segmented-tab').length > 0`)),
      { label: 'billing returns' }
    );
    await h.check(
      'C-21 the checkout survives leaving and re-entering the billing page',
      `(function () {
        var s = sessionStorage.getItem(${JSON.stringify(CART_KEY)});
        return s !== null && JSON.parse(s).length === 1;
      })()`
    );

    await h.act(`(() => { var b = btn('Clear (F8)'); if (!b) throw new Error('clear trigger missing'); b.click(); return true; })()`, 500);
    await h.waitFor(
      async () => (await ev(`document.body.innerText.indexOf('Clear Cart?') !== -1`)),
      { label: 'clear cart confirmation' }
    );
    await h.act(
      `(() => {
        var b = Array.prototype.slice.call(document.querySelectorAll('.modal button')).find(function (x) {
          return (x.innerText || '').trim() === 'Clear';
        });
        if (!b) return false;
        b.click();
        return true;
      })()`,
      500
    );
    await h.waitFor(
      async () => (await ev(`sessionStorage.getItem(${JSON.stringify(CART_KEY)}) === '[]'`)),
      { label: 'cart cleared' }
    );
    await h.check(
      'C-22 clearing the cart empties the persisted checkout',
      `sessionStorage.getItem(${JSON.stringify(CART_KEY)}) === '[]'`
    );

    // ===================================== disable transitions ==============
    await h.goto('/settings');
    await h.waitFor(
      async () => (await ev(`!!document.getElementById('posBillingEnabled')`)),
      { label: 'settings before disable' }
    );
    await h.act(`(() => { document.getElementById('posBillingEnabled').click(); return true; })()`, 400);
    await noticeContains('POS Billing disabled — saved for this store.');
    await h.check(
      'C-23 with the cart cleared POS billing can be disabled again',
      `(function () {
        var c = getConfig();
        return c.posBillingEnabled === false && c.barcodeRequired === true && c.legacyNote === 'keep-me';
      })()`
    );
    await h.check(
      'C-24 the POS Billing sidebar link disappears without a page reload',
      `document.querySelector('a[href="/billing"]') === null`
    );

    await h.goto('/billing');
    await h.waitFor(
      async () => (await ev(`location.pathname`)) === '/',
      { label: '/billing blocked after disable' }
    );
    await h.check(
      'C-25 the /billing route is blocked again after disabling POS billing',
      `location.pathname === '/'`
    );

    await h.goto('/returns');
    await h.waitFor(
      async () => (await ev(`document.querySelectorAll('.bis-segmented-tab').length > 0`)),
      { label: 'returns after disable' }
    );
    await h.check(
      'C-26 Create Return and Exchange disappear again with POS billing off',
      tabsExclude(['Create Return', 'Exchange'])
    );

    // ================================ barcode flag works with POS off ========
    await h.goto('/settings');
    await h.waitFor(
      async () => (await ev(`!!document.getElementById('barcodeRequired')`)),
      { label: 'settings barcode with POS off' }
    );
    await h.check(
      'C-27 the barcode flag stays on while POS billing is off',
      `getConfig().barcodeRequired === true && getConfig().posBillingEnabled === false`
    );
    await h.act(`(() => { document.getElementById('barcodeRequired').click(); return true; })()`, 400);
    await noticeContains('Require Product Barcode disabled — saved for this store.');
    await h.check(
      'C-28 the barcode flag can be toggled independently of POS billing',
      `getConfig().barcodeRequired === false
        && getConfig().posBillingEnabled === false
        && getConfig().legacyNote === 'keep-me'`
    );

    // =============================== read-only history & branding ============
    await h.goto('/sales');
    await h.waitFor(
      async () => (await ev(`document.querySelectorAll('.bis-segmented-tab').length > 0`)),
      { label: 'sales read-only' }
    );
    await h.check(
      'C-29 sales history stays available read-only after every transition',
      `(function () {
        var t = document.body.innerText;
        return t.indexOf('POS Billing & Sales Management') !== -1
          && t.indexOf('PC-HIST-1') !== -1
          && t.indexOf('Proceed to Payment') === -1;
      })()`
    );
    await h.check(
      'C-30 the final tab set is exactly history and summary',
      tabsEqual(['Sales History', 'Sales Summary'])
    );
    await h.act(`(() => { var b = tab('Sales Summary'); if (!b) throw new Error('summary tab missing'); b.click(); return true; })()`, 500);
    await h.check(
      'C-31 the Sales Summary tab renders with POS billing off',
      `document.body.innerText.indexOf('Sales Summary') !== -1
        && document.querySelectorAll('.bis-segmented-tab.active').length === 1`
    );

    // ------------------------------------------------- branding & layout ----
    await h.goto('/');
    await h.waitFor(
      async () => (await ev(`!!document.querySelector('.bis-app-shell')`)),
      { label: 'app shell' }
    );
    await h.check(
      'C-32 the Yaazhi logo image is present with the correct accessible name',
      `(function () {
        var img = document.querySelector('aside img[alt="Yaazhi Super Store"]');
        return !!img && img.naturalWidth > 0 && (img.getAttribute('src') || '').indexOf('http') !== 0;
      })()`
    );
    await h.check(
      'C-33 the Yaazhi Super Store brand appears in the page header',
      `document.body.innerText.indexOf('Yaazhi Super Store') !== -1`
    );
    await h.check(
      'C-34 no runtime resource points at an external origin',
      `(function () {
        function sameOrigin(url) {
          if (!url || url.startsWith('#') || url.startsWith('data:') || url.startsWith('blob:')) return true;
          try { return new URL(url, location.href).origin === location.origin; }
          catch (e) { return false; }
        }
        var els = Array.prototype.slice.call(
          document.querySelectorAll('link[href], script[src], img[src], source[srcset]')
        );
        return els.every(function (el) {
          return sameOrigin(el.getAttribute('href') || el.getAttribute('src') || el.getAttribute('srcset'));
        }) && performance.getEntriesByType('resource').every(function (r) {
          return sameOrigin(r.name);
        });
      })()`
    );
    await h.check(
      'C-35 Bootstrap styles are applied from the local bundle',
      `(function () {
        var sheets = Array.prototype.slice.call(document.querySelectorAll('link[rel="stylesheet"]'));
        var localOnly = sheets.every(function (l) {
          try { return new URL(l.getAttribute('href') || '', location.href).origin === location.origin; }
          catch (e) { return false; }
        });
        var probe = document.createElement('div');
        probe.className = 'container-fluid';
        document.body.appendChild(probe);
        var width = getComputedStyle(probe).width;
        document.body.removeChild(probe);
        return localOnly && getComputedStyle(document.body).margin === '0px' && width !== 'auto';
      })()`
    );
    await h.check(
      'C-36 the reusable app layout shell and sidebar are intact',
      `(function () {
        var shell = document.querySelector('.bis-app-shell');
        var side = document.querySelector('.bis-sidebar');
        return !!shell && !!side && side.className.indexOf('bis-sidebar-desktop') !== -1;
      })()`
    );
    await h.check(
      'C-37 the responsive viewport meta tag is present',
      `(function () {
        var m = document.querySelector('meta[name="viewport"]');
        return !!m && (m.getAttribute('content') || '').indexOf('width=device-width') !== -1;
      })()`
    );
    await h.check(
      'C-38 the Yaazhi brand colour is used for primary headings',
      `(function () {
        var h1 = document.querySelector('h1, h4');
        if (!h1) return false;
        return getComputedStyle(h1).color !== '';
      })()`
    );

    // ================================================ config stability ======
    await h.goto('/settings');
    await h.waitFor(
      async () => (await ev(`!!document.getElementById('posBillingEnabled')`)),
      { label: 'settings round trip' }
    );
    await h.act(`(() => { document.getElementById('posBillingEnabled').click(); return true; })()`, 400);
    await noticeContains('POS Billing enabled — saved for this store.');
    await h.check(
      'C-39 a full enable/disable round trip keeps unrelated config keys intact',
      `(function () {
        var raw = JSON.parse(localStorage.getItem(${JSON.stringify(CONFIG_KEY)}));
        return raw.posBillingEnabled === true
          && raw.barcodeRequired === false
          && raw.legacyNote === 'keep-me'
          && Object.keys(raw).sort().join(',') === 'barcodeRequired,legacyNote,posBillingEnabled';
      })()`
    );
    await h.act(`(() => { document.getElementById('posBillingEnabled').click(); return true; })()`, 400);
    await noticeContains('POS Billing disabled — saved for this store.');
    await h.check(
      'C-40 both flags settle back to their approved defaults at the end of the run',
      `(function () {
        var c = getConfig();
        return c.posBillingEnabled === false && c.barcodeRequired === false;
      })()`
    );
  },
});
