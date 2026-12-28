// Charcas de las salas de captura: agua llana sobre el suelo, con nenúfares; las de pesca llevan un embarcadero. Mismo trato que una mata (mata.js).
import * as THREE from '../vendor/three.module.min.js';
import { rng, TAU } from '../nucleo/util.js';
import { col, merge, block, at } from './world.js';

const AGUA = [.35, .85, 1.15], HOJA = [0x4c9a4a, 0x5cb054, 0x3f8448], V4 = (x, y, z, w) => new THREE.Vector4(x, y, z, w);
// La orilla ondula igual que en el sombreado del suelo (FLOOR, en render/gfx.js)
const orilla = (a, x, r) => r * (1 + .13 * Math.sin(a * 3 + x) + .07 * Math.sin(a * 7));

// La hierba suelta de las juntas no crece dentro del agua
function siega(r, p, radio) {
  const M = new THREE.Matrix4(), q = new THREE.Vector3(), nada = new THREE.Matrix4().makeScale(0, 0, 0);
  r.group.traverse(o => { if (!o.isInstancedMesh || !o.material.defines?.GRASS) return; let toca = false; for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, M); q.setFromMatrixPosition(M); if (Math.hypot(q.x - p.x, q.z - p.z) < radio * 1.1) { o.setMatrixAt(i, nada); toca = true; } } if (toca) o.instanceMatrix.needsUpdate = true; });
}

// r: la sala; p: su centro; radio; pesca: con embarcadero, que apunta hacia 'mira' (ángulo). Devuelve { p, r, focos, tick(dt, t), baja() }
export function ponCharca(r, p, radio, { pesca = false, mira = 0, semilla = 1 } = {}) {
  const R = rng(semilla), G = new THREE.Group(), wx = r.sala.x + p.x, wz = r.sala.z + p.z, N = 48, pos = [], nor = [], ix = []; siega(r, p, radio);
  pos.push(p.x, .02, p.z); nor.push(0, 1, 0); for (let i = 0; i < N; i++) { const a = i / N * TAU, d = orilla(a, wx, radio) + .1; pos.push(p.x + Math.cos(a) * d, .02, p.z + Math.sin(a) * d); nor.push(0, 1, 0); ix.push(0, 1 + (i + 1) % N, 1 + i); }
  const g = new THREE.BufferGeometry(), n = N + 1; g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(n * 2), 2)); g.setAttribute('acol', new THREE.Float32BufferAttribute(new Float32Array(n * 4), 4)); g.setIndex(ix);
  const m = r.env.mat({ FLOOR: 1 }, 2); m.uniforms.uPool = { value: [V4(wx, 0, wz, radio), V4(0, 0, 0, 0), V4(0, 0, 0, 0)] }; m.uniforms.uM2 = { value: new THREE.Vector3(...AGUA) }; G.add(new THREE.Mesh(g, m));
  const L = []; for (let i = 0; i < (pesca ? 3 : 6); i++) { const a = mira + 1.1 + R() * 4.1, d = radio * (.45 + R() * .35), x = p.x + Math.cos(a) * d, z = p.z + Math.sin(a) * d, k = .13 + R() * .12; L.push(col(at(new THREE.CylinderGeometry(k, k, .03, 9, 1, false, .5, 5.4), x, .05, z, R() * TAU), HOJA[R() * 3 | 0])); if (!i) L.push(col(at(new THREE.OctahedronGeometry(.08), x, .13, z), 0xffb8d8, .3)); }
  if (pesca) {
    // tablas desde la orilla hasta media charca, con dos postes y un cubo
    const u = [Math.cos(mira), Math.sin(mira)], W = (d, l) => [p.x + u[0] * d - u[1] * l, p.z + u[1] * d + u[0] * l], de = radio * .3, hasta = radio + .45;
    for (let d = de, i = 0; d < hasta; d += .24, i++) { const [x, z] = W(d, 0); L.push(col(at(block(.2, .07, .92, .02), x, .13, z, -mira + (R() - .5) * .06), i % 2 ? 0x8a5a3c : 0x9c6a46)); }
    for (const l of [-.5, .5]) for (const d of [de + .05, radio]) { const [x, z] = W(d, l); L.push(col(at(new THREE.CylinderGeometry(.06, .07, .55, 6), x, .2, z), 0x5c3a2c)); }
    const [x, z] = W(radio + .5, .85); L.push(col(at(new THREE.CylinderGeometry(.17, .13, .28, 8), x, .14, z), 0x7a8aa0));
  }
  if (L.length) G.add(new THREE.Mesh(merge(L), r.env.mat({}, 0))); r.group.add(G);
  const focos = [0, 1].map(i => ({ x: p.x, z: p.z, f: i * 3.1 + R() * 3, k: 0 }));
  const c = { p, r: radio, focos, quieta: false,
    // lo que se esconde nada en círculos y asoma a ratos
    tick(dt, t) { focos.forEach((q, i) => { const a = t * (.5 + i * .16) + q.f; q.x = p.x + Math.cos(a) * radio * .5; q.z = p.z + Math.sin(a * 1.2) * radio * .5; q.k = c.quieta ? 0 : Math.max(0, Math.sin(t * 1.3 + q.f)); }); },
    baja() { c.quieta = true; }
  }; c.tick(0, 0); return c;
}
