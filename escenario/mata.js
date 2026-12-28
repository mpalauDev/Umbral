// Mata de hierba alta de las salas de captura: dentro se esconden dos criaturas y se nota dónde, porque las briznas se agitan.
import * as THREE from '../vendor/three.module.min.js';
import { hex } from '../nucleo/util.js';

const N = 46, RADIO = 1.25, UP = new THREE.Vector3(0, 1, 0);
// Un manojo de briznas anchas y dobladas, para que se lea como hierba alta desde lejos
function manojo() {
  const p = [], c = [], ix = []; for (let b = 0; b < 7; b++) {
    const a = b * 2.4, r = .04 + b * .025, x = Math.cos(a) * r, z = Math.sin(a) * r, w = .065, h = .72 + (b % 3) * .17, lx = Math.cos(a) * .2, lz = Math.sin(a) * .2, o = p.length / 3;
    p.push(x - w, 0, z + w, x + w, 0, z - w, x - w * .8 + lx * .35, h * .6, z + w * .8 + lz * .35, x + w * .8 + lx * .35, h * .6, z - w * .8 + lz * .35, x + lx, h, z + lz); c.push(...[.5, .5, .85, .85, 1.2].flatMap(k => [k, k, k, 0])); ix.push(o, o + 1, o + 2, o + 1, o + 3, o + 2, o + 2, o + 3, o + 4);
  }
  const g = new THREE.BufferGeometry(), n = p.length / 3; g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(Array.from({ length: n }, () => [0, 1, 0]).flat(), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(n * 2), 2)); g.setAttribute('acol', new THREE.Float32BufferAttribute(c, 4)); g.setIndex(ix); return g;
}

// r: la sala; p: su centro; cabe(x, z): si ahí se puede plantar; tinte: su color, si no es la verde. Devuelve { p, r, focos, tick(dt, t), agita(), baja() }
export function plantaMata(r, p, cabe, R = Math.random, tinte = null) {
  const L = []; for (let i = 0; i < N * 3 && L.length < N; i++) { const a = i * 2.39996, d = Math.sqrt((i + .5) / N) * RADIO, x = p.x + Math.cos(a) * d + (R() - .5) * .14, z = p.z + Math.sin(a) * d + (R() - .5) * .14; if (d > RADIO * 1.15) break; if (cabe(x, z)) L.push({ x, z, g: R() * 6.28, q: .85 + R() * .35, s: 0 }); }
  const g = manojo(), m = new THREE.InstancedMesh(g, r.env.mat({ GRASS: 1 }, 1), L.length), col = new Float32Array(L.length * 4), verde = tinte || [.36, .78, .24], hojas = r.th.f.slice(0, 2).map(c => hex(c).map((v, i) => tinte ? v * .2 + verde[i] * .8 : v * .45 + verde[i] * .55)); // la hierba del tema, más viva para que se distinga del suelo
  m.frustumCulled = false;
  L.forEach((_, i) => { const h = hojas[i % hojas.length], k = 1 + R() * .3; col.set([h[0] * k, h[1] * k, h[2] * k, 0], i * 4); }); g.setAttribute('icol', new THREE.InstancedBufferAttribute(col, 4)); r.group.add(m);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3(), eje = new THREE.Vector3(), focos = [0, 1].map(i => ({ x: p.x, z: p.z, f: i * 3.1, k: 0 })); let alto = 1, hasta = 1;
  const mata = { p, r: RADIO, focos, quieta: false,
    tick(dt, t) {
      // cada escondido se pasea despacio por la mata y se remueve a tirones
      focos.forEach((q, i) => { const a = t * (.45 + i * .13) + q.f; q.x = p.x + Math.cos(a) * .72; q.z = p.z + Math.sin(a * 1.3) * .72; q.k = mata.quieta ? 0 : Math.max(0, Math.sin(t * 1.9 + q.f)) ** .5; });
      alto += (hasta - alto) * (1 - Math.exp(-9 * dt));
      if (!(m.visible = alto > .03)) return;
      L.forEach((h, i) => { let v = 0; for (const q of focos) v = Math.max(v, q.k * Math.max(0, 1 - Math.hypot(h.x - q.x, h.z - q.z) / .8)); h.s += (v - h.s) * (1 - Math.exp(-10 * dt)); const w = h.s * .5; eje.set(Math.sin(t * 23 + i), 0, Math.cos(t * 19 + i * 1.7)); Q.setFromAxisAngle(eje.normalize(), w); Q2.setFromAxisAngle(UP, h.g); M.compose(P.set(h.x, 0, h.z), Q.multiply(Q2), S.set(h.q * (.4 + alto * .6), h.q * alto * (1 + h.s * .12), h.q * (.4 + alto * .6))); m.setMatrixAt(i, M); }); m.instanceMatrix.needsUpdate = true;
    },
    // Ya no esconde nada: se aplasta del todo, para no tapar el combate
    baja() { mata.quieta = true; hasta = 0; },
    brota() { mata.quieta = false; hasta = 1; }
  }; mata.tick(0, 0); return mata;
}
