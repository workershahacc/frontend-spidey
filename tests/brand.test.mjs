import assert from 'node:assert/strict';
import { test } from 'node:test';
import { analyzeBrand, cluster, distance, isAccent } from '../skills/frontend-spidey/scripts/lib/brand.mjs';

const page = (url, over = {}) => ({
  url,
  facts: { title: url, header: true, nav: true, footer: true, links: 5, favicon: true, blank: false, ...over.facts },
  style: { fonts: { inter: 1000 }, h1Size: 40, background: 'rgb(255, 255, 255)', colours: { text: { '#111111': 900 }, fill: { '#ffffff': 5000, '#2563eb': 200 }, border: {} }, buttons: { '#2563eb #ffffff 8px inter 16px 600': { count: 2, sample: 'Start' } }, radii: { 8: 4 }, ...over.style },
});

test('colour helpers', () => {
  assert.ok(distance('#2563eb', '#2664ec') < 2);
  assert.ok(distance('#2563eb', '#dc2626') > 50);
  assert.equal(isAccent('#2563eb'), true);
  assert.equal(isAccent('#6b7280'), false);
  assert.equal(isAccent('#ffffff'), false);
  const groups = cluster({ '#2563eb': 10, '#2664ec': 3, '#dc2626': 5 });
  assert.equal(groups.length, 2);
  assert.deepEqual(groups[0].members, ['#2563eb', '#2664ec']);
});

test('a consistent site has no brand findings', () => {
  const { findings, sheet } = analyzeBrand([page('https://x.test/'), page('https://x.test/a'), page('https://x.test/b')]);
  assert.deepEqual(findings, []);
  assert.equal(sheet.accents[0].hex, '#2563eb');
  assert.deepEqual(sheet.fonts.map((f) => f.family), ['inter']);
});

test('a multi-colour site with many fonts and button styles is pushed toward one brand', () => {
  const colours = ['#2563eb', '#dc2626', '#16a34a', '#9333ea', '#f59e0b', '#ec4899', '#0891b2'];
  const pages = colours.map((c, i) =>
    page(`https://x.test/p${i}`, {
      style: {
        fonts: { [['inter', 'poppins', 'roboto', 'lobster', 'arial'][i % 5]]: 500 },
        colours: { text: { '#111111': 900 }, fill: { '#ffffff': 5000, [c]: 400 }, border: {} },
        buttons: { [`${c} #ffffff ${i * 4}px inter 16px 600`]: { count: 1, sample: 'Go' } },
        radii: { [i * 4 + 2]: 3 },
        h1Size: 30 + i * 4,
      },
    }),
  );
  const titles = analyzeBrand(pages).findings.map((f) => f.title);
  for (const t of ['Too many accent colours', 'Pages that use their own colours', 'Too many fonts', 'Buttons come in too many styles', 'Corners rounded in many different ways', 'Main headings change size from page to page']) assert.ok(titles.includes(t), `${t} in ${titles}`);
});

test('near-duplicate shades are reported as one colour typed in many ways', () => {
  const { findings } = analyzeBrand([page('https://x.test/', { style: { colours: { text: { '#111111': 900 }, fill: { '#2563eb': 100, '#2664ec': 100, '#2462ea': 100 }, border: {} } } })]);
  assert.ok(findings.some((f) => f.title === 'Colours that are almost the same'));
});

test('pages missing the shared navigation, dead ends, duplicate titles and no icon', () => {
  const pages = [page('https://x.test/'), page('https://x.test/a'), page('https://x.test/b'), page('https://x.test/c', { facts: { nav: false, links: 0, title: 'https://x.test/' } })].map((p) => ({ ...p, facts: { ...p.facts, favicon: false } }));
  const titles = analyzeBrand(pages).findings.map((f) => f.title);
  for (const t of ['Some pages have no navigation', 'Dead-end pages', 'Pages share the same title', 'No site icon']) assert.ok(titles.includes(t), t);
});

test('blank pages and no pages are left out', () => {
  assert.deepEqual(analyzeBrand([]), { findings: [], sheet: null });
  assert.deepEqual(analyzeBrand([page('https://x.test/', { facts: { blank: true } })]), { findings: [], sheet: null });
});
