# Prototype regression suites

Repository-owned end-to-end regression tests for the Phase 00 prototype frontend
(Phase 00A foundation, Phase 00B Parts A/B/C). They replace the throw-away
harnesses that used to live in `/tmp` and are the tests to reuse from now on.

## Suites

| Suite | Port | Scope | Historical count | Reconstructed count |
|---|---|---|---|---|
| `part-a.mjs` | 4384 | Phase 00B Part A — POS billing: cart, pricing, discounts, stock deduction, payment flows, failure injection, idempotency | 52 | 44 |
| `part-b.mjs` | 4385 | Phase 00B Part B — first-run emptiness, read-pure loaders, excluded customer-credit and batch/transfer surfaces, returns & exchange, supplier payables, product/customer/supplier/purchase UI flows | 42 | 31 |
| `part-b-dev.mjs` | 4386 | Development-only `window.__yaazhiSeedDemo` opt-in: guarded, non-destructive, refused on re-run | 8 | 8 |
| `part-c.mjs` | 4387 | Phase 00B Part C — POS/Billing and Product Barcode flags: defaults, persistence, route blocking, barcode-independent workflows, enable/disable transitions, active-checkout preservation, read-only sales history, branding/layout | 49 | 40 |

The reconstructed counts differ from the historical ones because these suites are
**reconstructions**: they assert the same invariants but not always one check per
assertion the original scripts made, and a few original checks were collapsed
where they duplicated a stronger neighbouring check. Differences are recorded in
`docs/DEVELOPMENT_PROGRESS.md` and `docs/TESTING_CHECKLIST.md`.

## Prerequisites

- Node.js (tested on v24) and a current Chrome/Chromium at
  `/usr/bin/google-chrome` (override with `CHROME_PATH`).
- `esbuild` available through the existing `vite` dependency (no extra install).
- A current production build, because three of the four suites run against
  `apps/frontend/dist`:

  ```bash
  npm run build:shared
  npm run build:frontend
  npm run build:backend   # not required by these suites, kept for parity
  ```

- `part-b-dev.mjs` starts its own Vite dev server and needs no build step.

No test dependencies are installed. The harness uses the Chrome DevTools Protocol
directly over the page WebSocket.

## Running

From the repository root:

```bash
node tests/prototype/part-a.mjs
node tests/prototype/part-b.mjs
node tests/prototype/part-b-dev.mjs
node tests/prototype/part-c.mjs
```

Port selection (a different port when 4384–4387 are in use):

```bash
node tests/prototype/part-a.mjs --port=4401
YAAZHI_TEST_PORT=4401 node tests/prototype/part-a.mjs
```

`part-b-dev.mjs` uses the same flag/env for the Vite dev-server port (default 4386).

Exit code is `0` only when every check passed. A failing assertion prints
`FAILURE in <suite>: CHECK FAILED: <name>` followed by the page text; an
infrastructure problem prints `ERROR in <suite>: ...` with a stack trace.

## Isolation

- Each run launches its own headless Chrome with a throw-away profile directory
  under the system temp dir, and a throw-away static server serving
  `apps/frontend/dist` with SPA history fallback.
- Nothing is written to your normal browser profile, and your own browser
  storage is never cleared or modified.
- Profiles and servers are killed on exit (including on failure), in reverse
  order of creation; only processes this run created are touched.

## Fixtures

`lib/fixtures.mjs` holds deterministic fixtures injected through the app's own
service layer (via an esbuild bundle of `billingService`, `productService`,
`purchaseService`, `inventoryService`, `salesReturnService`, `customerService`
and `demoDataService`) — never by hand-editing UI state:

- products and stock (`sent-pc`, `fix-rice-1kg`, `fix-milk-500`, `fix-soap`,
  `fix-out-of-stock`), suppliers, historical sales (`PC-HIST-1`, `PC-LEGACY-1`),
  a historical return, a held bill, stock-movement rows, a hidden expiry batch
  and a hidden stock transfer.
- `SEED_FIXTURES_SOURCE` applies them; `SNAPSHOT_SOURCE` serialises every
  operational key so byte-identical reload assertions are possible.
- `KEYS` is the single source of truth for storage key names.

## Expected output

```
=== part-a :: http://127.0.0.1:4384 (chrome profile: /tmp/yaazhi-proto-profile-XXXXXX) ===

PASS A-01 ...
...
part-a: ALL PASS (44 checks, 44.5s)
```

## Limitations

- **Reconstructed, not original.** The original `/tmp/opencode` harnesses were
  lost; these suites re-derive the same coverage from the application source.
  They are not byte-identical replacements.
- **Not covered here** (still owed as manual QA): physical barcode scanners,
  receipt printing (80/58 mm), mixed GST carts, fractional quantities,
  e-payment and split-payment flows, purchase/return forms beyond the automated
  subset, sales-summary reconciliation, and full navigation/branding/responsive
  layout review across viewports.
- **No backend.** All suites exercise the frontend prototype only; localStorage
  and sessionStorage are the persistence layer.
- **Storage-failure injection** patches `Storage.prototype.setItem` in the page
  for a single key and restores it afterwards; it simulates a full/blocked
  storage, not a database failure.
- **Toast timing.** A few pages do not cancel their previous auto-hide timer, so
  a toast can be cleared early when two appear close together. Those assertions
  wait on the deterministic outcome (receipt modal, storage change, inline
  `role="alert"` notice) instead of the toast.

## Troubleshooting

| Symptom | Fix |
|---|---|
| `chrome not found` | Install Chrome/Chromium or set `CHROME_PATH`. |
| `EADDRINUSE` / port in use | Pass `--port=<n>` or `YAAZHI_TEST_PORT=<n>`. |
| Stale build results | Re-run `npm run build:shared && npm run build:frontend`. |
| `esbuild not found` | The suites reuse Vite's transitive `esbuild`; run `npm install`. |
| `part-b-dev` times out on startup | Vite is still starting or port 4386 is taken; use `--port=`. |
| Checks fail only locally | Check you are on branch `mani` with a clean build and no local `localStorage` leakage from a manual session (suites use their own profiles, so this is rare). |
