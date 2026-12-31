// Фигуры для роя кубиков. Каждая описана клетками, затем раскладывается на настоящие детали четырёх размеров.
// Кубиков на сайте фиксированное число: между сценами они перелетают, а не появляются из воздуха.
import { hexToLinear } from './light.js';
import { KZ_MAP, LOGO_GRID } from './grids.js';

export const COLORS = {
  red: '#d4130f', dark: '#9c0508', yellow: '#ffcb18', orange: '#ff7a1a', cream: '#fff0d8', white: '#fbf7f0', cherry: '#4d080c',
  green: '#07872f', blue: '#2f8fe0', tan: '#dfc78f', grey: '#a3a8ae', skin: '#f3c596',
};
/** Типы деталей: ширина, глубина в шипах и сколько таких на весь сайт. */
export const POOLS = [{ w: 2, d: 4, n: 84 }, { w: 2, d: 2, n: 130 }, { w: 1, d: 2, n: 250 }, { w: 1, d: 1, n: 260 }];
export const TOTAL = POOLS.reduce((s, p) => s + p.n, 0);
export const LAYER = 1.2, ROWS = 5;

const key = (x, y, z) => (x + 128) | ((y + 128) << 8) | ((z + 128) << 16);
const NEAR = [[1, 0, 0], [0, 1, 0], [0, 0, 1], [-1, 0, 0], [0, -1, 0], [0, 0, -1]];
const rnd = (i, k = 0) => { const s = Math.sin(i * 127.1 + k * 311.7 + 74.7) * 43758.5453; return s - Math.floor(s); };

export class Grid {
  constructor() { this.m = new Map(); }
  set(x, y, z, c) { if (c) this.m.set(key(x, y, z), { x, y, z, c }); else this.m.delete(key(x, y, z)); return this; }
  get(x, y, z) { return this.m.get(key(x, y, z)); }
  /** c: цвет или функция (x, y, z) => цвет | null (стереть) | undefined (не трогать). */
  box(x0, x1, y0, y1, z0, z1, c) {
    for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) { const v = typeof c === 'function' ? c(x, y, z) : c; if (v !== undefined) this.set(x, y, z, v); }
    return this;
  }
  hidden(c) { return NEAR.every(([x, y, z]) => this.get(c.x + x, c.y + y, c.z + z)); }
}

/** Раскладывает клетки на детали: крупные сначала, ряды через один повёрнуты, как в настоящей кладке. */
export function tile(grid) {
  const used = new Set(), out = [], cells = [...grid.m.values()].sort((a, b) => a.y - b.y || a.z - b.z || a.x - b.x), left = POOLS.map((p) => p.n);
  const fits = (s, w, d) => { const got = []; for (let z = 0; z < d; z++) for (let x = 0; x < w; x++) { const c = grid.get(s.x + x, s.y, s.z + z); if (!c || c.c !== s.c || used.has(key(c.x, c.y, c.z))) return null; got.push(c); } return got; };
  const seen = cells.filter((c) => !grid.hidden(c));
  for (let t = 0; t < POOLS.length; t++) {
    const { w, d } = POOLS[t];
    for (const s of seen) {
      if (used.has(key(s.x, s.y, s.z)) || !left[t]) continue;
      for (const r of w === d ? [0] : s.y & 1 ? [1, 0] : [0, 1]) {
        const got = fits(s, r ? d : w, r ? w : d); if (!got) continue;
        got.forEach((c) => used.add(key(c.x, c.y, c.z))); left[t]--;
        out.push({ t, r, c: s.c, cells: got, x: got.reduce((a, c) => a + c.x, 0) / got.length, y: (s.y + 0.5) * LAYER, z: got.reduce((a, c) => a + c.z, 0) / got.length });
        break;
      }
    }
  }
  const lost = seen.filter((c) => !used.has(key(c.x, c.y, c.z))).length;
  if (lost) throw new Error(`Не хватило деталей: ${lost} клеток без кубика`);
  return out;
}

/** Открытость клетки в шести направлениях: насколько небо видно с этой грани. */
function openness(grid, brick) {
  const sum = [0, 0, 0, 0, 0, 0], cnt = [0, 0, 0, 0, 0, 0];
  NEAR.forEach((n, k) => {
    const side = NEAR.filter((v) => !v[0] * n[0] && v[0] * n[0] + v[1] * n[1] + v[2] * n[2] === 0);
    const rays = [n, ...side.map((s) => s.map((v, i) => v + n[i])), ...side.slice(0, 2).flatMap((a) => side.filter((b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2] === 0).map((b) => n.map((v, i) => v + a[i] + b[i])))];
    for (const c of brick.cells) {
      if (grid.get(c.x + n[0], c.y + n[1], c.z + n[2])) continue;
      let open = 0; for (const r of rays) { let hit = 0; for (let s = 1; s <= 6 && !hit; s++) if (grid.get(c.x + r[0] * s, c.y + r[1] * s, c.z + r[2] * s)) hit = s; open += hit ? (hit - 1) / 7 : 1; }
      sum[k] += open / rays.length; cnt[k]++;
    }
  });
  return sum.map((v, k) => (cnt[k] ? v / cnt[k] : 0.4));
}

/** Укладывает фигуру в общий пул. Соседи в одной фигуре остаются соседями в другой, поэтому перелёт читается. */
function pack(bricks, grid, { flat = false } = {}) {
  const data = new Float32Array(TOTAL * ROWS * 4), put = (i, row, v) => data.set(v, (row * TOTAL + i) * 4);
  const s = (b) => b.x * 0.947 + (flat ? -b.z : b.y) * 0.32, all = bricks.map(s), lo = Math.min(...all), hi = Math.max(...all);
  let base = 0; const free = [];
  POOLS.forEach((p, t) => {
    const mine = bricks.filter((b) => b.t === t).sort((a, b) => s(a) - s(b));
    for (let i = 0; i < p.n; i++) {
      const id = base + i, b = mine[i]; if (!b) { free.push(id); continue; }
      const ao = openness(grid, b), tone = 0.94 + 0.12 * rnd(id, 5), c = hexToLinear(COLORS[b.c]).map((v) => v * tone);
      put(id, 0, [b.x, b.y, b.z, Math.min(1, Math.max(0, 0.82 * (1 - (s(b) - lo) / (hi - lo || 1)) + 0.18 * rnd(id, 1)))]);
      put(id, 1, b.r ? [0, Math.SQRT1_2, 0, Math.SQRT1_2] : [0, 0, 0, 1]); put(id, 2, [...c, 1]); put(id, 3, [ao[0], ao[1], ao[2], rnd(id, 2)]); put(id, 4, [ao[3], ao[4], ao[5], 0]);
    }
    base += p.n;
  });
  // Лишние детали прячутся внутри чужих: из них они и вылетят в следующей сцене.
  free.forEach((id, i) => { const b = bricks[Math.floor(rnd(i, 7) * bricks.length)]; put(id, 0, [b.x, b.y, b.z, rnd(id, 1)]); put(id, 1, [0, 0, 0, 1]); put(id, 2, [...hexToLinear(COLORS[b.c]), 0]); put(id, 3, [1, 1, 1, rnd(id, 2)]); put(id, 4, [1, 1, 1, 0]); });
  return data;
}

/** Свободный полёт: у кубика есть место вдоль потока (0..1), сдвиг поперёк и глубина. */
function flight({ share, clear, wide, seed, depth = [-16, 8], mix = ['yellow', 'cream', 'yellow', 'white', 'orange', 'white', 'green', 'yellow', 'blue', 'cream', 'tan', 'grey'] }) {
  const data = new Float32Array(TOTAL * ROWS * 4), put = (i, row, v) => data.set(v, (row * TOTAL + i) * 4), N = share.reduce((a, b) => a + b, 0);
  let base = 0, k = 0;
  POOLS.forEach((p, t) => {
    for (let i = 0; i < p.n; i++) {
      const id = base + i, on = i < share[t], n = k * 0.7548776662466927 + seed; if (on) k++;
      const side = k % 2 ? 1 : -1, v = side * (clear + (wide - clear) * ((k * 0.5698402909980532 + seed * 0.31) % 1)), q = [rnd(id, 11) - 0.5, rnd(id, 12) - 0.5, rnd(id, 13) - 0.5, rnd(id, 14) - 0.5], l = Math.hypot(...q) || 1;
      put(id, 0, [on ? n % 1 : rnd(id, 15), on ? v : side * wide, depth[0] + (depth[1] - depth[0]) * rnd(id, 16), rnd(id, 1)]); put(id, 1, q.map((x) => x / l));
      put(id, 2, [...hexToLinear(COLORS[mix[Math.floor(rnd(id, 17) * mix.length)]]), on ? 1 : 0]); put(id, 3, [1, 1, 1, rnd(id, 2)]); put(id, 4, [1, 1, 1, 1]);
    }
    base += p.n;
  });
  return { data, count: N };
}

const dist = Math.hypot;

const SHAPES = {
  /** Чемодан с наклейками, рядом маленький Бәйтерек. */
  suitcase(g) {
    g.box(-8, 4, 1, 9, -2, 2, (x, y) => ((x === -8 || x === 4) && (y === 1 || y === 9) ? undefined : 'red'));
    for (const x of [-6, 2]) g.box(x, x, 1, 9, -2, 2, 'cream');
    g.box(-5, -4, 6, 7, 2, 2, 'yellow'); g.box(-3, -1, 3, 4, 2, 2, 'white').box(-3, -1, 4, 4, 2, 2, 'blue'); g.box(0, 0, 6, 7, 2, 2, 'orange'); g.box(-5, -5, 3, 3, 2, 2, 'green');
    g.box(-4, -4, 10, 10, 0, 0, 'cherry').box(0, 0, 10, 10, 0, 0, 'cherry').box(-4, 0, 11, 11, 0, 0, 'cherry');
    for (const x of [-7, 3]) g.box(x, x, 0, 0, -1, 1, 'cherry');
    tower(g, 9, 0);
  },
  /** Взрослый и ребёнок достраивают башню. */
  family(g) {
    const head = (x, y) => { g.box(x, x + 4, y, y + 2, -2, 2, 'skin').box(x, x + 4, y + 3, y + 3, -2, 2, 'cherry').box(x, x + 4, y + 1, y + 2, -2, -2, 'cherry'); g.set(x + 1, y + 1, 2, 'cherry').set(x + 3, y + 1, 2, 'cherry'); };
    g.box(-12, -11, 0, 3, 0, 1, 'orange').box(-9, -8, 0, 3, 0, 1, 'orange').box(-12, -8, 4, 8, -1, 1, 'cream'); head(-12, 9);
    g.box(-13, -13, 5, 8, 0, 1, 'cream').set(-13, 4, 0, 'skin').set(-13, 4, 1, 'skin').box(-7, -6, 7, 8, 0, 1, 'cream').box(-5, -4, 7, 8, 0, 1, 'skin');
    g.box(6, 6, 0, 1, 0, 1, 'cream').box(8, 8, 0, 1, 0, 1, 'cream').box(6, 8, 2, 4, -1, 1, 'yellow'); head(5, 5);
    g.box(4, 5, 4, 4, 0, 1, 'yellow').box(3, 3, 4, 4, 0, 1, 'skin').box(9, 10, 4, 4, 0, 1, 'yellow').box(10, 10, 5, 6, 0, 1, 'yellow').box(10, 10, 7, 7, 0, 1, 'skin');
    tower(g, 0, 0);
  },
  /** Полка коллекционера: юрта, Бәйтерек, мавзолей с бирюзовым куполом. */
  shelf(g) {
    g.box(-12, 12, 0, 0, -3, 3, 'red').box(-12, 12, 1, 1, -3, 3, (x) => (Math.abs(x) === 12 ? 'red' : undefined));
    g.box(-11, -5, 1, 5, -3, 3, (x, y, z) => { const r = dist(x + 8, z); if (y <= 2) return r < 3.3 ? 'orange' : undefined; return dist(r, (y - 2.2) * 1.25) < 3.4 ? (y >= 4 && r < 1.5 ? 'cream' : 'yellow') : undefined; });
    g.box(-8, -8, 1, 2, 3, 3, 'cherry');
    tower(g, 0, 1);
    g.box(5, 11, 1, 4, -3, 2, 'tan').box(6, 10, 1, 7, 2, 3, 'tan').box(7, 9, 1, 4, 3, 3, 'cherry').box(7, 9, 1, 4, 2, 2, 'blue').box(5, 5, 1, 6, 3, 3, 'tan').box(11, 11, 1, 6, 3, 3, 'tan');
    g.box(5, 11, 5, 8, -4, 2, (x, y, z) => (dist(x - 8, z + 1, (y - 5) * 1.1) < 2.75 ? 'blue' : undefined));
  },
  /** Подарок с бантом. */
  gift(g) {
    g.box(-6, 6, 0, 6, -5, 5, (x, _y, z) => (Math.abs(x) <= 1 || Math.abs(z) <= 1 ? 'red' : 'cream')); g.box(-7, 7, 7, 8, -6, 6, (x, _y, z) => (Math.abs(x) <= 1 || Math.abs(z) <= 1 ? 'red' : 'yellow'));
    g.box(-6, 6, 9, 12, -1, 1, (x, y, z) => { const a = Math.abs(x), r = dist(a - 3.3, (y - 10.4) * 1.3); return r < 3 && r > 1.05 && Math.abs(z) < 1.5 ? 'red' : undefined; }); g.box(-1, 1, 9, 10, -1, 1, 'dark');
  },
  /** Киоск с полосатым навесом. */
  shop(g) {
    g.box(-8, 8, 0, 0, -4, 4, 'grey').box(-7, 7, 1, 8, -4, -4, 'orange').box(-7, -7, 1, 8, -4, 1, 'orange').box(7, 7, 1, 8, -4, 1, 'orange').box(-7, 7, 1, 3, 1, 1, 'red').box(-7, 7, 4, 4, 1, 2, 'yellow');
    g.box(-8, 8, 8, 10, -4, 5, (x, y, z) => { const top = 10 - Math.max(0, Math.floor((z + 1) / 2)); return y === top || (z === 5 && y === top) ? (Math.floor((x + 8) / 2) % 2 ? 'cream' : 'red') : undefined; });
    g.box(-4, 4, 11, 13, -2, -1, 'yellow'); for (const [x, c] of [[-5, 'yellow'], [-2, 'white'], [1, 'green'], [4, 'red']]) g.box(x, x, 5, 5 + (Math.abs(x) % 2), 2, 2, c);
  },
  /** Кровать отеля. */
  bed(g) {
    g.box(-7, 7, 1, 1, -5, 5, 'orange').box(-7, 7, 2, 3, -5, 5, 'white').box(-8, -8, 0, 9, -5, 5, (_x, y, z) => (y > 7 && Math.abs(z) > 12 - y ? undefined : 'cherry')).box(8, 8, 0, 5, -5, 5, 'cherry');
    for (const z of [-4, 1]) g.box(-7, -5, 4, 4, z, z + 3, 'cream').box(-6, -6, 5, 5, z + 1, z + 2, 'cream');
    g.box(-3, 7, 4, 4, -5, 5, (x) => (x < -1 ? 'yellow' : 'red')).box(-3, 7, 2, 4, 6, 6, (x) => (x < -1 ? 'yellow' : 'red')).box(-3, 7, 2, 4, -6, -6, (x) => (x < -1 ? 'yellow' : 'red'));
    for (const [x, z] of [[1, 2], [4, -2], [5, 3], [1, -3]]) g.set(x, 4, z, 'orange');
  },
  /** Самолёт. */
  plane(g) {
    g.box(-9, 9, 3, 6, -2, 2, (x, y, z) => { const t = x > 6 ? (x - 6) * 0.55 : x < -5 ? (-5 - x) * 0.32 : 0, r = dist(z, (y - 4.5) * 1.2); return r < 2.45 - t ? (y >= 5 ? 'red' : 'cream') : undefined; });
    g.box(-3, 3, 3, 3, -10, 10, (x, _y, z) => { const a = Math.abs(z), s = -a * 0.42; return a > 1 && x > s - 1.6 && x < s + 2.6 - a * 0.1 ? (a > 8 ? 'yellow' : 'red') : undefined; });
    g.box(-10, -7, 6, 10, 0, 0, (x, y) => (x <= -6 - (y - 6) * 0.6 && x >= -9.6 - (y - 6) * 0.2 ? (y > 8 ? 'yellow' : 'red') : undefined)).box(-10, -8, 6, 6, -4, 4, (x, _y, z) => (Math.abs(z) > 0 && x < -7 - Math.abs(z) * 0.2 ? 'yellow' : undefined));
    g.box(5, 6, 5, 5, -1, 1, 'blue'); for (const x of [-3, -1, 1, 3]) for (const z of [-2, 2]) if (g.get(x, 4, z)) g.set(x, 4, z, 'blue'); for (const z of [-5, 5]) g.box(-2, 1, 2, 2, z, z, 'orange');
  },
  /** Воздушный шар. */
  balloon(g) {
    g.box(-7, 7, 5, 16, -7, 7, (x, y, z) => { const h = (y - 11) * 1.2, r = dist(x, z), R = h < 0 ? 6.9 * Math.sqrt(Math.max(0, 1 - (h / 8.2) ** 2)) : Math.sqrt(Math.max(0, 47 - h * h)); if (r > R) return undefined; const a = ((Math.atan2(z, x) / Math.PI + 1) * 4 + 0.5) % 8; return ['red', 'yellow', 'red', 'orange', 'red', 'yellow', 'red', 'orange'][Math.floor(a)]; });
    for (const [x, z] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) g.box(x, x, 3, 5, z, z, 'cream'); g.box(-1, 1, 0, 2, -1, 1, (_x, y) => (y === 2 ? 'cherry' : 'tan'));
  },
  /** Тележка с покупками. */
  cart(g) {
    g.box(-7, 7, 4, 10, -4, 4, (x, y, z) => { const l = -7 + Math.floor((10 - y) * 0.5), r = 7 - Math.floor((10 - y) * 0.25), side = Math.abs(z) === 4, end = x === l || x === r; if (x < l || x > r) return undefined; if (y === 4) return 'red'; if (!side && !end) return undefined; return y === 10 || (side ? x % 2 === 0 : z % 2 === 0) ? 'red' : undefined; });
    g.box(8, 9, 10, 11, -4, 4, 'yellow').box(6, 6, 2, 3, -4, 4, (_x, _y, z) => (Math.abs(z) === 4 ? 'red' : undefined)).box(-4, 6, 2, 2, -4, 4, (_x, _y, z) => (Math.abs(z) === 4 ? 'red' : undefined));
    for (const x of [-4, 5]) for (const z of [-4, 4]) g.box(x, x + 1, 0, 1, z, z, 'cherry');
    g.box(-5, -2, 5, 11, -2, 2, 'yellow').box(-1, 2, 5, 9, -3, 2, 'orange').box(-1, 1, 10, 13, -1, 0, 'green').box(3, 5, 5, 12, -2, 1, 'cream').box(3, 5, 9, 9, -2, 1, 'blue');
  },
  /** Музей с колоннами. */
  museum(g) {
    g.box(-9, 9, 0, 0, -4, 5, 'grey').box(-8, 8, 1, 1, -4, 4, 'cream').box(-7, 7, 2, 7, -4, -1, 'orange').box(-1, 1, 2, 5, -1, -1, 'cherry');
    for (const x of [-7, -4, 3, 6]) g.box(x, x + 1, 2, 7, 2, 3, 'yellow'); g.box(-8, 8, 8, 8, -4, 4, 'cream');
    g.box(-8, 8, 9, 12, -4, 4, (x, y, z) => (Math.abs(x) <= 8 - (y - 9) * 2.3 ? (z === 4 && y < 12 && Math.abs(x) < 6 - (y - 9) * 2.3 ? 'yellow' : 'red') : undefined));
  },
  /** Шанырак: круг и перекрещённые жерди. */
  shanyrak(g) {
    g.box(-10, 10, 0, 16, -1, 1, (x, y, z) => { const r = dist(x, (y - 8) * 1.2); if (r > 10.3) return undefined; if (r > 7.7) return r > 9.1 ? 'orange' : 'red'; if (z === 0 && (x === 0 || Math.abs(x) === 3)) return 'yellow'; return z === 1 && (y === 8 || Math.abs(y - 8) === 3) ? 'yellow' : undefined; });
  },
};
function tower(g, x, y) {
  g.box(x - 2, x + 2, y, y, -2, 2, (i, _j, k) => (Math.abs(i - x) === 2 && Math.abs(k) === 2 ? 'green' : 'grey')).box(x - 1, x + 1, y + 1, y + 1, -1, 1, 'tan').box(x, x, y + 2, y + 6, 0, 0, 'white');
  for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) g.set(x + a, y + 2, b, 'white').set(x + a, y + 7, b, 'white').set(x + a * 2, y + 8, b * 2, 'white').set(x + a * 2, y + 9, b * 2, 'white');
  g.set(x, y + 7, 0, 'white').box(x - 1, x + 1, y + 8, y + 10, -1, 1, (i, j, k) => (dist(i - x, j - y - 9, k) < 1.5 ? 'yellow' : undefined)).set(x, y + 11, 0, 'grey');
}
/** Плоская мозаика, лежит шипами вверх. pick: символ => [цвет, высота]. */
function mosaic(rows, pick) { const g = new Grid(), W = rows[0].length, H = rows.length; rows.forEach((r, j) => [...r].forEach((q, i) => { const p = pick(q); if (p) g.box(i - W / 2, i - W / 2, 0, p[1] - 1, j - Math.floor(H / 2), j - Math.floor(H / 2), p[0]); })); return g; }
const MAP_LOOK = { s: ['cream', 1], g: ['green', 1], t: ['tan', 1], m: ['grey', 2], M: ['white', 3], b: ['blue', 1] };

/** Порядок фигур: этими номерами пользуется режиссёр сцен. */
export const FORMS = ['flight', 'storm', 'suitcase', 'family', 'shelf', 'gift', 'map', 'shop', 'bed', 'plane', 'balloon', 'cart', 'museum', 'shanyrak', 'logo'];

export function buildForms() {
  const sizes = {}, parts = FORMS.map((name) => {
    if (name === 'flight') { const f = flight({ share: [14, 20, 18, 8], clear: 11, wide: 46, seed: 0.13 }); sizes[name] = f.count; return f.data; }
    if (name === 'storm') { const f = flight({ share: [30, 46, 40, 10], clear: 2, wide: 62, seed: 0.41, depth: [-62, -14] }); sizes[name] = f.count; return f.data; }
    const flat = name === 'map' || name === 'logo'; let g = new Grid();
    if (name === 'map') g = mosaic(KZ_MAP, (q) => MAP_LOOK[q]); else if (name === 'logo') g = mosaic(LOGO_GRID, (q) => (q === 'X' ? ['yellow', 1] : null)); else SHAPES[name](g);
    const bricks = tile(g); sizes[name] = bricks.length; return pack(bricks, g, { flat });
  });
  const data = new Float32Array(TOTAL * 4 * ROWS * FORMS.length); parts.forEach((p, i) => data.set(p, i * TOTAL * 4 * ROWS));
  return { data, width: TOTAL, height: ROWS * FORMS.length, sizes };
}
