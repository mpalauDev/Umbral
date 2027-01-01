// Las piezas de una zona: alturas, agua, trampas y mecanismos. Se montan sobre la sala que construye salas.js y se guardan en room.zona.
// Aquí solo se dibujan y se mueven. Qué hace cada una, en roguelike/zona.js; las reglas del terreno, en roguelike/terreno.js.
import * as THREE from '../vendor/three.module.min.js';
import { hex, clamp, easeOut } from '../nucleo/util.js';
import { col, merge, block, at, chest } from './world.js';
import { Terreno, PISO, AGUA, VACIO, MACIZO } from '../roguelike/terreno.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), PI2 = Math.PI / 2, FUEGO = 0xffb030, HONDO = -.32;
export const LARGO = 3.7;            // hasta dónde llega el fuego que da vueltas
export const COLOR_FUEGO = [0xff5a4a, 0x58c8ff, 0x9cf07c, 0xffd45a];
const giro = ([dx, dz]) => Math.atan2(dx, dz);

export function montaZona(room, s, { R, over }) {
  room.sinVasijas = true; // nada rompible al azar: estorbaría a los bloques y a las rondas
  const T = room.terreno = new Terreno(s), G = room.group, e = room.env, th = room.th, stone = [], wood = [], glow = [], c = (i, j) => T.centro(i, j);
  const M = (L, defs = {}, id = 0) => { const m = new THREE.Mesh(merge(L), e.mat(defs, id)); if (defs.STONE) m.material.uniforms.uMoss.value = .84 - th.over * .28; m.frustumCulled = false; return m; };
  const pon = (m, x, y, z) => { m.position.set(x, y, z); G.add(m); return m; }, coll = (x, z, r) => { const q = { x, z, r }; room.colliders.push(q); return q; };
  const Q = room.zona = { plats: [], flojas: [], fuegos: [], pinchos: [], bloques: [], losas: [], antorchas: [], estorbos: [], cofres: [], palanca: null };

  // --- alturas: la tapa lleva el suelo del tema; las caras que se ven, ladrillo
  const tapa = [], cara = (x, z, ry, h, y0) => { for (let y = y0 + .25, f = 0; y < h; y += .5, f++) for (const u of f % 2 ? [-.5, .5] : [-.99, 0, .99]) stone.push(col(at(block(Math.abs(u) > .9 ? .5 : .97, .47, .36, .06), x + Math.cos(ry) * (Math.abs(u) > .9 ? Math.sign(u) * .75 : u), y, z - Math.sin(ry) * (Math.abs(u) > .9 ? Math.sign(u) * .75 : u), ry), R.pick(th.wall))); };
  for (let j = 0; j < T.h; j++) for (let i = 0; i < T.w; i++) {
    const t = T.t(i, j), n = T.n(i, j), [x, z] = c(i, j); if (t === '.' || VACIO.includes(t) || !n && t !== '/') continue; const agua = AGUA.includes(t), h = n * PISO;
    if (!agua && t !== '/') { const g = new THREE.PlaneGeometry(2, 2); g.rotateX(-PI2); g.translate(x, h, z); const o = over(x, z), a = new Float32Array(16); for (let k = 0; k < 4; k++) a[k * 4] = o; g.setAttribute('acol', new THREE.BufferAttribute(a, 4)); tapa.push(g); }
    for (const [dx, dz] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) { const m = T.t(i + dx, j + dz) === '.' && (dx + dz < 0) ? n : VACIO.includes(T.t(i + dx, j + dz)) || T.t(i + dx, j + dz) === '.' ? -.4 : T.n(i + dx, j + dz); if (m < n && !(AGUA.includes(T.t(i + dx, j + dz)) && t === 'C')) { if (t === '~' && T.t(i + dx, j + dz) === 'C') continue; cara(x + dx * .84, z + dz * .84, dx ? PI2 : 0, h, m * PISO); if (dx + dz > 0 && !agua) stone.push(col(at(block(2, .16, .3, .05), x + dx * .9, h + .02, z + dz * .9, dx ? PI2 : 0), th.wall[1])); } }
    if (t === '/') { const d = T.sube(i, j); if (d) for (let k = 0; k < 5; k++) { const y = (k + 1) / 5 * PISO, f = -1 + (k + .5) * .4; stone.push(col(at(block(1.86, y, .4, .04), x + d[0] * f, h + y / 2 - .02, z + d[1] * f, d[0] ? PI2 : 0), th.wall[k % 2])); } }
  }
  if (tapa.length) G.add(M(tapa, { FLOOR: 1 }, 2));

  // --- agua: una lámina por loseta, y la cortina de las cascadas
  const mar = []; for (const [i, j] of T.busca(AGUA)) { const [x, z] = c(i, j), t = T.t(i, j), y = T.n(i, j) * PISO + HONDO; const g = new THREE.PlaneGeometry(2.06, 2.06); g.rotateX(-PI2); g.translate(x, y, z); mar.push(col(g, t === 'b' ? 0x505050 : 0xffffff)); if (t === 'C') { const d = T.sube(i, j); if (d) { const p = new THREE.PlaneGeometry(2.04, PISO + .1); at(p, x + d[0] * .96, y + PISO / 2, z + d[1] * .96, d[0] ? PI2 : 0); mar.push(col(p, 0xffffff, .6)); } } }
  if (mar.length) { G.add(M(mar, th.lava ? { LAVA: 1 } : { WATER: 1 }, 1)); const [i, j] = T.busca(AGUA)[0], [x, z] = c(i, j); room.lights.push({ p: V(x + 2, .8, z + 2), c: hex(th.m2), r: 6, i: .7, base: .7, fl: 2, slow: 1 }); }
  for (const [i, j] of T.busca('b')) { const [x, z] = c(i, j), y = T.n(i, j) * PISO + HONDO; for (let k = 0; k < 3; k++) glow.push(col(at(new THREE.TorusGeometry(.3 + k * .22, .03, 4, 18), x, y + .03, z, 0, PI2), 0xbff4ff, .6)); }

  // --- subir y cruzar
  for (const [i, j] of T.busca('H')) { const d = T.sube(i, j), [x, z] = c(i, j), h = T.n(i, j) * PISO, ry = giro(d), px = x + d[0] * .82, pz = z + d[1] * .82, lx = Math.cos(ry), lz = -Math.sin(ry); for (const q of [-.36, .36]) wood.push(col(at(new THREE.CylinderGeometry(.06, .06, PISO + .7, 6), px + lx * q, h + (PISO + .7) / 2, pz + lz * q), 0x8a5a34)); for (let k = 0; k < 5; k++) wood.push(col(at(new THREE.BoxGeometry(.78, .07, .09), px, h + .25 + k * .36, pz, ry), 0xb07a48)); }
  for (const [i, j] of T.busca('T')) { const d = T.sube(i, j), [x, z] = c(i, j), h = T.n(i, j) * PISO, ry = giro(d), lx = Math.cos(ry), lz = -Math.sin(ry); for (let k = 0; k < 7; k++) { const u = (k % 2 ? .32 : -.32) + R.r(-.12, .12); stone.push(col(at(block(.3, .16, .3, .05), x + d[0] * .76 + lx * u, h + .2 + k * .2, z + d[1] * .76 + lz * u, ry), 0xe0b880)); } }
  { const [a, b] = [T.busca('Z')[0], T.busca('z')[0]]; if (a && b) {
    const [ax, az] = c(...a), [bx, bz] = c(...b), ya = T.n(...a) * PISO, yb = T.n(...b) * PISO, A = V(ax, ya + 2.3, az), B = V(bx, yb + 1.9, bz), l = A.distanceTo(B), g = new THREE.CylinderGeometry(.035, .035, l, 5); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), B.clone().sub(A).normalize())); g.translate(...A.clone().add(B).multiplyScalar(.5).toArray()); wood.push(col(g, 0xe8d8b0));
    for (const [x, y, z, h] of [[ax - .5, ya, az - .5, 2.5], [bx + .4, yb, bz + .4, 2.1]]) { wood.push(col(at(new THREE.CylinderGeometry(.08, .11, h, 6), x, y + h / 2, z), 0x6e4a30)); } Q.cable = { a: V(ax, ya, az), b: V(bx, yb, bz) };
  } }
  Q.postes = T.busca('G').map(([i, j]) => { const [x, z] = c(i, j), y = T.n(i, j) * PISO; wood.push(col(at(new THREE.CylinderGeometry(.13, .18, 1.9, 7), x, y + .95, z), 0x5a3c50)); stone.push(col(at(block(.7, .24, .7, .06), x, y + .12, z), th.wall[1])); glow.push(col(at(new THREE.TorusGeometry(.26, .07, 6, 14), x, y + 1.9, z, .78), 0xffd45a, .7)); coll(x, z, .4); return { i, j, x, y, z }; });

  // --- trampas
  const bola = () => new THREE.IcosahedronGeometry(.23, 1);
  for (const [i, j] of T.busca('X')) {
    const [x, z] = c(i, j), y = T.n(i, j) * PISO; stone.push(col(at(block(.9, .7, .9, .1), x, y + .35, z), th.wall[1])); glow.push(col(at(new THREE.OctahedronGeometry(.3), x, y + .95, z), FUEGO, 1)); coll(x, z, .6);
    const g = new THREE.Group(), n = 6; for (let k = 0; k < n; k++) { const m = new THREE.Mesh(merge([col(bola(), k % 2 ? 0xff7a2e : 0xffc84a, 1), col(at(new THREE.IcosahedronGeometry(.12, 0), 0, 0, .15), 0xfff6d0, 1)]), e.mat({}, 1)); m.position.set(.85 + k / (n - 1) * (LARGO - .85), .55, 0); m.frustumCulled = false; g.add(m); } pon(g, x, y, z);
    const l = { p: V(x, y + .9, z), c: [1.5, .7, .25], r: 4.6, i: 1.4, base: 1.4, fl: R() * 9 }; room.lights.push(l); Q.fuegos.push({ x, y, z, g, l, a: R() * 6.28, w: (Q.fuegos.length % 2 ? -1 : 1) * 1.2 });
  }
  for (const [i, j] of T.busca('^')) {
    const [x, z] = c(i, j), y = T.n(i, j) * PISO, L = [], hoyos = []; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { L.push(col(at(new THREE.ConeGeometry(.13, .75, 5), a * .58, .37, b * .58), 0xd8dcec)); hoyos.push(col(at(new THREE.CylinderGeometry(.19, .19, .03, 8), x + a * .58, y + .02, z + b * .58), 0x1a1024)); } stone.push(col(at(block(1.8, .06, 1.8, .02), x, y - .005, z), th.wall[2])); wood.push(...hoyos);
    Q.pinchos.push({ x, y, z, m: pon(M(L), x, y - .8, z), f: (i + j) % 2 * 1.3, k: 0 });
  }
  const losa = (w, a) => { const L = [col(at(block(w, .3, w, .08), 0, -.14, 0), a[0])]; for (const [x, z] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) L.push(col(at(block(x ? .16 : w * .8, .1, x ? w * .8 : .16, .03), x * w * .4, .03, z * w * .4), a[1])); return L; };
  for (const [i, j] of T.busca('%')) { const [x, z] = c(i, j), L = losa(1.86, [th.wall[2], th.wall[0]]); for (let k = 0; k < 4; k++) L.push(col(at(new THREE.BoxGeometry(.7, .02, .05), R.r(-.4, .4), .025, R.r(-.4, .4), R() * 3), 0x1a1024)); Q.flojas.push({ i, j, x, z, m: pon(M(L, { STONE: 1 }), x, 0, z), t: 0, fuera: 0 }); }
  for (const [i, j] of T.busca('P')) { const [a, b] = T.tramo(i, j, ':'), A = c(...a), B = c(...b), [x, z] = c(i, j), L = losa(1.9, [0x6a5c80, 0x8af0dc]); L.push(col(at(new THREE.OctahedronGeometry(.34), 0, -.5, 0), 0x8af0dc, .9)); const lejos = Math.hypot(B[0] - A[0], B[1] - A[1]), k = Math.hypot(x - A[0], z - A[1]) / lejos; Q.plats.push({ a: A, b: B, x, z, l: lejos, k, s: k > .5 ? -1 : 1, p: 0, dx: 0, dz: 0, m: pon(M(L), x, 0, z) }); }

  // --- mecanismos
  for (const [i, j] of T.busca('*')) { const [x, z] = c(i, j); wood.push(col(at(block(1.9, .06, 1.9, .02), x, .01, z), 0x2a1a34)); Q.losas.push({ i, j, x, z, m: pon(M([col(block(1.5, .14, 1.5, .05), 0xffc84a, .45)]), x, .08, z), on: false }); }
  for (const [i, j] of T.busca('Q')) { const [x, z] = c(i, j), L = [col(at(block(1.72, 1.1, 1.72, .12), 0, .55, 0), th.wall[1])]; for (const q of [-1, 1]) L.push(col(at(new THREE.BoxGeometry(.7, .7, .04), 0, .55, q * .86, 0, 0, .785), 0xffc84a, .35), col(at(new THREE.BoxGeometry(.04, .7, .7), q * .86, .55, 0, 0, .785), 0xffc84a, .35)); Q.bloques.push({ i, j, i0: i, j0: j, m: pon(M(L, { STONE: 1 }), x, 0, z), va: null }); }
  for (const [i, j] of T.busca('1234')) { const [x, z] = c(i, j), y = T.n(i, j) * PISO, n = +T.t(i, j) - 1; stone.push(col(at(block(.9, .3, .9, .06), x, y + .15, z), th.wall[1]), col(at(new THREE.CylinderGeometry(.2, .3, 1, 8), x, y + .75, z), th.wall[0]), col(at(new THREE.CylinderGeometry(.52, .3, .34, 8), x, y + 1.35, z), th.wall[1])); glow.push(col(at(new THREE.TorusGeometry(.5, .05, 5, 14), x, y + 1.5, z, 0, PI2), COLOR_FUEGO[n], .8)); coll(x, z, .55); const l = { p: V(x, y + 2, z), c: hex(COLOR_FUEGO[n]).map(v => v * 1.4), r: 4.5, i: 0, base: 0, fl: n }; room.lights.push(l); Q.antorchas.push({ n, x, y, z, l, on: false }); }
  for (const [i, j] of T.busca('V')) { const [x, z] = c(i, j), y = T.n(i, j) * PISO; stone.push(col(at(block(1.1, .5, .8, .08), x, y + .25, z), th.wall[1])); const m = pon(M([col(at(new THREE.CylinderGeometry(.07, .07, 1.2, 6), 0, .6, 0), 0x8a7a98), col(at(new THREE.IcosahedronGeometry(.2, 1), 0, 1.25, 0), 0xff5a4a, .7)]), x, y + .45, z); m.rotation.z = .6; coll(x, z, .65); room.lights.push({ p: V(x, y + 1.6, z), c: [1.3, .8, .5], r: 4, i: 1, base: 1, fl: 1, slow: 1 }); Q.palanca = { x, y, z, m }; }

  // --- premios y estorbos
  for (const [i, j] of T.busca('$')) { const [x, z] = c(i, j), y = T.n(i, j) * PISO, q = chest(G, 'hierro'); q.g.position.set(x, y, z); coll(x, z, .8); const l = { p: V(x + .3, y + 1.2, z + .3), c: [1.3, 1, .4], r: 4, i: 1, base: 1, fl: 3 }; room.lights.push(l); Q.cofres.push({ x, y, z, c: q, l }); }
  for (const [i, j] of T.busca('RB')) {
    const [x, z] = c(i, j), y = T.n(i, j) * PISO, tipo = T.t(i, j) === 'R' ? 'rocas' : 'zarzas', L = [];
    if (tipo === 'rocas') for (let k = 0; k < 7; k++) { const h = R.r(.6, 1); L.push(col(at(block(h * 1.2, h, h), R.r(-.55, .55), .25 + k * .13, R.r(-.55, .55), R.r(0, 3), R.r(-.4, .4), R.r(-.4, .4)), R.pick([0x6a6078, 0x7c7088, 0x564c66]))); }
    else for (let k = 0; k < 22; k++) { L.push(col(at(new THREE.CylinderGeometry(.05, .08, R.r(.9, 1.7), 5), R.r(-.7, .7), R.r(.2, 1), R.r(-.7, .7), R() * 3, R.r(-1, 1), R.r(-1, 1)), R.pick([0x4a2c34, 0x5c3438, 0x3c2430])), col(at(new THREE.ConeGeometry(.06, .3, 4), R.r(-.8, .8), R.r(.2, 1.3), R.r(-.8, .8), R() * 3, R.r(-1.4, 1.4), R.r(-2, 2)), R.pick([0xc84a5c, 0xe07a6a]))); }
    Q.estorbos.push({ i, j, x, y, z, tipo, m: pon(M(L, tipo === 'rocas' ? { STONE: 1 } : {}), x, y, z), on: true });
  }
  for (const [i, j] of T.busca('y')) { const [x, z] = c(i, j); wood.push(col(at(new THREE.CylinderGeometry(.05, .07, 1, 5), x + .6, .5, z + .6), 0x6e4a30), col(at(block(.7, .42, .08, .03), x + .6, 1, z + .6, .78), 0xb07a48)); }
  if (stone.length) G.add(M(stone, { STONE: 1 })); if (wood.length) G.add(M(wood)); if (glow.length) G.add(M(glow, {}, 1));

  // --- preguntas del terreno, tal como está ahora mismo
  Q.tapa = (i, j) => Q.bloques.some(b => b.i === i && b.j === j) || Q.estorbos.some(q => q.on && q.i === i && q.j === j);
  // Altura del suelo en un punto; null si no lo hay. Un bloque o unas rocas cuentan como un escalón que no se puede subir
  Q.alto = (x, z) => { const [i, j] = T.loseta(x, z), t = T.t(i, j); if (VACIO.includes(t)) return null; return T.alto(x, z) + (Q.tapa(i, j) ? 1.2 : 0); };
  Q.enPlat = (x, z, m = 1.05) => Q.plats.find(p => Math.abs(p.x - x) < m && Math.abs(p.z - z) < m) ?? null;
  Q.enFloja = (x, z) => { const [i, j] = T.loseta(x, z); return Q.flojas.find(f => f.i === i && f.j === j) ?? null; };
  // Para andar, el borde es solo el de fuera; los fosos los mira pisa(). firme: el de verdad, con sus fosos
  const firme = room.suelo; room.suelo = room.fuera;
  // Unas rocas o unas zarzas no se saltan: cierran el paso hasta que se quitan
  Q.cerrado = (i, j) => Q.estorbos.some(q => q.on && q.i === i && q.j === j);
  // Altura de lo que hay para pisar en un punto: suelo, plataforma, losa o, si nada, agua. null si es un foso; 99 si no se puede entrar
  Q.pisa = (x, z, nada) => {
    const [i, j] = T.loseta(x, z), t = T.t(i, j); if (Q.cerrado(i, j)) return 99; if (AGUA.includes(t)) return nada ? T.n(i, j) * PISO + HONDO + .12 : 99; if (Q.enPlat(x, z, 1.16)) return 0; if (t === '%') return Q.flojas.some(f => f.i === i && f.j === j && !f.fuera) ? 0 : null; if (VACIO.includes(t)) return null; return T.alto(x, z) + (Q.tapa(i, j) ? 1.2 : 0);
  };
  const raso = (x, z) => { const [i, j] = T.loseta(x, z), t = T.t(i, j); return T.suelo(i, j) && !T.n(i, j) && !MACIZO.includes(t) && !'/HT'.includes(t) && !Q.tapa(i, j); };
  room.free = (x, z, m = .5) => raso(x, z) && firme(x, z) < -m - .2 && !room.colliders.some(q => Math.hypot(q.x - x, q.z - z) < q.r + m);
  // Fijo: lo que no cambia de sitio. Para volver ahí tras caerse
  Q.firme = (x, z) => { const t = T.de(x, z); return T.suelo(...T.loseta(x, z)) && !'^/'.includes(t) && firme(x, z) < -.4 && Q.fuegos.every(f => Math.abs(f.y - T.alto(x, z)) > 1 || Math.hypot(f.x - x, f.z - z) > LARGO + .7); };

  // --- lo que se mueve solo. calla: durante un combate las trampas se apagan
  Q.tick = (dt, t, calla) => {
    for (const p of Q.plats) { p.dx = p.dz = 0; if (calla) continue; const x = p.x, z = p.z; if (p.p > 0) p.p -= dt; else { p.k += p.s * dt * 2.3 / p.l; if (p.k >= 1 || p.k <= 0) { p.k = clamp(p.k, 0, 1); p.s *= -1; p.p = 1.1; } } p.x = p.a[0] + (p.b[0] - p.a[0]) * p.k; p.z = p.a[1] + (p.b[1] - p.a[1]) * p.k; p.dx = p.x - x; p.dz = p.z - z; p.m.position.set(p.x, Math.sin(t * 2 + p.l) * .03, p.z); }
    for (const f of Q.fuegos) { f.g.visible = !calla; f.l.base = calla ? 0 : 1.4; if (calla) continue; f.a = (f.a + f.w * dt) % 6.2832; f.g.rotation.y = -f.a; for (const m of f.g.children) { const d = m.position.x, h = Q.alto(f.x + Math.cos(f.a) * d, f.z + Math.sin(f.a) * d); m.visible = !(h !== null && h > f.y + .5); m.position.y = .55 + Math.sin(t * 9 + d * 2) * .07; m.scale.setScalar(.9 + Math.sin(t * 17 + d * 5) * .14); } f.l.p.set(f.x + Math.cos(f.a) * 2.3, f.y + .9, f.z + Math.sin(f.a) * 2.3); if (f.l.p0) { f.l.p0.copy(f.l.p); } }
    for (const q of Q.pinchos) { const u = (t + q.f) % 2.6; q.k = calla ? 0 : u < .55 ? .12 : u < 1.45 ? 1 : 0; const y = q.y - .8 + (q.k === 1 ? .82 : q.k ? .28 : 0); q.m.position.y += (y - q.m.position.y) * (1 - Math.exp(-(q.k === 1 ? 30 : 12) * dt)); q.m.visible = q.m.position.y > q.y - .76; }
    for (const f of Q.flojas) { if (f.t > 0 && !f.fuera) { f.t -= dt; f.m.position.x = f.x + Math.sin(t * 60) * .04; if (f.t <= 0) f.fuera = 4.2; } else if (f.fuera) { f.fuera -= dt; const u = 4.2 - f.fuera; f.m.position.y = f.fuera < .5 ? -.5 * f.fuera : -u * u * 7; f.m.visible = f.fuera < .5 || u < 1; f.m.position.x = f.x; if (f.fuera <= 0) { f.fuera = f.t = 0; f.m.position.y = 0; } } }
    for (const b of Q.bloques) { const [x, z] = c(b.i, b.j); b.m.position.x += clamp(x - b.m.position.x, -dt * 6, dt * 6); b.m.position.z += clamp(z - b.m.position.z, -dt * 6, dt * 6); }
    for (const l of Q.losas) { const y = l.on ? .02 : .08; l.m.position.y += (y - l.m.position.y) * Math.min(1, dt * 10); }
  };
  Q.tira = k => { if (Q.palanca) Q.palanca.m.rotation.z = .6 - 1.2 * easeOut(k); };
}

// La franja de lo que ve un entrenador: flechas en el suelo, delante de él, hasta donde le llega la vista. pon() la coloca; rojo: 1 si te ha visto
export function franjaVista(room, largo) {
  const L = [], G = new THREE.Group(), mat = room.env.mat({}, 1); for (const s of [-1, 1]) { L.push(col(at(new THREE.BoxGeometry(.62, .02, .12), s * .24, 0, .02, s * .7), 0xffd890, .8), col(at(new THREE.BoxGeometry(.07, .02, .5), s * .86, 0, 0), 0xffb860, .6)); }
  const flecha = merge(L), M = Array.from({ length: largo }, (_, k) => { const m = new THREE.Mesh(flecha, mat); m.frustumCulled = false; m.position.z = k + .9; G.add(m); return m; }); mat.uniforms.uFlashC = { value: V(1, .2, .12) }; room.group.add(G);
  return { pon(p, d, l, ve, rojo, t) { G.visible = ve; if (!ve) return; G.position.set(p.x, .06, p.z); G.rotation.y = Math.atan2(d.x, d.z); mat.uniforms.uFlash.value = rojo; M.forEach((m, k) => { m.visible = m.position.z < l; m.scale.setScalar(.86 + .14 * Math.sin(t * 5 - k * .9)); }); }, quita() { G.parent?.remove(G); M[0].geometry.dispose(); mat.dispose(); } };
}
// La jaula tapada de la guarida. tela: lo que se levanta al abrirla
export function jaula(room) {
  const g = new THREE.Group(), H = [col(at(block(2.3, .2, 2.3, .06), 0, .1, 0), 0x4a3448), col(at(block(2.3, .16, 2.3, .06), 0, 2.4, 0), 0x4a3448)], m = L => { const q = new THREE.Mesh(merge(L), room.env.mat({}, 0)); q.frustumCulled = false; g.add(q); return q; };
  for (const [x, z] of [-1, 0, 1].flatMap(a => [-1, 0, 1].map(b => [a, b])).filter(([a, b]) => a || b)) H.push(col(at(new THREE.CylinderGeometry(.06, .06, 2.2, 6), x, 1.25, z), 0x9a8aa8));
  const tela = [col(at(new THREE.BoxGeometry(2.46, 1.75, 2.46), 0, 1.68, 0), 0x5a2a4c), col(at(new THREE.TorusGeometry(.1, .05, 5, 10), 0, 2.7, 0), 0xffc84a, .4)]; for (const [x, z, ry] of [[0, 1.25, 0], [1.25, 0, PI2]]) { tela.push(col(at(new THREE.BoxGeometry(.34, .1, .04), x + (ry ? 0 : -.05), 1.45, z + (ry ? .05 : 0), ry), 0xffe08a, 1), col(at(new THREE.BoxGeometry(.1, .34, .04), x + (ry ? 0 : .12), 1.62, z + (ry ? -.12 : 0), ry), 0xffe08a, 1), col(at(new THREE.BoxGeometry(.34, .1, .04), x, 1.8, z, ry), 0xffe08a, 1), col(at(new THREE.BoxGeometry(.1, .1, .04), x + (ry ? 0 : -.05), 1.2, z + (ry ? .05 : 0), ry), 0xffe08a, 1)); for (let k = -2; k <= 2; k++) tela.push(col(at(new THREE.ConeGeometry(.26, .4, 3), x + (ry ? 0 : k * .5), .72, z + (ry ? k * .5 : 0), ry, Math.PI), 0x7a3a64)); }
  room.group.add(g); return { g, reja: m(H), tela: m(tela) };
}
