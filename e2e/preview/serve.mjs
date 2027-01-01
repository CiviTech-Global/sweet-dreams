// Serves .preview/out the way GitHub Pages does: under /sweet-dreams, folders as index.html, and 404.html for the rest.
import { createReadStream, existsSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, normalize } from 'node:path';
const types = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.txt': 'text/plain',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.jpg': 'image/jpeg',
  '.png': 'image/png',
  '.woff2': 'font/woff2',
  '.xml': 'application/xml',
  '.webmanifest': 'application/manifest+json',
};
createServer((req, res) => {
  const path = decodeURIComponent(new URL(req.url, 'http://x').pathname),
    send = (file, status = 200) => {
      res.writeHead(status, { 'Content-Type': types[extname(file)] ?? 'application/octet-stream' });
      createReadStream(file).pipe(res);
    };
  if (!path.startsWith('/sweet-dreams')) return res.writeHead(404).end();
  let file = join('.preview/out', normalize(path.slice(13) || '/'));
  if (existsSync(file) && statSync(file).isDirectory()) {
    if (!path.endsWith('/')) return res.writeHead(301, { Location: `${path}/` }).end();
    file = join(file, 'index.html');
  }
  return existsSync(file) ? send(file) : send('.preview/out/404.html', 404);
}).listen(Number(process.env.PORT ?? 3300));
