// Reparte por cada sala los adornos de su ambiente (campo "adornos" de escenario/estilos/*.json) y dibuja las figuras de los encuentros. Casas y objetos nuevos, en muebles.js.
// Los de pared van apoyados en un muro del fondo, con sitio para pasar por delante; los de suelo no estorban. El centro de la sala queda siempre libre.
import * as THREE from '../vendor/three.module.min.js';
import { mat } from '../render/gfx.js';
import { hex, TAU } from '../nucleo/util.js';
import { creaPaso } from './paso.js';
import { col, merge, at } from './world.js';
import { caja, tubo, bola, cono, cupula, PARED as MUEBLES, SUELO as OBJETOS } from './muebles.js';
import { PARED as PARED_AKARI, SUELO as SUELO_AKARI } from './oriental.js';

const PI2 = Math.PI / 2, V = (x, y, z) => new THREE.Vector3(x, y, z);

// Cada adorno de pared se dibuja mirando a +z, con la espalda en z = 0; luego se gira y se lleva a su sitio.
// Devuelve { M: piezas mates, G: piezas que brillan, luz?: [altura, color, radio, fuerza], ancho: la mitad, fondo }
export const PARED = {
  ...MUEBLES, ...PARED_AKARI,
  barca(R) {
    const c = R.pick([0x4c7a9c, 0xb8503c, 0xe0c890]), M = [caja(3, .1, .12, 0, .78, .8, 0x6a4a34), tubo(.045, .045, 2.7, 1.1, 1.3, .3, 0x8a6a48, 0, 6, 0, .16), caja(.34, .6, .06, 1.32, 2.55, .3, 0x8a6a48, 0, 0, 0, .16)];
    for (let i = 0; i < 9; i++) { const u = (i - 4) / 4, w = Math.sqrt(1 - u * u * .92) * .62; M.push(caja(.36, .1, w * 2, u * 1.35, .28, .8, c), caja(.36, .55, .1, u * 1.35, .4 + Math.abs(u) * .12, .8 + w, i % 2 ? c : 0xe8dcc0), caja(.36, .55, .1, u * 1.35, .4 + Math.abs(u) * .12, .8 - w, c)); }
    return { M, G: [], ancho: 1.6, fondo: 1.4 };
  },
  tanques(R) {
    const roto = R() < .3, luz = R.pick([0x6ff0d0, 0x8ad0ff, 0xa8f088]), M = [tubo(.82, .95, .4, 0, .2, .95, 0x3c4858, 0, 12), tubo(.74, .74, .14, 0, .46, .95, 0xb08a50, 0, 12)], G = [];
    if (roto) {
      for (let i = 0; i < 9; i++) { const a = i / 9 * TAU, h = R.r(.3, 1.1); G.push(cono(.17, h, Math.cos(a) * .6, .5 + h / 2, .95 + Math.sin(a) * .6, luz, .28, 4)); }
      for (let i = 0; i < 7; i++) G.push(cono(.09, .22, R.r(-1, 1), .06, R.r(1.9, 2.4), luz, .35, 3, PI2, R() * 6)); M.push(tubo(.5, .6, .07, 0, .56, .95, 0x20343c, 0, 12));
    } else {
      // algo duerme dentro: se ve oscuro contra el cristal
      const s = R.r(.2, .3); G.push(tubo(.62, .62, 1.7, 0, 1.4, .95, luz, .42, 12)); M.push(tubo(.74, .74, .16, 0, 2.32, .95, 0xb08a50, 0, 12), tubo(.46, .7, .3, 0, 2.54, .95, 0x3c4858, 0, 12), bola(s, .3, 1.5, 1.4, 0x1c4048), bola(s * .7, .16, 1.86, 1.42, 0x1c4048), cono(s * .5, s * 1.6, .4, 1.1, 1.36, 0x1c4048, 0, 6, Math.PI));
      for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + .4; M.push(tubo(.045, .045, 1.8, Math.cos(a) * .66, 1.42, .95 + Math.sin(a) * .66, 0xb08a50, 0, 5)); } for (let i = 0; i < 5; i++) G.push(bola(R.r(.03, .07), R.r(-.3, .3), R.r(.8, 2.1), 1.52, 0xffffff, .8));
    }
    return { M, G, luz: [1.3, hex(luz), 4.6, roto ? .6 : 1.3], ancho: 1.05, fondo: 1.8 };
  },
  consolas(R) {
    const c = 0x4a5668, v = R.pick([0x6ff0d0, 0x8ad0ff, 0xffc060]), M = [caja(2.1, .85, .8, 0, .43, .5, c), caja(2.2, .12, .95, 0, .9, .55, 0x7a8698, 0, 0, .2), caja(1.9, 1.15, .22, 0, 1.75, .24, 0x343e50), caja(.12, .3, .12, 0, 1.08, .3, 0x343e50)], G = [caja(1.66, .9, .06, 0, 1.76, .36, v, .4)];
    for (let i = 0; i < 9; i++) G.push(caja(.045, R.r(.1, .6), .04, -.7 + i * .175, 1.6 + R.r(-.05, .1), .4, 0xeafff8, .8)); for (let i = 0; i < 8; i++) G.push(caja(.11, .06, .11, -.8 + i * .23, .92, .84, R.pick([0xff6a5a, 0xffd45a, 0x8af0dc, 0xffffff]), .7));
    return { M, G, luz: [1.7, hex(v), 3.4, .8], ancho: 1.2, fondo: 1.1 };
  },
  archivadores(R) {
    const M = []; for (let i = 0; i < 3; i++) {
      const x = (i - 1) * .82, h = R.r(1.6, 2.3), c = R.pick([0x6a7890, 0x5c6880, 0x788498]); M.push(caja(.78, h, .7, x, h / 2, .4, c));
      for (let k = 0; k < Math.floor(h / .5); k++) { const a = R() < .2 ? .3 : 0; M.push(caja(.68, .4, .1 + a, x, .3 + k * .5, .76 + a / 2, 0x98a4b8), caja(.2, .06, .06, x, .34 + k * .5, .84 + a, 0x2c3444)); if (a) M.push(caja(.5, .12, .2, x, .5 + k * .5, .88, 0xf0ead8)); }
      if (R() < .5) M.push(caja(.5, .14, .4, x, h + .07, .4, 0xe8e0cc, 0, R.r(-.3, .3)));
    }
    for (let i = 0; i < 5; i++) M.push(caja(.3, .03, .38, R.r(-1.2, 1.2), .03, R.r(1.2, 2), 0xf0ead8, 0, R() * 3)); return { M, G: [], ancho: 1.35, fondo: 1 };
  },
  libreria(R) {
    const c = 0x7a5438, M = [caja(2, 2.5, .12, 0, 1.25, .1, 0x5a3c2c), caja(.12, 2.6, .62, -1, 1.3, .32, c), caja(.12, 2.6, .62, 1, 1.3, .32, c)], G = [], L = [0xc8503c, 0x4c7a9c, 0x5a8a4c, 0xe0b050, 0x8a5a9c, 0xe8dcc0];
    for (let k = 0; k < 5; k++) M.push(caja(2, .1, .6, 0, .1 + k * .62, .32, c)); for (let k = 0; k < 4; k++) for (let x = -.84; x < .84;) { const w = R.r(.1, .19), h = R.r(.32, .46); if (R() < .86) M.push(caja(w, h, .34, x + w / 2, .15 + k * .62 + h / 2, .36, R.pick(L), 0, 0, 0, R() < .15 ? .16 : 0)); x += w + .025; }
    G.push(bola(.15, .6, 2.78, .34, 0x8af0dc, .55)); M.push(tubo(.1, .14, .08, .6, 2.62, .34, 0xb08a50)); return { M, G, luz: [2.6, [.5, .95, .85], 2.6, .6], ancho: 1.15, fondo: .8 };
  },
  // El mapa del valle: un camino con ocho chinchetas
  pizarra() {
    const M = [caja(2.5, 1.6, .1, 0, 1.75, .16, 0x7a5438), caja(2.3, 1.4, .06, 0, 1.75, .22, 0x2f5c50), caja(2.3, .08, .22, 0, .96, .28, 0x8a6448)], G = [], P = [[-.95, -.45], [-.6, -.1], [-.75, .35], [-.2, .45], [.05, .02], [.4, -.35], [.8, -.12], [.72, .4]];
    P.forEach(([x, y], i) => { const q = P[i + 1]; if (q) { const a = q[0] - x, b = q[1] - y; for (let k = 1; k < 5; k++) M.push(caja(.07, .05, .04, x + a * k / 5, 1.75 + y + b * k / 5, .26, 0xe8f0e0, 0, 0, 0, Math.atan2(b, a))); } G.push(bola(i ? .075 : .12, x, 1.75 + y, .29, i ? 0xffd45a : 0xff6a5a, i ? .5 : .9)); });
    return { M, G, luz: [1.8, [1, .85, .55], 3, .6], ancho: 1.4, fondo: .6 };
  },
  cristales(R, th) {
    const M = [], G = [], c = [th.m2, th.leaf[1], th.wall[1]]; for (let i = 0; i < 9; i++) { const h = R.r(.6, 2.2) * (1 - Math.abs(i - 4) * .1), x = (i - 4) * .27 + R.r(-.1, .1); (R() < .6 ? G : M).push(col(at(new THREE.CylinderGeometry(.03, R.r(.13, .24), h, 5), x, h * .46, R.r(.4, 1.1), R() * 3, R.r(0, .25), -(i - 4) * .11 + R.r(-.1, .1)), R.pick(c), .38)); }
    return { M, G, luz: [1, hex(th.m2), 4, .9], ancho: 1.3, fondo: 1.2 };
  },
  vagoneta(R, th) {
    const M = [caja(3.4, .06, .12, 0, .07, .7, 0x8a7a80), caja(3.4, .06, .12, 0, .07, 1.35, 0x8a7a80), caja(1.5, .7, .95, .2, .75, 1.02, 0x6a5048), caja(1.62, .12, 1.06, .2, 1.1, 1.02, 0x8c7060)], G = [];
    for (let i = 0; i < 6; i++) M.push(caja(.18, .06, 1.1, -1.4 + i * .56, .03, 1.02, 0x5a3e30)); for (const x of [-.3, .7]) for (const z of [.62, 1.42]) M.push(tubo(.2, .2, .1, x, .25, z, 0x4a4048, 0, 10, PI2));
    for (let i = 0; i < 6; i++) G.push(col(at(new THREE.OctahedronGeometry(R.r(.16, .28)), .2 + R.r(-.5, .5), 1.2 + R() * .15, 1.02 + R.r(-.25, .25), R() * 3), th.m2, .5)); return { M, G, luz: [1.4, hex(th.m2), 3.2, .7], ancho: 1.8, fondo: 1.6 };
  },
  puntales() {
    const c = 0x6a4a38, M = [caja(3.2, .32, .32, 0, 2.9, .5, c), caja(.04, .3, .04, 0, 2.66, .5, 0x2a2028)]; for (const q of [-1, 1]) M.push(caja(.3, 2.8, .3, q * 1.3, 1.4, .5, c), caja(.16, 1, .16, q * .95, 2.45, .5, 0x7a5844, 0, 0, 0, q * -.8));
    return { M, G: [caja(.2, .3, .2, 0, 2.4, .5, 0xffd45a, 1)], luz: [2.2, [1.15, .78, .36], 4.4, 1.1], ancho: 1.6, fondo: .8 };
  },
  estatuas(R, th) {
    const c = th.wall[1], d = th.wall[0], luz = R() < .5, M = [caja(1.3, .5, 1.1, 0, .25, .75, th.wall[2]), caja(1.05, .16, .9, 0, .56, .75, c), tubo(.22, .5, 1.3, 0, 1.25, .75, c, 0, 9), tubo(.34, .3, .3, 0, 1.95, .75, d, 0, 8), caja(.16, .8, .16, .42, 1.6, .95, d, 0, 0, -.7), caja(.16, .7, .16, -.38, 1.45, .85, d, 0, 0, 0, .25)];
    // a algunas se les ha caído la cabeza
    if (R() < .6) M.push(bola(.26, 0, 2.32, .75, c), cono(.34, .5, 0, 2.55, .7, d, 0, 8)); else M.push(bola(.26, .75, .24, 1.55, c));
    return { M, G: luz ? [caja(.2, .26, .2, .42, 1.95, 1.35, 0xffd45a, 1)] : [], luz: luz && [2, [1.15, .78, .36], 3.4, .9], ancho: .9, fondo: 1.3 };
  },
  candelabros() {
    const o = 0xb08a50, M = [tubo(.05, .07, 1.9, 0, .95, .7, o, 0, 6), tubo(.1, .34, .14, 0, .07, .7, o, 0, 9), caja(1, .07, .07, 0, 1.6, .7, o)], G = []; for (const [x, y] of [[-.46, 1.75], [0, 2.05], [.46, 1.75]]) { M.push(tubo(.06, .07, .28, x, y, .7, 0xf0e0c4, 0, 6)); G.push(cono(.05, .2, x, y + .24, .7, 0xffd860, 1, 6)); }
    return { M, G, luz: [2, [1.2, .74, .34], 4.4, 1.2], ancho: .6, fondo: 1 };
  }
};
// Sueltos por el suelo. n: cuántos por cada 100 unidades de superficie; choca: radio de los que estorban
export const SUELO = {
  ...OBJETOS, ...SUELO_AKARI,
  flores: { n: 9, pon(R, th, x, z) { const M = [], G = [], c = R.pick([0xff7a9a, 0xffd45a, 0xffffff, 0xb890ff, 0xff9a5a]); for (let i = 0, n = 2 + R.i(4); i < n; i++) { const a = x + R.r(-.35, .35), b = z + R.r(-.35, .35), h = R.r(.2, .36); M.push(tubo(.014, .018, h, a, h / 2, b, 0x3c7a38, 0, 4)); G.push(col(at(new THREE.OctahedronGeometry(R.r(.07, .11)), a, h, b, R() * 3), c, .22), bola(.03, a, h + .06, b, 0xffe89a, .4)); } return { M, G }; } },
  tocones: { n: 1.3, choca: .4, pon(R, th, x, z) { const h = R.r(.3, .6), M = [tubo(.34, .42, h, x, h / 2, z, 0x6a4a34, 0, 9), tubo(.3, .3, .03, x, h + .01, z, 0xd8b080, 0, 9), tubo(.16, .16, .035, x, h + .015, z, 0xb08858, 0, 9)], G = []; for (let i = 0; i < 3; i++) { const a = R() * TAU, u = x + Math.cos(a) * .55, v = z + Math.sin(a) * .55; M.push(tubo(.03, .04, .18, u, .09, v, 0xf0e4cc, 0, 5)); G.push(cupula(.1, u, .16, v, R.pick([0xe05a48, 0xf0b050]), .25)); } return { M, G }; } },
  conchas: { n: 4, pon(R, th, x, z) { const c = R.pick([0xffc8b0, 0xf0a0a0, 0xfff0d8, 0xc8b0e0]); if (R() < .4) return { M: Array.from({ length: 5 }, (_, i) => { const a = i / 5 * TAU; return cono(.08, .28, x + Math.cos(a) * .12, .04, z + Math.sin(a) * .12, 0xe88a50, 0, 4, PI2, -a + PI2); }), G: [] }; return { M: [cupula(.15, x, 0, z, c), cono(.08, .22, x + .15, .07, z, c, 0, 6, 0, -PI2)], G: [] }; } },
  cables: { n: 2, pon(R, th, x, z) { const P = [V(x, .05, z)]; let a = R() * TAU; for (let i = 0; i < 4; i++) { a += R.r(-.9, .9); P.push(V(P[i].x + Math.cos(a) * .62, .05, P[i].z + Math.sin(a) * .62)); } return { M: [col(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P), 14, .055, 5), R.pick([0x1e2836, 0x2c3a4c, 0x5a3a34]))], G: R() < .5 ? [bola(.07, P[4].x, .08, P[4].z, 0x6ff0d0, .9)] : [] }; } }
};
// Un cartel de madera con dos flechas, uno por sala
function cartel(R, x, z) {
  const M = [tubo(.07, .08, 1.7, x, .85, z, 0x6a4a34, 0, 6)], g = .78, c = Math.cos(g), s = Math.sin(g), T = (l, y, w, h, d, f, q) => caja(w, h, d, x + l * c + f * s, y, z - l * s + f * c, q, 0, g);
  for (const [y, k] of [[1.45, 1], [1.08, -1]]) { M.push(T(k * .2, y, .95, .28, .08, .06, 0x9a7048), T(k * .74, y, .2, .18, .08, .06, 0x9a7048)); for (let i = 0; i < 3; i++) M.push(T(k * .2 - .28 + i * .26, y, R.r(.12, .2), .06, .04, .12, 0xf0dcb8)); } return M;
}

const CLASES = 8, baraja = (R, L) => { const q = [...L]; for (let i = q.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [q[i], q[j]] = [q[j], q[i]]; } return q; };
// k: { R, th, C, stone, wood, glow, mWood, mGlow, coll, techo, aPuerta, edge, inPool, room, props, jefe }, lo que ya tiene construirSala
export function adorna(k) {
  const { R, th, C, room, props } = k; if (!th.adornos?.length) return; const L = th.adornos; const puestos = room.reserva ? [room.reserva] : [], { lim } = room, area = (lim.x1 - lim.x0) * (lim.z1 - lim.z0), azar = () => [R.r(lim.x0, lim.x1), R.r(lim.z0, lim.z1)];
  const libre = (x, z, d) => Math.hypot(x, z) > 5.4 && k.aPuerta(x, z) > d && !k.inPool(x, z, .6) && props.every(p => Math.hypot(p.x - x, p.z - z) > 1.9) && puestos.every(p => Math.hypot(p.x - x, p.z - z) > p.r + 1);
  // nada de lo que se ponga puede cortar el camino a una puerta, ni siquiera a las secretas
  const secretas = room.sala.puertas.filter(p => p.secreta), paso = creaPaso({ lim, suelo: room.suelo, puertas: room.sala.puertas, choques: room.colliders });
  const pared = L.filter(a => Object.hasOwn(PARED, a)), max = pared.length ? k.jefe ? 7 : 5 : 0; let n = 0, bolsa = [];
  for (const t of C.tramos.filter(t => t.atras)) for (let u = t.a + 1.4; u < t.b - 1 && n < max; u += .7) {
    const X = t.eje === 'x', en = off => X ? [t.c + off, u] : [u, t.c + off], [px, pz] = en(1.1); if (!libre(px, pz, 3.4) || !C.dentro(...en(3.4)) || k.techo(...en(0)) < 6 || R() < .3) continue;
    if (!bolsa.length) bolsa = baraja(R, pared); const id = bolsa[bolsa.length - 1], a = PARED[id](R, th), m = new THREE.Matrix4().makeRotationY(X ? PI2 : 0).setPosition(...(X ? [t.c + .5, 0, u] : [u, 0, t.c + .5])), choques = []; for (let q = -a.ancho + .4; q <= a.ancho - .3; q += .8) { const p = V(q, 0, a.fondo * .5).applyMatrix4(m); choques.push({ x: p.x, z: p.z, r: a.fondo * .5 }); } if (u - a.ancho < t.a || u + a.ancho > t.b || props.some(p => Math.hypot(p.x - px, p.z - pz) < a.ancho + .9) || k.aPuerta(px, pz) < a.ancho + 2.3 || secretas.some(p => Math.hypot(p.x - px, p.z - pz) < a.ancho + 1.8) || !paso.cabe(choques)) { if (R() < .4) bolsa.pop(); continue; } bolsa.pop();
    for (const g of a.M) k.mWood.push(g.applyMatrix4(m)); for (const g of a.G) k.mGlow.push(g.applyMatrix4(m));
    if (a.luz) { const [y, c, r, i] = a.luz; room.lights.push({ p: V(0, y, a.fondo + .3).applyMatrix4(m), c, r, i, base: i, fl: R() * 9, slow: 1 }); }
    for (const c of choques) k.coll(c.x, c.z, c.r); puestos.push({ x: px, z: pz, r: a.ancho + .6 }); n++; u += a.ancho * 2;
  }
  // cada sala saca unos cuantos de la lista, así dos del mismo ambiente no salen iguales. Los que estorban van pegados al borde y con tope, para no cerrar el paso
  let estorban = 0; const tope = 3 + Math.round(area / 45);
  for (const id of baraja(R, [...new Set(L)].filter(a => Object.hasOwn(SUELO, a))).slice(0, CLASES)) { const S = SUELO[id], cuantos = Math.max(R() < S.n * area / 100 ? 1 : 0, Math.round(area * S.n / 100)); for (let i = 0, q = 0; i < cuantos * 4 && q < cuantos; i++) { const [x, z] = azar(), d = k.edge(x, z); if (S.choca && estorban >= tope) break; if (!C.dentro(x, z) || d > -.7 || S.choca && (d > -.45 - S.choca || d < -2.2) || !libre(x, z, S.choca ? 3.4 : 1.8) || S.choca && !paso.cabe([{ x, z, r: S.choca }])) continue; const a = S.pon(R, th, x, z); k.wood.push(...a.M); k.glow.push(...a.G); q++; if (S.choca) { k.coll(x, z, S.choca); puestos.push({ x, z, r: .9 }); estorban++; } } }
  if (L.includes('cartel')) for (let i = 0; i < 40; i++) { const [x, z] = azar(), d = k.edge(x, z); if (!C.dentro(x, z) || d > -1 || d < -2.4 || !libre(x, z, 3) || !paso.cabe([{ x, z, r: .22 }])) continue; k.wood.push(...cartel(R, x, z)); k.coll(x, z, .22); break; }
  if (L.includes('vallas')) for (const t of C.tramos.filter(t => !t.atras)) { const X = t.eje === 'x', c = 0xb08a60; for (let u = t.a + 1; u < t.b - 1; u += 1.5) { const [x, z] = X ? [t.c - .85, u] : [u, t.c - .85], ry = X ? PI2 : 0; if (k.aPuerta(x, z) < 3 || k.edge(x, z) > -.3 || R() < .3) continue; k.wood.push(caja(.13, .8, .13, x, .4, z, 0x9a7450), caja(1.5, .1, .07, x, .62, z, c, 0, ry, 0, R.r(-.04, .04)), caja(1.5, .1, .07, x, .34, z, c, 0, ry, 0, R.r(-.04, .04))); } }
}

// ---------- figuras de los encuentros que no son una persona: M, lo quieto; V, lo que se mueve, a la altura y
const FIGURAS = {
  huevo: () => ({ M: [tubo(.62, .8, .3, 0, .15, 0, 0x8a5c40, 0, 12), tubo(.68, .6, .16, 0, .34, 0, 0xc8503c, 0, 12), tubo(.5, .66, .12, 0, .46, 0, 0xe0705a, 0, 12)], V: [col(at(new THREE.SphereGeometry(.42, 12, 10).scale(1, 1.25, 1), 0, .52, 0), 0xfff0d0, .2), ...[[.2, .7, .32], [-.24, .5, .32], [.05, .95, .2], [.3, .36, .22]].map(([x, y, z]) => bola(.09, x, y, z, 0xff9a6a, .3))], y: .42, late: 1 }),
  pozo: () => ({ M: [...Array.from({ length: 12 }, (_, i) => { const a = i / 12 * TAU; return caja(.56, .62, .36, Math.cos(a) * 1.05, .31, Math.sin(a) * 1.05, i % 2 ? 0x6a6480 : 0x7c7692, 0, -a + PI2); }), tubo(1, 1, .3, 0, .22, 0, 0x0a0818, 0, 16), caja(.16, 1.9, .16, -1.1, .95, 0, 0x5a4034), caja(.16, 1.9, .16, 1.1, .95, 0, 0x5a4034), caja(2.6, .16, .2, 0, 1.95, 0, 0x6c4c3c)], V: [bola(.1, -.25, .4, .1, 0x8ab0ff, 1), bola(.1, .2, .4, .1, 0x8ab0ff, 1)], y: 0, late: 1 }),
  estatua: () => ({ M: [caja(1.7, .4, 1.5, 0, .2, 0, 0x6e6478), tubo(.72, .9, 1.7, 0, 1.2, 0, 0x90849a, 0, 9), bola(.78, 0, 2.2, 0, 0xa094aa), caja(1.1, .5, .5, 0, 1.75, .55, 0x1a0c18), caja(.2, .24, .16, -.32, 2.42, .66, 0x1a0c18), caja(.2, .24, .16, .32, 2.42, .66, 0x1a0c18), ...[-.4, -.13, .13, .4].map(x => cono(.1, .22, x, 1.94, .78, 0xe8dcc8, 0, 4, Math.PI)), ...[-.27, 0, .27].map(x => cono(.1, .22, x, 1.58, .78, 0xe8dcc8, 0, 4))], V: [bola(.07, -.32, 2.42, .74, 0xff7a4a, 1), bola(.07, .32, 2.42, .74, 0xff7a4a, 1)], y: 0 }),
  campana: () => ({ M: [tubo(.7, .85, .16, 0, .08, 0, 0x6e6478, 0, 10)], V: [tubo(.26, .62, .9, 0, 0, 0, 0xc89a48, .12, 12), bola(.28, 0, .45, 0, 0xd8aa58, .12), tubo(.66, .66, .1, 0, -.45, 0, 0xe8c070, .15, 12), bola(.14, 0, -.55, 0, 0x6a4a30), caja(.05, .8, .06, .3, -.05, .5, 0x2a1810, 0, 0, 0, .3)], y: 1.9, gira: 1 }),
  tanque: () => ({ M: [tubo(1.5, 1.7, .4, 0, .2, 0, 0x3c4858, 0, 14), tubo(1.35, 1.35, .16, 0, .46, 0, 0xb08a50, 0, 14), ...Array.from({ length: 5 }, (_, i) => { const a = i / 5 * TAU; return tubo(.08, .08, .5, Math.cos(a) * 1.5, .5, Math.sin(a) * 1.5, 0xb08a50, 0, 6); })], V: [tubo(1.2, 1.2, 3, 0, 1.9, 0, 0x6ff0d0, .4, 14), tubo(1.35, 1.35, .2, 0, 3.4, 0, 0xb08a50, 0, 14), bola(.55, .55, 2.1, .85, 0x1c4048), bola(.4, .3, 2.75, .95, 0x1c4048), ...Array.from({ length: 9 }, (_, i) => bola(.09, .1 + (i % 3) * .3, 1.4 + Math.floor(i / 3) * .3, 1.18, [0xffd45a, 0xff7a9a, 0x8ad0ff, 0xc9ec74, 0xffffff][i % 5], 1))], y: 0 }),
  // La mesa del laboratorio: tres cápsulas, un cuaderno y un frasco
  mesa: () => ({ M: [caja(2.3, .14, 1, 0, .86, 0, 0xa87c54), caja(2.14, .2, .86, 0, .72, 0, 0x8a6448), ...[[-1, -.36], [1, -.36], [-1, .36], [1, .36]].map(([x, z]) => caja(.13, .7, .13, x, .35, z, 0x6a4a34)), ...[-.75, -.25, .25].map(x => tubo(.2, .24, .1, x, .98, .05, 0x4a5668)), caja(.4, .06, .5, .75, .96, .08, 0xc8503c, 0, .2), caja(.36, .03, .46, .75, 1, .08, 0xf4ecd8, 0, .2)], V: [[-.75, 0xff8a4a], [-.25, 0x5ab8ff], [.25, 0x7ad85a]].flatMap(([x, c]) => [bola(.17, x, 1.2, .05, c, .45), tubo(.178, .178, .04, x, 1.2, .05, 0xfff8e8, .3, 12)]), y: 0 }),
  puerta: () => ({ M: [caja(.36, 2.9, .5, -.95, 1.45, 0, 0x6e5a80), caja(.36, 2.9, .5, .95, 1.45, 0, 0x6e5a80), caja(2.5, .4, .56, 0, 3, 0, 0x7e6a90), caja(1.56, 2.7, .2, 0, 1.4, 0, 0x5a2c44), bola(.09, .55, 1.2, .16, 0xffd45a, .3), bola(.22, -.38, 2.1, .08, 0xfff4e0), bola(.22, .38, 2.1, .08, 0xfff4e0), caja(.42, .07, .08, 0, 1.62, .13, 0x2a1020)], V: [bola(.1, -.38, 2.1, .26, 0x4a8aff, .8), bola(.1, .38, 2.1, .26, 0xff8a3c, .8)], y: 0 })
};
export const hayFigura = id => Object.hasOwn(FIGURAS, id);
export function figura(id) {
  const F = FIGURAS[id](), g = new THREE.Group(), v = new THREE.Mesh(merge(F.V), mat({}, 1)); v.position.y = F.y; g.add(new THREE.Mesh(merge(F.M), mat({}, 0)), v);
  return { g, v, tick(t) { if (F.late) { const k = 1 + Math.max(0, Math.sin(t * 5.2) * Math.sin(t * 1.3)) * .07; v.scale.set(k, 2 - k, k); } if (F.gira) { v.rotation.z = Math.sin(t * 1.4) * .13; v.position.y = F.y + Math.sin(t * 1.1) * .06; } } };
}
// Una estela con algo escrito
export function estela(color) {
  const c = 0x6a6078, n = parseInt(color.slice(1), 16), g = new THREE.Group(); g.add(new THREE.Mesh(merge([caja(.95, .24, .6, 0, .12, 0, 0x564c66), caja(.72, 1.2, .26, 0, .82, 0, c), tubo(.36, .36, .26, 0, 1.42, 0, c, 0, 12, PI2)]), mat({}, 0)), new THREE.Mesh(merge([[1.42, .3], [1.18, .44], [.98, .4], [.78, .46], [.58, .28]].map(([y, w]) => caja(w, .06, .04, 0, y, .15, n, .7))), mat({}, 1))); return g;
}
