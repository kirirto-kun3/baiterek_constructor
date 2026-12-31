// Положения деталей для статичных кадров: разнесённый вид, полёт, частичная сборка.
import { T, RX, RY, RZ, chain, rad } from '../../model/mesh.js';
import { GROUPS } from '../../model/tower.js';

/** Детерминированный шум 0..1: одинаковые кадры при каждом запуске. */
export const noise = (i, k = 0) => { const s = Math.sin(i * 127.1 + k * 311.7 + 74.7) * 43758.5453; return s - Math.floor(s); };

const HIDE = [0, 0, 0, 0, 0, 0, 0, -50, 0, 0, 0, 0];
const about = (p, m) => chain(m, T(-p.center[0], -p.center[1], -p.center[2]));

// На сколько поднимается группа и насколько расходится от оси.
const LIFT = { base: 0, garden: 1.6, plaza: 2.2, core: 4.2, legs: 5.6, ring: 8.4, shaft: 10.4, panels: 11.6, flare: 13.4, crown: 16.2, dish: 18.6, egg: 21.4, antenna: 25.6 };
const SPREAD = { legs: 1.9, panels: 1.9, flare: 2.4, crown: 2.6 };

export function exploded(k = 1) {
  return (p) => {
    const a = Math.atan2(p.center[0], p.center[2]), r = (SPREAD[p.group] || 0) * k;
    let dx = Math.sin(a) * r, dz = Math.cos(a) * r, dy = LIFT[p.group] * k;
    if (p.group === 'egg' && p.layer) { const c = [p.center[0], p.center[1] - 31.65, p.center[2]], l = Math.hypot(...c) || 1, d = p.layer * 0.42 * k; dx = (c[0] / l) * d; dy += (c[1] / l) * d; dz = (c[2] / l) * d; }
    if (p.group === 'plaza' && p.color === 'white') dy += 0.9 * k;
    if (p.group === 'garden') dy = (p.center[1] - 0.8) * 0.55 * k + 0.5 * k;
    return T(dx, dy, dz);
  };
}

/** Собраны только группы до указанной включительно. */
export const builtUpTo = (group) => { const n = GROUPS.indexOf(group); return (p) => (GROUPS.indexOf(p.group) <= n ? null : HIDE); };
export const only = (...groups) => (p) => (groups.includes(p.group) ? null : HIDE);

/** Рой деталей, летящих вдоль наклона логотипа (18,7 градуса от вертикали). count: сколько деталей показать. */
export function swarm({ pick, count = 90, box = [26, 34, 12], center = [0, 20, 0], slant = rad(18.7), keepOut = 6, seed = 1, size = 1 }) {
  let used = 0; const chosen = new Map();
  return (p, i) => {
    if (!pick(p, i) || noise(i, seed) > 0.62) return HIDE;
    if (!chosen.has(i)) chosen.set(i, used++);
    const n = chosen.get(i); if (n >= count) return HIDE;
    let x = (noise(n, seed + 1) - 0.5) * box[0]; const y = (noise(n, seed + 2) - 0.5) * box[1], z = (noise(n, seed + 3) - 0.5) * box[2];
    x += Math.tan(slant) * y; if (Math.abs(x) < keepOut) x = Math.sign(x || 1) * (keepOut + noise(n, 9) * box[0] * 0.3);
    const s = size, turn = chain(RY(noise(n, seed + 4) * 6.28), RX((noise(n, seed + 5) - 0.5) * 2.6), RZ((noise(n, seed + 6) - 0.5) * 2.6), [s, 0, 0, 0, 0, s, 0, 0, 0, 0, s, 0]);
    return chain(T(center[0] + x, center[1] + y, center[2] + z), about(p, turn));
  };
}
