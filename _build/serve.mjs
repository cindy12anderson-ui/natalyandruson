// Local preview server mimicking vercel.json: clean URLs, custom 404 and the site's CSP.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
const root = path.resolve(process.argv[2] || '..');
const port = +(process.argv[3] || 8080);
const cfg = JSON.parse(fs.readFileSync(path.join(root, 'vercel.json'), 'utf8'));
const csp = cfg.headers[0].headers.find((h) => h.key === 'Content-Security-Policy').value.replace('; upgrade-insecure-requests', '');
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.json': 'application/json', '.xml': 'application/xml', '.txt': 'text/plain', '.svg': 'image/svg+xml' };
http.createServer((req, res) => {
  let u = decodeURIComponent(req.url.split('?')[0]);
  if (u === '/projects') u = '/projects/the-linear-apartment';
  let f = path.join(root, u);
  if (!f.startsWith(root)) { res.writeHead(403); return res.end(); }
  if (u.endsWith('/')) f = path.join(f, 'index.html');
  else if (!path.extname(f)) f += '.html';
  let code = 200;
  if (!fs.existsSync(f)) { f = path.join(root, '404.html'); code = 404; }
  res.writeHead(code, { 'Content-Type': types[path.extname(f)] || 'application/octet-stream', 'Content-Security-Policy': csp });
  fs.createReadStream(f).pipe(res);
}).listen(port, () => console.log('http://localhost:' + port));
