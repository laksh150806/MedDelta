import http from 'node:http';
import {realpath, readFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root = await realpath(new URL('./dist/', import.meta.url));
const types = {
  html: 'text/html; charset=utf-8', js: 'text/javascript', mjs: 'text/javascript',
  css: 'text/css', json: 'application/json', csv: 'text/csv', svg: 'image/svg+xml',
  png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp',
  gz: 'application/gzip', pdf: 'application/pdf', wasm: 'application/wasm', ttf: 'font/ttf',
};
const policy = [
  "default-src 'self'", "connect-src 'self'", "frame-src 'none'",  "script-src 'self' 'wasm-unsafe-eval'", "worker-src 'self'",
  "img-src 'self' blob: data:", "font-src 'self' blob: data:", "style-src 'self' 'unsafe-inline'",
  "object-src 'none'", "base-uri 'none'", "frame-ancestors 'none'", "form-action 'none'",
].join('; ');

export function createServer(api) {
  return http.createServer(async (req, res) => {
    res.setHeader('Content-Security-Policy', policy);
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=()');
    res.setHeader('Cache-Control', 'no-store');
    if (!/^(localhost|127\.0\.0\.1)(:\d{1,5})?$/i.test(req.headers.host??'')) {
      res.writeHead(421).end();
      return;
    }
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'no-referrer');
    res.setHeader('Cross-Origin-Resource-Policy', 'same-origin');
    if (api && req.url.startsWith('/api/')) return api(req,res);
    if (!['GET', 'HEAD'].includes(req.method)) {
      res.writeHead(405, {Allow: 'GET, HEAD'}).end();
      return;
    }
    let name;
    try {
      name = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
    } catch {
      res.writeHead(400).end();
      return;
    }
    try {
      const file = await realpath(path.resolve(root, '.' + (name === '/' ? '/index.html' : name)));
      if (!file.startsWith(root + path.sep)) {
        res.writeHead(403).end();
        return;
      }
      const data = await readFile(file);
      const extension = path.extname(file).slice(1);
      res.setHeader('Content-Type', Object.hasOwn(types, extension) ? types[extension] : 'application/octet-stream');
      res.end(data);
    } catch {
      res.writeHead(404).end('Not found');
    }
  });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  createServer().listen(3000, '127.0.0.1', () => console.log('MedDelta: http://127.0.0.1:3000'));
}
