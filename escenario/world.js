// Salas de la mazmorra: suelo de losas roto sobre el abismo, muros de ladrillo, puertas, faroles, vegetación
import * as THREE from '../vendor/three.module.min.js';
import { surfaceNets, Sculpt } from '../render/sculpt.js';
import { mat, ENV, U } from '../render/gfx.js';
import { rng, noise, clamp, lerp, hex, smooth, TAU } from '../nucleo/util.js';

import { THEMES } from './estilos.js';
export { THEMES };
const col = (g, c, em = 0) => { const n = g.attributes.position.count, a = new Float32Array(n * 4), h = hex(c); for (let i = 0; i < n; i++) { a[i * 4] = h[0]; a[i * 4 + 1] = h[1]; a[i * 4 + 2] = h[2]; a[i * 4 + 3] = em; } g.setAttribute('acol', new THREE.BufferAttribute(a, 4)); return g; };
function merge(gs) { const p = [], n = [], u = [], a = [], ix = []; for (let g of gs) { const o = p.length / 3, q = g.attributes; for (let i = 0; i < q.position.count; i++) { p.push(q.position.getX(i), q.position.getY(i), q.position.getZ(i)); n.push(q.normal.getX(i), q.normal.getY(i), q.normal.getZ(i)); u.push(q.uv ? q.uv.getX(i) : 0, q.uv ? q.uv.getY(i) : 0); a.push(q.acol.getX(i), q.acol.getY(i), q.acol.getZ(i), q.acol.getW(i)); } if (g.index) for (const i of g.index.array) ix.push(i + o); else for (let i = 0; i < q.position.count; i++) ix.push(i + o); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setAttribute('acol', new THREE.Float32BufferAttribute(a, 4)); g.setIndex(ix); return g; }
// bloque de piedra con aristas achaflanadas
function block(w, h, d, b = .07) { const s = new THREE.Shape(), x = w / 2 - b, y = h / 2 - b; s.moveTo(-x, -y); s.lineTo(x, -y); s.lineTo(x, y); s.lineTo(-x, y); s.closePath(); const g = new THREE.ExtrudeGeometry(s, { depth: d - b * 2, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: 1, curveSegments: 1 }); g.translate(0, 0, -(d - b * 2) / 2); return g; }
const at = (g, x, y, z, ry = 0, rx = 0, rz = 0, s = 1) => { g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(s, s, s))); return g; };

let cache = {};
const jarG = () => cache.jar ||= (() => { const g = new THREE.LatheGeometry([[0, 0], [.17, 0], [.25, .14], [.26, .28], [.17, .42], [.13, .47], [.18, .54], [.14, .54], [0, .5]].map(p => new THREE.Vector2(...p)), 10); col(g, 0xffffff); const c = g.attributes.acol, p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i), k = y > .2 && y < .33 ? [1.0, .85, .5] : y > .45 ? [.75, .5, .4] : [.9, .55, .38]; c.setXYZ(i, ...k); } g.computeVertexNormals(); return g; })();

export { col, merge, block, at, jarG };
export function buildRoom(spec) {
  const R = rng(spec.seed), th = THEMES[spec.theme], G = new THREE.Group(), H = spec.boss ? 10 : 8.6, room = { spec, th, group: G, H, lights: [], torches: [], colliders: [], doors: [], jars: [], anim: [], motes: [] };
  th.f.forEach((c, i) => ENV.uF.value[i].set(...hex(c))); ENV.uM1.value.set(...hex(th.m1)); ENV.uM2.value.set(...hex(th.m2));
  const sx = spec.seed % 97, over = (x, z) => clamp((noise(x * .28 + sx, z * .28 + 5) - .5) * 2.4 + (th.over - .5) * 1.2 + smooth(H * .55, H, Math.max(-x, -z)) * .5 - (1 - smooth(1.5, 4.5, Math.hypot(x, z))) * .7);
  // suelo
  const edge = (x, z) => { const qx = Math.abs(x) - H + 1.4, qz = Math.abs(z) - H + 1.4, d = Math.hypot(Math.max(qx, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qz), 0) - 1.4; const front = smooth(-H, 0, Math.max(x, z)); return d + front * (noise(x * .55 + sx, z * .55) - .35) * 1.5 + front * (noise(x * 1.9, z * 1.9 + sx) - .5) * .35; };
  room.edge = edge;
  const f = (x, y, z) => { const e = edge(x, z), dn = Math.max(0, -y); const side = e + dn * .42 + (noise(x * .7, y * .9 + sx, z * .7) - .5) * Math.min(1, dn) * 1.9 + (noise(x * 1.8, y * 1.4, z * 1.8) - .5) * Math.min(1, dn) * .5; return Math.max(y, side * .8); };
  const S = surfaceNets(f, [-H - 1, -5.5, -H - 1], [H + 1.2, .66, H + 1.2], .3), g = new THREE.BufferGeometry(); const ac = new Float32Array(S.P.length / 3 * 4);
  for (let i = 0; i < S.P.length; i += 3) { if (S.P[i + 1] > -.17) S.P[i + 1] = 0; ac[i / 3 * 4] = over(S.P[i], S.P[i + 2]); }
  g.setAttribute('position', new THREE.Float32BufferAttribute(S.P, 3)); g.setAttribute('acol', new THREE.BufferAttribute(ac, 4)); g.setIndex(S.idx); g.computeVertexNormals();
  const floor = new THREE.Mesh(g, mat({ FLOOR: 1 }, 2)); floor.frustumCulled = false; G.add(floor);
  for (let i = 0; i < 3; i++) { const q = ENV.uPool.value[i]; q.set(0, 0, 0, 0); if (i < th.pools) { const p = i ? [R.r(3.5, 5.5), R.r(-5, -3)] : [R.r(-5.5, -4), R.r(3.4, 5)]; q.set(p[0], 0, p[1], R.r(1.3, 1.9)); room.pool ||= []; room.pool.push(q.clone()); } }
  const inPool = (x, z, m = 0) => ENV.uPool.value.some(q => q.w > 0 && Math.hypot(x - q.x, z - q.z) < q.w * 1.2 + m);
  // muros
  const bricks = [], stone = [], wood = [], glow = [];
  const nd = spec.exits.length, slot = i => (i === 0 ? 'z' : 'x');       // puerta 0 en el muro derecho, 1 en el izquierdo
  const wallAt = (side, u, y, off = 0) => side === 'x' ? [-H + .1 + off, y, u] : [u, y, -H + .1 + off];
  for (const side of ['x', 'z']) {
    const di = side === 'z' ? 0 : 1, hasDoor = di < nd, sd = side === 'x' ? 11 : 47;
    const wins = [-5.2, 5.2].map(v => v + R.r(-.4, .4));
    for (let row = 0; row < 12; row++) for (let i = -9; i <= 9; i++) {
      const u = i * 1.02 + (row % 2 ? .5 : 0), y = row * .5 + .25; if (Math.abs(u) > H + .2) continue;
      const top = 3.0 + noise(u * .35 + sx, sd) * 3.6 - smooth(H * .55, H, u) * 2.6 + (hasDoor && Math.abs(u) < 2.3 ? .7 : 0); if (y > top || (y > top - .9 && R() < .3)) continue;
      if (hasDoor && Math.hypot(u, Math.max(0, y - 1.9)) < 1.62) continue;
      if (wins.some(w => Math.hypot(u - w, Math.max(0, Math.abs(y - 2.5) - .8)) < .62)) continue;
      const p = wallAt(side, u, y); bricks.push([p, side === 'x' ? Math.PI / 2 : 0, R.pick(th.wall), R.r(-.05, .06), R.r(-.02, .02)]);
    }
    for (const u of wins) { const p = wallAt(side, u, 1.45, .12); stone.push(col(at(block(1.5, .2, .9), ...p, side === 'x' ? Math.PI / 2 : 0), th.wall[1])); }
    if (hasDoor) {
      for (let k = 0; k <= 8; k++) { const a = Math.PI * k / 8, u = Math.cos(a) * 1.68, y = 1.9 + Math.sin(a) * 1.68; stone.push(col(at(block(.66, .55, .95), ...wallAt(side, u, y, .1), side === 'x' ? Math.PI / 2 : 0, 0, 0), th.wall[1])); }
      for (const q of [-1, 1]) for (let k = 0; k < 3; k++) stone.push(col(at(block(.72, .6, 1.0), ...wallAt(side, q * 1.7, .32 + k * .6, .12), side === 'x' ? Math.PI / 2 : 0), th.wall[k % 2 ? 0 : 1]));
      stone.push(col(at(block(3.4, .16, 1.5), ...wallAt(side, 0, .06, .6), side === 'x' ? Math.PI / 2 : 0), th.wall[0]));
      const v = new THREE.Mesh(col(new THREE.PlaneGeometry(3.0, 3.5, 1, 1), 0xffffff), mat({ VEIL: 1 }, 1)); v.material.uniforms.uM2 = { value: new THREE.Vector3(...hex(spec.exits[di].color || 0x5fe0d0)) }; const p = wallAt(side, 0, 1.75, -.12); v.position.set(...p); v.rotation.y = side === 'x' ? Math.PI / 2 : 0; G.add(v);
      const w = wallAt(side, 0, 0, 1.1), L = { p: new THREE.Vector3(...wallAt(side, 0, 1.5, 1.0)), c: hex(spec.exits[di].color || 0x5fe0d0), r: 4.5, i: 0 }; room.lights.push(L); v.visible = false;
      const bars = []; for (let k = -3; k <= 3; k++) { const c = new THREE.CylinderGeometry(.07, .07, 3.4, 5); bars.push(col(at(c, ...wallAt(side, k * .42, 1.7, 0)), 0x4a4058)); const t = new THREE.ConeGeometry(.12, .25, 5); bars.push(col(at(t, ...wallAt(side, k * .42, .1, 0), 0, Math.PI), 0x8a7a98)); } for (const y of [.9, 2.2]) { const c = new THREE.BoxGeometry(2.9, .12, .1); bars.push(col(at(c, ...wallAt(side, 0, y, 0), side === 'x' ? Math.PI / 2 : 0), 0x5a4e6c)); }
      const gate = new THREE.Mesh(merge(bars), mat({}, 0)); G.add(gate); room.doors.push({ pos: new THREE.Vector3(...w), exit: spec.exits[di], veil: v, light: L, gate, k: 0, side });
    }
    for (const u of hasDoor ? [-2.75, 2.75] : [-2.5, 2.5]) { const p = wallAt(side, u, 2.1, .75); const b = new THREE.CylinderGeometry(.24, .1, .28, 7); stone.push(col(at(b, ...p), 0x3a2c40)); const c = new THREE.BoxGeometry(.1, .1, .5); wood.push(col(at(c, ...wallAt(side, u, 2.0, .45), side === 'x' ? Math.PI / 2 : 0), 0x3a2c40)); room.torches.push({ p: new THREE.Vector3(p[0], p[1] + .3, p[2]), s: 1 }); }
    // enredaderas
    for (let k = 0; k < 7 * th.over + 1; k++) room.vines = (room.vines || []).concat([[side, R.r(-H + 1, H - 3), R.r(2.5, 4.4)]]);
    if (spec.boss || th.telas) for (const u of [-4, 4]) { const c = new THREE.PlaneGeometry(1.3, 2.8, 4, 10); const m = new THREE.Mesh(col(c, 0x8a2050), mat({ CLOTH: 1 }, 0)); m.position.set(...wallAt(side, u, 2.9, .5)); m.rotation.y = side === 'x' ? Math.PI / 2 : 0; G.add(m); }
  }
  const bg = col(block(1, .48, .72), 0xffffff), bm = new THREE.InstancedMesh(bg, mat({ STONE: 1 }, 0), bricks.length), M = new THREE.Matrix4(), ic = new Float32Array(bricks.length * 4); bm.material.uniforms.uMoss.value = .88 - th.over * .32;
  bricks.forEach(([p, ry, c, o, t], i) => { M.compose(new THREE.Vector3(p[0] + (ry ? o : 0), p[1], p[2] + (ry ? 0 : o)), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry + t, t)), new THREE.Vector3(1, 1, 1)); bm.setMatrixAt(i, M); ic.set([...hex(c), 0], i * 4); });
  bg.setAttribute('icol', new THREE.InstancedBufferAttribute(ic, 4)); bm.frustumCulled = false; G.add(bm);
  // columnas, escombros, faroles de pie
  const coll = (x, z, r) => room.colliders.push({ x, z, r });
  const pillar = (x, z, h) => { stone.push(col(at(block(1.2, .3, 1.2), x, .15, z), th.wall[1])); stone.push(col(at(block(.98, .18, .98), x, .38, z), th.wall[0])); let y = .47; while (y < h) { const k = Math.min(.62, h - y + .2), c = new THREE.CylinderGeometry(.36, .38, k - .04, 9); stone.push(col(at(c, x + R.r(-.02, .02), y + k / 2, z, R() * 3), R.pick(th.wall))); y += k; } if (h > 3.4) stone.push(col(at(block(1.05, .3, 1.05), x, y + .15, z), th.wall[1])); coll(x, z, .72); };
  const e = H - 1.7; pillar(-e, -e, 4.4); if (spec.boss) { for (const [x, z, h] of [[-e, 0, 3.8], [0, -e, 3.8], [e - .6, -e, 2.2], [-e, e - .6, 2.2]]) if (Math.abs(x) + Math.abs(z) > 1 && !(nd && (x === 0 || z === 0))) pillar(x, z, h); } else { pillar(-e, e - R.r(.8, 2), R.r(.9, 2.4)); pillar(e - R.r(.8, 2), -e, R.r(1.2, 3)); }
  const rub = (x, z, n, s) => { for (let i = 0; i < n; i++) { const q = R.r(.4, 1) * s; stone.push(col(at(block(q, q * .7, q * .8, .06), x + R.r(-.7, .7) * s, q * .3, z + R.r(-.7, .7) * s, R() * 3, R.r(-.3, .3), R.r(-.3, .3)), R.pick(th.wall))); } };
  for (let i = 0; i < 7; i++) { const a = R.r(0, TAU), d = R.r(H * .72, H * .92), x = Math.cos(a) * d, z = Math.sin(a) * d; if (edge(x, z) < -.6 && Math.abs(x) > 2.6 && Math.abs(z) > 2.6) { rub(x, z, 3 + R.i(4), R.r(.4, .8)); coll(x, z, .5); } }
  const lantern = (x, z, rot) => { const c = 0x3a2c40, d = [Math.cos(rot), Math.sin(rot)]; wood.push(col(at(new THREE.CylinderGeometry(.05, .08, 2.5, 6), x, 1.25, z), c)); wood.push(col(at(block(.4, .16, .4, .04), x, .08, z), c)); wood.push(col(at(new THREE.BoxGeometry(.62, .06, .06), x + d[0] * .28, 2.42, z + d[1] * .28, -rot), c)); const lx = x + d[0] * .52, lz = z + d[1] * .52; wood.push(col(at(new THREE.ConeGeometry(.22, .16, 4), lx, 2.26, lz, .78), c)); glow.push(col(at(new THREE.BoxGeometry(.2, .3, .2), lx, 2.02, lz), 0xffd45a, 1)); wood.push(col(at(new THREE.BoxGeometry(.28, .05, .28), lx, 1.85, lz), c)); room.lights.push({ p: new THREE.Vector3(lx, 1.9, lz), c: [1.15, .78, .36], r: 5.5, i: 1.5, base: 1.5, fl: R() * 9 }); coll(x, z, .3); };
  const Ls = [[-H + 2.3, H - 2.6, .2], [H - 2.6, -H + 2.3, 1.4]]; if (!spec.dark) Ls.forEach(l => lantern(...l)); if (spec.boss) { lantern(H - 3, H - 4.6, 3); }
  // velas y setas luminosas
  for (let i = 0; i < 9; i++) { const a = R.r(0, TAU), d = R.r(H * .5, H * .85), x = Math.cos(a) * d, z = Math.sin(a) * d; if (edge(x, z) > -.7 || inPool(x, z, .3) || (Math.abs(x) < 2 && z < -5) || (Math.abs(z) < 2 && x < -5)) continue;
    if (over(x, z) > .45 && !th.calderos) { for (let k = 0; k < 4; k++) { const q = R.r(.5, 1), px = x + R.r(-.4, .4), pz = z + R.r(-.4, .4), s = new THREE.CylinderGeometry(.03, .045, .3 * q, 5); wood.push(col(at(s, px, .15 * q, pz), 0xe0d0c0)); const c = new THREE.SphereGeometry(.15 * q, 8, 5, 0, TAU, 0, Math.PI / 2); glow.push(col(at(c, px, .28 * q, pz), th.m2, .75)); } room.lights.push({ p: new THREE.Vector3(x, .5, z), c: hex(th.m2), r: 2.2, i: .8, base: .8, fl: R() * 9, slow: 1 }); }
    else if (i < 5) { for (let k = 0; k < 5; k++) { const h = R.r(.1, .32), px = x + R.r(-.3, .3), pz = z + R.r(-.3, .3); wood.push(col(at(new THREE.CylinderGeometry(.055, .065, h, 6), px, h / 2, pz), 0xf0dcc0)); glow.push(col(at(new THREE.ConeGeometry(.035, .13, 5), px, h + .08, pz), 0xffd860, 1)); } room.lights.push({ p: new THREE.Vector3(x, .5, z), c: th.torch, r: 2.8, i: .9, base: .9, fl: R() * 9 }); } }
  // calderos/estatuas en los hornos y árbol en el jardín
  const leaves = [];
  const clump = (c, r, n, sz) => { for (let i = 0; i < n; i++) { const v = new THREE.Vector3(R() - .5, R() - .5, R() - .5).normalize(), q = v.clone().multiplyScalar(r * R.r(.65, 1.05)); q.y *= .72; leaves.push([c.x + q.x, c.y + q.y, c.z + q.z, sz * R.r(.75, 1.2), v.x, v.y + .25, v.z, v.y > .35 ? th.leaf[1] : v.y < -.25 ? th.leaf[2] : th.leaf[0]]); } };
  if (spec.tree) { const x = -H + 2.9, z = H * .30, t = new Sculpt({ a: [null, 0, 0, 0] }), B = th.tronco, P = [[0, 2.0, 0], [.35, 3.1, .25], [-.5, 3.2, -.3], [.9, 3.7, -.2], [-.2, 4.1, .4]]; t.cone('a', [0, 0, 0], .42, [.12, 1.1, .05], .26, B, .2).cone('a', [.12, 1.1, .05], .27, P[0], .22, B, .15); for (let i = 1; i < 5; i++) t.cone('a', P[0], .17, P[i], .07, B, .12); for (let i = 0; i < 6; i++) { const a = i * 1.05 + .3; t.cone('a', [0, .2, 0], .17, [Math.cos(a) * .95, .0, Math.sin(a) * .95], .05, B, .16); } const m = new THREE.Mesh(t.build(.06), mat({ STONE: 1 }, 0)); m.material.uniforms.uMoss.value = .7; m.position.set(x, 0, z); G.add(m); coll(x, z, .85); const o = new THREE.Vector3(x, 0, z); for (const [c, r, n] of [[[0, 4.1, 0], 1.25, 190], [[1.1, 3.8, -.2], .95, 120], [[-1, 3.6, -.3], .95, 120], [[.2, 3.6, 1.0], .95, 130], [[-.2, 4.9, -.1], .85, 100]]) clump(o.clone().add(new THREE.Vector3(...c)), r, n, .27); room.petals = { p: o.clone().setY(3.8), r: 1.8 }; }
  if (th.calderos) for (const [x, z] of [[-H + 2.2, -3.9], [3.9, -H + 2.2]]) { stone.push(col(at(new THREE.CylinderGeometry(.8, .62, .6, 9), x, .3, z), th.wall[0])); stone.push(col(at(new THREE.TorusGeometry(.76, .13, 5, 12), x, .62, z, 0, Math.PI / 2), th.wall[1])); glow.push(col(at(new THREE.CircleGeometry(.68, 9), x, .6, z, 0, -Math.PI / 2), 0xff8a30, 1)); room.torches.push({ p: new THREE.Vector3(x, .7, z), s: 2.4 }); coll(x, z, .95); }
  for (const [side, u, y] of room.vines || []) { const n = 12 + R.i(16); for (let k = 0; k < n; k++) { const p = wallAt(side, u + Math.sin(k * .5 + u) * .16 + R.r(-.16, .16) * (1 - k / n), y - k * .13, .48 + R.r(0, .1)); if (p[1] < .1) break; leaves.push([...p, .17 * R.r(.8, 1.3), side === 'x' ? 1 : .25, .5, side === 'x' ? .25 : 1, R.pick(th.leaf)]); } }
  for (let i = 0; i < 26 * th.over; i++) { const a = R() * TAU, d = R.r(H * .55, H * .98), x = Math.cos(a) * d, z = Math.sin(a) * d; if (edge(x, z) < -.35 && over(x, z) > .5 && !inPool(x, z, .2) && Math.abs(x) > 1.8 && Math.abs(z) > 1.8) clump(new THREE.Vector3(x, .25, z), R.r(.3, .5), 26, .2); }
  if (leaves.length) { const lg = col(new THREE.PlaneGeometry(1, 1), 0xffffff), lm = new THREE.InstancedMesh(lg, mat({ LEAFY: 1 }, 1), leaves.length), lc = new Float32Array(leaves.length * 4), ln = new Float32Array(leaves.length * 3); leaves.forEach((l, i) => { M.makeScale(l[3], l[3], l[3]); M.setPosition(l[0], l[1], l[2]); lm.setMatrixAt(i, M); lc.set([...hex(l[7]), 0], i * 4); ln.set([l[4], l[5], l[6]], i * 3); }); lg.setAttribute('icol', new THREE.InstancedBufferAttribute(lc, 4)); lg.setAttribute('inr', new THREE.InstancedBufferAttribute(ln, 3)); lm.frustumCulled = false; G.add(lm); }
  // hierba en las juntas
  const tuf = []; for (let i = 0; i < 5200; i++) { const x = R.r(-H, H), z = R.r(-H, H), o = over(x, z); if (edge(x, z) > -.25 || inPool(x, z, -.05) || o < .35 || R() > o * 1.1 - .15) continue; tuf.push([x, z, R.r(.55, 1.15) * (.6 + o * .55), R() * TAU, R() < .03 ? 1 : 0]); }
  if (tuf.length) { const p = [], n = [], ix = []; for (let b = 0; b < 4; b++) { const a = b * 1.7, r = .05 + b * .012, bx = Math.cos(a) * r, bz = Math.sin(a) * r, w = .028, h = .22 + (b % 3) * .07, o = p.length / 3, lx = Math.cos(a) * .1, lz = Math.sin(a) * .1; p.push(bx - w * .7, 0, bz + w * .7, bx + w * .7, 0, bz - w * .7, bx + lx, h, bz + lz); n.push(0, 1, 0, 0, 1, 0, 0, 1, 0); ix.push(o, o + 1, o + 2); } const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); gg.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); gg.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(p.length / 3 * 2), 2)); gg.setIndex(ix); col(gg, 0xffffff); const gm = new THREE.InstancedMesh(gg, mat({ GRASS: 1 }, 1), tuf.length), gc = new Float32Array(tuf.length * 4), a = hex(th.f[0]), b = hex(th.f[1]); tuf.forEach(([x, z, s, r, fl], i) => { M.compose(new THREE.Vector3(x, 0, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, r, 0)), new THREE.Vector3(s, s, s)); gm.setMatrixAt(i, M); const k = R.r(.4, 1.25), h = fl ? hex(th.m2) : [0, 1, 2].map(j => lerp(a[j], b[j], k)); gc.set([...h, fl ? .5 : 0], i * 4); }); gg.setAttribute('icol', new THREE.InstancedBufferAttribute(gc, 4)); gm.frustumCulled = false; G.add(gm); }
  const sm = mat({ STONE: 1 }, 0); sm.uniforms.uMoss.value = .84 - th.over * .28; for (const [l, m] of [[stone, sm], [wood, mat({}, 0)], [glow, mat({}, 1)]]) if (l.length) { const q = new THREE.Mesh(merge(l), m); q.frustumCulled = false; G.add(q); if (l === glow) room.glow = q; }
  // vasijas
  for (let i = 0; i < 9; i++) { const c = R() < .5 ? [-H + R.r(1.5, 2.3), R.r(-H + 2, H - 2.5)] : [R.r(-H + 2, H - 2.5), -H + R.r(1.5, 2.3)]; if (room.colliders.some(o => Math.hypot(o.x - c[0], o.z - c[1]) < o.r + .4) || Math.min(Math.abs(c[0]), Math.abs(c[1])) < 2.4) continue; const j = new THREE.Mesh(jarG(), mat({}, 0)); const s = R.r(.85, 1.25); j.scale.setScalar(s); j.position.set(c[0], 0, c[1]); j.rotation.y = R() * 6; G.add(j); room.jars.push({ m: j, x: c[0], z: c[1], r: .28 * s, on: true }); }
  for (const t of room.torches) room.lights.push(t.l = { p: t.p.clone().add(new THREE.Vector3(.1, .35, .1)), c: th.torch, r: t.s > 1 ? 6.5 : 5, i: 1.6, base: t.s > 1 ? 2.1 : 1.6, fl: R() * 9 });
  if (spec.dark) for (const l of room.lights) if (l.base) l.base *= .28;
  room.free = (x, z, m = .5) => edge(x, z) < -m - .2 && x > -H + 1 + m && z > -H + 1 + m && !room.colliders.some(c => Math.hypot(c.x - x, c.z - z) < c.r + m);
  room.move = (p, r) => { // resuelve colisiones con el borde y los obstáculos
    for (const c of room.colliders) { const dx = p.x - c.x, dz = p.z - c.z, d = Math.hypot(dx, dz), m = c.r + r; if (d < m && d > 1e-4) { p.x = c.x + dx / d * m; p.z = c.z + dz / d * m; } }
    for (const j of room.jars) if (j.on) { const dx = p.x - j.x, dz = p.z - j.z, d = Math.hypot(dx, dz), m = j.r + r; if (d < m && d > 1e-4) { p.x = j.x + dx / d * m; p.z = j.z + dz / d * m; } }
    p.x = Math.max(p.x, -H + .95 + r); p.z = Math.max(p.z, -H + .95 + r);
    for (let i = 0; i < 4; i++) { const e0 = edge(p.x, p.z) + r + .12; if (e0 <= 0) break; const h = .06, gx = edge(p.x + h, p.z) - edge(p.x - h, p.z), gz = edge(p.x, p.z + h) - edge(p.x, p.z - h), l = Math.hypot(gx, gz) || 1; p.x -= gx / l * e0 * .9; p.z -= gz / l * e0 * .9; }
  };
  room.dispose = () => G.traverse(o => { if (o.geometry && o.geometry !== cache.jar) o.geometry.dispose(); if (o.material) o.material.dispose(); });
  return room;
}

// Cofre y hoguera para las salas de descanso
// Cofres: madera, hierro, maldito y dorado. Colores: caja, tapa, herrajes, brillo de dentro
const COFRE = { madera: [0x8a4a2c, 0x9a5634, 0xd8a040, 0xffe08a], hierro: [0x5c6480, 0x707a98, 0xb8c0d8, 0x9ae0ff], maldito: [0x4a1c40, 0x642450, 0xc84a6a, 0xff5a8a], dorado: [0xc88a2c, 0xe0a83c, 0xfff0b0, 0xffffff] };
export function chest(G, tipo = 'madera') { const [K, K2, F, Z] = COFRE[tipo] || COFRE.madera; const g = new THREE.Group(), m = mat({}, 0), B = (w, h, d, x, y, z, c, e = 0) => col(at(block(w, h, d, .04), x, y, z), c, e); const base = new THREE.Mesh(merge([B(1.3, .55, .85, 0, .3, 0, K), B(.12, .6, .92, -.5, .3, 0, F), B(.12, .6, .92, .5, .3, 0, F), B(1.36, .1, .92, 0, .55, 0, F), B(1.1, .06, .65, 0, .6, 0, Z, 1)]), m); const lid = new THREE.Mesh(merge([B(1.3, .3, .85, 0, .15, .42, K2), B(.12, .36, .92, -.5, .16, .42, F), B(.12, .36, .92, .5, .16, .42, F), B(1.0, .16, .6, 0, .34, .42, K2), B(.22, .26, .1, 0, .06, .88, Z, .5)]), m); lid.position.set(0, .6, -.42); g.add(base, lid); g.rotation.y = Math.PI / 4; G.add(g); return { g, lid }; }
export function bonfire(G) { const L = []; for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; L.push(col(at(block(.34, .24, .3, .05), Math.cos(a) * .72, .12, Math.sin(a) * .72, -a), i % 2 ? 0x7a7490 : 0x625c78)); } for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; L.push(col(at(new THREE.CylinderGeometry(.07, .09, .95, 6), Math.cos(a) * .24, .32, Math.sin(a) * .24, -a, 0, .75), 0x5a3428)); } L.push(col(at(new THREE.CylinderGeometry(.42, .5, .08, 9), 0, .05, 0), 0xff7a2e, 1)); const m = new THREE.Mesh(merge(L), mat({}, 0)); G.add(m); return m; }

// Altar de las mechas: columna de piedra con un cuenco y, encima, una llama por cada color. Devuelve { g, llamas: [malla], alza(k) }
export function altar(G, colores) {
  const g = new THREE.Group(), P = []; P.push(col(at(new THREE.CylinderGeometry(1.15, 1.3, .22, 8), 0, .11, 0), 0x6a5c80), col(at(new THREE.CylinderGeometry(.92, 1.02, .2, 8), 0, .31, 0), 0x7c6c94), col(at(new THREE.CylinderGeometry(.34, .5, .75, 8), 0, .76, 0), 0x6a5c80), col(at(new THREE.CylinderGeometry(.66, .38, .3, 8), 0, 1.25, 0), 0x8c7ca4), col(at(new THREE.CylinderGeometry(.54, .54, .05, 8), 0, 1.4, 0), 0xffe08a, .3));
  for (let i = 0; i < 4; i++) { const a = i * PI2q + PI2q / 2; P.push(col(at(block(.26, .5, .26, .05), Math.cos(a) * 1.02, .5, Math.sin(a) * 1.02, -a), 0x5c4e72)); }
  g.add(new THREE.Mesh(merge(P), mat({}, 0)));
  const llamas = colores.map(c => { const m = new THREE.Mesh(merge([col(at(new THREE.OctahedronGeometry(.2), 0, 0, 0, 0, 0, 0), c, .45), col(at(new THREE.ConeGeometry(.15, .42, 6), 0, .24, 0), c, .45), col(at(new THREE.OctahedronGeometry(.09), 0, 0, .12), 0xffffff, .5)]), mat({}, 1)); g.add(m); return m; });
  G.add(g); return { g, llamas };
}
const PI2q = Math.PI / 2;
