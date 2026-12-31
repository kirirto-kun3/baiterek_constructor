// Свет сцены: одна студия на сайт и на рендер кадров. Источники заданы софтбоксами на бесконечности.

export const V3 = {
  sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
  dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  norm: (a) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l); },
};
export const hexToLinear = (hex) => [1, 3, 5].map((i) => { const c = parseInt(hex.slice(i, i + 2), 16) / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; });
/** Направление по азимуту (от +Z к +X) и высоте, в градусах. */
export const azel = (az, el) => { const a = (az * Math.PI) / 180, e = (el * Math.PI) / 180; return [Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)]; };
/** Равномерные направления по сфере. */
export const fib = (n) => Array.from({ length: n }, (_, i) => { const y = 1 - (2 * (i + 0.5)) / n, r = Math.sqrt(1 - y * y), a = i * 2.399963229728653; return [Math.cos(a) * r, y, Math.sin(a) * r]; });

/** Свет предметной съёмки: рисующий софтбокс, заполнение, контровой и верх. bounce: цвет фона, который подсвечивает низ. */
export function studioLight({ bounce = [0.55, 0.54, 0.52], key = 1, side = -1, ambient = 1 } = {}) {
  return {
    sky: [0.62, 0.64, 0.68].map((v) => v * ambient), horizon: [0.5, 0.5, 0.5].map((v) => v * ambient), ground: bounce,
    boxes: [
      { dir: azel(38 * side, 42), size: [0.62, 0.9], soft: 0.35, color: [1, 0.985, 0.96], power: 7.5 * key },
      { dir: azel(-78 * side, 18), size: [0.55, 1.1], soft: 0.5, color: [0.95, 0.98, 1], power: 1.7 },
      { dir: azel(-150 * side, 38), size: [0.35, 0.9], soft: 0.4, color: [1, 1, 1], power: 3.6 },
      { dir: azel(0, 88), size: [0.8, 0.8], soft: 0.6, color: [1, 1, 1], power: 1.5 },
    ],
  };
}

const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export function boxFrame(b) { const d = V3.norm(b.dir), u = V3.norm(V3.cross(Math.abs(d[1]) > 0.98 ? [0, 0, 1] : [0, 1, 0], d)), v = V3.cross(d, u); return { d, u, v }; }
export const withFrames = (env) => ({ ...env, boxes: env.boxes.map((b) => ({ ...b, f: boxFrame(b) })) });

/** Насколько направление w попадает в софтбокс b (0..1). */
export function boxMask(b, w) {
  const k = V3.dot(w, b.f.d); if (k <= 0.02) return 0;
  const x = Math.abs(V3.dot(w, b.f.u) / k), y = Math.abs(V3.dot(w, b.f.v) / k);
  return (1 - smooth(b.size[0] * (1 - b.soft), b.size[0], x)) * (1 - smooth(b.size[1] * (1 - b.soft), b.size[1], y));
}
/** Яркость окружения в направлении w. env должен пройти через withFrames. */
export function envAt(env, w) {
  const t = w[1], c = [0, 0, 0];
  for (let i = 0; i < 3; i++) c[i] = t > 0 ? env.horizon[i] + (env.sky[i] - env.horizon[i]) * Math.sqrt(t) : env.horizon[i] + (env.ground[i] - env.horizon[i]) * Math.min(1, Math.sqrt(-t) * 1.6);
  for (const b of env.boxes) { const m = boxMask(b, w); if (m) for (let i = 0; i < 3; i++) c[i] += b.color[i] * b.power * m; }
  return c;
}

/** Сферические гармоники второго порядка для освещённости: 9 коэффициентов, уже свёрнуты с косинусом. */
function sh9(radiance, n = 4000) {
  const A = [Math.PI, (2 * Math.PI) / 3, Math.PI / 4], out = Array.from({ length: 9 }, () => [0, 0, 0]), w = (4 * Math.PI) / n;
  for (const d of fib(n)) {
    const [x, y, z] = d, L = radiance(d), Y = [0.282095, 0.488603 * y, 0.488603 * z, 0.488603 * x, 1.092548 * x * y, 1.092548 * y * z, 0.315392 * (3 * z * z - 1), 1.092548 * x * z, 0.546274 * (x * x - y * y)];
    Y.forEach((v, k) => { for (let i = 0; i < 3; i++) out[k][i] += L[i] * v * w; });
  }
  const K = [0.282095, 0.488603, 0.488603, 0.488603, 1.092548, 1.092548, 0.315392, 1.092548, 0.546274], band = [0, 1, 1, 1, 2, 2, 2, 2, 2];
  return out.map((c, k) => c.map((v) => v * A[band[k]] * K[k]));
}

/**
 * Свет для реального времени. Рисующий софтбокс вынесен в направленный источник с тенью, остальное сложено в гармоники.
 * Отражение от фона лежит отдельно (ground), потому что его цвет меняется от сцены к сцене.
 */
export function realtimeLight(white = 1.2) {
  const env = withFrames(studioLight({ bounce: [0, 0, 0] })), key = env.boxes[0], rest = { ...env, boxes: env.boxes.slice(1) };
  const base = sh9((d) => envAt(rest, d)), ground = sh9((d) => { const v = d[1] < 0 ? Math.min(1, Math.sqrt(-d[1]) * 1.6) : 0; return [v, v, v]; }).map((c) => c[0]);
  const n = key.f.d, dirs = fib(6000), w = (4 * Math.PI) / dirs.length; let irradiance = 0, total = 0;
  const full = withFrames(studioLight());
  for (const d of dirs) { const c = V3.dot(n, d); if (c > 0) { irradiance += boxMask(key, d) * key.power * c * w; const l = envAt(full, d); total += (c * (l[0] + l[1] + l[2]) * w) / 3; } }
  return { env, key: { dir: n, color: key.color.map((c) => c * irradiance) }, base, ground, exposure: white / (total / Math.PI) };
}
