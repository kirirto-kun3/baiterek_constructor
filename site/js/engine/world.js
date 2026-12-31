// Мир сайта: башня, рой кубиков, птица, карта с маленькими башнями. Получает состояние кадра и рисует его.
import { realtimeLight } from '../../model/light.js';
import { FORMS, POOLS } from '../../model/shapes.js';
import { createGL, camera, lightMatrix, ray } from './gl.js';
import { Bird } from './bird.js';
import { BIRD_VS, DEPTH_FS, FLOOR_VS, floorFS, MINI_VS, plasticFS, SWARM_VS, TOWER_VS } from './shaders.js';

const SLOPE = (18.62 * Math.PI) / 180;
const MINI_MAX = 48;

export class World {
  static create(canvas, { lite = false } = {}) { const g = createGL(canvas); return g ? new World(canvas, g, lite) : null; }

  constructor(canvas, g, lite) {
    this.canvas = canvas; this.g = g; this.lite = lite; this.quality = 1; this.bird = new Bird(); this.time = 0; this.lost = false; this.minis = []; this.miniData = new Float32Array(MINI_MAX * 4);
    const rad = lite ? 1 : 2, fs = plasticFS(rad);
    this.programs = { tower: g.program(TOWER_VS, fs), swarm: g.program(SWARM_VS, fs), bird: g.program(BIRD_VS, fs), mini: g.program(MINI_VS, fs), floor: g.program(FLOOR_VS, floorFS(rad)) };
    this.depth = { tower: g.program(TOWER_VS, DEPTH_FS), swarm: g.program(SWARM_VS, DEPTH_FS), bird: g.program(BIRD_VS, DEPTH_FS), mini: g.program(MINI_VS, DEPTH_FS) };
    this.light = realtimeLight(1.32); this.shadow = g.shadowMap(lite ? 1024 : 1536) || g.shadowMap(1024);
    canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.lost = true; });
  }

  /** Загружает геометрию из воркера и тени. Ждёт шейдеры. */
  async load(data, ao) {
    const { g } = this, { gl } = g, B = gl.BYTE, U8 = gl.UNSIGNED_BYTE, nor = (d) => ({ loc: 1, data: d, size: 3, type: B, norm: true, stride: 4 });
    const shade = (n, buf) => { const v = buf && new DataView(buf).getUint32(0, true) === n ? new Uint8Array(buf, 4) : null; return v || new Uint8Array(n).fill(235); };
    const t = data.tower, n = t.owner.length; this.parts = t.parts;
    this.tower = g.mesh([{ loc: 0, data: t.position, size: 3 }, nor(t.normal), { loc: 2, data: t.owner, size: 1, type: gl.UNSIGNED_SHORT }, { loc: 3, data: shade(n, ao.tower), size: 1, type: U8, norm: true }], t.index); this.table = g.floatTexture(t.parts, 3, t.table);
    const b = data.bird, dark = shade(b.bone.length, ao.bird); for (let i = 0; i < b.bone.length; i++) b.color[i * 4 + 3] = dark[i];
    this.birdMesh = g.mesh([{ loc: 0, data: b.position, size: 3 }, nor(b.normal), { loc: 2, data: b.bone, size: 1, type: U8 }, { loc: 3, data: b.color, size: 4, type: U8, norm: true }], b.index);
    this.mini = g.mesh([{ loc: 0, data: data.mini.position, size: 3 }, nor(data.mini.normal), { loc: 3, data: data.mini.color, size: 4, type: U8, norm: true }, { loc: 4, data: this.miniData, size: 4, div: 1, dynamic: true }], data.mini.index);
    this.bricks = data.bricks.map((m) => g.mesh([{ loc: 0, data: m.position, size: 3 }, nor(m.normal)], m.index)); this.forms = g.floatTexture(data.forms.width, data.forms.height, data.forms.data);
    this.empty = gl.createVertexArray(); await g.ready(); this.loaded = true;
  }

  resize(w, h, dpr) { this.w = w; this.h = h; this.dpr = dpr; const k = dpr * this.quality, W = Math.max(1, Math.round(w * k)), H = Math.max(1, Math.round(h * k)); if (this.canvas.width !== W || this.canvas.height !== H) { this.canvas.width = W; this.canvas.height = H; } }

  /** Ставит башенку на карту. from: задержка появления в секундах. */
  addMini(x, z, y = 1.2, from = 0) { if (this.minis.length >= MINI_MAX) this.minis.splice(12, 1); this.minis.push({ x, y, z, born: this.time + from }); }

  /** Точка на плоскости карты под курсором, в координатах фигуры. */
  pickMap(nx, ny) {
    if (!this.cam || !this.last) return null; const r = ray(this.cam, nx, ny), s = this.last.swarm, y = s.pos[1] + 1.2, k = (y - r.o[1]) / r.d[1]; if (!(k > 0)) return null;
    const X = r.o[0] + r.d[0] * k - s.pos[0], Z = r.o[2] + r.d[2] * k - s.pos[2], c = Math.cos(s.yaw), q = Math.sin(s.yaw); return [X * c - Z * q, X * q + Z * c];
  }

  /** Где на экране точка мира (-1..1 по обеим осям). */
  project([x, y, z]) { const m = this.cam?.vp; if (!m) return [0, 0]; const w = m[3] * x + m[7] * y + m[11] * z + m[15]; return [(m[0] * x + m[4] * y + m[8] * z + m[12]) / w, (m[1] * x + m[5] * y + m[9] * z + m[13]) / w]; }

  /**
   * st: { cam: {az, el, dist, y, fov, sx, sy}, ground: [r,g,b], tower: {on, build, radial, yaw}, swarm: {on, a, b, mix, flow, yaw, pos, spread},
   *       bird: {on, run, yaw, place, scale, drop}, map: 0..1, floor: 0..1, hover: {x, y, k}, quiet: [[x0,y0,x1,y1] x3] }
   */
  render(st, dt) {
    if (!this.loaded || this.lost) return; const { gl } = this.g; this.time += dt; this.last = st;
    const a = (st.cam.az * Math.PI) / 180, e = (st.cam.el * Math.PI) / 180, target = [0, st.cam.y, 0], eye = [Math.sin(a) * Math.cos(e) * st.cam.dist, st.cam.y + Math.sin(e) * st.cam.dist, Math.cos(a) * Math.cos(e) * st.cam.dist];
    const cam = (this.cam = camera({ eye, target, fov: st.cam.fov, aspect: this.w / this.h, sx: st.cam.sx, sy: st.cam.sy, near: Math.max(1, st.cam.dist - 70), far: st.cam.dist + 110 }));
    const c = Math.cos(SLOPE), s = Math.sin(SLOPE), slant = cam.right.map((v, i) => v * s + cam.up[i] * c), side = cam.right.map((v, i) => v * c - cam.up[i] * s), fwd = cam.back;
    const pr = st.hover && st.hover.k > 0.002 ? ray(cam, st.hover.x, st.hover.y) : null, R = st.tower.on ? 27 : st.radius || 19, focus = st.tower.on ? [0, 18.5, 0] : [0, R > 25 ? 2 : 8, 0];
    const lvp = lightMatrix(this.light.key.dir, focus, R), bones = st.bird.on ? this.bird.pose(this.time, dt, st.bird) : null;

    const yawed = (v, y) => [v[0] * Math.cos(y) - v[2] * Math.sin(y), v[1], v[0] * Math.sin(y) + v[2] * Math.cos(y)];
    const draw = (set, vp) => {
      if (st.tower.on && st.tower.build > 0.0005) {
        const p = set.tower, y = st.tower.yaw; gl.useProgram(p.p); gl.uniformMatrix4fv(p.u('uVP'), false, vp); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.table); gl.uniform1i(p.u('uParts'), 1);
        gl.uniform1f(p.u('uBuild'), st.tower.build); gl.uniform1f(p.u('uSpan'), st.tower.span || 0.16); gl.uniform1f(p.u('uRadial'), st.tower.radial); gl.uniform1f(p.u('uScale'), 1); gl.uniform2f(p.u('uYaw'), Math.cos(y), Math.sin(y)); gl.uniform3f(p.u('uPos'), 0, 0, 0);
        gl.uniform3fv(p.u('uSlant'), yawed(slant, y)); gl.uniform3fv(p.u('uSide'), yawed(side, y)); gl.uniform3fv(p.u('uFwd'), yawed(fwd, y)); gl.uniform1f(p.u('uHover'), pr ? st.hover.k : 0); gl.uniform3fv(p.u('uPO'), pr ? yawed(pr.o, y) : [0, 0, 999]); gl.uniform3fv(p.u('uPD'), pr ? yawed(pr.d, y) : [0, 0, 1]);
        if (set === this.programs) this.lit(p, cam, st, lvp); gl.bindVertexArray(this.tower.vao); gl.drawElements(gl.TRIANGLES, this.tower.n, this.tower.type, 0);
      }
      if (st.swarm.on) {
        const p = set.swarm, w = st.swarm, k = w.spread || 1; gl.useProgram(p.p); gl.uniformMatrix4fv(p.u('uVP'), false, vp); gl.uniformMatrix4fv(p.u('uCamVP'), false, cam.vp); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.forms); gl.uniform1i(p.u('uForm'), 1);
        gl.uniform1i(p.u('uA'), w.a); gl.uniform1i(p.u('uB'), w.b); gl.uniform1f(p.u('uMix'), w.mix); gl.uniform1f(p.u('uSpan'), 0.75); gl.uniform1f(p.u('uDense'), w.dense ?? 1); gl.uniform1f(p.u('uFlow'), w.flow); gl.uniform1f(p.u('uTime'), this.time); gl.uniform1f(p.u('uStream'), 74 * k); gl.uniform2f(p.u('uYaw'), Math.cos(w.yaw), Math.sin(w.yaw)); gl.uniform3fv(p.u('uPos'), w.pos);
        gl.uniform3fv(p.u('uSlant'), slant); gl.uniform3fv(p.u('uSide'), side.map((v) => v * k)); gl.uniform3fv(p.u('uFwd'), fwd.map((v) => v * k)); gl.uniform3f(p.u('uFc'), 0, st.cam.y, 0); gl.uniform1f(p.u('uHover'), pr ? st.hover.k : 0); gl.uniform3fv(p.u('uPO'), pr ? pr.o : [0, 0, 999]); gl.uniform3fv(p.u('uPD'), pr ? pr.d : [0, 0, 1]);
        gl.uniform4fv(p.u('uQuiet'), st.quiet || NO_QUIET); if (set === this.programs) this.lit(p, cam, st, lvp);
        let off = 0; this.bricks.forEach((m, i) => { gl.uniform1i(p.u('uOff'), off); gl.bindVertexArray(m.vao); gl.drawElementsInstanced(gl.TRIANGLES, m.n, m.type, 0, POOLS[i].n); off += POOLS[i].n; });
      }
      if (bones) { const p = set.bird; gl.useProgram(p.p); gl.uniformMatrix4fv(p.u('uVP'), false, vp); gl.uniformMatrix4fv(p.u('uBones'), false, bones); if (set === this.programs) this.lit(p, cam, st, lvp); gl.bindVertexArray(this.birdMesh.vao); gl.drawElements(gl.TRIANGLES, this.birdMesh.n, this.birdMesh.type, 0); }
      if (st.map > 0.01 && this.minis.length) { const p = set.mini; gl.useProgram(p.p); gl.uniformMatrix4fv(p.u('uVP'), false, vp); gl.uniform2f(p.u('uYaw'), Math.cos(st.swarm.yaw), Math.sin(st.swarm.yaw)); gl.uniform3fv(p.u('uPos'), st.swarm.pos); if (set === this.programs) this.lit(p, cam, st, lvp); gl.bindVertexArray(this.mini.vao); gl.drawElementsInstanced(gl.TRIANGLES, this.mini.n, this.mini.type, 0, this.minis.length); }
    };
    if (st.map > 0.01 && this.minis.length) { this.minis.forEach((m, i) => { const t = Math.max(0, this.time - m.born), g = t < 0.7 ? 1 - Math.exp(-7 * t) * Math.cos(15 * t) : 1; this.miniData.set([m.x, m.y + Math.max(0, 1 - t * 4) * 6, m.z, 0.52 * g * Math.min(1, st.map)], i * 4); }); gl.bindBuffer(gl.ARRAY_BUFFER, this.mini.buffers[4]); gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.miniData); }

    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(true); gl.enable(gl.CULL_FACE); gl.disable(gl.BLEND);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.shadow.fbo); gl.viewport(0, 0, this.shadow.size, this.shadow.size); gl.clear(gl.DEPTH_BUFFER_BIT); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.6, 3); draw(this.depth, lvp); gl.disable(gl.POLYGON_OFFSET_FILL);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, this.canvas.width, this.canvas.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    if (st.floor > 0.01) { const p = this.programs.floor; gl.useProgram(p.p); gl.uniformMatrix4fv(p.u('uVP'), false, cam.vp); gl.uniform4f(p.u('uRect'), 0, st.floorY || 0, 0, st.floorR || 24); gl.uniform1f(p.u('uDark'), 0.5 * st.floor); this.lit(p, cam, st, lvp); gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.disable(gl.CULL_FACE); gl.bindVertexArray(this.empty); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.depthMask(true); gl.disable(gl.BLEND); gl.enable(gl.CULL_FACE); }
    draw(this.programs, cam.vp);
  }

  /** Свет, общий для всех программ. Постоянная часть заливается один раз. */
  lit(p, cam, st, lvp) {
    const { gl } = this.g, L = this.light;
    if (!p.lit) {
      p.lit = true; gl.uniform3fv(p.u('uKeyDir'), L.key.dir); gl.uniform3fv(p.u('uKeyCol'), L.key.color); gl.uniform3fv(p.u('uSH'), L.base.flat()); gl.uniform1fv(p.u('uSG'), L.ground); gl.uniform1f(p.u('uExp'), L.exposure); gl.uniform1f(p.u('uTexel'), 1 / this.shadow.size); gl.uniform1i(p.u('uShadow'), 0);
      const box = L.env.boxes; gl.uniform3fv(p.u('uBd'), box.flatMap((b) => b.f.d)); gl.uniform3fv(p.u('uBu'), box.flatMap((b) => b.f.u)); gl.uniform3fv(p.u('uBv'), box.flatMap((b) => b.f.v)); gl.uniform3fv(p.u('uBc'), box.flatMap((b) => b.color.map((c) => c * b.power))); gl.uniform4fv(p.u('uBs'), box.flatMap((b) => [b.size[0], b.size[1], b.soft, 0]));
    }
    gl.uniform3fv(p.u('uCam'), cam.eye); gl.uniform3fv(p.u('uGround'), st.ground); gl.uniformMatrix4fv(p.u('uLVP'), false, lvp); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.shadow.tex);
  }
}
const NO_QUIET = new Float32Array(12).fill(9);
export const form = (name) => FORMS.indexOf(name);
