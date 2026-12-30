// OJO, DESTRIPA: las salas de los lugares legendarios de Akari. Aquí solo se dibujan y se mueven sus piezas; las reglas, en roguelike/lugares.js; qué pasa, en roguelike/parajes.js.
// Todo va girado para verse recto en pantalla, como en santuarios.js: u, a la derecha; v, hacia el fondo.
import * as THREE from '../vendor/three.module.min.js';
import { rng, TAU, hex } from '../nucleo/util.js';
import { merge } from './world.js';
import { caja, tubo, bola, cono } from './muebles.js';
import { arco, aro, lisa, tono, copa, farolPapel, tejadoCurvo } from './oriental.js';
import { base, deUV } from './santuarios.js';
import { LUGARES, PISOS, HORAS, BIEN, isla, RED, sentido, nuevoMar } from '../roguelike/lugares.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), PI2 = Math.PI / 2, LADO = 11, ORO = 0xe8b040, NEGRO = 0x2c2430, ROJO = 0xc83c34, MADERA = 0x6a4434;
// Una sala de un lugar, sin puertas y muy lejos del piso: se llega y se sale con un fundido. La última de cada uno, menos en la torre, es donde se pelea
export const salaLugar = (id, i, semilla) => { const Q = LUGARES[id]; return { id: `origen_${id}_${i}`, tipo: 'lugar', lugar: id, piso: i, ultima: i === Q.salas.length - 1, paso: 0, nombre: Q.nombre, tema: Q.salas[i], filas: Array(LADO).fill('#'.repeat(LADO)), ci: 5, cj: 5, puertas: [], props: [], oculta: true, sinVasijas: true, sinAdornos: true, prof: 1, orden: 960 + i, semilla: (semilla % 1e6) + 97 * i + id.length * 13, x: 400 + i * 70, z: 640, w: LADO, h: LADO, rejilla: { x: 300 + i * 20, y: 240 } }; };
export const salaSombra = semilla => ({ ...salaLugar('torre', 0, semilla), id: 'origen_sombra', tipo: 'sombra', lugar: null, ultima: true, nombre: 'Una sala sin luz', tema: 'laboratorio.camara' });

// ---------- la entrada en una sala del piso: un arco con luz dentro
export function portal(r, p, id) {
  const G = new THREE.Group(), Q = LUGARES[id], c = parseInt(Q.color.slice(1), 16); G.rotation.y = Math.PI / 4; G.position.copy(p); r.group.add(G);
  const pon = (L, q = 0) => { const m = new THREE.Mesh(merge(L), r.env.mat({}, q)); m.frustumCulled = false; G.add(m); return m; }, M = [caja(2.9, .16, 1.5, 0, .08, 0, 0x8c8494), caja(2.3, .1, 1, 0, .2, 0, 0xa8a0b0), ...arco(1.8, 2.5, 0, 0, id === 'torre' ? 0x3a2c34 : id === 'pagoda' ? ORO : ROJO)];
  if (id === 'torre') for (const q of [-1, 1]) M.push(cono(.2, .6, q * 1.25, .3, .4, 0x2a2028), caja(.2, .9, .2, q * 1.3, .4, -.3, 0x2a2028, 0, 0, 0, q * .4));
  pon(M); const luz = pon([caja(1.5, 1.9, .06, 0, 1.2, 0, c, .75), caja(1.1, 1.5, .1, 0, 1.1, 0, 0xffffff, .5)], 1); const a = deUV(-.95, 0), b = deUV(.95, 0); for (const q of [a, b]) r.colliders.push({ x: p.x + q.x, z: p.z + q.z, r: .28 });
  r.lights.push({ p: p.clone().setY(1.5), c: hex(c), r: 4.6, i: 1.3, base: 1.3, fl: 2, slow: 1 }); return { G, quita() { luz.visible = false; } };
}

// ---------- la pagoda: un piso por melodía
const CINTAS = [0xe0483c, 0x4a8ae8, 0x58c070, 0xf0f0f0, 0xb070e0];
export const LUCES = CINTAS.map(c => hex(c).map(v => v * 1.5));
export function pagoda(r, s) {
  const n = PISOS[s.piso].campanas, notas = PISOS[s.piso].notas, S = base(r, [[-5.8, -5.4, 5.8, 5]], [0, -4.4]), R = rng(s.semilla + 3), F = [], M = [], G = [], k = 1 - s.piso * .06;
  for (let i = 0; i < 17; i++) for (let j = 0; j < 6; j++) { const a = Math.max(-5.95, -6.8 + j * 2.4 + (i % 2) * 1.1), b = Math.min(5.95, -4.44 + j * 2.4 + (i % 2) * 1.1); if (b - a > .1) F.push(caja(b - a, .08, .58, (a + b) / 2, .02, 5.2 - i * .62, R.pick([0x9c6a44, 0xa8744c, 0x8e5e3c]))); } S.malla(F);
  M.push(caja(12.4, .5, .3, 0, .2, 5.6, 0x7a4a34)); for (const q of [-1, 1]) M.push(caja(.3, .5, 11, q * 6.1, .2, .2, 0x7a4a34));
  // El fondo: postes, papel iluminado y un alero. Por la izquierda y la derecha solo barandilla, para que se vea
  for (let i = 0; i <= 6; i++) M.push(caja(.24, 3.4 * k, .24, -5.7 + i * 1.9, 1.7 * k, -5.35, ROJO)); for (let i = 0; i < 6; i++) { const u = -4.75 + i * 1.9; M.push(caja(1.7, .5, .12, u, .25, -5.4, 0x8a5638)); G.push(caja(1.62, 2.2 * k, .06, u, .5 + 1.1 * k, -5.42, 0xffe8b0, .42)); for (const y of [.9, 1.6, 2.3]) M.push(caja(1.66, .05, .1, u, y * k + .2, -5.38, MADERA)); for (const x of [-.4, .4]) M.push(caja(.05, 2.2 * k, .1, u + x, .5 + 1.1 * k, -5.38, MADERA)); }
  M.push(caja(12.4, .22, .5, 0, 3.4 * k, -5.35, 0x9c2c30), caja(13, .16, 1, 0, 3.6 * k, -5.3, 0x3c5a7c)); for (const q of [-1, 1]) { M.push(cono(.12, .4, q * 6.4, 3.85 * k, -5, ORO)); for (let i = 0; i < 6; i++) M.push(caja(.12, .9, .12, q * 5.95, .5, 4.6 - i * 1.9, ROJO)); M.push(caja(.1, .1, 10, q * 5.95, .9, 0, ROJO)); }
  // El gong del centro: repite la melodía
  M.push(...arco(1.3, 1.7, 0, 2.1, 0x8a5638, .1)); G.push(tubo(.46, .46, .1, 0, .95, 2.1, ORO, .3, 16, PI2), tubo(.16, .16, .14, 0, .95, 2.1, 0xffe89a, .6, 10, PI2)); S.gong = deUV(0, -2.1); r.colliders.push(...[-.65, .65].map(u => { const p = deUV(u, -2.1); return { x: p.x, z: p.z, r: .2 }; }));
  // Las campanas, en arco. Cada una con su color y con tantas borlas como su número, para quien no distinga los colores
  S.campanas = Array.from({ length: n }, (_, i) => {
    const a = Math.PI * (1 - (i + .5) / n), u = Math.cos(a) * 4.3, v = Math.sin(a) * 2.5 - .2, c = CINTAS[i], B = [caja(.12, 2.3, .12, u - .62, 1.15, -v, MADERA), caja(.12, 2.3, .12, u + .62, 1.15, -v, MADERA), caja(1.7, .14, .2, u, 2.3, -v, 0x9c2c30), caja(1.5, .06, .9, u, .06, -v, tono(c, .55))]; for (let q = 0; q <= i; q++) B.push(caja(.09, .3, .05, u + (q - i / 2) * .2, 2.08, -v + .14, c, .25)); S.malla(B);
    const g = new THREE.Group(); g.position.set(u, 2.2, -v); S.G.add(g); S.malla([tubo(.22, .46, .85, 0, -.72, 0, ORO, .08, 12), tubo(.5, .5, .1, 0, -1.14, 0, tono(ORO, .8), 0, 12), bola(.23, 0, -.3, 0, ORO, .08), tubo(.03, .03, .3, 0, -.1, 0, NEGRO), aro(.36, .04, 0, -.72, 0, c, .5, 0, PI2)], 1, {}, g); const on = S.malla([tubo(.24, .48, .86, 0, -.72, 0, c, 1, 12), bola(.12, 0, -1.26, 0, 0xffffff, 1)], 1, {}, g); on.visible = false;
    const p = deUV(u, v); for (const q of [-.62, .62]) { const w = deUV(u + q, v); r.colliders.push({ x: w.x, z: w.z, r: .2 }); } const l = { p: deUV(u, v, 1.4), c: LUCES[i], r: 3.4, i: 0, base: 0, fl: i, slow: 1 }; r.lights.push(l); return { p, g, on, l, k: 0 };
  });
  // Los fuegos: uno por nota
  S.fuegos = Array.from({ length: notas }, (_, i) => { const u = (i - (notas - 1) / 2) * 1.5, v = -5; S.malla([tubo(.12, .22, .5, u, .3, -v, 0x4a3a48), tubo(.34, .2, .22, u, .62, -v, 0x6a5a68, 0, 9)]); const w = deUV(u, v); r.colliders.push({ x: w.x, z: w.z, r: .32 }); return { p: deUV(u, v, .75), l: S.luz(u, v, 1.5, [1.5, .8, .3], 3, 0) }; });
  // La escalera: baja del techo por la derecha
  const E = []; for (let i = 0; i < 7; i++) E.push(caja(.7, .12, 1.3, 3.1 + i * .42, .2 + i * .36, -1.2 + 3.6, 0xb07a4c)); for (const z of [1.72, 3.08]) E.push(caja(3.9, .1, .1, 4.4, 1.6, z, ROJO, 0, 0, 0, .71)); S.escalera = S.malla(E); S.escalera.position.y = 9; S.sube = deUV(3, -2.4);
  S.malla(M); S.malla(G, 1); S.sale = S.cuerda(-5, -3.7); S.luz(-4, 1, 3, [1.1, .85, .5], 6, .7); S.luz(4, 1, 3, [1.1, .85, .5], 6, .7); S.luz(0, -3.4, 2.6, [1, .8, .6], 5, .6); let e = 0; S.abierta = false;
  S.tick = (dt, van) => { S.campanas.forEach(q => { q.k = Math.max(0, q.k - dt * 1.7); q.on.visible = q.k > .25; q.l.base = q.k > .25 ? 2 : 0; q.g.rotation.x = Math.sin(q.k * 16) * q.k * .5; }); S.fuegos.forEach((q, i) => { q.l.base = i < van ? 1.4 : 0; }); e += ((S.abierta ? 1 : 0) - e) * Math.min(1, dt * 3); S.escalera.position.y = 9 * (1 - e); }; return S;
}

// ---------- las cuevas: rocas, corrientes y caracolas
export const ROCA = 1.15, COLOR = { f: 0xe8f8ff, a: 0xff8a6a, b: 0xffd84a };
const AGUA = ancho => { const m = new THREE.PlaneGeometry(ancho, ancho); m.rotateX(-PI2); const n = m.attributes.position.count; m.setAttribute('acol', new THREE.BufferAttribute(new Float32Array(n * 4).fill(1), 4)); return m; };
export function remolino(r, s, P) {
  const suelo = Array.from({ length: 12 }, (_, i) => { const [u, v] = isla(i); return [u - ROCA, v - (i === RED.inicio ? 1.8 : ROCA), u + ROCA, v + ROCA]; }).filter((_, i) => i !== RED.meta), [iu, iv] = isla(RED.inicio), S = base(r, suelo, [iu, iv - .5]), R = rng(s.semilla + 5), M = [], G = [];
  const mar = new THREE.Mesh(AGUA(LADO * 2 - 2), r.env.mat({ WATER: 1 }, 1)); mar.position.set(.8, .06, .8); mar.frustumCulled = false; r.group.add(mar);
  suelo.forEach(([a, b, c, d]) => { const u = (a + c) / 2, v = (b + d) / 2; M.push(caja(c - a + .2, .3, d - b + .2, u, .02, -v, 0x3c5068)); for (let i = 0; i < 4; i++) { const w = (c - a) / 2, h = (d - b) / 2, x = a + (i % 2 + .5) * w, y = b + ((i >> 1) + .5) * h; M.push(caja(w - .04, .16, h - .04, x, .12, -y, R.pick([0x8aa0b0, 0x7c94a6, 0x96aab8]), 0, R.r(-.04, .04))); } if (R() < .6) M.push(cono(.12, .4, a + .1, .3, -b - .1, 0x6a8094, 0, 5)); });
  for (let i = 0; i < 60; i++) { const u = R.r(-10, 10), v = R.r(-10, 10); if (Math.abs(u) + Math.abs(v) > 13 || Math.abs(u) < 7.4 && v > -7.6 && v < 4) continue; const k = R.r(.3, 1); M.push(caja(k * 1.3, k * 1.2, k * 1.1, u, k * .4, -v, R.pick([0x34485c, 0x40566c]), 0, R.r(0, 3), R.r(-.2, .2))); if (R() < .3) G.push(cono(.1, .5 * k + .2, u + .3, k + .3, -v, 0x7ae8f0, .7, 5)); }
  S.malla(M, 0, { STONE: 1 }); S.malla(G, 1);
  // Cada corriente lleva flechas de espuma que corren hacia donde empuja
  S.corrientes = P.corrientes.map(q => { const c = COLOR[q[2]], L = Array.from({ length: 3 }, () => S.malla([-1, 1].flatMap(d => [lisa(.62, .07, .2, 0, 0, d * .2, c, .32, d * .75), lisa(.3, .05, .1, -.3, 0, d * .36, 0xffffff, .2, d * .75)]), 1)); return { q, L }; });
  S.caracolas = Object.fromEntries(['a', 'b'].map(k => { const [u, v] = isla(P.caracolas[k]), c = COLOR[k], g = new THREE.Group(); g.position.set(u + .55, .25, -(v + .55)); S.G.add(g); S.malla([cono(.34, .75, 0, .4, 0, c, .3, 9, 0, .5), ...[0, 1, 2, 3].map(i => aro(.33 - i * .075, .055, i * .07, .16 + i * .17, 0, tono(c, .8), .3, 0, PI2)), bola(.13, -.2, .12, .16, 0xfff0e0, .5)], 1, {}, g); const p = deUV(u + .55, v + .55); S.luz(u + .55, v + .55, 1, hex(c).map(x => x * 1.3), 2.4, .8); return [k, { g, p, t: 0 }]; }));
  // El remolino del fondo: baja a la cámara
  { const [u, v] = isla(RED.meta), g = new THREE.Group(); g.position.set(u, .14, -v); S.G.add(g); S.malla([0, 1, 2, 3].map(i => aro(1.35 - i * .32, .09, 0, -i * .02, 0, i % 2 ? 0xffffff : 0x8ae8ff, .5, 0, PI2, TAU * .82, i * 1.7)), 1, {}, g); S.vortice = g; S.fin = deUV(u, v); S.luz(u, v, 1.2, [.5, 1.2, 1.6], 4, 1.6); }
  S.sale = S.cuerda(iu - .85, iv - 1.4, .15); for (const [u, v] of [[-4, -3], [4, -3], [-4, 2], [4, 2]]) S.luz(u, v, 2.6, [.45, .8, 1.1], 5.5, .8);
  S.tick = (dt, t, e) => { S.corrientes.forEach(({ q, L }) => { const [de, a] = sentido(q, e), [u0, v0] = isla(de), [u1, v1] = isla(a), giro = Math.atan2(v1 - v0, u1 - u0); L.forEach((m, i) => { const k = .32 + ((t * .5 + i / 3) % 1) * .36; m.position.set(u0 + (u1 - u0) * k, .17, -(v0 + (v1 - v0) * k)); m.rotation.y = giro; }); }); S.vortice.rotation.y = t * 2.4; for (const q of Object.values(S.caracolas)) { q.t = Math.max(0, q.t - dt * 1.4); q.g.rotation.y = q.t * q.t * 9; } }; S.tick(0, 0, nuevoMar()); return S;
}

// ---------- la torre: tres montones de ceniza bajo un tejado que ya no está
export const BESTIAS = [{ c: 0xffe05a, r: 'electrico', u: -3.2, v: 1.4 }, { c: 0xff7a3c, r: 'fuego', u: 0, v: 2.7 }, { c: 0x6ac8ff, r: 'agua', u: 3.2, v: 1.4 }];
export function torre(r, s) {
  const S = base(r, [[-5.6, -5.4, 5.6, 5]], [0, -4.4]), R = rng(s.semilla + 9), F = [], M = [], G = [];
  for (let v = -5.2; v < 5; v += .62) for (let u = -5; u < 5.6; u += 2) { if (R() < .1) continue; F.push(caja(1.9, .08, .56, u + (Math.round(v / .62) % 2) * .35, .02 + R.r(-.03, .02), -v, R.pick([0x4a3a40, 0x3e3036, 0x56444a]), 0, R.r(-.03, .03))); if (R() < .08) G.push(caja(.5, .03, .06, u, .08, -v, 0xff7a2c, 1, R.r(0, 3))); } S.malla([caja(11.6, .1, 10.6, 0, -.08, .2, 0x140e14)]); S.malla(F);
  for (let i = 0; i <= 6; i++) { const h = R.r(1.2, 3.6); M.push(caja(.3, h, .3, -5.4 + i * 1.8, h / 2, -5.3, 0x2c2228, 0, R.r(-.1, .1), 0, R.r(-.06, .06))); if (R() < .6) G.push(caja(.2, .08, .2, -5.4 + i * 1.8, h, -5.3, 0xff8a3c, .9)); } for (let i = 0; i < 5; i++) { const q = i % 2 ? 1 : -1, h = R.r(.5, 1.6); M.push(caja(.26, h, .26, q * 5.7, h / 2, -3.6 + i * 1.7, 0x2c2228, 0, 0, 0, R.r(-.15, .15))); }
  for (const [u, v, l, a, b] of [[-3.4, 4, 4.4, .5, .28], [3.8, 3.6, 4, -.7, -.35], [-4.6, -1.4, 3, 1.3, .1], [4.7, -2, 2.8, 1.8, .12]]) { M.push(caja(l, .3, .32, u, .5, -v, 0x342830, 0, a, 0, b)); G.push(caja(l * .4, .05, .34, u + .2, .66, -v, 0xff6a2c, .7, a, 0, b)); } // vigas caídas
  for (let i = 0; i < 24; i++) { const u = R.r(-5.3, 5.3), v = R.r(-4, 4.7); if (BESTIAS.some(q => Math.hypot(q.u - u, q.v - v) < 1.3)) continue; M.push(caja(R.r(.15, .5), R.r(.06, .2), R.r(.1, .3), u, .1, -v, R.pick([0x241c22, 0x5a4c54]), 0, R.r(0, 3))); }
  S.montones = BESTIAS.map((q, i) => { const g = new THREE.Group(); g.position.set(q.u, 0, -q.v); S.G.add(g); S.malla([cono(.95, .5, 0, .25, 0, 0x6e6670, 0, 11), cono(.6, .42, .3, .2, .3, 0x5e5660, 0, 9), cono(.5, .3, -.4, .15, .25, 0x7c747e, 0, 9)], 0, {}, g); const on = S.malla([...Array.from({ length: 7 }, (_, k) => bola(.07 + (k % 3) * .03, Math.cos(k * 2.4) * .5, .28 + (k % 2) * .12, Math.sin(k * 2.4) * .45, q.c, 1)), cono(.3, .3, 0, .5, 0, q.c, .7, 7)], 1, {}, g); on.visible = false; return { p: deUV(q.u, q.v), g, on, l: S.luz(q.u, q.v, 1, hex(q.c).map(x => x * 1.3), 3, .25), i }; });
  S.malla(M); S.malla(G, 1); S.sale = S.cuerda(-5, -3.7); S.luz(-3, 4, 2, [1.4, .6, .25], 5, .8); S.luz(4, 3, 2, [1.4, .6, .25], 5, .7); S.luz(0, -2, 3.4, [.5, .55, .95], 8, .9);
  S.tick = () => { for (const m of S.montones) m.l.base = m.on.visible ? 1.6 : .25; }; return S;
}

// ---------- el santuario: cuatro faroles que giran
export const TINTA = [0xff9ac0, 0xffd84a, 0xff7a3c, 0x8aa8ff];
// El dibujo de cada momento, de pie y mirando a quien juega: sol que sale, sol entero, sol que se pone y luna
const momento = (h, k, x, y, z, e = 1) => { const c = TINTA[h], D = (r, dx = 0, dy = 0, q = c) => tubo(r * k, r * k, .05, x + dx * k, y + dy * k, z, q, e, 14, PI2); if (h === 1) return [D(.26), ...Array.from({ length: 8 }, (_, i) => { const a = i / 8 * TAU; return caja(.05 * k, .17 * k, .05, x + Math.cos(a) * .42 * k, y + Math.sin(a) * .42 * k, z, c, e, 0, 0, a - PI2); })]; if (h === 3) return [D(.32), tubo(.27 * k, .27 * k, .08, x + .15 * k, y + .09 * k, z + .01, 0x1c1a34, 0, 14, PI2), bola(.04 * k, x + .22 * k, y + .2 * k, z + .06, 0xffffff, e)]; const s = h ? -1 : 1; return [D(.24, 0, .03), caja(.9 * k, .34 * k, .07, x, y - .2 * k, z + .01, 0x2c2836), caja(.86 * k, .05 * k, .08, x, y - .02 * k, z + .02, c, e), cono(.12 * k, .16 * k, x, y - .2 * k, z + .08, c, e, 3, s > 0 ? 0 : Math.PI)]; };
export function santuario(r, s) {
  const S = base(r, [[-5.8, -5.4, 5.8, 5]], [0, -4.4]), R = rng(s.semilla + 11), F = [], M = [], G = [], H = [], hojas = [0x5cb048, 0x94d868, 0x2f7a3c, 0xc0e080];
  for (let i = 0; i < 90; i++) { const u = R.r(-5.8, 5.8), v = R.r(-5.4, 5); F.push(caja(R.r(.6, 1.4), .05, R.r(.5, 1), u, .02 + R() * .01, -v, R.pick([0x7c7a68, 0x86846e, 0x6c7460, 0x74705e]), 0, R.r(0, 3))); } S.malla([caja(12.6, .06, 11.4, 0, -.01, .2, 0x565c48)]); S.malla(F);
  M.push(tubo(2.1, 2.2, .1, 0, .05, .2, 0x9a9688, 0, 24), tubo(1.5, 1.5, .12, 0, .07, .2, 0xb0ac9c, 0, 24)); G.push(aro(1.8, .04, 0, .12, .2, 0xc8ff8a, .7, 0, PI2)); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; G.push(caja(.08, .03, i % 3 ? .18 : .36, Math.cos(a) * 1.3, .15, .2 + Math.sin(a) * 1.3, 0xc8ff8a, .6, PI2 - a)); }
  M.push(...arco(3, 3.2, 0, -4.4, 0x5a7a4c, .17), caja(2.2, .5, 1.1, 0, .25, -5, 0x8a867a), caja(1.5, .7, .8, 0, .8, -5, 0x6a5a44), ...tejadoCurvo(2.4, 1.5, 1.2, .6, 0, -5, 0x3c6a4c, .4));
  for (let i = 0; i < 46; i++) { const lado = i % 3, u = lado ? (lado === 1 ? -1 : 1) * R.r(6, 7.6) : R.r(-7, 7), v = lado ? R.r(-5, 6) : R.r(5.4, 7), h = R.r(3, 5.4) * (v < -1 ? .5 : 1); M.push(tubo(.07, .1, h, u, h / 2, -v, R.pick([0x7aa44c, 0x6a943c, 0x8ab85c]), 0, 6, 0, R.r(-.05, .05))); H.push(cono(.36, .9, u, h, -v, R.pick(hojas), 0, 5), cono(.3, .7, u + R.r(-.4, .4), h - .6, -v + .2, R.pick(hojas), 0, 5)); }
  const SITIOS = [[-3.9, 0], [-1.7, 2.6], [1.7, 2.6], [3.9, 0]];
  S.faroles = SITIOS.map(([u, v], i) => { const g = new THREE.Group(); g.position.set(u, 0, -v); S.G.add(g); S.malla([caja(1.3, .34, 1.1, 0, .17, 0, 0x8a867a), caja(1.1, .3, .06, 0, .18, .56, 0x2c2836), tubo(.13, .18, .9, 0, .75, 0, 0x7c786c), caja(1.2, .14, .9, 0, 1.22, 0, 0x8a867a), ...tejadoCurvo(1.7, 1.3, 2.32, .4, 0, 0, 0x4a6a4c, .3)], 0, {}, g); S.malla(momento(BIEN[i], .34, 0, .2, .61, .8), 1, {}, g); // en la peana, la hora que le toca
    const caras = HORAS.map((_, h) => { const m = S.malla([caja(.92, .92, .5, 0, 1.76, 0, 0xfff0c8, .35), ...momento(h, 1, 0, 1.76, .3)], 1, {}, g); m.visible = false; return m; }), w = deUV(u, v); r.colliders.push({ x: w.x, z: w.z, r: .62 }); return { p: w, g, caras, h: 0, k: 0, l: S.luz(u, v, 1.7, [1, 1, 1], 3.2, 1.1) }; });
  // Una soga une cada farol con el siguiente: el que arrastra
  SITIOS.forEach(([u, v], i) => { const [a, b] = SITIOS[(i + 1) % 4], l = Math.hypot(a - u, b - v); if (i === 3) { for (const [x, y, w, d] of [[-3.9, -1.55, .07, 1.9], [3.9, -1.55, .07, 1.9], [0, -2.5, 7.85, .07]]) G.push(caja(w, .03, d, x, .07, -y, 0xd8e8a0, .3)); } else G.push(caja(l - 1.4, .03, .07, (u + a) / 2, .07, -(v + b) / 2, 0xd8e8a0, .3, Math.atan2(b - v, a - u))); });
  S.malla(M); S.malla(G, 1); S.malla(H, 0, {}); S.sale = S.cuerda(-5, -3.7); S.luz(0, 0, 3, [.9, .95, .75], 7, .35); S.luz(0, 4.4, 1.6, [1, 1.1, .7], 4, .8);
  S.tick = (dt, e) => S.faroles.forEach((q, i) => { q.k = Math.max(0, q.k - dt * 2.4); q.g.rotation.y = q.k * q.k * TAU; q.caras.forEach((m, h) => { m.visible = h === e[i]; }); q.l.c = hex(TINTA[e[i]]).map(x => x * 1.3); q.l.base = e[i] === BIEN[i] ? 1.6 : .8; }); return S;
}

// ---------- donde se pelea: el suelo entero, con lo suyo alrededor
export function arena(r, s, id) {
  const S = base(r, null, [0, -4.4]), R = rng(s.semilla + 41), M = [], E = []; S.ave = deUV(2.2, .4); S.alto = .3;
  const anillo = (n, a, b, f) => { for (let i = 0; i < n; i++) { const w = i / n * TAU + R.r(-.08, .08), l = R.r(a, b), u = Math.cos(w) * l, v = Math.sin(w) * l; if (v > -4.4) f(u, v, R.r(.6, 1), i); } };
  if (id === 'pagoda') { M.push(tubo(5.6, 5.7, .06, 0, .02, 0, 0xc89a4c, 0, 32), tubo(5, 5, .07, 0, .03, 0, 0xa8744c, 0, 32)); E.push(aro(5.3, .05, 0, .08, 0, 0xffe08a, .6, 0, PI2), aro(2.4, .04, 0, .08, 0, 0xffe08a, .5, 0, PI2)); anillo(16, 6.2, 6.8, (u, v, k, i) => { if (i % 2) { M.push(tubo(.16, .2, 2.6, u, 1.3, -v, ROJO, 0, 9)); const [a, b] = farolPapel(u, 2, -v + .3, .22, 0xffd06a); M.push(...a); E.push(...b); } else M.push(tubo(.2, .4, .7, u, .9, -v, ORO, 0, 10), tubo(.04, .04, 1, u, 1.6, -v, NEGRO)); }); }
  if (id === 'remolino') { E.push(...[1.6, 3.2, 4.8].map((q, i) => aro(q, .05, 0, .06, 0, 0x8ae8ff, .5, 0, PI2, TAU * .8, i * 1.7))); anillo(26, 6, 7.4, (u, v, k, i) => { M.push(caja(1.1 * k, .8 * k, .9 * k, u, .3 * k, -v, R.pick([0x3c5068, 0x4a6078]), 0, R.r(0, 3), R.r(-.2, .2))); if (i % 2) E.push(...[0, 1, 2].map(q => tubo(.05, .09, .9 * k, u + (q - 1) * .2, .9 * k, -v + .2, R.pick([0xff7a9a, 0xff9a6a, 0xc07ae8]), .4, 6, 0, (q - 1) * .4))); else E.push(bola(.14, u, .9 * k, -v + .3, 0xc8f4ff, .7)); }); }
  if (id === 'santuario') { M.push(tubo(5.4, 5.5, .05, 0, .02, 0, 0x747a62, 0, 28), tubo(3, 3, .06, 0, .03, 0, 0x9a9688, 0, 28)); E.push(aro(2.8, .05, 0, .08, 0, 0xc8ff8a, .7, 0, PI2)); for (let h = 0; h < 4; h++) { const a = h * PI2 + PI2 / 2; E.push(bola(.24, Math.cos(a) * 2.8, .16, Math.sin(a) * 2.8, TINTA[h], .9)); } anillo(30, 6, 7.4, (u, v, k) => { if (v < -1) return; const h = 4 * k; M.push(tubo(.07, .1, h, u, h / 2, -v, R.pick([0x7aa44c, 0x6a943c]), 0, 6)); M.push(cono(.4, .9, u, h, -v, R.pick([0x5cb048, 0x94d868]), 0, 5)); }); M.push(...copa(R, 0, 3, -7, 1.7, [0xf58ab4, 0xffbcd6]), tubo(.2, .34, 2.6, 0, 1.3, -7, 0x5e3c3a)); }
  if (id === 'sombra') { E.push(aro(4.4, .04, 0, .06, 0, 0x8a6ad8, .6, 0, PI2)); anillo(14, 5.8, 6.6, (u, v, k, i) => { M.push(tubo(.08, .12, 2, u, 1, -v, 0x1c1828, 0, 6), caja(.5, .6, .5, u, 2.2, -v, 0x241f34), cono(.45, .3, u, 2.65, -v, 0x1c1828, 0, 4)); if (!(i % 3)) E.push(caja(.3, .4, .52, u, 2.2, -v, 0x8a6ad8, .7)); }); }
  S.malla(M); S.malla(E, 1); const c = { pagoda: [1.4, 1, .45], remolino: [.4, .9, 1.35], santuario: [.95, 1.05, .7], sombra: [.6, .45, 1.1] }[id]; for (const [u, v] of [[-5, 3], [5, 3], [0, -4.6], [0, 1]]) S.luz(u, v, 2.6, c, 6.5, .9); return S;
}
