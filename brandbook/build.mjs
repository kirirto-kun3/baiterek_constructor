// Собирает брендбуки: страницы из src/*.js в HTML, затем в PDF через установленный Chrome. Без npm-зависимостей.
// overview.js отличается: это одна вертикальная картинка PNG для чата, сравнение трёх вариантов.
// Запуск: node brandbook/build.mjs [fire|heritage|manual|overview ...] [--html]   (--html: только HTML, без PDF)
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { BASE_CSS } from './src/common.js';

const dir = path.dirname(fileURLToPath(import.meta.url)), args = process.argv.slice(2);
const all = fs.readdirSync(path.join(dir, 'src')).filter((f) => f !== 'common.js').map((f) => f.replace('.js', ''));
const names = args.filter((a) => !a.startsWith('--')), htmlOnly = args.includes('--html');
const chrome = [process.env.CHROME_PATH, 'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', '/usr/bin/google-chrome', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find((p) => p && fs.existsSync(p));
fs.mkdirSync(path.join(dir, 'pdf'), { recursive: true });

await Promise.all((names.length ? names : all).map(async (name) => {
  const { default: book } = await import(pathToFileURL(path.join(dir, 'src', name + '.js')).href);
  const html = path.join(dir, book.slug + '.html'), pdf = path.join(dir, 'pdf', 'RNO-' + book.slug + (book.image ? '.png' : '.pdf'));
  fs.writeFileSync(html, `<!doctype html>\n<html lang="ru"><head><meta charset="utf-8"><title>${book.title}</title><style>${BASE_CSS}${book.css}</style></head>\n<body>\n${book.pages.join('\n')}\n</body></html>\n`);
  if (htmlOnly) return console.log(`${path.basename(html)}: ${book.pages.length} страниц`);
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'rno-pdf-'));
  await new Promise((ok, no) => spawn(chrome, ['--headless=new', '--disable-gpu', '--no-pdf-header-footer', '--allow-file-access-from-files', '--virtual-time-budget=20000', `--user-data-dir=${profile}`, ...(book.image ? [`--window-size=${book.image.join(',')}`, '--hide-scrollbars', `--screenshot=${pdf}`] : [`--print-to-pdf=${pdf}`]), pathToFileURL(html).href], { stdio: 'ignore' }).on('exit', (c) => (c ? no(new Error('Chrome завершился с кодом ' + c)) : ok())));
  try { fs.rmSync(profile, { recursive: true, force: true }); } catch {}
  console.log(`${path.basename(pdf)}: ${book.pages.length} страниц, ${(fs.statSync(pdf).size / 1048576).toFixed(1)} МБ`);
}));
