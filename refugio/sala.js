// Decorado de El Refugio: muros, puerta, espejo, fragua, bolas colgadas y muebles.
import * as THREE from '../vendor/three.module.min.js';
import { surfaceNets, Sculpt } from '../render/sculpt.js';
import { mat, ENV, RIGHT, BACK } from '../render/gfx.js';
import { rng, noise, clamp, lerp, hex, smooth, TAU } from '../nucleo/util.js';

import { vitrinas } from './vitrinas.js';

export const V = (x, y, z) => new THREE.Vector3(x, y, z), H = 10.4;
const TH = { name: 'El Refugio', f: [0x4a4a34, 0x6c6a40, 0x5e4658, 0x745668, 0x2a1830, 0xb88a80], m1: 0x5c6a34, m2: 0x5fe0d0, wall: [0x7c5a70, 0x8e687c, 0x644860], leaf: [0xd87a3a, 0xf0a848, 0xa84a38], sunC: [.6, .56, .78], aT: [.36, .3, .44], aB: [.2, .12, .24], s1: [.05, .03, .11], s2: [.24, .13, .3], ray: .13, torch: [1.3, .76, .34], ramp: 'fuego' };

// ---------- piezas
const col = (g, c, em = 0) => { const n = g.attributes.position.count, a = new Float32Array(n * 4), h = hex(c); for (let i = 0; i < n; i++) a.set([...h, em], i * 4); g.setAttribute('acol', new THREE.BufferAttribute(a, 4)); return g; };
function merge(gs) {
  const p = [], n = [], u = [], a = [], ix = [];
  for (const g of gs) { const o = p.length / 3, q = g.attributes, N = q.position.count; for (let i = 0; i < N; i++) { p.push(q.position.getX(i), q.position.getY(i), q.position.getZ(i)); n.push(q.normal.getX(i), q.normal.getY(i), q.normal.getZ(i)); u.push(q.uv ? q.uv.getX(i) : 0, q.uv ? q.uv.getY(i) : 0); a.push(q.acol.getX(i), q.acol.getY(i), q.acol.getZ(i), q.acol.getW(i)); } if (g.index) for (const i of g.index.array) ix.push(i + o); else for (let i = 0; i < N; i++) ix.push(i + o); g.dispose(); }
  const g = new THREE.BufferGeometry(); for (const [k, v, s] of [['position', p, 3], ['normal', n, 3], ['uv', u, 2], ['acol', a, 4]]) g.setAttribute(k, new THREE.Float32BufferAttribute(v, s)); g.setIndex(ix); return g;
}
function block(w, h, d, b = .07) { b = Math.min(b, w / 3, h / 3, d / 3); const s = new THREE.Shape(), x = w / 2 - b, y = h / 2 - b; s.moveTo(-x, -y); s.lineTo(x, -y); s.lineTo(x, y); s.lineTo(-x, y); s.closePath(); const g = new THREE.ExtrudeGeometry(s, { depth: d - b * 2, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: 1, curveSegments: 1 }); g.translate(0, 0, -(d - b * 2) / 2); return g; }
const at = (g, x, y, z, ry = 0, rx = 0, rz = 0) => { g.applyMatrix4(new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), V(1, 1, 1))); return g; };
const cyl = (r0, r1, h, n = 9) => new THREE.CylinderGeometry(r0, r1, h, n), bx = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const wall = (side, u, y, off = 0) => side === 'x' ? [-H + .1 + off, y, u] : [u, y, -H + .1 + off], wr = side => side === 'x' ? Math.PI / 2 : 0;

export const MZ = 1.0, GX = 1.0, MIR = { u: MZ, y: 1.85, a: 1.0, b: 1.62 };  // espejo en el muro izquierdo, puerta en el derecho
export function buildHub(game) {
  const R = rng(4242), th = TH, G = new THREE.Group(), room = { spec: { theme: 'jardin', kind: 'hub' }, th, group: G, H, lights: [], torches: [], colliders: [], doors: [], jars: [], motes: [] };
  th.f.forEach((c, i) => ENV.uF.value[i].set(...hex(c))); ENV.uM1.value.set(...hex(th.m1)); ENV.uM2.value.set(...hex(th.m2)); ENV.uPool.value.forEach(q => q.set(0, 0, 0, 0));
  const coll = (x, z, r) => room.colliders.push({ x, z, r }), stone = [], wood = [], glow = [], leaves = [];
  // suelo sobre el abismo, cuidado en el centro y con musgo en el borde
  const edge = (x, z) => { const qx = Math.abs(x) - H + 1.4, qz = Math.abs(z) - H + 1.4, d = Math.hypot(Math.max(qx, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qz), 0) - 1.4, fr = smooth(-H, 0, Math.max(x, z)); return d + fr * (noise(x * .55 + 31, z * .55) - .35) * 1.3 + fr * (noise(x * 1.9, z * 1.9 + 31) - .5) * .3; };
  const over = (x, z) => clamp((noise(x * .3 + 3, z * .3 + 5) - .5) * 1.6 - .25 + smooth(6.6, H, Math.max(Math.abs(x), Math.abs(z))) * .75);
  const S = surfaceNets((x, y, z) => { const e = edge(x, z), dn = Math.max(0, -y), k = Math.min(1, dn); return Math.max(y, (e + dn * .42 + (noise(x * .7, y * .9 + 31, z * .7) - .5) * k * 1.9 + (noise(x * 1.8, y * 1.4, z * 1.8) - .5) * k * .5) * .8); }, [-H - 1, -5.5, -H - 1], [H + 1.2, .66, H + 1.2], .3);
  const fg = new THREE.BufferGeometry(), ac = new Float32Array(S.P.length / 3 * 4); for (let i = 0; i < S.P.length; i += 3) { if (S.P[i + 1] > -.17) S.P[i + 1] = 0; ac[i / 3 * 4] = over(S.P[i], S.P[i + 2]); }
  fg.setAttribute('position', new THREE.Float32BufferAttribute(S.P, 3)); fg.setAttribute('acol', new THREE.BufferAttribute(ac, 4)); fg.setIndex(S.idx); fg.computeVertexNormals(); const floor = new THREE.Mesh(fg, mat({ FLOOR: 1 }, 2)); floor.frustumCulled = false; G.add(floor);

  // muros de ladrillo con hueco para el espejo y la puerta
  const bricks = [], M = new THREE.Matrix4(), wins = { x: [-1.7], z: [-1.4] };
  for (const side of ['x', 'z']) for (let row = 0; row < 12; row++) for (let i = -11; i <= 11; i++) {
    const u = i * 1.02 + (row % 2 ? .5 : 0), y = row * .5 + .25; if (Math.abs(u) > H + .2) continue;
    const top = 3.7 + noise(u * .4 + 9, side === 'x' ? 11 : 47) * 2.6 - smooth(H * .5, H, u) * 2.6; if (y > top || (y > top - .8 && R() < .3)) continue;
    if (side === 'z' && Math.hypot(u - GX, Math.max(0, y - 1.9)) < 1.62) continue;
    if (side === 'x' && Math.abs(u - MIR.u) < 1.75 && Math.abs(y - MIR.y) < 1.95) continue;
    if (wins[side].some(w => Math.hypot(u - w, Math.max(0, Math.abs(y - 2.7) - .7)) < .6)) continue;
    bricks.push([wall(side, u, y), wr(side), R.pick(th.wall), R.r(-.05, .06), R.r(-.02, .02)]);
  }
  const bg = col(block(1, .48, .72), 0xffffff), bm = new THREE.InstancedMesh(bg, mat({ STONE: 1 }, 0), bricks.length), ic = new Float32Array(bricks.length * 4); bm.material.uniforms.uMoss.value = .84;
  bricks.forEach(([p, ry, c, o, t], i) => { M.compose(V(p[0] + (ry ? o : 0), p[1], p[2] + (ry ? 0 : o)), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry + t, t)), V(1, 1, 1)); bm.setMatrixAt(i, M); ic.set([...hex(c), 0], i * 4); }); bg.setAttribute('icol', new THREE.InstancedBufferAttribute(ic, 4)); bm.frustumCulled = false; G.add(bm);
  for (const side of ['x', 'z']) { for (const w of wins[side]) stone.push(col(at(block(1.5, .2, .9), ...wall(side, w, 1.65, .12), wr(side)), th.wall[1])); }

  // puerta de la mazmorra
  { const s = 'z'; for (let k = 0; k <= 8; k++) { const a = Math.PI * k / 8; stone.push(col(at(block(.66, .55, .95), ...wall(s, GX + Math.cos(a) * 1.68, 1.9 + Math.sin(a) * 1.68, .1)), k === 4 ? 0xb88a80 : th.wall[1])); }
    for (const q of [-1, 1]) for (let k = 0; k < 3; k++) stone.push(col(at(block(.72, .6, 1), ...wall(s, GX + q * 1.7, .32 + k * .6, .12)), th.wall[k % 2 ? 0 : 1]));
    for (let k = 0; k < 2; k++) stone.push(col(at(block(3.4 + k * .5, .12, .7), ...wall(s, GX, .1 - k * .05, .55 + k * .5)), th.wall[k ? 2 : 0]));
    const v = new THREE.Mesh(col(new THREE.PlaneGeometry(3, 3.5), 0xffffff), mat({ VEIL: 1 }, 1)); v.material.uniforms.uM2 = { value: V(...hex(0x5fe0d0)) }; v.position.set(...wall(s, GX, 1.75, -.12)); G.add(v);
    const L = { p: V(...wall(s, GX, 1.5, 1)), c: hex(0x5fe0d0), r: 5.2, i: 0 }; room.lights.push(L); const gate = new THREE.Mesh(merge([-3, -2, -1, 0, 1, 2, 3].map(k => col(at(cyl(.07, .07, 3.4, 5), ...wall(s, GX + k * .42, 1.7)), 0x4a4058)).concat([.9, 2.2].map(y => col(at(bx(2.9, .12, .1), ...wall(s, GX, y)), 0x5a4e6c)))), mat({}, 0)); G.add(gate);
    room.doors.push({ pos: V(...wall(s, GX, 0, 1.1)), exit: {}, veil: v, light: L, gate, k: 0, side: s, opening: true }); }
  const torch = (side, u, y = 2.1) => { const p = wall(side, u, y, .75); wood.push(col(at(cyl(.24, .1, .28, 7), ...p), 0x3a2c40), col(at(bx(.1, .1, .5), ...wall(side, u, y - .1, .45), wr(side)), 0x3a2c40)); room.torches.push({ p: V(p[0], p[1] + .3, p[2]), s: 1 }); };
  torch('z', GX - 2.75); torch('z', GX + 2.75);

  // espejo: marco de oro, hueco en el muro y detrás un reflejo de verdad
  { const o = -H + .5, ring = (R0, tube, c, dx, n2) => { const g = new THREE.TorusGeometry(1, tube, 6, 36); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), k = Math.hypot(x, y), a = Math.atan2(y, x), q = k - 1; p.setXY(i, Math.cos(a) * (MIR.a + R0 + q), Math.sin(a) * (MIR.b + R0 + q)); } g.computeVertexNormals(); wood.push(col(at(g, o + dx, MIR.y, MIR.u, Math.PI / 2), c)); };
    const sh = new THREE.Shape(), ho = new THREE.Path(); [[-1.5, -1.85], [1.5, -1.85], [1.5, 1.4], [1.0, 2.1], [-1.0, 2.1], [-1.5, 1.4]].forEach((q, i) => sh[i ? 'lineTo' : 'moveTo'](...q)); ho.absellipse(0, 0, MIR.a, MIR.b, 0, TAU); sh.holes.push(ho); const sl = new THREE.ExtrudeGeometry(sh, { depth: .5, bevelEnabled: true, bevelSize: .06, bevelThickness: .06, bevelSegments: 1, curveSegments: 20 }); stone.push(col(at(sl, o - .55, MIR.y, MIR.u, Math.PI / 2), 0x6c4c66));
    ring(.08, .15, 0xd89a38, 0); ring(-.05, .06, 0xffdc80, .1); for (let k = 0; k < 14; k++) { const a = (k + .5) / 14 * TAU; wood.push(col(at(new THREE.SphereGeometry(.1, 7, 5), o + .1, MIR.y + Math.sin(a) * (MIR.b + .12), MIR.u + Math.cos(a) * (MIR.a + .12)), 0xf0bc50)); }
    wood.push(col(at(new THREE.OctahedronGeometry(.24), o + .08, MIR.y + MIR.b + .2, MIR.u), 0x5fe0d0, .5)); for (const q of [-1, 1]) wood.push(col(at(new THREE.OctahedronGeometry(.14), o + .08, MIR.y + MIR.b + .02, MIR.u + q * .42), 0xf0bc50)); wood.push(col(at(block(.7, .2, 2.5), o + .1, .1, MIR.u), 0x5a3040));
    const back = new THREE.Mesh(col(new THREE.PlaneGeometry(3.3, 4.6, 1, 8), 0x2c4a68), mat({}, 4)); const c = back.geometry.attributes.acol, q = back.geometry.attributes.position; for (let i = 0; i < q.count; i++) { const k = (q.getY(i) + 2.3) / 4.6; c.setXYZW(i, .1 + .1 * k, .17 + .3 * k, .3 + .32 * k, .22); } back.rotation.y = Math.PI / 2; back.position.set(-H - 2.6, MIR.y - 2.25, MIR.u - 2.75); G.add(back);
    room.lights.push({ p: V(-H + 1.6, 2.4, MIR.u), c: [.55, .9, 1], r: 3.6, i: .7, base: .7, fl: 1, slow: 1 }); }

  // chimenea de la esquina: la fragua donde la ceniza se convierte en mejoras
  const hx = -H + 1.9, hz = -H + 1.9, d45 = Math.PI / 4, F = (g, x, y, z, c, em = 0, L = stone) => { g.translate(x, y, z); g.rotateY(d45); g.translate(hx, 0, hz); L.push(col(g, c, em)); };
  for (const q of [-1, 1]) for (let k = 0; k < 4; k++) F(block(.62, .5, .9), q * 1.12, .25 + k * .5, 0, th.wall[(k + (q > 0)) % 2]);
  F(block(3.1, .34, 1.15), 0, 2.15, .02, 0xa07888); F(block(3.4, .14, 1.3), 0, 2.4, .02, 0x6a3c40, 0, wood); for (let k = 0; k < 6; k++) F(block(2.1 - k * .17, .5, .9 - k * .04), 0, 2.72 + k * .48, -.1, th.wall[k % 3]);
  F(block(1.8, .3, 1), 0, .15, 0, th.wall[2]); F(bx(1.6, 1.9, .1), 0, 1.1, -.36, 0x2a1424); F(bx(1.35, .1, .6), 0, .34, .05, 0xff7a2e, 1, glow);
  for (let k = 0; k < 4; k++) { const g = cyl(.08, .1, 1, 6); g.rotateZ(Math.PI / 2 + (k % 2 ? .25 : -.2)); F(g, 0, .42 + k * .06, -.12 + k * .1, k % 2 ? 0x5a3428 : 0x44241e, 0, wood); }
  for (const [x, h, c] of [[-1.35, .3, 0x5c9aa0], [-1.1, .22, 0xd8a040], [1.2, .34, 0xa84a5c], [.92, .2, 0x8a7ab8]]) F(cyl(.1, .13, h, 7), x, 2.47 + h / 2, .3, c, 0, wood);
  F(cyl(.55, .4, .16, 9), 0, .1, 1.05, 0x4a3c50); F(new THREE.CylinderGeometry(.46, .46, .06, 9), 0, .17, 1.05, 0x9a8aa8, 0, wood);   // cuenco de ceniza
  const local = (x, y, z) => { const c = Math.SQRT1_2; return V(hx + (x + z) * c, y, hz + (z - x) * c); };
  room.torches.push({ p: local(0, .42, .1), s: 2.6 }); room.forge = local(0, 0, 1.05); coll(...[local(-.8, 0, 0)].flatMap(p => [p.x, p.z]), 1.05); coll(...[local(.8, 0, 0)].flatMap(p => [p.x, p.z]), 1.05); coll(room.forge.x, room.forge.z, .5);
  // tres bolas colgadas por cada rama del árbol de talentos: se encienden al llevar 1, 8 y 20 niveles
  const L = game.D.talentos.ramas.flatMap(r => [1, 8, 20].map(desde => ({ rama: r.id, desde, c: parseInt(r.color.slice(1), 16) }))), n = L.length, A = local(-3.6, 3.55, .7), B = local(3.6, 3.55, .7), rope = k => A.clone().lerp(B, k).add(V(0, -Math.sin(k * Math.PI) * .42, 0)).add(V(.7, 0, .7).multiplyScalar(Math.sin(k * Math.PI)));
  for (let i = 0; i < 24; i++) { const a = rope(i / 24), b = rope((i + 1) / 24), d = b.clone().sub(a), g = cyl(.022, .022, d.length() + .02, 4); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize())); a.add(b).multiplyScalar(.5); g.translate(a.x, a.y, a.z); wood.push(col(g, 0x5a3a44)); }
  const media = (r, arriba) => new THREE.SphereGeometry(r, 12, 6, 0, TAU, arriba ? 0 : Math.PI / 2, Math.PI / 2), bola = (c, c2, faja, em) => merge([col(at(media(.2, true), 0, -.5, 0), c, em), col(at(media(.2, false), 0, -.5, 0), c2, em), col(at(cyl(.21, .21, .045, 12), 0, -.5, 0), faja), col(at(new THREE.SphereGeometry(.06, 8, 6), .14, -.5, .14), c2, em)]);
  room.lamps = L.map((p, i) => { const q = rope((i + .75) / (n + .5)), g = new THREE.Group(), fr = new THREE.Mesh(col(at(cyl(.015, .015, .32, 4), 0, -.15, 0), 0x3a2432), mat({}, 0)), off = new THREE.Mesh(bola(0x50425e, 0x6a5a78, 0x2a1c34, 0), mat({}, 0)), on = new THREE.Mesh(bola(p.c, 0xfff6e0, 0x3a2432, .8), mat({}, 1)); g.add(fr, off, on); g.position.copy(q); G.add(g); const l = { p: q.clone().add(V(.2, -.55, .2)), c: hex(p.c).map(v => v * 1.2), r: 3.4, i: 0, base: 0, fl: i * 2 }; room.lights.push(l); return { rama: p.rama, desde: p.desde, g, on, off, l, sw: R() * 6 }; });

  // alfombra tejida, píxel a píxel
  { const W = 56, D = 38, q = .11, P = [], C = [], X = [], c = [0x7c2c44, 0xa84450, 0xe08a48, 0x3a2348, 0xf4d8a0, 0x3c7c80]; const ox = -.55, oz = -.55;
    for (let i = 0; i < W; i++) for (let j = 0; j < D; j++) { const a = Math.min(i, W - 1 - i), b = Math.min(j, D - 1 - j), e = Math.min(a, b), dx = Math.abs(i - (W - 1) / 2), dz = Math.abs(j - (D - 1) / 2), r = dx * .72 + dz; if (a === 0 && j % 2) continue; let k = a === 0 ? 4 : e === 1 || b === 0 ? 3 : e === 2 ? 2 : e === 3 ? ((i + j) % 4 < 2 ? 4 : 0) : e === 4 ? 2 : r < 3 ? 4 : r < 5 ? 2 : r < 7 ? 5 : r < 8.6 ? 4 : r < 13 && r > 11.6 ? 2 : (i % 7 === 3 && j % 6 === 2) ? 2 : 1; if (k === 1 && (i * 7 + j * 13) % 11 === 0) k = 0;
      const u = (i - W / 2) * q, v = (j - D / 2) * q, s = Math.SQRT1_2, o = P.length / 3, h = hex(c[k]); for (const [m, n2] of [[0, 0], [q, 0], [q, q], [0, q]]) { const U2 = u + m, V2 = v + n2; P.push(ox + (U2 + V2) * s, .03, oz + (V2 - U2) * s); C.push(...h, 0); } X.push(o, o + 2, o + 1, o, o + 3, o + 2); }
    const g = new THREE.BufferGeometry(), N = new Float32Array(P.length); for (let i = 1; i < N.length; i += 3) N[i] = 1; g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(P.length / 3 * 2), 2)); g.setAttribute('acol', new THREE.Float32BufferAttribute(C, 4)); g.setIndex(X); G.add(new THREE.Mesh(g, mat({}, 3))); }

  // La puerta del jardín, al borde: cerrada con cadenas hasta completar la primera región. room.verja mueve sus hojas y sus cadenas
  { const x = 4.4, z = 8.7, c = [0x7c6a88, 0x8e7a98]; for (const q of [-1, 1]) { for (let k = 0; k < 5; k++) stone.push(col(at(block(.6, .5, .6, .05), x + q * 1.35, .25 + k * .5, z, (k % 2) * .06), c[k % 2])); stone.push(col(at(block(.78, .2, .78, .05), x + q * 1.35, 2.58, z), 0xb88a80)); wood.push(col(at(cyl(.05, .05, .3, 6), x + q * 1.35, 2.8, z), 0x3a2c40)); glow.push(col(at(new THREE.OctahedronGeometry(.17), x + q * 1.35, 3.02, z), 0xffd45a, .9)); coll(x + q * 1.35, z, .45); }
    for (let k = 0; k <= 6; k++) { const a = Math.PI * k / 6; stone.push(col(at(block(.5, .34, .46, .04), x + Math.cos(a) * 1.3, 2.62 + Math.sin(a) * .62, z, 0, 0, a - Math.PI / 2), k === 3 ? 0xffd45a : c[k % 2])); }
    for (let k = 0; k < 3; k++) stone.push(col(at(block(2 - k * .16, .14, .62, .04), x, -.02 - k * .16, z + .75 + k * .6), c[k % 2]));
    const hoja = q => { const L = [], g = new THREE.Group(); for (let i = 0; i < 4; i++) L.push(col(at(bx(.25, 2.3 + i * .09, .1), -q * (.15 + i * .26), 1.2 + i * .045, 0), i % 2 ? 0x8a5a34 : 0x7a4a30)); for (const y of [.55, 1.75]) L.push(col(at(bx(1.02, .12, .14), -q * .53, y, 0), 0x3a2c40)); L.push(col(at(new THREE.SphereGeometry(.07, 7, 5), -q * .92, 1.2, .1), 0xffd45a, .3), col(at(new THREE.SphereGeometry(.07, 7, 5), -q * .92, 1.2, -.1), 0xffd45a, .3)); g.add(new THREE.Mesh(merge(L), mat({}, 0))); g.position.set(x + q * 1.05, 0, z); G.add(g); return g; }, hojas = [hoja(-1), hoja(1)], cad = [];
    for (const s of [-1, 1]) for (let i = 0; i < 9; i++) cad.push(col(at(new THREE.TorusGeometry(.1, .032, 5, 8), x + (i - 4) * .22, 1.25 + s * (i - 4) * .13, z - .16, i % 2 ? .9 : 0), 0x8a90a4)); cad.push(col(at(block(.44, .4, .16, .04), x, 1.18, z - .24), 0xd89a38), col(at(new THREE.TorusGeometry(.14, .04, 5, 10, Math.PI), x, 1.38, z - .24), 0x8a90a4), col(at(bx(.07, .14, .03), x, 1.16, z - .34), 0x2a1a34)); const cadenas = new THREE.Mesh(merge(cad), mat({}, 0)); G.add(cadenas); const tope = { x, z, r: .8 }; room.colliders.push(tope);
    room.lights.push({ p: V(x, 2.4, z - .9), c: [1.1, .8, .5], r: 3.6, i: .8, base: .8, fl: 5, slow: 1 }); room.jardin = V(x, 0, z - 1.15); room.verja = { hojas, cadenas, abre(k) { hojas[0].rotation.y = -1.9 * k; hojas[1].rotation.y = 1.9 * k; cadenas.visible = k === 0; } }; }

  // muebles: perchero de capas, estantería, cajas, barriles, banco
  { const x = -H + 1.5, z = 4.7; for (const q of [-1, 1]) wood.push(col(at(cyl(.05, .06, 1.9, 6), x, .95, z + q * .95), 0x6a4030), col(at(bx(.8, .08, .1), x, .05, z + q * .95), 0x6a4030)); wood.push(col(at(cyl(.04, .04, 2.1, 6), x, 1.86, z, 0, Math.PI / 2), 0x8a5838));
    [0xd8522a, 0x5c44a8, 0x4c8038, 0x3c88c0, 0xe8c890].forEach((c, i) => { const g = new THREE.CylinderGeometry(.1, .3, 1.05, 7, 3); g.scale(1, 1, .5); wood.push(col(at(g, x, 1.22 - (i % 2) * .05, z - .72 + i * .36), c), col(at(cyl(.31, .3, .07, 7).scale(1, 1, .5), x, .71 - (i % 2) * .05, z - .72 + i * .36), 0xf0c070)); }); coll(x, z - .55, .5); coll(x, z + .55, .5); }
  { const u = 5.1, B2 = [0xa84450, 0x3c7c80, 0xe0a048, 0x5c44a8, 0x5c9a3c, 0xd8c8a8]; const w = (g, a, y, o, c, e = 0, l = wood) => l.push(col(at(g, ...wall('z', u + a, y, o)), c, e)); w(bx(2, 2.6, .1), 0, 1.3, .48, 0x3c2028); for (const q of [-1, 1]) w(block(.14, 2.7, .6, .03), q * 1.02, 1.35, .72, 0x7c4a34); for (let k = 0; k < 4; k++) { w(block(2.1, .1, .6, .03), 0, .1 + k * .84, .72, 0x8a5438); if (k < 3) for (let a = -.86; a < .85;) { const t = R.r(.1, .19), h = R.r(.42, .66); if (R() < .86) w(bx(t - .015, h, .36), a + t / 2, .15 + k * .84 + h / 2, .72, R.pick(B2)); a += t; } } w(cyl(.12, .15, .3, 7), -.6, 2.82, .72, 0xf0dcc0); w(new THREE.ConeGeometry(.05, .16, 5), -.6, 3.05, .72, 0xffd860, 1, glow); room.lights.push({ p: V(...wall('z', u - .6, 3.0, 1.2)), c: th.torch, r: 3.2, i: 1, base: 1, fl: 3 }); coll(u - .5, -H + .9, .6); coll(u + .5, -H + .9, .6); }
  const crate = (x, z, s, r, y = 0) => { wood.push(col(at(block(s, s, s, .04), x, y + s / 2, z, r), 0x8a5838)); for (const q of [-1, 1]) wood.push(col(at(block(s * 1.06, s * .16, s * 1.06, .03), x, y + s / 2 + q * s * .4, z, r), 0x6a4030)); };
  crate(8.0, -7.9, .85, .3); crate(8.7, -7.0, .7, -.2); crate(8.1, -7.8, .55, .8, .85); coll(8.1, -7.7, .75); coll(8.7, -7, .55);
  for (const [x, z] of [[-8.9, 2.9], [-8.4, 7.1]]) { wood.push(col(at(new THREE.LatheGeometry([[0, 0], [.34, 0], [.43, .4], [.34, .85], [0, .85]].map(p => new THREE.Vector2(...p)), 10), x, 0, z), 0x8a5438), col(at(cyl(.42, .42, .07, 10), x, .22, z), 0x4a4058), col(at(cyl(.42, .42, .07, 10), x, .62, z), 0x4a4058)); coll(x, z, .5); }
  { const x = 7.6, z = 5; wood.push(col(at(block(.55, .12, 1.7, .04), x, .5, z, -.5), 0x9a6040)); for (const q of [-.6, .6]) wood.push(col(at(block(.4, .45, .12, .03), x + Math.sin(-.5) * q, .22, z + Math.cos(-.5) * q, -.5), 0x6a4030)); coll(x, z, .65); }
  // atril con el Umbrario abierto: aquí se mejoran las especies
  { const x = 3.4, z = -6, r = Math.PI / 4, P = (g, a, y, d, c, e = 0, l = wood, rx = 0) => l.push(col(at(g.rotateX(rx), x + (a + d) * Math.SQRT1_2, y, z + (d - a) * Math.SQRT1_2, r), c, e));
    P(block(.8, .14, .8, .04), 0, .07, 0, 0x5a3040); P(cyl(.11, .17, 1, 7), 0, .6, 0, 0x7c4a34); P(cyl(.2, .2, .08, 7), 0, 1.06, 0, 0xd89a38); P(block(1.25, .1, .9, .03), 0, 1.24, .02, 0x8a5438, 0, wood, .5); P(block(1.12, .09, .74, .03), 0, 1.31, .05, 0x6a3c9c, 0, wood, .5);
    for (const q of [-1, 1]) { P(block(.5, .07, .64, .02), q * .265, 1.38, .08, 0xf4e4c0, .12, wood, .5); for (let k = 0; k < 4; k++) P(bx(.34, .02, .035), q * .265, 1.5 - k * .062, -.03 + k * .115, k ? 0xa8784e : 0x9a5cf0, k ? 0 : 1, k ? wood : glow, .5); }
    P(bx(.07, .02, .5), 0, 1.36, .28, 0xc0394e, 0, wood, .9); room.lights.push({ p: V(x + .3, 2, z + .3), c: [.85, .55, 1.25], r: 3.6, i: 1, base: 1, fl: 5, slow: 1 }); room.atril = V(x, 0, z); coll(x, z, .55); }
  // estela de los récords: una losa con diez renglones y una copa encima
  { const x = 7.9, z = .4, r = Math.PI / 4, P = (g, a, y, d, c, e = 0, l = stone) => l.push(col(at(g, x + (a + d) * Math.SQRT1_2, y, z + (d - a) * Math.SQRT1_2, r), c, e));
    P(block(1.9, .26, .9, .05), 0, .13, 0, th.wall[2]); P(block(1.55, 1.75, .34, .06), 0, 1.1, 0, 0x7c6a88); P(block(1.75, .2, .5, .04), 0, 2.02, 0, th.wall[1]);
    for (let k = 0; k < 10; k++) P(bx(k < 3 ? .9 : .72, .05, .03), .1, 1.78 - k * .145, .19, k < 3 ? 0xffd45a : 0xc8b0d8, k < 3 ? .9 : .15, k < 3 ? glow : wood), P(bx(.07, .06, .03), -.55, 1.78 - k * .145, .19, 0xd89a38, 0, wood);
    P(cyl(.17, .2, .08, 8), 0, 2.16, 0, 0xb87a28, 0, wood); P(cyl(.05, .07, .16, 6), 0, 2.27, 0, 0xd89a38, 0, wood); P(cyl(.24, .12, .3, 8), 0, 2.48, 0, 0xffd45a, .25, wood);
    room.lights.push({ p: V(x + .5, 2.2, z + .5), c: [1.2, .95, .5], r: 3.2, i: .9, base: .9, fl: 4, slow: 1 }); room.estela = V(x + .5, 0, z + .5); coll(x, z, .7); }
  // farol de pie en el lado libre y velas
  const lantern = (x, z, a) => { const c = 0x3a2c40, dx = Math.cos(a), dz = Math.sin(a), lx = x + dx * .52, lz = z + dz * .52; wood.push(col(at(cyl(.05, .08, 2.5, 6), x, 1.25, z), c), col(at(block(.4, .16, .4, .04), x, .08, z), c), col(at(bx(.62, .06, .06), x + dx * .28, 2.42, z + dz * .28, -a), c), col(at(new THREE.ConeGeometry(.22, .16, 4), lx, 2.26, lz, .78), c), col(at(bx(.28, .05, .28), lx, 1.85, lz), c)); glow.push(col(at(bx(.2, .3, .2), lx, 2.02, lz), 0xffd45a, 1)); room.lights.push({ p: V(lx, 1.9, lz), c: [1.15, .78, .36], r: 5.5, i: 1.5, base: 1.5, fl: x }); coll(x, z, .3); };
  lantern(8.4, 2.9, 2.4); lantern(-1.8, 8.6, -2.2); lantern(-4.6, 4.4, -.8);
  for (let i = 0; i < 6; i++) { const h = R.r(.12, .34), x = -H + 3.05 + R.r(-.35, .35), z = -H + 3.4 + R.r(1.2, 1.7); wood.push(col(at(cyl(.055, .065, h, 6), x, h / 2, z), 0xf0dcc0)); glow.push(col(at(new THREE.ConeGeometry(.035, .13, 5), x, h + .08, z), 0xffd860, 1)); }
  // árbol de hoja ámbar, enredaderas y matas
  const clump = (c, r, n2, sz) => { for (let i = 0; i < n2; i++) { const v = V(R() - .5, R() - .5, R() - .5).normalize(), q = v.clone().multiplyScalar(r * R.r(.65, 1.05)); q.y *= .72; leaves.push([c.x + q.x, c.y + q.y, c.z + q.z, sz * R.r(.75, 1.2), v.x, v.y + .25, v.z, v.y > .35 ? th.leaf[1] : v.y < -.25 ? th.leaf[2] : th.leaf[0]]); } };
  { const x = -H + 2.3, z = H - 1.7, t = new Sculpt({ a: [null, 0, 0, 0] }), C = 0x6a3c48, P0 = [0, 1.7, 0]; t.cone('a', [0, 0, 0], .36, [.1, .95, .05], .23, C, .2).cone('a', [.1, .95, .05], .23, P0, .18, C, .15); for (const p of [[.3, 2.6, .25], [-.45, 2.7, -.3], [.75, 3.0, -.2], [-.2, 3.4, .35]]) t.cone('a', P0, .14, p, .06, C, .12); for (let i = 0; i < 5; i++) { const a = i * 1.25; t.cone('a', [0, .2, 0], .15, [Math.cos(a) * .8, 0, Math.sin(a) * .8], .05, C, .16); } const m = new THREE.Mesh(t.build(.06), mat({ STONE: 1 }, 0)); m.position.set(x, 0, z); G.add(m); coll(x, z, .7); const o = V(x, 0, z); for (const [c, r, k] of [[[0, 3.4, 0], 1.05, 150], [[.9, 3.1, -.2], .75, 85], [[-.7, 3, -.3], .75, 85], [[.2, 2.95, .8], .75, 90], [[-.1, 4.05, 0], .7, 75]]) clump(o.clone().add(V(...c)), r, k, .25); room.petals = { p: o.clone().setY(3.2), r: 1.5 }; }
  for (const [side, u, y] of [['x', -1.2, 4.2], ['x', 3.2, 3.8], ['x', -6.9, 4.6], ['z', -1.9, 4.2], ['z', 3.3, 4.1], ['z', 7.6, 2.6], ['x', 7.2, 2.8], ['z', -6.9, 4.5]]) { const k2 = 14 + R.i(14); for (let k = 0; k < k2; k++) { const p = wall(side, u + Math.sin(k * .5 + u) * .16 + R.r(-.16, .16) * (1 - k / k2), y - k * .12, .48 + R.r(0, .1)); leaves.push([...p, .17 * R.r(.8, 1.3), side === 'x' ? 1 : .25, .5, side === 'x' ? .25 : 1, R.pick(th.leaf)]); } }
  for (let i = 0; i < 60; i++) { const a = R() * TAU, d = R.r(6.5, H), x = Math.cos(a) * d, z = Math.sin(a) * d; if (edge(x, z) < -.3 && over(x, z) > .32 && Math.abs(x - GX) > 1.6 && Math.abs(z - MZ) > 1.6) clump(V(x, .2, z), R.r(.25, .42), 20, .18); }
  { const lg = col(new THREE.PlaneGeometry(1, 1), 0xffffff), lm = new THREE.InstancedMesh(lg, mat({ LEAFY: 1 }, 1), leaves.length), lc = new Float32Array(leaves.length * 4), ln = new Float32Array(leaves.length * 3); leaves.forEach((l, i) => { M.makeScale(l[3], l[3], l[3]); M.setPosition(l[0], l[1], l[2]); lm.setMatrixAt(i, M); lc.set([...hex(l[7]), 0], i * 4); ln.set([l[4], l[5], l[6]], i * 3); }); lg.setAttribute('icol', new THREE.InstancedBufferAttribute(lc, 4)); lg.setAttribute('inr', new THREE.InstancedBufferAttribute(ln, 3)); lm.frustumCulled = false; G.add(lm); }
  // banderolas a los lados de la chimenea
  for (const [side, u, c] of [['x', -H + 3.1, 0x3c7c80], ['z', -H + 3.1, 0xa84450]]) { const m = new THREE.Mesh(col(new THREE.PlaneGeometry(.9, 1.9, 3, 8), c), mat({ CLOTH: 1 }, 0)); m.position.set(...wall(side, u + .1, 2.4, .55)); m.rotation.y = wr(side); G.add(m); }
  vitrinas(game, { THREE, col, at, bx, cyl, block, wall, wr, stone, wood, glow, room, coll, V, H });
  const sm = mat({ STONE: 1 }, 0); sm.uniforms.uMoss.value = .82; for (const [l, m] of [[stone, sm], [wood, mat({}, 0)], [glow, mat({}, 1)]]) { const q = new THREE.Mesh(merge(l), m); q.frustumCulled = false; G.add(q); if (l === glow) room.glow = q; }
  for (const t of room.torches) room.lights.push(t.l = { p: t.p.clone().add(V(.25, .4, .25)), c: th.torch, r: t.s > 1 ? 7.5 : 5, i: 1.6, base: t.s > 1 ? 2.2 : 1.6, fl: R() * 9, pri: t.s > 1 ? 3 : 0 });

  room.edge = edge; room.libre = (x, z) => edge(x, z); room.free = (x, z, m = .5) => edge(x, z) < -m - .2 && x > -H + 1 + m && z > -H + 1 + m && !room.colliders.some(c => Math.hypot(c.x - x, c.z - z) < c.r + m);
  room.move = (p, r) => { for (const c of room.colliders) { const dx = p.x - c.x, dz = p.z - c.z, d = Math.hypot(dx, dz), m = c.r + r; if (d < m && d > 1e-4) { p.x = c.x + dx / d * m; p.z = c.z + dz / d * m; } } p.x = Math.max(p.x, -H + .95 + r); p.z = Math.max(p.z, -H + .95 + r); for (let i = 0; i < 4; i++) { const e0 = edge(p.x, p.z) + r + .12; if (e0 <= 0) break; const h = .06, gx = edge(p.x + h, p.z) - edge(p.x - h, p.z), gz = edge(p.x, p.z + h) - edge(p.x, p.z - h), l = Math.hypot(gx, gz) || 1; p.x -= gx / l * e0 * .9; p.z -= gz / l * e0 * .9; } };
  room.dispose = () => { room.off?.(); G.traverse(o => { if (o.isSkinnedMesh) return; o.geometry?.dispose(); o.material?.dispose(); }); };
  return room;
}
