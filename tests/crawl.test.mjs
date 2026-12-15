import assert from 'node:assert/strict';
import { test } from 'node:test';
import { normalize, parseSitemap, pattern, Queue, shouldVisit } from '../skills/frontend-spidey/scripts/lib/crawl.mjs';

test('one address per page', () => {
  assert.equal(normalize('https://x.test/about/#team'), 'https://x.test/about');
  assert.equal(normalize('/pricing?utm_source=a&b=2&a=1', 'https://x.test/'), 'https://x.test/pricing?a=1&b=2');
  assert.equal(normalize('https://x.test/'), 'https://x.test/');
  assert.equal(normalize('mailto:a@x.test'), null);
  assert.equal(normalize('javascript:void(0)'), null);
  assert.equal(normalize('not a url'), null);
});

test('pages built from one template share a pattern', () => {
  assert.equal(pattern('https://x.test/blog/my-first-post'), pattern('https://x.test/blog/another-post'));
  assert.equal(pattern('https://x.test/products/123'), pattern('https://x.test/products/456'));
  assert.notEqual(pattern('https://x.test/about'), pattern('https://x.test/pricing'));
});

test('links that act instead of show are never followed', () => {
  const origins = new Set(['https://x.test']);
  for (const href of ['https://x.test/logout', 'https://x.test/auth/sign-out', 'https://x.test/account/delete', 'https://x.test/items/4?action=remove', 'https://x.test/unsubscribe']) {
    assert.equal(shouldVisit(href, { origins }).ok, false, href);
  }
  assert.equal(shouldVisit('https://x.test/settings', { origins, text: 'Log out' }).ok, false);
  assert.equal(shouldVisit('https://x.test/dashboard', { origins }).ok, true);
  assert.equal(shouldVisit('https://other.test/', { origins }).why, 'another site');
  assert.equal(shouldVisit('https://x.test/brochure.pdf', { origins }).ok, false);
  assert.equal(shouldVisit('https://x.test/admin/users', { origins, exclude: /^\/admin/ }).why, '--exclude');
});

test('the queue keeps to the page limit and the per-template limit, and counts what it skipped', () => {
  const q = new Queue({ max: 3, perPattern: 2, origins: new Set(['https://x.test']) });
  q.add('https://x.test/', { force: true });
  for (const slug of ['a-post', 'b-post', 'c-post']) q.add(`/blog/${slug}`, { base: 'https://x.test/', from: 'https://x.test/' });
  q.add('/logout', { base: 'https://x.test/' });
  q.add('/', { base: 'https://x.test/' });
  assert.deepEqual(q.todo, ['https://x.test/', 'https://x.test/blog/a-post', 'https://x.test/blog/b-post']);
  assert.equal(q.skipped.get('more pages built from the same template'), 1);
  assert.equal(q.skipped.get('looks like an action (log out, delete, cancel)'), 1);
  assert.equal(q.linkedFrom.get('https://x.test/blog/a-post'), 'https://x.test/');
  assert.equal(q.next(3), null);
  assert.equal(q.next(0), 'https://x.test/');
});

test('sitemaps and sitemap indexes', () => {
  assert.deepEqual(parseSitemap('<urlset><url><loc>https://x.test/a</loc></url><url><loc> https://x.test/b?x=1&amp;y=2 </loc></url></urlset>'), { index: false, locs: ['https://x.test/a', 'https://x.test/b?x=1&y=2'] });
  assert.equal(parseSitemap('<sitemapindex><sitemap><loc>https://x.test/s1.xml</loc></sitemap></sitemapindex>').index, true);
  assert.deepEqual(parseSitemap('<urlset><url><loc><![CDATA[https://x.test/c]]></loc></url></urlset>').locs, ['https://x.test/c']);
});
