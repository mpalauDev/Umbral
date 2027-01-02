// El terreno de una isla: la tierra que une sus salas, la playa, el mar con su marea, el barco y lo que crece alrededor.
// Se construye una vez, con las reglas del piso (roguelike/islas.js) y lo que diga «paisaje» en islas.json, y PisoVivo lo mueve con las salas.
// Lo de dentro de cada sala está en lugares.js.
import * as THREE from '../vendor/three.module.min.js';
import { rng, noise, hex, lerp, clamp, TAU } from '../nucleo/util.js';
import { caja, tubo, bola } from './muebles.js';
import { lisa, aro } from './oriental.js';
import { entorno } from './salas.js';
import { casa, palma, arbol, pena, barril } from './lugares.js';
import { PIEZA, ESCENAS } from './paisajes.js';
import { THEMES, merge, col } from './world.js';

const P2 = Math.PI / 2, V = (x, y, z) => new THREE.Vector3(x, y, z), TROZO = 32, LLUVIA = 13, NUBES = -7;
export const MAR = { baja: -2.75, alta: -1.72 }, BASE = -1.3; // alturas: el mar con cada marea y la tierra; las salas están a 0
const rect = (x, z, q, m) => { const dx = Math.abs(x - q.x) - q.w - m, dz = Math.abs(z - q.z) - q.h - m; return Math.hypot(Math.max(dx, 0), Math.max(dz, 0)) + Math.min(Math.max(dx, dz), 0); };

// La forma de la isla, a partir de sus salas y caminos. tierra(x, z): distancia a la orilla, negativa tierra adentro. También la usa el mapa del menú
export function contornoIsla(piso, def) {
  const P = def.paisaje || {}, margen = P.margen || {}, lago = P.lago;
  const S = piso.salas.map(s => { const x0 = s.x - s.ci * 2 - 1, z0 = s.z - s.cj * 2 - 1; return { id: s.id, x: x0 + s.w, z: z0 + s.h, w: s.w, h: s.h, zona: !!s.mapa, m: margen[s.id] ?? 3 }; });
  const T = piso.enlaces.flatMap(q => q.camino.slice(1).map((b, k) => { const a = q.camino[k]; return { x: (a[0] + b[0]) / 2, z: (a[1] + b[1]) / 2, w: Math.abs(a[0] - b[0]) / 2, h: Math.abs(a[1] - b[1]) / 2, m: q.marea === 'baja' ? -5 : q.marea ? -99 : 4 }; }));
  const llano = [...S, ...T.filter(t => t.m > -99), ...(P.llanos || []).map(([x, z, w, h]) => ({ x, z, w, h, m: 2 }))], X0 = Math.min(...S.map(s => s.x - s.w)) - 20, X1 = Math.max(...S.map(s => s.x + s.w)) + 20, Z0 = Math.min(...S.map(s => s.z - s.h)) - 20, Z1 = Math.max(...S.map(s => s.z + s.h)) + 20;
  const tierra = (x, z) => { let d = 1e9; for (const q of llano) d = Math.min(d, rect(x, z, q, q.m)); if (lago) d = Math.max(d, -Math.hypot((x - lago[0]) / lago[2], (z - lago[1]) / lago[3]) * Math.min(lago[2], lago[3]) + Math.min(lago[2], lago[3])); return d > 20 ? d : d + (noise(x * .13 + 7, z * .13) - .5) * 9 + (noise(x * .5, z * .5) - .5) * 2; };
  return { S, T, tierra, X0, X1, Z0, Z1 };
}

// def: su ficha en islas.json. visible(id): ¿se ve ahora esa sala? Devuelve { group, lights, update(dt, t, en), marea(k), nivel, dispose }
export function construirIsla(piso, def, { visible = () => false, techado = () => false } = {}) {
  const P = def.paisaje || {}, K = ESCENAS[piso.escena] || ESCENAS.costa, R = rng(piso.semilla % 9973 + 5), e = entorno(THEMES[piso.salas[0].tema]), G = new THREE.Group(), lights = [];
  const malla = (L, d = {}, id = 0, en = G) => { const m = new THREE.Mesh(merge(L), e.mat(d, id)); en.add(m); return m; }, luz = (p, c, r, i) => lights.push({ p, c, r, i, base: i, fl: R() * 9 });
  const { S, T, tierra, X0, X1, Z0, Z1 } = contornoIsla(piso, def);
  const alto = d => { const t = clamp(d + 1.6, 0, 1.6) / 1.6; return d < 0 ? BASE - .32 * t * t * (3 - 2 * t) : d < 1 ? BASE - .32 : BASE - .32 - (d - 1) * .125; };
  // ¿se puede plantar aquí sin tapar una sala ni un camino? Por delante hace falta más hueco, que es por donde mira la cámara
  const cabe = (x, z, h = 2) => { const a = 1.6, b = 1 + h * 1.5; for (const s of S) if (x > s.x - s.w - a && x < s.x + s.w + b && z > s.z - s.h - a && z < s.z + s.h + b) return false; for (const t of T) if (x > t.x - t.w - a - 1.4 && x < t.x + t.w + b + 1 && z > t.z - t.h - a - 1.4 && z < t.z + t.h + b + 1) return false; return true; };

  const nubes = K.mar === 'nubes', fondo = K.mar === '', MA = fondo ? { baja: -40, alta: -40 } : nubes ? { baja: NUBES, alta: NUBES } : MAR;
  // ---- el suelo, a trozos para no dibujar lo que no se ve. Bajo una zona con fosos, su trozo se quita cuando la zona está a la vista
  const suelos = new Map(), tapas = {}, mem = new Map(), punto = (x, z) => { const k = x * 4096 + z; let v = mem.get(k); if (!v) { const d = tierra(x, z); mem.set(k, v = [alto(d), d]); } return v; };
  if (!K.torre) for (let x = Math.floor(X0); x < X1; x++) for (let z = Math.floor(Z0); z < Z1; z++) {
    const [y0, d] = punto(x, z); if (d > 14) continue; const zona = S.find(s => s.zona && rect(x + .5, z + .5, s, -1) < 0), k = zona ? zona.id : Math.floor(x / TROZO) + ',' + Math.floor(z / TROZO); let q = suelos.get(k); if (!q) suelos.set(k, q = { p: [], c: [], zona });
    const y1 = punto(x, z + 1)[0], y2 = punto(x + 1, z + 1)[0], y3 = punto(x + 1, z)[0]; q.p.push(x, y0, z, x, y1, z + 1, x + 1, y2, z + 1, x, y0, z, x + 1, y2, z + 1, x + 1, y3, z);
    const n1 = noise(x * .22 + 50, z * .22), n2 = noise(x * 1.7, z * 1.7 + 9), f = d + (n2 - .5) * 1.1, c = hex(f < -.9 ? K.tierra[Math.min(3, (n1 * .7 + n2 * .45) * 4 | 0)] : f < -.35 ? K.orilla : d > 6 ? K.mojada[n2 * 2.99 | 0] : K.arena[Math.min(2, (n1 * .5 + n2 * .5) * 3 | 0)]); for (let j = 0; j < 6; j++) q.c.push(c[0], c[1], c[2], 0);
  }
  for (const [k, q] of suelos) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(q.p, 3)); g.setAttribute('acol', new THREE.Float32BufferAttribute(q.c, 4)); g.computeVertexNormals(); const m = new THREE.Mesh(g, e.mat({}, 0)); G.add(m); if (q.zona) tapas[k] = m; }

  // ---- el mar y lo que flota en él
  const mar = new THREE.Group(), flota = new THREE.Group(); G.add(mar, flota); if (!fondo && !nubes) { const g = new THREE.PlaneGeometry(X1 - X0 + 260, Z1 - Z0 + 260); g.rotateX(-P2); g.translate((X0 + X1) / 2, 0, (Z0 + Z1) / 2); malla([col(g, 0xffffff)], { WATER: 1 }, 1, mar); }

  const nube = []; if (nubes) { { const g = new THREE.PlaneGeometry(X1 - X0 + 260, Z1 - Z0 + 260); g.rotateX(-P2); g.translate((X0 + X1) / 2, -3, (Z0 + Z1) / 2); malla([col(g, 0x5c6484)], {}, 0, mar); } for (let q = 0; q < 2; q++) { const L = [], g = new THREE.Group(); for (let k = 0; k < 150; k++) { const x = R.r(X0 - 34, X1 + 24), z = R.r(Z0 - 34, Z1 + 24), r = R.r(2, 4.6); for (let a = 0; a < 4; a++) L.push(col(new THREE.IcosahedronGeometry(r * R.r(.5, .9), 1).scale(1.3, .5, 1).translate(x + R.r(-1, 1) * r, R.r(-1.4, .5), z + R.r(-1, 1) * r), [0xc8d0ec, 0xb4bcdc, 0xdce2f6, 0x9ca6cc][(k + a) % 4], .12)); } malla(L, {}, 0, g); mar.add(g); nube.push(g); }
    const M = []; for (const s of S) { for (let k = 0; k < 7; k++) M.push(caja(s.w * 2 - .6 - k * .25, 1.9, s.h * 2 - .6 - k * .25, s.x, -1.5 - k * 1.9, s.z, k % 2 ? 0x62627c : 0x6c6c88)); for (const a of [-1, 1]) for (const b of [-1, 1]) M.push(caja(1.6, 12, 1.6, s.x + a * (s.w - 1), -6.6, s.z + b * (s.h - 1), 0x7c7c98)); } for (const q of T) for (let k = 0; k < 3; k++) M.push(caja(q.w * 2 + 2.6 - k * .7, .8, q.h * 2 + 2.6 - k * .7, q.x, -.9 - k * .8, q.z, k % 2 ? 0x62627c : 0x70708c)); malla(M); }

  // ---- lo que crece, también a trozos
  const trozos = new Map(), en = (x, z) => { const k = Math.floor(x / TROZO) + ',' + Math.floor(z / TROZO); let q = trozos.get(k); if (!q) trozos.set(k, q = []); return q; };
  const ardor = [], vueltas = [], humos = []; for (const q of P.piezas || []) { const [n, ...m] = q.split(' '); if (!m.length) continue; const [x, z, ...a] = m.map(Number); PIEZA[n]?.({ L: en(x, z), R, x, z, a, y: BASE, K, luz, lava: ardor, humo: p => humos.push(p), gira: (L, p, eje, prisa) => { const g = new THREE.Group(); g.position.copy(p); malla(L, {}, 0, g); G.add(g); vueltas.push([g, eje, prisa]); } }); } if (ardor.length) malla(ardor, { LAVA: 1 }, 1).castShadow = false;
  for (const [x, z, ry, tipo] of P.casas || []) casa(en(x, z), x, z, { ry, tipo, y: BASE, luz: (p, c, r, i) => luz(p, c, r, i) });
  const area = (X1 - X0) * (Z1 - Z0), lejosDeCasa = (x, z) => (P.casas || []).every(c => Math.hypot(c[0] - x, c[1] - z) > 3.6) && (P.piezas || []).every(q => { const [n, a, b, r] = q.split(' '); return Math.hypot(a - x, b - z) > (n === 'volcan' ? +r : n === 'cupula' ? 7 : n === 'pecio' ? 9 : n === 'anillo' ? 0 : 5); });
  if (K.dosel) { const alto = new Set(piso.salas.filter(s => /ramas/.test(s.tema)).map(s => s.id)), cerca = (x, z) => { let m = 1e9, s = null; for (const q of S) { const d = rect(x, z, q, 0); if (d < m) { m = d; s = q; } } return s && alto.has(s.id) && m > .6 && m < 13; }; for (let x = X0; x < X1; x += 1.9) for (let z = Z0; z < Z1; z += 1.9) { const a = x + R.r(-.5, .5), b = z + R.r(-.5, .5); if (cerca(a, b)) { const r = R.r(1, 1.7); en(a, b).push(col(new THREE.IcosahedronGeometry(r, 1).scale(1, .62, 1).translate(a, -1.35 - R() * .5, b), [0x3c7c38, 0x4c9044, 0x306a34, 0x62a84c][R() * 4 | 0])); } } }
  // Lo que crece donde no hay árboles: farolas, troncos quemados, cristales, corales o peñas
  const alli = (L, x, z, y) => {
    if (K.farola) { L.push(tubo(.08, .12, 3.4, x, y + 1.7, z, 0x4a4652, 0, 7), caja(.9, .1, .12, x + .4, y + 3.4, z, 0x4a4652), lisa(.5, .16, .34, x + .75, y + 3.28, z, 0xfff0b0, 1)); if (R() < .3) luz(V(x + .7, y + 2.6, z), [1.3, 1.05, .6], 5, 1.1); }
    else if (K.cristal) PIEZA.cristal({ L, R, x, z, a: [R.r(1, 2.4)], y, luz: () => { } });
    else if (K.coral) { const c = K.mata[R() * 3 | 0], n = 5 + R() * 4 | 0; if (R() < .5) for (let k = 0; k < n; k++) { const a = k / n * TAU, h = R.r(.8, 2.2); L.push(tubo(.09, .2, h, x + Math.cos(a) * .4, y + h / 2, z + Math.sin(a) * .4, c, .1, 6, Math.sin(a) * .3, -Math.cos(a) * .3), bola(.2, x + Math.cos(a) * (.4 + h * .3), y + h * .96, z + Math.sin(a) * (.4 + h * .3), c, .25)); } else for (let k = 0; k < n; k++) for (let f = 0; f < 5; f++) L.push(lisa(.34 - f * .04, .85, .08, x + Math.sin(k * 2 + f * .6) * .3 + (k - n / 2) * .3, y + .4 + f * .8, z + Math.cos(k * 3) * .5, K.brizna[(k + f) % 3], .03, k)); }
    else if (K.tronco && R() < .5) { const h = R.r(1.4, 2.8); L.push(tubo(.12, .26, h, x, y + h / 2, z, 0x2c2226, 0, 6, .1), tubo(.05, .09, h * .5, x + .3, y + h * .75, z, 0x2c2226, 0, 5, 0, -.8), tubo(.05, .09, h * .4, x - .25, y + h * .6, z, 0x2c2226, 0, 5, 0, .9)); }
    else for (let k = 0; k < 4; k++) { const r = R.r(.5, 1.3); L.push(col(new THREE.DodecahedronGeometry(r, 0).rotateY(k).translate(x + R.r(-1, 1), y + r * .3, z + R.r(-1, 1)), K.roca[k % K.roca.length])); }
  };
  if (!K.torre) for (let k = 0; k < area / 42; k++) {
    const x = R.r(X0, X1), z = R.r(Z0, Z1), d = tierra(x, z), L = en(x, z); if (d > 11 || !lejosDeCasa(x, z)) continue;
    if (d < -2.6 && R() < .5) { if (K.arbol && cabe(x, z, 2.6)) arbol(L, R, x, z, R.r(.8, 1.35), BASE); else if (!K.arbol && cabe(x, z, 2)) alli(L, x, z, BASE); }
    else if (d < -1.4) { if (!cabe(x, z, .5)) continue; for (let a = 0; a < 5; a++) L.push(col(new THREE.IcosahedronGeometry(R.r(.2, .42), 1).translate(x + R.r(-.4, .4), BASE + .15, z + R.r(-.4, .4)), K.mata[a % 3])); if (R() < .6) for (let a = 0; a < 4; a++) L.push(bola(.1, x + R.r(-.5, .5), BASE + .45, z + R.r(-.5, .5), K.flor[k % 3], .15)); }
    else if (d > .6 && d < 4) { if (R() < .3) { if (K.palma && cabe(x, z, 3)) palma(L, x, z, R.r(2.6, 3.8), R() < .5 ? 1 : -1, BASE - .4); } else if (R() < .25 && cabe(x, z, .5)) pena(L, R, x, z, R.r(.5, 1.1), BASE - .6); }
    else if (d > 4 && cabe(x, z, 0)) { if (R() < .2) pena(L, R, x, z, R.r(.7, 1.4), alto(d) - .1); else for (let a = 0; a < 5; a++) L.push(lisa(.34, .08, .12, x + Math.cos(a * TAU / 5) * .16, alto(d) + .05, z + Math.sin(a * TAU / 5) * .16, k % 2 ? 0xf07858 : 0xe8a0b8, .1, -a * TAU / 5)); }
  }
  if (!K.torre) { // briznas: un triángulo por hoja
    const p = new Map(); for (let k = 0; k < area * .55 * (K.briznas ?? 1); k++) { const x = R.r(X0, X1), z = R.r(Z0, Z1); if (noise(x * .3, z * .3 + 4) < .42 || tierra(x, z) > -1.3 || !cabe(x, z, -.6)) continue; const t = Math.floor(x / TROZO) + ',' + Math.floor(z / TROZO); let q = p.get(t); if (!q) p.set(t, q = { p: [], n: [], c: [] }); const a = R() * TAU, w = .06, h = R.r(.25, .5), c = hex(K.brizna[k % 3]); q.p.push(x - Math.cos(a) * w, BASE, z - Math.sin(a) * w, x + Math.cos(a) * w, BASE, z + Math.sin(a) * w, x + R.r(-.12, .12), BASE + h, z + R.r(-.12, .12)); for (let j = 0; j < 3; j++) { q.n.push(0, 1, 0); q.c.push(c[0], c[1], c[2], 0); } }
    for (const q of p.values()) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(q.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(q.n, 3)); g.setAttribute('acol', new THREE.Float32BufferAttribute(q.c, 4)); const mt = e.mat({}, 1); mt.side = THREE.DoubleSide; G.add(new THREE.Mesh(g, mt)); }
  }

  // ---- el pantalán y el barco del que bajas, a la derecha de la sala que diga «muelle»
  if (P.muelle) {
    const s = S.find(s => s.id === P.muelle), x = s.x + s.w, z = s.z, W = []; for (let k = 0; k < 42; k++) W.push(caja(.34, .12, 3, x + .1 + k * .38, -.08, z, k % 2 ? 0xa8794e : 0x94683f));
    for (let k = 0; k < 6; k++) for (const q of [-1, 1]) { W.push(tubo(.16, .18, 4.4, x + 1 + k * 3, -1.4, z + q * 1.6, 0x5c3a2c, 0, 7)); if (k % 2) { W.push(tubo(.05, .05, 1.1, x + 1 + k * 3, 1.2, z + q * 1.6, 0x5c3a2c), lisa(.26, .34, .26, x + 1 + k * 3, 1.85, z + q * 1.6, 0xffd070, 1)); if (q > 0) luz(V(x + 1 + k * 3, 1.9, z), [1.3, .9, .45], 5, 1.3); } }
    barril(W, x + 14.6, z - 1); barril(W, x + 15.2, z - .2); malla(W); barco(x + 11, z + 6.4);
  }
  function barco(x, z) {
    const W = [], L = 7.5, mango = (X, Y, Z) => { W.push(caja(3, 1.7, 2.9, X, Y + .85, Z, 0x8a5a3c), caja(3.3, .2, 3.2, X, Y + 1.8, Z, 0x2f7a7a)); for (const u of [-.8, .5]) W.push(lisa(.6, .5, .06, X + u, Y + 1, Z + 1.47, 0xffd890, 1)); for (let k = -1; k <= 1; k++) W.push(lisa(.06, .5, .5, X + 1.53, Y + 1, Z + k * .8, 0xffd890, 1)); };
    for (let k = -20; k <= 20; k++) { const u = k / 20, a = 1 - Math.abs(u) ** 2.6 * .9, sub = Math.abs(u) ** 3; W.push(caja(.42, .3, 4.4 * a, u * L, 1.7, 0, k % 2 ? 0xb8895c : 0xa87c50)); for (const q of [-1, 1]) for (let f = 0; f < 6; f++) W.push(caja(.42, .5, .22, u * L, -.2 + f * .46 + sub * f / 5, q * (1.2 + f * .24) * a * 1.02, f === 5 ? 0xf0e0c0 : f === 4 ? 0x2f7a7a : f % 2 ? 0x7a4a30 : 0x6c4029)); }
    mango(-4.4, 1.8, 0); for (const [u, h] of [[-.8, 8.2], [3.4, 7]]) { W.push(tubo(.13, .2, h, u, 1.8 + h / 2, 0, 0x7a5238, 0, 8)); for (const [hh, w] of [[h * .9, 2], [h * .5, 2.7]]) { W.push(tubo(.07, .07, w * 2, u, 1.8 + hh, 0, 0x5c3a2c, 0, 6, P2)); for (let a = -6; a <= 6; a++) for (let f = 0; f < 5; f++) W.push(lisa(.08, h * .075, w * 2 / 13.5, u + Math.sin(f / 4 * Math.PI) * .45 + .1, 1.65 + hh - f * h * .075, a * w * 2 / 13.5, (a + 20) % 4 < 2 ? 0xf0e4cc : 0xe0d0b0)); } W.push(lisa(1, .5, .05, u + .5, 1.9 + h, 0, 0xc84a5c)); }
    const g = new THREE.Group(); g.position.set(x, 0, z); malla(W, {}, 0, g); flota.add(g); luz(V(x, 3, z), [1.2, .9, .5], 7, 1.4);
  }
  for (const L of trozos.values()) if (L.length) malla(L);

  // ---- lo que cae o sube: la lluvia de la marea alta, la ceniza del volcán o las burbujas del fondo. Dos tandas que se relevan
  const L = [], cae = K.cae ?? 'lluvia', CAE = { lluvia: [420, 15, () => [.03, R.r(.5, 1.1), .03, 0xbfe4ff, .5]], ceniza: [260, 1.5, () => { const a = R.r(.06, .13); return [a, a * .5, a, [0xb8aca8, 0x8c807e, 0xff9a5a][R() * 2.15 | 0], .25]; }], burbujas: [130, -1.3, () => { const a = R.r(.07, .2); return [a, a, a, 0xb0f0ff, .7]; }] }[cae];
  for (let k = 0; k < CAE[0]; k++) { const g = [R.r(-24, 24), R.r(0, LLUVIA), R.r(-24, 24)], [a, b, d, c, em] = CAE[2](); for (const y of [0, LLUVIA]) L.push(cae === 'burbujas' ? bola(a, g[0], g[1] + y, g[2], c, em) : lisa(a, b, d, g[0], g[1] + y, g[2], c, em)); }
  const lluvia = malla(L, {}, 1); lluvia.castShadow = false; lluvia.frustumCulled = false;
  const humo = humos.map(p => { const g = new THREE.Group(); g.position.copy(p); G.add(g); return Array.from({ length: 6 }, (_, k) => { const m = malla([col(new THREE.IcosahedronGeometry(1.6, 1), [0x5c5058, 0x6c6068, 0x4c4248][k % 3]), col(new THREE.IcosahedronGeometry(1.1, 1).translate(1.2, .4, .5), 0x746870)], {}, 0, g); m.castShadow = false; return m; }); });
  const q = {
    group: G, lights, nivel: 0, hondo: 3.2, bajo: { sunC: [.5, .6, .74], aT: [.8, .92, 1.1], aB: [.8, .92, 1.1], s1: [.7, .8, .9], s2: [.7, .8, .9] },
    marea(k) { q.nivel = k; },
    // en: a dónde mira la cámara, en coordenadas del mundo
    update(dt, t, en) { const y = lerp(MA.baja, MA.alta, q.nivel); mar.position.y = y + Math.sin(t * .7) * .03; flota.position.y = y + Math.sin(t * .9) * .07; flota.rotation.x = 0; for (const id in tapas) tapas[id].visible = !visible(id); lluvia.visible = (K.siempre || q.nivel > .55) && (cae === 'burbujas' || !techado()); if (lluvia.visible && en) { const v = t * Math.abs(CAE[1]) % LLUVIA; lluvia.position.set(en.x - G.position.x, (CAE[1] > 0 ? -v : v - LLUVIA) - 1, en.z - G.position.z); }
      nube.forEach((g, k) => { g.position.x = Math.sin(t * .05 + k * 3) * 6; }); for (const [g, eje, prisa] of vueltas) g.rotation[eje] = t * prisa; for (const H of humo) H.forEach((m, k) => { const u = (t * .09 + k / 6) % 1, s = .6 + u * 1.9; m.position.set(u * 4 + Math.sin(k + t * .3) * .5, u * 11, -u * 2); m.scale.setScalar(s * Math.min(1, (1 - u) * 4)); }); },
    dispose() { G.traverse(o => { o.geometry?.dispose(); o.material?.dispose(); }); }
  };
  return q;
}
