// The real browser: Playwright's Chromium, at phone, tablet and laptop sizes.
import { existsSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { collect, watchShifts, drawMarks, clearMarks } from './collect.mjs';

const require = createRequire(import.meta.url);

// Common screen sizes. The phone sizes match the iPhone 14/15 and a mid-range Android.
export const DEVICES = {
  'small-phone': { label: 'Small phone', width: 360, height: 780, scale: 2, kind: 'touch', ua: 'Pixel 7' },
  phone: { label: 'Phone', width: 390, height: 844, scale: 2, kind: 'touch', ua: 'iPhone 14' },
  tablet: { label: 'Tablet', width: 820, height: 1180, scale: 2, kind: 'touch', ua: 'iPad Pro 11' },
  laptop: { label: 'Laptop', width: 1366, height: 768, scale: 1, kind: 'pointer' },
  desktop: { label: 'Desktop', width: 1920, height: 1080, scale: 1, kind: 'pointer' },
};
export const DEFAULT_DEVICES = ['phone', 'laptop'];

/** Playwright, or the reason it cannot be used. */
export function loadPlaywright() {
  try {
    const pw = require('playwright');
    let executable = '';
    try {
      executable = pw.chromium.executablePath();
    } catch {
      executable = '';
    }
    return { pw, version: require('playwright/package.json').version, browser: executable && existsSync(executable) ? executable : null };
  } catch {
    return { pw: null, version: null, browser: null };
  }
}

export function axeSource() {
  try {
    return { source: readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8'), version: require('axe-core/package.json').version };
  } catch {
    return { source: null, version: null };
  }
}

/** One browser context per screen size, reused for every page. */
export async function openDevices(pw, browser, names, { session } = {}) {
  const contexts = {};
  for (const name of names) {
    const d = DEVICES[name];
    const ua = d.ua ? pw.devices[d.ua]?.userAgent : undefined;
    const context = await browser.newContext({
      viewport: { width: d.width, height: d.height },
      deviceScaleFactor: d.scale,
      isMobile: d.kind === 'touch',
      hasTouch: d.kind === 'touch',
      ...(ua ? { userAgent: ua } : {}),
      ...(session ? { storageState: session } : {}),
      // Never let a page download files or open popups during the check.
      acceptDownloads: false,
      serviceWorkers: 'block',
    });
    await context.addInitScript(watchShifts);
    contexts[name] = context;
  }
  return contexts;
}

const MARK_COLOURS = { critical: '#b00020', high: '#d93025', medium: '#e37400', low: '#1a73e8', info: '#5f6368' };

/**
 * Opens one page at one size, measures it, and takes two screenshots: the first screen as a visitor sees it,
 * and the whole page with every problem boxed and numbered. Reads only: no clicks, no typing, no form is sent.
 */
export async function visit(context, url, { device, timeout, wait, shotDir, shotName, axe, analyze }) {
  const page = await context.newPage();
  const load = { status: 0, errors: [], failed: [], redirectedTo: null };
  const origin = new URL(url).origin;
  page.on('pageerror', (err) => load.errors.push(String(err?.message || err)));
  page.on('console', (msg) => {
    // Failed downloads are reported from the network with their address, so the browser's own copy of them is left out here.
    if (msg.type() === 'error' && !/^Failed to load resource\b/.test(msg.text())) load.errors.push(msg.text());
  });
  page.on('response', (res) => {
    const req = res.request();
    if (res.status() >= 400 && !(req.isNavigationRequest() && req.frame() === page.mainFrame()) && new URL(res.url()).origin === origin) load.failed.push({ url: res.url(), status: res.status(), type: req.resourceType() });
  });
  page.on('requestfailed', (req) => {
    const failure = req.failure()?.errorText || 'failed';
    if (/ERR_ABORTED|NS_BINDING_ABORTED|ERR_BLOCKED_BY_CLIENT/.test(failure)) return; // cancelled by the page, or a POST this check blocked
    load.failed.push({ url: req.url(), error: failure, type: req.resourceType() });
  });
  // A check reads; it must never send anything. Block every request that is not a GET or HEAD.
  await page.route('**/*', (route) => (['GET', 'HEAD', 'OPTIONS'].includes(route.request().method()) ? route.continue() : route.abort('blockedbyclient')));
  page.on('dialog', (d) => d.dismiss().catch(() => {}));

  const started = Date.now();
  const response = await page.goto(url, { waitUntil: 'load', timeout });
  load.status = response?.status() ?? 0;
  if (page.url() !== url) load.redirectedTo = page.url();
  await page.waitForLoadState('networkidle', { timeout: 5000 }).catch(() => {});
  await page.evaluate(() => document.fonts?.ready).catch(() => {});
  await page.waitForTimeout(wait);
  load.ms = Date.now() - started;
  // Layout shifts are read before scrolling, so the score is the visitor's first view, not our scroll.
  const shifts = await page.evaluate(() => JSON.parse(JSON.stringify(window.__frontendSpidey || { shifts: [] }))).catch(() => ({ shifts: [] }));
  const first = `${shotName}-screen.jpg`;
  await page.screenshot({ path: `${shotDir}/${first}`, type: 'jpeg', quality: 70 });

  // Scroll through once so lazy images load, then back to the top to measure.
  await page.evaluate(async () => {
    const step = Math.max(200, window.innerHeight * 0.8);
    for (let y = 0; y < document.scrollingElement.scrollHeight && y < 30000; y += step) {
      window.scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 120));
    }
    window.scrollTo(0, 0);
  }).catch(() => {});
  await page.waitForLoadState('networkidle', { timeout: 4000 }).catch(() => {});
  await page.waitForTimeout(300);

  const measured = await page.evaluate(collect, { kind: DEVICES[device].kind });
  measured.shifts = shifts;
  let axeResult = null;
  if (axe) {
    await page.addScriptTag({ content: axe }).catch(() => {});
    axeResult = await page
      .evaluate(() =>
        window.axe
          ? window.axe.run(document, {
              runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'] },
              // These are measured by frontend-spidey's own checks, with boxes on the screenshot.
              rules: { 'color-contrast': { enabled: false }, 'target-size': { enabled: false }, 'meta-viewport': { enabled: false }, 'document-title': { enabled: false }, 'html-has-lang': { enabled: false }, 'page-has-heading-one': { enabled: false } },
              resultTypes: ['violations', 'incomplete'],
            })
          : null,
      )
      .then((r) => (r ? { violations: r.violations, incomplete: r.incomplete.map((i) => ({ id: i.id, help: i.help, nodes: i.nodes.length })) } : null))
      .catch(() => null);
  }

  const result = analyze(measured, load, axeResult);
  // Number the boxes the way the report numbers the findings.
  const marks = [];
  result.findings.forEach((f, i) => {
    f.n = i + 1;
    for (const m of f.marks || []) marks.push({ n: i + 1, colour: MARK_COLOURS[f.severity], ...m.rect });
  });
  const full = `${shotName}-page.jpg`;
  const height = Math.min(measured.facts.docHeight, 12000);
  await page.evaluate(drawMarks, marks).catch(() => {});
  await page.screenshot({ path: `${shotDir}/${full}`, type: 'jpeg', quality: 65, fullPage: true, clip: { x: 0, y: 0, width: Math.max(measured.facts.docWidth, DEVICES[device].width), height } }).catch(async () => {
    await page.screenshot({ path: `${shotDir}/${full}`, type: 'jpeg', quality: 65, fullPage: true });
  });
  await page.evaluate(clearMarks).catch(() => {});
  await page.close();
  return { measured, load, result, shots: { screen: first, page: full, cut: measured.facts.docHeight > height }, axe: axeResult };
}
