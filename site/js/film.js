// Режиссёр: переводит скролл в кадр. Двигает срезы, режет текст тем же углом и собирает состояние для 3D.
import { form } from './engine/world.js';
import { between, look, STEPS } from './poses.js';
import { clamp, ease, frontX, KINDS, LENGTH, locate, SCENES, WIPE } from './timeline.js';

const TAN = 0.3369;
const STRIPES = [[2.6, 1.3], [5.4, 1.3], [9, 0]];
/** Габариты предметов в шипах: высота и ширина, как их видит камера. */
const SIZE = { top: [40, 21], mission: [40, 21], tourist: [17, 24], parent: [19, 28], collector: [16.5, 27], corporate: [17, 20], community: [25, 50], buy: [19.5, 15], partners: [21.5, 23], contacts: [24, 73] };
const VIEW = 2 * Math.tan((14 * Math.PI) / 180);
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];

export class Film {
  constructor(world) {
    this.world = world; this.T = 0; this.goal = 0; this.last = -1; this.kind = 0; this.hoverKind = -1; this.swap = { a: form('shop'), b: form('shop'), t: 1 }; this.drag = { yaw: 0, v: 0, on: false }; this.mouse = { x: 0, y: 0, k: 0, sx: 0, sy: 0, until: 0 }; this.special = null; this.flow = 0; this.quiet = new Float32Array(12).fill(9);
    this.scenes = SCENES.map((s) => { const el = document.getElementById(s.id); return { ...s, el, back: $('.back', el), front: $('.front', el), words: $$('.word', el), marquee: $('.marquee', el) }; });
    this.steps = $$('.steps li'); this.lit = this.splitWords($$('.mission p')); this.kinds = $$('#kinds li'); this.head = $('#head'); this.copy = this.head.cloneNode(true); this.copy.removeAttribute('id'); this.copy.classList.add('head-copy'); this.copy.setAttribute('aria-hidden', 'true'); this.head.after(this.copy);
    // Во время среза поверх шапки лежит её копия в цветах новой сцены. С клавиатуры она не видна, но мышью и пальцем нажимается.
    $$('a, button', this.copy).forEach((e) => { e.tabIndex = -1; e.removeAttribute('aria-controls'); e.removeAttribute('aria-expanded'); }); this.copy.addEventListener('mousedown', (e) => e.preventDefault());
    // Кнопку меню срез и полосы закрывают целиком, поэтому нажатия ловит прозрачная область над шапкой.
    const hit = document.createElement('div'); hit.className = 'head-hit'; hit.addEventListener('click', () => $('.head-menu', this.head).click()); this.head.after(hit);
    this.planes = this.scenes.map((s, i) => { const p = document.createElement('div'); p.className = 'plane'; p.dataset.theme = s.theme; if (i) { let x = 0; [...s.stripes].reverse().forEach((c, k) => { const [w, gap] = STRIPES[2 - k], b = document.createElement('i'); if (k) x += gap; x += w; Object.assign(b.style, { left: `calc(${-x} * var(--sw))`, width: `calc(${w} * var(--sw) + 1px)`, background: `var(--${c})` }); p.append(b); }); } else p.style.transform = 'none'; $('#planes').append(p); return p; });
    this.lead = 19.6; this.bubble = $('#bubble'); this.story = $('#story'); this.listen(); this.measure();
  }

  splitWords(list) { return list.flatMap((p) => { const out = [], walk = (n) => { for (const c of [...n.childNodes]) if (c.nodeType === 3) { const f = document.createDocumentFragment(); for (const w of c.data.split(/( )/)) { if (!w.trim()) f.append(w); else { const s = document.createElement('span'); s.textContent = w; f.append(s); out.push(s); } } c.replaceWith(f); } else walk(c); }; walk(p); return out; }); }

  /** Снимает размеры экрана. Горизонтальную или вертикальную раскладку выбирает CSS, переменная --wide. */
  measure() {
    const probe = document.createElement('div'); probe.style.cssText = 'position:fixed;top:0;height:100lvh;width:1px;visibility:hidden'; document.body.append(probe); this.H = probe.offsetHeight || innerHeight; probe.style.height = '100svh'; this.h = probe.offsetHeight || innerHeight; probe.remove();
    this.W = document.documentElement.clientWidth; this.wide = getComputedStyle(document.documentElement).getPropertyValue('--wide').trim() !== '0'; this.rise = this.H * TAN; this.sw = Math.max(this.W, this.H * 0.62) / 100; document.documentElement.style.setProperty('--sw', this.sw + 'px');
    const keep = this.goal; this.story.style.height = (LENGTH + 1) * this.H + 'px'; if (Math.abs(scrollY / this.H - keep) > 0.02 && this.last >= 0) scrollTo(0, keep * this.H);
    this.world?.resize(this.W, this.H, Math.min(devicePixelRatio || 1, 2)); this.fit(); this.arrange(); this.last = -1; this.hushW = 0;
  }

  /** Подбирает кегль так, чтобы слово на полной ширине букв заняло экран. На телефоне буквы уже, но выше. */
  fit() {
    for (const s of this.scenes) for (const w of s.words) { const wide = +w.dataset.fit, target = this.W * wide, max = this.wide ? 151 : 92; w.style.fontStretch = max + '%'; w.style.fontSize = '100px'; const spans = $$('span', w), box = spans.length ? Math.max(...spans.map((e) => { e.style.display = 'inline-block'; const v = e.offsetWidth; e.style.display = ''; return v; })) : (() => { w.style.width = 'max-content'; const v = w.offsetWidth; w.style.width = ''; return v; })(); w.style.fontSize = Math.min((100 * target) / box, this.h * (this.wide ? 0.42 : 0.2)) + 'px'; }
    const m = this.scenes[1].marquee; if (m) this.marqueeW = m.firstElementChild.offsetWidth + parseFloat(getComputedStyle(m).fontSize) * 0.3;
  }

  /** Вписывает предмет каждой сцены в место, свободное от текста. Работает на любом экране. */
  arrange() {
    const { W, H, wide } = this, head = this.head.offsetHeight, box = (sel) => $(sel).getBoundingClientRect(), P = (this.place = {});
    const put = (id, x0, x1, y0, y1, k = 0.94) => { const [oh, ow] = SIZE[id], px = Math.max(1.2, Math.min((k * Math.max(40, y1 - y0)) / oh, (k * Math.max(40, x1 - x0)) / ow)); P[id] = { dist: H / (px * VIEW), sx: (x0 + x1) / W - 1, sy: 1 - (y0 + y1) / H }; };
    const word = (id) => box(`#${id} .word`), end = (sel) => { const all = $$(sel); return all[all.length - 1].getBoundingClientRect(); };
    if (wide) {
      P.top = { dist: 82, sx: 0, sy: 0 }; P.build = { dist: 1, sx: 0.17, sy: 0 };
      for (const [id, c] of [['tourist', 0.52], ['parent', 0.53], ['collector', 0.575], ['corporate', 0.63]]) { const w = word(id); put(id, W * (c - 0.3), W * (c + 0.3), w.top + w.height * 0.56, H * 0.94); }
      put('mission', box('.mission').right + 10, W - 14, head * 0.45, H * 1.01); put('community', box('#community .col').right - 6, W - 14, head, H * 0.93, 0.97); put('buy', box('#buy .col').right + 20, W - 30, head + 34, H * 0.95); put('partners', box('#partners .col').right + 10, W - 24, head, H * 0.97, 0.9); put('contacts', W * 0.14, W * 0.95, head, box('.contacts').top - 8, 0.98);
    } else {
      const w = word('top'); put('top', 0, W, w.bottom - w.height * 0.28, box('.foot').top - 2, 0.97); const tall = Math.max(...this.steps.map((s) => s.offsetHeight)), y1 = box('.steps').bottom - tall; P.build = { dist: (20.5 * H) / (0.98 * W * VIEW) / 76, sx: 0, sy: 1 - (head + y1) / H };
      for (const id of ['tourist', 'parent', 'collector', 'corporate']) put(id, 0, W, word(id).bottom - 6, box(`#${id} .why`).top - 6, 0.95);
      put('mission', 0, W, head * 0.7, box('.mission').top - 8, 0.98); put('community', 0, W, box('#community .tags').bottom, Math.min(box('.map-hint').height ? box('.map-hint').top : 1e9, box('#community .row').top) - 4, 0.98); put('buy', W * 0.12, W, end('#buy .col > p:not(.row)').bottom + 18 + this.bubble.offsetHeight, box('#buy .row').top + 6);
      const k = box('#kinds'), r = box('#partners .row'); put('partners', W * 0.3, W, k.bottom + 2, r.bottom); put('contacts', 0, W, head, box('.contacts').top - 10, 0.98);
    }
  }

  listen() {
    addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') { this.mouse.x = (e.clientX / this.W) * 2 - 1; this.mouse.y = 1 - (e.clientY / this.H) * 2; this.mouse.until = performance.now() + 900; } if (this.drag.on) { const dx = e.clientX - this.drag.x; this.drag.x = e.clientX; this.drag.moved += Math.abs(dx); this.drag.yaw += dx * 0.0075; this.drag.v = dx * 0.0075 * 60; } });
    addEventListener('pointerdown', (e) => { if (e.button || e.target.closest('a,button,input,label,dialog,.menu,.kinds li' + (e.pointerType === 'mouse' ? ',p,h2,h3' : ''))) return; this.drag = { ...this.drag, on: true, x: e.clientX, moved: 0, v: 0, sx: e.clientX, sy: e.clientY }; document.documentElement.classList.toggle('grab', e.pointerType === 'mouse'); });
    const up = (e) => { if (!this.drag.on) return; this.drag.on = false; document.documentElement.classList.remove('grab'); if (e.type === 'pointerup' && this.drag.moved < 7 && Math.hypot(e.clientX - this.drag.sx, e.clientY - this.drag.sy) < 9) this.tap((e.clientX / this.W) * 2 - 1, 1 - (e.clientY / this.H) * 2); };
    addEventListener('pointerup', up); addEventListener('pointercancel', up); addEventListener('blur', () => { this.drag.on = false; });
    this.kinds.forEach((li, i) => { const pick = () => { this.hoverKind = i; this.last = -1; clearTimeout(this.leave); }; li.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') pick(); }); li.addEventListener('click', pick); li.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') this.leave = setTimeout(() => { this.hoverKind = -1; this.last = -1; }, 700); }); });
    addEventListener('scroll', () => { this.hoverKind = -1; }, { passive: true });
  }

  /** Короткое нажатие: пугает птицу или ставит башню на карту. */
  tap(x, y) {
    const { i } = this.where || {}, id = SCENES[i]?.id;
    if (id === 'buy') { const [bx, by] = this.world.project([this.world.bird.x, 8, 0]); if (Math.hypot((x - bx) * (this.W / this.H), y - by) < 0.62) { this.world.bird.startle(this.world.time); this.onStartle?.(); } }
    if (id === 'community') { const p = this.world.pickMap(x, y); if (p && this.onMap?.(p)) this.onPlace?.(); }
  }

  jump(T) { this.goal = this.T = clamp(T, 0, LENGTH); this.last = -1; }
  poke(x, y) { this.tap(x, y); }

  /**
   * Первый показ каждой сцены заставляет браузер собирать шейдеры, и кадр замирает. Проходим сцены заранее,
   * пока на экране неподвижный слоган заставки. part: доля ленты [от, до].
   */
  async warm([from, to]) {
    const run = (this.warming = {});
    const stops = SCENES.flatMap((s, i) => (i < SCENES.length - 1 ? [s.start + 0.3, s.start + s.len - WIPE * 0.45] : [s.start + 0.1])).filter((t) => t >= from * LENGTH && t < to * LENGTH);
    for (const t of stops) { this.hold = t; for (let k = 0; k < 2; k++) { await new Promise(requestAnimationFrame); if (this.warming !== run) return; } }
    this.hold = 0; this.jump(0);
  }

  /** Заставка закрыта: прогрев, даже начатый, больше не трогает ленту. */
  release() { this.warming = null; this.hold = null; this.jump(0); }

  tick(now, dt) {
    this.goal = clamp(scrollY / this.H, 0, LENGTH); if (this.hold != null) this.T = this.goal = this.hold; const k = 1 - Math.exp(-dt * (matchMedia('(pointer: coarse)').matches ? 20 : 9)); const prev = this.T; this.T += (this.goal - this.T) * k; if (Math.abs(this.goal - this.T) < 0.0004) this.T = this.goal;
    this.speed = (this.speed || 0) + ((Math.abs(this.T - prev) / Math.max(dt, 0.001)) - (this.speed || 0)) * Math.min(1, dt * 8);
    const at = (this.where = locate(this.T)); if (this.T !== this.last || this.speed > 0.01) this.dom(at); this.last = this.T; this.draw(at, now / 1000, dt);
  }

  dom({ i, p, w }) {
    const { W, H, h, rise, sw } = this, lead = this.lead * sw, x = frontX(w, W, rise, lead), xl = x - lead, far = W + rise + lead + 60, cur = this.scenes[i], next = w > 0 ? this.scenes[i + 1] : null, hh = this.head.offsetHeight;
    this.planes.forEach((pl, k) => { const vis = k === i || (next && k === i + 1); pl.style.visibility = vis ? 'visible' : 'hidden'; if (k) pl.style.transform = k === i ? `translate3d(${-rise - 4}px,0,0) skewX(-18.62deg)` : `translate3d(${x}px,0,0) skewX(-18.62deg)`; });
    const out = (height) => (next ? `polygon(-1px 0, ${xl + rise}px 0, ${xl + (H - height) * TAN}px 100%, -1px 100%)` : ''), into = (height) => `polygon(${x + rise}px 0, ${far}px 0, ${far}px 100%, ${x + (H - height) * TAN}px 100%)`;
    this.scenes.forEach((s, k) => { const on = s === cur || s === next; for (const [el, height] of [[s.back, H], [s.front, h]]) { el.classList.toggle('off', !on); if (on) el.style.clipPath = s === cur ? out(height) : into(height); } });
    if (this.head.dataset.theme !== cur.theme) this.head.dataset.theme = cur.theme; this.head.style.clipPath = out(hh); this.copy.style.visibility = next ? 'visible' : 'hidden'; if (next) { this.copy.dataset.theme = next.theme; this.copy.style.clipPath = into(hh); }
    const nav = (w > 0.6 && next ? next : cur).nav || ''; if (nav !== this.nav) { this.nav = nav; for (const h2 of [this.head, this.copy]) $$('.head-nav a', h2).forEach((a) => (a.getAttribute('href') === '#' + nav ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'))); this.onNav?.(nav, (w > 0.6 && next ? next : cur).id); }
    // Слово въезжает сжатым и раздаётся до полной ширины. Масштаб вместо font-stretch: новый контур букв на каждый кадр слишком дорог.
    for (const s of [cur, next]) if (s) for (const el of s.words) { const q = s === next ? 0.6 + 0.4 * ease(w * 1.05) : 1; if (el.q !== q) { el.q = q; el.style.scale = q === 1 ? '' : q.toFixed(4) + ' 1'; } }
    const b = this.scenes[1]; if ((cur === b || next === b) && b.marquee) { const q = 0.78 + Math.min(0.5, this.speed * 0.2); b.marquee.style.transform = `translate3d(${(-((this.T * W * 0.42) % this.marqueeW) - W * 0.02) * q}px,0,0) scaleX(${q.toFixed(3)})`; }
    if (cur === b || next === b) { const bp = next === b ? 0 : p; this.steps.forEach((li, k) => { const [a, z] = STEPS[k], inn = clamp((bp - a) / 0.03), exit = clamp((bp - z + 0.018) / 0.018), L = li.offsetWidth + 200, wipe = (v) => L * v; li.style.visibility = inn > 0 && exit < 1 ? 'visible' : 'hidden'; li.style.clipPath = `polygon(${wipe(exit) - 180 + 170}px 0, ${wipe(ease(inn))}px 0, ${wipe(ease(inn)) - 170}px 100%, ${wipe(exit) - 180}px 100%)`; }); }
    if (cur.id === 'mission') { const n = Math.ceil(clamp((p - 0.02) / 0.8) * this.lit.length); if (n !== this.litN) { this.litN = n; this.lit.forEach((s, k) => s.classList.toggle('lit', k < n)); } }
    if (cur.id === 'partners') { const n = Math.min(KINDS.length - 1, Math.floor(p * KINDS.length)); this.kind = this.hoverKind >= 0 ? this.hoverKind : n; this.kinds.forEach((li, k) => li.classList.toggle('on', k === this.kind)); } else if (next?.id === 'partners' || cur.id === 'buy') this.kinds.forEach((li, k) => li.classList.toggle('on', k === 0));
    if (this.T !== this.last) this.hush(cur, next, w);
  }

  /** Кубики в свободном полёте гаснут за текстом, чтобы его было легко читать. */
  hush(cur, next, w) {
    const s = w > 0.5 && next ? next : cur; if (this.hushed === s && this.hushW === this.W + this.h) return; this.hushed = s; this.hushW = this.W + this.h; this.quiet.fill(9);
    $$('[data-quiet]', s.front).slice(0, 2).forEach((el, k) => { const r = el.getBoundingClientRect(); this.quiet.set([(r.left / this.W) * 2 - 1, 1 - (r.bottom / this.H) * 2, (r.right / this.W) * 2 - 1, 1 - (r.top / this.H) * 2], k * 4); }); this.quiet.set([-1, 1 - (this.head.offsetHeight / this.H) * 2, 1, 1.2], 8);
  }

  draw({ i, p, w }, time, dt) {
    if (!this.world?.loaded) return; const d = this.drag, m = this.mouse;
    if (!d.on) { d.yaw += d.v * dt; d.v *= Math.exp(-dt * 2.6); } m.sx += (m.x - m.sx) * Math.min(1, dt * 5); m.sy += (m.y - m.sy) * Math.min(1, dt * 5); m.k += ((performance.now() < m.until && !d.on ? 1 : 0) - m.k) * Math.min(1, dt * 6);
    // Партнёры: фигура меняется по времени, а не по скроллу, чтобы список откликался и на курсор.
    const s = this.swap, id = SCENES[i].id, want = form(KINDS[id === 'partners' ? this.kind : i > 9 ? KINDS.length - 1 : 0]); if (s.t < 1) s.t = Math.min(1, s.t + dt / 1.05); else if (s.b !== want) { s.a = s.b; s.b = want; s.t = 0; }
    const ctx = { wide: this.wide, time, kind: id === 'partners' ? this.kind : i > 9 ? KINDS.length - 1 : 0, place: this.place }, a = look(id, p, ctx), nid = SCENES[i + 1]?.id, st = w > 0 ? between(a, look(nid, 0, ctx), id, nid, w) : a;
    let swarm = { a: form(SCENES[i].form), b: form(SCENES[i].form), mix: 1 }; if (id === 'partners') swarm = { a: s.a, b: s.b, mix: s.t }; if (w > 0) swarm = { a: id === 'partners' ? s.b : swarm.b, b: form(SCENES[i + 1].form), mix: w };
    if (id === 'partners' && w === 0) { this.kcam = this.kcam || { ...st.cam, yaw: st.syaw }; const q = Math.min(1, dt * 4.5); for (const key of ['el', 'y']) { this.kcam[key] += (st.cam[key] - this.kcam[key]) * q; st.cam[key] = this.kcam[key]; } this.kcam.yaw += (st.syaw - this.kcam.yaw) * q; st.syaw = this.kcam.yaw; } else this.kcam = null;
    this.flow += dt * (0.012 + Math.min(0.12, this.speed * 0.05)); const idle = (time * 0.12) % (Math.PI * 2), spin = st.build > 0 ? d.yaw + (id === 'top' && !w ? idle * 0 : 0) : d.yaw, flat = st.map > 0.4 || (id === 'contacts');
    const frame = { cam: { ...st.cam, fov: 28, az: st.cam.az + m.sx * 5, el: clamp(st.cam.el - m.sy * 2.4, -2, 88) }, ground: st.ground, tower: { on: st.build > 0.001, build: st.build, radial: st.radial, yaw: st.tyaw + spin + (id === 'top' || id === 'mission' ? time * 0.16 : 0) }, swarm: { on: true, ...swarm, flow: this.flow, yaw: st.syaw + (flat ? clamp(d.yaw, -0.5, 0.5) : d.yaw), pos: [0, 0, 0], spread: st.spread * (st.cam.dist / 92), dense: st.dense }, bird: { on: st.bird > 0.001, run: 0, yaw: d.yaw * 0.6 + (st.cam.az * Math.PI) / 180 * 0.5, place: [0, 0, 0], drop: Math.pow(1 - st.bird, 1.6) * 34 }, map: st.map, floor: st.floor, floorR: st.radius * 1.15, radius: st.radius, hover: { x: m.sx, y: m.sy, k: m.k }, quiet: this.quiet };
    if (this.towerIntro !== undefined && this.towerIntro < 1) { this.towerIntro = Math.min(1, this.towerIntro + dt / 2.1); if (id === 'top' && !w) { frame.tower.build = ease(this.towerIntro); frame.tower.on = true; frame.floor *= this.towerIntro; } }
    if (this.special) this.special(frame, time, dt);
    if (frame.bird.on) { const [bx, by] = this.world.project([this.world.bird.x, 11, 0]); this.world.bird.watch((m.x - bx) * 1.6, (m.y - by) * 1.2, performance.now() < m.until ? this.world.time : -9); this.speech(id === 'buy' && w === 0 ? 1 : 0); } else this.speech(0);
    this.world.render(frame, dt);
  }

  speech(on) { const b = this.bubble; if (this.said !== on) { this.said = on; b.style.visibility = on ? 'visible' : 'hidden'; } if (on) { const [x, y] = this.world.project([this.world.bird.x + (this.wide ? 2.4 : 0), this.wide ? 14.6 : 18.4, 0]), px = clamp(((x + 1) / 2) * this.W, 12, this.W - b.offsetWidth - 12), py = Math.max(this.head.offsetHeight, ((1 - y) / 2) * this.H - b.offsetHeight); b.style.transform = `translate3d(${px}px,${py}px,0)`; } }
}
