// Runs the real browser against a local site with known problems. Needs Playwright's Chromium:
// it runs when `npx playwright install chromium` has been done, and is skipped otherwise (CI installs it).
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { loadPlaywright } from '../skills/frontend-spidey/scripts/lib/browser.mjs';
import { startSite } from './fixtures/site.mjs';

const cli = fileURLToPath(new URL('../skills/frontend-spidey/scripts/spidey.mjs', import.meta.url));
const ready = !!loadPlaywright().browser;

test('a real run finds the known problems on every page, follows links and the sitemap, and never writes', { skip: !ready && 'Chromium for Playwright is not installed', timeout: 180000 }, async () => {
  const site = await startSite();
  const out = mkdtempSync(join(tmpdir(), 'fs-e2e-'));
  const result = await new Promise((resolve) => {
    const child = spawn(process.execPath, [cli, site.url, '--out', out, '--wait', '200'], { stdio: ['ignore', 'pipe', 'pipe'] });
    let log = '';
    child.stdout.on('data', (d) => (log += d));
    child.stderr.on('data', (d) => (log += d));
    child.on('close', (status) => resolve({ status, log }));
  });
  await site.close();
  try {
    assert.equal(result.status, 1, result.log);
    const md = readFileSync(join(out, 'report.md'), 'utf8');
    for (const title of ['The page scrolls sideways', 'Phones show a shrunken desktop page', 'Broken images', 'A link on the site leads to a missing page', 'Buttons and links too small to tap', 'Text that is hard to read against its background']) assert.match(md, new RegExp(title), title);
    assert.match(md, /\/from-sitemap/, 'the sitemap page was checked');
    assert.match(md, /div\.hero/, 'the element that sticks out is named');
    // Read only: the page's own POST was blocked and the log-out link was never followed.
    assert.equal(site.hits.filter((h) => h.method !== 'GET' && h.method !== 'HEAD').length, 0, JSON.stringify(site.hits));
    assert.equal(site.hits.filter((h) => h.path === '/logout').length, 0);
    const shots = readdirSync(join(out, 'screenshots'));
    assert.ok(shots.some((s) => /wide-phone-page\.jpg$/.test(s)) && shots.some((s) => /wide-laptop-screen\.jpg$/.test(s)), shots.join(', '));
    assert.ok(existsSync(join(out, 'report.html')));
    const json = JSON.parse(readFileSync(join(out, 'report.json'), 'utf8'));
    assert.ok(json.sheet.accents.length >= 2, 'the brand sheet lists the accent colours');
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});
