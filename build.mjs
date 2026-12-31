// Сборка сайта в dist/: копирует site/ и нужные части model/, подставляет адрес сайта и предзагрузку модулей.
// Без зависимостей. Запуск: node build.mjs. Адрес для карточки в соцсетях: SITE_URL или домен проекта на Vercel.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url)), at = (...p) => path.join(root, ...p);

/** Все модули, до которых можно дойти от entry по import и new Worker. Пути от корня сборки. */
export function graph(entry, read) {
  const seen = new Set(), walk = (file) => {
    if (seen.has(file)) return; seen.add(file);
    for (const [, a, b] of read(file).matchAll(/(?:from|import)\s*['"](\.[^'"]+)['"]|new URL\(['"](\.[^'"]+\.js)['"]/g)) walk(path.posix.join(path.posix.dirname(file), a || b));
  };
  walk(entry); return [...seen];
}
/** site/js импортирует ../model/, а модель лежит рядом с site/: в сборке она попадает в dist/model/. */
export const source = (file) => (file.startsWith('model/') ? at(file) : at('site', file));

/** Пути вида /папка/файл.расширение, на которые ссылается текст: атрибуты, url() и строки в коде. */
export const links = (text) => [...text.matchAll(/["'(](?:https?:\/\/[^/"'()]+)?(\/(?:img|fonts|data|js|model|community)\/[\w./-]+\.[a-z0-9]+|\/[\w-]+\.(?:css|svg))["')]/g)].map((m) => m[1]);

export function build(env = process.env, out = at('dist')) {
  const read = (file) => fs.readFileSync(source(file), 'utf8'), modules = graph('js/main.js', read);
  fs.rmSync(out, { recursive: true, force: true }); fs.mkdirSync(out, { recursive: true });
  fs.cpSync(at('site'), out, { recursive: true, filter: (f) => !f.endsWith('.test.js') });
  for (const f of modules.filter((m) => m.startsWith('model/'))) { fs.mkdirSync(path.dirname(path.join(out, f)), { recursive: true }); fs.copyFileSync(at(f), path.join(out, f)); }

  const host = (env.SITE_URL || (env.VERCEL_PROJECT_PRODUCTION_URL && 'https://' + env.VERCEL_PROJECT_PRODUCTION_URL) || '').replace(/\/+$/, ''), page = path.join(out, 'index.html'); let html = fs.readFileSync(page, 'utf8');
  if (host) html = html.replace('content="/img/og.jpg"', `content="${host}/img/og.jpg"`).replace('<meta property="og:type"', `<link rel="canonical" href="${host}/">\n<meta property="og:url" content="${host}/">\n<meta property="og:type"`);
  html = html.replace('<script type="module"', modules.filter((m) => m !== 'js/main.js').map((m) => `<link rel="modulepreload" href="/${m}">`).join('\n') + '\n<script type="module"'); fs.writeFileSync(page, html);

  const files = fs.readdirSync(out, { recursive: true, withFileTypes: true }).filter((d) => d.isFile());
  const missing = files.filter((d) => /\.(html|css|js)$/.test(d.name)).flatMap((d) => links(fs.readFileSync(path.join(d.parentPath, d.name), 'utf8'))).filter((f) => !fs.existsSync(path.join(out, f))); if (missing.length) throw new Error('В сборке нет файлов: ' + [...new Set(missing)].join(', '));
  const size = files.reduce((s, d) => s + fs.statSync(path.join(d.parentPath, d.name)).size, 0);
  return { host, modules, files: files.length, size };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) { const r = build(); console.log(`dist/: ${r.files} файлов, ${(r.size / 1024).toFixed(0)} КБ, модулей ${r.modules.length}${r.host ? ', адрес ' + r.host : ', адрес сайта не задан: картинка для соцсетей с относительным путём'}`); }
