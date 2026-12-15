// A measurement that finds nothing, to change one thing at a time.
export function clean(over = {}) {
  const base = {
    facts: { title: 'Home', lang: 'en', viewportMeta: 'width=device-width, initial-scale=1', h1: 1, header: true, nav: true, footer: true, main: true, textLength: 500, links: 10, blank: false, docWidth: 390, docHeight: 2000, viewport: { w: 390, h: 844 }, favicon: true },
    overflow: { scrolls: false, amount: 0, rootClips: false, culprits: [], count: 0 },
    textSize: { totalChars: 1000, smallChars: 0, bodySize: 16, small: [] },
    tap: { count: 10, tooSmall: [], tooSmallCount: 0, crowdedCount: 0, belowComfortCount: 0, overlaps: [] },
    images: { broken: [], brokenCount: 0, distorted: [], oversized: [], oversizedCount: 0, noAlt: 0 },
    contrast: { checked: 50, unknown: 0, fails: [], failCount: 0 },
    cover: { barsShare: 10, bars: [], popups: [] },
    zoomFields: [],
    clipped: [],
    longLines: [],
    style: { fonts: { inter: 1000 }, h1Size: 40, bodySize: 16, background: 'rgb(255, 255, 255)', colours: { text: { '#111111': 900 }, fill: { '#ffffff': 5000, '#2563eb': 100 }, border: {} }, buttons: { '#2563eb #ffffff 8px inter 16px 600': { count: 2, sample: 'Start', sel: 'a.btn' } }, radii: { 8: 4 }, headingSizes: {} },
    links: [],
    shifts: { shifts: [] },
  };
  for (const [k, v] of Object.entries(over)) base[k] = typeof v === 'object' && !Array.isArray(v) && v !== null ? { ...base[k], ...v } : v;
  return base;
}
export const rect = { x: 0, y: 0, w: 50, h: 20 };
export const PHONE = { name: 'phone', kind: 'touch', first: false };
export const LAPTOP = { name: 'laptop', kind: 'pointer', first: true };
export const OK = { status: 200, errors: [], failed: [] };
