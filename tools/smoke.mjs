// Проверка сайта в настоящем Chrome без зависимостей: сюда попадают ошибки, которые уже случались.
// Запуск: node tools/smoke.mjs [--dist] [часть названия проверки]. Нужен установленный Chrome или путь в CHROME_PATH.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { serve } from './serve.mjs';

const args = process.argv.slice(2), only = args.find((a) => !a.startsWith('--'));
const chrome = [process.env.CHROME_PATH, 'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', '/usr/bin/google-chrome', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find((p) => p && fs.existsSync(p));
if (!chrome) { console.error('Не найден Chrome. Укажите путь в CHROME_PATH.'); process.exit(2); }

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const PHONE = { width: 390, height: 844, deviceScaleFactor: 1, mobile: true }, DESK = { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false };

/** Соединение с Chrome по DevTools Protocol. */
async function connect(url) {
  const ws = new WebSocket(url), wait = new Map(), subs = []; let id = 0; await new Promise((ok, no) => { ws.onopen = ok; ws.onerror = () => no(new Error('Chrome не отвечает')); });
  ws.onmessage = ({ data }) => {
    const m = JSON.parse(data), w = wait.get(m.id);
    if (w) { wait.delete(m.id); if (m.error) w.no(new Error(m.error.message)); else w.ok(m.result); } else subs.forEach((f) => f(m));
  };
  return { on: (f) => subs.push(f), send: (method, params = {}, sessionId) => new Promise((ok, no) => { wait.set(++id, { ok, no }); ws.send(JSON.stringify({ id, method, params, sessionId })); }) };
}

/** Чистая вкладка: свои куки и хранилище, ошибки страницы собираются в errors. */
async function tab(cdp, base, { screen = DESK, intro = false, before = '' } = {}) {
  const { browserContextId } = await cdp.send('Target.createBrowserContext'), { targetId } = await cdp.send('Target.createTarget', { url: 'about:blank', browserContextId, newWindow: true }), { sessionId } = await cdp.send('Target.attachToTarget', { targetId, flatten: true });
  const send = (m, p) => cdp.send(m, p, sessionId), errors = [];
  cdp.on((m) => {
    if (m.sessionId !== sessionId) return;
    if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.exception?.description?.split('\n')[0] || m.params.exceptionDetails.text);
    if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') errors.push(m.params.args.map((a) => a.value || a.description).join(' ').split('\n')[0]);
  });
  await Promise.all([send('Page.enable'), send('Runtime.enable'), send('Network.enable'), send('Emulation.setFocusEmulationEnabled', { enabled: true }), send('Emulation.setDeviceMetricsOverride', screen), send('Emulation.setTouchEmulationEnabled', { enabled: screen.mobile })]);
  await send('Page.addScriptToEvaluateOnNewDocument', { source: `${intro ? '' : "try { sessionStorage.setItem('rno-intro', '1'); } catch {}"}\n${before}` });
  const t = {
    send, errors, open: (hash = '') => send('Page.navigate', { url: base + hash }), screen: (s) => send('Emulation.setDeviceMetricsOverride', s), close: () => cdp.send('Target.disposeBrowserContext', { browserContextId }),
    async run(fn, ...a) { const r = await send('Runtime.evaluate', { expression: `(${fn})(...${JSON.stringify(a)})`, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text); return r.result.value; },
    async until(what, fn, ms = 15000) { const end = Date.now() + ms; while (Date.now() < end) { if (await t.run(fn).catch(() => false)) return; await sleep(40); } throw new Error('не дождались: ' + what); },
    ready: () => t.until('загрузка 3D', () => !!window.rno?.world?.loaded && !document.documentElement.classList.contains('intro')),
    async click(x, y) { for (const type of ['mousePressed', 'mouseReleased']) await send('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1 }); },
    go: (T) => t.run((T) => { scrollTo(0, T * rno.film.H); rno.film.jump(T); return new Promise((r) => { setTimeout(r, 160); }); }, T),
  };
  return t;
}
const ok = (v, text) => { if (!v) throw new Error(text); };
const scene = () => rno.film.scenes[rno.film.where.i].id;

const CHECKS = {
  'лента на компьютере и телефоне: сцены не накладываются, ошибок нет': (open) => Promise.all([DESK, PHONE].map(async (screen) => {
    const t = await open({ screen }); await t.open(); await t.ready();
    const bad = await t.run(async () => {
      const f = rno.film, out = [], end = document.documentElement.scrollHeight / f.H - 1;
      for (let T = 0; T < end; T += 0.23) { scrollTo(0, T * f.H); f.jump(T); await new Promise(requestAnimationFrame); await new Promise(requestAnimationFrame); const seen = f.planes.filter((p) => p.style.visibility === 'visible'); if (Math.abs(f.T - T) > 0.02 || !seen.length || seen.some((p) => !p.style.transform) || (seen.length > 1 && !f.scenes[f.where.i].front.style.clipPath)) out.push(T.toFixed(2)); }
      return out;
    }); ok(!bad.length, `${screen.width}: сбой на отметках ${bad.slice(0, 6).join(', ')}`);
    ok(await t.run(() => document.documentElement.scrollWidth <= innerWidth), `${screen.width}: горизонтальная прокрутка`); return t;
  })),

  'пропуск заставки на слабом устройстве: сайт продолжает листаться': async (open) => {
    const t = await open({ screen: PHONE, intro: true, before: `new MutationObserver(() => { if (document.documentElement.classList.contains('warm') && !window.__skip) { window.__skip = 1; setTimeout(() => document.body.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })), 20); } }).observe(document, { subtree: true, attributes: true, attributeFilter: ['class'] });` });
    await t.send('Emulation.setCPUThrottlingRate', { rate: 12 }); await t.open(); await t.until('пропуск заставки', () => window.__skip === 1 && !document.documentElement.classList.contains('intro'), 30000);
    await t.send('Emulation.setCPUThrottlingRate', { rate: 1 }); await sleep(1500); await t.run(() => scrollTo(0, 3 * rno.film.H)); await sleep(1300); const T = await t.run(() => rno.film.T); ok(Math.abs(T - 3) < 0.1, `прокрутили на 3 экрана, сцена на ${T}`); return t;
  },

  'меню работает, если нажать его во время среза': async (open) => {
    const t = await open({ intro: true, before: `new MutationObserver(() => { if (document.documentElement.classList.contains('reveal') && !window.__t) window.__t = setTimeout(() => { window.__hit = 1; document.querySelector('.head-nav a[href="#buy"]').click(); }, 260); }).observe(document, { subtree: true, attributes: true, attributeFilter: ['class'] });` });
    await t.open(); await t.until('нажатие', () => window.__hit === 1); await sleep(3600); ok(await t.run(scene) === 'buy', `первое нажатие: сцена ${await t.run(scene)}`);
    await t.run(() => document.querySelector('.head-nav a[href="#partners"]').click()); await sleep(2200); ok(await t.run(scene) === 'partners', `второе нажатие: сцена ${await t.run(scene)}`); return t;
  },

  'ссылки с хешем открывают свой раздел при обычной сети': (open) => Promise.all(['about', 'community', 'buy', 'partners', 'contacts'].map(async (hash) => {
    const t = await open(); await t.send('Network.emulateNetworkConditions', { offline: false, latency: 80, downloadThroughput: 1.25e6, uploadThroughput: 6e5 }); await t.open('#' + hash); await t.ready(); await sleep(1200);
    const want = hash === 'about' ? 'tourist' : hash, got = await t.run(scene); ok(got === want, `#${hash}: открылась сцена ${got}`); ok(await t.run(() => location.hash) === '#' + hash, `#${hash}: адрес потерял хеш`);
    if (hash === 'community') { await sleep(600); const n = await t.run(() => rno.world.minis.length); ok(n >= 12, `на карте ${n} башен вместо 12`); }
    if (hash === 'buy') { await t.run(() => { location.hash = '#contacts'; }); await sleep(900); ok(await t.run(scene) === 'contacts', `хеш, введённый на открытой странице: сцена ${await t.run(scene)}`); } return t;
  })),

  'меню на телефоне нажимается посреди среза и закрывается при повороте': async (open) => {
    const t = await open({ screen: PHONE }); await t.open(); await t.ready(); const shut = () => document.getElementById('menu').hidden;
    for (const T of [0.75, 0.9, 6.3, 8]) { await t.go(T); await t.click(356, 32); await sleep(120); ok(!(await t.run(shut)), `на отметке ${T} меню не открылось`); await t.click(356, 32); await sleep(120); ok(await t.run(shut), `на отметке ${T} меню не закрылось`); }
    await t.go(0); await t.click(356, 32); await sleep(700); await t.screen({ ...PHONE, width: 932, height: 430 }); await sleep(400); ok(await t.run(shut), 'после поворота на широкий экран меню осталось открытым'); return t;
  },

  'форма: понятная ошибка номера, без сервера предлагает WhatsApp и не теряет введённое': async (open) => {
    const t = await open(); await t.open('#partners'); await t.ready(); await t.run(() => { const real = window.fetch; window.fetch = (u, o) => (String(u).includes('/api/') ? Promise.resolve(new Response('{}', { status: 503 })) : real(u, o)); document.querySelector('#partners [data-open-form]').click(); });
    const fill = (phone) => t.run((phone) => { const f = document.getElementById('form').elements; Object.assign(f.name, { value: 'Айгерим' }); f.company.value = 'Отель'; f.email.value = 'a@b.kz'; f.phone.value = phone; document.getElementById('form-send').click(); return new Promise((r) => { setTimeout(() => r([document.getElementById('e-phone').textContent, document.getElementById('form-fail').hidden, decodeURIComponent(document.querySelector('#form-fail a')?.href || ''), f.phone.value]), 250); }); }, phone);
    const [err] = await fill('+7 705 988 89 3'); ok(err, 'неполный номер прошёл проверку'); const [e2, hidden, link, shown] = await fill('705 988 89 30'); ok(!e2 && !hidden, 'нет запасного пути'); ok(shown === '+7 705 988 89 30' && link.includes('Телефон: +7 705 988 89 30'), `номер испорчен: ${shown}`);
    await t.run(() => { const a = document.querySelector('#form-fail a'); a.removeAttribute('target'); a.addEventListener('click', (e) => e.preventDefault()); a.click(); }); await sleep(2600); ok(await t.run(() => !document.getElementById('done').hidden), 'нет сцены благодарности'); ok(await t.run(() => document.getElementById('f-name').value) === 'Айгерим', 'введённое стёрто до отправки в WhatsApp');
    await t.run(() => { document.getElementById('done-back').click(); setTimeout(() => document.querySelector('.head-nav a[href="#contacts"]').click(), 450); }); await sleep(3600); ok(await t.run(scene) === 'contacts', `меню сразу после возврата: сцена ${await t.run(scene)}`); return t;
  },

  'благодарность после заявки: меню её не перекрывает, потеря видеокарты не стирает': async (open) => {
    const t = await open({ screen: PHONE }); await t.open('#partners'); await t.ready();
    await t.run(() => {
      const real = window.fetch; window.fetch = (u, o) => (String(u).includes('/api/') ? Promise.resolve(new Response('{"ok":true}')) : real(u, o)); document.querySelector('#partners [data-open-form]').click();
      const f = document.getElementById('form').elements; f.name.value = 'Айгерим'; f.company.value = 'Отель'; f.email.value = 'a@b.kz'; f.phone.value = '87011234567';
      rno.world.g.gl.getExtension('WEBGL_lose_context').loseContext(); return new Promise((r) => { setTimeout(() => { document.getElementById('form-send').click(); r(); }, 300); });
    });
    await sleep(2600); const seen = () => { const d = document.getElementById('done'); return !!d && !d.hidden; }; ok(await t.run(seen), 'благодарность не показана');
    await t.click(356, 32); await sleep(300); ok(await t.run(() => document.getElementById('menu').hidden), 'поверх благодарности открылось меню');
    await t.run(() => document.getElementById('done-back').click()); await sleep(1500); await t.ready(); ok(await t.run(scene) === 'partners', 'после возврата сайт не ожил в том же разделе'); return t;
  },

  'обычная страница без 3D: все разделы видны': async (open) => {
    const t = await open({ screen: PHONE }); await t.open('?plain'); await sleep(600); const r = await t.run(() => [document.documentElement.className, [...document.querySelectorAll('.scene')].filter((s) => s.getBoundingClientRect().height < 80).map((s) => s.id), document.documentElement.scrollWidth <= innerWidth]); ok(r[0] === '' && !r[1].length && r[2], JSON.stringify(r)); return t;
  },
};

const server = await serve({ dist: args.includes('--dist') }), base = `http://localhost:${server.address().port}/`, profile = fs.mkdtempSync(path.join(os.tmpdir(), 'rno-smoke-'));
const child = spawn(chrome, ['--headless=new', '--enable-gpu', '--ignore-gpu-blocklist', ...(process.platform === 'win32' ? ['--use-angle=d3d11'] : []), '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--no-first-run', 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
let failed = 0;
try {
  const url = await new Promise((yes, no) => { let log = ''; child.stderr.on('data', (d) => { log += d; const m = log.match(/ws:\/\/\S+/); if (m) yes(m[0]); }); child.on('exit', () => no(new Error('Chrome закрылся'))); setTimeout(() => no(new Error('Chrome не запустился за 20 секунд')), 20000).unref(); });
  const cdp = await connect(url), list = Object.entries(CHECKS).filter(([n]) => !only || n.includes(only));
  // По две проверки сразу: быстрее, но без перегрузки видеокарты, которая искажает время.
  const work = async () => {
    for (let next; (next = list.shift());) {
      const [name, check] = next, tabs = [], from = Date.now(); let why = '';
      try { await check(async (o) => { const t = await tab(cdp, base, o); tabs.push(t); return t; }); why = tabs.flatMap((t) => t.errors)[0] || ''; if (why) why = 'ошибка в консоли: ' + why; } catch (e) { why = e.message.split('\n')[0]; const c = tabs.flatMap((t) => t.errors)[0]; if (c) why += ` | консоль: ${c}`; }
      if (why) failed++; console.log(`${why ? 'НЕТ' : 'да '}  ${name} (${((Date.now() - from) / 1000).toFixed(1)} с)${why ? '\n     ' + why : ''}`); await Promise.all(tabs.map((t) => t.close().catch(() => {})));
    }
  };
  await Promise.all([work(), work()]);
} catch (e) { failed++; console.error(e.message); }
child.removeAllListeners('exit'); child.kill(); server.close(); server.closeAllConnections?.(); await sleep(500);
try { fs.rmSync(profile, { recursive: true, force: true, maxRetries: 3, retryDelay: 200 }); } catch { /* Chrome ещё держит файлы, временную папку уберёт система */ }
console.log(failed ? `Не прошло: ${failed}` : 'Все проверки прошли'); process.exit(failed ? 1 : 0);
