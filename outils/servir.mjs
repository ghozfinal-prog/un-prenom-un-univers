// Petit serveur local : http://127.0.0.1:8090 (ou PORT=…)
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8' };
const racine = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'site');
export function servir(port = 0, base = '/') {
  const s = http.createServer((q, r) => {
    let u; try { u = decodeURIComponent(new URL(q.url, 'http://x').pathname); } catch { r.writeHead(400).end(); return; }
    if (!u.startsWith(base)) { r.writeHead(404).end(); return; }
    let f = path.join(racine, u.slice(base.length) || '.'); if (f !== racine && !f.startsWith(racine + path.sep)) { r.writeHead(403).end(); return; }
    if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html');
    if (!fs.existsSync(f)) { r.writeHead(404).end('introuvable'); return; }
    r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream', 'cache-control': 'no-cache' }); fs.createReadStream(f).pipe(r);
  });
  return new Promise((ok) => s.listen(port, '127.0.0.1', () => ok({ s, port: s.address().port })));
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) { const { port } = await servir(+(process.env.PORT || 8090)); console.log('http://127.0.0.1:' + port); }
