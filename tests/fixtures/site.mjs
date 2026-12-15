// A small site with known design problems, for the end-to-end test. It records every request it gets.
import { createServer } from 'node:http';

const page = (body, { viewport = true, title = 'Fixture', head = '' } = {}) => `<!doctype html><html lang="en"><head><meta charset="utf-8">${viewport ? '<meta name="viewport" content="width=device-width, initial-scale=1">' : ''}<title>${title}</title>${head}<style>body{margin:0;font:16px/1.5 Arial,sans-serif;color:#111;background:#fff}nav a{display:inline-block;padding:14px}main{padding:16px}</style></head><body><header><nav><a href="/">Home</a><a href="/wide">Wide</a><a href="/tiny">Tiny</a><a href="/missing">Missing</a><a href="/logout">Log out</a></nav></header><main>${body}</main><footer><a href="/">Home</a></footer></body></html>`;

const PAGES = {
  '/': page('<h1>Home</h1><p>Welcome.</p><a class="btn" style="background:#2563eb;color:#fff;padding:12px 20px;border-radius:8px;display:inline-block" href="/wide">Start</a><script>fetch("/api/track",{method:"POST",body:"x"}).catch(()=>{})</script>', { title: 'Home' }),
  '/wide': page('<h1>Wide</h1><div class="hero" style="width:900px;height:40px;background:#2563eb"></div><img src="/nope.png" width="100" height="100" alt="broken">', { title: 'Wide' }),
  '/tiny': page('<h1 style="font-family:Georgia">Tiny</h1><p style="color:#bbbbbb">Hard to read grey text on white.</p><div><a href="/" style="display:inline-block;width:14px;height:14px;font-size:9px;background:#9333ea;color:#fff">a</a><a href="/wide" style="display:inline-block;width:14px;height:14px;font-size:9px;background:#9333ea;color:#fff">b</a></div><button style="background:#f59e0b;border-radius:20px;font-family:Courier">Buy</button>', { viewport: false, title: 'Tiny' }),
  '/from-sitemap': page('<h1>Only in the sitemap</h1><p>Found through sitemap.xml.</p>', { title: 'Sitemap page' }),
  '/logout': page('<h1>Logged out</h1>'),
};

export function startSite() {
  const hits = [];
  const server = createServer((req, res) => {
    const path = new URL(req.url, 'http://x').pathname;
    hits.push({ method: req.method, path });
    if (path === '/robots.txt') return res.end(`User-agent: *\nSitemap: http://127.0.0.1:${server.address().port}/sitemap.xml\n`);
    if (path === '/sitemap.xml') return res.end(`<urlset><url><loc>http://127.0.0.1:${server.address().port}/from-sitemap</loc></url></urlset>`);
    if (PAGES[path]) {
      res.setHeader('content-type', 'text/html');
      return res.end(PAGES[path]);
    }
    res.statusCode = 404;
    res.setHeader('content-type', 'text/html');
    res.end(path.endsWith('.png') ? '' : page('<h1>Not found</h1>', { title: 'Not found' }));
  });
  return new Promise((resolve) => server.listen(0, '127.0.0.1', () => resolve({ url: `http://127.0.0.1:${server.address().port}/`, hits, close: () => new Promise((r) => server.close(r)) })));
}
