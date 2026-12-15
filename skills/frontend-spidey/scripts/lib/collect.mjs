// What a visitor's browser actually shows, measured inside the page.
// collect() runs in the browser through page.evaluate, so it must stay self-contained:
// no imports, no closures over this module, plain data in and out.

/**
 * Installed before any page script runs, so layout shifts from the very first paint are counted.
 * Runs in the browser through context.addInitScript.
 */
export function watchShifts() {
  window.__frontendSpidey = { shifts: [] };
  const name = (node) => {
    if (!node || node.nodeType !== 1) return node?.parentElement ? name(node.parentElement) : '';
    const id = node.id ? `#${node.id}` : '';
    const cls = typeof node.className === 'string' && node.className.trim() ? `.${node.className.trim().split(/\s+/).slice(0, 2).join('.')}` : '';
    return `${node.tagName.toLowerCase()}${id}${cls}`;
  };
  try {
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        if (entry.hadRecentInput) continue;
        window.__frontendSpidey.shifts.push({
          value: entry.value,
          time: entry.startTime,
          sources: (entry.sources || []).slice(0, 3).map((s) => ({ sel: name(s.node), rect: s.currentRect ? { x: s.currentRect.x + window.scrollX, y: s.currentRect.y + window.scrollY, w: s.currentRect.width, h: s.currentRect.height } : null })),
        });
      }
    }).observe({ type: 'layout-shift', buffered: true });
  } catch {
    window.__frontendSpidey.unsupported = true;
  }
}

/**
 * Measures the page as it is right now. `kind` is 'touch' for phones and tablets, 'pointer' for laptops.
 * Every list is capped so a huge page still returns a small result.
 */
export function collect({ kind, cap = 12 }) {
  const root = document.documentElement;
  const body = document.body || root;
  const vw = root.clientWidth || window.innerWidth;
  const vh = window.innerHeight;
  const scroller = document.scrollingElement || root;
  const sx = window.scrollX;
  const sy = window.scrollY;
  const touch = kind === 'touch';

  // ---------- helpers ----------
  const css = (el) => getComputedStyle(el);
  const px = (v) => parseFloat(v) || 0;
  const docRect = (r) => ({ x: Math.round(r.left + sx), y: Math.round(r.top + sy), w: Math.round(r.width), h: Math.round(r.height) });
  const shown = (el) => {
    if (!el || el.nodeType !== 1) return false;
    if (el.closest('[aria-hidden="true"], [inert], template, noscript')) return false;
    if (typeof el.checkVisibility === 'function' && !el.checkVisibility({ opacityProperty: true, visibilityProperty: true, contentVisibilityAuto: true })) return false;
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  };
  const sel = (el) => {
    const parts = [];
    let node = el;
    while (node && node.nodeType === 1 && parts.length < 4) {
      const tag = node.tagName.toLowerCase();
      if (node.id && /^[A-Za-z][\w-]*$/.test(node.id)) {
        parts.unshift(`${tag}#${node.id}`);
        break;
      }
      const classes = typeof node.className === 'string' ? node.className.trim().split(/\s+/).filter((c) => c && /^[A-Za-z_-][\w-]*$/.test(c) && c.length < 30).slice(0, 2) : [];
      let part = tag + classes.map((c) => `.${c}`).join('');
      const parent = node.parentElement;
      if (parent && !classes.length) {
        const same = [...parent.children].filter((c) => c.tagName === node.tagName);
        if (same.length > 1) part += `:nth-of-type(${same.indexOf(node) + 1})`;
      }
      parts.unshift(part);
      if (tag === 'body' || tag === 'html') break;
      node = parent;
    }
    return parts.join(' > ');
  };
  const snippet = (el) => (el.innerText || el.textContent || el.getAttribute('aria-label') || el.getAttribute('alt') || el.getAttribute('title') || el.getAttribute('placeholder') || '').replace(/\s+/g, ' ').trim().slice(0, 60);
  const all = [...body.querySelectorAll('*')].filter((el) => !['SCRIPT', 'STYLE', 'LINK', 'META', 'HEAD', 'TITLE', 'NOSCRIPT', 'TEMPLATE', 'BR', 'WBR'].includes(el.tagName));
  const visibleEls = all.filter(shown);
  const ownText = (el) => [...el.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent).join('').replace(/\s+/g, ' ').trim();

  // ---------- page facts ----------
  const viewportMeta = document.querySelector('meta[name="viewport" i]')?.getAttribute('content') ?? null;
  const text = (body.innerText || '').replace(/\s+/g, ' ').trim();
  const media = visibleEls.filter((el) => ['IMG', 'SVG', 'CANVAS', 'VIDEO', 'PICTURE', 'IFRAME'].includes(el.tagName.toUpperCase()));
  const facts = {
    title: document.title.trim(),
    lang: root.getAttribute('lang') || '',
    viewportMeta,
    h1: [...document.querySelectorAll('h1')].filter(shown).length,
    header: !!visibleEls.find((el) => el.tagName === 'HEADER' || el.getAttribute('role') === 'banner'),
    nav: !!visibleEls.find((el) => el.tagName === 'NAV' || el.getAttribute('role') === 'navigation'),
    footer: !!visibleEls.find((el) => el.tagName === 'FOOTER' || el.getAttribute('role') === 'contentinfo'),
    main: !!document.querySelector('main, [role="main"]'),
    textLength: text.length,
    links: visibleEls.filter((el) => el.tagName === 'A' && el.hasAttribute('href')).length,
    blank: text.length < 10 && media.length === 0,
    docWidth: scroller.scrollWidth,
    docHeight: scroller.scrollHeight,
    viewport: { w: vw, h: vh },
    favicon: !!document.querySelector('link[rel~="icon" i]'),
  };

  // ---------- sideways overflow and cut-off content ----------
  // A culprit sticks out past the screen edge while its parent does not: that is where the layout breaks.
  const clipsX = (el) => {
    const s = css(el);
    return ['hidden', 'clip', 'auto', 'scroll'].includes(s.overflowX);
  };
  const rootClips = clipsX(root) || clipsX(body);
  const pageScrolls = scroller.scrollWidth > vw + 1;
  const outside = [];
  for (const el of visibleEls) {
    const r = el.getBoundingClientRect();
    const over = Math.max(r.right - vw, -r.left);
    if (over <= 1) continue;
    const s = css(el);
    if (s.position === 'fixed' && (r.left >= vw || r.right <= 0)) continue; // an off-canvas menu parked beside the screen
    // Inside a carousel or a sideways scroller: that is intended.
    let anc = el.parentElement;
    let innerClip = false;
    while (anc && anc !== body && anc !== root) {
      if (clipsX(anc)) {
        innerClip = true;
        break;
      }
      anc = anc.parentElement;
    }
    if (innerClip) continue;
    const parent = el.parentElement;
    const pr = parent && parent !== body && parent !== root ? parent.getBoundingClientRect() : { left: 0, right: vw };
    const parentOver = Math.max(pr.right - vw, -pr.left);
    if (parentOver > 1 && parentOver >= over - 1) continue; // the parent already sticks out as far: report the parent
    outside.push({ sel: sel(el), text: snippet(el), over: Math.round(over), width: Math.round(r.width), rect: docRect(r) });
  }
  outside.sort((a, b) => b.over - a.over);
  const overflow = {
    scrolls: pageScrolls,
    amount: Math.max(0, scroller.scrollWidth - vw),
    rootClips,
    culprits: outside.slice(0, cap),
    count: outside.length,
  };

  // ---------- text size ----------
  const sizes = new Map(); // font size -> characters
  const small = [];
  let totalChars = 0;
  let smallChars = 0;
  const walker = document.createTreeWalker(body, NodeFilter.SHOW_TEXT);
  const seenSmall = new Set();
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const t = node.textContent.replace(/\s+/g, ' ').trim();
    if (t.length < 2) continue;
    const el = node.parentElement;
    if (!el || ['SCRIPT', 'STYLE', 'NOSCRIPT', 'TEMPLATE', 'OPTION'].includes(el.tagName) || !shown(el)) continue;
    const size = px(css(el).fontSize);
    totalChars += t.length;
    sizes.set(size, (sizes.get(size) || 0) + t.length);
    if (size < 12 && !el.closest('sup, sub')) {
      smallChars += t.length;
      if (!seenSmall.has(el) && small.length < cap) {
        seenSmall.add(el);
        small.push({ sel: sel(el), size, text: t.slice(0, 60), rect: docRect(el.getBoundingClientRect()) });
      }
    }
  }
  const bodySize = [...sizes.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? 0;
  const textSize = { totalChars, smallChars, bodySize, small };

  // ---------- tap and click targets ----------
  const TARGET = 'a[href], button, input:not([type="hidden"]), select, textarea, summary, [role="button"], [role="link"], [role="checkbox"], [role="radio"], [role="switch"], [role="tab"], [role="menuitem"], [onclick]';
  const targets = visibleEls
    .filter((el) => el.matches(TARGET) && !el.disabled && !el.closest('[disabled]'))
    // A target inside another target is one target (an icon inside its button).
    .filter((el) => !el.parentElement?.closest(TARGET))
    .slice(0, 600)
    .map((el) => ({ el, r: el.getBoundingClientRect() }));
  // WCAG 2.5.8 exception: a link inside a sentence may be small.
  const inSentence = (el) => {
    const s = css(el);
    if (!s.display.startsWith('inline') || s.display === 'inline-block' || s.display === 'inline-flex') return false;
    const block = el.parentElement;
    return !!block && (block.innerText || '').trim().length > (el.innerText || '').trim().length + 15;
  };
  const tooSmall = [];
  const belowComfort = [];
  const overlaps = [];
  const near = (a, b, pad) => a.left - pad < b.right && a.right + pad > b.left && a.top - pad < b.bottom && a.bottom + pad > b.top;
  if (touch) {
    for (const t of targets) {
      if (inSentence(t.el)) continue;
      const w = t.r.width;
      const h = t.r.height;
      if (w < 24 || h < 24) {
        // WCAG 2.5.8: an undersized target passes if a 24px circle on it touches no other target.
        const cx = t.r.left + w / 2;
        const cy = t.r.top + h / 2;
        const circle = { left: cx - 12, right: cx + 12, top: cy - 12, bottom: cy + 12 };
        const crowded = targets.some((o) => o !== t && near(circle, o.r, 0));
        tooSmall.push({ sel: sel(t.el), text: snippet(t.el), w: Math.round(w), h: Math.round(h), crowded, rect: docRect(t.r) });
      } else if (w < 44 || h < 44) {
        belowComfort.push({ sel: sel(t.el), w: Math.round(w), h: Math.round(h) });
      }
    }
  }
  for (let i = 0; i < targets.length && overlaps.length < cap; i++) {
    for (let j = i + 1; j < targets.length && overlaps.length < cap; j++) {
      const a = targets[i];
      const b = targets[j];
      if (a.el.contains(b.el) || b.el.contains(a.el)) continue;
      const w = Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left);
      const h = Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top);
      if (w <= 0 || h <= 0) continue;
      const smaller = Math.min(a.r.width * a.r.height, b.r.width * b.r.height);
      if (smaller > 0 && (w * h) / smaller > 0.25) {
        overlaps.push({ a: sel(a.el), b: sel(b.el), text: `${snippet(a.el)} / ${snippet(b.el)}`, rect: docRect({ left: Math.max(a.r.left, b.r.left), top: Math.max(a.r.top, b.r.top), width: w, height: h }) });
      }
    }
  }
  const tap = {
    count: targets.length,
    tooSmall: tooSmall.slice(0, cap),
    tooSmallCount: tooSmall.length,
    crowdedCount: tooSmall.filter((t) => t.crowded).length,
    belowComfortCount: belowComfort.length,
    overlaps,
  };

  // ---------- images ----------
  const dpr = window.devicePixelRatio || 1;
  const broken = [];
  const distorted = [];
  const oversized = [];
  let noAlt = 0;
  for (const img of document.images) {
    const src = img.currentSrc || img.src || '';
    if (!src) continue;
    const isSvg = /\.svg(\?|#|$)|^data:image\/svg/i.test(src);
    if (!img.hasAttribute('alt') && shown(img)) noAlt++;
    if (img.complete && img.naturalWidth === 0 && !isSvg) {
      broken.push({ sel: sel(img), src: src.slice(0, 160), rect: docRect(img.getBoundingClientRect()) });
      continue;
    }
    if (!shown(img) || !img.naturalWidth || isSvg) continue;
    const r = img.getBoundingClientRect();
    const s = css(img);
    const cw = r.width - px(s.paddingLeft) - px(s.paddingRight) - px(s.borderLeftWidth) - px(s.borderRightWidth);
    const ch = r.height - px(s.paddingTop) - px(s.paddingBottom) - px(s.borderTopWidth) - px(s.borderBottomWidth);
    if (cw > 30 && ch > 30 && (s.objectFit === 'fill' || !s.objectFit)) {
      const natural = img.naturalWidth / img.naturalHeight;
      const shownRatio = cw / ch;
      const off = Math.abs(shownRatio - natural) / natural;
      if (off > 0.04) distorted.push({ sel: sel(img), src: src.slice(0, 160), natural: `${img.naturalWidth}x${img.naturalHeight}`, shownAs: `${Math.round(cw)}x${Math.round(ch)}`, off: Math.round(off * 100), rect: docRect(r) });
    }
    if (img.naturalWidth > 1200 && img.naturalWidth > cw * dpr * 2.5) oversized.push({ sel: sel(img), src: src.slice(0, 160), natural: img.naturalWidth, shown: Math.round(cw) });
  }
  const images = { broken: broken.slice(0, cap), brokenCount: broken.length, distorted: distorted.slice(0, cap), oversized: oversized.slice(0, cap), oversizedCount: oversized.length, noAlt };

  // ---------- contrast (WCAG 1.4.3) ----------
  const parseColor = (v) => {
    const m = v.match(/rgba?\(([^)]+)\)/);
    if (!m) return null;
    const p = m[1].split(/[\s,/]+/).filter(Boolean).map(Number);
    return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 };
  };
  const blend = (top, under) => ({ r: top.r * top.a + under.r * (1 - top.a), g: top.g * top.a + under.g * (1 - top.a), b: top.b * top.a + under.b * (1 - top.a), a: 1 });
  const lum = (c) => {
    const ch = [c.r, c.g, c.b].map((v) => {
      const x = v / 255;
      return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2];
  };
  const ratio = (a, b) => {
    const [l1, l2] = [lum(a), lum(b)].sort((x, y) => y - x);
    return (l1 + 0.05) / (l2 + 0.05);
  };
  // The colour behind an element, or null when an image or gradient is behind it (cannot be judged from styles).
  const backdrop = (el) => {
    const layers = [];
    for (let node = el; node; node = node.parentElement) {
      const s = css(node);
      if (s.backgroundImage && s.backgroundImage !== 'none') return null;
      const c = parseColor(s.backgroundColor);
      if (c && c.a > 0) {
        layers.push(c);
        if (c.a >= 1) break;
      }
    }
    let colour = { r: 255, g: 255, b: 255, a: 1 };
    for (const layer of layers.reverse()) colour = blend(layer, colour);
    return colour;
  };
  const lowContrast = [];
  let contrastChecked = 0;
  let contrastUnknown = 0;
  for (const el of visibleEls) {
    if (contrastChecked >= 800) break;
    const t = ownText(el);
    if (t.length < 2) continue;
    if (el.closest('button:disabled, input:disabled, [aria-disabled="true"]')) continue;
    const s = css(el);
    const fg = parseColor(s.color);
    if (!fg) continue;
    const bg = backdrop(el);
    contrastChecked++;
    if (!bg) {
      contrastUnknown++;
      continue;
    }
    const opacity = Number(s.opacity);
    const text = blend({ ...fg, a: fg.a * (Number.isFinite(opacity) ? opacity : 1) }, bg);
    const size = px(s.fontSize);
    const large = size >= 24 || (size >= 18.66 && Number(s.fontWeight) >= 700);
    const need = large ? 3 : 4.5;
    const got = ratio(text, bg);
    if (got < need) lowContrast.push({ sel: sel(el), text: t.slice(0, 60), ratio: Math.round(got * 100) / 100, need, rect: docRect(el.getBoundingClientRect()) });
  }
  const contrast = { checked: contrastChecked, unknown: contrastUnknown, fails: lowContrast.slice(0, cap), failCount: lowContrast.length };

  // ---------- bars and popups that cover the screen ----------
  const fixed = [];
  for (const el of visibleEls) {
    const s = css(el);
    if (s.position !== 'fixed' && s.position !== 'sticky') continue;
    const r = el.getBoundingClientRect();
    const top = Math.max(0, r.top);
    const bottom = Math.min(vh, r.bottom);
    if (bottom <= top || r.right <= 0 || r.left >= vw) continue;
    if (fixed.some((f) => f.el.contains(el))) continue;
    fixed.push({ el, sel: sel(el), text: snippet(el), area: ((bottom - top) * Math.min(vw, r.right) - Math.max(0, r.left)) / (vw * vh), height: bottom - top, width: r.width, rect: docRect(r) });
  }
  const bars = fixed.filter((f) => f.width >= vw * 0.5 && f.height < vh * 0.6);
  const popups = fixed.filter((f) => f.area >= 0.6).map(({ el, ...rest }) => rest);
  const covered = Math.min(1, bars.reduce((sum, f) => sum + f.height, 0) / vh);
  const cover = { barsShare: Math.round(covered * 100), bars: bars.slice(0, cap).map(({ el, ...rest }) => rest), popups: popups.slice(0, 3) };

  // ---------- fields that make iPhones zoom in ----------
  const zoomFields = touch
    ? visibleEls
        .filter((el) => el.matches('input:not([type="hidden"]):not([type="checkbox"]):not([type="radio"]):not([type="range"]):not([type="color"]):not([type="file"]):not([type="submit"]):not([type="button"]):not([type="reset"]):not([type="image"]), select, textarea, [contenteditable="true"]') && px(css(el).fontSize) < 16)
        .slice(0, cap)
        .map((el) => ({ sel: sel(el), size: px(css(el).fontSize), text: snippet(el), rect: docRect(el.getBoundingClientRect()) }))
    : [];

  // ---------- text cut off inside its own box ----------
  const clipped = [];
  for (const el of visibleEls) {
    if (clipped.length >= cap) break;
    if (ownText(el).length < 2) continue;
    const s = css(el);
    if (!['hidden', 'clip'].includes(s.overflowX) && !['hidden', 'clip'].includes(s.overflowY)) continue;
    if (s.textOverflow === 'ellipsis' || (s.webkitLineClamp && s.webkitLineClamp !== 'none')) continue;
    const wide = ['hidden', 'clip'].includes(s.overflowX) && el.scrollWidth > el.clientWidth + 2;
    const tall = ['hidden', 'clip'].includes(s.overflowY) && el.scrollHeight > el.clientHeight + 2 && s.whiteSpace !== 'nowrap';
    if (el.clientWidth > 0 && el.clientHeight > 0 && (wide || tall)) clipped.push({ sel: sel(el), text: ownText(el).slice(0, 60), rect: docRect(el.getBoundingClientRect()) });
  }

  // ---------- lines too long to read on a wide screen ----------
  const longLines = [];
  if (!touch) {
    for (const el of visibleEls) {
      if (longLines.length >= cap) break;
      if (!['P', 'LI'].includes(el.tagName) || ownText(el).length < 160) continue;
      const s = css(el);
      const perLine = el.clientWidth / (px(s.fontSize) * 0.5);
      if (perLine > 115) longLines.push({ sel: sel(el), chars: Math.round(perLine), rect: docRect(el.getBoundingClientRect()) });
    }
  }

  // ---------- what the site looks like, for comparing pages ----------
  const fonts = {};
  for (const el of visibleEls) {
    const t = ownText(el);
    if (t.length < 2) continue;
    const family = css(el).fontFamily.split(',')[0].replace(/["']/g, '').trim().toLowerCase();
    fonts[family] = (fonts[family] || 0) + t.length;
  }
  const h1 = document.querySelector('h1');
  // Brand: every colour a visitor sees, weighted by how much of the screen it covers or how much text uses it.
  const hex = (c) => `#${[c.r, c.g, c.b].map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`;
  const colours = { text: {}, fill: {}, border: {} };
  const add = (bucket, key, weight) => {
    bucket[key] = (bucket[key] || 0) + Math.round(weight);
  };
  for (const el of visibleEls.slice(0, 3000)) {
    const s = css(el);
    const r = el.getBoundingClientRect();
    const t = ownText(el);
    const fg = parseColor(s.color);
    if (t.length >= 2 && fg && fg.a > 0.3) add(colours.text, hex(fg), t.length);
    const bg = parseColor(s.backgroundColor);
    if (bg && bg.a > 0.3) add(colours.fill, hex(bg), Math.min(r.width * r.height, vw * vh) / 100);
    const bc = parseColor(s.borderTopColor);
    if (bc && bc.a > 0.3 && px(s.borderTopWidth) >= 1) add(colours.border, hex(bc), r.width + r.height);
  }
  // Buttons and button-like links: the component a brand is most often judged by.
  const buttons = {};
  for (const el of visibleEls) {
    const isButton = el.matches('button, [role="button"], input[type="submit"], input[type="button"]') || (el.tagName === 'A' && (() => {
      const s = css(el);
      const bg = parseColor(s.backgroundColor);
      return (bg && bg.a > 0.3) || px(s.borderTopWidth) >= 1;
    })());
    if (!isButton || el.parentElement?.closest('button, [role="button"]')) continue;
    const s = css(el);
    const bg = parseColor(s.backgroundColor);
    const fg = parseColor(s.color);
    const key = [bg && bg.a > 0.3 ? hex(bg) : 'none', fg ? hex(fg) : '', `${Math.round(px(s.borderTopLeftRadius))}px`, s.fontFamily.split(',')[0].replace(/["']/g, '').trim().toLowerCase(), `${Math.round(px(s.fontSize))}px`, s.fontWeight].join(' ');
    if (!buttons[key]) buttons[key] = { count: 0, sample: snippet(el), sel: sel(el) };
    buttons[key].count++;
  }
  const radii = {};
  for (const el of visibleEls) {
    const r = Math.round(px(css(el).borderTopLeftRadius));
    const bg = parseColor(css(el).backgroundColor);
    if (r > 0 && ((bg && bg.a > 0.3) || px(css(el).borderTopWidth) >= 1)) radii[r] = (radii[r] || 0) + 1;
  }
  const headingSizes = {};
  for (const level of ['h1', 'h2', 'h3']) {
    const list = [...document.querySelectorAll(level)].filter(shown).map((h) => `${Math.round(px(css(h).fontSize))}px ${css(h).fontFamily.split(',')[0].replace(/["']/g, '').trim().toLowerCase()} ${css(h).fontWeight}`);
    headingSizes[level] = [...new Set(list)];
  }
  const style = { fonts, h1Size: h1 && shown(h1) ? px(css(h1).fontSize) : null, bodySize, background: css(body).backgroundColor, colours, buttons, radii, headingSizes };

  // ---------- links, for finding the rest of the site ----------
  const links = [...document.querySelectorAll('a[href]')].map((a) => ({ href: a.href, text: (a.innerText || a.getAttribute('aria-label') || '').replace(/\s+/g, ' ').trim().slice(0, 60) })).filter((l) => /^https?:/i.test(l.href));

  return { facts, overflow, textSize, tap, images, contrast, cover, zoomFields, clipped, longLines, style, links, shifts: window.__frontendSpidey || { shifts: [], unsupported: true } };
}

/** Draws numbered boxes over the problems for the screenshot. Runs in the browser. */
export function drawMarks(marks) {
  const layer = document.createElement('div');
  layer.id = '__frontend_spidey_marks';
  layer.style.cssText = 'position:absolute;left:0;top:0;width:0;height:0;z-index:2147483647;pointer-events:none;';
  for (const m of marks) {
    const box = document.createElement('div');
    box.style.cssText = `position:absolute;left:${m.x - 2}px;top:${m.y - 2}px;width:${Math.max(6, m.w + 4)}px;height:${Math.max(6, m.h + 4)}px;outline:3px solid ${m.colour};outline-offset:0;box-sizing:border-box;background:${m.colour}22;`;
    const tag = document.createElement('div');
    tag.textContent = String(m.n);
    tag.style.cssText = `position:absolute;left:-3px;top:-22px;min-width:18px;padding:1px 5px;font:bold 13px/18px system-ui,sans-serif;color:#fff;background:${m.colour};border-radius:3px;text-align:center;`;
    box.appendChild(tag);
    layer.appendChild(box);
  }
  document.documentElement.appendChild(layer);
}

export function clearMarks() {
  document.getElementById('__frontend_spidey_marks')?.remove();
}
