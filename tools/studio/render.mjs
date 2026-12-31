// Рендер кадров студии в WebP без зависимостей: поднимает локальный сервер, открывает Chrome без окна, принимает файлы.
// Запуск: node tools/studio/render.mjs <кадр|all> [--out папка] [--scale 1] [--samples 420]
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const args = process.argv.slice(2), opt = (k, d) => { const i = args.indexOf('--' + k); return i >= 0 ? args[i + 1] : d; };
const shots = args.filter((a, i) => !a.startsWith('--') && !(args[i - 1] || '').startsWith('--')).join(',') || 'all';
const out = path.resolve(opt('out', path.join(root, 'brandbook/assets/render')));
const chrome = [process.env.CHROME_PATH, 'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', '/usr/bin/google-chrome', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find((p) => p && fs.existsSync(p));
if (!chrome) { console.error('Не найден Chrome. Укажите путь в CHROME_PATH.'); process.exit(2); }
fs.mkdirSync(out, { recursive: true });

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.css': 'text/css', '.woff2': 'font/woff2', '.json': 'application/json' };
let child, failed = false;
const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'rno-studio-'));
const finish = (code) => { child?.kill(); server.close(); setTimeout(() => { try { fs.rmSync(profile, { recursive: true, force: true }); } catch {} process.exit(code); }, 400); };
const server = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://x');
  if (req.method === 'POST') {
    const chunks = []; req.on('data', (c) => chunks.push(c)).on('end', () => {
      const body = Buffer.concat(chunks); res.end('ok');
      if (url.pathname === '/save') { const file = path.join(out, path.basename(url.searchParams.get('name'))); fs.writeFileSync(file, body); console.log(`${path.basename(file)}  ${(body.length / 1024).toFixed(0)} КБ`); }
      if (url.pathname === '/log') console.log(body.toString());
      if (url.pathname === '/fail') { failed = true; console.error(body.toString()); finish(1); }
      if (url.pathname === '/done') finish(failed ? 1 : 0);
    });
    return;
  }
  const file = path.join(root, decodeURIComponent(url.pathname));
  if (!file.startsWith(root) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.statusCode = 404; return res.end(); }
  res.setHeader('content-type', TYPES[path.extname(file)] || 'application/octet-stream'); fs.createReadStream(file).pipe(res);
});
server.listen(0, '127.0.0.1', () => {
  const q = new URLSearchParams({ shots, scale: opt('scale', '1'), samples: opt('samples', '420') });
  const url = `http://127.0.0.1:${server.address().port}/tools/studio/index.html?${q}`;
  child = spawn(chrome, ['--headless=new', '--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=d3d11', '--disable-background-timer-throttling', `--user-data-dir=${profile}`, '--no-first-run', url], { stdio: 'ignore' });
  setTimeout(() => { console.error('Превышено время ожидания (9 минут).'); finish(1); }, 540000).unref();
});
