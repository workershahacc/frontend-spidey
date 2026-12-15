import assert from 'node:assert/strict';
import { test } from 'node:test';
import { analyzePage, axeFindings } from '../skills/frontend-spidey/scripts/lib/analyze.mjs';
import { clean, LAPTOP, OK, PHONE, rect } from './helpers.mjs';

const titles = (m, load = OK, device = PHONE) => analyzePage(m, load, device).findings.map((f) => `${f.severity}: ${f.title}`);

test('a clean page has no findings', () => {
  assert.deepEqual(titles(clean()), []);
  assert.deepEqual(titles(clean(), OK, LAPTOP), []);
});

test('no viewport tag is high on phones and ignored on laptops', () => {
  const m = clean({ facts: { viewportMeta: null } });
  assert.deepEqual(titles(m), ['high: Phones show a shrunken desktop page']);
  assert.deepEqual(titles(m, OK, LAPTOP), []);
});

test('a viewport tag that blocks zoom is reported', () => {
  assert.deepEqual(titles(clean({ facts: { viewportMeta: 'width=device-width, initial-scale=1, maximum-scale=1' } })), ['medium: Visitors cannot zoom in']);
  assert.deepEqual(titles(clean({ facts: { viewportMeta: 'width=device-width, user-scalable=no' } })), ['medium: Visitors cannot zoom in']);
});

test('sideways scrolling names the element that sticks out and boxes it', () => {
  const { findings } = analyzePage(clean({ overflow: { scrolls: true, amount: 210, culprits: [{ sel: 'div.hero > img', over: 210, rect }] } }), OK, PHONE);
  assert.equal(findings[0].title, 'The page scrolls sideways');
  assert.equal(findings[0].severity, 'high');
  assert.match(findings[0].detail, /div\.hero > img \(210px\)/);
  assert.equal(findings[0].marks.length, 1);
});

test('content hidden by overflow-x: hidden on the page is reported as cut off, not as fine', () => {
  assert.deepEqual(titles(clean({ overflow: { scrolls: false, rootClips: true, culprits: [{ sel: 'table', over: 80, rect }] } })), ['high: Content is cut off at the screen edge']);
});

test('tap targets: crowded small ones are medium, spaced ones low, under 44px info, and only on touch screens', () => {
  const tap = { tooSmall: [{ sel: 'a.x', text: 'x', w: 16, h: 16, crowded: true, rect }, { sel: 'a.y', text: 'y', w: 20, h: 20, crowded: false, rect }], tooSmallCount: 2, crowdedCount: 1, belowComfortCount: 3 };
  assert.deepEqual(titles(clean({ tap })), ['medium: Buttons and links too small to tap', 'low: Small tap targets with room around them', 'info: Tap targets under the comfortable 44px']);
  assert.deepEqual(titles(clean({ tap }), OK, LAPTOP), []);
});

test('overlapping buttons are reported on every screen', () => {
  const overlaps = [{ a: 'button.a', b: 'a.b', text: 'A / B', rect }];
  assert.deepEqual(titles(clean({ tap: { overlaps } }), OK, LAPTOP), ['medium: Buttons or links overlap each other']);
});

test('layout shift thresholds follow Core Web Vitals: over 0.1 medium, over 0.25 high', () => {
  const shift = (value) => clean({ shifts: { shifts: [{ value, sources: [{ sel: 'img.banner', rect }] }] } });
  assert.deepEqual(titles(shift(0.05)), []);
  assert.deepEqual(titles(shift(0.15)), ['medium: The page jumps while it loads']);
  assert.deepEqual(titles(shift(0.3)), ['high: The page jumps while it loads']);
  assert.equal(analyzePage(shift(0.3), OK, PHONE).cls, 0.3);
});

test('broken images count both the page and the network', () => {
  const m = clean({ images: { broken: [{ sel: 'img', src: 'https://x.test/a.png', rect }], brokenCount: 1 } });
  const load = { ...OK, failed: [{ url: 'https://x.test/b.png', status: 404, type: 'image' }, { url: 'https://x.test/a.png', status: 404, type: 'image' }] };
  const f = analyzePage(m, load, PHONE).findings.find((x) => x.title === 'Broken images');
  assert.match(f.impact, /^2 image/);
});

test('a missing stylesheet is high, a failed fetch medium', () => {
  assert.deepEqual(titles(clean(), { ...OK, failed: [{ url: '/app.css', status: 404, type: 'stylesheet' }] }), ['high: Files the page needs did not load']);
  assert.deepEqual(titles(clean(), { ...OK, failed: [{ url: '/api/x', status: 500, type: 'fetch' }] }), ['medium: Files the page needs did not load']);
});

test('page status: 404 is high and names where it was linked from, 500 critical, blank critical', () => {
  const f = analyzePage(clean(), { ...OK, status: 404, from: 'https://x.test/' }, PHONE).findings[0];
  assert.equal(f.severity, 'high');
  assert.match(f.impact, /linked from https:\/\/x\.test\//);
  assert.deepEqual(titles(clean(), { ...OK, status: 503 }), ['critical: The page shows a server error']);
  assert.deepEqual(titles(clean({ facts: { blank: true } })), ['critical: The page is blank']);
});

test('small text: medium on phones when common, low otherwise; small body text on phones', () => {
  const small = { totalChars: 1000, smallChars: 300, bodySize: 16, small: [{ sel: 'p.note', size: 10, text: 'x', rect }] };
  assert.deepEqual(titles(clean({ textSize: small })), ['medium: Text smaller than 12px']);
  assert.deepEqual(titles(clean({ textSize: small }), OK, LAPTOP), ['low: Text smaller than 12px']);
  assert.deepEqual(titles(clean({ textSize: { bodySize: 13 } })), ['medium: Body text is small on phones']);
});

test('page facts are reported once, on the first screen size', () => {
  const m = clean({ facts: { title: '', lang: '', h1: 0 } });
  assert.deepEqual(titles(m, OK, LAPTOP), ['low: The page has no title', 'low: The page does not say its language', 'info: No main heading']);
  assert.deepEqual(titles(m, OK, PHONE), []);
});

test('contrast, popups, sticky bars, zooming fields, clipped text and long lines', () => {
  const m = clean({
    contrast: { fails: [{ sel: 'p', text: 'grey', ratio: 2.1, need: 4.5, rect }], failCount: 1 },
    cover: { barsShare: 40, bars: [{ sel: 'header', rect }], popups: [{ sel: 'div.cookie', rect }] },
    zoomFields: [{ sel: 'input', size: 14, rect }],
    clipped: [{ sel: 'button', text: 'Subscribe now', rect }],
  });
  assert.deepEqual(titles(m), [
    'medium: Text that is hard to read against its background',
    'medium: Something covers most of the screen when the page opens',
    'medium: Sticky bars take a large part of the phone screen',
    'low: iPhones zoom in when these fields are tapped',
    'medium: Text is cut off inside its box',
  ]);
  assert.deepEqual(titles(clean({ longLines: [{ sel: 'p', chars: 160, rect }] }), OK, LAPTOP), ['low: Lines of text too long to read comfortably']);
});

test('marks without a size are dropped and at most eight are kept', () => {
  const culprits = Array.from({ length: 12 }, (_, i) => ({ sel: `div${i}`, over: 10, rect: i === 0 ? { x: 0, y: 0, w: 0, h: 0 } : rect }));
  const f = analyzePage(clean({ overflow: { scrolls: true, amount: 10, culprits } }), OK, PHONE).findings[0];
  assert.equal(f.marks.length, 8);
});

test('axe-core violations map onto severities', () => {
  const out = axeFindings({ violations: [{ id: 'button-name', impact: 'critical', help: 'Buttons must have discernible text', description: 'd', helpUrl: 'https://dequeuniversity.com/rules/axe/4.10/button-name', nodes: [{ target: ['button.icon'], failureSummary: 'Fix any of the following: Element does not have inner text' }] }] });
  assert.equal(out[0].severity, 'high');
  assert.equal(out[0].title, 'Accessibility: Buttons must have discernible text');
  assert.match(out[0].detail, /button\.icon/);
  assert.deepEqual(axeFindings(null), []);
});
