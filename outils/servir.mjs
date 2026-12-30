// npm start : sert site/ sur http://127.0.0.1:8940
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
const T = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css' },
  port = +process.env.PORT || 8940;
http
  .createServer(async (q, r) => {
    const p = normalize(decodeURIComponent(q.url.split('?')[0])).replace(/^[\\/]+/, '') || 'index.html';
    if (p.startsWith('..')) {
      r.writeHead(403).end();
      return;
    }
    try {
      const d = await readFile(join('site', p));
      r.writeHead(200, {
        'content-type': T[extname(p)] || 'application/octet-stream',
        'cache-control': 'no-store',
      }).end(d);
    } catch {
      r.writeHead(404).end();
    }
  })
  .listen(port, '127.0.0.1', () => console.log(`http://127.0.0.1:${port}`));
