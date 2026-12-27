// Partículas de píxel, tajos, ondas, haces y luces efímeras
import * as THREE from '../vendor/three.module.min.js';
import { U, T, RIGHT, UP, VIEW, BACK } from './gfx.js';
import { clamp, lerp, hex, TAU } from '../nucleo/util.js';
const N = 2600;
export const RAMP = {
  normal: [0xffffff, 0xf0ece0, 0xc8c4b0, 0x98907c, 0x605848, 0x302a28], agua: [0xffffff, 0xc8f0ff, 0x78c8ff, 0x3c88e8, 0x2850a8, 0x182858], electrico: [0xffffff, 0xfffcc0, 0xffe858, 0xffc020, 0xc07818, 0x583418], hielo: [0xffffff, 0xe0ffff, 0xa0ecf0, 0x60b8d8, 0x3878a8, 0x203c60],
  lucha: [0xfff4e0, 0xffc090, 0xf07850, 0xc84038, 0x7c2430, 0x401828], veneno: [0xfff0ff, 0xf0b0ff, 0xc870e0, 0x8c40b0, 0x542470, 0x2c1440], tierra: [0xfff8d8, 0xf0d890, 0xd8a858, 0xa87438, 0x6c4828, 0x38241c], volador: [0xffffff, 0xe0e8ff, 0xb0c0ff, 0x8090e0, 0x5058a0, 0x282c58],
  psiquico: [0xffffff, 0xffd0e4, 0xff88b0, 0xe04888, 0x902868, 0x48183c], bicho: [0xfcffd0, 0xe0f078, 0xb0c838, 0x788c20, 0x485818, 0x243010], roca: [0xfff8e0, 0xe0cca0, 0xb89c68, 0x887048, 0x584830, 0x30281c], fantasma: [0xf0e0ff, 0xb896f0, 0x7a52c8, 0x4a2c8c, 0x2a1858, 0x160c34],
  dragon: [0xffffff, 0xc8c8ff, 0x8c80ff, 0x5c48e0, 0x382890, 0x1c1448], siniestro: [0xffe8f0, 0xd890a8, 0x985870, 0x603850, 0x382438, 0x1c1020], acero: [0xffffff, 0xe4e8f4, 0xb4bcd4, 0x808aa8, 0x505870, 0x2a2c40], hada: [0xffffff, 0xffe0f4, 0xffa8d8, 0xe870b0, 0xa04480, 0x502048],
  fuego: [0xfffbd8, 0xfff0a0, 0xffb838, 0xff7a2e, 0xc83a22, 0x5a1c30], sombra: [0xf0e0ff, 0xb896f0, 0x7a52c8, 0x4a2c8c, 0x2a1858, 0x160c34], luz: [0xffffff, 0xfff6d0, 0xffe08a, 0xffb84a, 0xd0782e, 0x70402c],
  piedra: [0xf0f0ff, 0xc4c8dc, 0x9298b4, 0x686c8c, 0x44445e, 0x2a2840], planta: [0xf4ffc0, 0xc9ec74, 0x7cba4c, 0x3f8c46, 0x1f5a40, 0x123430], vinculo: [0xffffff, 0xd8fff4, 0x8af0dc, 0x48c0c8, 0x2878a0, 0x1c3c68], polvo: [0xd8cfc8, 0xb0a4a4, 0x857a88, 0x5c5468, 0x3c364c, 0x262034], sangre: [0xffffff, 0xffd0c0, 0xff7060, 0xd03048, 0x801c40, 0x401030]
};
// Rampa para un tipo que no la tenga dibujada: de blanco a oscuro pasando por su color
export function registraRampa(id, color) { if (RAMP[id] || !color) return; const n = parseInt(color.slice(1), 16), c = [n >> 16, n >> 8 & 255, n & 255], m = (d, k) => c.reduce((s, v, i) => s | Math.round(v + (d - v) * k) << 16 - 8 * i, 0); RAMP[id] = [0xffffff, m(255, .7), m(255, .3), m(0, .15), m(0, .45), m(0, .75)]; }
export class Fx {
  constructor(gfx) {
    this.g = gfx; this.P = []; this.free = []; this.quads = []; this.lights = [];
    const geo = this.geo = new THREE.BufferGeometry(); this.pos = new Float32Array(N * 3); this.col = new Float32Array(N * 4); this.siz = new Float32Array(N * 2);
    geo.setAttribute('position', new THREE.BufferAttribute(this.pos, 3)); geo.setAttribute('acol', new THREE.BufferAttribute(this.col, 4)); geo.setAttribute('asz', new THREE.BufferAttribute(this.siz, 2));
    this.uR = { value: new THREE.Vector2() }; this.tD = { value: gfx.g.depthTexture };
    const m = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
      uniforms: { uR: this.uR, tD: this.tD },
      vertexShader: `in vec4 acol;in vec2 asz;out vec4 vC;flat out float vS;flat out float vA;void main(){vC=acol;vS=asz.x;vA=asz.y;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);gl_PointSize=asz.x;}`,
      fragmentShader: `precision highp float;in vec4 vC;flat in float vS;flat in float vA;out vec4 o;uniform sampler2D tD;uniform vec2 uR;void main(){ if(texelFetch(tD,ivec2(gl_FragCoord.xy),0).r<gl_FragCoord.z-.0012)discard; vec2 d=abs(gl_PointCoord-.5)*2.; if(vS>3.5&&d.x+d.y>1.45)discard; if(vC.a<=0.)discard; o=vec4(vC.rgb*vC.a,vA*vC.a);}` });
    this.pts = new THREE.Points(geo, m); this.pts.frustumCulled = false; this.pts.renderOrder = 5; gfx.fx.add(this.pts);
    const FQ = `precision highp float;in vec2 vU;in vec3 vW;out vec4 o;uniform sampler2D tD;uniform vec3 uC,uC2;uniform float uK,uT,uA,uS,uTime;uniform int uType;
    float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);} float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
    void main(){ if(texelFetch(tD,ivec2(gl_FragCoord.xy),0).r<gl_FragCoord.z-uS)discard; vec2 p=(vU-.5)*2.; float r=length(p),a=atan(p.y,p.x),v=0.,w=0.; float by=h(floor(gl_FragCoord.xy));
     if(uType==0){ float e=uK; float n=vn(vec2(a*3.,uK*4.))*.10; float d=e-r+n; v=step(0.,d)*step(d,.30*(1.-uK)+.02); w=step(d,.07)*v; }
     else if(uType==1){ // tajo en media luna
       float t=(a+3.1416)/6.2832; float hd=uK*1.5; float tl=max(0.,uK*1.9-.75); float in1=step(tl*.75,t)*step(t,hd*.75); float th=.36*sin(clamp((t/.75-tl)/max(.01,min(1.,hd)-tl),0.,1.)*3.1416); float d=abs(r-.8+th*.3); v=in1*step(d,th*.6)*step(.12,vn(vec2(t*18.,r*9.))+.25*(1.-uK)); w=step(d,th*.25)*v; }
     else if(uType==2){ // círculo de duelo en el suelo
       float seg=step(.18,fract(a*4.7746+uTime*.25)); float e=r-uK; v=step(abs(e),.014)*seg; v=max(v,step(abs(e+.05),.005)); v=max(v,step(abs(r-uK*.9),.012)*step(.86,fract(a*2.5465-uTime*.1))); v*=.85; w=0.; if(r<uK&&v<.5&&by<.0)v=.1; }
     else if(uType==3){ // haz
       float d=abs(p.y); float n=vn(vec2(p.x*6.-uTime*22.,p.y*2.)); float th=(.75-.5*uK)*(.6+.4*n); v=step(d,th)*step(p.x*.5+.5,uT); w=step(d,th*.45)*v; }
     else if(uType==4){ v=step(r,1.)*(floor((1.-r)*4.+by*.9)/4.)*(1.-uK); w=step(r,.2)*(1.-uK); }
     else if(uType==5){ // anillo de reflejo que se cierra
       float R=mix(1.,.36,min(uK,1.)); v=step(abs(r-R),.035)+step(abs(r-.36),.02)*.7; w=step(abs(r-R),.018)*step(.86,uK); }
     else if(uType==6){ // destello en estrella
       
       float s=max(step(abs(p.x)*9.+abs(p.y),1.-uK),step(abs(p.y)*9.+abs(p.x),1.-uK)); v=max(s,step(r,.28*(1.-uK))); w=max(step(r,.16*(1.-uK)),step(abs(p.x*p.y),.004)*v); }
     else if(uType==7){ v=step(r,1.)*.42; o=vec4(0.,0.,0.,v*uA*(.6+.4*step(r,.75)));return; }
     v=min(v,1.)*uA; if(v<=.003)discard; vec3 c=mix(uC,uC2,w); o=vec4(c*v,v*.35);}`;
    for (let i = 0; i < 48; i++) {
      const mm = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, side: THREE.DoubleSide, transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, vertexShader: `out vec2 vU;out vec3 vW;void main(){vU=uv;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`, fragmentShader: FQ,
        uniforms: { tD: this.tD, uC: { value: new THREE.Vector3() }, uC2: { value: new THREE.Vector3(1, 1, 1) }, uK: { value: 0 }, uT: { value: 1 }, uA: { value: 1 }, uS: { value: .002 }, uType: { value: 0 }, uTime: T } });
      const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mm); q.frustumCulled = false; q.visible = false; gfx.fx.add(q); this.quads.push({ m: q, on: false });
    }
  }
  p(x, y, z, o) { if (this.P.length >= N) this.P.shift(); const q = { x, y, z, vx: 0, vy: 0, vz: 0, g: 0, dr: 0, l: 1, t: 0, s: 2, s2: 1, ramp: 'fuego', a: 1, r0: 0, r1: 1, add: 1, sw: 0, ...o }; q.R = RAMP[q.ramp]; this.P.push(q); return q; }
  burst(p, n, ramp, sp = 3, o = {}) { for (let i = 0; i < n; i++) { const a = Math.random() * TAU, e = Math.random() * Math.PI - .4, v = sp * (.3 + Math.random() * .9); this.p(p.x, p.y, p.z, { vx: Math.cos(a) * Math.cos(e) * v, vy: Math.sin(e) * v + (o.up || 0), vz: Math.sin(a) * Math.cos(e) * v, g: o.g ?? -7, dr: o.dr ?? 1.5, l: (o.l || .55) * (.5 + Math.random() * .8), s: o.s || 3, ramp, floor: 1, ...(o.x || {}) }); } }
  flame(p, r, n, ramp = 'fuego', h = 1) { for (let i = 0; i < n; i++) this.p(p.x + (Math.random() - .5) * r, p.y + Math.random() * .1, p.z + (Math.random() - .5) * r, { vy: (1.2 + Math.random() * 1.8) * h, vx: (Math.random() - .5) * .5, vz: (Math.random() - .5) * .5, l: .35 + Math.random() * .4, s: 5, s2: 1, ramp, dr: 1 }); }
  // brotes que suben, restos que caen, chorro de suelo, cresta de ola y chispazo quebrado
  rise(p, r, ramp, n = 20) { for (let i = 0; i < n; i++) { const a = Math.random() * TAU; this.p(p.x + Math.cos(a) * r, Math.random() * .3, p.z + Math.sin(a) * r, { vy: 1.4 + Math.random() * 2, l: .45 + Math.random() * .4, s: 5, s2: 1, ramp, dr: .6 }); } }
  fall(p, r, ramp, n = 12, h = 2) { for (let i = 0; i < n; i++) this.p(p.x + (Math.random() - .5) * r * 2, h + Math.random() * .4, p.z + (Math.random() - .5) * r * 2, { vy: -2 - Math.random() * 2, l: .4 + Math.random() * .3, s: 4, s2: 2, ramp }); }
  pillar(p, r, ramp, n = 40) { for (let i = 0; i < n; i++) { const a = Math.random() * TAU, k = Math.random() * r; this.p(p.x + Math.cos(a) * k, .05, p.z + Math.sin(a) * k, { vx: Math.cos(a) * 1.4, vz: Math.sin(a) * 1.4, vy: 4 + Math.random() * 7, g: -13, l: .5 + Math.random() * .5, s: 7, s2: 2, ramp, floor: 1, add: i % 2, r0: .15 }); } }
  wave(p, w, ramp, h = 1, n = 16) { for (let i = 0; i < n; i++) { const k = (Math.random() - .5) * w * 2, y = Math.random() * h * (1 - (k / w / 1.2) ** 2), j = (Math.random() - .5) * .5 - y * .35; this.p(p.x + BACK.x * k + RIGHT.x * j, Math.max(.05, y), p.z + BACK.z * k + RIGHT.z * j, { vy: .8 + Math.random(), g: -6, l: .18 + Math.random() * .2, s: 8, s2: 3, ramp, add: i % 3 ? 0 : 1, a: .9, r0: y > h * .55 ? .05 : .3 }); } }
  zap(a, b, ramp) { let j = 0; for (let i = 0; i <= 34; i++) { const t = i / 34; if (i % 4 === 0) j = (Math.random() - .5) * .7; this.p(lerp(a.x, b.x, t) + RIGHT.x * j, lerp(a.y, b.y, t), lerp(a.z, b.z, t) + RIGHT.z * j, { l: .16 + Math.random() * .1, s: 5, s2: 2, ramp }); } }
  dust(p, n = 8, sp = 1.6) { for (let i = 0; i < n; i++) { const a = Math.random() * TAU; this.p(p.x, .05, p.z, { vx: Math.cos(a) * sp * Math.random(), vz: Math.sin(a) * sp * Math.random(), vy: .3 + Math.random() * .6, dr: 3, l: .35 + Math.random() * .3, s: 4, s2: 1, ramp: 'polvo', add: 0, a: .55, r0: .1 }); } }
  quad(type, o) { const q = this.quads.find(q => !q.on) || this.quads[0]; q.on = true; q.t = 0; q.o = { d: .4, k0: 0, k1: 1, a: 1, ...o }; const u = q.m.material.uniforms; u.uType.value = type; const R = o.ramp && RAMP[o.ramp]; u.uC.value.set(...(o.c || hex(R[3]))); u.uC2.value.set(...(o.c2 || hex(R[0]))); u.uT.value = 1; u.uS.value = o.top ? 1 : .002; q.m.renderOrder = o.order || 1; q.m.quaternion.identity(); q.m.scale.setScalar(o.s || 1); q.m.position.copy(o.p); if (o.flat) q.m.rotation.set(-Math.PI / 2, 0, o.rot || 0); else { const m = new THREE.Matrix4().makeBasis(RIGHT, UP, VIEW); q.m.quaternion.setFromRotationMatrix(m); q.m.rotateZ(o.rot || 0); if (o.sx) q.m.scale.x *= o.sx; if (o.sy) q.m.scale.y *= o.sy; } q.m.visible = true; return q; }
  ring(p, s, ramp, d = .45) { return this.quad(0, { p: new THREE.Vector3(p.x, .04, p.z), s, ramp, d, flat: 1 }); }
  slash(p, s, ramp, rot = 0, d = .26, flip = 1) { return this.quad(1, { p: p.clone().addScaledVector(VIEW, .8), s, ramp, d, rot, sy: flip * .75, order: 6, top: 1 }); }
  star(p, s, ramp, d = .16) { return this.quad(6, { p: p.clone().addScaledVector(VIEW, .9), s, ramp, d, rot: Math.random(), order: 7, top: 1 }); }
  glow(p, s, ramp, d = .3) { return this.quad(4, { p, s, ramp, d, order: 0, top: 1, a: .5 }); }
  light(p, c, r, i, d) { const l = { p: p.clone(), c, r, i, i0: i, d, t: 0, pri: 1 }; this.lights.push(l); this.g.lights.push(l); return l; }
  update(dt) {
    let k = 0; this.uR.value.set(this.g.w, this.g.h); const A = this.P;
    for (let i = 0; i < A.length; i++) {
      const q = A[i]; q.t += dt; if (q.t >= q.l) continue; const f = Math.exp(-q.dr * dt);
      if (q.to) { const t = q.t / q.l, e = t * t; q.x = lerp(q.x0 ??= q.x, q.to.x, e) + Math.sin(t * Math.PI) * q.vx; q.y = lerp(q.y0 ??= q.y, q.to.y, e) + Math.sin(t * Math.PI) * q.vy; q.z = lerp(q.z0 ??= q.z, q.to.z, e) + Math.sin(t * Math.PI) * q.vz; }
      else { q.vx *= f; q.vz *= f; q.vy = q.vy * f + q.g * dt; if (q.sw) { q.vx += Math.sin(T.value * 1.3 + q.z * 3) * q.sw * dt; q.vz += Math.cos(T.value * 1.1 + q.x * 3) * q.sw * dt; } q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; if (q.floor && q.y < .03 && q.vy < 0) { q.y = .03; q.vy *= -.35; q.vx *= .6; q.vz *= .6; } }
      const t = q.t / q.l, c = q.R, ci = clamp(lerp(q.r0, q.r1, t) * 5.99, 0, 5) | 0, h = c[ci]; const j = k * 3, m = k * 4;
      this.pos[j] = q.x; this.pos[j + 1] = q.y; this.pos[j + 2] = q.z; const gl = q.add ? 1.15 : .8; this.col[m] = (h >> 16) / 255 * gl; this.col[m + 1] = (h >> 8 & 255) / 255 * gl; this.col[m + 2] = (h & 255) / 255 * gl; this.col[m + 3] = q.fade ? q.a * Math.sin(Math.min(1, t) * Math.PI) : q.a; this.siz[k * 2] = Math.max(1, Math.round(lerp(q.s, q.s2, t))); this.siz[k * 2 + 1] = q.add ? .35 : 1; A[k++] = q;
    }
    A.length = k; this.geo.setDrawRange(0, k); for (const n in this.geo.attributes) this.geo.attributes[n].needsUpdate = true;
    for (const q of this.quads) if (q.on) { q.t += dt; const t = q.t / q.o.d; if (t >= 1 || q.kill) { q.on = false; q.kill = false; q.m.visible = false; continue; } const u = q.m.material.uniforms; u.uK.value = q.o.hold ? q.o.k1 : lerp(q.o.k0, q.o.k1, q.o.lin ? t : 1 - (1 - t) ** 2); u.uA.value = q.o.a * (q.o.fade ? 1 - t : 1); if (q.o.upd) q.o.upd(q, t); }
    this.lights = this.lights.filter(l => { l.t += dt; l.i = l.i0 * Math.max(0, 1 - l.t / l.d); if (l.t >= l.d) { this.g.lights.splice(this.g.lights.indexOf(l), 1); return false; } return true; });
  }
}
