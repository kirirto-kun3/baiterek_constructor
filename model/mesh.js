// Маленький построитель геометрии без зависимостей: работает и в браузере, и в Node.
// Единица длины: 1 шип (8 мм). Ось Y смотрит вверх, нижняя плоскость модели лежит на y = 0.
// Каждая вершина помечена номером детали, чтобы сцена могла двигать детали по отдельности.

export const rad = (deg) => (deg * Math.PI) / 180;

/** Аффинная матрица 3x4 построчно: [r00,r01,r02,tx, r10,r11,r12,ty, r20,r21,r22,tz] */
export const T = (x, y, z) => [1, 0, 0, x, 0, 1, 0, y, 0, 0, 1, z];
export const RX = (a) => { const c = Math.cos(a), s = Math.sin(a); return [1, 0, 0, 0, 0, c, -s, 0, 0, s, c, 0]; };
export const RY = (a) => { const c = Math.cos(a), s = Math.sin(a); return [c, 0, s, 0, 0, 1, 0, 0, -s, 0, c, 0]; };
export const RZ = (a) => { const c = Math.cos(a), s = Math.sin(a); return [c, -s, 0, 0, s, c, 0, 0, 0, 0, 1, 0]; };
export const I = T(0, 0, 0);
export function mul(a, b) {
  const o = new Array(12);
  for (let r = 0; r < 3; r++) {
    const i = r * 4;
    for (let c = 0; c < 4; c++) o[i + c] = a[i] * b[c] + a[i + 1] * b[4 + c] + a[i + 2] * b[8 + c] + (c === 3 ? a[i + 3] : 0);
  }
  return o;
}
export const chain = (...ms) => ms.reduce(mul);
export const point = (m, x, y, z) => [
  m[0] * x + m[1] * y + m[2] * z + m[3],
  m[4] * x + m[5] * y + m[6] * z + m[7],
  m[8] * x + m[9] * y + m[10] * z + m[11],
];

/** Кадр на радиусе: азимут от +Z, вынос r, высота y, наклон наружу lean. Локальная +Z смотрит от оси. */
export const radial = (azimuth, r, y, lean = 0) => chain(RY(azimuth), T(0, y, r), RX(lean));

// Разбивает ломаную на полосы с фасками: на фаске нормали плавно переходят, и ребро ловит блик.
function strips(points, bevel, closed) {
  const n = points.length, segs = [];
  const count = closed ? n : n - 1;
  for (let i = 0; i < count; i++) {
    const p = points[i], q = points[(i + 1) % n];
    const dx = q[0] - p[0], dy = q[1] - p[1], len = Math.hypot(dx, dy) || 1e-9;
    segs.push({ p: [p[0], p[1]], q: [q[0], q[1]], n: [dy / len, -dx / len], t: [dx / len, dy / len], len });
  }
  const out = [];
  const joint = (a, b) => a.n[0] * b.n[0] + a.n[1] * b.n[1] < 0.96;
  for (let i = 0; i < count; i++) {
    const s = segs[i], prev = segs[(i - 1 + count) % count], next = segs[(i + 1) % count];
    const hasPrev = closed || i > 0, hasNext = closed || i < count - 1;
    const b = Math.min(bevel, s.len * 0.42);
    const cutA = hasPrev && joint(prev, s) ? b : 0, cutB = hasNext && joint(s, next) ? b : 0;
    s.a = [s.p[0] + s.t[0] * cutA, s.p[1] + s.t[1] * cutA];
    s.b = [s.q[0] - s.t[0] * cutB, s.q[1] - s.t[1] * cutB];
    s.chamfer = cutB > 0;
  }
  for (let i = 0; i < count; i++) {
    const s = segs[i], next = segs[(i + 1) % count];
    out.push({ p: s.a, np: s.n, q: s.b, nq: s.n });
    if (s.chamfer) out.push({ p: s.b, np: s.n, q: next.a, nq: next.n });
  }
  return out;
}

const cross2 = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
function segmentsCross(a, b, c, d) {
  const near = (p, q) => Math.abs(p[0] - q[0]) < 1e-9 && Math.abs(p[1] - q[1]) < 1e-9;
  if (near(a, c) || near(a, d) || near(b, c) || near(b, d)) return false;
  return cross2(a, b, c) * cross2(a, b, d) < 0 && cross2(c, d, a) * cross2(c, d, b) < 0;
}

/** Триангуляция контура (против часовой) с отверстиями (по часовой). Возвращает тройки точек. */
export function triangulate(outer, holes = []) {
  let poly = outer.map((p) => p);
  for (const hole of holes) {
    let best = null;
    poly.forEach((p, i) => hole.forEach((h, j) => {
      const d = Math.hypot(p[0] - h[0], p[1] - h[1]);
      if (best && d >= best.d) return;
      const rings = [poly, ...holes];
      const blocked = rings.some((ring) => ring.some((a, k) => segmentsCross(p, h, a, ring[(k + 1) % ring.length])));
      if (!blocked) best = { d, i, j };
    }));
    const turned = [...hole.slice(best.j), ...hole.slice(0, best.j), hole[best.j]];
    poly = [...poly.slice(0, best.i + 1), ...turned, poly[best.i], ...poly.slice(best.i + 1)];
  }
  const out = [];
  const inside = (p, a, b, c) => cross2(a, b, p) > 1e-10 && cross2(b, c, p) > 1e-10 && cross2(c, a, p) > 1e-10;
  let guard = 0;
  while (poly.length > 3 && guard++ < 4000) {
    let cut = false;
    for (let i = 0; i < poly.length; i++) {
      const a = poly[(i - 1 + poly.length) % poly.length], b = poly[i], c = poly[(i + 1) % poly.length];
      if (cross2(a, b, c) <= 1e-12) continue;
      if (poly.some((p) => p !== a && p !== b && p !== c && inside(p, a, b, c))) continue;
      out.push([a, b, c]); poly.splice(i, 1); cut = true; break;
    }
    if (!cut) { poly.splice(poly.findIndex((b, i) => Math.abs(cross2(poly[(i - 1 + poly.length) % poly.length], b, poly[(i + 1) % poly.length])) < 1e-9), 1); }
  }
  if (poly.length === 3) out.push(poly);
  return out;
}

export class Mesh {
  constructor() { this.pos = []; this.nor = []; this.uv = []; this.owner = []; this.index = []; this.parts = []; this.current = -1; }

  /** Начинает новую деталь: всё, что построено дальше, принадлежит ей. */
  part(color, group, extra = {}) { this.parts.push({ color, group, ...extra }); this.current = this.parts.length - 1; return this.current; }

  vert(m, x, y, z, nx, ny, nz, u = -1, v = -1) {
    const p = point(m, x, y, z);
    this.pos.push(p[0], p[1], p[2]);
    this.nor.push(m[0] * nx + m[1] * ny + m[2] * nz, m[4] * nx + m[5] * ny + m[6] * nz, m[8] * nx + m[9] * ny + m[10] * nz);
    this.uv.push(u, v); this.owner.push(this.current);
    return this.owner.length - 1;
  }
  /** Треугольник нулевой площади (сошлись вершины фаски или полюс) не добавляем. */
  tri(a, b, c) {
    const P = this.pos, ux = P[b * 3] - P[a * 3], uy = P[b * 3 + 1] - P[a * 3 + 1], uz = P[b * 3 + 2] - P[a * 3 + 2];
    const wx = P[c * 3] - P[a * 3], wy = P[c * 3 + 1] - P[a * 3 + 1], wz = P[c * 3 + 2] - P[a * 3 + 2];
    if (Math.hypot(uy * wz - uz * wy, uz * wx - ux * wz, ux * wy - uy * wx) > 2e-9) this.index.push(a, b, c);
  }
  quad(a, b, c, d) { this.tri(a, b, c); this.tri(a, c, d); }

  /** Параллелепипед с фасками, центр в нуле. grid: шаг сетки вершин (нужен для запекания теней). */
  box(m, w, h, d, { bevel = 0.035, grid = 0 } = {}) {
    const size = [w, h, d], H = size.map((s) => s / 2), b = Math.min(bevel, ...size.map((s) => s * 0.4));
    const cells = size.map((s) => (grid ? Math.max(1, Math.round(s / grid)) : 1));
    const faces = {};
    for (let a = 0; a < 3; a++) for (const s of [-1, 1]) {
      const u = (a + 1) % 3, v = (a + 2) % 3, rows = [];
      for (let i = 0; i <= cells[u]; i++) {
        const row = [];
        for (let j = 0; j <= cells[v]; j++) {
          const p = [0, 0, 0], n = [0, 0, 0];
          p[a] = s * H[a]; n[a] = s;
          p[u] = -H[u] + b + (2 * (H[u] - b) * i) / cells[u];
          p[v] = -H[v] + b + (2 * (H[v] - b) * j) / cells[v];
          row.push(this.vert(m, ...p, ...n));
        }
        rows.push(row);
      }
      for (let i = 0; i < cells[u]; i++) for (let j = 0; j < cells[v]; j++) {
        const q = [rows[i][j], rows[i + 1][j], rows[i + 1][j + 1], rows[i][j + 1]];
        if (s > 0) this.quad(...q); else this.quad(q[3], q[2], q[1], q[0]);
      }
      faces[a + (s > 0 ? '+' : '-')] = rows;
    }
    const F = (a, s) => faces[a + (s > 0 ? '+' : '-')];
    for (let c = 0; c < 3; c++) {
      const a = (c + 1) % 3, e = (c + 2) % 3;
      for (const sa of [-1, 1]) for (const se of [-1, 1]) {
        const A = F(a, sa)[se > 0 ? cells[e] : 0], B = F(e, se), end = sa > 0 ? cells[a] : 0;
        for (let k = 0; k < cells[c]; k++) {
          const q = [A[k], B[k][end], B[k + 1][end], A[k + 1]];
          if (sa * se > 0) this.quad(...q); else this.quad(q[3], q[2], q[1], q[0]);
        }
      }
    }
    const corner = (a, s) => F(a, s[a])[s[(a + 1) % 3] > 0 ? cells[(a + 1) % 3] : 0][s[(a + 2) % 3] > 0 ? cells[(a + 2) % 3] : 0];
    for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) {
      const s = [x, y, z], t = [corner(0, s), corner(1, s), corner(2, s)];
      if (x * y * z > 0) this.tri(...t); else this.tri(t[2], t[1], t[0]);
    }
  }

  /**
   * Тело вращения вокруг Y. profile: [[r, y], ...]; внешняя сторона справа по ходу
   * (для цилиндра: снизу вверх по стенке, затем к центру). closed: замкнутое сечение, тогда у сектора есть торцы.
   */
  lathe(m, profile, { from = 0, to = Math.PI * 2, seg = 32, bevel = 0.03, sub = 1, closed = false, uvWrap = false, uvTop = 0 } = {}) {
    const S = strips(profile, bevel, closed);
    let y0 = Infinity, y1 = -Infinity;
    for (const [, y] of profile) { y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    for (const s of S) {
      const steps = Math.hypot(s.q[0] - s.p[0], s.q[1] - s.p[1]) > 0.5 ? sub : 1;
      let last = null;
      for (let k = 0; k <= steps; k++) {
        const t = k / steps, r = s.p[0] + (s.q[0] - s.p[0]) * t, y = s.p[1] + (s.q[1] - s.p[1]) * t;
        const nr = s.np[0] + (s.nq[0] - s.np[0]) * t, ny = s.np[1] + (s.nq[1] - s.np[1]) * t, ring = [];
        for (let j = 0; j <= seg; j++) {
          const f = j / seg, a = from + (to - from) * f, sn = Math.sin(a), cs = Math.cos(a);
          const wall = uvWrap && Math.abs(nr) > 0.9, top = uvTop && ny > 0.9;
          const u = wall ? f : top ? 0.5 + (r * sn) / (2 * uvTop) : -1, w = wall ? (y - y0) / (y1 - y0) : top ? 0.5 - (r * cs) / (2 * uvTop) : -1;
          ring.push(this.vert(m, r * sn, y, r * cs, nr * sn, ny, nr * cs, u, w));
        }
        if (last) for (let j = 0; j < seg; j++) {
          const a = last[j], b = last[j + 1], c = ring[j + 1], d = ring[j];
          if (k === 1 && s.p[0] < 1e-6) this.tri(a, c, d); else if (k === steps && s.q[0] < 1e-6) this.tri(a, b, c); else this.quad(a, b, c, d);
        }
        last = ring;
      }
    }
    if (closed && to - from < Math.PI * 2 - 1e-6) {
      const tris = triangulate(profile);
      for (const [a, sign] of [[from, -1], [to, 1]]) {
        const sn = Math.sin(a), cs = Math.cos(a), n = [cs * sign, 0, -sn * sign];
        for (const t of tris) {
          const v = t.map(([r, y]) => this.vert(m, r * sn, y, r * cs, ...n));
          if (sign > 0) this.tri(v[2], v[1], v[0]); else this.tri(v[0], v[1], v[2]);
        }
      }
    }
  }

  cylinder(m, r, h, { seg = 20, bevel = 0.03, bottom = false } = {}) {
    const p = [[r, 0], [r, h], [0, h]];
    this.lathe(m, bottom ? [[0, 0], ...p] : p, { seg, bevel });
  }

  sphere(m, r, nu = 24, nv = 14) {
    const rows = [];
    for (let i = 0; i <= nv; i++) {
      const th = Math.PI * (1 - i / nv), row = [];
      for (let j = 0; j <= nu; j++) {
        const a = (2 * Math.PI * j) / nu, n = [Math.sin(th) * Math.sin(a), Math.cos(th), Math.sin(th) * Math.cos(a)];
        row.push(this.vert(m, n[0] * r, n[1] * r, n[2] * r, ...n));
      }
      if (i) for (let j = 0; j < nu; j++) this.quad(rows[i - 1][j], rows[i - 1][j + 1], row[j + 1], row[j]);
      rows.push(row);
    }
  }

  /** Призма: контур (против часовой) в плоскости XY, вытянутый по Z на depth, центр по Z в нуле. */
  prism(m, outer, depth, { holes = [], bevel = 0.03 } = {}) {
    const z = depth / 2, b = Math.min(bevel, depth * 0.4), inset = [];
    [outer, ...holes].forEach((ring) => {
      const S = strips(ring, b, true), face = [];
      // Точки внутреннего контура грани. На острых углах соседние точки перехлёстываются, тогда сводим их в одну.
      const inner = S.map((s) => [s.p[0] - s.np[0] * b, s.p[1] - s.np[1] * b]);
      S.forEach((s, i) => {
        const j = (i + 1) % S.length, A = inner[i], B = inner[j];
        if ((B[0] - A[0]) * (s.q[0] - s.p[0]) + (B[1] - A[1]) * (s.q[1] - s.p[1]) <= 0) inner[i] = inner[j] = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2];
      });
      S.forEach((s, i) => {
        const side = (p, n, zz) => this.vert(m, p[0], p[1], zz, n[0], n[1], 0);
        const flat = ([x, y], zz, nz) => this.vert(m, x, y, zz, 0, 0, nz), from = inner[i], to = inner[(i + 1) % S.length];
        const p0 = side(s.p, s.np, -z + b), q0 = side(s.q, s.nq, -z + b), p1 = side(s.p, s.np, z - b), q1 = side(s.q, s.nq, z - b);
        this.quad(p0, q0, q1, p1);
        this.quad(p1, q1, flat(to, z, 1), flat(from, z, 1));
        this.quad(flat(from, -z, -1), flat(to, -z, -1), q0, p0);
        face.push(from, to);
      });
      inset.push(face.filter((p, i) => { const q = face[(i + 1) % face.length]; return Math.hypot(p[0] - q[0], p[1] - q[1]) > 1e-4; }));
    });
    for (const t of triangulate(inset[0], inset.slice(1))) {
      this.tri(...t.map(([x, y]) => this.vert(m, x, y, z, 0, 0, 1)));
      this.tri(...[...t].reverse().map(([x, y]) => this.vert(m, x, y, -z, 0, 0, -1)));
    }
  }

  /** Шип детали: стоит на y = 0 локального кадра. */
  stud(m, { r = 0.3, h = 0.2, seg = 18, hollow = false } = {}) {
    if (hollow) this.lathe(m, [[r, 0], [r, h], [r * 0.58, h], [r * 0.58, h * 0.25], [0, h * 0.25]], { seg, bevel: 0.03 });
    else this.lathe(m, [[r, 0], [r, h], [0, h]], { seg, bevel: 0.04 });
  }

  finish() {
    const n = this.owner.length, parts = this.parts.map((p) => ({ ...p, min: [1e9, 1e9, 1e9], max: [-1e9, -1e9, -1e9] }));
    for (let i = 0; i < n; i++) for (let a = 0; a < 3; a++) {
      const v = this.pos[i * 3 + a], p = parts[this.owner[i]];
      if (v < p.min[a]) p.min[a] = v; if (v > p.max[a]) p.max[a] = v;
    }
    for (const p of parts) p.center = p.min.map((v, a) => (v + p.max[a]) / 2);
    return {
      position: new Float32Array(this.pos), normal: new Float32Array(this.nor), uv: new Float32Array(this.uv),
      owner: new Uint16Array(this.owner), index: new Uint32Array(this.index), parts,
    };
  }
}
