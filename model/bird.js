// Самрук: птица из кубиков, которая нервно ждёт открытия продаж. Каждая деталь принадлежит кости, кость двигает анимация.
// Своя форма: никаких пропорций минифигурок LEGO.
import { Mesh, T, RX, RY, RZ, chain, rad } from './mesh.js';

export const BONES = ['body', 'head', 'pupilL', 'pupilR', 'lidL', 'lidR', 'browL', 'browR', 'jaw', 'wingL', 'wingR', 'legL', 'legR', 'footL', 'footR', 'papers'];
/** Где кость крепится к родителю (в шипах) и кто родитель. Лево и право со стороны птицы: L это +X. */
export const RIG = {
  body: { at: [0, 3.2, 0] }, head: { at: [0, 6, 0.2], parent: 'body' },
  pupilL: { at: [1.22, 2.75, 1.75], parent: 'head' }, pupilR: { at: [-1.22, 2.75, 1.75], parent: 'head' }, lidL: { at: [1.22, 2.75, 1.75], parent: 'head' }, lidR: { at: [-1.22, 2.75, 1.75], parent: 'head' },
  browL: { at: [1.35, 4.35, 2.5], parent: 'head' }, browR: { at: [-1.35, 4.35, 2.5], parent: 'head' }, jaw: { at: [0, 1.15, 2.3], parent: 'head' },
  wingL: { at: [3.15, 4.7, 0.1], parent: 'body' }, wingR: { at: [-3.15, 4.7, 0.1], parent: 'body' },
  legL: { at: [1.35, 0.25, 0], parent: 'body' }, legR: { at: [-1.35, 0.25, 0], parent: 'body' }, footL: { at: [0, -2.9, 0], parent: 'legL' }, footR: { at: [0, -2.9, 0], parent: 'legR' },
  papers: { at: [0.4, -5.4, 0.6], parent: 'wingL' },
};
export const EYE = 1.18;

export function buildBird() {
  const M = new Mesh(), Q = Math.PI / 2;
  const part = (bone, color) => M.part(color, 'bird', { bone: BONES.indexOf(bone) });
  const slab = (bone, color, x, y, z, w, h, d, studs = false) => { part(bone, color); M.box(T(x, y + h / 2, z), w - 0.02, h - 0.01, d - 0.02, { bevel: 0.06 }); if (studs) for (let i = 0; i < Math.round(w); i++) for (let k = 0; k < Math.round(d); k++) M.stud(T(x - Math.round(w) / 2 + 0.5 + i, y + h, z - Math.round(d) / 2 + 0.5 + k)); };
  const row = (bone, color, y, w, d, z = 0) => { slab(bone, color, -w / 4, y, z, w / 2, 1.2, d); slab(bone, color, w / 4, y, z, w / 2, 1.2, d); };

  // Тело и грудка из чешуек.
  row('body', 'dark', -0.35, 4, 3); row('body', 'red', 0.6, 6, 5); row('body', 'red', 1.8, 6, 6); row('body', 'red', 3.0, 6, 6); row('body', 'red', 4.2, 6, 5); slab('body', 'red', 0, 5.4, 0, 4, 0.7, 4);
  for (let r = 0; r < 4; r++) for (let i = 0; i < (r % 2 ? 4 : 3); i++) { part('body', ['yellow', 'orange', 'cream', 'orange'][r]); M.cylinder(chain(T((i - (r % 2 ? 1.5 : 1)) * 1.16, 1.1 + r * 1.02, [2.45, 2.95, 2.95, 2.45][r]), RX(Q)), 0.62, 0.34, { seg: 20, bevel: 0.06 }); }
  for (const [i, c, l] of [[-1, 'orange', 5], [0, 'yellow', 6.4], [1, 'orange', 5]]) { part('body', c); M.box(chain(T(0, 1.6, -2.7), RY(i * 0.34), RX(-0.95), T(0, l / 2, 0)), 1.5, l, 0.42, { bevel: 0.07 }); M.stud(chain(T(0, 1.6, -2.7), RY(i * 0.34), RX(-0.95), T(0, l - 0.7, -0.21), RX(-Q))); }

  // Голова, клюв, хохолок под углом букв.
  row('head', 'red', 0, 4, 4); row('head', 'red', 1.2, 5, 5); row('head', 'red', 2.4, 5, 5); row('head', 'red', 3.6, 4, 4); for (const x of [-1.5, 1.5]) for (const z of [-1.5, 1.5]) { part('head', 'red'); M.stud(T(x, 4.8, z)); }
  [['yellow', 3.4, 0.2, 0], ['orange', 3.0, -0.9, 0.22], ['yellow', 2.3, -1.9, 0.46]].forEach(([c, h, z, a]) => { part('head', c); M.prism(chain(T(0, 4.7, z), RX(-0.36 - a), RY(Q)), [[-0.62, 0], [0.62, 0], [0.62, h * 0.72], [0, h], [-0.62, h * 0.72]], 0.8, { bevel: 0.07 }); });
  part('head', 'yellow'); M.prism(chain(T(0, 1.2, 2.3), RY(-Q)), [[0, 0], [2.3, 0.02], [2.35, 0.3], [0, 1.25]], 1.7, { bevel: 0.1 });
  part('jaw', 'orange'); M.prism(chain(T(0, 0, 0), RY(-Q)), [[0, -0.62], [1.45, -0.12], [1.5, 0], [0, 0]], 1.4, { bevel: 0.08 });
  for (const s of [-1, 1]) { part('head', 'orange'); M.cylinder(chain(T(s * 2.1, 1.75, 2.38), RX(Q)), 0.42, 0.22, { seg: 18, bevel: 0.05 }); }
  for (const s of [-1, 1]) { const n = s > 0 ? 'L' : 'R'; part('head', 'white'); M.sphere(T(s * 1.22, 2.75, 1.75), EYE, 30, 18);
    part('pupil' + n, 'black'); M.sphere(T(0, 0, EYE - 0.36), 0.56, 22, 14); part('pupil' + n, 'white'); M.sphere(T(0.17, 0.21, EYE + 0.06), 0.17, 12, 8);
    part('lid' + n, 'red'); M.lathe(T(0, 0, 0), Array.from({ length: 9 }, (_, i) => { const a = (i / 8) * Q; return [Math.cos(a) * (EYE + 0.08), Math.sin(a) * (EYE + 0.08)]; }), { seg: 30, bevel: 0 });
    slab('brow' + n, 'cherry', 0, -0.2, 0, 1.75, 0.42, 0.55); }

  // Крылья: плечо, предплечье, перья. На левом часы.
  for (const s of [-1, 1]) { const w = s > 0 ? 'wingL' : 'wingR'; slab(w, 'red', s * 0.35, -2.5, 0, 0.95, 2.9, 3.6); slab(w, 'orange', s * 0.42, -4.1, 0.05, 0.85, 1.6, 3.3); [-1.1, 0, 1.1].forEach((z, i) => { part(w, 'yellow'); M.prism(chain(T(s * 0.42, -4.05, z + 0.05), RY(Q)), [[-0.5, 0], [-0.5, -1.4 - (i === 1 ? 0.7 : 0.3)], [0, -2.1 - (i === 1 ? 0.7 : 0.3)], [0.5, -1.4 - (i === 1 ? 0.7 : 0.3)], [0.5, 0]], 0.72, { bevel: 0.07 }); }); }
  slab('wingL', 'cherry', 0.42, -3.5, 0.05, 1.06, 0.55, 3.5); part('wingL', 'yellow'); M.cylinder(chain(T(0.92, -3.22, 0.05), RZ(-Q)), 0.82, 0.3, { seg: 28, bevel: 0.07 }); part('wingL', 'cream'); M.cylinder(chain(T(1.2, -3.22, 0.05), RZ(-Q)), 0.62, 0.05, { seg: 28, bevel: 0.02 });
  part('wingL', 'cherry'); M.box(chain(T(1.27, -3.05, 0.05)), 0.05, 0.42, 0.1, { bevel: 0.01 }); M.box(chain(T(1.27, -3.22, 0.2)), 0.05, 0.1, 0.36, { bevel: 0.01 });

  // Ноги и лапы. Пальцы длинные, чтобы было видно, как она притопывает.
  for (const n of ['L', 'R']) { part('leg' + n, 'yellow'); M.cylinder(T(0, -2.75, 0), 0.36, 2.9, { seg: 18, bottom: true }); part('leg' + n, 'orange'); M.cylinder(T(0, -1.55, 0), 0.52, 0.4, { seg: 18, bevel: 0.08, bottom: true });
    for (const a of [-0.42, 0, 0.42]) { part('foot' + n, 'yellow'); M.box(chain(RY(a), T(0, -0.08, 0.95)), 0.62, 0.42, 1.9, { bevel: 0.1 }); } part('foot' + n, 'yellow'); M.box(T(0, -0.08, -0.6), 0.62, 0.42, 1.0, { bevel: 0.1 }); }

  // Стопка заявок: видна только в сцене «уже бежит».
  [0, 1, 2, 3].forEach((i) => { part('papers', i % 2 ? 'cream' : 'white'); M.box(chain(T(0, 0, i * 0.22), RZ((i - 1.5) * 0.07)), 3.0, 3.9, 0.14, { bevel: 0.02 }); }); for (const y of [1.1, 0.4, -0.3]) { part('papers', 'red'); M.box(T(-0.2, y, 0.76), 1.9, 0.22, 0.05, { bevel: 0.01 }); }
  return M.finish();
}

/** Маленький Бәйтерек для карты: 7,6 шипа ростом. */
export function buildMini() {
  const M = new Mesh(), add = (c) => M.part(c, 'mini');
  add('red'); M.cylinder(T(0, 0, 0), 1.5, 0.4, { seg: 24 }); add('white'); M.lathe(T(0, 0.4, 0), [[0.95, 0], [0.5, 2.6], [0.5, 3.4], [1.15, 4.9], [0, 4.9]], { seg: 20, bevel: 0.05 });
  for (let k = 0; k < 6; k++) { add('white'); const m = chain(RY(k * rad(60)), T(0, 5.1, 0.95), RX(0.42)); M.box(chain(m, T(0, 0.8, 0)), 0.3, 1.9, 0.26, { bevel: 0.05 }); M.sphere(chain(m, T(0, 1.95, 0)), 0.24, 10, 7); }
  add('yellow'); M.sphere(T(0, 6.35, 0), 1.08, 24, 15); add('grey'); M.cylinder(T(0, 7.3, 0), 0.1, 1.1, { seg: 8 });
  return M.finish();
}
