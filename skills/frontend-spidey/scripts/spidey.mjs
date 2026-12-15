#!/usr/bin/env node
// frontend-spidey: opens every page of a site in a real browser at phone and laptop sizes, measures what a visitor
// would see go wrong, checks that the pages look like one brand, and writes a report with numbered screenshots.
import { existsSync, mkdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { createInterface } from 'node:readline/promises';
import { parseArgs } from 'node:util';
import { analyzePage, axeFindings } from './lib/analyze.mjs';
import { analyzeBrand } from './lib/brand.mjs';
import { axeSource, DEFAULT_DEVICES, DEVICES, loadPlaywright, openDevices, visit } from './lib/browser.mjs';
import { normalize, parseSitemap, Queue } from './lib/crawl.mjs';
import { countBySeverity, writeReport } from './lib/report.mjs';

const USAGE = `Usage: node spidey.mjs <https://your-site or http://localhost:3000 ...> [options]

Opens every page it can find on the site (links, sitemap) in a real browser, at phone and laptop size.
Only check sites you own or may test. It reads pages; it never clicks, types or sends a form.

  --devices <list>    screen sizes: ${Object.keys(DEVICES).join(', ')}, or all (default: ${DEFAULT_DEVICES.join(',')})
  --pages <n>         most pages to check (default 25)
  --per-template <n>  most pages that share a template, like /blog/<post> (default 3)
  --only              check only the addresses given; follow no links
  --exclude <regex>   skip pages whose path matches, e.g. "^/admin"
  --session <file>    check signed-in pages with a session saved by the login command
  --no-sitemap        do not read sitemap.xml
  --no-axe            skip the axe-core accessibility rules
  --timeout <ms>      how long one page may take to load (default 30000)
  --wait <ms>         extra wait after load, for pages that draw late (default 800)
  --out <dir>         where to write the report (default: ./.frontend-spidey)
  doctor              show whether Playwright, its browser and axe-core are installed
  login <url>         open a visible browser, sign in, and save the session for --session

Exit code: 1 critical or high findings, 2 a page or check did not run, 64 the command was refused, 0 otherwise.`;

let parsed;
try {
  parsed = parseArgs({
    allowPositionals: true,
    options: {
      devices: { type: 'string' },
      pages: { type: 'string' },
      'per-template': { type: 'string' },
      only: { type: 'boolean' },
      exclude: { type: 'string' },
      session: { type: 'string' },
      'no-sitemap': { type: 'boolean' },
      'no-axe': { type: 'boolean' },
      timeout: { type: 'string' },
      wait: { type: 'string' },
      out: { type: 'string' },
      help: { type: 'boolean', short: 'h' },
    },
  });
} catch (err) {
  console.error(`${err.message}\n\n${USAGE}`);
  process.exit(64);
}
const { values, positionals } = parsed;
const refuse = (msg) => {
  console.error(`${msg}\n\n${USAGE}`);
  process.exit(64);
};
if (values.help) {
  console.log(USAGE);
  process.exit(0);
}

const out = resolve(values.out ?? '.frontend-spidey');
const pw = loadPlaywright();
const axe = axeSource();
const SETUP = 'Run `node install.mjs` in the frontend-spidey folder: it installs Playwright, its Chromium browser and axe-core (it asks first).';

if (positionals[0] === 'doctor') {
  const nodeOk = Number(process.versions.node.split('.')[0]) >= 20;
  const rows = [
    [nodeOk, `Node.js ${process.version}`, nodeOk ? '' : 'needs 20 or newer'],
    [!!pw.pw, `Playwright${pw.version ? ` ${pw.version}` : ''}`, pw.pw ? '' : SETUP],
    [!!pw.browser, 'Chromium for Playwright', pw.browser ? pw.browser : 'run: npx playwright install chromium (in the frontend-spidey folder)'],
    [!!axe.source, `axe-core${axe.version ? ` ${axe.version}` : ''}`, axe.source ? '' : `optional; ${SETUP}`],
  ];
  for (const [ok, name, note] of rows) console.log(`${ok ? 'ok     ' : 'MISSING'} ${name}${note ? `  ${note}` : ''}`);
  process.exit(rows.slice(0, 3).every(([ok]) => ok) ? 0 : 2);
}

const intOpt = (name, fallback, min, max) => {
  if (values[name] === undefined) return fallback;
  const n = Number(values[name]);
  if (!Number.isInteger(n) || n < min || n > max) refuse(`--${name} must be a whole number from ${min} to ${max}.`);
  return n;
};

if (positionals[0] === 'login') {
  const url = normalize(positionals[1] ?? '');
  if (!url) refuse('login needs the address of your sign-in page, for example: login https://your-site.example/login');
  if (!pw.pw || !pw.browser) {
    console.error(`Playwright and its browser are needed. ${SETUP}`);
    process.exit(2);
  }
  const file = resolve(values.session ?? join(out, 'session.json'));
  const browser = await pw.pw.chromium.launch({ headless: false });
  const context = await browser.newContext({ viewport: null });
  const page = await context.newPage();
  await page.goto(url).catch(() => {});
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  await rl.question('A browser window opened. Sign in there, then come back and press Enter here to save the session. ');
  rl.close();
  mkdirSync(join(file, '..'), { recursive: true });
  await context.storageState({ path: file });
  await browser.close();
  if (!values.session) (await import('node:fs')).writeFileSync(join(out, '.gitignore'), '*\n');
  console.log(`Saved the session to ${file}. It signs in as you: keep it private and delete it when you are done.\nNow run: node spidey.mjs ${url.replace(/\/login.*$/i, '')} --session "${file}"`);
  process.exit(0);
}

// ---------- a check ----------
const starts = positionals.map((p) => ({ raw: p, url: normalize(p) }));
const bad = starts.filter((s) => !s.url);
if (!starts.length) refuse('Give the address of the site to check, for example https://your-site.example or http://localhost:3000');
if (bad.length) refuse(`Not a web address (it must start with http:// or https://): ${bad.map((b) => b.raw).join(', ')}`);
const deviceNames = !values.devices ? DEFAULT_DEVICES : values.devices.trim() === 'all' ? Object.keys(DEVICES) : values.devices.split(',').map((d) => d.trim()).filter(Boolean);
const unknownDevices = deviceNames.filter((d) => !DEVICES[d]);
if (!deviceNames.length || unknownDevices.length) refuse(`Unknown screen size: ${unknownDevices.join(', ') || '(none)'}. Choose from ${Object.keys(DEVICES).join(', ')}, or all.`);
// Widest first: axe and the brand comparison use the first size, and the wide layout usually shows the most links.
deviceNames.sort((a, b) => DEVICES[b].width - DEVICES[a].width);
let exclude;
try {
  exclude = values.exclude ? new RegExp(values.exclude, 'i') : undefined;
} catch (err) {
  refuse(`--exclude is not a valid pattern: ${err.message}`);
}
if (values.session && !existsSync(values.session)) refuse(`No session file at ${values.session}. Make one with: node spidey.mjs login <your sign-in page>`);
const maxPages = intOpt('pages', 25, 1, 500);
const perTemplate = intOpt('per-template', 3, 1, 100);
const timeout = intOpt('timeout', 30000, 1000, 300000);
const wait = intOpt('wait', 800, 0, 60000);

if (!pw.pw || !pw.browser) {
  console.error(`${pw.pw ? 'Playwright is installed but its Chromium browser is not.' : 'Playwright is not installed.'} ${SETUP}`);
  process.exit(2);
}

const shotDir = join(out, 'screenshots');
mkdirSync(shotDir, { recursive: true });
const origins = new Set(starts.map((s) => new URL(s.url).origin));
const queue = new Queue({ max: maxPages, perPattern: perTemplate, origins, exclude });
for (const s of starts) queue.add(s.url, { force: true });

const browser = await pw.pw.chromium.launch({ headless: true });
const contexts = await openDevices(pw.pw, browser, deviceNames, { session: values.session });
const gaps = [];

if (!values.only && !values['no-sitemap']) {
  const request = contexts[deviceNames[0]].request;
  for (const origin of origins) {
    let maps = [`${origin}/sitemap.xml`];
    try {
      const robots = await request.get(`${origin}/robots.txt`, { timeout: 10000 });
      if (robots.ok()) maps = [...new Set([...maps, ...[...(await robots.text()).matchAll(/^\s*sitemap:\s*(\S+)/gim)].map((m) => m[1])])];
    } catch {}
    for (let i = 0; i < maps.length && i < 6; i++) {
      try {
        const res = await request.get(maps[i], { timeout: 10000 });
        if (!res.ok()) continue;
        const { index, locs } = parseSitemap(await res.text());
        if (index) maps.push(...locs.slice(0, 5));
        else for (const loc of locs.slice(0, 2000)) queue.add(loc, { from: 'sitemap' });
      } catch {}
    }
  }
}

const pages = [];
const findings = [];
const labelOf = Object.fromEntries(deviceNames.map((d) => [d, DEVICES[d].label]));
for (let url = queue.next(0); url; url = queue.next(pages.length)) {
  const index = pages.length + 1;
  const slug = (new URL(url).pathname.replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '') || 'home').slice(0, 50);
  const record = { url, title: '', views: {} };
  pages.push(record);
  console.log(`\n${index}. ${url}`);
  for (const [di, device] of deviceNames.entries()) {
    const first = di === 0;
    try {
      const view = await visit(contexts[device], url, {
        device,
        timeout,
        wait,
        shotDir,
        shotName: `${String(index).padStart(2, '0')}-${slug}-${device}`,
        axe: first && !values['no-axe'] ? axe.source : null,
        analyze: (m, load, axeResult) => {
          load.from = queue.linkedFrom.get(url);
          const r = analyzePage(m, load, { name: device, kind: DEVICES[device].kind, first });
          if (axeResult) {
            r.findings = r.findings.filter((f) => f.title !== 'Images without alt text'); // axe's image-alt rule is stricter
            r.findings.push(...axeFindings(axeResult));
          }
          return r;
        },
      });
      record.title ||= view.measured.facts.title;
      record.views[device] = { findings: view.result.findings, shots: view.shots, status: view.load.status, cls: view.result.cls, style: view.measured.style, facts: view.measured.facts, axeIncomplete: view.axe?.incomplete ?? null };
      for (const f of view.result.findings) findings.push({ ...f, page: url, device: labelOf[device] });
      for (const link of view.measured.links) if (!values.only) queue.add(link.href, { base: url, from: url, text: link.text });
      const c = countBySeverity(view.result.findings);
      console.log(`   ${labelOf[device]}: ${view.load.status || '?'}, ${view.result.findings.length} finding(s)${c.critical + c.high ? ` (${c.critical + c.high} critical or high)` : ''}`);
    } catch (err) {
      const why = String(err?.message || err).split('\n')[0].slice(0, 200);
      record.views[device] = { error: why, findings: [] };
      gaps.push(`${new URL(url).pathname} on ${labelOf[device]}: did not load (${why})`);
      console.log(`   ${labelOf[device]}: FAILED (${why})`);
    }
  }
}
await browser.close();

if (values['no-axe']) gaps.push('axe-core accessibility rules: skipped (--no-axe)');
else if (!axe.source) gaps.push(`axe-core accessibility rules: not installed. ${SETUP}`);
if (queue.left) gaps.push(`${queue.left} more page(s) were found but not checked (--pages ${maxPages}). Run again with a higher --pages to see them.`);

const widest = deviceNames[0];
const brand = analyzeBrand(pages.filter((p) => p.views[widest]?.style).map((p) => ({ url: p.url, style: p.views[widest].style, facts: p.views[widest].facts })));
const manual = [
  'Anything that appears only after a click, a tap or hover: open menus, dropdowns, modals, tabs, accordions and carousels past the first slide. This check never clicks. Open each one on a phone and look.',
  'Forms while typing: the on-screen keyboard covering fields, error messages, and what happens after sending. This check never types or sends a form.',
  'Real devices. Phones here are Chromium with a phone screen size and touch; iPhone Safari can still differ (address bar height, `100vh`, date pickers). Open the site on a real iPhone and Android phone.',
  'Phones turned sideways (landscape), dark mode, and a larger text setting.',
  'A slow connection: how the page looks before images and fonts arrive.',
  values.session ? 'Pages that need a different account or role than the saved session.' : 'Pages behind a sign-in. Run `node spidey.mjs login <sign-in page>` and then run again with `--session` to include them.',
  'Taste: hierarchy, spacing rhythm, alignment and copy. The numbers cannot judge them; ask Claude to look at the screenshots with you.',
];
const run = {
  when: new Date().toISOString(),
  start: starts.map((s) => s.url),
  devices: deviceNames.map((name) => ({ name, ...DEVICES[name] })),
  pages: pages.map(({ url, title, views }) => ({ url, title, views: Object.fromEntries(Object.entries(views).map(([d, v]) => [d, { findings: v.findings, shots: v.shots, status: v.status, cls: v.cls, error: v.error, axeIncomplete: v.axeIncomplete }])) })),
  findings,
  site: brand.findings,
  sheet: brand.sheet,
  gaps,
  skipped: [...queue.skipped.entries()],
  manual,
};
const path = writeReport(out, run);
const counts = countBySeverity([...findings, ...brand.findings]);
console.log(`\n${pages.length} page(s) checked. ${Object.entries(counts).map(([s, n]) => `${n} ${s}`).join(', ')}`);
console.log(`Report: ${path}\nWith screenshots: ${join(out, 'report.html')}`);
process.exitCode = counts.critical + counts.high ? 1 : gaps.some((g) => /did not load|not installed/.test(g)) ? 2 : 0;
