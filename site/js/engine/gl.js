// Тонкая обёртка над WebGL2: программы, буферы, матрицы. Ничего лишнего.
import { V3 } from '../../model/light.js';

export function createGL(canvas) {
  const gl = canvas.getContext('webgl2', { alpha: true, antialias: true, premultipliedAlpha: true, powerPreference: 'high-performance' });
  if (!gl) return null;
  const parallel = gl.getExtension('KHR_parallel_shader_compile');
  const pending = [];

  function program(vs, fs) {
    const p = gl.createProgram(), parts = [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].map(([type, src]) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(p, s); return s; });
    gl.linkProgram(p);
    const cache = new Map(), pr = { p, parts, u: (n) => { if (!cache.has(n)) cache.set(n, gl.getUniformLocation(p, n)); return cache.get(n); } };
    pending.push(pr); return pr;
  }
  /** Ждёт компиляцию шейдеров, не подвешивая интро. */
  async function ready() {
    for (const { p, parts } of pending) {
      while (parallel && !gl.isContextLost() && !gl.getProgramParameter(p, parallel.COMPLETION_STATUS_KHR)) await new Promise((r) => setTimeout(r, 8));
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error('Шейдер: ' + (parts.map((s) => gl.getShaderInfoLog(s)).filter(Boolean).join('\n') || gl.getProgramInfoLog(p)));
    }
    pending.length = 0;
  }
  /** attrs: [{loc, data, size, type, norm, div}] */
  function mesh(attrs, index) {
    const vao = gl.createVertexArray(), buffers = {}; gl.bindVertexArray(vao);
    for (const a of attrs) { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, a.data, a.dynamic ? gl.DYNAMIC_DRAW : gl.STATIC_DRAW); gl.enableVertexAttribArray(a.loc); gl.vertexAttribPointer(a.loc, a.size, a.type || gl.FLOAT, !!a.norm, a.stride || 0, 0); if (a.div) gl.vertexAttribDivisor(a.loc, a.div); buffers[a.loc] = b; }
    const ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, index, gl.STATIC_DRAW); gl.bindVertexArray(null);
    return { vao, n: index.length, type: index instanceof Uint32Array ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT, buffers };
  }
  function floatTexture(w, h, data) {
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA32F, w, h); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, w, h, gl.RGBA, gl.FLOAT, data);
    for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.NEAREST);
    return t;
  }
  function shadowMap(size) {
    const tex = gl.createTexture(), fbo = gl.createFramebuffer(); gl.bindTexture(gl.TEXTURE_2D, tex); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, size, size);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, tex, 0); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE);
    const ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE; gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    return ok ? { tex, fbo, size } : null;
  }
  return { gl, program, ready, mesh, floatTexture, shadowMap };
}

export function mat4mul(a, b, o = new Float32Array(16)) { for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; }
function view(eye, target) {
  const z = V3.norm(V3.sub(eye, target)), x = V3.norm(V3.cross(Math.abs(z[1]) > 0.999 ? [0, 0, -1] : [0, 1, 0], z)), y = V3.cross(z, x);
  return { m: new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -V3.dot(x, eye), -V3.dot(y, eye), -V3.dot(z, eye), 1]), x, y, z };
}
/** Камера. sx, sy сдвигают картинку в долях экрана, не меняя перспективу. */
export function camera({ eye, target, fov, aspect, sx = 0, sy = 0, near = 2, far = 420 }) {
  const v = view(eye, target), f = 1 / Math.tan((fov * Math.PI) / 360);
  const p = new Float32Array([f / aspect, 0, 0, 0, 0, f, 0, 0, -sx, -sy, (far + near) / (near - far), -1, 0, 0, (2 * far * near) / (near - far), 0]);
  return { eye, vp: mat4mul(p, v.m), right: v.x, up: v.y, back: v.z, f, aspect, sx, sy };
}
/** Луч из камеры через точку экрана (nx, ny в -1..1). */
export function ray(cam, nx, ny) {
  const a = ((nx - cam.sx) * cam.aspect) / cam.f, b = (ny - cam.sy) / cam.f;
  return { o: cam.eye, d: V3.norm([0, 1, 2].map((i) => cam.right[i] * a + cam.up[i] * b - cam.back[i])) };
}
export function lightMatrix(dir, center, R) {
  const v = view(center.map((c, i) => c + dir[i] * R * 2), center);
  return mat4mul(new Float32Array([1 / R, 0, 0, 0, 0, 1 / R, 0, 0, 0, 0, -1 / (R * 1.3), 0, 0, 0, -2 / 1.3, 1]), v.m);
}
