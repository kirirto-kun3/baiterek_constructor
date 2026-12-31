// Следит за частотой кадров и решает, с какой чёткостью рисовать 3D. Чистая логика, проверяется тестами.

/**
 * Возвращает функцию: ей дают длину кадра в секундах, она отвечает новой чёткостью (0.5..1) или null, если менять нечего.
 * Если после двух снижений остаётся ровно 30 кадров, частоту держит сам телефон (режим энергосбережения):
 * чёткость ни при чём, возвращаем её и больше не трогаем.
 */
export function pacer({ size = 45, limit = 21, min = 0.5 } = {}) {
  let sum = 0, n = 0, slow = 0, quality = 1, fixed = false; const seen = [];
  return (dt) => {
    if (fixed || dt > 0.2) return null;
    sum += dt; if (++n < size) return null;
    const ms = (sum / n) * 1000; sum = 0; n = 0; slow = ms > limit ? slow + 1 : Math.max(0, slow - 1);
    if (slow < 2) return null;
    slow = 0; seen.push(ms);
    if (seen.length === 3 && seen.every((v) => Math.abs(v - 1000 / 30) < 1.6)) { fixed = true; return (quality = 1); }
    if (quality <= min) return null;
    return (quality = Math.max(min, quality * 0.8));
  };
}
