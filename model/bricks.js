// Отдельные кубики с шипами: для полёта деталей, орнаментов и иллюстраций.
import { Mesh, T, RX, RY, RZ, chain, rad } from './mesh.js';

/** Кубик w x d шипов, высота h (1.2 кубик, 0.4 пластина). Центр в нуле кадра m. */
export function addBrick(M, m, w, d, h, color, group = 'brick') {
  M.part(color, group); M.box(m, w - 0.02, h, d - 0.02, { bevel: 0.05 });
  for (let x = 0; x < w; x++) for (let z = 0; z < d; z++) M.stud(chain(m, T(x - w / 2 + 0.5, h / 2, z - d / 2 + 0.5)));
}

const noise = (i, k) => { const s = Math.sin(i * 127.1 + k * 311.7 + 74.7) * 43758.5453; return s - Math.floor(s); };
const SIZES = [[2, 4, 1.2], [2, 2, 1.2], [1, 2, 1.2], [2, 3, 0.4], [1, 1, 1.2], [2, 2, 0.4], [1, 4, 1.2]];
const MIX = ['yellow', 'white', 'yellow', 'white', 'green', 'white', 'blue', 'yellow', 'white', 'tan', 'grey'];

/** Поток кубиков вдоль наклона логотипа. spread: разброс поперёк, avoid: пустая полоса вокруг башни, skip: места под текст [x0, x1, y0, y1]. */
export function buildFlight({ count = 46, seed = 1, slant = rad(18.62), length = 60, spread = [9, 27], depth = [-14, 10], center = [0, 19, 0], scale = [0.9, 1.9], colors = MIX, avoid = 0, skip = [] } = {}) {
  const M = new Mesh(), placed = [];
  for (let i = 0, tries = 0; i < count && tries < 4000; tries++) {
    const n = (k) => noise(tries + seed * 977, k), t = (n(1) - 0.5) * length, side = n(2) < 0.5 ? -1 : 1, v = side * (spread[0] + n(3) ** 1.3 * (spread[1] - spread[0]));
    const s = scale[0] + n(4) ** 2 * (scale[1] - scale[0]), x = center[0] + t * Math.sin(slant) + v * Math.cos(slant), y = center[1] + t * Math.cos(slant) - v * Math.sin(slant), z = center[2] + depth[0] + n(5) * (depth[1] - depth[0]);
    if (Math.abs(x - center[0]) < avoid + s * 1.4 || skip.some(([x0, x1, y0, y1]) => x > x0 && x < x1 && y > y0 && y < y1)) continue;
    if (placed.some((p) => Math.hypot(p[0] - x, p[1] - y) < 3.1 * (p[2] + s) * 0.8)) continue;
    placed.push([x, y, s]); const [w, d, h] = SIZES[Math.floor(n(6) * SIZES.length)];
    addBrick(M, chain(T(x, y, z), RZ(-slant), RY(n(7) * 6.28), RX((n(8) - 0.35) * 1.5), RZ((n(9) - 0.5) * 1.3), [s, 0, 0, 0, 0, s, 0, 0, 0, 0, s, 0]), w, d, h, colors[Math.floor(n(10) * colors.length)]);
    i++;
  }
  const data = M.finish();
  for (let i = 0; i < data.normal.length; i += 3) { const l = Math.hypot(data.normal[i], data.normal[i + 1], data.normal[i + 2]) || 1; data.normal[i] /= l; data.normal[i + 1] /= l; data.normal[i + 2] /= l; }
  return data;
}

/** Плата с рисунком: rows из ornament.js, X это золотая круглая пластина с шипом, точка это голый шип платы. */
export function buildPlate(rows) {
  const M = new Mesh(), H = rows.length, W = rows[0].length;
  M.part('plate', 'plate'); M.box(T(0, -0.2, 0), W, 0.4, H);
  rows.forEach((r, j) => [...r].forEach((q, i) => {
    const m = T(i - W / 2 + 0.5, 0, j - H / 2 + 0.5);
    if (q === 'X') { M.part('gold', 'gold'); M.cylinder(m, 0.485, 0.4, { seg: 22, bevel: 0.045 }); M.stud(chain(m, T(0, 0.4, 0)), { seg: 16 }); }
    else { M.part('plate', 'plate'); M.stud(m, { seg: 12 }); }
  }));
  return M.finish();
}
