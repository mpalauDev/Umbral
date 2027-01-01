import { kami, esculpeKami } from './kami.js';
import { adorna } from './guardianes.js';
// Modelos propios esculpidos: la farolera (jugadora) y el jefe
import * as THREE from '../vendor/three.module.min.js';
import { Sculpt, rig } from './sculpt.js';
import { mat, U } from './gfx.js';
import { clamp, damp, lerp, angDiff } from '../nucleo/util.js';

// ---------- Farolera
const HB = { root: [null, 0, 0, 0], hips: ['root', 0, .62, 0], chest: ['hips', 0, .92, 0], head: ['chest', 0, 1.2, .02], armL: ['chest', .24, 1.08, .02], handL: ['armL', .33, .8, .06], armR: ['chest', -.24, 1.08, .02], handR: ['armR', -.33, .8, .06], legL: ['hips', .12, .56, 0], footL: ['legL', .12, .28, 0], legR: ['hips', -.12, .56, 0], footR: ['legR', -.12, .28, 0], c1: ['chest', 0, 1.02, -.16], c2: ['c1', 0, .72, -.26], c3: ['c2', 0, .42, -.32], s1: ['chest', .1, 1.16, -.2], s2: ['s1', .16, 1.14, -.48], s3: ['s2', .2, 1.1, -.78], lamp: ['handR', -.36, .74, .3] };
let hg;
export function hero() {
  if (!hg) {
    const s = new Sculpt(HB), C = 0x2f7d76, D = 0x1b5a5f, K = 0x2a2140, L = 0xffb35c;
    s.cone('chest', [0, 1.1, 0], .15, [0, .66, 0], .23, C, .1).cone('hips', [0, .72, 0], .24, [0, .5, 0], .28, C, .08)
      .cone('c1', [0, 1.05, -.1], .16, [0, .74, -.2], .22, D, .1).cone('c2', [0, .74, -.2], .22, [0, .42, -.28], .26, D, .1).cone('c3', [0, .42, -.28], .24, [0, .2, -.34], .2, D, .08)
      .ball('head', [0, 1.45, -.03], [.31, .31, .32], C, .1).cone('head', [0, 1.6, -.14], .2, [0, 1.76, -.42], .06, C, .14).ball('head', [0, 1.41, .12], [.225, .215, .2], 0xf6d9b8, .02)
      .ball('head', [0, 1.56, .2], [.2, .1, .13], 0xf4f0ff, .03).cone('head', [.1, 1.58, .27], .07, [.17, 1.4, .3], .03, 0xf4f0ff, .03, false).cone('head', [-.08, 1.6, .27], .07, [-.2, 1.44, .27], .03, 0xd8cff0, .03, false)
      .cone('armL', [.2, 1.08, .02], .1, [.32, .84, .05], .085, C, .06).ball('handL', [.34, .77, .08], .075, 0xf6d9b8, .02)
      .cone('legL', [.12, .56, 0], .1, [.12, .3, 0], .085, K, .05).cone('footL', [.12, .24, 0], .095, [.12, .08, .05], .105, 0x6e3a2c, .04).ball('footL', [.12, .07, .1], [.1, .07, .15], 0x6e3a2c, .04)
      .cone('chest', [.0, 1.18, .02], .2, [0, 1.12, .02], .22, 0xff7a2e, .02)
      .cone('s1', [.08, 1.16, -.18], .09, [.16, 1.14, -.46], .085, 0xff7a2e, .05).cone('s2', [.16, 1.14, -.46], .085, [.2, 1.1, -.76], .08, 0xe85a28, .05).cone('s3', [.2, 1.1, -.76], .08, [.24, 1.06, -1.0], .03, 0xffb838, .05);
    s.orb('head', [.095, 1.4, .305], [.034, .055, .03], 0x1a1228, 0, true).orb('head', [.108, 1.425, .33], [.013, .017, .012], 0xffffff, .7, true).orb('head', [.16, 1.335, .275], [.035, .018, .02], 0xf09080, 0, true)
      .orb('chest', [0, 1.05, .24], [.05, .05, .03], 0xffe08a, .8, false);
    s.spot([0, .52, .1], [.5, .06, .5], 0xffb35c).spot([0, .2, -.34], [.4, .06, .4], 0xffb35c);
    // vara y farol
    const pole = (a, b, r, c, bn = 'handR') => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), g = new THREE.CylinderGeometry(r, r, A.distanceTo(B), 6); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize())); g.translate(...A.add(B).multiplyScalar(.5).toArray()); s.geo(bn, g, c); };
    pole([-.36, .3, .1], [-.36, 1.62, .1], .032, 0x70482e); pole([-.36, 1.6, .1], [-.36, 1.66, .42], .028, 0x70482e); s.orb('handR', [-.36, 1.63, .1], .055, 0xffb84a, 0, false);
    // la bola que cuelga de la vara: media de color, media clara y la faja, con su cierre delante
    const bola = (g, c, e = 0) => { g.translate(-.36, 1.36, .42); s.geo('lamp', g, c, e); }, media = arriba => new THREE.SphereGeometry(.15, 12, 6, 0, Math.PI * 2, arriba ? 0 : Math.PI / 2, Math.PI / 2);
    bola(media(true), 0xffb84a, .85); bola(media(false), 0xfff6d0, .85); bola(new THREE.CylinderGeometry(.157, .157, .035, 12), 0x3a2030); bola(new THREE.SphereGeometry(.05, 8, 6).translate(0, 0, .14), 0xfff6d0, 1); bola(new THREE.CylinderGeometry(.015, .015, .14, 4).translate(0, .21, 0), 0x3a2030);
    HB.lamp = ['handR', -.36, 1.62, .42]; s.bones = HB; hg = s.build(.028);
  }
  const m = rig(hg, HB, mat({}, 12)); m.st = { ph: 0, spd: 0, sw: 9, yr: 0, py: 0, lag: 0, cast: 0 };
  m.pose = (dt, o) => { // o: velocidad 0..1, swing 0..1 (o>1 inactivo), cast 0..1
    const B = m.B, s = m.st; s.spd = damp(s.spd, o.spd, 14, dt); s.ph += dt * (3 + 9 * s.spd) * (o.prisa || 1) * (s.spd > .05 ? 1 : 0); s.t = (s.t || 0) + dt; const t = s.t, k = s.spd, S = Math.sin(s.ph), C = Math.cos(s.ph), br = Math.sin(t * 2.4);
    const dy = angDiff(s.py, m.rotation.y); s.py = m.rotation.y; s.lag = damp(s.lag, clamp(-dy / Math.max(dt, .004) * .07, -.9, .9), 9, dt); s.cast = damp(s.cast, o.cast || 0, 12, dt);
    B.hips.position.y = B.hips.rest.y + Math.abs(C) * .07 * k + br * .008; B.hips.rotation.set(.16 * k, S * .12 * k, C * .05 * k); B.chest.rotation.set(.06 * k + br * .015, -S * .2 * k, 0); B.head.rotation.set(-.14 * k - s.cast * .15, S * .08 * k + Math.sin(t * .7) * .06 * (1 - k), 0);
    B.legL.rotation.x = S * .95 * k; B.legR.rotation.x = -S * .95 * k; B.footL.rotation.x = Math.max(0, -C) * 1.2 * k; B.footR.rotation.x = Math.max(0, C) * 1.2 * k;
    B.armL.rotation.set(-S * .8 * k + br * .03 - s.cast * 2.1, 0, .12 + s.cast * .3); B.handL.rotation.x = -.35 * k;
    let ax = S * .25 * k - .25 - .2 * k - s.cast * .5, ay = 0; if (o.swing <= 1) { const w = o.swing, a = w < .25 ? w / .25 : 1, q = w < .25 ? 0 : clamp((w - .25) / .3); ax = lerp(ax, -1.4, a * (1 - clamp((w - .75) / .25))); ay = (-1.2 * a + 2.8 * (1 - (1 - q) ** 3)) * (1 - clamp((w - .7) / .3)); B.chest.rotation.y = ay * .45; }
    B.armR.rotation.set(ax, ay, -.12); B.handR.rotation.set(-ax * .8, 0, 0); B.lamp.rotation.set(Math.sin(t * 3 + s.ph) * .12 + .2 * k + ax * .2, 0, Math.sin(t * 2.1) * .1 + s.lag);
    const f = .35 * k; B.c1.rotation.set(.12 + f + br * .02, s.lag * .3, s.lag * .25); B.c2.rotation.set(f * .7 + Math.sin(t * 5 + s.ph) * .08 * (.3 + k), 0, s.lag * .3); B.c3.rotation.set(f * .4 + Math.sin(t * 5 - 1 + s.ph) * .14 * (.3 + k), 0, s.lag * .35);
    const dr = (1 - k) * -.95; B.s1.rotation.set(dr * .75, s.lag * .5, 0); B.s2.rotation.set(dr * .35 + Math.sin(t * 6) * .2 * (.25 + k), s.lag * .6, 0); B.s3.rotation.set(Math.sin(t * 6 - 1.2) * .3 * (.25 + k), s.lag * .6, 0);
    // o.cae: morir. Hasta .5 hinca las rodillas y agacha la cabeza; de ahí a 1 se desploma de lado y suelta los brazos
    const u = clamp((o.cae || 0) * 2), w = clamp((o.cae || 0) * 2 - 1), q = u * (1 - w * .6); B.root.rotation.z = -1.42 * w; B.root.position.y = .24 * w;
    if (u) { B.hips.position.y -= .27 * u * (1 - w); B.chest.rotation.x += .4 * q; B.head.rotation.x += .5 * q; B.legL.rotation.x = -.15 * u - .5 * w; B.legR.rotation.x = -.1 * u; B.footL.rotation.x = 1.55 * u - .5 * w; B.footR.rotation.x = 1.55 * u - .9 * w; B.armL.rotation.set(-.3 * u - .7 * w, 0, .12 + .5 * w); B.armR.rotation.set(-.25 - .5 * u, 0, -.12 + .35 * w); }
  };
  return m;
}

// ---------- El Farolero, jefe
const FB = { root: [null, 0, 0, 0], body: ['root', 0, 1.3, 0], chest: ['body', 0, 2.3, .1], neck: ['chest', 0, 2.85, .45], head: ['neck', 0, 3.05, .8], jaw: ['head', 0, 2.9, .85], armL: ['chest', .75, 2.55, .15], foreL: ['armL', 1.25, 1.8, .4], handL: ['foreL', 1.35, 1.0, .85], armR: ['chest', -.75, 2.55, .15], foreR: ['armR', -1.25, 1.8, .4], handR: ['foreR', -1.35, 1.0, .85], h1: ['root', 0, .7, -.3], l1L: ['head', .98, 4.35, .55], l1R: ['head', -.98, 4.35, .55], l2L: ['head', 1.45, 3.75, .7], l2R: ['head', -1.45, 3.75, .7] };
const guardianes = new Map();
export function boss(id = null) {
  if (!guardianes.has(id)) {
    const brillo = { zarzal:0xb8ed45, brasal:0xff7822, nacar:0x60ffe8, eclipse:0xff64d4 }[id];
    const luz = brillo ?? 0xff5a7a;
    const s = new Sculpt(FB), A = 0x4c3078, B = 0x6a44a0, D = 0x32205c, H = 0xf4e8d0, H2 = 0xccb098;
    if (kami.has(id)) esculpeKami(s,id);
    else {
    s.cone('chest', [0, 2.55, .05], .62, [0, 1.6, -.05], .72, A, .3).cone('body', [0, 1.6, -.05], .74, [0, .7, -.1], .98, A, .3).cone('h1', [0, .8, -.25], .95, [0, .25, -.45], 1.1, D, .25)
      .ball('chest', [.5, 2.62, .05], [.48, .36, .48], B, .2).ball('chest', [0, 2.72, -.25], [.6, .45, .5], B, .25).cone('neck', [0, 2.7, .3], .36, [0, 2.98, .72], .24, D, .2)
      .ball('head', [0, 3.14, .8], [.34, .32, .38], H, .1).cone('head', [0, 3.06, 1.0], .23, [0, 2.86, 1.5], .13, H, .12).cone('jaw', [0, 2.86, .95], .13, [0, 2.7, 1.38], .08, H2, .06);
    if (brillo) adorna(s,id,luz);
    else s.cone('head', [.2, 3.38, .7], .1, [.62, 3.85, .5], .11, H2, .06, true).cone('head', [.62, 3.85, .5], .11, [.98, 4.5, .5], .075, H2, .05, true).cone('head', [.62, 3.85, .5], .1, [1.42, 3.98, .72], .07, H2, .05, true).cone('head', [.8, 4.15, .5], .055, [.55, 4.75, .42], .035, H2, .04, true).cone('head', [.98, 4.5, .5], .05, [1.25, 4.95, .4], .035, H2, .04, true).cone('head', [1.1, 3.93, .62], .05, [1.35, 4.4, .5], .035, H2, .04, true);
    s.cone('armL', [.72, 2.55, .12], .27, [1.25, 1.85, .38], .2, A, .15).cone('foreL', [1.25, 1.85, .38], .2, [1.34, 1.15, .78], .27, id === 'zarzal' ? 0x784735 : B, .1).ball('handL', [1.36, .98, .88], [.19, .17, .2], D, .06);
    for (const [x, z] of [[1.2, 1.0], [1.32, 1.1], [1.46, 1.08], [1.56, .96]]) s.spike('handL', [x, .98, z - .08], [x + (x - 1.36) * .35, .42, z + .24], .075, H, 0, true, 1, luz);
    for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2, r = 1.25, c = Math.cos(a), q = Math.sin(a); s.spike('h1', [c * r * .82, .5, q * r * .82 - .4], [c * r * 1.28, -.02 + (i % 3) * .1, q * r * 1.28 - .45], .27, i % 2 ? D : A, 0, false, .5); }
    s.orb('head', [.17, 3.12, 1.09], [.1, .075, .07], 0x180c28, 0, true).orb('head', [.17, 3.12, 1.14], [.05, .04, .045], luz, 1, true).orb('head', [.05, 2.92, 1.6], [.03, .05, .03], 0x3a2030, 0, true);
    s.spot([0, 3.42, .95], [.09, .22, .3], luz, false, .9).spot([0, 2.1, .72], [.1, .34, .3], luz, false, .9).spot([.2, 1.85, .72], [.05, .22, .3], brillo ?? 0xd8407a, true, .8).spot([.4, 1.5, .8], [.05, .3, .4], brillo ?? 0xd8407a, true, .7);
    const lan = (b, x, y, z) => { for (const q of [1, -1]) { const bb = b + (q > 0 ? 'L' : 'R'), P = (g, dy, c, e) => { g.translate(x * q, y + dy, z); s.geo(bb, g, c, e); }; P(new THREE.CylinderGeometry(.018, .018, .3, 4), -.15, 0x3a2030, 0); P(new THREE.ConeGeometry(.2, .14, 6), -.34, 0x3a2030, 0); P(new THREE.CylinderGeometry(.14, .14, .3, 6), -.55, brillo ?? 0xff8a5a, 1); P(new THREE.CylinderGeometry(.06, .06, .31, 5), -.55, 0xfff0d0, 1); P(new THREE.CylinderGeometry(.18, .16, .06, 6), -.72, 0x3a2030, 0); } };
    if (!brillo) lan('l1', .98, 4.45, .55); lan('l2', 1.45, id === 'brasal' ? 3.49 : 3.98, .7);
    }
    guardianes.set(id,s.build(.05));
  }
  const m = rig(guardianes.get(id), FB, mat({}, 20)); m.st = { t: 0, a: 0 };
  m.pose = (dt, o = {}) => { const B = m.B, s = m.st; s.t += dt; const t = s.t; s.w = damp(s.w || 0, o.wind || 0, 14, dt); s.h = damp(s.h || 0, o.hit || 0, 22, dt); s.c = damp(s.c || 0, o.cast || 0, 9, dt); const w = s.w, c = s.c, br = Math.sin(t * 1.5);
    B.body.position.y = B.body.rest.y + br * .05; B.body.rotation.x = -.18 * w + .4 * s.h - .1 * c; B.chest.rotation.set(-.22 * w + .35 * s.h - .15 * c + br * .025, -.35 * w + .3 * s.h, 0); B.neck.rotation.set(.1 * br * .4 - .25 * c + .2 * s.h, 0, 0); B.head.rotation.set(.08 * Math.sin(t * 1.1) - .25 * c, Math.sin(t * .6) * .12, Math.sin(t * .8) * .05); B.jaw.rotation.x = .1 + .55 * c + .4 * s.h;
    B.armR.rotation.set(-1.9 * w + .5 * s.h + .06 * br - 1.5 * c, 0, -.1 - .5 * c); B.foreR.rotation.set(-.5 * w - .5 * s.h - .4 * c, 0, 0); B.handR.rotation.x = .4 * w; B.armL.rotation.set(-.2 * w + .05 * br - 1.5 * c, 0, .1 + .5 * c); B.foreL.rotation.set(-.25 * w - .4 * c, 0, 0); B.h1.rotation.set(.05 * br, 0, 0);
    for (const n of ['l1L', 'l1R', 'l2L', 'l2R']) B[n].rotation.set(Math.sin(t * 2 + n.length + n.charCodeAt(1)) * .15 - w * .2, 0, Math.sin(t * 1.6 + n.charCodeAt(2)) * .18); };
  return m;
}
