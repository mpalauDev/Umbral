// Render pixel art: G-buffer a baja resolución -> luz por bandas con sombras -> bloom -> ampliado entero.
import * as THREE from '../vendor/three.module.min.js';
import { clamp } from '../nucleo/util.js';
THREE.ColorManagement.enabled = false;

export const U = 1 / 32;                 // un píxel de arte = 1/32 de unidad de mundo
const PITCH = Math.PI / 6;               // 30 grados: diagonales 2:1 clásicas
export const RIGHT = new THREE.Vector3(Math.SQRT1_2, 0, -Math.SQRT1_2);
export const BACK = new THREE.Vector3(-Math.SQRT1_2, 0, -Math.SQRT1_2);   // hacia el fondo de la pantalla
export const VIEW = new THREE.Vector3(Math.SQRT1_2 * Math.cos(PITCH), Math.sin(PITCH), Math.SQRT1_2 * Math.cos(PITCH));
export const UP = new THREE.Vector3().crossVectors(VIEW, RIGHT).normalize();
export const MAXL = 18;

const NOISE = `
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float h31(vec3 p){return h21(p.xy+p.z*17.13);}
vec2 h22(vec2 p){float n=h21(p);return vec2(n,h21(p+n*7.7+3.1));}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){return vn(p)*.5+vn(p*2.03+7.)*.3+vn(p*4.1+3.)*.2;}
float bayer(vec2 p){ivec2 q=ivec2(p)&3;int i=q.x+q.y*4;int m[16]=int[16](0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5);return (float(m[i])+.5)/16.;}
`;
export const T = { value: 0 };           // tiempo compartido
export const BEND = { value: [0, 1, 2, 3].map(() => new THREE.Vector4(99, 0, 99, 0)) };
const SHBILL = { value: 0 }, SUN = { value: new THREE.Vector3(-.75, .95, -.2).normalize() };

const VERT = `
#include <common>
#include <skinning_pars_vertex>
out vec3 vW; out vec3 vN; out vec4 vC; out vec3 vL; out vec2 vU; flat out float vR;
uniform float uTime; uniform vec4 uBend[4]; uniform float uGrow;
in vec4 acol;
#ifdef USE_INSTANCING
in vec4 icol;
#endif
#ifdef LEAFY
in vec3 inr;
#endif
${NOISE}
void main(){
 vec3 objectNormal=normal; vec3 transformed=position; vC=acol; vU=uv; vR=0.;
 #ifdef USE_SKINNING
 mat4 bmx=getBoneMatrix(skinIndex.x),bmy=getBoneMatrix(skinIndex.y),bmz=getBoneMatrix(skinIndex.z),bmw=getBoneMatrix(skinIndex.w);
 mat4 sm=mat4(0.);sm+=skinWeight.x*bmx;sm+=skinWeight.y*bmy;sm+=skinWeight.z*bmz;sm+=skinWeight.w*bmw;sm=bindMatrixInverse*sm*bindMatrix;
 transformed=(sm*vec4(transformed,1.)).xyz; objectNormal=mat3(sm)*objectNormal;
 #endif
 vL=transformed;
 mat4 M=modelMatrix;
 #ifdef USE_INSTANCING
 M=modelMatrix*instanceMatrix; vC=vec4(acol.rgb*icol.rgb,max(acol.a,icol.a)); vR=h31(instanceMatrix[3].xyz);
 #endif
 vec4 w=M*vec4(transformed,1.);
 #ifdef GRASS
 float hh=position.y; vec3 c=M[3].xyz; float wv=sin(uTime*1.7+c.x*.9+c.z*.6)+.5*sin(uTime*3.1+c.x*2.3);
 w.xz+=vec2(.7,.35)*wv*.09*hh*hh*4.;
 for(int i=0;i<4;i++){vec2 d=c.xz-uBend[i].xz;float l=length(d);w.xz+=d/(l+.01)*max(0.,.75-l)*hh*1.6;w.y-=max(0.,.7-l)*hh*.5;}
 #endif
 #ifdef CLOTH
 float ch=1.-uv.y; w.xyz+=vec3(.12,0.,.12)*sin(uTime*2.+w.y*2.5+w.x+w.z)*ch*ch;
 #endif
 vW=w.xyz; vN=normalize(mat3(M)*objectNormal);
 #ifdef LEAFY
 vec3 ci=instanceMatrix[3].xyz,cc=M[3].xyz; cc+=vec3(.6,.2,.4)*sin(uTime*1.4+ci.x*1.1+ci.z*.8+ci.y)*.05; float sc=length(instanceMatrix[0].xyz)*uGrow; vec3 VR=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]),VU=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]);
 w=vec4(cc+(VR*position.x+VU*position.y)*sc,1.); vW=w.xyz; vN=normalize(inr);
 #endif
 gl_Position=projectionMatrix*viewMatrix*w;
}`;
const FRAG = `
precision highp float;
layout(location=0) out vec4 o0; layout(location=1) out vec4 o1;
in vec3 vW; in vec3 vN; in vec4 vC; in vec3 vL; in vec2 vU; flat in float vR;
uniform float uTime,uId,uFlash,uDis,uMoss; uniform vec3 uFlashC,uM1,uM2;
uniform vec3 uF[6]; uniform vec4 uPool[3]; uniform vec3 uOrg;
${NOISE}
void main(){
 vec3 vP=vW+uOrg; vec3 N=normalize(gl_FrontFacing?vN:-vN); vec3 c=vC.rgb; float em=vC.a, id=uId;
 #ifdef FLOOR
 vec2 p=vP.xz; 
 if(N.y>.6){
  float path=vC.r, wet=vC.g;
  vec2 tp=p/1.0; vec2 ti=floor(tp); float big=step(.72,h21(floor(tp/2.)*1.7)); if(big>.5){tp=p/2.;ti=floor(tp)+90.;}
  vec2 f=fract(tp); float sc=big>.5?2.:1.; float ed=min(min(f.x,1.-f.x),min(f.y,1.-f.y))*sc; ed+=(vn(p*7.)-.5)*.05;
  float r=h21(ti+3.3); vec3 st=r<.33?uF[2]:(r<.7?mix(uF[2],uF[3],.5):uF[3]);
  st*=.93+.14*step(.55,vn(p*5.+r*9.)); 
  if(vn(p*2.3+r*40.)>.77)st*=.82;
  float ck=abs(vn(p*3.1+r*70.)-.5); if(ck<.022&&h21(ti+9.)>.55)st=uF[4];
  if(ed<.09&&min(f.x,f.y)*sc<.1)st=mix(st,uF[5],.55);
  if(ed<.04)st=uF[4];
  vec3 g=mix(uF[0],uF[1],step(.5,vn(p*2.2)*.7+vn(p*9.)*.3)); g*=.9+.2*step(.62,vn(p*17.));
  float m=fbm(p*.55+3.)+(.10-ed)*step(ed,.12)*2.2+(vn(p*11.)-.5)*.16; float th=.62-path*.4;
  c=m>th?g:st; if(m>th&&m<th+.03)c*=.72;
  N=normalize(vec3((r-.5)*.10,1.,(h21(ti+8.)-.5)*.10));
  em=0.;
  for(int i=0;i<3;i++){ vec4 q=uPool[i]; if(q.w<=0.)continue; float a=atan(p.y-q.z,p.x-q.x); float d=length(p-q.xz)-q.w*(1.+.13*sin(a*3.+q.x)+.07*sin(a*7.));
   if(d<0.){ float w=vn(p*3.+vec2(uTime*.35,uTime*.2))+vn(p*5.3-vec2(uTime*.3,.0)); vec3 dw=mix(uM2*.25,uM2*.42,smoothstep(0.,-.8,d)*.5); c=dw; if(abs(w-1.)<.035)c=uM2*1.0; if(d>-.10)c=uF[4]*.7; else if(d>-.17-.05*sin(uTime*2.+a*4.))c=uM2*1.35; em=abs(w-1.)<.02?.5:.12; N=normalize(vec3((w-1.)*.6,1.,(vn(p*4.+uTime*.5)-.5)*.6)); }
   else if(d<.12)c*=.6;
  }
 } else {
  vec3 a=abs(N); vec2 q=a.x>a.z?vP.zy:vP.xy; q.x+=vn(q*vec2(.5,2.))*.8; float l=q.y*1.7+vn(q*.9)*1.2; float s=floor(l); float r=h21(vec2(s,floor(q.x*(.6+h21(vec2(s))*.5)+s*.37)));
  c=mix(uF[4]*1.3,uF[2]*.75,.25+.75*r); float e=fract(l); if(e<.13)c=uF[4]*.8; if(e>.82)c*=1.25; c*=mix(1.,.35,clamp(-vW.y/5.,0.,1.));
  if(vW.y>-.45-.7*vn(vec2(q.x*3.,2.))*vn(vec2(q.x*1.1,5.))*2.)c=mix(uF[0],uF[1],step(.5,vn(q*8.)));
 }
 #elif defined(LAVA)
 { vec2 p=vP.xz; float w=vn(p*.9+vec2(uTime*.16,uTime*.1))*.65+vn(p*2.6-vec2(uTime*.12,-uTime*.2))*.35, g=abs(w-.5); c=mix(vec3(.30,.06,.05),vec3(.62,.15,.05),step(.44,w)); if(g<.075)c=vec3(.98,.42,.10); if(g<.032)c=vec3(1.,.74,.26); em=g<.075?.75:.28; N=vec3(0.,1.,0.); }
 #elif defined(WATER)
 { vec2 p=vP.xz; float dr=vC.a>.5?1.6:.35, fino=1.;
   #ifdef MAR
   if(vC.a<.5){p*=vec2(.52,.8);fino=.42+.5*vn(vP.xz*.16+uTime*.06);}
   #endif
    float w=vn(p*2.2+vec2(uTime*.35,uTime*dr))+vn(p*4.1-vec2(uTime*.3,uTime*dr*.5)); if(N.y<.6)w=vn(vec2((p.x+p.y)*5.,vP.y*1.6+uTime*4.))+vn(vec2((p.x-p.y)*9.,vP.y*2.6+uTime*6.));
   vec3 A=mix(uM2,vec3(.22,.62,1.),.72);c=mix(A*.22,A*.42,step(.95,w))*vec3(.75,.95,1.2)*vC.r; if(abs(w-1.)<.045*fino)c=A*(fino<1.?.8:1.05); if(N.y<.6&&w>1.25)c=vec3(.85,.97,1.); em=abs(w-1.)<.025*fino?.4*fino:.1; if(N.y>=.6)N=normalize(vec3((w-1.)*.6,1.,(vn(p*4.+uTime*.5)-.5)*.6)); }
 #else
  #ifdef STONE
  c*=.88+.2*step(.5,vn(vP.xz*3.+vP.y*4.+vR*9.)); vec3 a=abs(N); vec2 q=a.y>.6?vP.xz:(a.x>a.z?vP.zy:vP.xy);
  if(vn(q*9.+vR*31.)>.8)c*=.72; if(abs(vn(q*2.6+vR*17.)-.5)<.02&&vR>.5)c*=.55;
  float ms=fbm(q*1.1+vR*3.+7.)+(N.y>.6?.22:0.); if(ms>uMoss){c=mix(uM1,uM1*1.45,step(.55,vn(q*7.)));}
  #endif
  #ifdef LEAFY
  vec2 d=(vU-.5)*2.; float rr=vR*6.28; d=mat2(cos(rr),-sin(rr),sin(rr),cos(rr))*d; float lf=abs(d.x)*1.5+abs(d.y)*.95+d.x*d.x*.4; if(lf>1.)discard; 
  c*=vR<.3?.78:(vR>.82?1.25:1.); if(abs(d.x)<.14&&d.y>-.6)c*=1.16;
  #endif
  #ifdef VEIL
  vec2 q=(vU-.5)*2.; float an=atan(q.y,q.x),rd=length(q*vec2(1.,.9)); float s=vn(vec2(an*1.6+rd*3.-uTime*.8,rd*4.-uTime*1.3))*.6+vn(vec2(q*4.+uTime*.4))*.4;
  c=mix(uM2*.25,uM2,smoothstep(.35,.62,s)); if(s>.66)c=mix(uM2,vec3(1.),.6); em=.62; 
  #endif
 #endif
 if(uDis>0.){float n=vn(vL.xy*9.+vL.z*5.)*.7+vn(vL.xy*21.)*.3; if(n<uDis)discard; if(n<uDis+.09){c=uFlashC;em=1.;}}
 c=mix(c,uFlashC,uFlash); em=max(em,uFlash*.9);
 o0=vec4(c,em); o1=vec4(N*.5+.5,id/255.);
}`;
const common = () => ({ uTime: T, uBend: BEND, uGrow: { value: 1 }, uId: { value: 0 }, uFlash: { value: 0 }, uFlashC: { value: new THREE.Vector3(1, 1, 1) }, uDis: { value: 0 }, uMoss: { value: 9 } });
export const ENV = { uF: { value: [0, 1, 2, 3, 4, 5].map(() => new THREE.Vector3(.5, .5, .5)) }, uM1: { value: new THREE.Vector3(.2, .4, .2) }, uM2: { value: new THREE.Vector3(.3, .8, .8) }, uPool: { value: [0, 1, 2].map(() => new THREE.Vector4()) }, uOrg: { value: new THREE.Vector3() } };
export function mat(defs = {}, id = 0, extra = {}) {
  const u = { ...common(), ...ENV }; u.uId = { value: id }; for (const k in extra) u[k] = { value: extra[k] };
  return new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: VERT, fragmentShader: FRAG, uniforms: u, defines: defs, side: THREE.DoubleSide, blending: THREE.NoBlending });
}
// --- Sprites: textura + normales generadas, plantados de pie en el mundo
const SVERT = `
out vec2 vU; out vec3 vW; uniform float uSh; uniform vec3 uSunD; uniform vec4 uXf; uniform vec4 uRect; uniform float uRot;
void main(){ vec2 q=position.xy; q.x*=uXf.x; q.y*=uXf.y; q.x+=uXf.z*q.y; q.y-=.9; q=mat2(cos(uRot),sin(uRot),-sin(uRot),cos(uRot))*q; q.y+=.9; vU=uv;
 vec3 R=vec3(${Math.SQRT1_2},0.,${-Math.SQRT1_2}); if(uSh>.5)R=normalize(vec3(uSunD.z,0.,-uSunD.x));
 vec4 w=modelMatrix*vec4(0.,0.,0.,1.); w.xyz+=R*q.x+vec3(0.,q.y*${(1 / Math.cos(PITCH)).toFixed(5)},0.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`;
const SFRAG = `
precision highp float; layout(location=0) out vec4 o0; layout(location=1) out vec4 o1;
in vec2 vU; in vec3 vW; uniform sampler2D tC,tN; uniform float uTime,uId,uFlash,uDis,uFrame,uFlip,uLit; uniform vec2 uFrames; uniform vec3 uFlashC,uTint;
${NOISE}
void main(){ vec2 u=vU; if(uFlip>.5)u.x=1.-u.x; float fila=floor((uFrame+.5)/uFrames.x); vec2 t=(u+vec2(uFrame-fila*uFrames.x,fila))/uFrames; ivec2 sz=textureSize(tC,0); ivec2 ip=ivec2(t*vec2(sz)); vec4 c=texelFetch(tC,ip,0); if(c.a<.5)discard; vec4 n=texelFetch(tN,ip,0);
 vec3 k=n.xyz*2.-1.; if(uFlip>.5)k.x=-k.x; vec3 V=vec3(${VIEW.toArray().map(v => v.toFixed(5)).join(',')}),R=vec3(${Math.SQRT1_2},0.,${-Math.SQRT1_2}),Y=cross(V,R);
 vec3 N=normalize(R*k.x+Y*k.y+V*k.z); float em=n.a*uLit; vec3 a=c.rgb*uTint;
 if(uDis>0.){float q=vn(vec2(ip)/5.)*.65+h21(vec2(ip))*.35; if(q<uDis)discard; if(q<uDis+.12){a=uFlashC;em=1.;}}
 a=mix(a,uFlashC,uFlash); em=max(em,uFlash*.9);
 o0=vec4(a,em); o1=vec4(N*.5+.5,uId/255.); }`;
// liso: el relieve sale solo de la silueta. Para dibujos con mucho detalle fino, donde el del brillo mete ruido en la luz
// Los fotogramas se reparten en filas: una tira larga pasa del ancho de textura que admiten muchas tarjetas, y el dibujo sale como un cuadro negro
const ANCHO = 4096;
export function sheet(img, frames, glow, liso) {
  const w = img.width, h = img.height, c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0);
  const d = x.getImageData(0, 0, w, h).data, fw = w / frames, cols = Math.min(frames, Math.max(1, Math.floor(ANCHO / fw))), filas = Math.ceil(frames / cols), W = cols * fw, H = new Float32Array(w * h), out = new Uint8Array(W * filas * h * 4), col = new Uint8Array(W * filas * h * 4);
  const A = (i, j, f) => i >= f * fw && i < (f + 1) * fw && j >= 0 && j < h && d[(j * w + i) * 4 + 3] > 127;
  const Y = new Uint8Array(w * h); // distancia vertical al borde de la silueta, hasta 9
  for (let i = 0; i < w; i++) { let n = 0; for (let j = 0; j < h; j++) { n = d[(j * w + i) * 4 + 3] > 127 ? Math.min(9, n + 1) : 0; Y[j * w + i] = n; } n = 0; for (let j = h - 1; j >= 0; j--) { n = d[(j * w + i) * 4 + 3] > 127 ? Math.min(9, n + 1) : 0; if (n < Y[j * w + i]) Y[j * w + i] = n; } }
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const f = i / fw | 0; if (!A(i, j, f)) continue; let m = 9; for (let a = -9; a <= 9; a++) { const k = i + a, y = k < f * fw || k >= (f + 1) * fw ? 0 : Y[j * w + k], q = Math.sqrt(a * a + y * y); if (q < m) m = q; } const o = (j * w + i) * 4, l = (d[o] * .3 + d[o + 1] * .59 + d[o + 2] * .11) / 255; H[j * w + i] = Math.sqrt(1 - (1 - m / 9) ** 2) * 7 + (liso ? 0 : l * 1.6); }
  const B = new Float32Array(w * h);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { let s = 0, n = 0; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const q = H[clamp(j + b, 0, h - 1) * w + clamp(i + a, 0, w - 1)]; s += q; n++; } B[j * w + i] = s / n; }
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const g = (a, b) => B[clamp(j + b, 0, h - 1) * w + clamp(i + a, 0, w - 1)], o = (j * w + i) * 4, f = i / fw | 0, fila = f / cols | 0, k = ((fila * h + h - 1 - j) * W + i - fila * W) * 4;
    let nx = (g(-1, 0) - g(1, 0)) * .55, ny = (g(0, 1) - g(0, -1)) * .55; const l = Math.hypot(nx, ny, 1);
    out[k] = (nx / l * .5 + .5) * 255; out[k + 1] = (ny / l * .5 + .5) * 255; out[k + 2] = (1 / l * .5 + .5) * 255; out[k + 3] = glow(d[o], d[o + 1], d[o + 2], i % fw, j) * 255;
    for (let q = 0; q < 4; q++) col[k + q] = d[o + q];
  }
  const tx = a => { const t = new THREE.DataTexture(a, W, filas * h, THREE.RGBAFormat); t.needsUpdate = true; return t; };
  return { tC: tx(col), tN: tx(out), frames: new THREE.Vector2(cols, filas), fw, h, foot: 3 }; // foot: filas vacías por debajo de los pies
}
export function sprite(sh, id) {
  const g = new THREE.PlaneGeometry(sh.fw * U, sh.h * U, 1, 1); g.translate(0, (sh.h / 2 - sh.foot) * U, 0);
  const m = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: SVERT, fragmentShader: SFRAG, side: THREE.DoubleSide, blending: THREE.NoBlending,
    uniforms: { tC: { value: sh.tC }, tN: { value: sh.tN }, uSh: SHBILL, uSunD: SUN, uTime: T, uId: { value: id }, uFlash: { value: 0 }, uFlashC: { value: new THREE.Vector3(1, 1, 1) }, uDis: { value: 0 }, uFrame: { value: 0 }, uFrames: { value: sh.frames }, uFlip: { value: 0 }, uLit: { value: 1 }, uTint: { value: new THREE.Vector3(1, 1, 1) }, uXf: { value: new THREE.Vector4(1, 1, 0, 0) }, uRot: { value: 0 }, uRect: { value: new THREE.Vector4() } } });
  const s = new THREE.Mesh(g, m); s.frustumCulled = false; s.isSpr = true; return s;
}

const FS = `out vec2 vU; void main(){vU=uv;gl_Position=vec4(position.xy,0.,1.);}`;
const LIGHT = `
precision highp float; precision highp sampler2D; in vec2 vU; out vec4 o;
uniform sampler2D t0,t1,tD,tS; uniform mat4 uInv,uSV,uVP; uniform vec2 uR; uniform vec3 uSun,uSunC,uAT,uAB,uFog,uSky1,uSky2,uCam,uV,uOrg; uniform vec4 uL[${MAXL}]; uniform vec3 uLC[${MAXL}]; uniform int uN; uniform float uTime,uDim,uRay,uHondo;
${NOISE}
float halo=1.; // cuánto resplandor de lo que le rodea recibe cada píxel
vec3 wp(vec2 u){float z=texture(tD,u).r;vec4 p=uInv*vec4(vec3(u,z)*2.-1.,1.);return p.xyz/p.w;}
float sh(vec3 p){vec4 q=uSV*vec4(p,1.);vec3 s=q.xyz*.5+.5; if(s.x<0.||s.x>1.||s.y<0.||s.y>1.)return 1.; return texture(tS,s.xy).r+.0016>s.z?1.:0.;}
float bd(float x,float b){return clamp(floor(x*4.+b*.45+.28)/4.,0.,1.);}
void main(){
 ivec2 ip=ivec2(vU*uR); vec4 g0=texelFetch(t0,ip,0),g1=texelFetch(t1,ip,0); float z=texelFetch(tD,ip,0).r; float b=bayer(vec2(ip)); float id=floor(g1.a*255.+.5); if(id>250.)b=.5; // las personas (251 a 254) se iluminan sin trama
 vec3 P=wp((vec2(ip)+.5)/uR); vec2 px=1./uR; vec3 col;
 vec3 Pw=P+uOrg; vec2 sp=vec2(dot(Pw,vec3(.7071,0.,-.7071)),dot(Pw,vec3(-.3536,.866,-.3536)));
 if(z>=.99999){
  vec2 q=sp*.22; float n=fbm(q*vec2(.7,1.6)+vec2(uTime*.012,0.)); float v=vU.y+ (n-.5)*.75; float k=floor(clamp(v,0.,1.)*6.+b*.9)/6.; col=mix(uSky1,uSky2,k);
  float s=h21(floor(sp*14.)); if(s>.9965&&n<.5)col+=uSky2*(.7+.6*sin(uTime*2.+s*900.));
  float m2=fbm(q*vec2(1.3,3.)-vec2(uTime*.03,3.)); if(m2+b*.06>.62)col=mix(col,uSky2*1.15,.5);
 } else {
  vec3 N=normalize(g1.xyz*2.-1.), A=g0.rgb; bool spr=id>=200., per=id>250., mdl=id>=10.&&id<200., fol=id==1.;
  // oclusión por contacto
  float ao=0.; if(!spr&&!mdl){ for(int i=0;i<8;i++){float a=float(i)*.785+.3; vec2 d=vec2(cos(a),sin(a))*(i%2==0?4.:9.)*px; vec3 q=wp(vU+d)-P; float l=length(q); ao+=max(0.,dot(q/ (l+.001),N)-.15)*smoothstep(1.4,.1,l);} ao=clamp(ao/8.*2.2,0.,.8);} 
  float s=sh(P+N*.05); float nl=dot(N,uSun); if(fol)nl=nl*.5+.5; float k=bd(clamp(nl*1.25,0.,1.),b)*s; if(spr)k=(.55+.45*k)*s;
  vec3 Lg=(mdl?mix(uAB,uAT,N.y*.5+.5)*1.75*mix(1.,uDim,.6):spr?mix(vec3(.62),uAT*1.6,.35)*mix(1.,uDim,.6):mix(uAB,uAT,N.y*.5+.5)*(1.-ao)*uDim) + (spr?mix(vec3(dot(uSunC,vec3(.333))),uSunC,.35)*.55:uSunC)*k*mix(1.,uDim,.8);
  vec3 rim=vec3(0.);
  for(int i=0;i<uN;i++){ vec3 d=uL[i].xyz-P; float l=length(d); float R=uL[i].w; if(l>R)continue; float at=1.-l/R; at*=at; vec3 dn=d/l; float n=dot(N,dn); 
   float w=spr?.62+.5*max(n,-.2):(fol?.45+.55*max(n,0.):max(0.,n*.8+.2)); float occ=1.;
   if(i<3&&!fol){ float tt=.12+b*.1; for(int j=0;j<14;j++){ vec3 q=P+N*.06+dn*tt; if(tt>l-.45)break; vec4 c=uVP*vec4(q,1.); vec2 u=c.xy*.5+.5; float zz=texture(tD,u).r, d2=(c.z*.5+.5)-zz; if(d2>.0009&&d2<.0095){occ=.18;break;} tt+=.11+tt*.1; } }
   float q=at*w; float e=max(uLC[i].r,max(uLC[i].g,uLC[i].b)); q=floor(q*e*8.+b*.6+.2)/(8.*e); Lg+=(spr?uLC[i]*.38:uLC[i])*q*occ; if(spr||mdl)rim+=uLC[i]*at*.55;
  }
  if(per)Lg=mix(vec3(dot(Lg,vec3(.3,.59,.11))),Lg,.45)*.75+.3*mix(.4,1.,uDim); // luz más pareja y con menos tinte, para que se vean sus colores
  { float q=max(Lg.r,max(Lg.g,Lg.b)); Lg/=1.+max(0.,q-1.25)*.55; } float em=g0.a; col=A*Lg; float lm=dot(Lg,vec3(.33)); col=mix(col,col*col*1.2+col*.35,.25);
  col=mix(col,A*(1.05+em*.75),min(1.,em*1.15));
  // contornos y cantos de luz
  float dz=0.; float ce=0.; bool sil=false; 
  vec2 D[4]=vec2[4](vec2(1,0),vec2(-1,0),vec2(0,1),vec2(0,-1));
  for(int i=0;i<4;i++){ ivec2 jp=ip+ivec2(D[i]); float zz=texelFetch(tD,jp,0).r; float ii=floor(texelFetch(t1,jp,0).a*255.+.5); float dd=zz-z; if(dd>.0035)dz=1.; if(ii!=id&&dd>.0)sil=true;
   vec3 n2=texelFetch(t1,jp,0).xyz*2.-1.; if(abs(dd)<.002&&dot(n2,N)<.55&&N.y>n2.y+.1)ce=1.; }
  if(id==0.){ if(ce>.5)col*=1.42; else if(dz>.5)col*=.62; }
  if(mdl&&sil&&em<.3){ float r=dot(N,vec3(-.6,.7,-.4)); col=mix(A*vec3(.16,.10,.22),col,.12); if(r>.45)col+=rim*.25; }
  if(spr&&sil&&!per)col+=rim*A*.8;
  // y sin pasar del punto en que el resplandor se come el contorno y la cara
  if(per){ halo=.08; col=mix(col,A*mix(.55,1.,uDim),.55); } if(per&&em<.1){ float m=max(col.r,max(col.g,col.b)); col*=min(1.,.86/max(m,.001)); }
  // bruma del abismo
  float f=clamp((-P.y-uHondo)/4.2,0.,1.); f=floor(f*7.+b*.9)/7.; col=mix(col,mix(uSky1,uSky2,.35),clamp(f,0.,1.));
 }
 // haces de luz volumétricos
 if(uRay>0.){ float r=0.; vec3 q=z>=.99999?wp(vU):P; if(z>=.99999)q=P; vec3 st=uV*.62; q+=st*.5; for(int i=0;i<12;i++){ if(q.y>0.&&q.y<7.)r+=sh(q)*(1.-q.y*.09); q+=st; if(q.y>7.)break; } r=max(0.,r/12.-.12); float dust=.75+.5*vn(sp*3.+vec2(uTime*.2,-uTime*.1)); r=floor(r*dust*8.+.5)/8.; col+=uSunC*r*uRay*(halo<.1?.15:1.); }
 o=vec4(col,halo);
}`;
const BRIGHT = `precision highp float;in vec2 vU;out vec4 o;uniform sampler2D t;void main(){vec3 c=texture(t,vU).rgb;float l=max(c.r,max(c.g,c.b));o=vec4(c*smoothstep(.82,1.25,l),1.);}`;
const BLUR = `precision highp float;in vec2 vU;out vec4 o;uniform sampler2D t;uniform vec2 d;void main(){vec3 c=texture(t,vU).rgb*.227;c+=(texture(t,vU+d*1.38).rgb+texture(t,vU-d*1.38).rgb)*.316;c+=(texture(t,vU+d*3.23).rgb+texture(t,vU-d*3.23).rgb)*.07;o=vec4(c,1.);}`;
const FINAL = `
precision highp float;in vec2 vU;out vec4 o;uniform sampler2D t,b1,b2,tIds;uniform vec2 uR,uS,uOff;uniform float uZ,uTime,uAb,uSat,uWipe,uFl;uniform vec4 uShock;uniform vec3 uFlC,uVig;uniform vec2 uWc;
${NOISE}
// Los identificadores 251–254 corresponden a personas en el búfer de escena.
bool personaEn(vec2 p){
 return texelFetch(tIds,ivec2(clamp(p,vec2(0.),uR-1.)),0).a > 250.5/255.;
}
vec3 S(vec2 p){ return texelFetch(t,ivec2(clamp(p,vec2(0.),uR-1.)),0).rgb; }
void main(){ vec2 p=(gl_FragCoord.xy-uS*.5)/uZ+uR*.5+uOff; vec2 ip=floor(p);
 // Evita deformar la figura y arrastrar copias de su contorno al fondo.
 if(uShock.z>0.){
   vec2 d=ip-uShock.xy; float l=length(d);
   float w=1.-smoothstep(0.,14.,abs(l-uShock.z));
   vec2 destino=ip+floor(d/(l+.01)*w*uShock.w+.5);
   if(w>0. && !personaEn(ip) && !personaEn(destino))ip=destino;
 }
 vec3 c=S(ip);
 if(uAb>=.5 && !personaEn(ip)){
   vec2 paso=vec2(floor(min(uAb,2.)+.5),0.);
   if(!personaEn(ip+paso))c.r=S(ip+paso).r;
   if(!personaEn(ip-paso))c.b=S(ip-paso).b;
 }
 vec2 u=(ip+.5)/uR; c+=(texture(b1,u).rgb*.55+texture(b2,u).rgb*.6)*clamp(texelFetch(t,ivec2(clamp(ip,vec2(0.),uR-1.)),0).a,0.,1.); 
 vec2 v=(gl_FragCoord.xy/uS-.5); float vg=dot(v,v); float by=bayer(ip); c*=1.-floor(smoothstep(.12,.62,vg)*10.+by*.6)/10.*.6; 
 c=mix(vec3(dot(c,vec3(.3,.59,.11))),c,uSat); c=c/(1.+max(vec3(0.),c-.78)*.8); 
 float l=dot(c,vec3(.3,.59,.11)); c+=vec3(.012,.0,.03)*(1.-l); c=floor(c*48.+(by-.5)*.35+.5)/48.; c=mix(c,uFlC,uFl);
 if(uWipe<1.){ float d=length(ip-uWc); float r=uWipe*length(uR)*.75; vec2 cell=floor(ip/6.); d=length(cell*6.+3.-uWc)+h21(cell)*26.; if(d>r)c=vec3(.035,.02,.06); else if(d>r-9.)c=uFlC; }
 o=vec4(c,1.); }`;

export class Gfx {
  constructor(canvas) {
    const r = this.r = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
    r.outputColorSpace = THREE.LinearSRGBColorSpace; r.autoClear = false; r.shadowMap.enabled = false; r.setPixelRatio(1);
    this.scene = new THREE.Scene(); this.fx = new THREE.Scene(); this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 90);
    this.sun = new THREE.OrthographicCamera(-15, 15, 15, -15, 1, 70); this.target = new THREE.Vector3(); this.shake = 0; this.kick = new THREE.Vector2();
    this.lights = []; this.zoom = 3; this.wipe = 1; this.shock = { t: 9, p: new THREE.Vector3(), a: 0 }; this.ab = 0; this.sat = 1.08; this.flash = 0; this.flashC = [1, 1, 1];
    this.th = { sunC: [.55, .75, .95], aT: [.24, .3, .42], aB: [.12, .1, .2], s1: [.04, .03, .09], s2: [.12, .16, .3], ray: .35 }; this.dim = 1;
    const N = THREE.NearestFilter, L = THREE.LinearFilter, rt = (f, o = {}) => new THREE.WebGLRenderTarget(4, 4, { minFilter: f, magFilter: f, depthBuffer: false, ...o });
    this.g = rt(N, { count: 2, depthBuffer: true }); this.g.depthTexture = new THREE.DepthTexture(4, 4, THREE.UnsignedIntType);
    this.lit = rt(N, { type: THREE.HalfFloatType }); this.a = rt(L, { type: THREE.HalfFloatType }); this.b = rt(L, { type: THREE.HalfFloatType }); this.c = rt(L, { type: THREE.HalfFloatType }); this.d = rt(L, { type: THREE.HalfFloatType });
    this.s = rt(N, { depthBuffer: true }); this.s.setSize(1536, 1536); this.s.depthTexture = new THREE.DepthTexture(1536, 1536, THREE.UnsignedIntType);
    const q = this.q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); q.frustumCulled = false; this.qs = new THREE.Scene(); this.qs.add(q); this.qc = new THREE.Camera();
    const sm = (f, u) => new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: FS, fragmentShader: f, uniforms: Object.fromEntries(Object.entries(u).map(([k, v]) => [k, v && v.value !== undefined ? v : { value: v }])), depthTest: false, depthWrite: false, blending: THREE.NoBlending });
    const V = () => new THREE.Vector3(), M = () => new THREE.Matrix4();
    this.mL = sm(LIGHT, { t0: this.g.textures[0], t1: this.g.textures[1], tD: this.g.depthTexture, tS: this.s.depthTexture, uInv: M(), uSV: M(), uVP: M(), uR: new THREE.Vector2(), uSun: SUN, uSunC: V(), uAT: V(), uAB: V(), uFog: V(), uSky1: V(), uSky2: V(), uCam: V(), uV: VIEW, uOrg: ENV.uOrg, uL: Array.from({ length: MAXL }, () => new THREE.Vector4()), uLC: Array.from({ length: MAXL }, V), uN: 0, uTime: T, uDim: 1, uRay: .3, uHondo: .6 });
    this.mB = sm(BRIGHT, { t: null }); this.mG = sm(BLUR, { t: null, d: new THREE.Vector2() });
    this.mF = sm(FINAL, { tIds: this.g.textures[1], t: this.lit.texture, b1: this.a.texture, b2: this.c.texture, uR: new THREE.Vector2(), uS: new THREE.Vector2(), uOff: new THREE.Vector2(), uZ: 3, uTime: T, uAb: 0, uSat: 1, uWipe: 1, uWc: new THREE.Vector2(), uFl: 0, uFlC: V(), uVig: V(), uShock: new THREE.Vector4() });
    this.resize();
  }
  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 3), W = Math.max(64, Math.round(innerWidth * dpr)), H = Math.max(64, Math.round(innerHeight * dpr));
    this.dpr = dpr; this.W = W; this.H = H; this.r.setSize(W, H, false);
    const p = W < H; this.zB = Math.max(2, Math.round(Math.min(W / (p ? 190 : 400), H / (p ? 330 : 262)))); this.zE = Math.max(1, Math.min(this.zB - 1, Math.round(this.zB * .78))); if (this.zB > 5) this.zE = this.zB - 2;
    this.w = Math.ceil(W / this.zE / 2) * 2 + 8; this.h = Math.ceil(H / this.zE / 2) * 2 + 8; this.zoom = clamp(this.zoom, this.zE, this.zB);
    for (const t of [this.g, this.lit]) t.setSize(this.w, this.h); const w2 = this.w >> 1, h2 = this.h >> 1; this.a.setSize(w2, h2); this.b.setSize(w2, h2); this.c.setSize(w2 >> 1, h2 >> 1); this.d.setSize(w2 >> 1, h2 >> 1);
    const c = this.cam; c.left = -this.w * U / 2; c.right = -c.left; c.top = this.h * U / 2; c.bottom = -c.top; c.updateProjectionMatrix();
  }
  // punto del mundo -> píxeles CSS
  project(v) { const d = v.clone().sub(this.snap || this.target); const x = d.dot(RIGHT) / U, y = d.dot(UP) / U; const o = this.off || { x: 0, y: 0 }; return [((x - o.x) * this.zoom + this.W / 2) / this.dpr, (this.H / 2 - (y - o.y) * this.zoom) / this.dpr]; }
  unproject(cx, cy, alto = 0) { const x = (cx * this.dpr - this.W / 2) / this.zoom * U, y = (this.H / 2 - cy * this.dpr) / this.zoom * U; const p = this.target.clone().addScaledVector(RIGHT, x).addScaledVector(UP, y); return p.addScaledVector(VIEW, (alto - p.y) / VIEW.y); }
  pass(m, t) { this.q.material = m; this.r.setRenderTarget(t); this.r.render(this.qs, this.qc); }
  render(dt) {
    const r = this.r, th = this.th; T.value += dt;
    // cámara pegada a la rejilla de píxeles; el resto va al ampliado para que el scroll sea suave
    const t = this.target.clone(); const s = this.shake * (this.sacude ?? 1); if (this.shake > 0) { t.addScaledVector(RIGHT, (Math.random() - .5) * s).addScaledVector(UP, (Math.random() - .5) * s); this.shake = Math.max(0, s - dt * (1.2 + s * 6)); }
    t.addScaledVector(RIGHT, this.kick.x).addScaledVector(UP, this.kick.y); this.kick.multiplyScalar(Math.exp(-dt * 14));
    const a = t.dot(RIGHT) / U, b = t.dot(UP) / U, ra = Math.round(a), rb = Math.round(b), sn = t.clone().addScaledVector(RIGHT, (ra - a) * U).addScaledVector(UP, (rb - b) * U); this.snap = sn; this.off = { x: a - ra, y: b - rb };
    const c = this.cam; c.position.copy(sn).addScaledVector(VIEW, 45); c.up.set(0, 1, 0); c.lookAt(sn); c.updateMatrixWorld(); 
    const S = this.sun, u = this.mL.uniforms, sd = SUN.value; const st = new THREE.Vector3(Math.round(t.x), 0, Math.round(t.z)); S.position.copy(st).addScaledVector(sd, 34); S.up.set(0, 1, 0); S.lookAt(st); S.updateMatrixWorld();
    SHBILL.value = 1; r.setRenderTarget(this.s); r.clear(); r.render(this.scene, S); SHBILL.value = 0;
    r.setRenderTarget(this.g); r.setClearColor(0, 0); r.clear(); r.render(this.scene, c);
    u.uSV.value.multiplyMatrices(S.projectionMatrix, S.matrixWorldInverse); u.uVP.value.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse); u.uInv.value.copy(u.uVP.value).invert();
    u.uR.value.set(this.w, this.h); u.uSunC.value.set(...th.sunC); u.uAT.value.set(...th.aT); u.uAB.value.set(...th.aB); u.uSky1.value.set(...th.s1); u.uSky2.value.set(...th.s2); u.uDim.value = this.dim; u.uHondo.value = this.hondo ?? .6; u.uRay.value = th.ray * this.dim;
    const L = this.lights.filter(l => l.i > .01).sort((x, y) => (y.pri || 0) - (x.pri || 0) || x.p.distanceToSquared(this.target) - y.p.distanceToSquared(this.target)).slice(0, MAXL);
    L.forEach((l, i) => { u.uL.value[i].set(l.p.x, l.p.y, l.p.z, l.r); u.uLC.value[i].set(l.c[0] * l.i, l.c[1] * l.i, l.c[2] * l.i); }); u.uN.value = L.length;
    this.pass(this.mL, this.lit);
    r.setRenderTarget(this.lit); r.render(this.fx, c);
    const B = this.mB.uniforms, G = this.mG.uniforms; B.t.value = this.lit.texture; this.pass(this.mB, this.b);
    G.t.value = this.b.texture; G.d.value.set(1 / this.a.width, 0); this.pass(this.mG, this.a); G.t.value = this.a.texture; G.d.value.set(0, 1 / this.a.height); this.pass(this.mG, this.b); 
    G.t.value = this.b.texture; G.d.value.set(0, 0); this.pass(this.mG, this.a);
    G.d.value.set(2.2 / this.c.width, 0); this.pass(this.mG, this.d); G.t.value = this.d.texture; G.d.value.set(0, 2.2 / this.c.height); this.pass(this.mG, this.c);
    const F = this.mF.uniforms; F.uR.value.set(this.w, this.h); F.uS.value.set(this.W, this.H); F.uOff.value.set(this.off.x, this.off.y); F.uZ.value = this.zoom; F.uAb.value = this.ab; F.uSat.value = this.sat; F.uWipe.value = this.wipe; F.uFl.value = this.flash; F.uFlC.value.set(...this.flashC);
    const px = p => { const d = p.clone().sub(sn); return [d.dot(RIGHT) / U + this.w / 2, d.dot(UP) / U + this.h / 2]; };
    this.shock.t += dt; const k = this.shock.t / .45; F.uShock.value.set(...px(this.shock.p), k < 1 ? k * 150 + 1 : 0, this.shock.a * (1 - k)); F.uWc.value.set(...px(this.wipeAt || t));
    this.pass(this.mF, null);
  }
}
