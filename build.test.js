// Запуск: node --test build.test.js. Собирает сайт во временную папку и проверяет результат.
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { build, links } from './build.mjs';

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'rno-build-')), out = path.join(tmp, 'dist'), res = build({ SITE_URL: 'https://example.kz/' }, out), html = fs.readFileSync(path.join(out, 'index.html'), 'utf8'), load = (f) => import(pathToFileURL(path.join(out, f)).href);
fs.writeFileSync(path.join(tmp, 'package.json'), '{"type":"module"}');
after(() => fs.rmSync(tmp, { recursive: true, force: true }));

test('сборка: все модули на месте, лишнего нет', () => {
  for (const m of res.modules) assert.ok(fs.existsSync(path.join(out, m)), m); for (const m of ['js/worker.js', 'js/engine/world.js', 'model/tower.js', 'model/shapes.js']) assert.ok(res.modules.includes(m), m);
  const files = fs.readdirSync(out, { recursive: true }).map((f) => f.replaceAll('\\', '/')); assert.ok(!files.some((f) => /\.test\.js$|tube\.js$/.test(f)), 'тесты и упаковка не попадают на сайт');
});
test('сборка: адрес сайта в карточке для соцсетей, без него путь остаётся относительным', () => {
  assert.ok(html.includes('content="https://example.kz/img/og.jpg"') && html.includes('rel="canonical" href="https://example.kz/"'));
  const plain = path.join(tmp, 'plain'); build({}, plain); assert.ok(fs.readFileSync(path.join(plain, 'index.html'), 'utf8').includes('content="/img/og.jpg"'));
  const auto = path.join(tmp, 'auto'); build({ VERCEL_PROJECT_PRODUCTION_URL: 'rno.vercel.app' }, auto); assert.ok(fs.readFileSync(path.join(auto, 'index.html'), 'utf8').includes('https://rno.vercel.app/img/og.jpg'));
});
test('вес: первый экран укладывается в 600 КБ без сжатия картинок и шрифтов', async () => {
  const { gzipSync } = await import('node:zlib'), sent = ['index.html', 'style.css', 'favicon.svg', ...res.modules, 'data/tower-ao.bin', 'data/bird-ao.bin'].reduce((s, f) => s + gzipSync(fs.readFileSync(path.join(out, f))).length, 0), fonts = fs.readdirSync(path.join(out, 'fonts')).filter((f) => f.endsWith('.woff2')).reduce((s, f) => s + fs.statSync(path.join(out, 'fonts', f)).size, 0);
  assert.ok(sent + fonts < 600 * 1024, `${Math.round((sent + fonts) / 1024)} КБ`);
});
test('кадр: на всей ленте камера и состояние считаются без NaN', async () => {
  const { look, between } = await load('js/poses.js'), { LENGTH, locate, SCENES } = await load('js/timeline.js'), place = Object.fromEntries(SCENES.map((s) => [s.id, { dist: 80, sx: 0.1, sy: 0 }])), flat = (v) => (typeof v === 'object' ? Object.values(v).flatMap(flat) : [v]);
  for (const wide of [true, false]) for (let T = 0; T <= LENGTH; T += 0.02) { const { i, p, w } = locate(T), ctx = { wide, time: T, kind: i > 9 ? 6 : Math.floor(p * 6.999), place }, a = look(SCENES[i].id, p, ctx), st = w > 0 ? between(a, look(SCENES[i + 1].id, 0, ctx), SCENES[i].id, SCENES[i + 1].id, w) : a; assert.ok(flat(st).every(Number.isFinite), `T ${T.toFixed(2)}`); assert.ok(st.cam.dist > 20 && st.build >= 0 && st.build <= 1, `T ${T.toFixed(2)}`); }
});
test('сборка: находит ссылки на шрифты, данные и картинки, чтобы не выложить сайт без них', () => {
  const css = links(fs.readFileSync(path.join(out, 'style.css'), 'utf8')), js = links(fs.readFileSync(path.join(out, 'js/main.js'), 'utf8')), page = links(html);
  assert.equal(css.filter((f) => f.endsWith('.woff2')).length, 6); assert.deepEqual(js.sort(), ['/data/bird-ao.bin', '/data/tower-ao.bin']); for (const f of ['/img/og.jpg', '/img/tower.webp', '/img/samruk.webp', '/img/icon-180.png', '/favicon.svg', '/style.css']) assert.ok(page.includes(f), f);
});
