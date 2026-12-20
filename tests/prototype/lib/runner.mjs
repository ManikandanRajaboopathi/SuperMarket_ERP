// Shared suite runner: browser lifecycle, server lifecycle, exit-code handling.

import path from 'node:path';
import {
  DIST,
  ROOT,
  connectPage,
  launchChrome,
  sleep,
  startStaticServer,
  waitForHttp,
} from './cdp.mjs';
import { Harness } from './harness.mjs';

function argPort(fallback) {
  const fromEnv = Number(process.env.YAAZHI_TEST_PORT);
  if (Number.isInteger(fromEnv) && fromEnv > 0) return fromEnv;
  const flag = process.argv.find((a) => a.startsWith('--port='));
  if (flag) {
    const parsed = Number(flag.slice('--port='.length));
    if (Number.isInteger(parsed) && parsed > 0) return parsed;
  }
  return fallback;
}

/**
 * Run a regression suite against the built frontend (default) or a caller
 * supplied base URL (development-server suites).
 *
 * @param {object} options
 * @param {string} options.name        suite label used in output
 * @param {number} options.port        port for the built-frontend static server
 * @param {string} [options.baseUrl]   run against this URL instead of serving dist
 * @param {number} [options.timeoutMs] per-check budget reporting only
 * @param {(h: Harness) => Promise<void>} options.body
 */
export async function runSuite({ name, port, baseUrl, body }) {
  const started = Date.now();
  const cleanups = [];
  let harness = null;
  let chrome = null;
  let server = null;
  let failure = null;

  try {
    let url = baseUrl;
    if (!url) {
      const chosenPort = argPort(port);
      if (!path.resolve(DIST)) throw new Error('dist path unresolved');
      server = await startStaticServer({ root: DIST, port: chosenPort });
      cleanups.push(() => server.close());
      url = server.url;
      await waitForHttp(`${url}/index.html`, { label: `static server on ${chosenPort}` });
    }

    chrome = await launchChrome();
    cleanups.push(() => chrome.kill());

    const cdp = await connectPage(chrome.port);
    harness = new Harness({ cdp, baseUrl: url, suiteName: name });
    cleanups.push(() => cdp.close());
    await harness.init();

    console.log(`\n=== ${name} :: ${url} (chrome profile: ${chrome.profile}) ===\n`);
    await body(harness);
  } catch (err) {
    failure = err;
  }

  for (const fn of cleanups.reverse()) {
    try {
      await fn();
    } catch {
      // cleanup must not mask the real result
    }
  }

  const seconds = ((Date.now() - started) / 1000).toFixed(1);
  if (failure) {
    console.error(`\n${failure.isCheckFailure ? 'FAILURE' : 'ERROR'} in ${name}: ${failure.message}`);
    if (!failure.isCheckFailure) console.error(failure.stack || '');
    console.error(`\n${name}: FAILED after ${harness ? harness.passed : 0} passing checks (${seconds}s)`);
    process.exitCode = 1;
    return;
  }
  console.log(`\n${name}: ALL PASS (${harness.passed} checks, ${seconds}s)`);
}

export { ROOT, sleep };
