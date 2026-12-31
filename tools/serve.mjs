// Локальный сервер сайта без зависимостей. Повторяет раскладку сборки и вызывает функцию api/lead.js, как Vercel.
// Запуск: node tools/serve.mjs [--dist] [--port 5173]
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const TYPES = { html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', css: 'text/css; charset=utf-8', json: 'application/json', svg: 'image/svg+xml', webp: 'image/webp', jpg: 'image/jpeg', png: 'image/png', woff2: 'font/woff2', bin: 'application/octet-stream', txt: 'text/plain; charset=utf-8', webmanifest: 'application/manifest+json' };

/** Поднимает сервер и возвращает его, когда порт занят. port 0: любой свободный. */
export function serve({ dist = false, port = 0 } = {}) {
  const roots = dist ? [['/', 'dist']] : [['/model/', 'model'], ['/lab/', '.scratch/landing/lab'], ['/', 'site']];
  if (fs.existsSync(path.join(root, '.env'))) process.loadEnvFile(path.join(root, '.env'));
  const server = http.createServer(async (req, res) => {
    const url = new URL(req.url, `http://${req.headers.host}`);
    if (url.pathname.startsWith('/api/')) {
      try {
        const file = path.join(root, 'api', path.basename(url.pathname) + '.js'), mod = await import(pathToFileURL(file).href), chunks = []; for await (const c of req) chunks.push(c);
        const body = Buffer.concat(chunks), out = mod[req.method] ? await mod[req.method](new Request(url, { method: req.method, headers: req.headers, body: body.length ? body : undefined })) : new Response('Method Not Allowed', { status: 405 });
        res.writeHead(out.status, Object.fromEntries(out.headers)); return res.end(Buffer.from(await out.arrayBuffer()));
      } catch (e) { console.error(e); res.writeHead(500); return res.end(); }
    }
    const [prefix, dir] = roots.find(([p]) => url.pathname.startsWith(p)), base = path.join(root, dir); let file = path.join(base, decodeURIComponent(url.pathname.slice(prefix.length)));
    if (file.startsWith(base) && fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, 'index.html');
    if (!file.startsWith(base) || !fs.existsSync(file)) { res.writeHead(404, { 'content-type': 'text/plain' }); return res.end('404'); }
    res.writeHead(200, { 'content-type': TYPES[path.extname(file).slice(1)] || 'application/octet-stream', 'cache-control': 'no-store' }); fs.createReadStream(file).pipe(res);
  });
  return new Promise((ok, no) => server.once('error', no).listen(port, () => ok(server)));
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2), dist = args.includes('--dist'), i = args.indexOf('--port'), port = +(i < 0 ? 0 : args[i + 1]) || +process.env.PORT || 5173;
  await serve({ dist, port }); console.log(`http://localhost:${port}  (${dist ? 'сборка dist' : 'исходники site'})`);
}
