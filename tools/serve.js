// Serves the built game on this computer. Set HOST=0.0.0.0 to reach it from a phone on the same wifi.
import http from 'node:http';
import fs from 'node:fs';

const FILES = { '/': ['index.html', 'text/html; charset=utf-8'], '/icon.png': ['icon.png', 'image/png'], '/manifest.webmanifest': ['manifest.webmanifest', 'application/manifest+json'] };
const port = +process.env.PORT || 8090, host = process.env.HOST || '127.0.0.1';
export const server = http.createServer((q, r) => {
  const f = FILES[q.url.split('?')[0]];
  if (!f) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': f[1], 'cache-control': 'no-store' });
  fs.createReadStream('docs/' + f[0]).pipe(r);
}).listen(port, host, () => console.log(`http://${host === '0.0.0.0' ? 'localhost' : host}:${port}`));
