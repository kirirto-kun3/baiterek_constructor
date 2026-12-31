// Студийный рендер на чистом WebGL2: копит сотни кадров с одним источником света каждый.
// Сумма даёт мягкий свет софтбоксов, честные тени и сглаживание. Только для статичных кадров, на сайт не идёт.

import { V3, envAt, fib, hexToLinear, withFrames } from '../../model/light.js';

function mat4mul(a, b) { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k]; o[c * 4 + r] = s; } return o; }
function lookAt(eye, target, up) {
  const z = V3.norm(V3.sub(eye, target)), x = V3.norm(V3.cross(up, z)), y = V3.cross(z, x);
  return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -V3.dot(x, eye), -V3.dot(y, eye), -V3.dot(z, eye), 1]);
}
const VS = `#version 300 es
precision highp float;
layout(location=0) in vec3 aPos; layout(location=1) in vec3 aNor; layout(location=2) in vec3 aCol; layout(location=3) in vec4 aMat; layout(location=4) in vec2 aUv; layout(location=5) in float aAo; layout(location=6) in float aId;
uniform mat4 uVP; out vec3 vPos,vNor,vCol; out vec4 vMat; out vec2 vUv; out float vAo; flat out float vId;
void main(){ vPos=aPos; vNor=aNor; vCol=aCol; vMat=aMat; vUv=aUv; vAo=aAo; vId=aId; gl_Position=uVP*vec4(aPos,1.); }`;
const FS_DEPTH = `#version 300 es
precision highp float; void main(){}`;
const ENV_GLSL = `
uniform vec3 uSky,uHor,uGnd; uniform int uNb; uniform vec3 uBd[8],uBu[8],uBv[8],uBc[8]; uniform vec4 uBs[8];
vec3 env(vec3 w){ float t=w.y; vec3 c= t>0.? mix(uHor,uSky,sqrt(t)) : mix(uHor,uGnd,min(1.,sqrt(-t)*1.6));
 for(int i=0;i<uNb;i++){ float k=dot(w,uBd[i]); if(k<=.02) continue; float x=abs(dot(w,uBu[i])/k), y=abs(dot(w,uBv[i])/k);
  c+=uBc[i]*(1.-smoothstep(uBs[i].x*(1.-uBs[i].z),uBs[i].x,x))*(1.-smoothstep(uBs[i].y*(1.-uBs[i].z),uBs[i].y,y)); } return c; }`;
const FS_MAIN = `#version 300 es
precision highp float; precision highp sampler2DShadow;
in vec3 vPos,vNor,vCol; in vec4 vMat; in vec2 vUv; in float vAo; flat in float vId;
uniform vec3 uCam,uL,uLc; uniform mat4 uLVP; uniform sampler2DShadow uShadow; uniform sampler2D uTex0,uTex1,uTex2; uniform float uFrame,uGround,uBias,uFoil;
layout(location=0) out vec4 o0; layout(location=1) out vec4 o1;
${ENV_GLSL}
float hash(vec3 p){ p=fract(p*.1031); p+=dot(p,p.zyx+31.32); return fract((p.x+p.y)*p.z); }
void main(){
 vec3 N=normalize(vNor), V=normalize(uCam-vPos); if(dot(N,V)<0.) N=normalize(N-V*dot(N,V)*1.01);
 float nl=max(dot(N,uL),0.); vec4 q=uLVP*vec4(vPos+N*.03,1.); q.xyz=q.xyz*.5+.5;
 bool off=any(lessThan(q.xy,vec2(0.)))||any(greaterThan(q.xy,vec2(1.)));
 float vis= nl>0.? (off?1.:texture(uShadow,vec3(q.xy,min(q.z-uBias,.99999)))) : 0.;
 if(uGround>.5){ float e=dot(uLc,vec3(.3333))*nl; o0=vec4(0.); o1=vec4(e*vis,e,1.,1.); return; }
 vec3 alb=vCol; float rough=vMat.x, metal=vMat.y;
 if(vMat.z>.5 && vUv.x>=0.){ vec4 t= vMat.z<1.5? texture(uTex0,vUv) : vMat.z<2.5? texture(uTex1,vUv) : texture(uTex2,vUv); vec3 tl=pow(t.rgb,vec3(2.2)); alb=mix(alb,tl,t.a); if(vMat.w>.5){ float k=texture(uTex2,vUv).r; metal=mix(metal,1.,k); rough=mix(rough,.3,k); } }
 float ao=vAo; vec3 bounce=mix(vec3(dot(alb,vec3(.33))),alb,.55)*(1.-ao)*.7; vec3 multi=1./(1.-bounce);
 vec3 dif=alb*(1.-metal)/3.14159*uLc*nl*vis*multi;
 float r1=hash(vec3(gl_FragCoord.xy,uFrame)), r2=hash(vec3(gl_FragCoord.yx+17.3,uFrame+91.7));
 float a=rough*rough; float ph=6.28318*r1, ct=sqrt((1.-r2)/(1.+(a*a-1.)*r2)), st=sqrt(max(0.,1.-ct*ct));
 vec3 up=abs(N.y)<.99?vec3(0,1,0):vec3(1,0,0), tx=normalize(cross(up,N)), ty=cross(N,tx);
 vec3 H=normalize(tx*cos(ph)*st+ty*sin(ph)*st+N*ct), R=reflect(-V,H);
 vec3 f0=mix(vec3(.045),alb,metal); vec3 F=f0+(1.-f0)*pow(1.-max(dot(V,H),0.),5.);
 float hor=smoothstep(-.05,.25,dot(R,N)); vec3 spec=env(R)*F*hor*mix(1.,ao*ao,.85*(1.-metal*.4))*(1.+metal*uFoil);
 o0=vec4(dif+spec,1.); o1=vec4(0.);
}`;
const VS_AO = `#version 300 es
precision highp float; precision highp sampler2DShadow;
layout(location=0) in vec3 aPos; layout(location=1) in vec3 aNor;
uniform mat4 uLVP; uniform vec3 uL; uniform sampler2DShadow uShadow; uniform vec2 uGrid; uniform float uFloor; flat out vec2 vA;
void main(){ int id=gl_VertexID; float nl=max(dot(aNor,uL),0.); vec4 q=uLVP*vec4(aPos+aNor*.045,1.); q.xyz=q.xyz*.5+.5;
 float vis= nl>0.? texture(uShadow,vec3(q.xy,q.z-.0012)) : 0.; if(uFloor>.5 && uL.y<0.) vis=0.;
 vA=vec2(nl*vis,nl); vec2 c=(vec2(float(id%int(uGrid.x)),float(id/int(uGrid.x)))+.5)/uGrid; gl_Position=vec4(c*2.-1.,0.,1.); gl_PointSize=1.; }`;
const FS_AO = `#version 300 es
precision highp float; flat in vec2 vA; out vec4 o; void main(){ o=vec4(vA,0.,1.); }`;
const VS_QUAD = `#version 300 es
void main(){ vec2 p=vec2(gl_VertexID==1?3.:-1., gl_VertexID==2?3.:-1.); gl_Position=vec4(p,0.,1.); }`;
const FS_OUT = `#version 300 es
precision highp float; uniform sampler2D uA,uB; uniform float uN,uExp,uShadowK,uFade; uniform vec3 uShadowC; out vec4 o;
vec3 neutral(vec3 c){ float s=.8-.04, d=.15; float x=min(c.r,min(c.g,c.b)); float of= x<.08? x-6.25*x*x : .04; c-=of; float p=max(c.r,max(c.g,c.b)); if(p<s) return c; float e=1.-s; float np=1.-e*e/(p+e-s); c*=np/p; float g=1.-1./(d*(p-np)+1.); return mix(c,vec3(np),g); }
void main(){ ivec2 p=ivec2(gl_FragCoord.xy); vec4 a=texelFetch(uA,p,0), b=texelFetch(uB,p,0); float cov=a.a/uN; vec3 c= a.a>0.? a.rgb/a.a : vec3(0.);
 c=neutral(c*uExp); c=mix(c*12.92, 1.055*pow(max(c,1e-5),vec3(1./2.4))-.055, step(.0031308,c));
 float sh= b.g>0.? (1.-b.r/b.g)*uShadowK*(b.b/uN)/max(1.-cov,1e-3) : 0.; vec2 e=gl_FragCoord.xy/vec2(textureSize(uA,0)); e=min(e,1.-e); sh=clamp(sh,0.,1.)*smoothstep(0.,uFade,e.x)*smoothstep(0.,uFade,e.y); float al=cov+(1.-cov)*sh; vec3 pm=c*cov+uShadowC*sh*(1.-cov); o=vec4(al>0.?pm/al:vec3(0.),al); }`;
const FS_LINE_G = `#version 300 es
precision highp float; in vec3 vPos,vNor,vCol; in vec4 vMat; in vec2 vUv; in float vAo; flat in float vId; uniform vec3 uCam; uniform vec3 uTone; uniform vec3 uTL;
layout(location=0) out vec4 o0; layout(location=1) out vec4 o1;
void main(){ vec3 N=normalize(vNor); float t= .5+.5*dot(N,normalize(uTL)); float k=mix(uTone.x,uTone.y,smoothstep(.25,.55,t)); k=mix(k,uTone.z,smoothstep(.72,.86,t)); o0=vec4(vCol*k,1.); o1=vec4(N*.5+.5, vId+1.+ .0); o1.xyz+=0.; }`;
const FS_LINE = `#version 300 es
precision highp float; uniform sampler2D uA,uB; uniform float uThin,uThick; uniform vec3 uInk; out vec4 o;
void main(){ ivec2 p=ivec2(gl_FragCoord.xy), sz=textureSize(uA,0); vec4 a=texelFetch(uA,p,0), b=texelFetch(uB,p,0); float thin=0., thick=0.;
 for(int i=0;i<16;i++){ float an=float(i)*.392699; vec2 d=vec2(cos(an),sin(an)); ivec2 q=clamp(p+ivec2(round(d*uThick)),ivec2(0),sz-1); if((texelFetch(uA,q,0).a>.5)!=(a.a>.5)) thick=1.;
  q=clamp(p+ivec2(round(d*uThin)),ivec2(0),sz-1); vec4 c=texelFetch(uB,q,0); if(a.a>.5 && texelFetch(uA,q,0).a>.5){ if(abs(c.w-b.w)>.5) thin=1.; else if(dot(c.xyz*2.-1.,b.xyz*2.-1.)<.55) thin=max(thin,.8); } }
 float e=max(thin,thick); vec3 col=mix(a.rgb,uInk,e); float al=max(a.a,thick); o=vec4(col*al,al); }`;
const FS_LINE_OUT = `#version 300 es
precision highp float; uniform sampler2D uA; uniform float uN; out vec4 o; void main(){ vec4 a=texelFetch(uA,ivec2(gl_FragCoord.xy),0)/uN; vec3 c=a.a>0.?a.rgb/a.a:vec3(0.); o=vec4(pow(c,vec3(1./2.2)),a.a); }`;

export function createRenderer(canvas) {
  const gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: false, preserveDrawingBuffer: true, antialias: false });
  if (!gl) throw new Error('WebGL2 недоступен');
  for (const e of ['EXT_color_buffer_float', 'EXT_float_blend']) if (!gl.getExtension(e)) throw new Error('нет расширения ' + e);
  const compile = (vs, fs) => {
    const p = gl.createProgram();
    for (const [t, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
      const s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) + '\n' + src.split('\n').map((l, i) => i + 1 + ': ' + l).join('\n').slice(0, 3000));
      gl.attachShader(p, s);
    }
    gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const cache = {}; return { p, u: (n) => (n in cache ? cache[n] : (cache[n] = gl.getUniformLocation(p, n))) };
  };
  const P = { depth: compile(VS, FS_DEPTH), main: compile(VS, FS_MAIN), ao: compile(VS_AO, FS_AO), out: compile(VS_QUAD, FS_OUT), lineG: compile(VS, FS_LINE_G), line: compile(VS_QUAD, FS_LINE), lineOut: compile(VS_QUAD, FS_LINE_OUT) };
  const SH = 3072;
  const shadowTex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, shadowTex); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT32F, SH, SH);
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  const shadowFbo = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, shadowFbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, shadowTex, 0); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE);
  const emptyVao = gl.createVertexArray();

  function target(w, h, n, fmt = gl.RGBA32F) {
    const f = gl.createFramebuffer(), tex = []; gl.bindFramebuffer(gl.FRAMEBUFFER, f);
    for (let i = 0; i < n; i++) {
      const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, fmt, w, h);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, t, 0); tex.push(t);
    }
    const rb = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, rb); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, rb);
    gl.drawBuffers(tex.map((_, i) => gl.COLOR_ATTACHMENT0 + i));
    const status = gl.checkFramebufferStatus(gl.FRAMEBUFFER);
    if (status !== gl.FRAMEBUFFER_COMPLETE) throw new Error(`FBO ${w}x${h} не собрался: 0x${status.toString(16)}, ошибка 0x${gl.getError().toString(16)}, контекст потерян: ${gl.isContextLost()}`);
    return { f, tex, free() { gl.deleteFramebuffer(f); tex.forEach((t) => gl.deleteTexture(t)); gl.deleteRenderbuffer(rb); } };
  }

  /** Загружает набор мешей: [{data, material(part) -> {color, rough, metal, tex}, transform(part) -> 3x4 | null}] */
  function upload(items) {
    let nv = 0, ni = 0; for (const it of items) { nv += it.data.owner.length; ni += it.data.index.length; }
    const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), col = new Float32Array(nv * 3), mat = new Float32Array(nv * 4), uv = new Float32Array(nv * 2), id = new Float32Array(nv), idx = new Uint32Array(ni);
    let v0 = 0, i0 = 0, id0 = 0; const hidden = new Uint8Array(nv);
    for (const { data, material, transform } of items) {
      const M = data.parts.map((p, i) => material(p, i)), X = data.parts.map((p, i) => (transform ? transform(p, i) : null));
      for (let i = 0; i < data.owner.length; i++) {
        const o = data.owner[i], m = M[o], t = X[o], j = v0 + i;
        const x = data.position[i * 3], y = data.position[i * 3 + 1], z = data.position[i * 3 + 2], a = data.normal[i * 3], b = data.normal[i * 3 + 1], c = data.normal[i * 3 + 2];
        if (t && !t[0] && !t[1] && !t[2] && !t[5]) hidden[j] = 1;
        else if (t) {
          pos[j * 3] = t[0] * x + t[1] * y + t[2] * z + t[3]; pos[j * 3 + 1] = t[4] * x + t[5] * y + t[6] * z + t[7]; pos[j * 3 + 2] = t[8] * x + t[9] * y + t[10] * z + t[11];
          nor[j * 3] = t[0] * a + t[1] * b + t[2] * c; nor[j * 3 + 1] = t[4] * a + t[5] * b + t[6] * c; nor[j * 3 + 2] = t[8] * a + t[9] * b + t[10] * c;
        } else { pos.set([x, y, z], j * 3); nor.set([a, b, c], j * 3); }
        col.set(m.color, j * 3); mat.set([m.rough ?? 0.3, m.metal ?? 0, m.tex ?? 0, m.foil ? 1 : 0], j * 4);
        uv[j * 2] = data.uv[i * 2]; uv[j * 2 + 1] = data.uv[i * 2 + 1]; id[j] = id0 + o;
      }
      for (let i = 0; i < data.index.length; i += 3) if (!hidden[data.index[i] + v0]) { idx[i0++] = data.index[i] + v0; idx[i0++] = data.index[i + 1] + v0; idx[i0++] = data.index[i + 2] + v0; }
      v0 += data.owner.length; id0 += data.parts.length;
    }
    let mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9];
    ni = i0;
    for (let i = 0; i < nv; i++) if (!hidden[i]) for (let a = 0; a < 3; a++) { mn[a] = Math.min(mn[a], pos[i * 3 + a]); mx[a] = Math.max(mx[a], pos[i * 3 + a]); }
    const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
    const attr = (loc, data, size) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 0, 0); return b; };
    attr(0, pos, 3); attr(1, nor, 3); attr(2, col, 3); attr(3, mat, 4); attr(4, uv, 2); const aoBuf = attr(5, new Float32Array(nv).fill(1), 1); attr(6, id, 1);
    const ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx.subarray(0, ni), gl.STATIC_DRAW); gl.bindVertexArray(null);
    const center = mn.map((v, a) => (v + mx[a]) / 2), radius = Math.hypot(...mx.map((v, a) => (v - mn[a]) / 2)) + 0.5;
    return { vao, n: ni, nv, aoBuf, center, radius, min: mn, max: mx };
  }

  function lightMatrix(scene, dir, jx = 0, jy = 0) {
    const { center: c, radius: R } = scene, eye = c.map((v, i) => v + dir[i] * R * 2), up = Math.abs(dir[1]) > 0.95 ? [0, 0, 1] : [0, 1, 0];
    const view = lookAt(eye, c, up), ortho = new Float32Array([1 / R, 0, 0, 0, 0, 1 / R, 0, 0, 0, 0, -2 / (R * 2.4), 0, jx, jy, -(R * 0.8 + R * 3.2) / (R * 2.4), 1]);
    return mat4mul(ortho, view);
  }
  function drawShadow(scene, lvp) {
    gl.bindFramebuffer(gl.FRAMEBUFFER, shadowFbo); gl.viewport(0, 0, SH, SH); gl.clearDepth(1); gl.depthMask(true); gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LESS); gl.disable(gl.BLEND); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 2);
    gl.useProgram(P.depth.p); gl.uniformMatrix4fv(P.depth.u('uVP'), false, lvp); gl.bindVertexArray(scene.vao); gl.drawElements(gl.TRIANGLES, scene.n, gl.UNSIGNED_INT, 0); gl.disable(gl.POLYGON_OFFSET_FILL);
  }

  /** Доступность неба для каждой вершины (0..1). Идёт и в студию, и в файл для сайта. */
  function bakeAO(scene, samples = 384, floor = true) {
    const W = 1024, H = Math.ceil(scene.nv / W), t = target(W, H, 1), lights = fib(samples);
    gl.bindFramebuffer(gl.FRAMEBUFFER, t.f); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    for (const l of lights) {
      const lvp = lightMatrix(scene, l); drawShadow(scene, lvp);
      gl.bindFramebuffer(gl.FRAMEBUFFER, t.f); gl.viewport(0, 0, W, H); gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
      gl.useProgram(P.ao.p); gl.uniformMatrix4fv(P.ao.u('uLVP'), false, lvp); gl.uniform3fv(P.ao.u('uL'), l); gl.uniform2f(P.ao.u('uGrid'), W, H); gl.uniform1f(P.ao.u('uFloor'), floor ? 1 : 0);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, shadowTex); gl.uniform1i(P.ao.u('uShadow'), 0);
      gl.bindVertexArray(scene.vao); gl.drawArrays(gl.POINTS, 0, scene.nv);
    }
    const buf = new Float32Array(W * H * 4); gl.bindFramebuffer(gl.FRAMEBUFFER, t.f); gl.readPixels(0, 0, W, H, gl.RGBA, gl.FLOAT, buf); t.free();
    const ao = new Float32Array(scene.nv); for (let i = 0; i < scene.nv; i++) ao[i] = buf[i * 4 + 1] > 0 ? Math.min(1, buf[i * 4] / buf[i * 4 + 1]) : 1;
    gl.bindBuffer(gl.ARRAY_BUFFER, scene.aoBuf); gl.bufferData(gl.ARRAY_BUFFER, ao, gl.STATIC_DRAW);
    return ao;
  }

  function cameraMatrix(cam, w, h, jx, jy) {
    const view = lookAt(cam.eye, cam.target, cam.up || [0, 1, 0]), f = cam.focal ? cam.focal / (cam.refHeight / 2) : 1 / Math.tan((cam.fov * Math.PI) / 360);
    const near = 4, far = 3000, s = cam.shift || [0, 0], asp = w / h;
    const proj = new Float32Array([f / asp, 0, 0, 0, 0, f, 0, 0, -s[0] - (2 * jx) / w, -s[1] - (2 * jy) / h, (far + near) / (near - far), -1, 0, 0, (2 * far * near) / (near - far), 0]);
    return mat4mul(proj, view);
  }
  function setEnv(pr, env) {
    gl.uniform3fv(pr.u('uSky'), env.sky); gl.uniform3fv(pr.u('uHor'), env.horizon); gl.uniform3fv(pr.u('uGnd'), env.ground); gl.uniform1i(pr.u('uNb'), env.boxes.length);
    const flat = (g) => new Float32Array(env.boxes.flatMap(g));
    gl.uniform3fv(pr.u('uBd'), flat((b) => b.f.d)); gl.uniform3fv(pr.u('uBu'), flat((b) => b.f.u)); gl.uniform3fv(pr.u('uBv'), flat((b) => b.f.v));
    gl.uniform3fv(pr.u('uBc'), flat((b) => b.color.map((c) => c * b.power))); gl.uniform4fv(pr.u('uBs'), flat((b) => [b.size[0], b.size[1], b.soft, 0]));
  }
  function sampleLights(env, n) {
    const dirs = fib(24000), L = dirs.map((d) => envAt(env, d)), lum = L.map((c) => (c[0] + c[1] + c[2]) / 3);
    const total = lum.reduce((a, b) => a + b, 0), out = []; let acc = 0, k = 0;
    for (let i = 0; i < dirs.length && out.length < n; i++) { acc += lum[i]; while (out.length < n && acc / total >= (k + 0.5) / n) { out.push({ d: dirs[i], c: L[i].map((c) => c / lum[i]) }); k++; } }
    const W = (total * 4 * Math.PI) / dirs.length; for (let i = out.length - 1; i > 0; i--) { const j = (i * 7919 + 13) % (i + 1); [out[i], out[j]] = [out[j], out[i]]; }
    return out.map((s) => ({ d: s.d, c: s.c.map((c) => c * W) }));
  }
  const groundVao = gl.createVertexArray(), groundBuf = gl.createBuffer();
  gl.bindVertexArray(groundVao); gl.bindBuffer(gl.ARRAY_BUFFER, groundBuf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-200, 0, -200, -200, 0, 200, 200, 0, 200, 200, 0, -200]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0); gl.vertexAttrib3f(1, 0, 1, 0); gl.bindVertexArray(null);

  /** Экспозиция, при которой белая грань, повёрнутая к рисующему свету, получает яркость white. */
  function autoExposure(env, white) {
    const n = env.boxes[0].f.d, dirs = fib(6000); let e = 0;
    for (const d of dirs) { const c = V3.dot(n, d); if (c > 0) { const l = envAt(env, d); e += c * (l[0] + l[1] + l[2]) / 3; } }
    return white / ((e * 4 * Math.PI) / dirs.length / Math.PI);
  }

  async function photo(scene, { width, height, camera, env, samples = 420, white = 1.2, exposure = 0, ground = true, groundY = 0, shadowStrength = 1, shadowColor = [0, 0, 0], foil = 1.5, fade = 0.16, textures = [] }) {
    canvas.width = width; canvas.height = height; env = withFrames(env);
    const t = target(width, height, 2), lights = sampleLights(env, samples); exposure = exposure || autoExposure(env, white);
    gl.bindFramebuffer(gl.FRAMEBUFFER, t.f); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.bindBuffer(gl.ARRAY_BUFFER, groundBuf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1500, groundY, -1500, -1500, groundY, 1500, 1500, groundY, 1500, 1500, groundY, -1500]), gl.STATIC_DRAW);
    for (let i = 0; i < lights.length; i++) {
      const l = lights[i], r1 = (i * 0.7548776662466927) % 1, r2 = (i * 0.5698402909980532) % 1;
      const lvp = lightMatrix(scene, l.d, (r1 - 0.5) * 6 / SH, (r2 - 0.5) * 6 / SH); drawShadow(scene, lvp);
      const tent = (x) => (x < 0.5 ? Math.sqrt(2 * x) - 1 : 1 - Math.sqrt(2 - 2 * x)) * 0.85, vp = cameraMatrix(camera, width, height, tent(r1), tent(r2));
      gl.bindFramebuffer(gl.FRAMEBUFFER, t.f); gl.viewport(0, 0, width, height); gl.clear(gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST);
      gl.colorMask(false, false, false, false); gl.disable(gl.BLEND); gl.depthFunc(gl.LESS); gl.depthMask(true);
      gl.useProgram(P.main.p); const u = P.main.u; gl.uniformMatrix4fv(u('uVP'), false, vp); gl.uniformMatrix4fv(u('uLVP'), false, lvp);
      gl.uniform3fv(u('uCam'), camera.eye); gl.uniform3fv(u('uL'), l.d); gl.uniform3fv(u('uLc'), l.c); gl.uniform1f(u('uFrame'), i); gl.uniform1f(u('uBias'), 0.0008); gl.uniform1f(u('uFoil'), foil); setEnv(P.main, env);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, shadowTex); gl.uniform1i(u('uShadow'), 0);
      for (let k = 0; k < 3; k++) { gl.activeTexture(gl.TEXTURE1 + k); gl.bindTexture(gl.TEXTURE_2D, textures[k] || blank); gl.uniform1i(u('uTex' + k), 1 + k); }
      for (const pass of [0, 1]) {
        if (pass) { gl.colorMask(true, true, true, true); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.depthFunc(gl.EQUAL); gl.depthMask(false); }
        gl.uniform1f(u('uGround'), 0); gl.bindVertexArray(scene.vao); gl.drawElements(gl.TRIANGLES, scene.n, gl.UNSIGNED_INT, 0);
        if (ground) { gl.uniform1f(u('uGround'), 1); gl.bindVertexArray(groundVao); gl.drawArrays(gl.TRIANGLE_FAN, 0, 4); }
      }
      if (i % 24 === 23) { gl.finish(); await new Promise((r) => { const c = new MessageChannel(); c.port1.onmessage = r; c.port2.postMessage(0); }); }
    }
    gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST); gl.depthMask(true); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, width, height); gl.useProgram(P.out.p);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t.tex[0]); gl.uniform1i(P.out.u('uA'), 0); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, t.tex[1]); gl.uniform1i(P.out.u('uB'), 1);
    gl.uniform1f(P.out.u('uN'), lights.length); gl.uniform1f(P.out.u('uExp'), exposure); gl.uniform1f(P.out.u('uShadowK'), shadowStrength); gl.uniform1f(P.out.u('uFade'), fade); gl.uniform3fv(P.out.u('uShadowC'), shadowColor); gl.bindVertexArray(emptyVao); gl.drawArrays(gl.TRIANGLES, 0, 3);
    t.free();
  }

  /** Рисунок как в инструкции: плоские тона и чёрный контур по границам деталей. */
  async function line(scene, { width, height, camera, ink = '#10222e', thin = 1.4, thick = 3.2, tone = [0.74, 0.92, 1], toneDir = [-0.35, 0.85, 0.45], passes = 24 }) {
    canvas.width = width; canvas.height = height; const g = target(width, height, 2, gl.RGBA32F), acc = target(width, height, 1);
    gl.bindFramebuffer(gl.FRAMEBUFFER, acc.f); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    for (let i = 0; i < passes; i++) {
      const vp = cameraMatrix(camera, width, height, ((i * 0.7548776662) % 1) - 0.5, ((i * 0.569840291) % 1) - 0.5);
      gl.bindFramebuffer(gl.FRAMEBUFFER, g.f); gl.viewport(0, 0, width, height); gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LESS); gl.depthMask(true); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.useProgram(P.lineG.p); gl.uniformMatrix4fv(P.lineG.u('uVP'), false, vp); gl.uniform3fv(P.lineG.u('uTone'), tone); gl.uniform3fv(P.lineG.u('uTL'), toneDir); gl.bindVertexArray(scene.vao); gl.drawElements(gl.TRIANGLES, scene.n, gl.UNSIGNED_INT, 0);
      gl.bindFramebuffer(gl.FRAMEBUFFER, acc.f); gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.useProgram(P.line.p);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, g.tex[0]); gl.uniform1i(P.line.u('uA'), 0); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, g.tex[1]); gl.uniform1i(P.line.u('uB'), 1);
      gl.uniform1f(P.line.u('uThin'), thin); gl.uniform1f(P.line.u('uThick'), thick); gl.uniform3fv(P.line.u('uInk'), hexToLinear(ink)); gl.bindVertexArray(emptyVao); gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    gl.disable(gl.BLEND); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, width, height); gl.useProgram(P.lineOut.p); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, acc.tex[0]); gl.uniform1i(P.lineOut.u('uA'), 0); gl.uniform1f(P.lineOut.u('uN'), passes); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.finish(); g.free(); acc.free();
  }

  function texture(source) {
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, source); gl.generateMipmap(gl.TEXTURE_2D); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); const an = gl.getExtension('EXT_texture_filter_anisotropic'); if (an) gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, 8);
    return t;
  }
  const one = document.createElement('canvas'); one.width = one.height = 1; const blank = texture(one);
  const info = gl.getExtension('WEBGL_debug_renderer_info');
  return { gl, upload, bakeAO, photo, line, texture, gpu: info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : 'n/a', image: () => new Promise((r) => canvas.toBlob(r, 'image/webp', 0.94)) };
}
