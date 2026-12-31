// Запуск: node --test model/shapes.test.js
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createHash } from 'node:crypto';
import { buildBird } from './bird.js';
import { KZ_CITIES, KZ_MAP, LOGO_GRID } from './grids.js';
import { buildForms, FORMS, LAYER, POOLS, ROWS, TOTAL } from './shapes.js';
import { buildTower } from './tower.js';

const forms = buildForms(), row = (f, r, i) => forms.data.subarray((((f * ROWS + r) * TOTAL) + i) * 4, (((f * ROWS + r) * TOTAL) + i) * 4 + 4);

test('рой: таблица построений полная и без NaN', () => {
  assert.equal(forms.width, TOTAL); assert.equal(forms.height, FORMS.length * ROWS); assert.equal(forms.data.length, TOTAL * FORMS.length * ROWS * 4);
  assert.ok(forms.data.every(Number.isFinite)); assert.equal(TOTAL, POOLS.reduce((s, p) => s + p.n, 0));
});

test('рой: у каждого построения повороты единичные, масштаб и цвет в пределах', () => {
  for (let f = 0; f < FORMS.length; f++) for (let i = 0; i < TOTAL; i++) {
    assert.ok(Math.abs(Math.hypot(...row(f, 1, i)) - 1) < 1e-3, `${FORMS[f]} кубик ${i}`); const [r, g, b, s] = row(f, 2, i); assert.ok([r, g, b].every((v) => v >= 0 && v <= 1.2) && s >= 0 && s < 4, `${FORMS[f]} кубик ${i}`);
  }
});

test('рой: в предметах видимые кубики не пересекаются', () => {
  const size = POOLS.flatMap((p) => Array(p.n).fill([p.w, p.d]));
  for (const name of FORMS.filter((n) => !['flight', 'storm'].includes(n))) {
    const f = FORMS.indexOf(name), used = new Map(); let n = 0;
    for (let i = 0; i < TOTAL; i++) {
      if (row(f, 2, i)[3] === 0) continue; // запасной кубик: нулевой размер, спрятан внутри фигуры до следующей сцены
      const [x, y, z] = row(f, 0, i), turned = Math.abs(row(f, 1, i)[1]) > 0.5, [w, d] = turned ? [size[i][1], size[i][0]] : size[i]; n++;
      for (let a = 0; a < w; a++) for (let b = 0; b < d; b++) { const cell = [x - (w - 1) / 2 + a, y / LAYER, z - (d - 1) / 2 + b].map((v) => v.toFixed(2)).join(); assert.ok(!used.has(cell), `${name}: кубики ${used.get(cell)} и ${i} в клетке ${cell}`); used.set(cell, i); }
    }
    assert.equal(n, forms.sizes[name], name);
  }
});

test('карта и логотип: сетки прямоугольные, города попадают в страну или на соседнюю клетку', () => {
  for (const g of [KZ_MAP, LOGO_GRID]) assert.equal(new Set(g.map((r) => r.length)).size, 1);
  const land = (x, z) => { const q = KZ_MAP[Math.round(z + (KZ_MAP.length - 1) / 2)]?.[Math.round(x + (KZ_MAP[0].length - 1) / 2)]; return q && q !== '.'; };
  for (const [name, x, z] of KZ_CITIES) assert.ok([0, 1, 2].some((r) => [0, 1, 2, 3, 4, 5, 6, 7].some((a) => land(x + Math.cos(a * Math.PI / 4) * r, z + Math.sin(a * Math.PI / 4) * r))), name);
});

test('запечённые тени подходят к геометрии', () => {
  // Отпечаток формы, для которой запечены тени. Поменяли геометрию: перепеките тени и впишите новый отпечаток из сообщения.
  const BAKED = { tower: 'e5073edbb425', bird: 'baf4f3e7145c' };
  for (const [name, m] of [['tower', buildTower()], ['bird', buildBird()]]) {
    const print = createHash('sha1').update(Buffer.from(Int32Array.from(m.position, (v) => Math.round(v * 1000)).buffer)).digest('hex').slice(0, 12), b = fs.readFileSync(new URL(`../site/data/${name}-ao.bin`, import.meta.url)), how = `${name}: node tools/studio/render.mjs ${name}_ao --out site/data`;
    assert.equal(b.readUInt32LE(0), m.owner.length, how); assert.equal(b.length, m.owner.length + 4, how); assert.equal(print, BAKED[name], how);
  }
});
