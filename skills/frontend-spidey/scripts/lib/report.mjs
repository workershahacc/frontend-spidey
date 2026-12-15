// One report for the person who built the site: what a visitor sees wrong, worst first, on which page and screen,
// with a numbered screenshot. Pages or checks that did not run are said first and again at the end.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { SEVERITIES } from './analyze.mjs';

const SURE = {
  measured: 'Measured in a real browser at this screen size.',
  seen: 'Seen directly while the page loaded.',
  axe: 'Found by axe-core, the accessibility rules engine.',
};

export function countBySeverity(findings) {
  return Object.fromEntries(SEVERITIES.map((s) => [s, findings.filter((f) => f.severity === s).length]));
}

const short = (url) => {
  try {
    const u = new URL(url);
    return (u.pathname + u.search) || '/';
  } catch {
    return url;
  }
};
const cell = (v) => String(v ?? '').replaceAll('|', '\\|').replace(/\s+/g, ' ');
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const rank = (f) => SEVERITIES.indexOf(f.severity);

/** The same problem on many pages and screens is one entry with a list of places. */
export function grouped(findings) {
  const groups = new Map();
  for (const f of findings) {
    const key = `${f.severity}|${f.title}`;
    if (!groups.has(key)) groups.set(key, { ...f, places: [] });
    groups.get(key).places.push(f.page ? `${short(f.page)} on ${f.device}${f.n ? ` (#${f.n})` : ''}` : 'whole site');
  }
  return [...groups.values()].sort((a, b) => rank(a) - rank(b) || b.places.length - a.places.length);
}

export function renderMarkdown(run) {
  const { when, start, devices, pages, findings, site, sheet, gaps, skipped, manual } = run;
  const all = [...findings, ...site];
  const counts = countBySeverity(all);
  const groups = grouped(all);
  const lines = ['# frontend-spidey report', '', `${start.join(', ')}  ·  ${when}`, ''];
  if (gaps.length) {
    lines.push('> **Incomplete.** These did not run, so nothing here says they are fine:');
    for (const g of gaps) lines.push(`> - ${g}`);
    lines.push('');
  }
  lines.push(`**Checked:** ${pages.length} page(s) on ${devices.map((d) => d.label).join(', ')}.  **Findings:** ${SEVERITIES.map((s) => `${counts[s]} ${s}`).join(', ')}.`, '', 'Open `report.html` to see every page with its problems boxed and numbered.', '');

  const top = groups.filter((g) => g.severity !== 'info').slice(0, 3);
  if (top.length) {
    lines.push('## Worst first', '');
    top.forEach((f, i) => lines.push(`${i + 1}. **${f.title}** (${f.severity}). ${f.impact} Where: ${f.places[0]}${f.places.length > 1 ? ` and ${f.places.length - 1} more` : ''}.`));
    lines.push('');
  }

  lines.push('## Pages', '', `| Page | ${devices.map((d) => d.label).join(' | ')} |`, `| --- | ${devices.map(() => '---').join(' | ')} |`);
  for (const p of pages) {
    const cells = devices.map((d) => {
      const v = p.views[d.name];
      if (!v) return 'not checked';
      if (v.error) return `failed: ${cell(v.error).slice(0, 60)}`;
      const c = countBySeverity(v.findings);
      const worst = SEVERITIES.find((s) => c[s] && s !== 'info');
      return `${v.findings.filter((f) => f.severity !== 'info').length} problem(s)${worst ? `, worst ${worst}` : ''}`;
    });
    lines.push(`| ${cell(short(p.url))} | ${cells.join(' | ')} |`);
  }

  if (sheet) {
    lines.push('', '## Brand sheet', '', 'What the site uses today, across every page checked. A consistent brand keeps each list short.', '');
    if (sheet.accents.length) lines.push(`- **Accent colours:** ${sheet.accents.map((c) => `\`${c.hex}\` ${Math.max(1, Math.round(c.share * 100))}%`).join(', ')}`);
    if (sheet.neutrals.length) lines.push(`- **Greys, whites and blacks:** ${sheet.neutrals.map((c) => `\`${c.hex}\``).join(', ')}`);
    if (sheet.fonts.length) lines.push(`- **Fonts:** ${sheet.fonts.map((f) => `${f.family} ${Math.max(1, Math.round(f.share * 100))}%`).join(', ')}`);
    if (sheet.buttons.length) lines.push(`- **Button styles** (background, text colour, corners, font, size, weight): ${sheet.buttons.slice(0, 8).map((b) => `\`${b.style}\` ×${b.count}`).join('; ')}`);
    if (sheet.radii.length) lines.push(`- **Corner sizes:** ${sheet.radii.map((r) => `${r}px`).join(', ')}`);
    if (sheet.h1Sizes.length) lines.push(`- **Main heading sizes:** ${sheet.h1Sizes.map((s) => `${s}px`).join(', ')}`);
  }

  lines.push('', '## Findings', '');
  if (!all.length) lines.push(gaps.length ? 'None from the checks that ran.' : 'None from these checks. That is not a promise the site looks right everywhere: see "Not checked" below.');
  for (const f of groups) {
    lines.push(`### [${f.severity}] ${f.title}`, '', `**What visitors get:** ${f.impact}`, '');
    for (const place of f.places.slice(0, 12)) lines.push(`- ${place}`);
    if (f.places.length > 12) lines.push(`- and ${f.places.length - 12} more (see report.json)`);
    if (f.detail) lines.push('', f.detail);
    lines.push('', `**How sure:** ${SURE[f.confidence] ?? SURE.measured}`);
    if (f.fix) lines.push('', `**Fix:** ${f.fix}`);
    lines.push('', '**Confirm the fix:** run frontend-spidey again on the same pages: this finding should be gone.', '');
    if (f.ref) lines.push(`[Why this matters](${f.ref})`, '');
  }

  lines.push('## Not checked', '', 'Nothing below was looked at by this run. Check these by hand, or ask Claude to look at the screenshots and code.', '');
  for (const g of gaps) lines.push(`- ${g}`);
  for (const [why, n] of skipped) lines.push(`- ${n} link(s) not visited: ${why}.`);
  for (const item of manual) lines.push(`- ${item}`);
  return `${lines.join('\n')}\n`;
}

export function renderHtml(run) {
  const { when, start, devices, pages, findings, site, sheet, gaps } = run;
  const all = [...findings, ...site];
  const counts = countBySeverity(all);
  const sev = (s) => `<span class="sev ${s}">${s}</span>`;
  const swatches = (list) => list.map((c) => `<span class="sw" title="${esc(c.members?.join(', ') ?? c.hex)}"><i style="background:${esc(c.hex)}"></i>${esc(c.hex)}</span>`).join('');
  const pageBlocks = pages
    .map((p, pi) => {
      const views = devices
        .map((d) => {
          const v = p.views[d.name];
          if (!v) return '';
          if (v.error) return `<div class="view"><h4>${esc(d.label)}</h4><p class="err">Could not check: ${esc(v.error)}</p></div>`;
          const items = v.findings.map((f) => `<li>${sev(f.severity)} <b>#${f.n}</b> ${esc(f.title)}<div class="imp">${esc(f.impact)}</div></li>`).join('');
          return `<div class="view ${d.kind}"><h4>${esc(d.label)} <small>${d.width}×${d.height}</small></h4><a href="screenshots/${esc(v.shots.page)}" target="_blank"><img loading="lazy" src="screenshots/${esc(v.shots.page)}" alt="${esc(d.label)} view of ${esc(short(p.url))}"></a>${v.shots.cut ? '<p class="note">Screenshot cut at 12000px.</p>' : ''}<ol class="items">${items || '<li class="ok">Nothing found at this size.</li>'}</ol></div>`;
        })
        .join('');
      return `<section id="p${pi}"><h3><a href="${esc(p.url)}">${esc(short(p.url))}</a>${p.title ? ` <small>${esc(p.title)}</small>` : ''}</h3><div class="views">${views}</div></section>`;
    })
    .join('');
  const siteItems = site.map((f) => `<li>${sev(f.severity)} <b>${esc(f.title)}</b><div class="imp">${esc(f.impact)}</div>${f.detail ? `<div class="det">${esc(f.detail)}</div>` : ''}<div class="fix"><b>Fix:</b> ${esc(f.fix)}</div></li>`).join('');
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>frontend-spidey report</title><style>
:root{--ink:#1f2328;--muted:#59636e;--line:#d1d9e0;--bg:#f6f8fa}
*{box-sizing:border-box}body{margin:0;font:15px/1.5 system-ui,-apple-system,Segoe UI,sans-serif;color:var(--ink);background:#fff}
header{padding:24px 32px;border-bottom:1px solid var(--line);background:var(--bg)}h1{margin:0 0 4px;font-size:24px}main{padding:16px 32px 64px;max-width:1600px}
.muted,small{color:var(--muted);font-weight:400}.counts span{margin-right:12px}
.sev{display:inline-block;padding:0 6px;border-radius:4px;font-size:12px;font-weight:600;color:#fff;text-transform:uppercase}
.critical{background:#b00020}.high{background:#d93025}.medium{background:#e37400}.low{background:#1a73e8}.info{background:#5f6368}
.gaps{border-left:4px solid #d93025;background:#fff4f2;padding:8px 16px;margin:16px 0}
section{border-top:1px solid var(--line);padding:16px 0}.views{display:flex;gap:24px;align-items:flex-start;flex-wrap:wrap}
.view{flex:1 1 360px;min-width:300px}.view.touch{flex:0 1 340px}.view img{width:100%;border:1px solid var(--line);border-radius:6px;max-height:900px;object-fit:cover;object-position:top}
.items{padding-left:0;list-style:none}.items li,.site li{margin:6px 0}.imp,.det,.fix{color:var(--muted);font-size:14px}.ok{color:#1a7f37}.err{color:#d93025}
.sw{display:inline-flex;align-items:center;gap:4px;margin:0 10px 6px 0;font:13px ui-monospace,monospace}.sw i{width:18px;height:18px;border-radius:4px;border:1px solid var(--line);display:inline-block}
.site{list-style:none;padding:0}
</style></head><body><header><h1>frontend-spidey report</h1><div class="muted">${esc(start.join(', '))} · ${esc(when)} · ${pages.length} page(s) on ${esc(devices.map((d) => d.label).join(', '))}</div>
<div class="counts">${SEVERITIES.map((s) => `<span>${sev(s)} ${counts[s]}</span>`).join('')}</div></header><main>
${gaps.length ? `<div class="gaps"><b>Incomplete.</b> These did not run, so nothing here says they are fine:<ul>${gaps.map((g) => `<li>${esc(g)}</li>`).join('')}</ul></div>` : ''}
${sheet ? `<h2>Brand sheet</h2><p class="muted">What the site uses today, across every page checked. A consistent brand keeps each list short.</p><p><b>Accent colours</b><br>${swatches(sheet.accents) || 'none'}</p><p><b>Greys, whites and blacks</b><br>${swatches(sheet.neutrals) || 'none'}</p><p><b>Fonts:</b> ${esc(sheet.fonts.map((f) => f.family).join(', ') || 'none')}</p><p><b>Button styles:</b> ${sheet.buttons.length} (${esc(sheet.buttons.slice(0, 6).map((b) => `"${b.sample}" ${b.style}`).join('; '))})</p><p><b>Corner sizes:</b> ${esc(sheet.radii.map((r) => `${r}px`).join(', ') || 'none')}</p>` : ''}
${site.length ? `<h2>Across the site</h2><ul class="site">${siteItems}</ul>` : ''}
<h2>Every page</h2><p class="muted">Each box on a screenshot is numbered like the list beside it. Click a screenshot to open it full size.</p>${pageBlocks}
</main></body></html>`;
}

export function writeReport(dir, run) {
  mkdirSync(join(dir, 'screenshots'), { recursive: true });
  // The report shows unfinished pages and, with --session, a signed-in account: keep it out of git.
  writeFileSync(join(dir, '.gitignore'), '*\n');
  writeFileSync(join(dir, 'report.md'), renderMarkdown(run));
  writeFileSync(join(dir, 'report.html'), renderHtml(run));
  const json = { ...run, skipped: Object.fromEntries(run.skipped) };
  writeFileSync(join(dir, 'report.json'), `${JSON.stringify(json, (k, v) => (k === 'marks' ? undefined : v), 2)}\n`);
  return join(dir, 'report.md');
}
