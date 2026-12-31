// Что показывает камера в каждой сцене. Числа подобраны на глаз под горизонтальный (D) и вертикальный (P) экран.
import { hexToLinear } from '../model/light.js';
import { ease, KINDS, lerp, SCENES, track } from './timeline.js';

const BG = { red: '#c90809', cherry: '#3a0407', yellow: '#ffea35', cream: '#fff4e2', orange: '#ff7a1a' };
/** Отсвет фона на нижних гранях: цвет сцены, чуть приглушённый к серому. */
const bounce = Object.fromEntries(Object.entries(BG).map(([k, v]) => [k, hexToLinear(v).map((c) => 0.12 + c * 0.62)]));

/** at: куда вписан предмет: расстояние и сдвиг на экране. Считает film.js по свободному месту между текстами. */
const cam = (az, el, y, at) => ({ az, el, y, dist: at.dist, sx: at.sx, sy: at.sy });
const REASON = { tourist: [-0.42, 7.4], parent: [0.12, 8], collector: [0.36, 7.4], corporate: [0.5, 7] };
/** Ракурс каждой фигуры партнёров: поворот, высота центра, подъём камеры. */
const KIND = { shop: [0.5, 7.4, 15], bed: [-0.75, 4.4, 24], plane: [-0.62, 6, 24], balloon: [0.4, 10.4, 7], cart: [0.5, 7.6, 14], museum: [0.5, 7.4, 13], shanyrak: [0.42, 9.8, 7] };

const BUILD_CAM = [[0, -10, 16, 88, 12], [0.07, -4, 30, 62, 3], [0.23, 46, 25, 56, 3], [0.46, 140, 8, 64, 10], [0.67, 236, 4, 66, 23], [0.84, 318, 13, 58, 30], [0.93, 372, 8, 88, 19.4], [1, 392, 7, 88, 19.4]];
const BUILD_UP = [[0, 0], [0.05, 0], [0.22, 0.24], [0.27, 0.24], [0.44, 0.59], [0.49, 0.59], [0.66, 0.89], [0.71, 0.89], [0.85, 1], [1, 1]];
/** Когда на экране каждая подпись сборки. */
export const STEPS = [[0.04, 0.245], [0.245, 0.465], [0.465, 0.685], [0.685, 0.875], [0.875, 1.2]];

/** Состояние сцены id при прогрессе p. wide: горизонтальный экран. */
export function look(id, p, { wide, time, kind, place }) {
  const at = place[id];
  const theme = SCENES.find((s) => s.id === id).theme, st = { ground: bounce[theme], build: 0, radial: 0, tyaw: 0, syaw: 0, map: 0, bird: 0, floor: 0, spread: 1, dense: 1, radius: 19 };
  switch (id) {
    case 'top': return { ...st, cam: cam(-24, wide ? 4 : 5, wide ? 20.6 : 18.9, at), build: 1, tyaw: p * 0.5, floor: 1, radius: 27 };
    case 'build': { const [az, el, dist, y] = track(BUILD_CAM, p); return { ...st, cam: cam(az, el, y, wide ? { dist, sx: 0.17, sy: 0 } : { dist: dist * at.dist, sx: 0, sy: at.sy }), build: track(BUILD_UP, p)[0], floor: 1, radius: 27 }; }
    case 'tourist': case 'parent': case 'collector': case 'corporate': { const [yaw, y] = REASON[id]; return { ...st, cam: cam(0, 12, y, at), syaw: yaw + (p - 0.5) * 0.5 + Math.sin(time * 0.5) * 0.06, floor: 1 }; }
    case 'mission': return { ...st, cam: cam(-30 + p * 46, 7, 18.8, at), build: 1, floor: 1, dense: 0.6, radius: 27 };
    case 'community': return { ...st, cam: cam(-7 + p * 12, wide ? 47 : 50, 0.6, at), map: 1, floor: 1, radius: 28 };
    case 'buy': return { ...st, cam: cam(-14 + p * 8, 7, 8.4, at), bird: 1, floor: 1, spread: 1.5, dense: 0.3 };
    case 'partners': { const [yaw, y, el] = KIND[KINDS[kind]]; return { ...st, cam: cam(0, el, y, at), syaw: yaw + Math.sin(time * 0.45) * 0.22, floor: 1 }; }
    default: return { ...st, cam: cam(-9, wide ? 52 : 58, 0, at), floor: 1, radius: 38 };
  }
}

/** Промежуток между двумя сценами: камера и свет плавно, башня рассыпается или собирается. */
export function between(a, b, from, to, w) {
  const e = ease(w), mix = (k) => lerp(a[k], b[k], e), c = {}; for (const k in a.cam) c[k] = lerp(a.cam[k], b.cam[k], e);
  const o = { ground: a.ground.map((v, i) => lerp(v, b.ground[i], e)), cam: c, syaw: mix('syaw'), tyaw: mix('tyaw'), map: mix('map'), bird: mix('bird'), floor: Math.min(a.floor, b.floor) * Math.abs(1 - 2 * e), spread: mix('spread'), dense: mix('dense'), radius: w < 0.5 ? a.radius : b.radius, build: 0, radial: 0 };
  // Птица слетает, когда срез уже прошёл её место, и уходит до того, как его займёт новый текст.
  if (b.bird && !a.bird) o.bird = ease((w - 0.42) / 0.58); else if (a.bird && !b.bird) o.bird = 1 - ease(w / 0.7);
  if (from === 'top') { o.build = 1 - ease(w * 1.15); o.floor = 1 - e; }
  else if (a.build && !b.build) { o.build = Math.max(0, 1 - ease(w * 1.5)); o.radial = 1; }
  else if (b.build && !a.build) { o.build = ease((w - 0.18) / 0.82); o.radial = 1; }
  if (to === 'build') o.radial = 0;
  return o;
}
