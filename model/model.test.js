// Запуск: node --test model/model.test.js
import test from 'node:test';
import assert from 'node:assert/strict';
import { buildTower, GROUPS, PLASTIC } from './tower.js';
import { buildLid, buildTube, TUBE } from './tube.js';
import { buildFlight } from './bricks.js';
import { triangulate } from './mesh.js';
import { bandRows, fieldRows, HORN } from '../brandbook/ornament.js';

/** Сколько треугольников смотрит внутрь (геометрическая нормаль против вершинных) и сколько нулевой площади. */
function defects(m) {
  let flipped = 0, empty = 0;
  const at = (arr, k) => arr.subarray(k * 3, k * 3 + 3);
  for (let i = 0; i < m.index.length; i += 3) {
    const [a, b, c] = m.index.subarray(i, i + 3), A = at(m.position, a), B = at(m.position, b), C = at(m.position, c);
    const u = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], w = [C[0] - A[0], C[1] - A[1], C[2] - A[2]];
    const n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
    if (Math.hypot(...n) < 1e-9) { empty++; continue; }
    const s = [0, 1, 2].map((k) => at(m.normal, a)[k] + at(m.normal, b)[k] + at(m.normal, c)[k]);
    if (n[0] * s[0] + n[1] * s[1] + n[2] * s[2] < 0) flipped++;
  }
  return { flipped, empty };
}
const box = (m) => [0, 1, 2].map((a) => [Math.min(...m.parts.map((p) => p.min[a])), Math.max(...m.parts.map((p) => p.max[a]))]);

test('башня: размеры как на фото изделия', () => {
  const m = buildTower(), [, y] = box(m), base = m.parts.filter((p) => p.group === 'base');
  assert.ok(Math.abs(y[0]) < 1e-3 && Math.abs(y[1] - 37.75) < 0.05, `высота ${y}`);
  assert.ok(Math.abs(Math.max(...base.map((p) => p.max[0])) - 7) < 0.02, 'площадка 14 шипов');
  const egg = m.parts.filter((p) => p.group === 'egg'), top = Math.max(...egg.map((p) => p.max[1])), low = Math.min(...egg.map((p) => p.min[1]));
  assert.ok(top - low > 6.6 && top - low < 6.95, `шар ${top - low}`);
});

test('башня: состав узлов и цвета', () => {
  const m = buildTower(), petals = new Set(m.parts.filter((p) => p.group === 'panels').map((p) => p.petal));
  assert.equal(m.parts.filter((p) => p.group === 'crown').length, 12);
  assert.equal(petals.size, 6);
  assert.deepEqual([...new Set(m.parts.map((p) => p.group))].sort(), [...GROUPS].sort());
  assert.ok(m.parts.every((p) => PLASTIC[p.color]));
});

test('геометрия без брака: нет NaN, вывернутых и пустых треугольников', () => {
  for (const [name, m] of [['башня', buildTower()], ['тубус', buildTube()], ['крышка', buildLid('stud')], ['полёт', buildFlight({ count: 12 })]]) {
    assert.ok(m.position.every(Number.isFinite) && m.normal.every(Number.isFinite), name);
    assert.deepEqual(defects(m), { flipped: 0, empty: 0 }, name);
    assert.ok(m.owner.length < 65536 * 2 && m.index.every((i) => i < m.owner.length), name);
  }
});

test('тубус: этикетка размечена один раз по окружности и по высоте', () => {
  const m = buildTube(), us = [], vs = [];
  for (let i = 0; i < m.uv.length; i += 2) if (m.uv[i] >= 0) { us.push(m.uv[i]); vs.push(m.uv[i + 1]); }
  assert.deepEqual([Math.min(...us), Math.max(...us), Math.min(...vs), Math.max(...vs)], [0, 1, 0, 1]);
  assert.ok(TUBE.height / (TUBE.radius * 2) > 2);
});

test('триангуляция сохраняет площадь фигуры с отверстием', () => {
  const area = (t) => Math.abs((t[1][0] - t[0][0]) * (t[2][1] - t[0][1]) - (t[1][1] - t[0][1]) * (t[2][0] - t[0][0])) / 2;
  const tris = triangulate([[0, 0], [4, 0], [4, 4], [0, 4]], [[[1, 1], [1, 3], [3, 3], [3, 1]]]);
  assert.ok(Math.abs(tris.reduce((s, t) => s + area(t), 0) - 12) < 1e-9);
});

test('орнамент: мотив симметричен, строки равной длины, пояс замыкается', () => {
  for (const r of HORN) assert.equal(r, [...r].reverse().join(''));
  for (const rows of [bandRows(8), fieldRows(40, 30)]) assert.equal(new Set(rows.map((r) => r.length)).size, 1);
  assert.equal(bandRows(8)[0].length, 8 * (HORN[0].length + 1));
});
