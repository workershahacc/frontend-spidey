import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { grouped, renderHtml, renderMarkdown, writeReport } from '../skills/frontend-spidey/scripts/lib/report.mjs';

const run = (over = {}) => ({
  when: '2026-12-15T00:00:00.000Z',
  start: ['https://x.test/'],
  devices: [{ name: 'laptop', label: 'Laptop', width: 1366, height: 768, kind: 'pointer' }, { name: 'phone', label: 'Phone', width: 390, height: 844, kind: 'touch' }],
  pages: [{ url: 'https://x.test/', title: 'Home', views: { laptop: { findings: [], shots: { page: '01-home-laptop-page.jpg' } }, phone: { findings: [{ severity: 'high', title: 'The page scrolls sideways', impact: 'Wobbles.', n: 1 }], shots: { page: '01-home-phone-page.jpg' } } } }],
  findings: [{ severity: 'high', title: 'The page scrolls sideways', impact: 'Wobbles.', fix: 'max-width', page: 'https://x.test/', device: 'Phone', n: 1, confidence: 'measured' }],
  site: [],
  sheet: { accents: [{ hex: '#2563eb', share: 0.1, members: ['#2563eb'] }], neutrals: [], fonts: [{ family: 'inter', share: 1 }], buttons: [], radii: [8], h1Sizes: [40] },
  gaps: [],
  skipped: [['looks like an action (log out, delete, cancel)', 2]],
  manual: ['Open menus by hand.'],
  ...over,
});

test('the markdown leads with the worst problem and lists what was not checked', () => {
  const md = renderMarkdown(run());
  assert.match(md, /## Worst first\n\n1\. \*\*The page scrolls sideways\*\* \(high\)\. Wobbles\. Where: \/ on Phone \(#1\)\./);
  assert.match(md, /\| \/ \| 0 problem\(s\) \| 1 problem\(s\), worst high \|/);
  assert.match(md, /## Brand sheet/);
  assert.match(md, /2 link\(s\) not visited: looks like an action/);
  assert.doesNotMatch(md, /Incomplete/);
});

test('pages that did not load make the report incomplete, never an all-clear', () => {
  const md = renderMarkdown(run({ findings: [], pages: [], gaps: ['/ on Phone: did not load (timeout)'] }));
  assert.match(md, /\*\*Incomplete\.\*\*/);
  assert.match(md, /None from the checks that ran\./);
});

test('the same problem on several pages is one entry', () => {
  const f = { severity: 'medium', title: 'Text that is hard to read', impact: 'x' };
  const g = grouped([{ ...f, page: 'https://x.test/a', device: 'Phone' }, { ...f, page: 'https://x.test/b', device: 'Laptop' }]);
  assert.equal(g.length, 1);
  assert.deepEqual(g[0].places, ['/a on Phone', '/b on Laptop']);
});

test('the HTML escapes what pages put in titles and text', () => {
  const html = renderHtml(run({ pages: [{ url: 'https://x.test/', title: '<script>alert(1)</script>', views: {} }] }));
  assert.doesNotMatch(html, /<script>alert/);
  assert.match(html, /&lt;script&gt;/);
});

test('the report folder keeps itself out of git', () => {
  const dir = mkdtempSync(join(tmpdir(), 'fs-report-'));
  writeReport(dir, run());
  assert.equal(readFileSync(join(dir, '.gitignore'), 'utf8'), '*\n');
  const json = JSON.parse(readFileSync(join(dir, 'report.json'), 'utf8'));
  assert.equal(json.findings.length, 1);
  assert.match(readFileSync(join(dir, 'report.html'), 'utf8'), /screenshots\/01-home-phone-page\.jpg/);
  rmSync(dir, { recursive: true, force: true });
});
