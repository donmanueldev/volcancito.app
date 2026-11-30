import { spawn, spawnSync } from 'node:child_process';
import { info } from 'node:console';
import process from 'node:process';
import { setTimeout as sleep } from 'node:timers/promises';
import { readdirSync, statSync } from 'node:fs';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium, devices } from '@playwright/test';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const PORT = Number(process.env.MEASURE_PORT || 4399);
const BASE = `http://localhost:${PORT}`;
const RUNS = Number(process.env.MEASURE_RUNS || 3);
const SLOW_4G = {
  latency: 150,
  downloadThroughput: (1.6 * 1024 * 1024) / 8,
  uploadThroughput: (750 * 1024) / 8,
};

function dirSize(dir) {
  return readdirSync(dir, { withFileTypes: true }).reduce((sum, entry) => {
    const path = join(dir, entry.name);
    return sum + (entry.isDirectory() ? dirSize(path) : statSync(path).size);
  }, 0);
}

async function waitForServer() {
  for (let i = 0; i < 100; i++) {
    const up = await globalThis.fetch(BASE).then(
      (res) => res.ok,
      () => false,
    );
    if (up) return;
    await sleep(200);
  }
  throw new Error('preview server did not start');
}

async function measure(browser, path, { scroll }) {
  const context = await browser.newContext({ ...devices['Pixel 7'] });
  const page = await context.newPage();
  const cdp = await context.newCDPSession(page);
  await cdp.send('Network.enable');
  await cdp.send('Network.emulateNetworkConditions', { offline: false, ...SLOW_4G });
  let bytes = 0;
  let requests = 0;
  cdp.on('Network.loadingFinished', (e) => {
    bytes += e.encodedDataLength;
    requests += 1;
  });
  await page.addInitScript(() => {
    globalThis.__lcp = 0;
    new globalThis.PerformanceObserver((list) => {
      for (const entry of list.getEntries()) globalThis.__lcp = entry.startTime;
    }).observe({ type: 'largest-contentful-paint', buffered: true });
  });
  const start = Date.now();
  await page.goto(BASE + path, { waitUntil: 'load' });
  const loadMs = Date.now() - start;
  await page.waitForTimeout(3000);
  const initialBytes = bytes;
  const initialRequests = requests;
  const timing = await page.evaluate(() => ({
    lcp: globalThis.__lcp,
    fcp: globalThis.performance.getEntriesByName('first-contentful-paint')[0]?.startTime ?? 0,
    html: globalThis.performance.getEntriesByType('navigation')[0]?.encodedBodySize ?? 0,
  }));
  if (scroll) {
    for (let y = 0; y < 30; y++) {
      await page.mouse.wheel(0, 900);
      await page.waitForTimeout(250);
    }
    await page.waitForTimeout(3000);
  }
  await context.close();
  return {
    loadMs,
    lcpMs: Math.round(timing.lcp),
    fcpMs: Math.round(timing.fcp),
    htmlBytes: timing.html,
    initialKB: Math.round(initialBytes / 1024),
    initialRequests,
    scrolledKB: scroll ? Math.round(bytes / 1024) : undefined,
  };
}

const median = (values) => [...values].sort((a, b) => a - b)[Math.floor(values.length / 2)];

const status = spawnSync('pnpm', ['exec', 'astro', 'preview', 'status'], { cwd: ROOT });
if (String(status.stdout).includes('running at')) {
  throw new Error('A preview server is already running; stop it with `astro preview stop`.');
}

const server = spawn('pnpm', ['exec', 'astro', 'preview', '--port', String(PORT)], {
  cwd: ROOT,
  stdio: 'ignore',
});
try {
  await waitForServer();
  const browser = await chromium.launch();
  const report = { distKB: Math.round(dirSize(join(ROOT, 'dist')) / 1024), pages: {} };
  for (const path of ['/', '/ayuda/']) {
    const runs = [];
    for (let i = 0; i < RUNS; i++)
      runs.push(await measure(browser, path, { scroll: path === '/' }));
    report.pages[path] = Object.fromEntries(
      Object.keys(runs[0])
        .filter((key) => runs[0][key] !== undefined)
        .map((key) => [key, median(runs.map((run) => run[key]))]),
    );
  }
  await browser.close();
  info(JSON.stringify(report, null, 2));
} finally {
  server.kill();
  spawnSync('pnpm', ['exec', 'astro', 'preview', 'stop'], { cwd: ROOT, stdio: 'ignore' });
}
