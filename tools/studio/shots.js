// Кадры студии. Каждый кадр: функция, которая рисует картинку в холст рендера.
import { buildTower, PLASTIC } from '../../model/tower.js';
import { azel, hexToLinear, studioLight } from '../../model/light.js';
import { exploded, builtUpTo, swarm } from './poses.js';
import { buildTube, buildLid, TUBE } from '../../model/tube.js';
import { Mesh, chain, T, RX, RY, RZ, rad } from '../../model/mesh.js';
import { LABELS, lidArt } from './labels.js';
import { addBrick, buildFlight, buildPlate } from '../../model/bricks.js';
import { fieldRows } from '../../brandbook/ornament.js';
import { BONES, buildBird, RIG } from '../../model/bird.js';
import { COLORS } from '../../model/shapes.js';

const plastic = (p) => ({ color: hexToLinear(PLASTIC[p.color]), rough: 0.3, metal: 0 });
const tower = buildTower();

export const orbit = (target, az, el, dist) => { const d = azel(az, el); return { eye: target.map((v, i) => v + d[i] * dist), target }; };

const product = async (r, { scale, samples }, { w, h, az, el, dist = 78, fov = 32, target = [0, 18.4, 0], light = {}, transform, extra = [], ...rest }) => {
  const s = r.upload([{ data: tower, material: plastic, transform }, ...extra]); r.bakeAO(s, 320);
  await r.photo(s, { width: Math.round(w * scale), height: Math.round(h * scale), env: studioLight(light), samples, camera: { ...orbit(target, az, el, dist), fov }, ...rest });
};

/** Рисунок-инструкция: те же ракурсы, но плоский тон и контур. */
const drawing = async (r, { scale }, { w, h, az, el, dist = 120, fov = 22, target = [0, 18.4, 0], transform, colors = {}, ...rest }) => {
  const s = r.upload([{ data: tower, transform, material: (p) => ({ color: hexToLinear(colors[p.color] || PLASTIC[p.color]) }) }]);
  await r.line(s, { width: Math.round(w * scale), height: Math.round(h * scale), camera: { ...orbit(target, az, el, dist), fov }, thin: 1.6 * scale, thick: 3.4 * scale, ...rest });
};

// Отделка тубуса по вариантам. lid: форма крышки, art: цвет логотипа на ней.
const FINISH = {
  fire: { rim: { color: hexToLinear('#ffd21c'), rough: 0.32 }, inner: { color: hexToLinear('#8c0506'), rough: 0.7 }, lid: { color: hexToLinear('#ffd21c'), rough: 0.3 }, kind: 'flat', art: '#c90809' },
  heritage: { rim: { color: hexToLinear('#d9a441'), rough: 0.3, metal: 1 }, inner: { color: hexToLinear('#0a2f20'), rough: 0.7 }, lid: { color: hexToLinear('#d9a441'), rough: 0.34, metal: 1 }, kind: 'flat', art: '#a87a26' },
  manual: { rim: { color: hexToLinear('#f4f2ec'), rough: 0.4 }, inner: { color: hexToLinear('#d9d6cc'), rough: 0.7 }, lid: { color: hexToLinear('#ffc814'), rough: 0.28 }, kind: 'stud', art: '#e8ac00' },
};
const tubeData = buildTube(), closed = T(0, TUBE.height - TUBE.lid + 0.62, 0);

/** Тубусы в кадре. items: [{variant, x, z, turn, lid: 'on' | матрица | null}]. В одном кадре один вариант (одна текстура). */
const tubes = async (r, { scale, samples }, { variant, items, w, h, az = 0, el = 9, dist = 150, fov = 22, target = [0, 19.5, 0], light = {}, extra = [], ...rest }) => {
  const F = FINISH[variant], { color, foil } = await LABELS[variant](), lid = buildLid(F.kind), textures = [r.texture(color), r.texture(await lidArt(F.art, F.kind === 'stud' ? 0.74 : 0.56)), foil && r.texture(foil)];
  const mat = (p) => (p.color === 'label' ? { color: [0.5, 0.5, 0.5], rough: 0.46, tex: 1, foil: !!foil } : p.color === 'lid' ? { ...F.lid, tex: F.kind === 'flat' ? 2 : 0 } : p.color === 'stud' ? { ...F.lid, tex: 2 } : F[p.color]);
  const list = items.flatMap((it) => { const base = chain(T(it.x || 0, 0, it.z || 0), RY(rad(it.turn || 0)), it.tilt || T(0, 0, 0)); return [{ data: tubeData, material: mat, transform: () => base }, ...(it.lid === null ? [] : [{ data: lid, material: mat, transform: () => (Array.isArray(it.lid) ? it.lid : chain(base, closed)) }])]; });
  const s = r.upload([...list, ...extra]); r.bakeAO(s, 260);
  await r.photo(s, { width: Math.round(w * scale), height: Math.round(h * scale), env: studioLight(light), samples, camera: { ...orbit(target, az, el, dist), fov }, textures, white: 1.08, ...rest });
};
// Крышка стоит на ребре и опирается на тубус, логотип смотрит на зрителя.
const leaning = (x, z, turn = 0, tilt = 70) => chain(T(x, 9.22 * Math.sin(rad(tilt)) + 1.6 * Math.cos(rad(tilt)), z), RY(rad(turn)), RX(rad(tilt)), T(0, -1.6, 0));

/** Одна деталь крупно: камера сама подстраивается под габарит. */
const single = (pick, { w = 700, h = 700, az = 32, el = 24, turn } = {}) => async (r, { scale }) => {
  let k = -1; const s = r.upload([{ data: tower, material: plastic, transform: (p, i) => (pick(p, i, () => ++k) ? turn || null : [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]) }]);
  await r.line(s, { width: Math.round(w * scale), height: Math.round(h * scale), camera: { ...orbit(s.center, az, el, 120), fov: (2 * Math.atan((s.radius - 0.3) / 120) * 180) / Math.PI }, thin: 2.2 * scale, thick: 5 * scale });
};
/** Рисунок-инструкция из произвольных деталей: paint выдаёт цвет по имени. */
const sketch = async (r, { scale }, { items, paint, w, h, az = 34, el = 26, target, dist = 160, fov, ...rest }) => {
  const s = r.upload(items.map((it) => ({ ...it, material: (p) => ({ color: hexToLinear(paint(p.color)) }) })));
  await r.line(s, { width: Math.round(w * scale), height: Math.round(h * scale), camera: { ...orbit(target || s.center, az, el, dist), fov: fov || (2 * Math.atan((s.radius - 0.35) / dist) * 180) / Math.PI }, thin: 2.2 * scale, thick: 5 * scale, ...rest });
};
const brick = (w, d, h) => { const M = new Mesh(); addBrick(M, T(0, 0, 0), w, d, h, 'x'); return M.finish(); };
const swatch = (hex) => (r, o) => sketch(r, o, { items: [{ data: brick(2, 4, 1.2) }], paint: () => hex, w: 620, h: 620, az: 52, el: 30 });
const first = (group, n = 1) => (p, i, count) => p.group === group && count() < n;
const goldPlastic = (p) => (p.color === 'gold' ? { color: hexToLinear('#d9a441'), rough: 0.3, metal: 1 } : { color: hexToLinear('#0f4a31'), rough: 0.36 });
const PAIR = { w: 1300, h: 2050, az: 32, el: 16, dist: 150, fov: 16.2, target: [0, 18.2, 0] };
// Разворот под текст слева: картинка занимает всю страницу 1920x1080, поэтому тени не обрезаются.
const SPREAD = { w: 2400, h: 1350, el: 12, dist: 330, fov: 8.7, fade: 0.1 };
const STEP = { w: 1000, h: 1700, az: 32, el: 18, dist: 150, fov: 18.4, target: [0, 17.6, 0] };
const pieces = (p) => ['yellow', 'green', 'blue'].includes(p.color) || p.group === 'crown' || p.group === 'panels' || p.group === 'flare';

/** Птица в спокойной позе: кости стоят в точках крепления. */
const bird = buildBird(), socket = (name) => { const r = RIG[name], p = r.parent ? socket(r.parent) : [0, 0, 0]; return p.map((v, i) => v + r.at[i]); };
const birdPose = (p) => { const n = BONES[p.bone]; return n === 'papers' ? [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] : chain(T(...socket(n)), n.startsWith('lid') ? RX(-0.6) : T(0, 0, 0)); };
const birdPlastic = (p) => ({ color: hexToLinear(p.color === 'black' ? '#1b0305' : COLORS[p.color]), rough: 0.3 });

export const SHOTS = {
  async bird_ao(r, { post }) {
    const s = r.upload([{ data: bird, material: birdPlastic, transform: birdPose }]), ao = r.bakeAO(s, 900, false), out = new Uint8Array(4 + ao.length);
    new DataView(out.buffer).setUint32(0, ao.length, true); ao.forEach((v, i) => { out[4 + i] = Math.round(Math.min(1, v) * 255); });
    await post('/save?name=bird-ao.bin', out); return { skip: true };
  },
  bird: async (r, { scale, samples }) => {
    const s = r.upload([{ data: bird, material: birdPlastic, transform: birdPose }]); r.bakeAO(s, 300);
    await r.photo(s, { width: Math.round(1000 * scale), height: Math.round(1100 * scale), env: studioLight({ bounce: [0.9, 0.75, 0.2] }), samples, camera: { ...orbit([0, 7.4, 0], 24, 8, 80), fov: 17 } });
  },
  // Запечённые тени для сайта: по байту на вершину башни. Файл: node tools/studio/render.mjs tower_ao --out site/data
  async tower_ao(r, { post }) {
    const s = r.upload([{ data: tower, material: plastic }]), ao = r.bakeAO(s, 900, false), out = new Uint8Array(4 + ao.length);
    new DataView(out.buffer).setUint32(0, ao.length, true); ao.forEach((v, i) => { out[4 + i] = Math.round(Math.min(1, v) * 255); });
    await post('/save?name=tower-ao.bin', out); return { skip: true };
  },
  // Огонь: башня снизу вверх, кубики летят вдоль наклона логотипа.
  fire_hero: async (r, { scale, samples }) => {
    const s = r.upload([{ data: tower, material: plastic }, { data: buildFlight({ count: 60, seed: 5, spread: [4, 46], length: 60, avoid: 9.6, skip: [[-38, -3, -6, 13], [12, 48, -8, 11], [0, 36, 34, 46], [-36, -20, 34, 46]] }), material: plastic }]); r.bakeAO(s, 260);
    await r.photo(s, { width: Math.round(2900 * scale), height: Math.round(1750 * scale), env: studioLight({ bounce: [0.66, 0.36, 0.3] }), samples, ground: false, camera: { ...orbit([0, 19.2, 0], -24, 3, 110), fov: 24.69 } });
  },
  fire_bricks: async (r, { scale, samples }) => {
    const s = r.upload([{ data: buildFlight({ count: 30, seed: 11, spread: [0, 17], length: 50, scale: [1.3, 2.8] }), material: plastic }]); r.bakeAO(s, 200);
    await r.photo(s, { width: Math.round(1300 * scale), height: Math.round(1700 * scale), env: studioLight({ bounce: [0.85, 0.45, 0.16] }), samples, ground: false, camera: { ...orbit([0, 19, 0], 0, 4, 110), fov: 22 } });
  },
  fire_low: (r, o) => product(r, o, { w: 1200, h: 1900, az: -30, el: -14, dist: 66, fov: 36, target: [0, 20.5, 0], ground: false, light: { bounce: [0.66, 0.36, 0.3] } }),
  // Наследие: как экспонат, один рисующий свет сбоку, фон почти не подсвечивает.
  heritage_tower: (r, o) => product(r, o, { w: 1300, h: 2050, az: 0, el: 7, dist: 150, fov: 15.8, target: [0, 18.2, 0], white: 1.0, light: { side: 1, bounce: [0.1, 0.16, 0.12], ambient: 0.35 } }),
  heritage_plate: async (r, { scale, samples }) => {
    const s = r.upload([{ data: buildPlate(fieldRows(100, 78)), material: goldPlastic }]); r.bakeAO(s, 160);
    await r.photo(s, { width: Math.round(1920 * scale), height: Math.round(1080 * scale), env: studioLight({ side: 1, bounce: [0.1, 0.16, 0.12], ambient: 0.6 }), samples, ground: false, white: 1.1, foil: 1.1, camera: { ...orbit([0, 0, 0], -22, 42, 66), fov: 24 } });
  },
  heritage_crown: (r, o) => product(r, o, { w: 1900, h: 1500, az: 30, el: 24, dist: 90, fov: 15, target: [0, 29.6, 0], white: 1.0, ground: false, light: { side: 1, bounce: [0.1, 0.16, 0.12], ambient: 0.35 } }),
  cut_tower: (r, o) => product(r, o, { w: 1300, h: 2050, az: -24, el: 10, dist: 150, fov: 15.6, target: [0, 18.4, 0], ground: false }),
  tube_fire: (r, o) => tubes(r, o, { variant: 'fire', w: 1100, h: 1700, items: [{ turn: -8 }] }),
  tube_heritage: (r, o) => tubes(r, o, { variant: 'heritage', w: 1100, h: 1700, items: [{ turn: -8 }] }),
  tube_manual: (r, o) => tubes(r, o, { variant: 'manual', w: 1100, h: 1700, items: [{ turn: -8 }] }),
  // Группы для страниц «Упаковка».
  group_fire: (r, o) => tubes(r, o, { variant: 'fire', ...SPREAD, target: [-5, 17.6, 0], items: [{ x: -13, z: 0, turn: 6 }, { x: 9.5, z: -7, turn: 172, lid: leaning(25.5, 3.2, 20) }] }),
  group_heritage: (r, o) => tubes(r, o, { variant: 'heritage', ...SPREAD, target: [-12, 17.6, 0], foil: 0.75, items: [{ x: -1, z: -2, turn: -2, lid: leaning(-20.5, 6.4, -30) }, { x: 21, z: -8, turn: 4 }] }),
  group_manual: (r, o) => tubes(r, o, { variant: 'manual', ...SPREAD, el: 26, fov: 9.4, target: [-6, 19, 0], items: [{ x: -11, z: 4, turn: 14 }, { x: 14, z: -8, turn: 168 }] }),
  line_exploded: (r, o) => drawing(r, o, { w: 1500, h: 2900, az: 32, el: 18, dist: 200, fov: 21.5, target: [0, 30.6, 0], transform: exploded(1) }),
  // Инструкция: один ракурс дважды, чертёж и готовая вещь. На странице половины совмещаются.
  manual_line: (r, o) => drawing(r, o, { ...PAIR }),
  manual_photo: (r, o) => product(r, o, { ...PAIR, ground: false, light: { bounce: [0.42, 0.62, 0.72] } }),
  manual_top: (r, o) => drawing(r, o, { w: 1500, h: 1500, az: 45, el: 89.4, dist: 200, fov: 6.2, target: [0, 0, 0] }),
  brick_sky: swatch('#19A7DA'), brick_white: swatch('#FBFAF6'), brick_yellow: swatch('#FFC814'), brick_ink: swatch('#2B4152'), brick_green: swatch('#07872F'), brick_sand: swatch('#DFC78F'), brick_grey: swatch('#A3A8AE'),
  line_tube: (r, o) => sketch(r, o, { w: 1000, h: 1400, az: 30, el: 20, target: [0, 28, 0], dist: 260, fov: 14.6, thin: 1.8, thick: 4.2,
    paint: (c) => ({ label: '#FBFAF6', rim: '#FBFAF6', inner: '#C9C5B8', lid: '#FFC814', stud: '#FFC814' })[c] || PLASTIC[c],
    items: [{ data: tubeData }, { data: buildLid('stud'), transform: () => T(0, 50, 0) }, { data: buildFlight({ count: 7, seed: 21, spread: [0, 5], length: 7, depth: [-3, 3], center: [0, 42.5, 0], slant: rad(90), scale: [1.1, 1.6] }) }] }),
  sign_stud: async (r, { scale, samples }) => {
    const F = FINISH.manual, s = r.upload([{ data: buildLid('stud'), material: (p) => ({ ...F.lid, tex: p.color === 'stud' ? 2 : 0 }) }]); r.bakeAO(s, 260);
    await r.photo(s, { width: Math.round(1100 * scale), height: Math.round(1100 * scale), env: studioLight({ bounce: [0.3, 0.5, 0.6] }), samples, ground: false, white: 1.1, camera: { ...orbit([0, 2.6, 0], 0, 56, 120), fov: 9.8 }, textures: [null, r.texture(await lidArt('#c98f00', 0.76))] });
  },
  part_arm: single(first('crown'), { az: 40, el: 12 }),
  part_egg: single((p) => p.group === 'egg', { az: 24, el: 22 }),
  part_tree: single(first('garden', 14), { az: 32, el: 20 }),
  part_leg: single(first('legs', 4), { az: 40, el: 10 }),
  part_window: single(first('panels', 8), { az: 52, el: 20 }),
  line_step1: (r, o) => drawing(r, o, { ...STEP, transform: builtUpTo('plaza') }),
  line_step2: (r, o) => drawing(r, o, { ...STEP, transform: builtUpTo('legs') }),
  line_step3: (r, o) => drawing(r, o, { ...STEP, transform: builtUpTo('panels') }),
  line_step4: (r, o) => drawing(r, o, { ...STEP, transform: builtUpTo('crown') }),
  line_step5: (r, o) => drawing(r, o, { ...STEP, transform: builtUpTo('antenna') }),
  line_tower: (r, o) => drawing(r, o, { w: 1200, h: 2000, az: 32, el: 18, dist: 150, fov: 18, target: [0, 18, 0] }),
  tower_a: (r, o) => product(r, o, { w: 1100, h: 1500, az: 32, el: 16 }),
  tower_low: (r, o) => product(r, o, { w: 1100, h: 1500, az: -24, el: 3, target: [0, 18.8, 0] }),
  tower_top: (r, o) => product(r, o, { w: 1400, h: 1400, az: 20, el: 62, dist: 82, fov: 30, target: [0, 18, 0] }),

  // Сверка с фото: та же камера, что у снимка заказчика «спереди».
  async check_front(r, { scale, samples }) {
    const s = r.upload([{ data: tower, material: plastic }]); r.bakeAO(s, 256);
    const pitch = (17.51 * Math.PI) / 180, eye = [0.03, 35.25, 52.85];
    await r.photo(s, { width: Math.round(1086 * scale), height: Math.round(1448 * scale), env: studioLight(), samples,  camera: { eye, target: [eye[0], eye[1] - Math.sin(pitch), eye[2] - Math.cos(pitch)], focal: 1844, refHeight: 1448 } });
  },
};
