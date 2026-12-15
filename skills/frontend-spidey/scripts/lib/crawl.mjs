// Which pages to visit. Every page of the site, not only the landing page, but never a link that could change something.

// Links that act instead of show: following one while signed in could log out, delete or cancel.
export const RISKY = /(^|[\/_\-.?=&])(log-?out|sign-?out|logoff|delete|remove|destroy|unsubscribe|deactivate|cancel|revoke|reset|disconnect|leave|purge|clear|archive|close-account)([\/_\-.?=&]|$)/i;
const FILE = /\.(pdf|zip|gz|tgz|rar|7z|dmg|exe|msi|apk|ipa|png|jpe?g|gif|webp|avif|svg|ico|mp4|webm|mov|mp3|wav|ogg|csv|xlsx?|docx?|pptx?|json|xml|txt|rss|atom|woff2?|ttf|eot|css|js|map)$/i;

/** One address per page: no #fragment, no tracking parameters, sorted query, no trailing slash except the root. */
export function normalize(href, base) {
  let u;
  try {
    u = new URL(href, base);
  } catch {
    return null;
  }
  if (!/^https?:$/.test(u.protocol)) return null;
  u.hash = '';
  for (const key of [...u.searchParams.keys()]) if (/^(utm_|fbclid$|gclid$|mc_|ref$|_ga$)/i.test(key)) u.searchParams.delete(key);
  u.searchParams.sort();
  if (u.pathname.length > 1 && u.pathname.endsWith('/')) u.pathname = u.pathname.slice(0, -1);
  return u.href;
}

/** Pages that share a template (/blog/one, /blog/two) share a pattern, so a blog with 500 posts does not use up the whole run. */
export function pattern(url) {
  const u = new URL(url);
  const parts = u.pathname
    .split('/')
    .filter(Boolean)
    .map((seg) => (/\d/.test(seg) || seg.length > 24 || /^[0-9a-f-]{16,}$/i.test(seg) ? '*' : seg));
  // The last part of a deep path is usually an item: /blog/my-first-post and /blog/second-post.
  if (parts.length >= 2 && parts.at(-1) !== '*' && /-/.test(parts.at(-1))) parts[parts.length - 1] = '*';
  return `${u.host}/${parts.join('/')}${u.search ? '?' : ''}`;
}

/** Whether a link should be visited: same site, a page (not a file), not an action, not excluded. */
export function shouldVisit(url, { origins, exclude, text = '' }) {
  if (!url) return { ok: false, why: 'not a web address' };
  const u = new URL(url);
  if (!origins.has(u.origin)) return { ok: false, why: 'another site' };
  if (FILE.test(u.pathname)) return { ok: false, why: 'a file, not a page' };
  if (RISKY.test(u.pathname + u.search) || RISKY.test(text.replace(/\s+/g, '-'))) return { ok: false, why: 'looks like an action (log out, delete, cancel)' };
  if (exclude && exclude.test(u.pathname + u.search)) return { ok: false, why: '--exclude' };
  return { ok: true };
}

/** Page addresses listed in a sitemap. Follows a sitemap index one level down. */
export function parseSitemap(xml) {
  const locs = [...String(xml).matchAll(/<loc>\s*(?:<!\[CDATA\[)?\s*([^<\]\s]+)\s*(?:\]\]>)?\s*<\/loc>/gi)].map((m) => m[1].replace(/&amp;/g, '&'));
  return { index: /<sitemapindex/i.test(xml), locs };
}

/**
 * The visit order. Start pages first, then pages in the order they were found, at most `perPattern`
 * pages that share a template, at most `max` pages in all.
 */
export class Queue {
  constructor({ max = 25, perPattern = 3, origins, exclude }) {
    Object.assign(this, { max, perPattern, origins, exclude });
    this.seen = new Set();
    this.todo = [];
    this.patterns = new Map();
    this.skipped = new Map(); // reason -> count
    this.linkedFrom = new Map();
  }
  add(href, { base, from, text, force = false } = {}) {
    const url = normalize(href, base);
    if (!url || this.seen.has(url)) return false;
    const verdict = force ? { ok: true } : shouldVisit(url, { origins: this.origins, exclude: this.exclude, text });
    if (!verdict.ok) {
      if (verdict.why !== 'another site' && verdict.why !== 'not a web address') this.skipped.set(verdict.why, (this.skipped.get(verdict.why) || 0) + 1);
      return false;
    }
    const p = pattern(url);
    if (!force && (this.patterns.get(p) || 0) >= this.perPattern) {
      this.skipped.set('more pages built from the same template', (this.skipped.get('more pages built from the same template') || 0) + 1);
      this.seen.add(url);
      return false;
    }
    this.seen.add(url);
    this.patterns.set(p, (this.patterns.get(p) || 0) + 1);
    if (from) this.linkedFrom.set(url, from);
    this.todo.push(url);
    return true;
  }
  next(visited) {
    if (visited >= this.max) return null;
    return this.todo.shift() ?? null;
  }
  get left() {
    return this.todo.length;
  }
}
