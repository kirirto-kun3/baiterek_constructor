// Строит всю геометрию в фоне, чтобы интро не дёргалось. Возвращает готовые к загрузке буферы.
import { buildTower, GROUPS, PLASTIC } from '../model/tower.js';
import { buildBird, buildMini } from '../model/bird.js';
import { buildForms, COLORS, POOLS, LAYER } from '../model/shapes.js';
import { addBrick } from '../model/bricks.js';
import { hexToLinear } from '../model/light.js';
import { Mesh, I } from '../model/mesh.js';

const noise = (i, k) => { const s = Math.sin(i * 127.1 + k * 311.7 + 74.7) * 43758.5453; return s - Math.floor(s); };
const bytes = (normal) => { const n = normal.length / 3, o = new Int8Array(n * 4); for (let i = 0; i < n; i++) for (let a = 0; a < 3; a++) o[i * 4 + a] = Math.round(normal[i * 3 + a] * 127); return o; };
const paint = (hex) => hexToLinear(hex).map((v) => Math.round(Math.sqrt(v) * 255));
const compact = (m) => (m.owner.length < 65536 ? new Uint16Array(m.index) : m.index);

// Порядок сборки: сначала группа, внутри неё снизу вверх и по кругу, чтобы детали вставали спиралью.
const SHARE = { base: 0.07, garden: 0.09, plaza: 0.08, core: 0.1, legs: 0.13, ring: 0.05, shaft: 0.07, panels: 0.1, flare: 0.1, crown: 0.08, dish: 0.02, egg: 0.09, antenna: 0.02 };
function tower() {
  const m = buildTower(), n = m.parts.length, table = new Float32Array(n * 3 * 4); let from = 0;
  for (const g of GROUPS) {
    const list = m.parts.map((p, i) => ({ p, i })).filter((q) => q.p.group === g), y0 = Math.min(...list.map((q) => q.p.center[1])), y1 = Math.max(...list.map((q) => q.p.center[1]));
    for (const { p, i } of list) { const turn = (Math.atan2(p.center[0], p.center[2]) / (2 * Math.PI) + 1) % 1, k = y1 - y0 > 0.5 ? 0.68 * ((p.center[1] - y0) / (y1 - y0)) + 0.32 * turn : turn;
      table.set([...p.center, from + SHARE[g] * k], i * 4); const t = 0.965 + 0.05 * noise(i, 9); table.set([...hexToLinear(PLASTIC[p.color]).map((v) => v * t), Math.max(1, ...p.max.map((v, a) => v - p.min[a]))], (n + i) * 4); table.set([0, 1, 2, 3].map((k2) => noise(i, k2)), (2 * n + i) * 4); }
    from += SHARE[g];
  }
  return { position: m.position, normal: bytes(m.normal), owner: m.owner, index: m.index, table, parts: n };
}
function solid(m, colorOf) {
  const col = new Uint8Array(m.owner.length * 4), parts = m.parts.map((p) => paint(colorOf(p))); for (let i = 0; i < m.owner.length; i++) col.set([...parts[m.owner[i]], 255], i * 4);
  return { position: m.position, normal: bytes(m.normal), color: col, index: compact(m), bone: new Uint8Array(Array.from(m.owner, (o) => m.parts[o].bone || 0)) };
}
const look = (p) => (p.color === 'black' ? '#1b0305' : COLORS[p.color]);
const bricks = POOLS.map(({ w, d }) => { const M = new Mesh(); addBrick(M, I, w, d, LAYER, 'x'); const m = M.finish(); return { position: m.position, normal: bytes(m.normal), index: compact(m) }; });

const out = { tower: tower(), bird: solid(buildBird(), look), mini: solid(buildMini(), look), bricks, forms: buildForms() };
const list = []; (function walk(v) { if (ArrayBuffer.isView(v)) list.push(v.buffer); else if (v && typeof v === 'object') Object.values(v).forEach(walk); })(out);
postMessage(out, [...new Set(list)]);
