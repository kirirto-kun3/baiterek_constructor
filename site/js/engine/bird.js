// Как двигается Самрук. Каждый кадр собирает матрицы костей из поз: ждёт, смотрит на часы, ходит, пугается, бежит.
import { BONES, RIG } from '../../model/bird.js';
import { chain, mul, RX, RY, RZ, T } from '../../model/mesh.js';

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ease = (t) => { t = clamp(t); return t * t * (3 - 2 * t); };
/** Плавная ступенька: 0 вне [a, b], 1 внутри, края длиной e. */
const during = (t, a, b, e = 0.35) => ease((t - a) / e) * (1 - ease((t - b + e) / e));
const S = (x, y, z) => [x, 0, 0, 0, 0, y, 0, 0, 0, 0, z, 0];
const LOOP = 11;

export class Bird {
  constructor() { this.matrices = new Float32Array(16 * 16); this.look = [0, 0]; this.gaze = [0, 0]; this.gazeUntil = 0; this.jumpAt = -9; this.x = 0; this.facing = 0; }
  /** Посетитель ткнул в птицу. */
  startle(time) { if (time - this.jumpAt > 0.9) this.jumpAt = time; }
  /** Взгляд следует за курсором, пока он двигается. x, y в -1..1 относительно птицы. */
  watch(x, y, time) { this.gaze = [clamp(x, -1, 1), clamp(y, -1, 1)]; this.gazeUntil = time + 1.6; }

  pose(time, dt, { run = 0, place = [0, 0, 0], yaw = 0, scale = 1, drop = 0 } = {}) {
    const t = time % LOOP, calm = 1 - run, j = time - this.jumpAt, jump = j < 0.75 ? j / 0.75 : 1, air = jump < 1 ? Math.sin(Math.PI * jump) : 0;
    // Дела по кругу: притопывает, глядит на часы, ходит туда-сюда, дрожит.
    const clock = during(t, 2.4, 4.7) * calm, walk = during(t, 5.0, 8.4, 0.3) * calm, shiver = during(t, 8.6, 10.6) * calm, tapping = calm * (1 - walk) * (1 - air);
    const span = walk ? Math.sin(((t - 5.0) / 3.4) * Math.PI * 2) : 0, goal = span * 3.4 * calm, vx = (goal - this.x) / Math.max(dt, 1e-3); this.x += (goal - this.x) * Math.min(1, dt * 7);
    const wantFace = walk * clamp(vx * 0.3, -1, 1) * 1.05; this.facing += (wantFace - this.facing) * Math.min(1, dt * 8);
    const free = time > this.gazeUntil, glance = free ? [Math.sin(time * 1.7) * 0.55 * (1 - clock) + 0.62 * clock, 0.1 + 0.25 * Math.sin(time * 0.9) - 0.75 * clock] : this.gaze, k = Math.min(1, dt * (free ? 7 : 12));
    this.look[0] += (glance[0] - this.look[0]) * k; this.look[1] += (glance[1] - this.look[1]) * k;
    const [lx, ly] = this.look, step = time * (run ? 19 : 11), swing = Math.sin(step), tap = Math.max(0, Math.sin(time * 13)) * tapping * (1 - clock * 0.4), shake = shiver * Math.sin(time * 46) * 0.035;
    const blink = Math.max(ease(1 - Math.abs(((time * 0.43) % 1) - 0.5) / 0.045), ease(1 - Math.abs(((time * 0.43 + 0.09) % 1) - 0.5) / 0.04)), wide = Math.max(air, shiver * 0.5);
    const squash = jump < 1 ? 1 + 0.16 * Math.sin(Math.PI * 2 * jump) : 1 + 0.018 * Math.sin(time * 5) * calm + run * 0.05 * Math.sin(step * 2), wide2 = 1 / Math.sqrt(squash);

    const b = {
      body: chain(T(this.x + shake * 4, air * 5.2 + walk * Math.abs(swing) * 0.35 + run * Math.abs(swing) * 0.9, 0), RY(this.facing + shake), RX(run * 0.33 + walk * 0.06), RZ(walk * swing * 0.06 + run * swing * 0.05), S(wide2, squash, wide2)),
      head: chain(RY(lx * 0.42 - this.facing * 0.55), RX(-ly * 0.26 + clock * 0.12 - run * 0.22 + tap * 0.03), RZ(-lx * 0.08 + clock * 0.16 + shake)),
      pupilL: chain(RY(lx * 0.62 - 0.06), RX(-ly * 0.55)), pupilR: chain(RY(lx * 0.62 + 0.06), RX(-ly * 0.55)),
      lidL: RX(-0.62 + blink * 1.5 - wide * 0.35 + clock * 0.32), lidR: RX(-0.62 + blink * 1.5 - wide * 0.35 + clock * 0.32),
      browL: chain(T(0, wide * 0.55 + tap * 0.08, 0), RZ(-0.34 - shiver * 0.12 + run * 0.62)), browR: chain(T(0, wide * 0.55 + tap * 0.08, 0), RZ(0.34 + shiver * 0.12 - run * 0.62)),
      jaw: RX(air * 0.5 + shiver * (0.12 + 0.12 * Math.sin(time * 40)) + run * 0.3),
      wingL: chain(RY(clock * -0.5), RX(-clock * 1.75 - air * 0.4 + walk * swing * 0.5 + run * -0.9), RZ(0.12 + air * 1.9 + clock * -0.42 + shiver * 0.1 + tap * 0.03)),
      wingR: chain(RX(walk * -swing * 0.5 + run * (0.9 + swing * 0.7)), RZ(-0.12 - air * 1.9 - shiver * 0.1 - clock * 0.25)),
      legL: RX((walk * 0.75 + run * 1.35) * swing - air * 0.5 - (run * 0.33)), legR: RX(-(walk * 0.75 + run * 1.35) * swing - air * 0.5 - (run * 0.33)),
      footL: RX(walk * Math.max(0, swing) * 0.5 + run * 0.5 * Math.max(0, swing) + air * 0.7), footR: RX(-tap * 0.62 + walk * Math.max(0, -swing) * 0.5 + run * 0.5 * Math.max(0, -swing) + air * 0.7),
      papers: chain(RX(0.9), RY(0.5), S(run, run, run)),
    };
    const root = chain(T(place[0], place[1] + drop, place[2]), RY(yaw), S(scale, scale, scale)), world = {};
    for (const name of BONES) { const r = RIG[name]; world[name] = mul(mul(r.parent ? world[r.parent] : root, T(...r.at)), b[name]); const m = world[name], o = BONES.indexOf(name) * 16; this.matrices.set([m[0], m[4], m[8], 0, m[1], m[5], m[9], 0, m[2], m[6], m[10], 0, m[3], m[7], m[11], 1], o); }
    return this.matrices;
  }
}
