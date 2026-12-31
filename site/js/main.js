// Точка входа: выбирает режим, грузит 3D в фоне, запускает интро и цикл кадров.
import { KZ_CITIES, KZ_MAP } from '../model/grids.js';
import { World } from './engine/world.js';
import { Film } from './film.js';
import { setupForm, wa } from './form.js';
import { playIntro } from './intro.js';
import { pacer } from './pace.js';
import { SHOTS } from './shots.js';
import { ANCHORS, anchorAt, ease } from './timeline.js';

const root = document.documentElement, $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)];
const PHRASES = ['Ну когда уже?', 'Сегодня?', 'А сейчас?', 'Точно скоро?', 'Я не нервничаю', 'Может, завтра?'];
let film = null;

function toast(text) { const t = $('#toast'); t.textContent = text; t.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('on'), 2600); }

let queue = Promise.resolve();
/** Полосы проносятся через экран; в середине меняем то, что под ними. Срезы идут по очереди: второй ждёт, пока закончится первый. */
const sweep = (middle) => (queue = queue.catch(() => {}).then(() => wipe(middle)));

async function wipe(middle) {
  const box = $('#sweep'), bars = [...box.children], front = bars.slice(0, 3), W = innerWidth, rise = innerHeight * 0.3369, wide = W + rise + 40, mine = [];
  const at = (x) => ({ transform: `translateX(${x}px) skewX(-18.62deg)` }), start = at(W + 30), full = at(-rise - 20), gone = at(-rise - wide - 20);
  const play = (b, from, to, o) => { const a = b.animate([from, to], { fill: 'both', ...o }); mine.push(a); return a.finished; };
  bars.forEach((b) => { b.style.width = wide + 'px'; }); box.style.visibility = 'visible';
  try {
    await Promise.all(bars.map((b, i) => play(b, start, full, { duration: 430, delay: i * 65, easing: 'cubic-bezier(.5,0,.8,.55)' })));
    front.forEach((b) => { b.style.opacity = 0; }); middle(); await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))); front.forEach((b) => { b.style.opacity = ''; });
    await Promise.all([...bars].reverse().map((b, i) => play(b, full, gone, { duration: 600, delay: i * 65, easing: 'cubic-bezier(.2,.45,.3,1)' })));
  } finally { mine.forEach((a) => a.cancel()); front.forEach((b) => { b.style.opacity = ''; }); box.style.visibility = 'hidden'; }
}

/** Раздел из ссылки. Хеш прячет скрипт в <head>, иначе браузер сам прокрутит к якорю и собьёт ленту. */
const asked = window.rnoHash || location.hash.slice(1);
const loaded = new Promise((r) => { if (document.readyState === 'complete') r(); else addEventListener('load', () => setTimeout(r)); });

/** 3D не поднялось, когда фильм уже собран: открываем ту же страницу обычным документом. */
const giveUp = () => { const id = film?.nav || asked; location.replace(location.pathname + '?plain' + (id ? '#' + id : '')); };
/** Видеокарта потеряла контекст: пробуем ещё раз, а если это повторяется, показываем обычную страницу. */
function lost() { let n = 9; try { n = +(sessionStorage.getItem('rno-lost') || 0) + 1; sessionStorage.setItem('rno-lost', n); } catch { /* приватный режим */ } if (n > 2) giveUp(); else location.reload(); }
function plain() { root.classList.remove('film', 'intro', 'reveal'); $('#opening')?.remove(); if (window.rnoHash) location.hash = window.rnoHash; }

function common() {
  $$('[data-wa]').forEach((a) => { a.href = wa(a.dataset.wa); a.target = '_blank'; a.rel = 'noopener'; });
  $('#copy-tags').addEventListener('click', async () => { const text = $$('.tags span').map((s) => s.textContent).join(' '); try { await navigator.clipboard.writeText(text); toast('Хештеги скопированы'); } catch { toast(text); } });
  if (SHOTS.length) { const ul = $('#shots'); ul.hidden = false; ul.append(...SHOTS.slice(0, 6).map(({ src, who }) => { const li = document.createElement('li'), i = new Image(); i.src = '/community/' + src; i.alt = 'Бәйтерек, собрал(а) ' + who; i.loading = 'lazy'; li.append(i); return li; })); }
  const menu = $('#menu'), button = $('.head-menu'); const toggle = (on) => { menu.hidden = !on; root.classList.toggle('menu-open', on); button.setAttribute('aria-expanded', on); if (on) menu.querySelector('a').focus({ preventScroll: true }); };
  button.addEventListener('click', () => toggle(menu.hidden)); addEventListener('keydown', (e) => { if (e.key === 'Escape' && !menu.hidden) { toggle(false); button.focus(); } });
  // На широком экране кнопки меню нет, поэтому после поворота телефона закрываем его сами.
  matchMedia('(min-width: 861px)').addEventListener('change', (e) => { if (e.matches && !menu.hidden) toggle(false); });
  document.addEventListener('click', (e) => { const a = e.target.closest('a[href^="#"]'); if (!a) return; const id = a.getAttribute('href').slice(1); if (!film) { toggle(false); return; } if (!ANCHORS[id]) return; e.preventDefault(); travel(id, () => toggle(false)); });
}

let busy = false;
const jump = (T) => { scrollTo(0, T * film.H); film.jump(T); };
/** Переход в раздел: быстрый срез вместо долгой прокрутки. */
async function travel(id, before) {
  if (busy) return; busy = true;
  try { await sweep(() => { before?.(); jump(anchorAt(id)); }); } finally { busy = false; }
  history.replaceState(null, '', id === 'top' ? location.pathname : '#' + id);
}

const load = (url) => fetch(url).then((r) => (r.ok ? r.arrayBuffer() : null)).catch(() => null);
const geometry = () => new Promise((ok, no) => { const w = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' }); w.onmessage = (e) => { ok(e.data); w.terminate(); }; w.onerror = (e) => no(new Error(e.message || 'worker')); });

function start(world) {
  film = new Film(world); const onMap = ([x, z]) => { const j = Math.round(z + (KZ_MAP.length - 1) / 2), i = Math.round(x + (KZ_MAP[0].length - 1) / 2), q = KZ_MAP[j]?.[i]; return q && q !== '.' && q !== 'b' ? { m: 2, M: 3 }[q] || 1 : 0; };
  film.onMap = (p) => { const h = onMap(p); if (h) world.addMini(p[0] + 0.5, p[1] + 0.5, h * 1.2); return h; }; film.onPlace = () => $('.map-hint').classList.add('used');
  // Приграничные города подвигаем на ближайшую клетку суши.
  const land = ([, x, z]) => { for (let r = 0; r < 4; r += 0.5) for (let a = 0; a < 8; a++) { const p = [x + Math.cos(a * 0.785) * r, z + Math.sin(a * 0.785) * r], h = onMap(p); if (h) return [...p, h * 1.2]; } return [x, z, 1.2]; }, towns = KZ_CITIES.map(land);
  let shown = false; const cities = () => { world.minis.length = 0; towns.forEach(([x, z, y], i) => world.addMini(x, z, y, 0.25 + i * 0.11)); };
  const bubble = $('#bubble'); let phrase = 0, at = 0; const speak = () => { phrase = (phrase + 1) % PHRASES.length; bubble.textContent = PHRASES[phrase]; at = performance.now(); }; film.onStartle = () => { bubble.textContent = 'Ой!'; at = performance.now() - 1600; }; bubble.addEventListener('click', () => { world.bird.startle(world.time); film.onStartle(); });
  film.onNav = (_, id) => { if (busy || root.classList.contains('intro')) return; clearTimeout(start.h); start.h = setTimeout(async () => { await loaded; const nav = film.nav; history.replaceState(null, '', nav ? '#' + nav : location.pathname + location.search); }, 260); };

  const pace = pacer(); let prev = performance.now(); const loop = (now) => {
    requestAnimationFrame(loop); const raw = (now - prev) / 1000, dt = Math.min(0.05, Math.max(0.001, raw)); prev = now; if (document.hidden) return; 
    // Пока открыта форма или видна благодарность, страницу не перезагружаем: сотрём то, что человек пишет или читает.
    if (world.lost) { if ($('#form-box').open || thanking) return; world.lost = false; lost(); return; }
    film.tick(now, dt); if (now - at > 3200) speak();
    const inMap = film.where && (film.where.i === 7 || (film.where.i === 6 && film.where.w > 0.55)); if (inMap && !shown && world.loaded) { shown = true; cities(); } else if (!inMap && shown && film.where.i !== 7 && !(film.where.i === 6 && film.where.w > 0.1)) shown = false;
    // Если устройство не успевает, снижаем чёткость, а не частоту кадров.
    const q = pace(raw); if (q !== null) { world.quality = q; world.resize(film.W, film.H, Math.min(devicePixelRatio || 1, 2)); }
  }; requestAnimationFrame(loop);
  let w0 = innerWidth, h0 = innerHeight; addEventListener('resize', () => { if (innerWidth === w0 && Math.abs(innerHeight - h0) < 130) return; w0 = innerWidth; h0 = innerHeight; film.measure(); });
  document.addEventListener('focusin', (e) => { const s = e.target.closest?.('.scene'); if (!s || !film.where || busy) return; const id = s.id, i = film.scenes.findIndex((x) => x.id === id); if (i >= 0 && i !== film.where.i && e.target.matches(':focus-visible')) { jump(anchorAt(id) ?? film.scenes[i].start); } });
  addEventListener('hashchange', () => { const id = location.hash.slice(1); if (ANCHORS[id] && !busy) jump(anchorAt(id)); });
  addEventListener('pagehide', () => { try { sessionStorage.setItem('rno-at', film.goal); } catch { /* приватный режим */ } });
  document.fonts.ready.then(() => film.measure());
}

let thanking = false;
/** Сцена после отправки: птица бежит с заявками, мимо летят полосы и кубики. */
function sent({ viaWhatsApp, opener }) {
  thanking = true;
  const done = $('#done'), back = $('#done-back'), note = $('#done-note'); note.hidden = !viaWhatsApp;
  const show = () => { done.hidden = false; root.classList.add('done-open'); back.focus({ preventScroll: true }); }; const hide = () => { thanking = false; done.hidden = true; root.classList.remove('done-open'); if (film) { film.special = null; document.body.style.overflow = ''; $('#planes').classList.remove('running'); } opener?.focus({ preventScroll: true }); };
  back.onclick = () => (film ? sweep(hide) : hide()); if (!film) return show();
  document.body.style.overflow = 'hidden'; let t = 0; const quiet = new Float32Array(12).fill(9); sweep(() => { show(); $('#planes').classList.add('running'); const r = done.querySelector('.done-text').getBoundingClientRect(); quiet.set([-1, -1.2, (r.right / film.W) * 2 - 1, 1 - (r.top / film.H) * 2]); film.special = (f, _time, dt) => { t += dt; film.flow += dt * 0.5; f.tower.on = false; f.map = 0; f.floor = 1; f.floorR = 22; f.ground = [0.5, 0.12, 0.1]; f.swarm = { ...f.swarm, a: 0, b: 0, mix: 1, spread: 0.7, yaw: 0 }; f.radius = 19; f.quiet = quiet; const wide = film.wide; f.cam = { az: 64, el: 6, dist: wide ? 58 : 96, y: 7.5, fov: 28, sx: wide ? 0.5 : 0, sy: wide ? 0.04 : 0.24 }; f.bird = { on: true, run: ease(t * 1.6), yaw: 0.35, place: [0, 0, Math.sin(t * 1.3) * 1.6], drop: 0, scale: 1 }; }; });
}

async function boot() {
  common(); setupForm({ onSent: sent }); window.rnoReady = true;
  if (!root.classList.contains('film')) return plain();
  const intro = root.classList.contains('intro'), coarse = matchMedia('(pointer: coarse)').matches; let ready = null;
  /** Поднимает 3D и фильм. Занимает главный поток на доли секунды, поэтому в заставке зовём, когда слова уже стоят на месте. */
  const launch = () => {
    if (ready) return ready; const world = World.create($('#stage'), { lite: coarse || Math.min(innerWidth, innerHeight) < 600 }); if (!world) return null;
    ready = Promise.all([geometry(), load('/data/tower-ao.bin'), load('/data/bird-ao.bin')]).then(([g, tower, bird]) => world.load(g, { tower, bird })); ready.catch((e) => { console.error(e); giveUp(); });
    start(world); window.rno = { film, world }; if (intro) film.hold = 0; return ready;
  };
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  if (!intro) {
    if (!launch()) return plain();
    // Перезагрузка и «назад» возвращают на то же место, ссылка с хешем открывает свой раздел.
    let T = null; const how = performance.getEntriesByType('navigation')[0]?.type; if (how === 'reload' || how === 'back_forward') { try { const at = sessionStorage.getItem('rno-at'); if (at !== null && isFinite(at)) T = +at; } catch { /* приватный режим */ } }
    if (T === null && ANCHORS[asked]) T = anchorAt(asked); if (T === null) return;
    await document.fonts.ready; film.measure(); jump(T); await loaded; if (asked && film.nav) history.replaceState(null, '', '#' + film.nav); return;
  }
  scrollTo(0, 0); let hold = true; const tick = () => { if (!hold) return; if (film) film.towerIntro = 0; requestAnimationFrame(tick); }; tick();
  const warm = async (part) => { let up = false; ready.then(() => { up = true; }, () => {}); await new Promise((r) => setTimeout(r)); if (!up) return; root.classList.add('warm'); await film.warm(part); root.classList.remove('warm'); };
  // Сбой заставки не должен закрывать сайт.
  await playIntro({ launch, sweep, warm, open: () => { hold = false; film.release(); film.measure(); } }).catch((e) => { console.error(e); film?.release(); root.classList.remove('intro', 'reveal', 'warm'); $('#opening')?.remove(); }); hold = false; if (!film) plain();
}
boot();
