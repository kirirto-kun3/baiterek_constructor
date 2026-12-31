// Шейдеры сайта. Каждый объект описывает только place(): где стоит вершина сейчас. Свет и тени общие.

const HEAD = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D; precision highp sampler2DShadow;
`;
const ROT = `
vec3 rotAA(vec3 v, vec3 k, float a){ float c=cos(a), s=sin(a); return v*c+cross(k,v)*s+k*dot(k,v)*(1.-c); }
vec3 rotQ(vec3 v, vec4 q){ return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v); }
vec4 mulQ(vec4 a, vec4 b){ return vec4(a.w*b.xyz+b.w*a.xyz+cross(a.xyz,b.xyz), a.w*b.w-dot(a.xyz,b.xyz)); }
`;
const VERT_MAIN = `
uniform mat4 uVP; out vec3 vW,vN,vC; out float vA;
void main(){ vec3 W,N,C; float A; place(W,N,C,A); vW=W; vN=N; vC=C; vA=A; gl_Position=uVP*vec4(W,1.); }`;

/** Башня: каждая деталь летит на своё место по номеру в порядке сборки. */
export const TOWER_VS = HEAD + ROT + `
layout(location=0) in vec3 aPos; layout(location=1) in vec3 aNor; layout(location=2) in float aId; layout(location=3) in float aAo;
uniform sampler2D uParts; uniform float uBuild,uSpan,uRadial,uHover,uScale; uniform vec2 uYaw; uniform vec3 uSlant,uSide,uFwd,uPos,uPO,uPD;
void place(out vec3 W, out vec3 N, out vec3 C, out float A){
  int id=int(aId+.5); vec4 d0=texelFetch(uParts,ivec2(id,0),0), r=texelFetch(uParts,ivec2(id,2),0); vec4 d1=texelFetch(uParts,ivec2(id,1),0); C=d1.rgb;
  vec3 c=d0.xyz; float b=clamp((uBuild*(1.+uSpan)-d0.w)/uSpan,0.,1.), f=1.-b, e=f*f*mix(3.-2.*f,f,.6);
  vec3 od=normalize(vec3(c.x+.01,0.,c.z+.01));
  vec3 stream=uSlant*(22.+34.*r.x)+uSide*((r.y-.5)*30.)+uFwd*((r.z-.5)*22.);
  vec3 burst=od*(10.+18.*r.x)+vec3(0.,(r.y-.4)*18.,0.)+uSlant*(8.+12.*r.z);
  vec3 q=c-uPO; float dl=length(q-uPD*dot(q,uPD)), h=uHover*exp(-dl*dl/6.)*b;
  vec3 push=normalize(vec3(c.x+.01,(c.y-18.)*.1+.2,c.z+.01))*h*(1.+1.5*r.w);
  vec3 ax=normalize(r.yzx-.5+vec3(.013)); float an=e*(2.5+5.*r.w)*(r.x>.5?1.:-1.)+h*(r.y-.5)*1.3, s=smoothstep(0.,.16,b)*mix(1.,min(1.,3.2/d1.w),smoothstep(0.,.45,f));
  vec3 P=c+rotAA(aPos-c,ax,an)*s+mix(stream,burst,uRadial)*e+push, n=rotAA(aNor,ax,an);
  A=mix(1.,aAo,smoothstep(.55,1.,b)*(1.-min(1.,h*1.6)));
  W=vec3(P.x*uYaw.x+P.z*uYaw.y,P.y,P.z*uYaw.x-P.x*uYaw.y)*uScale+uPos; N=vec3(n.x*uYaw.x+n.z*uYaw.y,n.y,n.z*uYaw.x-n.x*uYaw.y);
}` + VERT_MAIN;

/** Рой кубиков: у каждого есть место в фигуре A и в фигуре B, между ними он летит вдоль наклона букв. */
export const SWARM_VS = HEAD + ROT + `
layout(location=0) in vec3 aPos; layout(location=1) in vec3 aNor;
uniform sampler2D uForm; uniform int uOff,uA,uB; uniform float uMix,uSpan,uFlow,uTime,uHover,uStream,uDense; uniform vec2 uYaw; uniform vec3 uSlant,uSide,uFwd,uPos,uFc,uPO,uPD; uniform vec4 uQuiet[3]; uniform mat4 uCamVP;
struct St{ vec3 p; vec4 q; vec3 c; float s; vec3 ap,am; float loose; };
St get(int id,int f){ vec4 a=texelFetch(uForm,ivec2(id,f*5),0), b=texelFetch(uForm,ivec2(id,f*5+1),0), c=texelFetch(uForm,ivec2(id,f*5+2),0), d=texelFetch(uForm,ivec2(id,f*5+3),0), e=texelFetch(uForm,ivec2(id,f*5+4),0);
  St o; o.c=c.rgb; o.s=c.a; o.ap=d.xyz; o.am=e.xyz; o.loose=e.w;
  if(e.w>.5){ float t=fract(a.x+uFlow*(.7+.6*d.w)); o.p=uFc+uSlant*((t-.5)*uStream)+uSide*a.y+uFwd*a.z; o.s*=smoothstep(0.,.05,t)*smoothstep(1.,.95,t)*smoothstep(uDense+.06,uDense,d.w);
    vec3 k=normalize(vec3(b.y,b.z,b.x)+.01); float an=uTime*(.25+.5*d.w); o.q=mulQ(vec4(k*sin(an*.5),cos(an*.5)),b); }
  else { o.p=vec3(a.x*uYaw.x+a.z*uYaw.y,a.y,a.z*uYaw.x-a.x*uYaw.y)+uPos; float h=atan(uYaw.y,uYaw.x)*.5; o.q=mulQ(vec4(0.,sin(h),0.,cos(h)),b); }
  return o; }
float side(vec3 n, vec3 ap, vec3 am){ vec3 w=n*n; return w.x*(n.x>0.?ap.x:am.x)+w.y*(n.y>0.?ap.y:am.y)+w.z*(n.z>0.?ap.z:am.z); }
void place(out vec3 W, out vec3 N, out vec3 C, out float A){
  int id=gl_InstanceID+uOff; St a=get(id,uA), b=get(id,uB); vec4 r=vec4(texelFetch(uForm,ivec2(id,uB*5+3),0).w,fract(float(id)*.618034),fract(float(id)*.754878),fract(float(id)*.569840));
  float del=texelFetch(uForm,ivec2(id,uB*5),0).w, t=clamp((uMix*(1.+uSpan)-del)/uSpan,0.,1.), e=t*t*(3.-2.*t), arc=sin(3.14159*e)*(1.-min(a.loose,b.loose));
  vec3 c=mix(a.p,b.p,e)+(uSlant*(4.+13.*r.y)+uSide*((r.z-.5)*15.)+uFwd*((r.w-.4)*12.))*arc; float loose=mix(a.loose,b.loose,e), s=mix(a.s,b.s,e);
  vec4 qa=a.q, qb=dot(a.q,b.q)<0.?-b.q:b.q, q=normalize(mix(qa,qb,e));
  vec3 k=normalize(vec3(r.y,r.z,r.w)-.5+.013); float an=arc*(3.+4.*r.y); q=mulQ(vec4(k*sin(an*.5),cos(an*.5)),q);
  vec4 cp=uCamVP*vec4(c,1.); vec2 nd=cp.xy/cp.w; float hush=0.;
  for(int i=0;i<3;i++){ vec4 z=uQuiet[i]; vec2 m=smoothstep(z.xy-.1,z.xy+.02,nd)*(1.-smoothstep(z.zw-.02,z.zw+.1,nd)); hush=max(hush,m.x*m.y); }
  s*=1.-hush*max(loose,arc);
  vec3 g=c-uPO; float dl=length(g-uPD*dot(g,uPD)), h=uHover*exp(-dl*dl/4.); vec3 pd=g-uPD*dot(g,uPD); c+=normalize(pd+vec3(.01))*h*1.6-uPD*h*1.4;
  vec3 n=rotQ(aNor,q); W=c+rotQ(aPos,q)*s; N=n; C=mix(a.c,b.c,smoothstep(.3,.7,e));
  vec3 nl=vec3(n.x*uYaw.x-n.z*uYaw.y,n.y,n.x*uYaw.y+n.z*uYaw.x);
  A=mix(mix(side(nl,a.ap,a.am),side(nl,b.ap,b.am),e),1.,max(arc,loose));
}` + VERT_MAIN;

/** Птица: жёсткие кости. */
export const BIRD_VS = HEAD + `
layout(location=0) in vec3 aPos; layout(location=1) in vec3 aNor; layout(location=2) in float aId; layout(location=3) in vec4 aCol;
uniform mat4 uBones[16];
void place(out vec3 W, out vec3 N, out vec3 C, out float A){ mat4 m=uBones[int(aId+.5)]; W=(m*vec4(aPos,1.)).xyz; N=normalize(mat3(m)*aNor); C=aCol.rgb*aCol.rgb; A=aCol.a; }` + VERT_MAIN;

/** Маленькие Бәйтереки на карте: позиция и рост у каждого свои. */
export const MINI_VS = HEAD + `
layout(location=0) in vec3 aPos; layout(location=1) in vec3 aNor; layout(location=3) in vec4 aCol; layout(location=4) in vec4 aInst;
uniform vec2 uYaw; uniform vec3 uPos;
void place(out vec3 W, out vec3 N, out vec3 C, out float A){ vec3 P=aPos*aInst.w+aInst.xyz; W=vec3(P.x*uYaw.x+P.z*uYaw.y,P.y,P.z*uYaw.x-P.x*uYaw.y)+uPos; N=vec3(aNor.x*uYaw.x+aNor.z*uYaw.y,aNor.y,aNor.z*uYaw.x-aNor.x*uYaw.y); C=aCol.rgb*aCol.rgb; A=mix(.55,1.,smoothstep(0.,1.5,aPos.y)); }` + VERT_MAIN;

export const DEPTH_FS = HEAD + `void main(){}`;

const LIGHT = `
uniform vec3 uCam,uKeyDir,uKeyCol,uSH[9],uGround,uBd[4],uBu[4],uBv[4],uBc[4]; uniform vec4 uBs[4]; uniform float uSG[9],uExp,uTexel; uniform mat4 uLVP; uniform sampler2DShadow uShadow;
float shadow(vec3 p, vec3 n, float spread){ vec4 q=uLVP*vec4(p+n*.06,1.); q.xyz=q.xyz*.5+.5; if(any(lessThan(q.xy,vec2(0.)))||any(greaterThan(q.xy,vec2(1.)))) return 1.; float z=min(q.z-.0016,.9999), s=0.;
  for(int i=-RAD;i<=RAD;i++) for(int j=-RAD;j<=RAD;j++) s+=texture(uShadow,vec3(q.xy+vec2(i,j)*uTexel*spread,z)); float w=float(2*RAD+1); return s/(w*w); }
vec3 irradiance(vec3 n){ float y[9]=float[9](1.,n.y,n.z,n.x,n.x*n.y,n.y*n.z,3.*n.z*n.z-1.,n.x*n.z,n.x*n.x-n.y*n.y); vec3 a=vec3(0.); float g=0.; for(int i=0;i<9;i++){ a+=uSH[i]*y[i]; g+=uSG[i]*y[i]; } return max(a+uGround*g,vec3(0.)); }
vec3 mirror(vec3 w, float vis){ float t=w.y; vec3 c= t>0.? mix(vec3(.5),vec3(.62,.64,.68),sqrt(t)) : mix(vec3(.5),uGround,min(1.,sqrt(-t)*1.6));
  for(int i=0;i<4;i++){ float k=dot(w,uBd[i]); if(k<=.02) continue; float x=abs(dot(w,uBu[i])/k), y=abs(dot(w,uBv[i])/k), b=.16;
    c+=uBc[i]*(1.-smoothstep(uBs[i].x*(1.-uBs[i].z)-b,uBs[i].x+b,x))*(1.-smoothstep(uBs[i].y*(1.-uBs[i].z)-b,uBs[i].y+b,y))*(i==0?mix(.25,1.,vis):1.); } return c; }
vec3 neutral(vec3 c){ float s=.76,d=.15,x=min(c.r,min(c.g,c.b)),o=x<.08?x-6.25*x*x:.04; c-=o; float p=max(c.r,max(c.g,c.b)); if(p<s) return c; float e=1.-s,n=1.-e*e/(p+e-s); c*=n/p; return mix(c,vec3(n),1.-1./(d*(p-n)+1.)); }
vec3 display(vec3 c){ c=neutral(c*uExp); return mix(c*12.92,1.055*pow(max(c,vec3(1e-5)),vec3(1./2.4))-.055,step(vec3(.0031308),c)); }
`;
/** Глянцевый пластик под студийным светом. rad: радиус размытия тени в выборках. */
export const plasticFS = (rad) => (HEAD + `in vec3 vW,vN,vC; in float vA; out vec4 o;` + LIGHT + `
void main(){ vec3 N=normalize(vN), V=normalize(uCam-vW); float nl=max(dot(N,uKeyDir),0.), vis=nl>0.?shadow(vW,N,1.6):0., ao=clamp(vA,0.,1.);
  vec3 b=mix(vec3(dot(vC,vec3(.333))),vC,.55)*(1.-ao)*.7, d=vC*(irradiance(N)*ao/(1.-b)+uKeyCol*nl*vis*mix(1.,ao,.35))/3.14159;
  vec3 R=reflect(-V,N); float F=.045+.955*pow(1.-max(dot(V,N),0.),5.)*.75; vec3 s=mirror(R,vis)*F*smoothstep(-.05,.25,dot(R,N)+.2)*mix(1.,ao*ao,.85);
  o=vec4(display(d+s),1.); }`).replaceAll('RAD', String(rad));

/** Мягкая тень на невидимом полу. */
export const FLOOR_VS = HEAD + `uniform mat4 uVP; uniform vec4 uRect; out vec3 vW; void main(){ vec2 p=vec2(gl_VertexID%2==0?-1.:1., gl_VertexID<2?-1.:1.); vW=vec3(uRect.x+p.x*uRect.w,uRect.y,uRect.z+p.y*uRect.w); gl_Position=uVP*vec4(vW,1.); }`;
export const floorFS = (rad) => (HEAD + `in vec3 vW; out vec4 o; uniform vec4 uRect; uniform float uDark;` + LIGHT + `
void main(){ float f=1.-smoothstep(.45,1.,length(vW.xz-uRect.xz)/uRect.w); o=vec4(0.,0.,0.,(1.-shadow(vW,vec3(0.,1.,0.),5.))*f*uDark); }`).replaceAll('RAD', String(rad));
