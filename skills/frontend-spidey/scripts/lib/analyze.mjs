// Turns what collect() measured into findings a person can act on.
// Pure functions: no browser, no network, so every rule here is unit-tested.

export const SEVERITIES = ['critical', 'high', 'medium', 'low', 'info'];

const W = (id, slug) => `https://www.w3.org/WAI/WCAG22/Understanding/${slug}.html`; // WCAG 2.2, linked not copied
const REF = {
  viewport: 'https://developer.mozilla.org/en-US/docs/Web/HTML/Viewport_meta_tag',
  reflow: W('1.4.10', 'reflow'),
  zoom: W('1.4.4', 'resize-text'),
  target: W('2.5.8', 'target-size-minimum'),
  targetComfort: W('2.5.5', 'target-size-enhanced'),
  contrast: W('1.4.3', 'contrast-minimum'),
  cls: 'https://web.dev/articles/cls',
  images: 'https://web.dev/articles/serve-responsive-images',
  aspect: 'https://developer.mozilla.org/en-US/docs/Web/CSS/object-fit',
  alt: W('1.1.1', 'non-text-content'),
  textSize: 'https://developer.chrome.com/docs/lighthouse/seo/font-size',
  inputZoom: 'https://developer.mozilla.org/en-US/docs/Web/HTML/Element/input#accessibility_concerns',
  obscured: W('2.4.11', 'focus-not-obscured-minimum'),
  lineLength: W('1.4.8', 'visual-presentation'),
  errors: 'https://developer.chrome.com/docs/devtools/console',
  title: W('2.4.2', 'page-titled'),
  lang: W('3.1.1', 'language-of-page'),
  headings: W('1.3.1', 'info-and-relationships'),
};

const list = (items, n = 3) => items.slice(0, n).map((i) => `\`${i}\``).join(', ') + (items.length > n ? ` and ${items.length - n} more` : '');

/**
 * One page at one screen size. `m` is collect()'s result, `load` is what the browser saw while loading
 * (status, errors, failed requests), `device` is { name, kind }.
 */
export function analyzePage(m, load, device) {
  const out = [];
  const touch = device.kind === 'touch';
  const add = (f) => out.push({ confidence: 'measured', ...f });

  if (load.status >= 500) add({ severity: 'critical', check: 'page-status', title: 'The page shows a server error', impact: `The server answered ${load.status}. Visitors see an error instead of the page.`, fix: "Open the server's logs for this address and fix the error.", ref: REF.errors });
  else if (load.status >= 400) add({ severity: 'high', check: 'page-status', title: 'A link on the site leads to a missing page', impact: `The server answered ${load.status}${load.from ? `. It is linked from ${load.from}` : ''}.`, fix: 'Fix or remove the link, or add the page. If the page moved, redirect the old address.', ref: REF.errors });
  if (m.facts.blank) add({ severity: 'critical', check: 'blank', title: 'The page is blank', impact: 'Nothing readable appears after it loads. Often a script crashed before drawing the page.', fix: 'Open the page with the browser console showing and fix the first error.', ref: REF.errors });

  // Phones zoom out to a 980px desktop layout without this tag, which makes every responsive style pointless.
  if (touch) {
    const vp = m.facts.viewportMeta;
    if (vp === null) add({ severity: 'high', check: 'viewport', title: 'Phones show a shrunken desktop page', impact: 'The page has no viewport tag, so a phone draws it at desktop width and shrinks everything to fit.', fix: 'Add `<meta name="viewport" content="width=device-width, initial-scale=1">` inside `<head>` on every page.', ref: REF.viewport });
    else {
      if (!/width\s*=\s*device-width/i.test(vp)) add({ severity: 'high', check: 'viewport', title: 'The viewport tag does not follow the screen width', impact: `The tag says \`${vp}\`, so phones do not lay the page out at their own width.`, fix: 'Use `width=device-width, initial-scale=1`.', ref: REF.viewport });
      const max = vp.match(/maximum-scale\s*=\s*([\d.]+)/i);
      if (/user-scalable\s*=\s*(no|0)/i.test(vp) || (max && Number(max[1]) < 2)) add({ severity: 'medium', check: 'viewport', title: 'Visitors cannot zoom in', impact: `The viewport tag (\`${vp}\`) blocks pinch-zoom, so people who need bigger text cannot get it.`, fix: 'Remove `user-scalable=no` and `maximum-scale` from the viewport tag.', ref: REF.zoom });
    }
  }

  const o = m.overflow;
  if (o.scrolls) add({ severity: 'high', check: 'overflow', title: 'The page scrolls sideways', impact: `Something is ${o.amount}px wider than the ${m.facts.viewport.w}px screen, so the page wobbles left and right and part of it sits off screen.`, detail: o.culprits.length ? `Sticking out: ${list(o.culprits.map((c) => `${c.sel} (${c.over}px)`))}.` : undefined, fix: 'Give the culprit `max-width: 100%` (images, videos, tables, iframes), let long words break with `overflow-wrap: anywhere`, and replace fixed widths with `%`, `min()` or flex/grid.', ref: REF.reflow, marks: o.culprits });
  else if (o.culprits.length && o.rootClips) add({ severity: 'high', check: 'cut-off', title: 'Content is cut off at the screen edge', impact: 'Some content runs past the edge of the screen and is hidden, because the page turns off sideways scrolling instead of fitting it.', detail: `Cut off: ${list(o.culprits.map((c) => `${c.sel} (${c.over}px)`))}.`, fix: 'Make the culprit fit the screen (see "The page scrolls sideways"); `overflow-x: hidden` on `html` or `body` only hides the problem.', ref: REF.reflow, marks: o.culprits });

  const t = m.textSize;
  if (t.small.length) {
    const share = t.totalChars ? Math.round((t.smallChars / t.totalChars) * 100) : 0;
    add({ severity: touch && share >= 10 ? 'medium' : 'low', check: 'text-size', title: 'Text smaller than 12px', impact: `${share}% of the text is under 12px${touch ? ', which is hard to read on a phone without zooming' : ''}.`, detail: `For example: ${list(t.small.map((s) => `${s.sel} (${s.size}px)`))}.`, fix: 'Keep body text at 16px and small print at 12px or more. Use `rem` units so text follows the visitor\'s settings.', ref: REF.textSize, marks: t.small });
  }
  if (touch && t.bodySize && t.bodySize < 14) add({ severity: 'medium', check: 'text-size', title: 'Body text is small on phones', impact: `Most text on this page is ${t.bodySize}px. On a phone, 16px is the comfortable size for reading.`, fix: 'Set the base font size to 16px (`html { font-size: 100% }`) and size the rest in `rem`.', ref: REF.textSize });

  const tap = m.tap;
  if (touch && tap.crowdedCount) add({ severity: 'medium', check: 'tap-targets', title: 'Buttons and links too small to tap', impact: `${tap.crowdedCount} tappable item(s) are under 24px and sit close to another one, so a thumb hits the wrong one.`, detail: `For example: ${list(tap.tooSmall.filter((x) => x.crowded).map((x) => `${x.sel} "${x.text}" (${x.w}x${x.h})`))}.`, fix: 'Make each tap target at least 24x24px, ideally 44x44px: add padding (not just a bigger icon) and space between neighbours.', ref: REF.target, marks: tap.tooSmall.filter((x) => x.crowded) });
  if (touch && tap.tooSmallCount > tap.crowdedCount) add({ severity: 'low', check: 'tap-targets', title: 'Small tap targets with room around them', impact: `${tap.tooSmallCount - tap.crowdedCount} tappable item(s) are under 24px but have enough space around them to pass the minimum.`, fix: 'Padding to 44x44px makes them easy to hit.', ref: REF.targetComfort, marks: tap.tooSmall.filter((x) => !x.crowded) });
  if (touch && tap.belowComfortCount) add({ severity: 'info', check: 'tap-targets', title: 'Tap targets under the comfortable 44px', impact: `${tap.belowComfortCount} tappable item(s) pass the 24px minimum but are under 44px, the size Apple and Google recommend.`, fix: 'Where space allows, pad them to 44x44px.', ref: REF.targetComfort });
  if (tap.overlaps.length) add({ severity: 'medium', check: 'overlap', title: 'Buttons or links overlap each other', impact: `${tap.overlaps.length} pair(s) of clickable things cover each other, so one of them is hard or impossible to press.`, detail: `For example: ${list(tap.overlaps.map((x) => `${x.a} and ${x.b}`), 2)}.`, fix: 'Usually an absolutely positioned element or a negative margin. Lay them out with flex or grid and a gap.', marks: tap.overlaps });

  const im = m.images;
  const brokenSrc = new Set(im.broken.map((b) => b.src));
  const failedImages = (load.failed || []).filter((f) => f.type === 'image' && !brokenSrc.has(f.url));
  if (im.brokenCount || failedImages.length) add({ severity: 'high', check: 'images', title: 'Broken images', impact: `${im.brokenCount + failedImages.length} image(s) did not load, so visitors see an empty box or a broken-image icon.`, detail: `For example: ${list([...im.broken.map((b) => b.src), ...failedImages.map((f) => `${f.url} (${f.status || f.error})`)])}.`, fix: 'Check each address: a wrong path, a file left out of the deploy, or a host that blocks hotlinking.', ref: REF.images, marks: im.broken });
  if (im.distorted.length) add({ severity: 'medium', check: 'images', title: 'Stretched or squashed images', impact: `${im.distorted.length} image(s) are shown at a different shape than the picture, so they look distorted.`, detail: `For example: ${list(im.distorted.map((d) => `${d.sel} (${d.natural} shown as ${d.shownAs})`))}.`, fix: 'Set only one of width and height and leave the other `auto`, or add `object-fit: cover` to crop instead of stretch.', ref: REF.aspect, marks: im.distorted });
  if (im.oversizedCount) add({ severity: 'low', check: 'images', title: 'Images much bigger than they are shown', impact: `${im.oversizedCount} image(s) download far more pixels than the screen shows, which makes the page slow on phones and mobile data.`, detail: `For example: ${list(im.oversized.map((d) => `${d.src} (${d.natural}px wide, shown at ${d.shown}px)`), 2)}.`, fix: 'Serve sized copies with `srcset` and `sizes`, or your framework\'s image component.', ref: REF.images });
  if (im.noAlt) add({ severity: 'low', check: 'images', title: 'Images without alt text', impact: `${im.noAlt} image(s) have no \`alt\` attribute, so screen readers read out the file name.`, fix: 'Add `alt` describing the picture, or `alt=""` for pure decoration.', ref: REF.alt });

  const shifts = m.shifts?.shifts ?? [];
  const cls = Math.round(shifts.reduce((sum, s) => sum + s.value, 0) * 1000) / 1000;
  if (cls > 0.1) {
    const sources = [...new Set(shifts.flatMap((s) => s.sources.map((x) => x.sel)).filter(Boolean))];
    add({ severity: cls > 0.25 ? 'high' : 'medium', check: 'layout-shift', title: 'The page jumps while it loads', impact: `Things move after they appear (layout shift score ${cls}; over 0.1 is noticeable, over 0.25 is poor), so people tap the wrong thing or lose their place.`, detail: sources.length ? `Moved: ${list(sources)}.` : undefined, fix: 'Give images and embeds a `width` and `height` (or `aspect-ratio`), reserve space for banners and ads, and use `font-display: optional` or matched fallback fonts.', ref: REF.cls, marks: shifts.flatMap((s) => s.sources.filter((x) => x.rect).map((x) => ({ ...x, rect: x.rect }))).slice(0, 8) });
  }

  const c = m.contrast;
  if (c.failCount) add({ severity: 'medium', check: 'contrast', title: 'Text that is hard to read against its background', impact: `${c.failCount} piece(s) of text are below the contrast the WCAG minimum asks for, so they wash out, especially outdoors on a phone.`, detail: `For example: ${list(c.fails.map((x) => `"${x.text}" ${x.ratio}:1, needs ${x.need}:1`))}.`, fix: 'Darken the text or lighten the background until it reaches 4.5:1 (3:1 for large text). Fix it once in the colour palette, not per page.', ref: REF.contrast, marks: c.fails });

  const cover = m.cover;
  if (cover.popups.length) add({ severity: 'medium', check: 'popup', title: 'Something covers most of the screen when the page opens', impact: `A fixed layer (${cover.popups.map((p) => p.sel).join(', ')}) covers over 60% of the screen as soon as the page opens. If it is a popup or cookie wall, it hides the page.`, fix: 'Show it later or smaller, and make sure it closes with one tap on a phone.', marks: cover.popups });
  if (touch && cover.barsShare >= 30) add({ severity: 'medium', check: 'sticky-bars', title: 'Sticky bars take a large part of the phone screen', impact: `Bars that stay on screen while scrolling take ${cover.barsShare}% of the phone's height, leaving little room for the page itself.`, detail: `Bars: ${list(cover.bars.map((b) => b.sel))}.`, fix: 'Make the header shorter on phones, hide it while scrolling down, and do not stack several sticky bars.', ref: REF.obscured, marks: cover.bars });

  if (touch && m.zoomFields.length) add({ severity: 'low', check: 'input-zoom', title: 'iPhones zoom in when these fields are tapped', impact: `${m.zoomFields.length} form field(s) use text under 16px, so Safari zooms the page in when someone taps them and does not zoom back out.`, detail: `For example: ${list(m.zoomFields.map((f) => `${f.sel} (${f.size}px)`))}.`, fix: 'Give inputs, selects and text areas `font-size: 16px` (or `1rem`) on small screens.', ref: REF.inputZoom, marks: m.zoomFields });
  if (m.clipped.length) add({ severity: 'medium', check: 'clipped-text', title: 'Text is cut off inside its box', impact: `${m.clipped.length} element(s) hide part of their own text because the box is too small for it.`, detail: `For example: ${list(m.clipped.map((x) => `${x.sel} "${x.text}"`))}.`, fix: 'Let the box grow (`min-height` instead of `height`, no fixed width), or cut the text on purpose with `text-overflow: ellipsis`.', marks: m.clipped });
  if (m.longLines.length) add({ severity: 'low', check: 'line-length', title: 'Lines of text too long to read comfortably', impact: `On this screen, paragraphs run to about ${Math.max(...m.longLines.map((l) => l.chars))} characters a line. Past about 80, eyes lose their place.`, fix: 'Limit text columns with `max-width: 70ch`.', ref: REF.lineLength, marks: m.longLines });

  if (load.errors?.length) add({ severity: 'medium', check: 'console', title: 'The page has script errors', impact: `${load.errors.length} error(s) appeared in the browser console. Some part of the page may not work.`, detail: `First: ${list(load.errors.map((e) => e.slice(0, 140)), 2)}.`, fix: 'Open the page with the browser console showing and fix the errors from the top.', ref: REF.errors, confidence: 'seen' });
  const failedOther = (load.failed || []).filter((f) => f.type !== 'image');
  if (failedOther.length) add({ severity: failedOther.some((f) => ['stylesheet', 'script', 'font'].includes(f.type)) ? 'high' : 'medium', check: 'requests', title: 'Files the page needs did not load', impact: `${failedOther.length} request(s) failed, including ${[...new Set(failedOther.map((f) => f.type))].join(', ')}. Missing styles, scripts or fonts change how the page looks.`, detail: `For example: ${list(failedOther.map((f) => `${f.url} (${f.status || f.error})`), 2)}.`, fix: 'Check each address in the network tab: a path that changed, a file left out of the deploy, or a blocked host.', ref: REF.errors, confidence: 'seen' });

  if (device.first) {
    if (!m.facts.title) add({ severity: 'low', check: 'title', title: 'The page has no title', impact: 'Browser tabs, bookmarks and search results show the address instead of a name.', fix: 'Give every page its own `<title>`.', ref: REF.title, confidence: 'seen' });
    if (!m.facts.lang) add({ severity: 'low', check: 'lang', title: 'The page does not say its language', impact: 'Screen readers and translation tools guess the language and can mispronounce everything.', fix: 'Add `lang="en"` (or the right language) to `<html>`.', ref: REF.lang, confidence: 'seen' });
    if (m.facts.h1 === 0 && !m.facts.blank) add({ severity: 'info', check: 'headings', title: 'No main heading', impact: 'The page has no `<h1>`, so it has no clear title for readers, screen readers or search engines.', fix: 'Give each page one `<h1>` that says what the page is.', ref: REF.headings, confidence: 'seen' });
    if (m.facts.h1 > 1) add({ severity: 'info', check: 'headings', title: 'Several main headings', impact: `The page has ${m.facts.h1} \`<h1>\` headings, so it is unclear which one names the page.`, fix: 'Keep one `<h1>` and make the rest `<h2>`.', ref: REF.headings, confidence: 'seen' });
  }

  for (const f of out) f.marks = (f.marks || []).filter((x) => x.rect && x.rect.w > 0 && x.rect.h > 0).slice(0, 8);
  return { findings: out, cls };
}

/** axe-core's results, mapped onto the same shape. Only violations count; "incomplete" goes to the by-hand list. */
export function axeFindings(result) {
  if (!result?.violations) return [];
  const level = { critical: 'high', serious: 'medium', moderate: 'low', minor: 'info' };
  return result.violations.map((v) => ({
    severity: level[v.impact] ?? 'low',
    check: `axe:${v.id}`,
    title: `Accessibility: ${v.help}`,
    impact: `${v.nodes.length} element(s). ${v.description}`,
    detail: `For example: ${list(v.nodes.map((n) => (Array.isArray(n.target) ? n.target.join(' ') : String(n.target))), 3)}.`,
    fix: v.nodes[0]?.failureSummary?.replace(/\s+/g, ' ').trim() || 'See the linked rule.',
    ref: v.helpUrl,
    confidence: 'axe',
    marks: [],
  }));
}
