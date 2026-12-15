// Does the site look like one product? Compares colours, fonts, buttons and layout across every page.
// Pure functions over collect()'s style data, so each rule is unit-tested.

const ICON_FONTS = /icon|awesome|material symbols|glyph|fontello|ionicons|feather|lucide|remixicon|bootstrap-icons/i;

export function hexToRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
}

/** sRGB to CIE Lab (D65), for judging how different two colours look. */
export function toLab({ r, g, b }) {
  const lin = (v) => {
    const x = v / 255;
    return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4;
  };
  const [R, G, B] = [lin(r), lin(g), lin(b)];
  const X = (R * 0.4124 + G * 0.3576 + B * 0.1805) / 0.95047;
  const Y = R * 0.2126 + G * 0.7152 + B * 0.0722;
  const Z = (R * 0.0193 + G * 0.1192 + B * 0.9505) / 1.08883;
  const f = (t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  return { L: 116 * f(Y) - 16, a: 500 * (f(X) - f(Y)), b: 200 * (f(Y) - f(Z)) };
}

export const distance = (h1, h2) => {
  const a = toLab(hexToRgb(h1));
  const b = toLab(hexToRgb(h2));
  return Math.hypot(a.L - b.L, a.a - b.a, a.b - b.b);
};

/** Colour with real hue in it (not white, black or grey). */
export const isAccent = (hex) => {
  const { a, b } = toLab(hexToRgb(hex));
  return Math.hypot(a, b) > 15;
};

/**
 * Groups colours that look the same (Lab distance under `near`). Each group is named by its most used colour.
 * `weights` is { '#rrggbb': weight }.
 */
export function cluster(weights, near = 6) {
  const groups = [];
  for (const [hex, weight] of Object.entries(weights).sort((a, b) => b[1] - a[1])) {
    const home = groups.find((g) => distance(g.hex, hex) < near);
    if (home) {
      home.weight += weight;
      home.members.push(hex);
    } else groups.push({ hex, weight, members: [hex] });
  }
  return groups;
}

const merge = (into, from) => {
  for (const [k, v] of Object.entries(from || {})) into[k] = (into[k] || 0) + v;
  return into;
};
const short = (url) => {
  try {
    const u = new URL(url);
    return u.pathname + u.search || '/';
  } catch {
    return url;
  }
};

/**
 * `pages` is [{ url, style, facts }] measured at one screen size (the widest one checked).
 * Returns { findings, sheet }: findings for the report and a brand sheet of what the site uses today.
 */
export function analyzeBrand(pages) {
  const findings = [];
  const usable = pages.filter((p) => p.style && !p.facts?.blank);
  if (!usable.length) return { findings, sheet: null };
  const add = (f) => findings.push({ confidence: 'measured', check: 'brand', marks: [], ...f });

  // ----- colours -----
  const all = {};
  const perPage = new Map();
  for (const p of usable) {
    const page = {};
    for (const bucket of ['text', 'fill', 'border']) merge(page, p.style.colours?.[bucket]);
    perPage.set(p.url, page);
    merge(all, page);
  }
  const total = Object.values(all).reduce((s, v) => s + v, 0) || 1;
  const groups = cluster(all).map((g) => ({ ...g, share: g.weight / total }));
  const accents = groups.filter((g) => isAccent(g.hex) && g.share >= 0.002);
  const neutrals = groups.filter((g) => !isAccent(g.hex) && g.share >= 0.002);
  if (accents.length > 5) add({ severity: 'medium', title: 'Too many accent colours', impact: `The site uses ${accents.length} different accent colours across its pages. A consistent brand usually has one main colour and one or two supporting ones, so it reads as one product.`, detail: `Accent colours, most used first: ${accents.slice(0, 10).map((g) => `\`${g.hex}\``).join(', ')}.`, fix: 'Pick a primary and at most two secondary colours, define them once as variables (CSS custom properties or Tailwind theme colours), and replace every other accent with one of them.' });
  const nearDuplicates = groups.filter((g) => g.members.length > 1 && g.share >= 0.002);
  if (nearDuplicates.length) add({ severity: 'low', title: 'Colours that are almost the same', impact: `${nearDuplicates.length} colour(s) appear in several slightly different shades that look the same to the eye. That is a sign the colours are typed by hand in many places instead of coming from one palette.`, detail: nearDuplicates.slice(0, 5).map((g) => g.members.slice(0, 4).map((m) => `\`${m}\``).join(' ~ ')).join('; '), fix: 'Replace each group with one named colour variable.' });
  if (neutrals.length > 8) add({ severity: 'low', title: 'Many shades of grey', impact: `The site uses ${neutrals.length} different greys, whites and blacks. A tidy palette needs about five to seven.`, detail: `${neutrals.slice(0, 12).map((g) => `\`${g.hex}\``).join(', ')}.`, fix: 'Define a short grey scale once and use only those.' });
  // A page that brings in accent colours no other page uses looks like it belongs to another site.
  const outliers = [];
  if (usable.length >= 3) {
    for (const [url, weights] of perPage) {
      const pageTotal = Object.values(weights).reduce((s, v) => s + v, 0) || 1;
      const own = cluster(weights)
        .filter((g) => isAccent(g.hex) && g.weight / pageTotal >= 0.03)
        .filter((g) => ![...perPage.entries()].some(([other, w]) => other !== url && Object.keys(w).some((hex) => distance(hex, g.hex) < 10)));
      if (own.length) outliers.push(`${short(url)} (${own.map((g) => `\`${g.hex}\``).join(', ')})`);
    }
  }
  if (outliers.length) add({ severity: 'medium', title: 'Pages that use their own colours', impact: `${outliers.length} page(s) use accent colours that appear nowhere else on the site, so they look like a different product.`, detail: outliers.slice(0, 8).join('; '), fix: 'Bring these pages onto the shared palette.' });

  // ----- fonts -----
  const fonts = {};
  for (const p of usable) merge(fonts, p.style.fonts);
  const fontTotal = Object.values(fonts).reduce((s, v) => s + v, 0) || 1;
  const families = Object.entries(fonts).filter(([f, n]) => !ICON_FONTS.test(f) && n / fontTotal >= 0.005).sort((a, b) => b[1] - a[1]);
  if (families.length > 3) add({ severity: 'medium', title: 'Too many fonts', impact: `The site uses ${families.length} font families. Most brands use one or two (a heading font and a text font).`, detail: `${families.map(([f, n]) => `\`${f}\` (${Math.round((n / fontTotal) * 100)}%)`).join(', ')}.`, fix: 'Choose one or two families, set them on `body` and headings, and remove the others from components.' });

  // ----- buttons -----
  const buttons = {};
  for (const p of usable) {
    for (const [key, b] of Object.entries(p.style.buttons || {})) {
      if (!buttons[key]) buttons[key] = { count: 0, sample: b.sample, pages: new Set() };
      buttons[key].count += b.count;
      buttons[key].pages.add(short(p.url));
    }
  }
  const buttonStyles = Object.entries(buttons).sort((a, b) => b[1].count - a[1].count);
  // Variants that differ only in size or weight are one style.
  const looks = new Set(buttonStyles.map(([key]) => key.split(' ').slice(0, 3).join(' ')));
  if (looks.size > 4) add({ severity: 'medium', title: 'Buttons come in too many styles', impact: `There are ${looks.size} different button looks (colour, text colour and corner shape). A consistent product uses a few: a main action, a secondary one, and maybe a quiet text button.`, detail: buttonStyles.slice(0, 6).map(([key, b]) => `\`${key}\` "${b.sample}" on ${[...b.pages].slice(0, 2).join(', ')}`).join('; '), fix: 'Make one Button component with two or three variants and use it everywhere.' });

  // ----- corners -----
  const radii = {};
  for (const p of usable) merge(radii, p.style.radii);
  const usedRadii = Object.entries(radii).filter(([, n]) => n >= 2).map(([r]) => Number(r)).sort((a, b) => a - b);
  if (usedRadii.length > 5) add({ severity: 'low', title: 'Corners rounded in many different ways', impact: `Boxes and buttons use ${usedRadii.length} different corner sizes (${usedRadii.slice(0, 10).map((r) => `${r}px`).join(', ')}).`, fix: 'Pick two or three corner sizes (small, medium, round) and use only those.' });

  // ----- headings -----
  const h1Sizes = [...new Set(usable.map((p) => p.style.h1Size).filter(Boolean).map((s) => Math.round(s)))];
  if (h1Sizes.length > 2) add({ severity: 'low', title: 'Main headings change size from page to page', impact: `The main heading is ${h1Sizes.map((s) => `${s}px`).join(', ')} on different pages.`, fix: 'Style `h1` once for the whole site.' });
  const bgs = [...new Set(usable.map((p) => p.style.background).filter((b) => b && !/rgba\(0, 0, 0, 0\)|transparent/.test(b)))];
  if (bgs.length > 2) add({ severity: 'low', title: 'Page backgrounds differ', impact: `Pages use ${bgs.length} different background colours.`, detail: bgs.slice(0, 5).map((b) => `\`${b}\``).join(', '), fix: 'Set one background on `body` and change it only on purpose.' });

  // ----- layout pieces every page should share -----
  if (usable.length >= 3) {
    for (const [part, label] of [
      ['nav', 'navigation'],
      ['header', 'header'],
      ['footer', 'footer'],
    ]) {
      const have = usable.filter((p) => p.facts[part]);
      const missing = usable.filter((p) => !p.facts[part]);
      if (have.length / usable.length >= 0.6 && missing.length) add({ severity: part === 'nav' ? 'medium' : 'low', check: 'consistency', title: `Some pages have no ${label}`, impact: `${have.length} of ${usable.length} pages have a ${label}, but these do not, so visitors can get stuck or lose their place: ${missing.slice(0, 6).map((p) => `\`${short(p.url)}\``).join(', ')}${missing.length > 6 ? ` and ${missing.length - 6} more` : ''}.`, fix: `Put the ${label} in the shared layout so every page gets it.` });
    }
    const dead = usable.filter((p) => p.facts.links === 0);
    if (dead.length) add({ severity: 'medium', check: 'consistency', title: 'Dead-end pages', impact: `${dead.length} page(s) have no links at all, so the only way out is the back button: ${dead.slice(0, 5).map((p) => `\`${short(p.url)}\``).join(', ')}.`, fix: 'Add the site navigation or at least a link home.' });
  }
  const titles = new Map();
  for (const p of usable) if (p.facts.title) titles.set(p.facts.title, [...(titles.get(p.facts.title) || []), short(p.url)]);
  const dupes = [...titles.entries()].filter(([, urls]) => urls.length > 1);
  if (dupes.length) add({ severity: 'low', check: 'consistency', title: 'Pages share the same title', impact: `${dupes.reduce((s, [, u]) => s + u.length, 0)} pages share ${dupes.length} title(s), so tabs, bookmarks and search results cannot tell them apart.`, detail: dupes.slice(0, 3).map(([t, u]) => `"${t.slice(0, 50)}": ${u.slice(0, 3).join(', ')}`).join('; '), fix: 'Give each page a title that says what is on it, then the site name.' });
  if (usable.every((p) => !p.facts.favicon)) add({ severity: 'low', check: 'consistency', title: 'No site icon', impact: 'Browser tabs and bookmarks show a blank icon instead of your logo.', fix: 'Add `<link rel="icon" href="/favicon.svg">` (and a PNG for older browsers).' });

  const sheet = {
    accents: accents.slice(0, 12).map((g) => ({ hex: g.hex, share: g.share, members: g.members })),
    neutrals: neutrals.slice(0, 12).map((g) => ({ hex: g.hex, share: g.share, members: g.members })),
    fonts: families.map(([f, n]) => ({ family: f, share: n / fontTotal })),
    buttons: buttonStyles.slice(0, 12).map(([key, b]) => ({ style: key, count: b.count, sample: b.sample, pages: [...b.pages].slice(0, 5) })),
    radii: usedRadii,
    h1Sizes,
  };
  return { findings, sheet };
}
