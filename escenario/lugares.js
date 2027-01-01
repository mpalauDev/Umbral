// Lo que hace único el interior de cada sala de una isla: el campo «lugar» de islas.json. Aquí, los de la primera; los de las demás, en interiores.js. Y las piezas sueltas que también usa el paisaje de fuera (isla.js).
// Cada lugar recibe { W, B, R, room, s, coll(x, z, r), luz(x, y, z, color, radio, fuerza) }: en W va lo sólido y en B lo que no deja contorno. Las medidas, desde el centro de la sala.
// Puede dejar en room: llegada, donde apareces; muelle, donde se sube al barco; rueda, la de la marea. Los muebles van sobre las «x» de su dibujo, que nadie más ocupa.
import * as THREE from '../vendor/three.module.min.js';
import { TAU } from '../nucleo/util.js';
import { caja, tubo, bola, cono } from './muebles.js';
import { lisa, aro } from './oriental.js';
import { col, merge } from './world.js';
import { INTERIOR } from './interiores.js';

const P2 = Math.PI / 2, V = (x, y, z) => new THREE.Vector3(x, y, z);

// ---------- piezas. L: la lista donde se añaden
const CASAS = [[4, 3.2, 2.2, 0x3a7a8a, 0xe8d8b8], [3.4, 3, 2, 0xb8503c, 0xdcc8a8], [4, 3.2, 2.2, 0xc88a3c, 0xe8d8b8], [3.6, 3, 2, 0x5a7a4a, 0xe8d8b8]];
export function casa(L, x, z, { tipo = 0, ry = 0, y = 0, luz } = {}) {
  const [w, d, h, tej, par] = CASAS[tipo % CASAS.length], c = Math.cos(ry), s = Math.sin(ry), p = (u, v) => [x + u * c + v * s, z - u * s + v * c], q = (a, b, cc, u, yy, v, co, em = 0, rx = 0, rz = 0) => { const [X, Z] = p(u, v); L.push(lisa(a, b, cc, X, y + yy, Z, co, em, ry, rx, rz)); };
  q(w, h, d, 0, h / 2, 0, par); q(w + .14, .35, d + .14, 0, .17, 0, 0x7c7468); for (const a of [-1, 1]) for (const b of [-1, 1]) q(.18, h, .18, a * w / 2, h / 2, b * d / 2, 0x5a3c2c); q(w + .1, .16, d + .1, 0, h - .05, 0, 0x5a3c2c);
  for (let k = 0; k < 7; k++) q(w + .7, .24, (d + .9) * (1 - k / 7), 0, h + .12 + k * .24, 0, k % 2 ? tej : tej - 0x101008); q(w + .9, .2, .3, 0, h + 1.78, 0, 0x4a2c24);
  q(.95, 1.6, .1, -w * .2, .85, d / 2 + .05, 0x4a2c20); q(.14, .14, .06, -w * .2 + .3, .85, d / 2 + .12, 0xffd45a, .5); q(.95, .85, .08, w * .24, 1.35, d / 2 + .04, 0x3c2820); q(.75, .65, .06, w * .24, 1.35, d / 2 + .09, 0xffd890, 1); q(.06, .7, .05, w * .24, 1.35, d / 2 + .13, 0x3c2820);
  q(.08, .8, .9, w / 2 + .04, 1.35, 0, 0x3c2820); q(.06, .6, .7, w / 2 + .09, 1.35, 0, 0xffd890, 1); q(.5, 1.1, .5, w * .3, h + 1.5, -d * .15, 0x7c7468); if (luz) { const [X, Z] = p(w * .24, d / 2 + 1); luz(V(X, y + 1.2, Z), [1.3, .9, .45], 4, 1.2); }
}
export function palma(L, x, z, h, g, y = 0) {
  let a0 = x, b0 = z; for (let k = 0; k < 7; k++) { L.push(tubo(.13, .18, h / 7 + .05, a0, y + (k + .5) * h / 7, b0, k % 2 ? 0x9a7650 : 0x866442, 0, 7)); a0 += g * .05 * k; b0 -= g * .05 * k; }
  for (let a = 0; a < 8; a++) { const q = a / 8 * TAU + h; for (let d = 0; d < 6; d++) L.push(lisa(.66, .06, .52 - d * .07, a0 + Math.cos(q) * (.25 + d * .38), y + h + .15 - d * d * .04, b0 + Math.sin(q) * (.25 + d * .38), [0x4c9a48, 0x3e8640, 0x5cac50][(a + d) % 3], 0, -q, 0, -d * .12)); } for (let k = 0; k < 3; k++) L.push(bola(.13, a0 + Math.cos(k * 2) * .2, y + h - .05, b0 + Math.sin(k * 2) * .2, 0x6a4428));
}
export function arbol(L, R, x, z, r, y = 0) {
  const c = [[0x3e7a3a, 0x4c8c42, 0x5c9e4c], [0x2f6a44, 0x3c7c4c, 0x4c9058], [0x5c8a3a, 0x6c9c44, 0x80b050]][R() * 3 | 0]; L.push(tubo(.16 * r, .28 * r, 1.7 * r, x, y + .8 * r, z, 0x6a4a34, 0, 7));
  for (let k = 0; k < 9; k++) { const a = k / 8 * TAU, q = k < 8 ? .75 : 0; L.push(col(new THREE.IcosahedronGeometry(r * R.r(.55, .8), 1).translate(x + Math.cos(a) * q * r, y + r * (1.9 + R() * .7 + (k === 8 ? .7 : 0)), z + Math.sin(a) * q * r), c[k % 3])); }
}
export const pena = (L, R, x, z, r, y = 0) => { for (let k = 0; k < 5; k++) L.push(caja(r * R.r(.7, 1.2), r * R.r(.5, 1), r * R.r(.7, 1.1), x + R.r(-.5, .5) * r, y + r * .3, z + R.r(-.5, .5) * r, [0x7c7468, 0x8c8474, 0x6a7a62][k % 3], 0, R() * 3, R.r(-.2, .2))); };
export const barril = (L, x, z, y = 0) => { L.push(tubo(.32, .28, .8, x, y + .4, z, 0x8a5a34, 0, 9)); for (const k of [.2, .6]) L.push(tubo(.34, .34, .07, x, y + k, z, 0x4a4050, 0, 9)); };
const cajon = (L, x, z, r) => L.push(caja(r, r, r, x, r / 2, z, 0xa8794e, 0, .2), caja(r + .04, .1, r + .04, x, r - .1, z, 0x6e4a30, 0, .2), caja(r + .04, .1, r + .04, x, .1, z, 0x6e4a30, 0, .2));
const mastil = (L, x, z, h, c) => { L.push(tubo(.08, .1, h, x, h / 2, z, 0x6e4a30, 0, 6)); for (let k = 0; k < 4; k++) L.push(lisa(.36, .8 - k * .06, .05, x + .25 + k * .34, h - .5 + Math.sin(k * 1.3) * .06, z, c)); };
const coral = (L, R, x, z, c) => { for (let k = 0; k < 6; k++) { const a = k / 6 * TAU, h = R.r(.5, 1.3); L.push(tubo(.06, .12, h, x + Math.cos(a) * .25, h / 2, z + Math.sin(a) * .25, c, .12, 6, Math.sin(a) * .35, -Math.cos(a) * .35), bola(.13, x + Math.cos(a) * (.25 + h * .33), h * .95, z + Math.sin(a) * (.25 + h * .33), c, .2)); } };
const barca = (L, x, z, ry, c) => { const ca = Math.cos(ry), sa = Math.sin(ry), p = (u, y, v, w, h, d, co) => L.push(caja(w, h, d, x + u * ca + v * sa, y, z - u * sa + v * ca, co, 0, ry)); for (let k = -5; k <= 5; k++) { const a = 1 - Math.abs(k / 6) ** 2.6; p(k * .3, .12, 0, .32, .14, a + .1, 0x7a3c30); for (const q of [-1, 1]) { p(k * .3, .34, q * (.55 * a + .03), .32, .36, .12, c); p(k * .3, .55, q * (.56 * a + .03), .33, .08, .16, 0xf0e0c0); } } for (const u of [-.6, .6]) p(u, .42, 0, .26, .07, 1, 0xd0a070); };
const puesto = (L, x, z, c) => { L.push(caja(2.2, .8, .8, x, .4, z, 0x8a5a34)); for (const a of [-1, 1]) L.push(tubo(.05, .05, 2.2, x + a, 1.1, z + .5, 0x5c3a2c), tubo(.05, .05, 2.5, x + a, 1.25, z - .5, 0x5c3a2c)); for (let k = 0; k < 6; k++) L.push(lisa(.4, .07, 1.7, x - 1 + k * .4, 2.35, z, k % 2 ? c : 0xf4ecd8, 0, 0, .18)); for (let k = 0; k < 7; k++) L.push(bola(.15, x - .9 + k * .3, .92, z + (k % 2) * .25, [0xff7a4a, 0xffd45a, 0x8ad050][k % 3], .1)); };

// Tierra removida, donde hay un cofre enterrado: un montón bajo con dos palos en cruz clavados
export function monton(room, x, z) {
  const L = []; for (let k = 0; k < 9; k++) { const a = k / 9 * TAU, r = k % 2 ? .62 : .4; L.push(bola(.34 - r * .2, x + Math.cos(a) * r, .03, z + Math.sin(a) * r, [0x8a6240, 0x6e4c30, 0xa07850][k % 3])); } L.push(bola(.5, x, -.16, z, 0x7c5636)); for (const q of [-1, 1]) L.push(caja(.1, .95, .1, x, .42, z, 0xd8c090, 0, .785, 0, q * .8)); for (let k = 0; k < 5; k++) L.push(caja(.16, .12, .14, x + Math.cos(k * 1.3 + 1) * .95, .05, z + Math.sin(k * 1.3 + 1) * .95, 0x8a6240, 0, k));
  const m = new THREE.Mesh(merge(L), room.env.mat({}, 0)); room.group.add(m); return m;
}

// Lo que deja cada marea en una sala. Devuelve la malla, que se esconde al recogerlo o al cambiar el mar
const RESTOS = {
  encallado(L) { L.push(caja(1.3, .8, .9, 0, .28, 0, 0x6c4a34, 0, .4, 0, .25), caja(1.36, .2, .96, .1, .62, 0, 0x8a5f40, 0, .4, 0, .25)); for (let k = 0; k < 7; k++) L.push(bola(.26, Math.cos(k) * .9, 0, Math.sin(k) * .8, [0xd8b878, 0xc8a468][k % 2])); for (let k = 0; k < 4; k++) L.push(tubo(.04, .05, .8, -.5 + k * .3, .5, .5, 0x3c7a4c, 0, 5, .6, k * .3)); },
  deriva(L) { L.push(caja(1.1, .8, .9, 0, .4, 0, 0x8a5f40, 0, -.3), caja(1.16, .12, .96, 0, .2, 0, 0x4a4050, 0, -.3), caja(1.16, .12, .96, 0, .62, 0, 0x4a4050, 0, -.3), tubo(1.1, 1.2, .05, 0, .02, 0, 0x58b0d8, .25, 16)); for (const q of [-1, 1]) L.push(aro(.34, .09, q * .75, .3, .2, 0xe8503c, .1, 0, P2)); },
  charca(L) { L.push(tubo(1.15, 1.25, .08, 0, .02, 0, 0x3c9ac0, .3, 18), tubo(.8, .8, .06, 0, .06, 0, 0x8ae0f8, .5, 16)); for (let k = 0; k < 9; k++) L.push(bola(.24, Math.cos(k * .7) * 1.2, .05, Math.sin(k * .7) * 1.2, [0x8c8474, 0x6a7a62, 0x7c7468][k % 3])); L.push(bola(.14, .2, .12, .1, 0xffffff, .8)); },
  red(L) { for (let k = -3; k <= 3; k++) { L.push(tubo(.03, .03, 1.9, k * .28, .35 - Math.abs(k) * .07, 0, 0xd8c8a0, 0, 4, P2), tubo(.03, .03, 1.9, 0, .35 - Math.abs(k) * .07, k * .28, 0xd8c8a0, 0, 4, 0, P2)); } for (let k = 0; k < 6; k++) L.push(bola(.15, Math.cos(k) * 1, .1, Math.sin(k) * 1, k % 2 ? 0xe8503c : 0xf4ecd8)); L.push(bola(.5, 0, .1, 0, 0x3c9ac0, .25)); },
  conchas(L) { for (let k = 0; k < 6; k++) { const x = Math.cos(k * 1.1) * .7, z = Math.sin(k * 1.1) * .6; L.push(cono(.24, .2, x, .1, z, [0xffd8c0, 0xf0a8b8, 0xf4ecd8][k % 3], .15, 7)); } L.push(bola(.2, 0, .2, 0, 0xffffff, .9)); },
  botella(L) { L.push(tubo(.2, .2, .7, 0, .2, 0, 0x4ac09a, .45, 10, 0, 1.3), tubo(.08, .1, .3, .45, .32, 0, 0x4ac09a, .45, 8, 0, 1.3), tubo(.09, .09, .12, .62, .37, 0, 0x8a5638, 0, 8, 0, 1.3), lisa(.4, .14, .05, 0, .22, .1, 0xfff0c8, .6, 0, 0, -.3)); for (let k = 0; k < 4; k++) L.push(bola(.18, -.5 + k * .3, 0, .3, 0xd8b878)); },
  buhonero(L) { barca(L, 0, 0, .3, 0xc88a3c); for (const [x, z, c] of [[-.7, .1, 0xc84a5c], [0, 0, 0x8a5f40], [.6, .1, 0x3a8a9a]]) L.push(caja(.5, .5, .5, x, .6, z, c, 0, x)); L.push(tubo(.05, .05, 2.2, .1, 1.5, -.3, 0x5c3a2c)); for (let k = 0; k < 6; k++) L.push(lisa(.4, .07, 1.5, -1 + k * .4, 2.5, 0, k % 2 ? 0xc84a5c : 0xf4ecd8)); L.push(lisa(.24, .34, .24, 1, 2, .3, 0xffd070, 1)); }
};
export const TIPOS_RESTO = Object.keys(RESTOS);
export function resto(room, tipo, x, z) { const L = []; RESTOS[tipo](L); const m = new THREE.Mesh(merge(L), room.env.mat({}, 0)); m.position.set(x, 0, z); room.group.add(m); return m; }
// Un bancal pequeño. pon(n): 0 vacío, 1 con brotes, 2 con bayas
export function huerto(room, x, z) {
  const G = new THREE.Group(); G.position.set(x, 0, z); room.group.add(G); const pon = L => { const m = new THREE.Mesh(merge(L), room.env.mat({}, 0)); G.add(m); return m; }, T = [], A = [], B = []; for (let k = -1; k <= 1; k++) { T.push(caja(2.3, .2, .5, 0, .06, k * .62, 0x6e4c30), caja(2.1, .08, .3, 0, .18, k * .62, 0x8a6240)); for (let i = -2; i <= 2; i++) { const a = i * .46, b = k * .62; A.push(bola(.09, a, .28, b, 0x7cc050), bola(.07, a + .08, .34, b, 0x9ae05a)); B.push(bola(.24, a, .42, b, 0x4c9a48), bola(.2, a + .1, .58, b - .05, 0x5cac50), bola(.11, a + .16, .5, b + .18, i % 2 ? 0xe8503c : 0xff9ad0, .3), bola(.1, a - .14, .62, b + .1, i % 2 ? 0xff9ad0 : 0xe8503c, .3)); } } for (const q of [-1, 1]) T.push(caja(.1, .3, 2, q * 1.25, .1, 0, 0x8a5a34), caja(2.5, .3, .1, 0, .1, q * 1, 0x8a5a34)); pon(T); const a = pon(A), b = pon(B);
  return { pon(n) { a.visible = n === 1; b.visible = n === 2; } };
}

// ---------- los lugares
const LUGAR = {
  muelle({ W, room, coll }) {
    room.muelle = V(7.2, 0, 0); room.llegada = V(4.6, 0, 0); mastil(W, 7.4, -5, 4.4, 0xc84a5c); mastil(W, 7.4, 5, 4.4, 0x2f9a9a); coll(7.4, -5, .3); coll(7.4, 5, .3);
    cajon(W, 4, -4.6, 1); cajon(W, 5.2, -4.5, .7); barril(W, 2.8, -5); coll(4, -4.6, .8); coll(5.2, -4.5, .6); coll(2.8, -5, .5);
    for (let k = 0; k < 5; k++) W.push(aro(.42 - k * .03, .07, -6.2, .08 + k * .1, 4.2, 0xc8a878, 0, 0, P2)); coll(-6.2, 4.2, .6); barril(W, -7.4, 3.6); coll(-7.4, 3.6, .5);
  },
  plaza({ W, luz, coll }) {
    for (const [x, t] of [[-8.6, 1], [8.6, 0]]) { casa(W, x, -6, { tipo: t, luz: (p, c, r, i) => luz(p.x, p.y, p.z, c, r, i) }); for (const u of [-1.4, 0, 1.4]) coll(x + u, -6, 1.7); }
    { const x = 9.4, z = 5; W.push(tubo(1.4, 1.5, .5, x, .25, z, 0x8c8474, 0, 14), tubo(1.15, 1.15, .06, x, .5, z, 0x58c0e0, .35, 14), tubo(.3, .4, 1.5, x, .9, z, 0xa09888, 0, 9), tubo(.8, .3, .25, x, 1.7, z, 0xa09888, 0, 12), bola(.3, x, 2.05, z, 0x8af0ff, .8)); luz(x, 2, z, [.5, 1.1, 1.3], 5, 1.2); coll(x, z, 1.6); }
    puesto(W, -9.6, 5, 0xc84a5c); coll(-10.2, 5, .9); coll(-9, 5, .9);
  },
  faro({ W, room, luz, coll }) {
    const x = 3.6, z = -4; for (let k = 0; k < 12; k++) W.push(tubo(1.5 - k * .065, 1.56 - k * .065, .72, x, .5 + k * .7, z, (k >> 1) % 2 ? 0xc84a4a : 0xf0e8d8, 0, 14)); const y = 8.8; W.push(tubo(1.25, 1, .25, x, y, z, 0x5a4a50, 0, 14), tubo(.62, .62, 1, x, y + .6, z, 0xfff0a0, 1, 10), cono(1, .9, x, y + 1.6, z, 0x8a3038, 0, 12), caja(.9, 1.6, .2, x - .9, .9, z + 1.25, 0x4a2c20, 0, -.6)); for (let k = 0; k < 8; k++) { const a = k / 8 * TAU; W.push(tubo(.04, .04, .7, x + Math.cos(a) * 1.15, y + .4, z + Math.sin(a) * 1.15, 0x5a4a50)); }
    luz(x, y + .8, z, [2, 1.7, .9], 9, 2.2); luz(x + 1, 2, z + 3, [1.3, 1, .6], 5, 1.2); coll(x, z, 1.8);
    const X = 4, Z = -1.6; W.push(caja(.5, 1.1, .4, X, .55, Z, 0x6a5a50), aro(.72, .09, X, 1.35, Z + .28, 0xd8a050, .15)); for (let k = 0; k < 4; k++) W.push(lisa(1.75, .09, .07, X, 1.35, Z + .28, 0xa87838, 0, 0, 0, k * Math.PI / 4)); W.push(bola(.15, X, 1.35, Z + .34, 0x8af0ff, .9)); coll(X, Z, .6); room.rueda = V(X, 0, Z + 1.2);
  },
  islote({ W, B, R, luz, coll, room }) {
    room.piedra = V(2.4, 0, -3.9); room.mural = V(-1.4, 0, -3.9); W.push(caja(3, 2.6, .4, -1.4, 1.3, -5.4, 0x6c7a78)); for (const [a, c] of [[-2.1, 0xff6a4a], [-.7, 0x5a9aff]]) for (let k = 0; k < 9; k++) B.push(bola(.15, a + R.r(-.35, .35), .7 + R.r(-.2, .5), -5.16, c, .5)); for (const x of [-2.4, -1.4, -.4]) coll(x, -5.4, .6);
    for (const [x, z, h] of [[-4.6, 4.6, 1.1], [4.6, -4.8, 3], [4.8, 4.6, .8], [-4.8, -1.9, 1.6]]) { W.push(tubo(.38, .44, h, x, h / 2, z, 0x7c8a88, 0, 9), caja(1.05, .24, 1.05, x, h, z, 0x8c9c98, 0, .1)); coll(x, z, .7); }
    W.push(caja(1.7, 2.4, .4, 2.4, 1.2, -5.4, 0x5e6e70)); for (let k = 0; k < 9; k++) B.push(bola(.07, 1.95 + (k % 3) * .45, 1.9 - (k / 3 | 0) * .45, -5.17, 0x9af0ff, 1)); luz(2.4, 1.3, -4.4, [.4, 1, 1.3], 4.5, 1.4); coll(1.9, -5.4, .6); coll(2.9, -5.4, .6); palma(W, -4.9, 2.6, 2.9, -1); coll(-4.9, 2.6, .35);
  },
  campamento({ W, coll }) {
    W.push(cono(1.7, 2.4, 4.2, 1.2, -4.2, 0xd8b070, 0, 4), cono(.75, 1.2, 3.75, .6, -3.5, 0x3c2820, 0, 3)); coll(4.2, -4.2, 1.5); for (const [x, z, a] of [[3.6, 3, 1], [-3.8, -2.6, 0]]) { W.push(tubo(.3, .3, 2, x, .3, z, 0x6a4a34, 0, 8, a ? P2 : 0, a ? 0 : P2)); for (const q of [-.6, .6]) coll(x + (a ? 0 : q), z + (a ? q : 0), .45); }
    for (const q of [-1, 1]) W.push(tubo(.05, .05, 1.5, -4.6 + q * .8, .7, 4.4, 0x5c3a2c, 0, 5, 0, q * .15)); W.push(tubo(.04, .04, 1.9, -4.6, 1.35, 4.4, 0x5c3a2c, 0, 5, 0, P2), lisa(.5, .55, .05, -4.9, 1.05, 4.4, 0xc84a5c), lisa(.42, .5, .05, -4.2, 1.08, 4.4, 0x3a8a9a)); coll(-4.6, 4.4, .8);
  },
  gimnasio({ W, B, R, luz, coll }) {
    B.push(tubo(3.4, 3.5, .03, 0, .015, 0, 0x8a7a68, 0, 20), aro(3.1, .06, 0, .05, 0, 0xffc060, .6, 0, P2), caja(1.4, .03, 1.4, 0, .05, 0, 0xffc060, .5, .785)); mastil(W, -4.6, -7.4, 5, 0xb08a5a); mastil(W, 4.6, -7.4, 5, 0xb08a5a); coll(-4.6, -7.4, .3); coll(4.6, -7.4, .3);
    W.push(caja(3.4, .3, 2, 0, .15, -7.2, 0x9c8468), caja(2.8, .3, 1.6, 0, .42, -7.4, 0x8a7460), caja(1.3, 1.6, .9, 0, 1.3, -7.6, 0x9c8468), caja(1.5, .9, .3, 0, 1.7, -7.1, 0xb89c78)); for (const u of [-1.2, 0, 1.2]) coll(u, -7.3, 1);
    for (const [x, z] of [[-11, -7], [11, -7], [11, 6.8], [-11, 6.8]]) { for (let k = 0; k < 4; k++) W.push(caja(2.2 - k * .4, .9, 2 - k * .35, x + R.r(-.15, .15), .45 + k * .85 * (z > 0 ? .55 : 1), z, [0x8a7460, 0x9c8468, 0x7c6a58][k % 3], 0, R() * .5)); luz(x * .85, 1.5, z * .8, [1.4, .85, .4], 5, 1.2); coll(x, z, 1.3); }
  },
  playa({ W, coll }) {
    palma(W, -9.2, -3.4, 3.2, 1); coll(-9.2, -3.4, .35); palma(W, 9, -3.6, 3.5, -1); coll(9, -3.6, .35); barca(W, 7.4, 5.6, .5, 0x3a8a9a); coll(6.6, 6, .8); coll(8.2, 5.2, .8);
    { const x = -7.4, z = 5.4; W.push(tubo(.05, .05, 2.3, x, 1.15, z, 0xe8dcc0)); for (let k = 0; k < 8; k++) W.push(lisa(.95, .07, .78, x + Math.cos(k * TAU / 8) * .75, 2.2, z + Math.sin(k * TAU / 8) * .75, k % 2 ? 0xf4ecd8 : 0xe0604a, 0, -k * TAU / 8, 0, -.25)); W.push(lisa(1.1, .05, 2.2, x + 1.5, .03, z + .2, 0x58b0c8), lisa(1.1, .06, .3, x + 1.5, .03, z - .4, 0xf4ecd8)); coll(x, z, .3); }
    { const x = 4.4, z = -6.4; W.push(caja(1.5, .35, 1.3, x, .17, z, 0xd8b878)); for (const a of [-1, 1]) for (const b of [-1, 1]) W.push(tubo(.2, .24, .8, x + a * .6, .4, z + b * .5, 0xe0c488, 0, 8), cono(.24, .3, x + a * .6, .93, z + b * .5, 0xc8a468, 0, 8)); W.push(tubo(.28, .32, 1.1, x, .6, z, 0xe0c488, 0, 8), lisa(.3, .2, .03, x + .15, 1.35, z, 0xe0604a)); coll(x, z, .9); }
  },
  pecio({ W, luz, coll }) { // medio casco tumbado, con el mástil partido
    for (let k = 0; k < 9; k++) { const x = -5.6 + k * .5, a = 1 - Math.abs((k - 4) / 6) ** 2; W.push(caja(.44, 2.3 * a, .22, x, 1.1 * a, -4.2, k % 2 ? 0x6a4a34 : 0x5c3e2c, 0, 0, .35), caja(.14, 2.9 * a, .18, x + .2, 1.5 * a, -3.9, 0x4a3024, 0, 0, -.5)); } W.push(caja(5, .2, .3, -3.6, .15, -3.4, 0x4a3024), caja(1.2, .6, .1, -2.4, 1.3, -3.9, 0xffd890, .7)); luz(-2.6, 1.3, -3, [1.2, .9, .5], 5, 1.2); for (const x of [-5, -3.6, -2.2]) coll(x, -4, 1);
    W.push(tubo(.16, .2, 5, 1, .5, 5, 0x7a5238, 0, 8, 0, 1.45), lisa(2, 1.2, .05, .4, .5, 4.6, 0xe0d0b0, 0, .2, -.9)); for (const x of [-.8, .6, 2, 3]) coll(x, 5, .55); barril(W, 5, -2.2); coll(5, -2.2, .5); mastil(W, -5.4, -1.8, 3, 0x2f9a9a); coll(-5.4, -1.8, .3);
  },
  arrecife({ W, B, R, luz, coll }) {
    for (const [x, z, c] of [[-4.8, 2.4, 0xf07858], [4.7, -2.2, 0xe87aa8], [-4.6, -2.4, 0xf0b048]]) { coral(W, R, x, z, c); coll(x, z, .6); } B.push(bola(.2, 4.7, .2, -3.4, 0x8af0ff, .9)); luz(4.2, 1, -2.8, [.4, 1, 1.2], 4, 1.2);
    for (let k = 0; k < 5; k++) { const x = 1.8 + k * .8, a = 1 - Math.abs((k - 1) / 5); for (const q of [-1, 1]) W.push(caja(.16, 1.7 * a, .16, x, .7 * a, 4.4 + q * .9 * a, 0x6a4a34, 0, 0, q * .35)); W.push(caja(.85, .2, .3, x, .1, 4.4, 0x5c3c2a)); } for (const q of [2.2, 3.6, 4.8]) coll(q, 4.4, .9);
  }
};
const PIEZAS = { casa, palma, arbol, pena, barril, cajon, mastil, coral, barca, puesto }, TODO = { ...LUGAR, ...INTERIOR };
export const LUGARES = Object.keys(TODO);
// Monta lo de s.lugar en su sala
export function ponLugar(k) { TODO[k.s.lugar]?.({ ...k, P: PIEZAS }); }
