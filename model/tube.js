// Тубус: диаметр 18 шипов, высота 37. Пропорции с макета упаковки заказчика (высота к ширине 2,05).
// Стенка развёрнута в UV: u идёт по окружности, лицевая сторона (u = 0,5) смотрит на +Z.
import { Mesh, T, RY } from './mesh.js';

export const TUBE = { radius: 9, height: 37, lid: 3.2 };

/** lid: 'flat' плоская крышка, 'stud' крышка с шипом, как у кубика 1x1. */
export function buildTube() {
  const M = new Mesh(), { radius: R, height: H } = TUBE, face = RY(Math.PI);
  M.part('label', 'tube'); M.lathe(face, [[R, 0.55], [R, H]], { seg: 144, sub: 14, bevel: 0, uvWrap: true });
  M.part('rim', 'tube'); M.lathe(T(0, 0, 0), [[R - 0.5, 0], [R + 0.05, 0], [R + 0.05, 0.55], [R - 0.2, 0.55]], { seg: 144, bevel: 0.12 });
  M.part('rim', 'tube'); M.lathe(T(0, 0, 0), [[R, H - 0.02], [R + 0.05, H - 0.02], [R + 0.05, H + 0.35], [R - 0.42, H + 0.35], [R - 0.42, H - 0.4]], { seg: 144, bevel: 0.1 });
  M.part('inner', 'tube'); M.lathe(T(0, 0, 0), [[R - 0.4, H - 0.36], [R - 0.4, 0.8]], { seg: 96, sub: 10, bevel: 0 });
  M.part('inner', 'tube'); M.lathe(T(0, 0, 0), [[R - 0.4, 0.8], [0, 0.8]], { seg: 64, sub: 4, bevel: 0 });
  return M.finish();
}

export function buildLid(kind = 'flat') {
  const M = new Mesh(), { radius: R, lid: L } = TUBE;
  M.part('lid', 'lid');
  M.lathe(T(0, 0, 0), [[R + 0.12, 0], [R + 0.22, 0], [R + 0.22, L], [R - 0.7, L], [R - 0.75, L - 0.16], [0, L - 0.16]], { seg: 144, bevel: 0.22, sub: 6, uvTop: R });
  M.part('lid', 'lid'); M.lathe(T(0, 0, 0), [[0, L - 0.5], [R + 0.1, L - 0.5], [R + 0.1, 0.02]], { seg: 96, bevel: 0.05 });
  if (kind === 'stud') { M.part('stud', 'lid'); M.lathe(T(0, L - 0.2, 0), [[R * 0.6, 0], [R * 0.6, R * 0.4], [0, R * 0.4]], { seg: 128, bevel: 0.42, sub: 4, uvTop: R * 0.6 }); }
  return M.finish();
}
