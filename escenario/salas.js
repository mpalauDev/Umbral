// Construye en 3D las salas y pasillos de un piso generado por pisos.js, con el mismo aspecto que buildRoom.
// Cada sala vive en coordenadas propias: (0, 0) es el centro de su zona de combate.
import * as THREE from '../vendor/three.module.min.js';
import { surfaceNets, Sculpt } from '../render/sculpt.js';
import { mat } from '../render/gfx.js';
import { rng, noise, clamp, lerp, hex, smooth, TAU } from '../nucleo/util.js';
import { THEMES, col, merge, block, at, jarG } from './world.js';
import { adorna } from './adornos.js';
import { huecoEnMuro } from './camara.js';
import { montaZona } from './zona.js';
import { ponLugar } from './lugares.js';
import { VACIO, AGUA } from '../roguelike/terreno.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), PI2 = Math.PI / 2;
export const COLOR = { inicio: 0x8af0dc, captura: 0xa8dc5c, entrenador: 0xff8a3c, capitan: 0xff5a4a, tesoro: 0xffd45a, tienda: 0x8af0dc, hoguera: 0xff9a4a, jefe: 0xff5a8a, secreta: 0xb896f0, altar: 0xc89cf8, zona: 0x6ad0ff, guardian: 0xff5a8a, guarida: 0xc8743c, boveda: 0xffc040, encuentro: 0xe0a0ff, origen: 0xffc0e8, ave: 0xc0e8ff };
export const NORMAL = { 'x-': [-1, 0], 'x+': [1, 0], 'z-': [0, -1], 'z+': [0, 1] };

// Uniforms propios de cada pieza: paleta, charcos y disolución (0 visible, 1 invisible)
export function entorno(th) {
  const e = { uF: { value: th.f.map(c => V(...hex(c))) }, uM1: { value: V(...hex(th.m1)) }, uM2: { value: V(...hex(th.m2)) }, uPool: { value: [0, 1, 2].map(() => new THREE.Vector4(0, 0, 0, 0)) }, uDis: { value: 0 }, uMuro: { value: 0 }, uFlashC: { value: V(...hex(th.f[5])).multiplyScalar(.55) } };
  e.mat = (defs, id, muro) => { const m = mat(defs, id); Object.assign(m.uniforms, { uF: e.uF, uM1: e.uM1, uM2: e.uM2, uPool: e.uPool, uDis: muro ? e.uMuro : e.uDis, uFlashC: e.uFlashC }); return m; };
  return e;
}

// --- Contorno de la sala a partir de sus losetas. En una zona, los fosos y el agua de dentro no llevan muro ni borde roto (dentro: true). nada: el agua también se pisa
function contorno(s, nada = false) {
  const lleno = (i, j) => s.filas[j]?.[i] === '#' || nada === 'todo' && !!s.mapa?.[j]?.[i] && s.mapa[j][i] !== '.' || nada && !!s.mapa?.[j]?.[i] && AGUA.includes(s.mapa[j][i]), hueco = (i, j) => !!s.mapa?.[j]?.[i] && (VACIO + AGUA).includes(s.mapa[j][i]), tramos = [];
  for (const lado in NORMAL) {
    const [dx, dz] = NORMAL[lado], n = dx ? s.w : s.h, m = dx ? s.h : s.w;
    for (let a = 0; a < n; a++) { let ini = -1, era = 0; for (let b = 0; b <= m; b++) { const [i, j] = dx ? [a, b] : [b, a], borde = b < m && lleno(i, j) && !lleno(i + dx, j + dz) ? hueco(i + dx, j + dz) ? 2 : 1 : 0; if (ini >= 0 && borde !== era) { const cu = dx ? s.ci : s.cj, cv = dx ? s.cj : s.ci; tramos.push({ lado, eje: dx ? 'x' : 'z', atras: dx + dz < 0 && era === 1, dentro: era === 2, c: (a - cu) * 2 + (dx + dz), a: (ini - cv) * 2 - 1, b: (b - 1 - cv) * 2 + 1 }); ini = -1; } if (borde && ini < 0) ini = b; era = borde; } }
  }
  const dist = (t, x, z) => { const u = t.eje === 'x' ? z : x, v = (t.eje === 'x' ? x : z) - t.c; return Math.hypot(v, Math.max(t.a - u, 0, u - t.b)); };
  const dentro = (x, z) => lleno(Math.round(x / 2) + s.ci, Math.round(z / 2) + s.cj);
  return { tramos, dist, dentro };
}

// Malla de roca con suelo plano a partir de un borde 2D; edge < 0 es suelo
export function roca(edge, lo, hi, ox, oz, musgo, e, hondo = 5.5) {
  const h = .3, nx = Math.ceil((hi[0] - lo[0]) / h) + 1, nz = Math.ceil((hi[1] - lo[1]) / h) + 1, E = new Float32Array(nx * nz);
  for (let k = 0; k < nz; k++) for (let i = 0; i < nx; i++) E[k * nx + i] = edge(lo[0] + i * h, lo[1] + k * h);
  const f = (x, y, z) => { const b = E[Math.round((z - lo[1]) / h) * nx + Math.round((x - lo[0]) / h)], dn = Math.max(0, -y), m = Math.min(1, dn), base = b + dn * .42; if ((base + m * 1.2) * .8 < y) return y; if (base - m * 1.2 > .5) return (base - m) * .8; return Math.max(y, (base + (noise((x + ox) * .7, y * .9, (z + oz) * .7) - .5) * m * 1.9 + (noise((x + ox) * 1.8, y * 1.4, (z + oz) * 1.8) - .5) * m * .5) * .8); };
  const S = surfaceNets(f, [lo[0], -hondo, lo[1]], [hi[0], .66, hi[1]], h), g = new THREE.BufferGeometry(), ac = new Float32Array(S.P.length / 3 * 4);
  for (let i = 0; i < S.P.length; i += 3) { if (S.P[i + 1] > -.17) S.P[i + 1] = 0; ac[i / 3 * 4] = musgo(S.P[i], S.P[i + 2]); }
  g.setAttribute('position', new THREE.Float32BufferAttribute(S.P, 3)); g.setAttribute('acol', new THREE.BufferAttribute(ac, 4)); g.setIndex(S.idx); g.computeVertexNormals();
  return new THREE.Mesh(g, e.mat({ FLOOR: 1 }, 2));
}
function ladrillos(L, e, over, muro) {
  const bg = col(block(1, .48, .72), 0xffffff), bm = new THREE.InstancedMesh(bg, e.mat({ STONE: 1 }, 0, muro), L.length), M = new THREE.Matrix4(), ic = new Float32Array(L.length * 4); bm.material.uniforms.uMoss.value = .88 - over * .32;
  L.forEach(([p, ry, c, o, t], i) => { M.compose(V(p[0] + (ry ? o : 0), p[1], p[2] + (ry ? 0 : o)), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry + t, t)), V(1, 1, 1)); bm.setMatrixAt(i, M); ic.set([...hex(c), 0], i * 4); });
  bg.setAttribute('icol', new THREE.InstancedBufferAttribute(ic, 4)); return bm;
}
function farolPie(stone, wood, glow, room, x, z, rot, R) { const c = 0x3a2c40, d = [Math.cos(rot), Math.sin(rot)]; wood.push(col(at(new THREE.CylinderGeometry(.05, .08, 2.5, 6), x, 1.25, z), c), col(at(block(.4, .16, .4, .04), x, .08, z), c), col(at(new THREE.BoxGeometry(.62, .06, .06), x + d[0] * .28, 2.42, z + d[1] * .28, -rot), c)); const lx = x + d[0] * .52, lz = z + d[1] * .52; wood.push(col(at(new THREE.ConeGeometry(.22, .16, 4), lx, 2.26, lz, .78), c), col(at(new THREE.BoxGeometry(.28, .05, .28), lx, 1.85, lz), c)); glow.push(col(at(new THREE.BoxGeometry(.2, .3, .2), lx, 2.02, lz), 0xffd45a, 1)); room.lights.push({ p: V(lx, 1.9, lz), c: [1.15, .78, .36], r: 5.5, i: 1.5, base: 1.5, fl: R() * 9 }); }

// Lo que tapa un paso cerrado: cambia los barrotes de L por rocas, zarzas o un sello, o les pone un candado. alto: hasta dónde llega; off: separación del muro
function tapon(L, tipo, W, u, alto, off, ry, R) {
  const bajo = alto < 2;
  if (tipo === 'cerradura') { const y = bajo ? .55 : 1.55, f = off + .16; for (const q of [-1, 1]) L.push(col(at(new THREE.BoxGeometry(3, .1, .1), ...W(u, y, f - .04), ry, 0, q * (bajo ? .2 : .5)), 0x8a7a98)); L.push(col(at(block(.62, .56, .26, .06), ...W(u, y - .1, f + .1), ry), 0xf0b840, .25), col(at(new THREE.TorusGeometry(.2, .06, 6, 12), ...W(u, y + .26, f + .1), ry), 0xc8ccd8), col(at(new THREE.BoxGeometry(.1, .24, .06), ...W(u, y - .12, f + .26), ry), 0x2a1424)); return; }
  L.length = 0;
  if (tipo === 'zarzas') { for (let k = 0; k < (bajo ? 16 : 24); k++) { const y = R.r(.05, alto * .9), l = R.r(1, 1.9), z = R.r(-1.1, 1.1); L.push(col(at(new THREE.CylinderGeometry(.05, .085, l, 5), ...W(u + R.r(-.95, .95), y, off + R.r(-.12, .28)), ry, R.r(-.4, .4), z), R.pick([0x4a2c34, 0x5c3438, 0x3c2430]))); for (let j = 0; j < 3; j++) L.push(col(at(new THREE.ConeGeometry(.05, .26, 4), ...W(u + R.r(-1.3, 1.3), y + R.r(-.35, .35), off + R.r(0, .4)), ry, R.r(-1.4, 1.4), R.r(-2, 2)), R.pick([0xc84a5c, 0xe07a6a, 0x9a3850]))); } return; }
  if (tipo === 'sello') { const r = bajo ? .55 : 1.15, y = bajo ? .62 : 1.6; for (let k = -4; k <= 4; k++) L.push(col(at(new THREE.BoxGeometry(.05, alto - Math.abs(k) * alto * .06, .05), ...W(u + k * .33, alto / 2, off), ry), 0xffe08a, .9)); for (const q of [r, r * .62]) L.push(col(at(new THREE.TorusGeometry(q, .05, 5, 22), ...W(u, y, off + .08), ry), 0xfff2c0, 1)); for (let k = 0; k < 6; k++) { const a = k / 6 * TAU; L.push(col(at(new THREE.OctahedronGeometry(.11), ...W(u + Math.cos(a) * r * .81, y + Math.sin(a) * r * .81, off + .1)), 0xffc84a, 1)); } return; }
  // un paso que corta la marea: dos postes y una cuerda con boyas
  if (tipo.startsWith('marea_')) { for (const q of [-1, 1]) L.push(col(at(new THREE.CylinderGeometry(.09, .12, 1.3, 7), ...W(u + q * 1.2, .65, off)), 0x6e4a30)); for (let k = -5; k <= 5; k++) { const y = .72 + (k / 5) ** 2 * .36; L.push(col(at(new THREE.BoxGeometry(.28, .07, .07), ...W(u + k * .23, y, off), ry), 0xd8c090)); if (k % 2 && Math.abs(k) < 4) L.push(col(at(new THREE.SphereGeometry(.17, 8, 6), ...W(u + k * .23, y - .12, off)), k % 4 === 1 ? 0xf0e8d8 : 0xe0604a, .1)); } return; }
  // puertas de las islas: eléctrica, portón de la mina, verja que pide medallas, y la que no se ve
  if (tipo === 'corriente') { for (let k = -3; k <= 3; k++) L.push(col(at(new THREE.CylinderGeometry(.06, .06, alto, 6), ...W(u + k * .42, alto / 2, off)), 0x5c6a80)); for (const y of [.25, .6, .95].map(q => q * alto)) { L.push(col(at(new THREE.BoxGeometry(2.8, .1, .12), ...W(u, y, off), ry), 0x484c5a)); for (let k = -4; k < 4; k++) L.push(col(at(new THREE.BoxGeometry(.38, .05, .05), ...W(u + k * .33 + .16, y + .12 + (k % 2 ? .07 : 0), off + .1), ry, 0, k % 2 ? .5 : -.5), 0x8ae8ff, 1)); } for (const q of [-1, 1]) L.push(col(at(new THREE.SphereGeometry(.18, 8, 6), ...W(u + q * 1.5, alto, off)), 0x8ae8ff, 1)); return; }
  if (tipo === 'lamparas') { for (let k = -3; k <= 3; k++) L.push(col(at(block(.42, alto, .2, .04), ...W(u + k * .43, alto / 2, off), ry), k % 2 ? 0x5c4030 : 0x6c4c38)); for (const q of [.2, .8]) L.push(col(at(new THREE.BoxGeometry(3, .16, .1), ...W(u, alto * q, off + .14), ry), 0x484c5a)); for (let k = 0; k < 4; k++) L.push(col(at(new THREE.SphereGeometry(bajo ? .12 : .17, 8, 6), ...W(u - .9 + k * .6, alto * .5, off + .18)), 0xffc860, .25)); return; }
  if (tipo === 'medallas') { for (let k = -4; k <= 4; k++) { L.push(col(at(new THREE.CylinderGeometry(.05, .05, alto, 6), ...W(u + k * .34, alto / 2, off)), 0x4a4658), col(at(new THREE.ConeGeometry(.1, .24, 5), ...W(u + k * .34, alto + .1, off)), 0xe0b030)); } L.push(col(at(new THREE.BoxGeometry(3, .1, .1), ...W(u, alto * .2, off), ry), 0x4a4658), col(at(new THREE.BoxGeometry(3, .1, .1), ...W(u, alto * .8, off), ry), 0x4a4658), col(at(new THREE.CylinderGeometry(.36, .36, .1, 8), ...W(u, alto * .5, off + .1), ry, PI2), 0xffd45a, .5)); return; }
  if (tipo === 'invisible') { for (let k = 0; k < 4; k++) L.push(col(at(new THREE.BoxGeometry(.14, .03, .09), ...W(u - .8 + k * .5, .04, off + (k % 2) * .3), k), 0x9ad07a)); return; }
  for (let k = 0, n = bajo ? 11 : 13; k < n; k++) { const h = R.r(bajo ? .4 : .45, bajo ? .75 : .85); L.push(col(at(block(h * 1.25, h, h), ...W(u + R.r(-1.25, 1.25), .22 + (k / n) * alto * .75, off + R.r(-.15, .25)), R.r(0, 3), R.r(-.4, .4), R.r(-.4, .4)), R.pick([0x6a6078, 0x7c7088, 0x564c66]))); }
}

export function construirSala(s, { dark = false } = {}) {
  const R = rng(s.semilla), th = THEMES[s.tema], G = new THREE.Group(), e = entorno(th), jefe = s.tipo === 'jefe', C = contorno(s), sx = s.semilla % 97;
  const room = { sala: s, th, group: G, H: Math.max(s.w, s.h), env: e, lights: [], torches: [], colliders: [], doors: [], jars: [], motes: [], spec: { theme: s.tema, kind: s.tipo, seed: s.semilla, dark } };
  const muros = room.muros = new THREE.Group(); G.add(muros);
  const lim = { x0: -s.ci * 2 - 1, z0: -s.cj * 2 - 1 }; lim.x1 = lim.x0 + s.w * 2; lim.z1 = lim.z0 + s.h * 2; room.lim = lim;
  const aPuerta = (x, z) => { let d = 9; for (const p of s.puertas) if (!p.secreta) d = Math.min(d, Math.hypot(x - p.x, z - p.z)); return d; };
  // borde del suelo: recto junto a los muros del fondo, roto sobre el abismo por delante
  const edge = room.edge = (x, z) => {
    let df = 1e9, db = 1e9, di = 1e9; for (const t of C.tramos) { const d = C.dist(t, x, z); if (t.dentro) di = Math.min(di, d); else if (t.atras) db = Math.min(db, d); else df = Math.min(df, d); }
    const d = Math.min(df, db, di) * (C.dentro(x, z) ? -1 : 1), roto = (s.mapa ? smooth(.5, 1.8, di) * .5 : 1) * smooth(-.6, 1.6, db - df) * smooth(1.9, 3.2, aPuerta(x, z));
    return d + roto * ((noise((x + sx) * .55, (z + sx) * .55) - .3) * 1.35 + (noise(x * 1.9, z * 1.9 + sx) - .5) * .35);
  };
  // zona pisable: el borde, menos el grosor de los muros
  room.suelo = (x, z) => { let db = 1e9; for (const t of C.tramos) if (t.atras) db = Math.min(db, C.dist(t, x, z)); return Math.max(edge(x, z), .83 - db); };
  // En una zona, el borde de fuera sin contar fosos ni agua: dentro manda el terreno (roguelike/heroe.js)
  if (s.mapa) { const N = contorno(s, 'todo'); room.fuera = (x, z) => { let df = 1e9, db = 1e9; for (const t of N.tramos) { const q = N.dist(t, x, z); if (t.atras) db = Math.min(db, q); else df = Math.min(df, q); } const roto = smooth(-.6, 1.6, db - df) * smooth(1.9, 3.2, aPuerta(x, z)); return Math.max(Math.min(df, db) * (N.dentro(x, z) ? -1 : 1) + roto * ((noise((x + sx) * .55, (z + sx) * .55) - .3) * 1.35 + (noise(x * 1.9, z * 1.9 + sx) - .5) * .35), .83 - db); }; }
  const over = (x, z) => clamp((noise((x + sx) * .28, z * .28 + 5) - .5) * 2.4 + (th.over - .5) * 1.2 + smooth(-2.5, .2, edge(x, z)) * .4 - (1 - smooth(1.5, 4.5, Math.hypot(x, z))) * .7);
  G.add(roca(edge, [lim.x0 - 1.2, lim.z0 - 1.2], [lim.x1 + 1.2, lim.z1 + 1.2], sx, sx, over, e));

  const P = t => s.props.filter(p => p.t === t); let np = 0;
  for (const p of P('p').slice(0, 3)) { const r = R.r(1.25, 1.65); e.uPool.value[np++].set(s.x + p.x, 0, s.z + p.z, r); (room.pool ||= []).push(new THREE.Vector4(p.x, 0, p.z, r)); }
  const inPool = (x, z, m = 0) => (room.pool || []).some(q => Math.hypot(x - q.x, z - q.z) < q.w * 1.2 + m);

  // --- muros del fondo
  const bajos = [], altos = [], stone = [], wood = [], glow = [], mStone = [], mWood = [], vides = [], coll = (x, z, r) => room.colliders.push({ x, z, r });
  // cuánto puede subir un muro sin tapar suelo de esta misma sala que quede detrás
  const techo = (x, z) => { for (let d = 1; d < 9; d += .5) if (C.dentro(x - d * .7071 - .2, z - d * .7071 - .2)) return Math.max(.4, d * .5); return 99; };
  for (const t of C.tramos.filter(t => t.atras)) {
    const X = t.eje === 'x', ry = X ? PI2 : 0, W = (u, y, off = 0) => X ? [t.c + .1 + off, y, u] : [u, y, t.c + .1 + off], sd = X ? 11 : 47;
    const ps = s.puertas.filter(p => p.lado === t.lado && Math.abs((X ? p.x : p.z) - t.c) < .1 && (X ? p.z : p.x) > t.a && (X ? p.z : p.x) < t.b).map(p => ({ p, u: X ? p.z : p.x }));
    const wins = []; for (let u = t.a + 2.6; u < t.b - 2; u += 1) if (ps.every(q => Math.abs(q.u - u) > 3.9) && wins.every(w => Math.abs(w - u) > 4.4) && techo(...(X ? [t.c, u] : [u, t.c])) > 9 && R() < .55) wins.push(u);
    const fin = t.b, largo = t.b - t.a, H = s.huecos?.filter(h => h.lado === t.lado) ?? []; if (H.length) wins.length = 0; // huecos: trozos de muro que la sala rellena por su cuenta (escenario/camara.js)
    const cumbre = u => Math.min(techo(...(X ? [t.c, u] : [u, t.c])), 2.9 + noise(u * .35 + sx, sd + t.c) * 3 - smooth(Math.max(t.a, fin - 4), fin, u) * (largo > 5 ? 2.2 : 1)); (room.muretes ||= []).push({ lado: t.lado, ...t, cumbre }); // hasta dónde llega el muro en u
    for (let row = 0; row < 12; row++) for (let i = Math.floor(t.a / 1.02) - 1; i <= Math.ceil(t.b / 1.02) + 1; i++) {
      const u = i * 1.02 + (row % 2 ? .5 : 0), y = row * .5 + .25; if (u < t.a + .1 || u > t.b - .1) continue;
      const cerca = ps.find(q => Math.abs(u - q.u) < 2.3 && !q.p.secreta);
      const cap = techo(...(X ? [t.c, u] : [u, t.c])), top = Math.min(cap, cumbre(u) + (cerca ? .7 : 0));
      if (y > top + (row ? 0 : 1) || (y > top - .9 && row && cap > 9 && R() < .3)) continue;
      if (ps.some(q => !q.p.secreta && Math.hypot(u - q.u, Math.max(0, y - 1.9)) < 1.62)) continue;
      if (H.some(h => Math.abs(u - h.u) < h.a && y < h.y)) continue;
      if (wins.some(w => Math.hypot(u - w, Math.max(0, Math.abs(y - 2.5) - .8)) < .62)) continue;
      const q = ps.find(q => q.p.secreta && Math.hypot(u - q.u, Math.max(0, y - 1.5)) < 1.5 + noise(u * 3, y * 3) * .4), b = [W(u, y), ry, R.pick(th.wall), R.r(-.05, .06), R.r(-.02, .02)];
      // el muro falso se delata: ladrillos descolocados y más oscuros
      if (q) { b[2] = [th.wall[2], 0x4a4258][+(R() < .35)]; b[3] = R.r(-.16, .14); b[4] = R.r(-.09, .09); (q.p._tapa ||= []).push(b); } else (row ? altos : bajos).push(b);
    }
    for (const u of wins) mStone.push(col(at(block(1.5, .2, .9), ...W(u, 1.45, .12), ry), th.wall[1]));
    for (const { p, u } of ps) {
      if (p.secreta) { const g = new THREE.Group(), m = ladrillos(p._tapa || [], e, th.over, true); g.add(m); muros.add(g); delete p._tapa; room.doors.push({ puerta: p, pos: V(...W(u, 0, 1.1)), exit: { kind: 'secreta' }, gate: g, k: 0, side: X ? 'x' : 'z', atras: true, tapa: true, light: { p: V(...W(u, 1.2, .9)), c: hex(COLOR.secreta), r: 4, i: 0 } }); continue; }
      for (let k = 0; k <= 8; k++) { const a = Math.PI * k / 8; mStone.push(col(at(block(.66, .55, .95), ...W(u + Math.cos(a) * 1.68, 1.9 + Math.sin(a) * 1.68, .1), ry), th.wall[1])); }
      for (const q of [-1, 1]) for (let k = 0; k < 3; k++) (k ? mStone : stone).push(col(at(block(.72, .6, 1.0), ...W(u + q * 1.7, .32 + k * .6, .12), ry), th.wall[k % 2 ? 0 : 1]));
      stone.push(col(at(block(3.0, .1, 1.3), ...W(u, .02, .3), ry), th.wall[0]));
      const bars = []; for (let k = -3; k <= 3; k++) bars.push(col(at(new THREE.CylinderGeometry(.07, .07, 3.4, 5), ...W(u + k * .42, 1.7)), 0x4a4058), col(at(new THREE.ConeGeometry(.12, .25, 5), ...W(u + k * .42, .1), 0, Math.PI), 0x8a7a98)); for (const y of [.9, 2.2]) bars.push(col(at(new THREE.BoxGeometry(2.9, .12, .1), ...W(u, y), ry), 0x5a4e6c));
      if (p.barrera) tapon(bars, p.barrera, W, u, 3.1, 0, ry, R);
      const gate = new THREE.Mesh(merge(bars), e.mat({}, 0, true)); muros.add(gate);
      room.doors.push({ barrera: p.barrera || '', puerta: p, pos: V(...W(u, 0, 1.1)), gate, k: 0, side: X ? 'x' : 'z', atras: true, light: { p: V(...W(u, 1.5, 1)), c: [1, 1, 1], r: 4.5, i: 0 } });
    }
    // antorchas junto a las puertas, o una pareja en los muros largos sin puerta
    const ant = ps.filter(q => !q.p.secreta).flatMap(q => [q.u - 2.75, q.u + 2.75]); if (!ps.length && largo >= 8) ant.push((t.a + t.b) / 2 - 2.5, (t.a + t.b) / 2 + 2.5);
    for (const u of ant) { if (H.some(h => Math.abs(u - h.u) < h.a + .6) || u < t.a + .5 || u > t.b - .5 || techo(...(X ? [t.c, u] : [u, t.c])) < 6) continue; const p = W(u, 2.1, .75); mStone.push(col(at(new THREE.CylinderGeometry(.24, .1, .28, 7), ...p), 0x3a2c40)); mWood.push(col(at(new THREE.BoxGeometry(.1, .1, .5), ...W(u, 2.0, .45), ry), 0x3a2c40)); room.torches.push({ p: V(p[0], p[1] + .3, p[2]), s: 1, muro: true }); }
    for (let k = 0; k < largo * .4 * th.over; k++) { const u = R.r(t.a + .6, t.b - .8), y = R.r(2.3, 4.2); if (ps.some(q => Math.abs(q.u - u) < 2) || techo(...(X ? [t.c, u] : [u, t.c])) < 9) continue; const n = 12 + R.i(14); for (let k = 0; k < n; k++) { const p = W(u + Math.sin(k * .5 + u) * .16 + R.r(-.16, .16) * (1 - k / n), y - k * .13, .48 + R.r(0, .1)); if (p[1] < .1) break; vides.push([...p, .17 * R.r(.8, 1.3), X ? 1 : .25, .5, X ? .25 : 1, R.pick(th.leaf)]); } }
    if (jefe || s.tipo === 'capitan') for (let u = t.a + 3; u < t.b - 2; u += 4.4) if (ps.every(q => Math.abs(q.u - u) > 3.4) && techo(...(X ? [t.c, u] : [u, t.c])) > 9) { const m = new THREE.Mesh(col(new THREE.PlaneGeometry(1.3, 2.6, 4, 10), jefe ? 0x8a2050 : 0xa8482a), e.mat({ CLOTH: 1 }, 0, true)); m.position.set(...W(u, 2.4, .5)); m.rotation.y = ry; muros.add(m); }
  }
  if (bajos.length) G.add(ladrillos(bajos, e, th.over, false)); if (altos.length) muros.add(ladrillos(altos, e, th.over, true));

  // --- bordes de delante: bordillo roto, y puertas bajas con dos pilares y farolillos
  for (const t of C.tramos.filter(t => !t.atras && !t.dentro)) {
    const X = t.eje === 'x', ry = X ? PI2 : 0, W = (u, y, off = 0) => X ? [t.c - off, y, u] : [u, y, t.c - off];
    for (let u = t.a + .6; u < t.b - .4; u += 1.05) { const [x, , z] = W(u, 0, .8); if (aPuerta(x, z) < 2.6 || R() < .42 || edge(x, z) > -.5) continue; const h = R.r(.26, .5); stone.push(col(at(block(R.r(.8, 1), h, .5, .06), x, h / 2 - .03, z, ry + R.r(-.09, .09), 0, R.r(-.05, .05)), R.pick(th.wall))); }
    for (const p of s.puertas.filter(p => p.lado === t.lado && Math.abs((X ? p.x : p.z) - t.c) < .1)) {
      const u = X ? p.z : p.x; if (u < t.a || u > t.b) continue;
      for (const q of [-1, 1]) { for (let k = 0; k < 2; k++) stone.push(col(at(block(.74, .5, .74), ...W(u + q * 1.75, .25 + k * .5, .35), ry), th.wall[k])); stone.push(col(at(block(.92, .16, .92), ...W(u + q * 1.75, 1.06, .35), ry), th.wall[1])); const l = W(u + q * 1.75, 1.3, .35); glow.push(col(at(new THREE.BoxGeometry(.22, .3, .22), ...l), 0xffd45a, 1)); wood.push(col(at(new THREE.ConeGeometry(.24, .18, 4), l[0], 1.53, l[2], .78), 0x3a2c40)); coll(l[0], l[2], .42); }
      stone.push(col(at(block(3.0, .1, 1.2), ...W(u, .02, .3), ry), th.wall[0]));
      const bars = []; for (let k = -3; k <= 3; k++) bars.push(col(at(new THREE.CylinderGeometry(.06, .06, .95, 5), ...W(u + k * .4, .47, .35)), 0x5a4e6c), col(at(new THREE.ConeGeometry(.1, .24, 5), ...W(u + k * .4, 1.05, .35)), 0x9a8aa8)); for (const y of [.3, .75]) bars.push(col(at(new THREE.BoxGeometry(2.8, .1, .09), ...W(u, y, .35), ry), 0x6a5c7c));
      if (p.barrera) tapon(bars, p.barrera, W, u, 1.05, .35, ry, R);
      const gate = new THREE.Mesh(merge(bars), e.mat({}, 0)); G.add(gate);
      room.doors.push({ barrera: p.barrera || '', puerta: p, pos: V(...W(u, 0, .9)), gate, k: 0, side: X ? 'x' : 'z', atras: false, light: { p: V(...W(u, 1.3, .6)), c: [1, .8, .45], r: 4, i: 0 } });
    }
  }
  for (const d of room.doors) { room.lights.push(d.light); d.light.puerta = d; }

  // --- muebles dibujados en la plantilla
  const pilar = (x, z, h) => { stone.push(col(at(block(1.2, .3, 1.2), x, .15, z), th.wall[1]), col(at(block(.98, .18, .98), x, .38, z), th.wall[0])); let y = .47; while (y < h) { const k = Math.min(.62, h - y + .2); (y > .9 ? mStone : stone).push(col(at(new THREE.CylinderGeometry(.36, .38, k - .04, 9), x + R.r(-.02, .02), y + k / 2, z, R() * 3), R.pick(th.wall))); y += k; } if (h > 3.4) mStone.push(col(at(block(1.05, .3, 1.05), x, y + .15, z), th.wall[1])); coll(x, z, .72); };
  const escombro = (x, z) => { for (let i = 0; i < 6; i++) { const q = R.r(.25, .7); stone.push(col(at(block(q, q * .7, q * .8, .06), x + R.r(-.6, .6), q * .3, z + R.r(-.6, .6), R() * 3, R.r(-.3, .3), R.r(-.3, .3)), R.pick(th.wall))); } coll(x, z, .6); };
  for (const p of P('O')) pilar(p.x, p.z, Math.min(techo(p.x, p.z), R.r(3.6, 4.4)));
  for (const p of P('o')) pilar(p.x, p.z, R.r(.7, 1.3));
  for (const p of P('r')) escombro(p.x, p.z);
  if (!dark) for (const p of P('f')) { farolPie(stone, wood, glow, room, p.x, p.z, R.r(0, 1.4), R); coll(p.x, p.z, .3); }
  for (const p of P('s')) {
    const seta = th.over > .4;
    for (let k = 0; k < 6; k++) { const px = p.x + R.r(-.5, .5), pz = p.z + R.r(-.5, .5); if (seta) { const q = R.r(.5, 1); wood.push(col(at(new THREE.CylinderGeometry(.03, .045, .3 * q, 5), px, .15 * q, pz), 0xe0d0c0)); glow.push(col(at(new THREE.SphereGeometry(.15 * q, 8, 5, 0, TAU, 0, PI2), px, .28 * q, pz), th.m2, .75)); } else { const h = R.r(.1, .32); wood.push(col(at(new THREE.CylinderGeometry(.055, .065, h, 6), px, h / 2, pz), 0xf0dcc0)); glow.push(col(at(new THREE.ConeGeometry(.035, .13, 5), px, h + .08, pz), 0xffd860, 1)); } }
    room.lights.push({ p: V(p.x, .5, p.z), c: seta ? hex(th.m2) : th.torch, r: 2.6, i: .9, base: .9, fl: R() * 9, slow: +seta });
  }
  room.pedestales = P('m').map(p => { stone.push(col(at(block(1.0, .55, 1.0), p.x, .27, p.z), th.wall[1]), col(at(block(1.2, .14, 1.2), p.x, .6, p.z), th.wall[0])); coll(p.x, p.z, .75); room.lights.push({ p: V(p.x, 1.5, p.z), c: [1.1, .85, .45], r: 2.8, i: 1, base: 1, fl: R() * 9, slow: 1 }); return V(p.x, .67, p.z); });
  const leaves = vides, hojasMuro = vides.length;
  const mata = (c, r, n, sz) => { for (let i = 0; i < n; i++) { const v = V(R() - .5, R() - .5, R() - .5).normalize(), q = v.clone().multiplyScalar(r * R.r(.65, 1.05)); q.y *= .72; leaves.push([c.x + q.x, c.y + q.y, c.z + q.z, sz * R.r(.75, 1.2), v.x, v.y + .25, v.z, v.y > .35 ? th.leaf[1] : v.y < -.25 ? th.leaf[2] : th.leaf[0]]); } };
  for (const p of P('a')) {
    const { x, z } = p, t = new Sculpt({ a: [null, 0, 0, 0] }), B = th.tronco, Q = [[0, 2.0, 0], [.35, 3.1, .25], [-.5, 3.2, -.3], [.9, 3.7, -.2], [-.2, 4.1, .4]];
    t.cone('a', [0, 0, 0], .42, [.12, 1.1, .05], .26, B, .2).cone('a', [.12, 1.1, .05], .27, Q[0], .22, B, .15); for (let i = 1; i < 5; i++) t.cone('a', Q[0], .17, Q[i], .07, B, .12); for (let i = 0; i < 6; i++) { const a = i * 1.05 + .3; t.cone('a', [0, .2, 0], .17, [Math.cos(a) * .95, 0, Math.sin(a) * .95], .05, B, .16); }
    const m = new THREE.Mesh(t.build(.07), e.mat({ STONE: 1 }, 0, true)); m.material.uniforms.uMoss.value = .7; m.position.set(x, 0, z); muros.add(m); coll(x, z, .85); const o = V(x, 0, z);
    for (const [c, r, n] of [[[0, 4.1, 0], 1.25, 190], [[1.1, 3.8, -.2], .95, 120], [[-1, 3.6, -.3], .95, 120], [[.2, 3.6, 1.0], .95, 130], [[-.2, 4.9, -.1], .85, 100]]) mata(o.clone().add(V(...c)), r, n, .27); room.petals = { p: o.clone().setY(3.8), r: 1.8 };
  }
  const deMuro = leaves.length;
  for (let i = 0; i < s.w * s.h * .3 * th.over; i++) { const x = R.r(lim.x0, lim.x1), z = R.r(lim.z0, lim.z1), d = edge(x, z); if (d < -.4 && d > -2 && over(x, z) > .5 && !inPool(x, z, .2) && aPuerta(x, z) > 2.6 && Math.hypot(x, z) > 6) mata(V(x, .25, z), R.r(.3, .5), 24, .2); }
  const M = new THREE.Matrix4(), hojas = (L, muro) => { if (!L.length) return; const lg = col(new THREE.PlaneGeometry(1, 1), 0xffffff), lm = new THREE.InstancedMesh(lg, e.mat({ LEAFY: 1 }, 1, muro), L.length), lc = new Float32Array(L.length * 4), ln = new Float32Array(L.length * 3); L.forEach((l, i) => { M.makeScale(l[3], l[3], l[3]); M.setPosition(l[0], l[1], l[2]); lm.setMatrixAt(i, M); lc.set([...hex(l[7]), 0], i * 4); ln.set([l[4], l[5], l[6]], i * 3); }); lg.setAttribute('icol', new THREE.InstancedBufferAttribute(lc, 4)); lg.setAttribute('inr', new THREE.InstancedBufferAttribute(ln, 3)); (muro ? muros : G).add(lm); };
  hojas(leaves.slice(0, deMuro), true); hojas(leaves.slice(deMuro), false);
  // hierba en las juntas
  const tuf = [], area = (lim.x1 - lim.x0) * (lim.z1 - lim.z0); for (let i = 0; i < area * 16; i++) { const x = R.r(lim.x0, lim.x1), z = R.r(lim.z0, lim.z1), k = R(); if (!C.dentro(x, z)) continue; const o = over(x, z); if (o < .35 || k > o * 1.1 - .15 || edge(x, z) > -.25 || inPool(x, z, -.05)) continue; tuf.push([x, z, R.r(.55, 1.15) * (.6 + o * .55), R() * TAU, R() < .03 ? 1 : 0]); }
  if (tuf.length) { const p = [], n = [], ix = []; for (let b = 0; b < 4; b++) { const a = b * 1.7, r = .05 + b * .012, bx = Math.cos(a) * r, bz = Math.sin(a) * r, w = .028, h = .22 + (b % 3) * .07, o = p.length / 3, lx = Math.cos(a) * .1, lz = Math.sin(a) * .1; p.push(bx - w * .7, 0, bz + w * .7, bx + w * .7, 0, bz - w * .7, bx + lx, h, bz + lz); n.push(0, 1, 0, 0, 1, 0, 0, 1, 0); ix.push(o, o + 1, o + 2); } const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); gg.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); gg.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(p.length / 3 * 2), 2)); gg.setIndex(ix); col(gg, 0xffffff); const gm = new THREE.InstancedMesh(gg, e.mat({ GRASS: 1 }, 1), tuf.length), gc = new Float32Array(tuf.length * 4), a = hex(th.f[0]), b = hex(th.f[1]); tuf.forEach(([x, z, q, r, fl], i) => { M.compose(V(x, 0, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, r, 0)), V(q, q, q)); gm.setMatrixAt(i, M); const k = R.r(.4, 1.25), h = fl ? hex(th.m2) : [0, 1, 2].map(j => lerp(a[j], b[j], k)); gc.set([...h, fl ? .5 : 0], i * 4); }); gg.setAttribute('icol', new THREE.InstancedBufferAttribute(gc, 4)); G.add(gm); }
  if (s.grieta) room.reserva = huecoEnMuro(s, room, rng(s.semilla + 77));
  room.sinVasijas = !!s.sinVasijas; const mGlow = []; if (!s.mapa && !s.sinAdornos) adorna({ R: rng(s.semilla + 5), th, C, stone, wood, glow, mWood, mGlow, coll, techo, aPuerta, edge, inPool, room, props: s.props, jefe });
  if (s.lugar) ponLugar({ W: wood, B: glow, R: rng(s.semilla + 5), room, s, coll, luz: (x, y, z, c, r, i) => room.lights.push({ p: V(x, y, z), c, r, i, base: i, fl: R() * 9 }) });
  const junta = (L, defs, id, muro) => { if (!L.length) return; const m = e.mat(defs, id, muro); if (defs.STONE) m.uniforms.uMoss.value = .84 - th.over * .28; (muro ? muros : G).add(new THREE.Mesh(merge(L), m)); };
  junta(stone, { STONE: 1 }, 0); junta(mStone, { STONE: 1 }, 0, true); junta(wood, {}, 0); junta(mWood, {}, 0, true); junta(glow, {}, 1); junta(mGlow, {}, 1, true);
  for (const p of P('j')) for (let i = 0, n = 1 + R.i(3); i < n; i++) { const x = p.x + (n > 1 ? Math.cos(i * 2.1 + p.x) * .42 : 0), z = p.z + (n > 1 ? Math.sin(i * 2.1 + p.x) * .42 : 0), q = R.r(.8, 1.2), j = new THREE.Mesh(jarG(), e.mat({}, 0)); j.scale.setScalar(q); j.position.set(x, 0, z); j.rotation.y = R() * 6; G.add(j); room.jars.push({ m: j, x, z, r: .28 * q, on: true }); }
  for (const t of room.torches) room.lights.push(t.l = { p: t.p.clone().add(V(.1, .35, .1)), c: th.torch, r: 5, i: 1.6, base: 1.6, fl: R() * 9, muro: true });
  if (dark) for (const l of room.lights) if (l.base) l.base *= .28;

  room.choca = (p, r) => { for (const c of [...room.colliders, ...room.jars.filter(j => j.on)]) { const dx = p.x - c.x, dz = p.z - c.z, d = Math.hypot(dx, dz), m = c.r + r; if (d < m && d > 1e-4) { p.x = c.x + dx / d * m; p.z = c.z + dz / d * m; } } };
  room.free = (x, z, m = .5) => room.suelo(x, z) < -m - .2 && !room.colliders.some(c => Math.hypot(c.x - x, c.z - z) < c.r + m);
  if (s.mapa) montaZona(room, s, { R: rng(s.semilla + 9), over });
  // sitio donde aparece quien entra por el enlace dado, ya pasada la puerta
  room.entrada = enlace => { const d = room.doors.find(d => d.puerta.enlace === enlace); if (!d) return V(0, 0, 0); const [nx, nz] = NORMAL[d.puerta.lado]; return V(d.puerta.x - nx * 2.6, 0, d.puerta.z - nz * 2.6); };
  room.dispose = () => liberar(G);
  return room;
}
const liberar = G => G.traverse(o => { if (o.geometry && o.geometry !== jarG()) o.geometry.dispose(); if (o.material) o.material.dispose(); });

// Pasillo: puente de losas sobre el abismo. Coordenadas propias con origen en su primer punto.
export function construirPasillo(en) {
  const [ox, oz] = en.camino[0], R = rng(en.id * 77 + Math.abs(ox * 13 + oz)), th = THEMES[en.tema], e = entorno(th), G = new THREE.Group(), stone = [], wood = [], glow = [], pas = { enlace: en, th, group: G, env: e, lights: [], torches: [], x: ox, z: oz };
  const L = en.camino.map(([x, z]) => [x - ox, z - oz]), n = L.length, seg = [];
  for (let k = 1; k < n; k++) { const [a, b] = [L[k - 1], L[k]], d = [Math.sign(b[0] - a[0]), Math.sign(b[1] - a[1])]; if (!d[0] && !d[1]) continue; const i = k === 1 ? 1.5 : 0, f = k === n - 1 ? 1.5 : 0; seg.push([a[0] - d[0] * i, a[1] - d[1] * i, b[0] + d[0] * f, b[1] + d[1] * f]); }
  const caja = (x, z, w) => { let m = 1e9; for (const [a, b, c, d] of seg) { const qx = Math.abs(x - (a + c) / 2) - Math.abs(c - a) / 2 - (a === c ? w : 0), qz = Math.abs(z - (b + d) / 2) - Math.abs(d - b) / 2 - (b === d ? w : 0); m = Math.min(m, Math.hypot(Math.max(qx, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qz), 0)); } return m; };
  // en los codos, un cuadrado para que la esquina exterior no quede mordida
  const codo = (x, z, w) => { let m = 1e9; for (let k = 1; k < n - 1; k++) m = Math.min(m, Math.max(Math.abs(x - L[k][0]), Math.abs(z - L[k][1])) - w); return m; };
  const ext = [L[0], L[n - 1]], roto = (x, z) => smooth(.8, 2.2, Math.min(...ext.map(p => Math.hypot(x - p[0], z - p[1]))));
  const edge = pas.edge = (x, z) => Math.min(caja(x, z, 1.4), codo(x, z, 1.4)) + roto(x, z) * ((noise((x + ox) * .8, (z + oz) * .8) - .35) * .75 + (noise((x + ox) * 2.1, (z + oz) * 2.1) - .5) * .25);
  pas.suelo = edge;
  const xs = seg.flatMap(s => [s[0], s[2]]), zs = seg.flatMap(s => [s[1], s[3]]), lo = [Math.min(...xs) - 2.7, Math.min(...zs) - 2.7], hi = [Math.max(...xs) + 2.7, Math.max(...zs) + 2.7];
  // con marea alta se cruza por una pasarela de tablas que flota; con la baja, por la arena
  if (en.marea === 'alta') for (const [a, b, c, d] of seg) { const H = b === d, l = Math.abs(c - a) + Math.abs(d - b); for (let t = .2; t < l; t += .42) { const f = t / l, x = lerp(a, c, f), z = lerp(b, d, f), q = .32; wood.push(col(at(block(H ? .36 : 2.7 + R.r(-.2, .2), .14, H ? 2.7 + R.r(-.2, .2) : .36, .03), x, -.07 + R.r(-.02, .02), z), R.pick([0xa8794e, 0x94683f, 0xb8895c]))); if (Math.round(t / .42) % 6 === 3) for (const k of [-1, 1]) wood.push(col(at(new THREE.CylinderGeometry(q, q, .9, 9), x + (H ? 0 : k), -.5, z + (H ? k : 0), 0, H ? 0 : PI2, H ? PI2 : 0), 0x4a7a8a)); } }
  else { const m = roca(edge, lo, hi, ox, oz, (x, z) => clamp((noise((x + ox) * .28, (z + oz) * .28 + 5) - .5) * 2.2 + (th.over - .5) * 1.1 + .05), e, 3.2); m.position.y = -.014; G.add(m); }
  const largo = seg.reduce((s, q) => s + Math.abs(q[2] - q[0]) + Math.abs(q[3] - q[1]), 0);
  for (const [a, b, c, d] of seg) { const H = b === d, l = Math.abs(c - a) + Math.abs(d - b); for (let t = 2.6; t < l - 2.4; t += 1.3) for (const q of [-1, 1]) { if (en.marea || R() < .45) continue; const f = t / l, x = lerp(a, c, f) + (H ? 0 : q * 1.12), z = lerp(b, d, f) + (H ? q * 1.12 : 0); if (edge(x, z) > -.12 || caja(x, z, .9) < 0) continue; const h = R.r(.2, .42); stone.push(col(at(block(R.r(.5, .9), h, .36, .05), x, h / 2 - .03, z, (H ? 0 : PI2) + R.r(-.12, .12)), R.pick(th.wall))); } }
  if (!en.secreto && !en.marea) { const [a, b, c, d] = seg.reduce((m, q) => Math.abs(q[2] - q[0]) + Math.abs(q[3] - q[1]) > Math.abs(m[2] - m[0]) + Math.abs(m[3] - m[1]) ? q : m), H = b === d, x = (a + c) / 2 - (H ? 0 : 1.0), z = (b + d) / 2 - (H ? 1.0 : 0); farolPie(stone, wood, glow, pas, x, z, H ? PI2 : 0, R); pas.poste = { x, z, r: .22 }; }
  for (const [q, defs, id] of [[stone, { STONE: 1 }, 0], [wood, {}, 0], [glow, {}, 1]]) if (q.length) { const mm = e.mat(defs, id); if (defs.STONE) mm.uniforms.uMoss.value = .84 - th.over * .28; G.add(new THREE.Mesh(merge(q), mm)); }
  pas.choca = (p, r) => { const c = pas.poste; if (!c) return; const dx = p.x - c.x, dz = p.z - c.z, d = Math.hypot(dx, dz), m = c.r + r; if (d < m && d > 1e-4) { p.x = c.x + dx / d * m; p.z = c.z + dz / d * m; } };
  pas.largo = largo; pas.dispose = () => liberar(G); return pas;
}
