// Browser-session harness for the permanent Phase 00B prototype suites.
// Builds a bundle of the real frontend services (single source of truth) with
// esbuild and injects it plus DOM helpers into every document.

import path from 'node:path';
import { ROOT, sleep } from './cdp.mjs';

const SERVICES = path.join(ROOT, 'apps', 'frontend', 'src', 'services');

// Only pure service modules are bundled. featureConfigService is excluded so the
// bundle stays free of a second React copy; feature flags are asserted through
// localStorage and the Settings UI instead.
const SERVICE_MODULES = [
  'billingService.ts',
  'productService.ts',
  'purchaseService.ts',
  'inventoryService.ts',
  'salesReturnService.ts',
  'customerService.ts',
  'demoDataService.ts',
];

let cachedBundle = null;

export async function buildSvcBundle() {
  if (cachedBundle) return cachedBundle;
  const esbuild = await import('esbuild');
  const entry = SERVICE_MODULES.map(
    (m) => `export * from ${JSON.stringify(path.join(SERVICES, m))};`
  ).join('\n');
  const result = await esbuild.build({
    stdin: { contents: entry, resolveDir: SERVICES, loader: 'ts', sourcefile: 'svc-entry.ts' },
    bundle: true,
    format: 'iife',
    globalName: 'svc',
    platform: 'browser',
    target: 'es2020',
    write: false,
    logLevel: 'silent',
  });
  cachedBundle = result.outputFiles[0].text;
  return cachedBundle;
}

// Helpers are attached to window (not const bindings) so every Runtime.evaluate
// call sees them regardless of global-lexical-environment subtleties, and so they
// survive SPA navigations (re-injected on full loads via
// Page.addScriptToEvaluateOnNewDocument).
const PAGE_HELPERS = String.raw`
;(function () {
  var H = {};
  H.txt = function () { return document.body ? document.body.innerText : ''; };
  H.q = function (sel) { return document.querySelector(sel); };
  H.all = function (sel) { return Array.prototype.slice.call(document.querySelectorAll(sel)); };
  H.visible = function (el) { return !!(el && el.offsetParent !== null); };
  H.btn = function (t) {
    return H.all('button, a, [role="button"]').find(function (b) {
      return (b.innerText || '').replace(/\s+/g, ' ').trim().startsWith(t);
    });
  };
  H.btns = function (t) {
    return H.all('button, a, [role="button"]').filter(function (b) {
      return (b.innerText || '').replace(/\s+/g, ' ').trim().startsWith(t);
    });
  };
  H.click = function (el) {
    if (!el) throw new Error('click: element not found');
    el.click();
    return true;
  };
  H.set = function (el, value) {
    if (!el || !el.constructor || !el.constructor.prototype) throw new Error('set: element not found');
    // Native value setter of the element's own prototype (input, textarea or select).
    var proto = el.constructor.prototype;
    var descriptor = Object.getOwnPropertyDescriptor(proto, 'value');
    if (!descriptor || !descriptor.set) throw new Error('set: element has no value setter');
    descriptor.set.call(el, value);
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
    return true;
  };
  H.setv = function (sel, value) { return H.set(document.querySelector(sel), value); };
  // Open the index-th CustomSelect (button.form-select) then choose an item.
  // Async: React renders the menu on the tick after the click.
  H.selectAt = async function (index, itemText) {
    var buttons = H.all('button.form-select');
    var btn = buttons[index];
    if (!btn) throw new Error('selectAt: no form-select at index ' + index + ' (found ' + buttons.length + ')');
    btn.click();
    await new Promise(function (r) { setTimeout(r, 0); });
    var items = H.all('.dropdown-item');
    var item = items.find(function (b) { return (b.innerText || '').trim() === itemText; })
      || items.find(function (b) { return (b.innerText || '').trim().indexOf(itemText) !== -1; });
    if (!item) throw new Error('selectAt: dropdown item not found: ' + itemText);
    item.click();
    return true;
  };
  // Choose an item inside the CustomSelect matched either by its current label
  // or by the <label> rendered above it in the same field wrapper.
  H.selectBy = async function (buttonIncludes, itemText) {
    var buttons = H.all('button.form-select');
    var btn = null;
    for (var i = 0; i < buttons.length; i++) {
      var b = buttons[i];
      if ((b.innerText || '').indexOf(buttonIncludes) !== -1) { btn = b; break; }
      var host = b.parentElement && b.parentElement.parentElement;
      var lab = host && host.querySelector('label');
      if (lab && (lab.innerText || '').indexOf(buttonIncludes) !== -1) { btn = b; break; }
    }
    if (!btn) throw new Error('selectBy: no form-select matching ' + buttonIncludes);
    btn.click();
    await new Promise(function (r) { setTimeout(r, 0); });
    var items = H.all('.dropdown-item');
    var item = items.find(function (b) { return (b.innerText || '').trim() === itemText; })
      || items.find(function (b) { return (b.innerText || '').trim().indexOf(itemText) !== -1; });
    if (!item) throw new Error('selectBy: dropdown item not found: ' + itemText);
    item.click();
    return true;
  };
  H.stock = function () { return window.svc ? svc.loadStockMap() : {}; };
  H.ls = function (key) { return localStorage.getItem(key); };
  H.lsJson = function (key) {
    var raw = localStorage.getItem(key);
    if (raw === null) return null;
    try { return JSON.parse(raw); } catch (e) { return raw; }
  };
  // Feature flags: write localStorage and notify same-tab subscribers exactly as
  // featureConfigService.saveFeatureConfig does (without importing React).
  H.setConfig = function (pos, barcode) {
    var cur = {};
    try { cur = JSON.parse(localStorage.getItem('yaazhi_feature_config_v1') || '{}') || {}; }
    catch (e) { cur = {}; }
    if (typeof pos === 'boolean') cur.posBillingEnabled = pos;
    if (typeof barcode === 'boolean') cur.barcodeRequired = barcode;
    localStorage.setItem('yaazhi_feature_config_v1', JSON.stringify(cur));
    window.dispatchEvent(new Event('yaazhi:feature-config-changed'));
    return true;
  };
  H.getConfig = function () {
    try { return JSON.parse(localStorage.getItem('yaazhi_feature_config_v1') || '{}') || {}; }
    catch (e) { return {}; }
  };
  // Segmented page tabs (billing / inventory / returns / products / purchases).
  H.tab = function (t) {
    return H.all('.bis-segmented-tab').find(function (b) {
      return (b.innerText || '').replace(/\s+/g, ' ').trim().startsWith(t);
    });
  };
  H.tabClick = function (t) {
    var el = H.tab(t);
    if (!el) throw new Error('tab not found: ' + t);
    el.click();
    return true;
  };
  // POS product card (name element carries title={p.name}).
  H.pcard = function (name) {
    var el = document.querySelector('[title="' + name + '"]');
    if (!el) return null;
    return el.closest('.border.rounded-3') || (el.parentElement && el.parentElement.parentElement);
  };
  H.addBy = function (name) {
    var card = H.pcard(name);
    if (!card) throw new Error('product card not found: ' + name);
    var btn = Array.prototype.slice.call(card.querySelectorAll('button')).find(function (b) {
      return b.innerText.indexOf('+ Add') !== -1;
    });
    if (!btn) throw new Error('+ Add button not found for ' + name);
    btn.click();
    return true;
  };
  // Inventory history type filter dropdown lives inside the History tab.
  // Async: React renders the menu on the tick after the click.
  H.typeFilter = async function (label) {
    var btn = H.all('button.form-select').find(function (b) {
      return (b.innerText || '').indexOf('All Transaction Types') !== -1
        || (b.innerText || '').indexOf('All Types') !== -1;
    });
    if (!btn) {
      var selects = H.all('button.form-select');
      btn = selects[selects.length - 1];
    }
    btn.click();
    await new Promise(function (r) { setTimeout(r, 0); });
    var items = H.all('.dropdown-item');
    var item = items.find(function (b) { return (b.innerText || '').trim() === label; })
      || items.find(function (b) { return (b.innerText || '').trim().indexOf(label) !== -1; });
    if (!item) throw new Error('type filter item not found: ' + label);
    item.click();
    return true;
  };
  // Set the first input/textarea associated with a label containing labelText.
  H.setByLabel = function (labelText, value) {
    var labels = H.all('label');
    for (var i = 0; i < labels.length; i++) {
      var l = labels[i];
      if ((l.innerText || '').indexOf(labelText) === -1) continue;
      var host = l.parentElement;
      var input = (host && host.querySelector('input, textarea')) || l.nextElementSibling;
      if (!input || !input.tagName || input.tagName !== 'INPUT') continue;
      H.set(input, String(value));
      return true;
    }
    throw new Error('setByLabel: input not found for label ' + labelText);
  };
  // Close the topmost overlay: icon close button first, then a text Close button.
  H.closeModal = function () {
    var icon = document.querySelector('.modal .bis-modal-close-btn');
    if (icon) { icon.click(); return true; }
    var b = Array.prototype.slice.call(document.querySelectorAll('.modal button')).find(function (x) {
      return (x.innerText || '').trim() === 'Close';
    });
    if (b) { b.click(); return true; }
    return false;
  };
  // Pick a native <select> option by its visible text.
  H.pickOption = function (selectIndex, optionText) {
    var sels = H.all('select');
    var sel = sels[selectIndex];
    if (!sel) throw new Error('pickOption: no select at index ' + selectIndex);
    var opt = Array.prototype.slice.call(sel.options).find(function (o) {
      return (o.textContent || '').trim() === optionText;
    }) || Array.prototype.slice.call(sel.options).find(function (o) {
      return (o.textContent || '').trim().indexOf(optionText) !== -1;
    });
    if (!opt) throw new Error('pickOption: option not found: ' + optionText);
    H.set(sel, opt.value);
    return true;
  };
  // ---- POS billing flow helpers ----
  H.cartRow = function (name) {
    var inputs = H.all('input.form-control-sm.text-center.px-1');
    for (var i = 0; i < inputs.length; i++) {
      var row = inputs[i].closest('tr');
      if (row && (row.innerText || '').indexOf(name) !== -1) return row;
    }
    return null;
  };
  H.setCartQty = function (name, qty) {
    var row = H.cartRow(name);
    if (!row) throw new Error('cart row not found: ' + name);
    var input = row.querySelector('input');
    if (!input) throw new Error('cart qty input not found: ' + name);
    H.set(input, String(qty));
    return true;
  };
  H.discountInput = function () { return document.querySelector('input[aria-invalid]'); };
  H.discountToggle = function () {
    var input = H.discountInput();
    if (!input) throw new Error('discount input not found');
    var btn = input.closest('.d-flex').querySelector('button');
    if (!btn) throw new Error('discount type toggle not found');
    btn.click();
    return true;
  };
  H.summaryValue = function (label) {
    var spans = H.all('div.bg-light.rounded.border span, div.p-2 span');
    for (var i = 0; i < spans.length; i++) {
      var s = spans[i];
      if ((s.previousElementSibling && s.previousElementSibling.innerText === label) ||
          (s.previousElementSibling && (s.previousElementSibling.innerText || '').indexOf(label) === 0)) {
        return (s.innerText || '').trim();
      }
    }
    // Fallback: line-based scan of the summary block.
    var text = H.txt();
    var m = text.match(new RegExp(label + '\\s*\\n?\\s*(₹[^\\n]*)'));
    return m ? m[1].trim() : '';
  };
  H.grandTotal = function () { return H.summaryValue('Grand Total'); };
  H.cartSummaryLine = function () {
    var m = H.txt().match(/Subtotal \(\d+ items?[^)]*\)/);
    return m ? m[0] : '';
  };
  // Open a CustomSelect, read its option labels, then close it again.
  H.selectOptions = async function (buttonIncludes) {
    var buttons = H.all('button.form-select');
    var btn = null;
    for (var i = 0; i < buttons.length; i++) {
      var b = buttons[i];
      if ((b.innerText || '').indexOf(buttonIncludes) !== -1) { btn = b; break; }
      var host = b.parentElement && b.parentElement.parentElement;
      var lab = host && host.querySelector('label');
      if (lab && (lab.innerText || '').indexOf(buttonIncludes) !== -1) { btn = b; break; }
    }
    if (!btn) throw new Error('selectOptions: no form-select matching ' + buttonIncludes);
    btn.click();
    await new Promise(function (r) { setTimeout(r, 0); });
    var texts = H.all('.dropdown-item').map(function (x) {
      return (x.innerText || '').trim();
    });
    btn.click();
    return texts;
  };
  H.cartEmpty = function () {
    return H.all('input.form-control-sm.text-center.px-1').length === 0;
  };
  // Payment modal: open, pick a single method, tender cash, confirm.
  H.payMethod = function (method) {
    var btn = H.all('.modal button').find(function (b) {
      return (b.innerText || '').replace(/\s+/g, ' ').trim() === method;
    });
    if (!btn) throw new Error('payment method button not found: ' + method);
    btn.click();
    return true;
  };
  H.payReceived = function (amount) {
    var lab = H.all('.modal label').find(function (l) {
      return (l.innerText || '').indexOf('Amount Received') !== -1;
    });
    if (!lab) throw new Error('Amount Received label not found');
    var input = lab.parentElement.querySelector('input');
    if (!input) throw new Error('Amount Received input not found');
    H.set(input, String(amount));
    return true;
  };
  H.payChange = function () {
    var lab = H.all('.modal span').find(function (s) {
      return (s.innerText || '').trim() === 'Change / Balance';
    });
    if (!lab || !lab.nextElementSibling) return '';
    return (lab.nextElementSibling.innerText || '').trim();
  };
  H.payConfirm = function () {
    var btn = H.all('.modal button').find(function (b) {
      return (b.innerText || '').indexOf('Confirm & Generate Bill') !== -1;
    });
    if (!btn) throw new Error('Confirm & Generate Bill button not found');
    if (btn.disabled) throw new Error('Confirm & Generate Bill button is disabled');
    btn.click();
    return true;
  };
  H.toastText = function () {
    var t = document.querySelector('.position-fixed.alert');
    return t ? (t.innerText || '').trim() : '';
  };
  H.alertText = function () {
    var a = document.querySelector('.alert.alert-warning[role="alert"], .alert.alert-danger[role="alert"]');
    return a ? (a.innerText || '').trim() : '';
  };
  // Every visible [role="alert"] message, joined. Pages differ: some use a
  // fixed-position toast, others an inline role="alert" notice.
  H.noticeText = function () {
    var els = Array.prototype.slice.call(document.querySelectorAll('[role="alert"]'));
    return els
      .map(function (e) { return (e.innerText || '').trim(); })
      .filter(Boolean)
      .join(' | ');
  };
  // Sales are stored newest-first (completeSaleTransaction prepends).
  H.lastInvoice = function () {
    var sales = H.lsJson('yaazhi_sales_v1');
    return sales && sales.length ? sales[0] : null;
  };
  H.invoiceByNumber = function (num) {
    var sales = H.lsJson('yaazhi_sales_v1') || [];
    return sales.find(function (s) { return s.invoiceNumber === num; }) || null;
  };
  // Keyboard shortcut dispatch (listeners live on window).
  H.key = function (k) {
    window.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true }));
    return true;
  };
  // Fault injection: make one storage key throw on write until restored.
  H.failWrite = function (key) {
    if (window.__origSetItem) return false;
    var orig = Storage.prototype.setItem;
    window.__origSetItem = orig;
    Storage.prototype.setItem = function (k, v) {
      if (k === key) throw new Error('Simulated storage failure for ' + key);
      return orig.call(this, k, v);
    };
    return true;
  };
  H.clearFailWrite = function () {
    if (!window.__origSetItem) return false;
    Storage.prototype.setItem = window.__origSetItem;
    window.__origSetItem = null;
    return true;
  };
  // First-write vs later-write injection for a key (retry semantics differ).
  H.failWriteOnce = function (key) {
    if (window.__origSetItemOnce) return false;
    var orig = Storage.prototype.setItem;
    window.__origSetItemOnce = orig;
    var pending = 1;
    Storage.prototype.setItem = function (k, v) {
      if (k === key && pending > 0) {
        pending -= 1;
        throw new Error('Simulated first-write failure for ' + key);
      }
      return orig.call(this, k, v);
    };
    return true;
  };
  window.__h = H;
  window.txt = H.txt; window.q = H.q; window.all = H.all; window.btn = H.btn;
  window.btns = H.btns; window.click = H.click; window.set = H.set; window.setv = H.setv;
  window.selectAt = H.selectAt; window.selectBy = H.selectBy;
  window.stock = H.stock; window.ls = H.ls; window.lsJson = H.lsJson;
  window.setConfig = H.setConfig; window.getConfig = H.getConfig;
  window.tab = H.tab; window.tabClick = H.tabClick;
  window.pcard = H.pcard; window.addBy = H.addBy; window.typeFilter = H.typeFilter;
  window.setCartQty = H.setCartQty; window.cartRow = H.cartRow;
  window.setByLabel = H.setByLabel; window.closeModal = H.closeModal; window.pickOption = H.pickOption;
  window.discountInput = H.discountInput; window.discountToggle = H.discountToggle;
  window.summaryValue = H.summaryValue; window.grandTotal = H.grandTotal;
  window.cartSummaryLine = H.cartSummaryLine; window.cartEmpty = H.cartEmpty;
  window.selectOptions = H.selectOptions;
  window.payMethod = H.payMethod; window.payReceived = H.payReceived;
  window.payChange = H.payChange; window.payConfirm = H.payConfirm;
  window.toastText = H.toastText; window.alertText = H.alertText; window.noticeText = H.noticeText;
  window.lastInvoice = H.lastInvoice; window.invoiceByNumber = H.invoiceByNumber;
  window.key = H.key;
  window.failWrite = H.failWrite; window.clearFailWrite = H.clearFailWrite;
  window.failWriteOnce = H.failWriteOnce;
})();
`;

export class Harness {
  constructor({ cdp, baseUrl, suiteName }) {
    this.cdp = cdp;
    this.baseUrl = baseUrl.replace(/\/$/, '');
    this.suiteName = suiteName;
    this.passed = 0;
    this.injectedSource = null;
  }

  async init() {
    await this.cdp.send('Page.enable');
    await this.cdp.send('Runtime.enable');
    await this.cdp.send('Emulation.setDeviceMetricsOverride', {
      width: 1440,
      height: 960,
      deviceScaleFactor: 1,
      mobile: false,
    });
    const bundle = await buildSvcBundle();
    this.injectedSource = bundle + '\n;\n' + PAGE_HELPERS;
    await this.cdp.send('Page.addScriptToEvaluateOnNewDocument', {
      source: this.injectedSource,
    });
    // Seed the current (about:blank) document too.
    await this.evaluate(this.injectedSource);
  }

  async evaluate(expression, { awaitPromise = true } = {}) {
    const result = await this.cdp.send('Runtime.evaluate', {
      expression,
      awaitPromise,
      returnByValue: true,
      userGesture: true,
    });
    if (result.exceptionDetails) {
      const detail =
        (result.exceptionDetails.exception && result.exceptionDetails.exception.description) ||
        result.exceptionDetails.text ||
        'unknown exception';
      throw new Error(`page evaluation failed: ${detail}\n  expression: ${String(expression).slice(0, 300)}`);
    }
    return result.result ? result.result.value : undefined;
  }

  async sleep(ms) {
    return sleep(ms);
  }

  async waitFor(predicate, { timeout = 20000, interval = 100, label = 'condition' } = {}) {
    const deadline = Date.now() + timeout;
    let last;
    while (Date.now() < deadline) {
      try {
        last = await predicate();
        if (last) return last;
      } catch (err) {
        last = err.message;
      }
      await sleep(interval);
    }
    throw new Error(`Timed out waiting for ${label} (last: ${JSON.stringify(last)})`);
  }

  /**
   * Assert an expression in the page; throw (non-zero exit) on failure.
   * The expression is awaited, so helpers returning promises may be used
   * directly (e.g. `await selectOptions('Refund Method')`).
   */
  async check(name, expression) {
    let ok = false;
    try {
      ok = await this.evaluate(`(async () => { const v = await (${expression}); return Boolean(v); })()`);
    } catch {
      ok = false;
    }
    if (!ok) {
      let text = '';
      try {
        text = await this.evaluate(`(document.body ? document.body.innerText : '').slice(0, 900)`);
      } catch {
        text = '<page text unavailable>';
      }
      const error = new Error(`CHECK FAILED: ${name}\n--- page text ---\n${text}`);
      error.checkName = name;
      error.isCheckFailure = true;
      throw error;
    }
    this.passed += 1;
    console.log(`PASS ${name}`);
  }

  /** Run an in-page action, then settle. */
  async act(code, waitMs = 90) {
    await this.evaluate(code);
    if (waitMs > 0) await sleep(waitMs);
  }

  /** Click a segmented page tab by its visible label prefix. */
  async tabClick(name, waitMs = 220) {
    await this.evaluate(`tabClick(${JSON.stringify(name)})`);
    if (waitMs > 0) await sleep(waitMs);
  }

  async currentPath() {
    return this.evaluate('location.pathname');
  }

  /**
   * SPA navigation: click a sidebar/nav link and wait for the path to change.
   * Falls back to a full document navigation when no visible link matches.
   */
  async nav(target) {
    const want = target.startsWith('/') ? target : `/${target}`;
    const found = await this.evaluate(`(() => {
      const want = ${JSON.stringify(want)};
      const links = Array.prototype.slice.call(document.querySelectorAll('a[href]'));
      const link = links.find((a) => a.getAttribute('href') === want && a.offsetParent !== null);
      if (link) { link.click(); return true; }
      return false;
    })()`);
    if (!found) {
      await this.goto(want);
      return;
    }
    await this.waitFor(async () => (await this.currentPath()) === want, {
      label: `SPA path ${want}`,
    });
    await sleep(180); // let effects settle after route render
  }

  /** Full document navigation (used for route-guard / redirect assertions). */
  async goto(target) {
    const url = target.startsWith('http') ? target : this.baseUrl + (target.startsWith('/') ? target : `/${target}`);
    await this.cdp.send('Page.navigate', { url });
    await this.waitFor(
      async () => {
        const ready = await this.evaluate('document.readyState');
        return ready === 'complete' || ready === 'interactive';
      },
      { label: `load ${url}` }
    );
    await this.waitFor(
      async () => {
        const hasRoot = await this.evaluate('!!document.getElementById("root") && document.getElementById("root").children.length > 0');
        return hasRoot;
      },
      { label: `app render at ${url}` }
    );
    await sleep(220);
  }

  /** Reload the current document (storage persistence assertions). */
  async reload() {
    await this.cdp.send('Page.reload', { ignoreCache: true });
    await this.waitFor(
      async () => {
        const ready = await this.evaluate('document.readyState');
        return ready === 'complete' || ready === 'interactive';
      },
      { label: 'reload' }
    );
    await this.waitFor(
      async () =>
        await this.evaluate('!!document.getElementById("root") && document.getElementById("root").children.length > 0'),
      { label: 'app render after reload' }
    );
    await sleep(220);
  }

  async pathIs(want) {
    return (await this.currentPath()) === want;
  }
}
