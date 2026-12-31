// Бәйтерек из кубиков. Размеры сняты с фото заказчика: камера восстановлена по углам площадки 14x14 шипов
// (погрешность 1-3 px), поэтому высоты ниже это измерения, а не подбор на глаз. Полная высота 37,75 шипа.
import { Mesh, T, RX, RY, RZ, chain, radial, rad } from './mesh.js';

/** Цвета пластика, sRGB. Сняты с фото изделия. */
export const PLASTIC = {
  white: '#f4efe9', yellow: '#ffc814', green: '#07872f', blue: '#3b8fdc', tan: '#dfc78f',
  grey: '#a3a8ae', darkGrey: '#62676e', brown: '#2b1b16',
};

/** Группы в порядке сборки: этим порядком пользуются анимация и разнесённый вид. */
export const GROUPS = ['base', 'garden', 'plaza', 'core', 'legs', 'ring', 'shaft', 'panels', 'flare', 'crown', 'dish', 'egg', 'antenna'];

const QUARTER = Math.PI / 2;

function base(M) {
  for (const [x0, x1] of [[-7, -5], [-5, 1], [1, 7]]) {
    M.part('darkGrey', 'base'); M.box(T((x0 + x1) / 2, 0.2, 0), x1 - x0 - 0.015, 0.4, 13.99);
  }
  for (const [x0, x1, z0, z1] of [[-7, 1, -7, 5], [1, 7, -7, 5], [-7, 3, 5, 7], [3, 7, 5, 7]]) {
    M.part('grey', 'base');
    M.box(T((x0 + x1) / 2, 0.6, (z0 + z1) / 2), x1 - x0 - 0.015, 0.4, z1 - z0 - 0.015, { grid: 0.5 });
    for (let x = x0 + 0.5; x < x1; x++) for (let z = z0 + 0.5; z < z1; z++) {
      if (Math.hypot(x, z) > 6.12) M.stud(T(x, 0.8, z));
    }
  }
}

function tree(M, x, z, onPlate) {
  let y = 0.8;
  if (onPlate) { M.part('green', 'garden'); M.box(T(x, y + 0.2, z), 1.98, 0.4, 1.98); y += 0.4; }
  M.part('brown', 'garden'); M.box(T(x, y + 0.6, z), 0.98, 1.2, 0.98); y += 1.05;
  M.part('green', 'garden'); M.box(T(x, y + 0.65, z), 1.96, 1.3, 1.96);
  for (let k = 0; k < 4; k++) for (const s of [-1, 1]) {
    M.part('green', 'garden');
    M.box(chain(T(x, 0, z), RY(k * QUARTER), T(s * 0.5, y + 0.6, 1.13)), 0.98, 1.0, 0.3);
  }
  y += 1.3;
  M.part('green', 'garden'); M.box(T(x, y + 0.2, z), 1.98, 0.4, 1.98); y += 0.4;
  M.part('green', 'garden'); M.box(T(x, y + 0.2, z), 1.34, 0.4, 1.34); y += 0.4;
  M.part('green', 'garden'); M.box(T(x, y + 0.24, z), 0.98, 0.48, 0.98); M.stud(T(x, y + 0.48, z), { hollow: true });
}

function flower(M, x, z) {
  M.part('green', 'garden');
  M.cylinder(T(x, 0.8, z), 0.3, 0.2, { seg: 14 });
  M.lathe(T(x, 1.0, z), [[0.3, 0], [0.45, 0.06], [0.45, 0.22], [0.3, 0.24]], { seg: 18, bevel: 0.03 });
  M.stud(T(x, 1.22, z), { hollow: true, h: 0.22 });
}

function garden(M) {
  tree(M, -6, 6, true); tree(M, 5.5, 5.5, false); tree(M, -5.5, -5.5, false); tree(M, 5.5, -5.5, false);
  for (const [x, z] of [[-2.5, 6.5], [1.5, 6.5], [-6.5, 1.5], [6.5, 2.5], [6.5, -3.5], [5.5, -3.5], [4.5, -5.5], [-6.5, -2.5]]) flower(M, x, z);
}

function plaza(M) {
  const step = Math.PI / 4, gap = 0.0035;
  for (let k = 0; k < 8; k++) {
    M.part('tan', 'plaza');
    M.lathe(T(0, 0, 0), [[6, 0.97], [6, 1.24], [4.02, 2.0], [4.02, 0.97]], { from: k * step + gap, to: (k + 1) * step - gap, seg: 10, sub: 4, closed: true, bevel: 0.04 });
  }
  // Нижний диск с прорезями: у прорези край ниже, поэтому под белым диском видны тёмные щели.
  for (let k = 0; k < 8; k++) {
    const a = k * step + 0.2, slot = 0.15;
    M.part('tan', 'plaza');
    M.lathe(T(0, 0, 0), [[3.98, 1.98], [3.98, 2.4], [2.6, 2.4], [2.6, 1.98]], { from: a, to: a + step - slot, seg: 10, closed: true });
    M.lathe(T(0, 0, 0), [[3.98, 1.98], [3.98, 2.2], [2.6, 2.2], [2.6, 1.98]], { from: a + step - slot, to: a + step, seg: 3, closed: true });
  }
  for (let k = 0; k < 4; k++) {
    M.part('white', 'plaza');
    M.lathe(T(0, 0, 0), [[4, 2.4], [4, 2.8], [3.02, 2.8], [3.02, 2.4]], { from: k * QUARTER + gap, to: (k + 1) * QUARTER - gap, seg: 16, sub: 2, closed: true });
  }
  M.part('white', 'plaza'); M.lathe(T(0, 0, 0), [[2.99, 2.4], [2.99, 2.8], [0, 2.8]], { seg: 56, sub: 4 });
}

function core(M) {
  const quarter = [[0, 0], [2, 0], [2, 1], [1, 2], [0, 2]];
  const flat = (k, y) => chain(RY(k * QUARTER), T(0.004, y, -0.004), RX(-QUARTER));
  for (let k = 0; k < 4; k++) {
    M.part(k % 2 ? 'green' : 'blue', 'core'); M.prism(flat(k, 3.4), quarter, 1.2);
    M.part('white', 'core'); M.prism(flat(k, 4.2), quarter.map(([x, y]) => [x * 1.015, y * 1.015]), 0.4);
  }
  for (let i = 0; i < 8; i++) for (const s of [-1, 1]) {
    M.part('white', 'core');
    M.box(chain(RY((i % 2) * QUARTER), T(s * 0.5, 5.0 + i * 1.2, 0)), 0.99, 1.19, 1.99);
  }
  M.part('white', 'core'); M.lathe(T(0, 0, 0), [[1.75, 11.3], [1.75, 11.7], [0.9, 11.7]], { seg: 28 });
  for (let k = 0; k < 12; k++) { M.part('white', 'core'); M.cylinder(radial(k * rad(30), 1.42, 11.7), 0.28, 1.15, { seg: 12 }); }
  M.part('white', 'core'); M.lathe(T(0, 0, 0), [[1.9, 12.85], [1.9, 13.25], [0.9, 13.25]], { seg: 28 });
}

function legs(M) {
  for (let k = 0; k < 8; k++) {
    const az = k * rad(45);
    // Балка: сверху ближе к оси, книзу расходится.
    const beam = radial(az, 2.42, 13.95, rad(-6.9));
    M.part('white', 'legs');
    M.prism(chain(beam, T(0, -2.84, -0.5), RY(0)), [[-0.5, -2.7], [0, -2.86], [0.5, -2.7], [0.5, 2.84], [-0.5, 2.84]], 0.98, { bevel: 0.045 });
    const leg = radial(az, 2.86, 8.35, rad(-10.2));
    M.part('white', 'legs');
    for (const s of [-1, 1]) M.box(chain(leg, T(s * 0.23, -0.42, -0.02)), 0.16, 0.86, 0.6);
    M.box(chain(leg, T(0, -1.3, -0.02)), 0.62, 1.0, 0.56);
    M.cylinder(chain(leg, T(-0.23, -0.42, 0.02), RZ(-QUARTER)), 0.17, 0.46, { seg: 12 });
    M.cylinder(chain(leg, T(0, -1.2, 0.24), RX(QUARTER)), 0.1, 0.035, { seg: 12, bevel: 0.01 });
    M.part('white', 'legs'); M.cylinder(chain(leg, T(0, -3.85, -0.02)), 0.2, 2.2, { seg: 14 });
    M.part('white', 'legs');
    M.box(chain(leg, T(0, -4.32, -0.02)), 0.6, 1.16, 0.52);
    for (const s of [-1, 1]) M.box(chain(leg, T(s * 0.2, -5.12, 0.02)), 0.15, 0.62, 0.46, { bevel: 0.05 });
    M.cylinder(chain(leg, T(-0.3, -5.26, 0.04), RZ(-QUARTER)), 0.16, 0.6, { seg: 12, bottom: true });
    // Короткие стойки с двумя фланцами между балками.
    const pin = radial(az + rad(22.5), 2.62, 9.75);
    M.part('white', 'legs');
    M.lathe(pin, [[0, 0], [0.3, 0], [0.3, 0.32], [0.17, 0.36], [0.17, 0.84], [0.3, 0.88], [0.3, 1.2], [0, 1.2]], { seg: 16, bevel: 0.03 });
    M.box(chain(pin, T(0, 0.6, -0.9)), 0.22, 0.22, 1.7);
  }
}

function ring(M) {
  for (let k = 0; k < 2; k++) {
    M.part('white', 'ring');
    M.lathe(T(0, 0, 0), [[3, 14.02], [3, 14.42], [0.8, 14.42], [0.8, 14.02]], { from: k * Math.PI + 0.004, to: (k + 1) * Math.PI - 0.004, seg: 32, sub: 3, closed: true });
  }
  for (let k = 0; k < 18; k++) { M.part('white', 'ring'); M.cylinder(radial(rad(10 + k * 20), 2.42, 14.42), 0.44, 0.42, { seg: 18 }); }
}

function shaft(M) {
  for (let i = 0; i < 11; i++) for (const s of [-1, 1]) {
    M.part('white', 'shaft');
    M.box(chain(RY((i % 2) * QUARTER), T(s * 0.5, 15.02 + i * 1.15, 0)), 0.99, 1.14, 1.99);
  }
  // Решётки в просветах между лепестками.
  for (let k = 0; k < 6; k++) for (let j = 0; j < 4; j++) {
    const f = radial(k * rad(60), 1.86, 16.4 + j * 2.7);
    M.part('white', 'shaft');
    for (const s of [-1, 1]) M.box(chain(f, RZ(s * 0.52)), 0.17, 2.7, 0.15, { bevel: 0.02 });
    M.box(chain(f, T(0, 1.32, 0)), 1.5, 0.17, 0.17, { bevel: 0.02 });
  }
}

/** Кубик 1x1 с квадратным окошком: сквозной контур плюс задняя стенка в глубине. */
function windowBrick(M, m) {
  M.prism(m, [[-0.495, -0.595], [0.495, -0.595], [0.495, 0.595], [-0.495, 0.595]], 0.99, { bevel: 0.03, holes: [[[-0.26, -0.3], [-0.26, 0.3], [0.26, 0.3], [0.26, -0.3]]] });
  M.box(chain(m, T(0, 0, -0.15)), 0.6, 0.68, 0.2, { bevel: 0.01 });
}

function hinge(M, m, width = 2) {
  const n = 5, w = width / n;
  for (let i = 0; i < n; i++) M.cylinder(chain(m, T(-width / 2 + i * w + 0.01, 0, 0), RZ(-QUARTER)), i % 2 ? 0.2 : 0.235, w - 0.02, { seg: 14, bottom: true });
}

function panels(M) {
  for (let k = 0; k < 6; k++) {
    const az = rad(30 + k * 60), f = (y) => radial(az, 2.4, y);
    for (const y of [15.04, 15.44]) { M.part('white', 'panels', { petal: k }); M.box(f(y), 1.99, 0.39, 0.99); }
    for (let row = 0; row < 3; row++) for (const s of [-1, 1]) {
      M.part('white', 'panels', { petal: k }); windowBrick(M, chain(f(16.24 + row * 1.2), T(s * 0.5, 0, 0)));
    }
    M.part('white', 'panels', { petal: k }); M.box(f(19.64), 1.99, 0.39, 0.99);
  }
}

function flare(M) {
  for (let k = 0; k < 6; k++) {
    const az = rad(30 + k * 60), tag = { petal: k };
    M.part('white', 'flare', tag); hinge(M, radial(az, 2.62, 20.02));
    const low = radial(az, 2.62, 20.22, rad(8));
    M.part('white', 'flare', tag);
    M.box(chain(low, T(0, 0.76, 0)), 1.98, 1.42, 0.24);
    for (const y of [0.28, 0.76, 1.24]) M.box(chain(low, T(0, y, 0.22)), 1.94, 0.25, 0.24, { bevel: 0.03 });
    for (const s of [-1, 1]) {
      M.part('white', 'flare', tag);
      M.prism(chain(low, T(s * 1.1, 0.8, 0.02), RY(QUARTER)), [[-0.26, -0.95], [0.26, -0.95], [0.3, -0.7], [0.18, 0], [0.3, 0.7], [0.26, 0.95], [-0.26, 0.95]], 0.17, { bevel: 0.04 });
    }
    M.part('white', 'flare', tag); hinge(M, radial(az, 2.86, 21.93));
    const up = radial(az, 2.84, 22.14, rad(18.9));
    for (const s of [-1, 1]) {
      M.part('white', 'flare', tag);
      const half = [[0.006, 0], [1, 0], [2, 4.2], [0.006, 4.2]];
      M.prism(chain(up, T(0, 0, -0.05)), s > 0 ? half : half.map(([x, y]) => [-x, y]).reverse(), 0.4, { bevel: 0.04 });
      for (const y of [2.72, 3.68]) M.stud(chain(up, T(s * 0.52, y, 0.15), RX(QUARTER)));
      M.part('white', 'flare', tag);
      M.box(chain(up, T(s * 0.5, 1.1, 0.2)), 0.98, 2.1, 0.12);
      for (const x of [0.12, 0.5, 0.88]) M.box(chain(up, T(s * x, 1.1, 0.33)), 0.19, 2.1, 0.2, { bevel: 0.03 });
    }
    M.part('white', 'flare', tag); hinge(M, radial(az, 4.12, 26.42), 2.4); hinge(M, radial(az, 4.18, 26.86), 1.6);
  }
}

function crown(M) {
  const outer = [[-0.95, 0], [0.95, 0], [0.95, 0.86], [0.31, 3.5], [-0.31, 3.5], [-0.95, 0.86]];
  const holes = [
    [[-0.63, 1.0], [-0.42, 1.96], [0.42, 1.96], [0.63, 1.0]],
    [[-0.36, 2.22], [-0.15, 3.1], [0.15, 3.1], [0.36, 2.22]],
  ];
  for (let k = 0; k < 6; k++) for (const s of [-1, 1]) {
    const m = chain(radial(rad(30 + k * 60), 4.2, 27.05, rad(22)), T(s * 0.98, 0, 0), RZ(-s * rad(3.4)));
    M.part('white', 'crown', { petal: k });
    M.prism(m, outer, 0.42, { holes, bevel: 0.035 });
    for (const x of [-0.5, 0.5]) M.stud(chain(m, T(x, 0.45, 0.21), RX(QUARTER)));
    M.cylinder(chain(m, T(0, 3.42, 0)), 0.19, 1.2, { seg: 14 });
    M.sphere(chain(m, T(0, 4.86, 0)), 0.45);
  }
}

function dish(M) {
  M.part('white', 'dish'); M.lathe(T(0, 0, 0), [[0, 27.2], [2.2, 27.2], [2.98, 27.45], [2.98, 27.62], [2.2, 27.86], [1.1, 28.05], [0, 28.05]], { seg: 48, bevel: 0.05, sub: 2 });
  for (let k = 0; k < 4; k++) { M.part('white', 'dish'); M.cylinder(chain(RY(k * QUARTER + QUARTER / 2), T(0, 28.0, 0.75)), 0.3, 1.0, { seg: 14 }); }
}

/** Шар 6,8 шипа: куб 4x4x4, на каждой грани три слоя пластин, рёбра куба закрыты планками. */
function egg(M) {
  const c = chain(T(0, 31.65, 0), RY(rad(-18)));
  M.part('yellow', 'egg', { layer: 0 }); M.box(c, 3.98, 3.98, 3.98);
  const sides = [RX(0), RY(QUARTER), RY(2 * QUARTER), RY(-QUARTER), RX(-QUARTER), RX(QUARTER)];
  sides.forEach((turn, side) => {
    const f = chain(c, turn), at = (u, v, n) => chain(f, T(u, v, n)), out = (u, v, n) => chain(f, T(u, v, n), RX(QUARTER));
    const tag = (layer) => ({ layer, side });
    for (const u of [-1, 1]) for (const v of [-1, 1]) {
      M.part('yellow', 'egg', tag(1)); M.box(at(u, v, 2.2), 1.985, 1.985, 0.39); M.stud(out(u * 1.5, v * 1.5, 2.4));
    }
    for (const s of [-1, 1]) {
      for (const t of [-0.5, 0.5]) {
        M.part('yellow', 'egg', tag(2)); M.box(at(s * 1.5, t, 2.6), 0.985, 0.985, 0.39); M.stud(out(s * 1.5, t, 2.8));
        M.part('yellow', 'egg', tag(2)); M.box(at(t, s * 1.5, 2.6), 0.985, 0.985, 0.39); M.stud(out(t, s * 1.5, 2.8));
      }
    }
    M.part('yellow', 'egg', tag(2)); M.box(at(0, 0, 2.6), 1.985, 1.985, 0.39);
    M.part('yellow', 'egg', tag(3)); M.box(at(0, 0, 3.0), 1.985, 1.985, 0.39);
    if (side === 4) M.box(at(0, 0, 3.26), 1.72, 1.72, 0.14);
    else for (const u of [-0.5, 0.5]) for (const v of [-0.5, 0.5]) M.stud(out(u, v, 3.2));
  });
  const edges = [];
  for (const a of [-1, 1]) for (const b of [-1, 1]) edges.push([a * 2.2, b * 2.2, 0, 'z'], [a * 2.2, 0, b * 2.2, 'y'], [0, a * 2.2, b * 2.2, 'x']);
  for (const [x, y, z, axis] of edges) for (const s of [-0.5, 0.5]) {
    const p = [x, y, z]; p['xyz'.indexOf(axis)] = s;
    M.part('yellow', 'egg', { layer: 1 }); M.box(chain(c, T(...p)), axis === 'x' ? 0.985 : 0.4, axis === 'y' ? 0.985 : 0.4, axis === 'z' ? 0.985 : 0.4);
  }
}

function antenna(M) {
  M.part('darkGrey', 'antenna'); M.lathe(T(0, 0, 0), [[0.52, 34.98], [0.52, 35.18], [0.34, 35.2], [0.34, 35.55], [0, 35.55]], { seg: 24 });
  M.part('darkGrey', 'antenna'); M.cylinder(T(0, 35.4, 0), 0.2, 2.35, { seg: 18, bevel: 0.05 });
}

/** Собирает всю модель. Возвращает плоские массивы вершин и список деталей с цветом, группой и центром. */
export function buildTower() {
  const M = new Mesh();
  base(M); garden(M); plaza(M); core(M); legs(M); ring(M); shaft(M); panels(M); flare(M); crown(M); dish(M); egg(M); antenna(M);
  return M.finish();
}
