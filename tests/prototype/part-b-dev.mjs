#!/usr/bin/env node
// Part B (dev) — the development-only demo-data opt-in helper.
//
// The production bundle must never expose a seeding helper (covered by part-b
// B-03). This suite runs the app through the Vite development server instead,
// where `window.__yaazhiSeedDemo` exists, and verifies the opt-in is a single
// guarded, non-destructive action.
//
// Usage (from the repository root):
//   node tests/prototype/part-b-dev.mjs [--port=4386]
//   YAAZHI_TEST_PORT=4402 node tests/prototype/part-b-dev.mjs
//
// Spawns its own Vite dev server; no other build step is required.

import path from 'node:path';
import { spawn } from 'node:child_process';
import { runSuite, ROOT } from './lib/runner.mjs';
import { waitForHttp } from './lib/cdp.mjs';
import { SNAPSHOT_SOURCE, KEYS } from './lib/fixtures.mjs';

const FALLBACK_PORT = 4386;

function pickPort() {
  const fromEnv = Number(process.env.YAAZHI_TEST_PORT);
  if (Number.isInteger(fromEnv) && fromEnv > 0) return fromEnv;
  const flag = process.argv.find((a) => a.startsWith('--port='));
  if (flag) {
    const parsed = Number(flag.slice('--port='.length));
    if (Number.isInteger(parsed) && parsed > 0) return parsed;
  }
  return FALLBACK_PORT;
}

const PORT = pickPort();
const BASE_URL = `http://127.0.0.1:${PORT}`;

const viteBin = path.join(ROOT, 'node_modules', 'vite', 'bin', 'vite.js');
if (!viteBin) throw new Error('vite binary not found; run npm install first');

const devServer = spawn(
  process.execPath,
  [viteBin, '--port', String(PORT), '--strictPort', '--host', '127.0.0.1'],
  {
    cwd: path.join(ROOT, 'apps', 'frontend'),
    env: { ...process.env, BROWSER: 'none' },
    stdio: ['ignore', 'pipe', 'pipe'],
  }
);

let serverLog = '';
devServer.stdout.on('data', (d) => { serverLog += d.toString(); });
devServer.stderr.on('data', (d) => { serverLog += d.toString(); });

let exitCode = 0;

try {
  await waitForHttp(`${BASE_URL}/`, { timeoutMs: 60000, label: `vite dev server on ${PORT}` });

  await runSuite({
    name: 'part-b-dev',
    port: PORT,
    baseUrl: BASE_URL,
    body: async (h) => {
      const ev = (expr) => h.evaluate(expr);

      await h.goto('/');
      await h.waitFor(
        async () => (await ev(`typeof window.__yaazhiSeedDemo === 'function'`)),
        { timeout: 30000, label: 'dev seeding helper' }
      );

      // -------------------------------------------------- D-01 helper only in dev
      await h.check(
        'D-01 the development bundle exposes the opt-in seeding helper',
        `typeof window.__yaazhiSeedDemo === 'function'`
      );

      // ------------------------------------------- D-02 first call seeds the app
      const first = await ev(`window.__yaazhiSeedDemo()`);
      await h.check(
        'D-02 the first call installs demo data and reports success',
        `(function () {
          var r = ${JSON.stringify(first)};
          var arrays = [
            ${JSON.stringify(KEYS.products)}, ${JSON.stringify(KEYS.customers)}, ${JSON.stringify(KEYS.sales)},
            ${JSON.stringify(KEYS.held)}, ${JSON.stringify(KEYS.returns)}, ${JSON.stringify(KEYS.stockTx)},
          ];
          var filled = arrays.every(function (k) {
            var v = lsJson(k);
            return Array.isArray(v) && v.length > 0;
          }) && Object.keys(lsJson(${JSON.stringify(KEYS.stock)}) || {}).length > 0;
          return r && r.success === true
            && r.message.indexOf('Demo data installed') === 0
            && filled;
        })()`
      );

      // --------------------------------------- D-03 seeded data is visible in UI
      await h.nav('/products');
      await h.waitFor(
        async () => (await ev(`document.body.innerText.indexOf('Premium Toor Dal 1kg') !== -1`)),
        { label: 'seeded product row' }
      );
      await h.check(
        'D-03 seeded products appear on the Products page',
        `document.body.innerText.indexOf('Premium Toor Dal 1kg') !== -1
          && document.body.innerText.indexOf('YSS-DEMO-001') !== -1`
      );

      await h.nav('/sales');
      await h.waitFor(
        async () => (await ev(`document.body.innerText.indexOf('INV-DEMO-1001') !== -1`)),
        { label: 'seeded invoice row' }
      );
      await h.check(
        'D-04 seeded invoices appear in the Sales History',
        `document.body.innerText.indexOf('INV-DEMO-1001') !== -1
          && document.body.innerText.indexOf('INV-DEMO-1002') !== -1`
      );

      // ------------------------------------ D-05/D-06 second call is refused
      await h.goto('/');
      const snapshotBefore = await ev(SNAPSHOT_SOURCE);
      const second = await ev(`window.__yaazhiSeedDemo()`);
      await h.check(
        'D-05 a second call refuses to seed over existing data',
        `(function () {
          var r = ${JSON.stringify(second)};
          return r && r.success === false
            && r.message.indexOf('Refusing to seed') === 0
            && r.message.indexOf('Nothing was changed') !== -1;
        })()`
      );
      const snapshotAfter = await ev(SNAPSHOT_SOURCE);
      await h.check(
        'D-06 the refused call leaves every storage key byte-identical',
        `${JSON.stringify(snapshotAfter)} === ${JSON.stringify(snapshotBefore)}`
      );

      // --------------------------------------- D-07 demo ledger self-consistency
      await h.check(
        'D-07 seeded stock balances equal the sum of their stock movements',
        `(function () {
          var stock = lsJson(${JSON.stringify(KEYS.stock)}) || {};
          var txs = lsJson(${JSON.stringify(KEYS.stockTx)}) || [];
          var sums = {};
          txs.forEach(function (t) {
            sums[t.productId] = (sums[t.productId] || 0) + t.quantityChange;
          });
          var keys = Object.keys(stock);
          return keys.length > 0 && keys.every(function (k) {
            return (sums[k] || 0) === stock[k];
          });
        })()`
      );

      // ------------------------------------- D-08 canonical records survive seed
      await h.check(
        'D-08 the walk-in customer and the five reference categories survive seeding',
        `(function () {
          var cs = lsJson(${JSON.stringify(KEYS.customers)}) || [];
          var cats = lsJson('yaazhi_categories_v1') || [];
          return cs.some(function (c) { return c.id === 'cust-walkin' && c.name === 'Walk-in Customer'; })
            && cats.length === 5;
        })()`
      );
    },
  });
} catch (err) {
  console.error(`\npart-b-dev: ERROR ${err.stack || err.message}`);
  if (serverLog) console.error(`--- vite output ---\n${serverLog.slice(-4000)}`);
  exitCode = 1;
} finally {
  devServer.kill('SIGTERM');
  await new Promise((resolve) => {
    const timer = setTimeout(() => {
      try { devServer.kill('SIGKILL'); } catch { /* already gone */ }
      resolve();
    }, 5000);
    devServer.once('exit', () => {
      clearTimeout(timer);
      resolve();
    });
  });
}

process.exitCode = exitCode || process.exitCode || 0;
