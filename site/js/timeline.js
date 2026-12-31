// Лента сайта: сцены по порядку, их длина в экранах и цвета. Чистые функции, проверяются тестами.

/** Длина среза между сценами, в экранах. */
export const WIPE = 0.72;
/**
 * len: сколько экранов длится сцена. stripes: три полосы, которые бегут впереди среза этой сцены.
 * form: фигура роя. nav: какой пункт меню подсвечен.
 */
export const SCENES = [
  { id: 'top', len: 1.1, theme: 'red', form: 'flight', stripes: [] },
  { id: 'build', len: 5.6, theme: 'cherry', form: 'storm', stripes: ['cream', 'orange', 'dark'] },
  { id: 'tourist', len: 1.5, theme: 'yellow', form: 'suitcase', stripes: ['cream', 'orange', 'red'], nav: 'about' },
  { id: 'parent', len: 1.5, theme: 'red', form: 'family', stripes: ['cherry', 'orange', 'dark'], nav: 'about' },
  { id: 'collector', len: 1.5, theme: 'cream', form: 'shelf', stripes: ['yellow', 'orange', 'cherry'], nav: 'about' },
  { id: 'corporate', len: 1.5, theme: 'orange', form: 'gift', stripes: ['yellow', 'red', 'cherry'], nav: 'about' },
  { id: 'mission', len: 2.6, theme: 'cherry', form: 'flight', stripes: ['cream', 'yellow', 'red'], nav: 'about' },
  { id: 'community', len: 1.9, theme: 'orange', form: 'map', stripes: ['cream', 'yellow', 'red'], nav: 'community' },
  { id: 'buy', len: 1.8, theme: 'yellow', form: 'flight', stripes: ['cream', 'red', 'cherry'], nav: 'buy' },
  { id: 'partners', len: 4.3, theme: 'cream', form: 'shop', stripes: ['cherry', 'orange', 'red'], nav: 'partners' },
  { id: 'contacts', len: 0.2, theme: 'red', form: 'logo', stripes: ['yellow', 'orange', 'cherry'], nav: 'contacts' },
];
/** Фигуры в сцене «Партнёрам», по одной на строку списка. */
export const KINDS = ['shop', 'bed', 'plane', 'balloon', 'cart', 'museum', 'shanyrak'];

let at = 0;
for (const s of SCENES) { s.start = at; at += s.len; }
/** Насколько можно пролистать, в экранах. */
export const LENGTH = at;
/** Разделы меню ведут на начало своей сцены; у «О компании» это первая причина. */
export const ANCHORS = { about: 'tourist', ...Object.fromEntries(SCENES.map((s) => [s.id, s.id])) };

export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const ease = (t) => { const x = clamp(t); return x * x * (3 - 2 * x); };

/** Где мы на ленте: номер сцены, её прогресс p (0..1 до начала среза) и прогресс среза w к следующей. */
export function locate(T) {
  const t = clamp(T, 0, LENGTH); let i = SCENES.length - 1; while (i > 0 && t < SCENES[i].start) i--;
  const s = SCENES[i], next = SCENES[i + 1], local = t - s.start;
  if (!next) return { i, p: clamp(local / s.len), w: 0 };
  const hold = s.len - WIPE; return { i, p: clamp(local / hold), w: clamp((local - hold) / WIPE) };
}
/** Куда прокрутить, чтобы оказаться в сцене: чуть дальше начала, где она уже раскрыта. */
export const anchorAt = (hash) => { const s = SCENES.find((x) => x.id === ANCHORS[hash]); return s ? s.start + Math.min(0.02, s.len * 0.1) : null; };

/** Значение на ломаной [[p, ...числа], ...] с плавными переходами между точками. */
export function track(points, p) {
  if (p <= points[0][0]) return points[0].slice(1); const last = points[points.length - 1]; if (p >= last[0]) return last.slice(1);
  let k = 0; while (p > points[k + 1][0]) k++; const a = points[k], b = points[k + 1], t = ease((p - a[0]) / (b[0] - a[0])); return a.slice(1).map((v, j) => lerp(v, b[j + 1], t));
}

/** Срез под углом букв: x нижней точки фронта в пикселях для прогресса w. lead: ширина полос впереди. */
export const frontX = (w, width, rise, lead) => lerp(width + lead + 4, -rise - 4, lerp(w, ease(w), 0.5));
