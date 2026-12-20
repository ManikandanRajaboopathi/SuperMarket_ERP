// Chrome DevTools Protocol client + static preview server for the permanent
// Phase 00B prototype regression suites. Uses only Node built-ins and the
// system Chrome/Chromium binary — no npm dependencies.

import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
export const DIST = path.join(ROOT, 'apps', 'frontend', 'dist');

export const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** Locate a Chrome/Chromium binary without hardcoding machine-specific paths. */
export function resolveChrome() {
  const explicit = process.env.CHROME_PATH || process.env.YAAZHI_CHROME;
  const candidates = explicit
    ? [explicit]
    : ['google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser', 'chrome'];
  for (const candidate of candidates) {
    try {
      const probe = spawnSync(candidate, ['--version'], { stdio: 'ignore' });
      if (probe.status === 0) return candidate;
    } catch {
      // try next candidate
    }
  }
  throw new Error(
    'Chrome/Chromium not found. Install Google Chrome or set CHROME_PATH to a Chrome binary.'
  );
}

/** Minimal CDP connection over the page-level WebSocket target. */
export class CDP {
  constructor(ws) {
    this.ws = ws;
    this.id = 0;
    this.pending = new Map();
    this.listeners = new Map();
    ws.addEventListener('message', (event) => {
      let msg;
      try {
        msg = JSON.parse(event.data);
      } catch {
        return;
      }
      if (typeof msg.id === 'number') {
        const entry = this.pending.get(msg.id);
        if (!entry) return;
        this.pending.delete(msg.id);
        if (msg.error) entry.reject(new Error(`${entry.method}: ${msg.error.message}`));
        else entry.resolve(msg.result);
      } else if (msg.method) {
        const handlers = this.listeners.get(msg.method);
        if (handlers) for (const fn of [...handlers]) fn(msg.params);
      }
    });
  }

  send(method, params = {}) {
    const id = ++this.id;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject, method });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }

  on(method, fn) {
    if (!this.listeners.has(method)) this.listeners.set(method, []);
    this.listeners.get(method).push(fn);
    return () => {
      const list = this.listeners.get(method) || [];
      const idx = list.indexOf(fn);
      if (idx >= 0) list.splice(idx, 1);
    };
  }

  close() {
    try {
      this.ws.close();
    } catch {
      // already closed
    }
  }
}

/**
 * Launch headless Chrome with a throwaway profile under the OS temp dir.
 * The profile directory is created by this process and removed by kill().
 */
export async function launchChrome({ chromePath } = {}) {
  const bin = chromePath || resolveChrome();
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'yaazhi-proto-profile-'));
  const args = [
    '--headless=new',
    '--remote-debugging-port=0',
    `--user-data-dir=${profile}`,
    '--no-first-run',
    '--no-default-browser-check',
    '--disable-features=Translate,BackForwardCache',
    '--disable-background-timer-throttling',
    '--disable-renderer-backgrounding',
    '--disable-sync',
    '--metrics-recording-only',
    '--window-size=1440,960',
    '--hide-scrollbars',
    'about:blank',
  ];
  const proc = spawn(bin, args, { stdio: ['ignore', 'ignore', 'pipe'] });
  let stderrTail = '';
  proc.stderr.on('data', (chunk) => {
    stderrTail = (stderrTail + chunk.toString()).slice(-2000);
  });

  const portFile = path.join(profile, 'DevToolsActivePort');
  const deadline = Date.now() + 30000;
  let port = 0;
  while (Date.now() < deadline) {
    if (proc.exitCode !== null) {
      throw new Error(`Chrome exited early (code ${proc.exitCode}): ${stderrTail}`);
    }
    try {
      const [firstLine] = fs.readFileSync(portFile, 'utf8').split('\n');
      const parsed = Number(firstLine);
      if (Number.isInteger(parsed) && parsed > 0) {
        port = parsed;
        break;
      }
    } catch {
      // not written yet
    }
    await sleep(150);
  }
  if (!port) throw new Error(`Chrome DevTools port never became ready. ${stderrTail}`);

  const killed = { done: false };
  const kill = async () => {
    if (killed.done) return;
    killed.done = true;
    try {
      proc.kill('SIGTERM');
    } catch {
      // already dead
    }
    const grace = Date.now() + 5000;
    while (proc.exitCode === null && Date.now() < grace) await sleep(100);
    if (proc.exitCode === null) {
      try {
        proc.kill('SIGKILL');
      } catch {
        // already dead
      }
    }
    fs.rmSync(profile, { recursive: true, force: true });
  };
  return { proc, profile, port, kill, chromePath: bin };
}

/** Attach to the first page target of a running Chrome instance. */
export async function connectPage(chromePort) {
  const response = await fetch(`http://127.0.0.1:${chromePort}/json/list`);
  const targets = await response.json();
  const page = targets.find((t) => t.type === 'page');
  if (!page || !page.webSocketDebuggerUrl) throw new Error('No debuggable page target found.');
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    ws.addEventListener('open', resolve, { once: true });
    ws.addEventListener('error', () => reject(new Error('WebSocket connection failed')), {
      once: true,
    });
  });
  return new CDP(ws);
}

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.map': 'application/json',
  '.txt': 'text/plain; charset=utf-8',
  '.csv': 'text/csv; charset=utf-8',
};

/**
 * Dependency-free static server for a built Vite SPA (dist/) with history
 * fallback, mirroring `vite preview` behaviour.
 */
export function startStaticServer({ root, port, host = '127.0.0.1' }) {
  const rootResolved = path.resolve(root);
  const server = http.createServer((req, res) => {
    let pathname;
    try {
      pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
    } catch {
      res.writeHead(400);
      res.end('Bad request');
      return;
    }
    const candidate = path.join(rootResolved, pathname);
    if (candidate !== rootResolved && !candidate.startsWith(rootResolved + path.sep)) {
      res.writeHead(403);
      res.end('Forbidden');
      return;
    }
    let filePath = candidate;
    try {
      if (fs.statSync(filePath).isDirectory()) filePath = path.join(filePath, 'index.html');
    } catch {
      filePath = path.join(rootResolved, 'index.html'); // SPA history fallback
    }
    if (!fs.existsSync(filePath)) filePath = path.join(rootResolved, 'index.html');
    if (!fs.existsSync(filePath)) {
      res.writeHead(404);
      res.end('Not found');
      return;
    }
    const type = MIME[path.extname(filePath).toLowerCase()] || 'application/octet-stream';
    res.writeHead(200, { 'Content-Type': type, 'Cache-Control': 'no-store' });
    fs.createReadStream(filePath).pipe(res);
  });
  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(port, host, () => {
      resolve({
        server,
        url: `http://${host}:${port}`,
        close: () => new Promise((done) => server.close(() => done())),
      });
    });
  });
}

/** Wait until an HTTP endpoint answers, or throw with a useful message. */
export async function waitForHttp(url, { timeoutMs = 30000, intervalMs = 250, label = url } = {}) {
  const deadline = Date.now() + timeoutMs;
  let lastError = 'no attempt';
  while (Date.now() < deadline) {
    try {
      const res = await fetch(url);
      if (res.ok || res.status === 404) return true;
      lastError = `HTTP ${res.status}`;
    } catch (err) {
      lastError = err.message;
    }
    await sleep(intervalMs);
  }
  throw new Error(`Timed out waiting for ${label} (${lastError})`);
}
