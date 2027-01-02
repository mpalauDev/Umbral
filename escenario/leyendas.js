// OJO, DESTRIPA: las salas de los legendarios de las islas. Aquí solo se dibujan y se mueven sus piezas; las reglas, en roguelike/leyendas.js; qué pasa, en roguelike/mitos.js y roguelike/diluvio.js.
// Todo va girado para verse recto en pantalla, como en santuarios.js: u, a la derecha; v, hacia el fondo.
import * as THREE from '../vendor/three.module.min.js';
import { rng, TAU } from '../nucleo/util.js';
import { caja, tubo, bola, cono } from './muebles.js';
import { aro, lisa, tono, copa } from './oriental.js';
import { base, deUV } from './santuarios.js';
import { LEYENDAS, TRAMOS, CELDA, ANCHO, tramo, losas } from '../roguelike/leyendas.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), P2 = Math.PI / 2, LADO = 11;
const TEMA = { roja: 'bajamar.playa', azul: 'bajamar.playa', piedra: 'bajamar.ceniza_horno', escarcha: 'bajamar.espejo_cristal', metal: 'bajamar.dinamo_central', deseo: 'bajamar.espejo_cristal', brecha: 'bajamar.ruinas', tierra: 'bajamar.ceniza_horno', mar: 'bajamar.crater_lago', cielo: 'bajamar.viento_cima', losas: 'bajamar.viento_torre', forastera: 'bajamar.ceniza_ladera' };
// Una sala de estas, sin puertas y muy lejos de la isla: se llega y se sale con un fundido. que: cómo es (arena, losas, triangulo, estrellas, brecha, carrera); leyenda: quién espera dentro; n: cuál de ellas
export function salaLeyenda(leyenda, que, semilla, n = 0) {
  const k = { carrera: n, brecha: 3, losas: 4 + n, estrellas: 7, triangulo: 8, arena: 9 + Object.keys(LEYENDAS).indexOf(leyenda) }[que]; // su sitio: cada una en el suyo, que durante la carrera están todas a la vez
  const s = { id: `origen_ley_${que}_${leyenda ?? ''}${n}`, tipo: 'leyenda', leyenda, que, n, paso: 0, nombre: LEYENDAS[leyenda]?.nombre ?? '', tema: que === 'carrera' ? TRAMOS[n].tema : TEMA[que] ?? TEMA[leyenda], filas: Array(LADO).fill('#'.repeat(LADO)), ci: 5, cj: 5, puertas: [], props: [], oculta: true, sinVasijas: true, sinAdornos: true, prof: 1, orden: 970 + n, semilla: (semilla % 1e6) + 97 * n + que.length * 13, x: 400 + k % 5 * 150, z: 820 + Math.floor(k / 5) * 150, w: LADO, h: LADO, rejilla: { x: 300 + k * 60, y: 320 } };
  if (que === 'carrera') { s.filasTramo = tramo(semilla, n); const c = Math.ceil(s.filasTramo.length * CELDA / 2 / Math.SQRT2 / 2) + 2, L = c * 2 + 1; Object.assign(s, { ci: c, cj: c, w: L, h: L, filas: Array.from({ length: L }, (_, j) => Array.from({ length: L }, (_, i) => Math.abs(i - j) <= 5 ? '#' : '.').join('')), nombre: TRAMOS[n].nombre }); }
  return s;
}

// Quita el suelo y los muros de la sala: lo que se dibuja encima queda flotando
function flota(r, S) { for (const c of r.group.children) if (c !== S.G) c.visible = false; for (const l of r.lights) if (!l.deSala) l.base = l.i = 0; }
const gira = (n, a, b, f, R, hueco = true) => { for (let i = 0; i < n; i++) { const w = i / n * TAU + R.r(-.07, .07), l = R.r(a, b), u = Math.cos(w) * l, v = Math.sin(w) * l; if (!hueco || v > -4.6) f(u, v, R.r(.6, 1), i); } };
const LUZ = { roja: [1.4, .8, .7], azul: [.6, .9, 1.4], piedra: [1.3, .8, .45], escarcha: [.6, 1, 1.35], metal: [.9, 1, 1.2], deseo: [1, .9, 1.4], tierra: [1.5, .6, .25], mar: [.3, .7, 1.4], cielo: [.7, 1.3, .9], forastera: [1.3, .5, 1] };
// Los siete puntos de los que duermen tras las paredes
const PUNTOS = { piedra: [[0, 0], [-.5, 0], [.5, 0], [-.25, .5], [.25, .5], [-.25, -.5], [.25, -.5]], escarcha: [[0, 0], [-.5, 0], [.5, 0], [-1, 0], [1, 0], [0, .5], [0, -.5]], metal: [[0, .6], [.52, .3], [.52, -.3], [0, -.6], [-.52, -.3], [-.52, .3], [0, 0]] };
// Donde se pelea. Adornos alrededor y el centro libre
export function arena(r, s, id) {
  const S = base(r, null, [0, -4.4]), R = rng(s.semilla + 41), M = [], E = []; S.ave = deUV(2.2, .4); S.alto = ['roja', 'azul', 'cielo', 'forastera'].includes(id) ? .6 : 0;
  if (id === 'roja' || id === 'azul') { M.push(tubo(5.8, 6, .05, 0, .02, 0, 0xf0dca8, 0, 30)); gira(18, 6.1, 7.2, (u, v, k, i) => { if (i % 3) M.push(caja(.9 * k, .7 * k, .8 * k, u, .25, -v, 0x8a8478, 0, R.r(0, 3), .1)); else { M.push(tubo(.12, .2, 2.6, u, 1.3, -v, 0x7a5638, 0, 7, .1)); for (let q = 0; q < 6; q++) M.push(cono(.26, 1.5, u + Math.cos(q) * .6, 2.6, -v + Math.sin(q) * .6, 0x4c9a4c, 0, 4, Math.sin(q) * 1.1, -Math.cos(q) * 1.1)); } }, R); E.push(aro(3.2, .04, 0, .07, 0, id === 'roja' ? 0xff9a8a : 0x8ac0ff, .6, 0, P2)); }
  if (PUNTOS[id]) {
    const c = { piedra: [0x7c5c48, 0x9a7658, 0xff9a5a], escarcha: [0x7ab8d4, 0xa8dcec, 0xc8f8ff], metal: [0x6c7484, 0x98a2b4, 0xff6a6a] }[id]; M.push(tubo(5.5, 5.7, .06, 0, .02, 0, c[0], 0, 24), tubo(3.4, 3.4, .07, 0, .03, 0, c[1], 0, 24)); E.push(aro(3.5, .05, 0, .09, 0, c[2], .8, 0, P2));
    gira(14, 6, 6.9, (u, v, k, i) => { if (id === 'piedra') M.push(caja(1.1 * k, 2.6 * k, 1 * k, u, 1.1 * k, -v, R.pick([c[0], c[1]]), 0, R.r(0, 3), R.r(-.1, .1))); if (id === 'escarcha') { M.push(cono(.45 * k, 2.8 * k, u, 1.3 * k, -v, c[1], .15, 5, R.r(-.2, .2), R.r(-.2, .2)), cono(.3 * k, 1.6 * k, u + .5, .7 * k, -v + .2, c[0], .1, 5, .2, -.3)); } if (id === 'metal') { M.push(caja(.9, 2.4, .9, u, 1.2, -v, c[0], .05, Math.atan2(u, -v)), caja(1.1, .16, 1.1, u, 2.45, -v, c[1], .05, Math.atan2(u, -v))); if (i % 2) E.push(bola(.1, u * .93, 1.7, -v * .93, c[2], 1)); } }, R);
    for (const [u, v] of PUNTOS[id]) E.push(bola(.17, u * 2.1, .1, -v * 2.1, c[2], .9));
  }
  if (id === 'tierra') { gira(22, 5.9, 7.2, (u, v, k, i) => { M.push(caja(1.2 * k, 1.6 * k, 1.1 * k, u, .6 * k, -v, R.pick([0x4a3430, 0x5c4038]), 0, R.r(0, 3), R.r(-.2, .2))); if (i % 2) E.push(cono(.3, 1.1 * k, u + .3, 1.3 * k, -v, 0xff7a2a, .9, 5)); }, R); for (let k = 0; k < 9; k++) { const a = k / 9 * TAU; E.push(caja(2.6, .05, .14, Math.cos(a) * 3.4, .06, Math.sin(a) * 3.4, 0xff8a3a, 1, -a + R.r(-.5, .5))); } }
  if (id === 'mar') { gira(26, 6, 7.4, (u, v, k, i) => { M.push(caja(1.2 * k, .9 * k, 1 * k, u, .3 * k, -v, R.pick([0x2c4460, 0x3c5878]), 0, R.r(0, 3), R.r(-.2, .2))); E.push(i % 2 ? bola(.18, u, .9 * k, -v + .3, 0xc8f4ff, .7) : cono(.5, 1.7 * k, u, .9 * k, -v, 0x4aa8ff, .5, 6)); }, R); E.push(...[1.6, 3.2, 4.8].map((q, i) => aro(q, .05, 0, .06, 0, 0x6ac0ff, .6, 0, P2, TAU * .8, i * 1.7))); }
  if (id === 'cielo') { M.push(tubo(5.6, 5.9, .08, 0, .02, 0, 0x9a9484, 0, 9), tubo(4.4, 4.4, .1, 0, .03, 0, 0xb4ae9a, 0, 9)); E.push(aro(4.6, .05, 0, .1, 0, 0x8affb0, .8, 0, P2), aro(2, .04, 0, .1, 0, 0x8affb0, .6, 0, P2)); gira(12, 6, 6.8, (u, v, k, i) => { const h = i % 3 ? 1.2 * k : 3.4; M.push(tubo(.3, .36, h, u, h / 2, -v, 0xa8a290, 0, 8)); if (i % 3 === 0) M.push(caja(.9, .2, .9, u, h + .1, -v, 0xc4bea8)); }, R); for (let k = 0; k < 16; k++) { const a = R.r(0, TAU), l = R.r(8, 11); E.push(bola(R.r(.8, 1.6), Math.cos(a) * l, -1.6, Math.sin(a) * l, 0xdce8f4, .35)); } }
  if (id === 'forastera') { gira(20, 5.9, 7.1, (u, v, k, i) => { M.push(caja(1 * k, 1.1 * k, .9 * k, u, .4 * k, -v, R.pick([0x3c3444, 0x4c4054]), 0, R.r(0, 3), R.r(-.3, .3))); if (i % 2) E.push(cono(.16, .9 * k, u + .2, .9 * k, -v, 0xff6ab0, .9, 4)); }, R); E.push(aro(4.6, .05, 0, .07, 0, 0xff8ac8, .8, 0, P2)); }
  S.malla(M); S.malla(E, 1); for (const [u, v] of [[-5, 3], [5, 3], [0, -4.6], [0, 1]]) S.luz(u, v, 2.6, LUZ[id] ?? [1, 1, 1], 6.5, .9); return S;
}

// ---------- la sala de las estrellas: suelo de cristal y cielo por todas partes
export function estrellas(r, s) {
  const S = base(r, [[-3.4, -6.2, 3.4, 5.4]], [0, -5.2]), R = rng(s.semilla + 9), M = [], E = [], C = [];
  for (let i = 0; i < 4; i++) for (let j = 0; j < 7; j++) C.push(caja(1.62, .08, 1.58, -2.52 + i * 1.68, .04, 5.3 - j * 1.66, (i + j) % 2 ? 0x3c3470 : 0x4a4288, .12)); S.malla(C, 0);
  for (const q of [-1, 1]) for (let j = 0; j < 5; j++) { E.push(cono(.18, 1.1 + j % 2 * .5, q * 3.7, .6, 4.6 - j * 2.3, 0xb8a8ff, .8, 5)); M.push(tubo(.22, .3, .2, q * 3.7, .1, 4.6 - j * 2.3, 0x6a60a8, 0, 7)); }
  for (let k = 0; k < 130; k++) { const a = R.r(0, TAU), l = R.r(6.4, 15); E.push(bola(k % 9 ? R.r(.03, .08) : .15, Math.cos(a) * l, R.r(-5, 1.2), Math.sin(a) * l, R.pick([0xffffff, 0xffe8a8, 0xb8d0ff, 0xffc0e8]), 1)); }
  E.push(aro(1.5, .05, 0, .12, -3.4, 0xffe89a, 1, 0, P2), ...[0, 1, 2, 3, 4].map(k => cono(.24, 1.1, Math.sin(k / 5 * TAU) * .7, .12, -3.4 - Math.cos(k / 5 * TAU) * .7, 0xffe89a, 1, 3, P2, 0)));
  S.malla(M); S.malla(E, 1); S.luz(0, 3.4, 2, [1.3, 1.1, .7], 6, 1.2); S.luz(-2, -3, 2, [.7, .6, 1.3], 5, .8); S.luz(2, 0, 2, [.7, .6, 1.3], 5, .8); S.quien = deUV(0, 3.4); flota(r, S); return S;
}

// ---------- la torre hundida: losas que se rompen
export const LOSA = 1.7;
export function torreLosas(r, s, semilla) {
  const P = losas(semilla, s.n), [w, h] = P.n, pos = q => [(q % w - (w - 1) / 2) * LOSA, (Math.floor(q / w) - (h - 1) / 2) * LOSA + .2], [iu, iv] = pos(P.inicio), y0 = iv - LOSA / 2, arriba = (h - 1) / 2 * LOSA + .2 + LOSA / 2;
  const rect = q => { const [u, v] = pos(q); return [u - LOSA / 2 - .36, v - LOSA / 2 - .36, u + LOSA / 2 + .36, v + LOSA / 2 + .36]; }, bordes = [[iu - 1.3, y0 - 2.6, iu + 1.3, y0 + .3], [-3.6, arriba - .2, 3.6, arriba + 2.4]], S = base(r, [...bordes, ...[...P.hay].map(rect)], [iu, y0 - 1.5]), M = [], E = [], R = rng(s.semilla + 5);
  M.push(caja(2.9, .3, 2.9, iu, .05, -(y0 - 1.2), 0x8c8674), caja(7.4, .3, 2.8, 0, .05, -(arriba + 1.2), 0x8c8674), caja(8.4, 3.4, .5, 0, 1.6, -(arriba + 2.8), 0x6c6658)); 
  for (let k = 0; k < 7; k++) M.push(tubo(.24, .3, 3 + k % 2, -4.5 + k * 1.5, 1.6, -(arriba + 2.5), 0xa09a86, 0, 8)); for (let k = 0; k < 26; k++) { const q = k % 2 ? 1 : -1; M.push(caja(R.r(.5, 1.2), R.r(.3, 1), R.r(.5, 1), q * R.r(5.4, 7.6), R.r(-2.4, .2), R.r(-5, 5), 0x6c6658, 0, R.r(0, 3))); } E.push(...[-1, 1].map(q => bola(.16, q * 3.2, 2.2, -(arriba + 2.4), 0x8affb0, 1)));
  S.P = P; S.pos = pos; S.losas = new Map([...P.hay].map(q => { const [u, v] = pos(q), a = S.malla([caja(LOSA - .1, .3, LOSA - .1, u, .05, -v, 0xa8a290), caja(LOSA - .5, .04, LOSA - .5, u, .21, -v, 0xbcb6a2)]), b = S.malla([caja(LOSA - .1, .26, LOSA - .1, u, 0, -v, 0x6a6a72), lisa(.06, .03, LOSA * .8, u - .1, .15, -v, 0x1c1c24, 0, .6), lisa(.05, .03, LOSA * .6, u + .2, .15, -v + .1, 0x1c1c24, 0, -.7), lisa(.05, .03, LOSA * .5, u, .15, -v - .2, 0x1c1c24, 0, 1.5)]); b.visible = false; return [q, { a, b, u, v }]; }));
  S.pisa([...bordes, ...[...P.hay].map(rect)]); S.pon = (pisadas, rota) => { for (const [q, l] of S.losas) { l.a.visible = !pisadas.has(q); l.b.visible = pisadas.has(q) && q !== rota; } }; S.sube = deUV(0, arriba + 1.5);
  const Q = []; for (let k = 0; k < 7; k++) Q.push(caja(1.5, .18, .5, 0, .2 + k * .34, -(arriba + .9 + k * .36), 0xc4bea8)); S.escalera = S.malla(Q); S.escalera.position.y = 9; let e = 0; S.abierta = false; S.tick = dt => { e += ((S.abierta ? 1 : 0) - e) * Math.min(1, dt * 3); S.escalera.position.y = 9 * (1 - e); };
  S.malla(M); S.malla(E, 1); S.luz(-4, 2, 3, [.7, 1.2, .9], 7, .9); S.luz(4, 2, 3, [.7, 1.2, .9], 7, .9); S.luz(iu, y0, 2.4, [1, 1, 1.1], 6, .9); flota(r, S); return S;
}

// ---------- el cráter del triángulo
export function crater(r, s) {
  const S = base(r, [[-5.4, -5.6, 5.4, 5]], [0, -4.6]), R = rng(s.semilla + 3), M = [tubo(5.2, 5.6, .05, 0, .02, 0, 0x5c5064, 0, 26)], E = [aro(4.9, .04, 0, .06, 0, 0xff8ac8, .5, 0, P2)]; gira(24, 6, 7.2, (u, v, k, i) => { M.push(caja(1.1 * k, 1.2 * k, 1 * k, u, .4 * k, -v, R.pick([0x3c3444, 0x4c4054]), 0, R.r(0, 3), R.r(-.2, .2))); if (i % 4 === 0) E.push(cono(.14, .8, u, 1 * k, -v, 0xff6ab0, .9, 4)); }, R, false);
  S.tri = new THREE.Group(); S.G.add(S.tri); S.malla([cono(.75, 1.5, 0, .85, 0, 0x14101c, .05, 3)], 0, {}, S.tri); S.brilla = S.malla([cono(.8, 1.58, 0, .85, 0, 0xff5aa0, 1, 3)], 1, {}, S.tri); S.brilla.visible = false; S.lt = S.luz(0, 2.6, 1.6, [1.2, .4, .8], 4, 1);
  S.ponTri = (u, v) => { S.tri.position.set(u, 0, -v); S.lt.p.copy(deUV(u, v, 1.6)); S.lt.p0?.copy(S.lt.p); }; S.malla(M); S.malla(E, 1); S.luz(-4, 3, 3, [1, .6, 1], 7, .8); S.luz(4, 3, 3, [1, .6, 1], 7, .8); S.sale = S.cuerda(-3.6, -4.6); return S;
}

// ---------- un tramo de la carrera. S.en(u, v): qué hay en un punto; S.casilla(x, y): su centro
export function carrera(r, s) {
  const F = s.filasTramo.map(f => [...f]), n = F.length, T = TRAMOS[s.n], v0 = -n * CELDA / 2, cas = (x, y) => [(x - (ANCHO - 1) / 2) * CELDA, v0 + (y + .5) * CELDA], libre = c => '.=Ps'.includes(c);
  const rects = () => { const L = []; for (let y = 0; y < n; y++) for (let x = 0; x < ANCHO; x++) { if (!libre(F[y][x])) continue; const a = x; while (x < ANCHO - 1 && libre(F[y][x + 1])) x++; const [u0, v] = cas(a, y), [u1] = cas(x, y); L.push([u0 - CELDA / 2 - .1, v - CELDA / 2 - .4, u1 + CELDA / 2 + .1, v + CELDA / 2 + .4]); } return L; };
  const [iu, iv] = cas(3, 1), S = base(r, rects(), [iu, iv]), R = rng(s.semilla + 7), M = [], E = [], A = []; S.F = F; S.n = n; S.casilla = cas; S.en = (u, v) => [Math.round(u / CELDA + (ANCHO - 1) / 2), Math.floor((v - v0) / CELDA)]; S.rehaz = () => S.pisa(rects()); S.tablas = new Map(); S.muros = new Map(); S.gente = [];
  const fin = ANCHO * CELDA / 2; for (let y = 0; y < n; y++) for (let x = 0; x < ANCHO; x++) {
    const c = F[y][x], [u, v] = cas(x, y), k = R(); if (y === n - 1 && c === '#') { M.push(caja(1.6, 2.2, 1.2, u, 1, -v, 0x5c5868)); continue; }
    if (c === '=') { A.push(caja(CELDA, .03, CELDA, u, .03, -v, 0x0c0a14)); S.tablas.set(`${x},${y}`, { m: S.malla([0, 1, 2].map(q => caja(CELDA - .12, .1, .42, u, .1, -v + (q - 1) * .5, R.pick([0x8a6238, 0x9c7244, 0x7a5430]), 0, R.r(-.04, .04)))), u, v }); continue; }
    if (c === 'g') { const m = S.malla([caja(1.5, 1.5, .8, u, .75, -v, 0xa89a88), lisa(.08, 1.1, .05, u - .2, .8, -v + .42, 0x2c2430, 0, 0, 0, .4), lisa(.07, .8, .05, u + .25, .7, -v + .42, 0x2c2430, 0, 0, 0, -.5)]); S.muros.set(`${x},${y}`, { m, u, v, x, y }); continue; }
    if (c === 'P') { S.gente.push({ x, y, u, v }); continue; } if (c === 's') { E.push(caja(1.4, .06, 1.2, u, .06, -v, 0xfff0b0, .9)); S.luz(u, v, 1.6, [1.4, 1.2, .7], 5, 1.6); S.meta = deUV(u, v); continue; } if (c !== '#') continue;
    const vecino = F[y - 1]?.[x] === '=' || F[y + 1]?.[x] === '=' || F[y].includes('='); if (vecino && T.id === 'bosque') { A.push(caja(CELDA + .02, .03, CELDA + .02, u, .03, -v, 0x0c0a14)); continue; }
    if (T.id === 'calles') { if (k < .45) { const q = R.pick([0xc84a3c, 0x3c6ab0, 0xe0b040, 0xd8d4cc]); M.push(caja(1.5, .5, .95, u, .42, -v, q), caja(.85, .4, .85, u, .84, -v, tono(q, .8)), ...[-.5, .5].map(d => tubo(.2, .2, 1, u + d, .2, -v, 0x1c1a24, 0, 8, P2))); E.push(...[-.3, .3].map(d => bola(.08, u + .76, .45, -v + d, 0xfff0b0, 1))); } else if (k < .75) M.push(caja(1.4, 1.1, 1.2, u, .5, -v, 0x5c6478), caja(1.5, .12, 1.3, u, 1.1, -v, 0x7c869c)); else { M.push(caja(1.5, .7, .3, u, .6, -v, 0xe0b040), ...[-.6, .6].map(d => caja(.12, 1, .5, u + d, .4, -v, 0x484454))); E.push(...[-.5, .5].map(d => bola(.11, u + d, 1.05, -v, 0xff6a3a, 1))); } }
    else if (T.id === 'bosque') { M.push(tubo(.42, .48, 1.55, u, .45, -v, 0x4a3024, 0, 9, 0, P2), tubo(.12, .16, .9, u + .3, .9, -v, 0x3a241c, 0, 6, .3)); if (k < .6) E.push(cono(.26, .9, u - .2, 1.1, -v, 0xff8a2a, .9, 5), cono(.16, .6, u + .35, 1, -v + .1, 0xffd04a, 1, 5)); }
    else if (k < .3) { M.push(caja(1.5, .45, .9, u, .3, -v, 0x8a5a38, 0, .2, 0, .2), caja(1.3, .1, .7, u, .55, -v, 0x4a2e20, 0, .2, 0, .2)); } else { M.push(caja(1.3, .9, 1.2, u, .35, -v, R.pick([0x5c6470, 0x4c5664]), 0, R.r(0, 3), R.r(-.15, .15))); if (k > .7) M.push(caja(.7, .6, .7, u + .2, .9, -v, 0x6c7684, 0, R.r(0, 3))); }
  }
  // A los lados, lo que queda de cada sitio
  for (let y = 0; y < n; y += 2) for (const q of [-1, 1]) { const v = v0 + y * CELDA, u = q * (fin + 1.2 + R.r(0, .5)); if (T.id === 'calles') { const h = q > 0 && y % 4 ? .8 : R.r(1, 1.8); M.push(caja(1.6, h, 2.8, u, h / 2, -v, R.pick([0x4a4c68, 0x565a7c, 0x40445c]))); if (R() < .5) E.push(caja(.06, .4, .5, u - q * .82, h * .6, -v, 0xffd88a, .9)); } else if (T.id === 'bosque') { M.push(tubo(.3, .42, 2.4, u, 1.2, -v, 0x4a3024, 0, 8)); if (R() < .4) E.push(cono(.5, 1.5, u, 2.6, -v, 0xff7a2a, .8, 6)); else M.push(...copa(R, u, 2.7, -v, .9, [0x3c6a3c, 0x4c8a44])); } else M.push(caja(1.6, R.r(.6, 1.5), 1.8, u, .4, -v, R.pick([0x4c5664, 0x5c6878]), 0, R.r(0, 3))); }
  if (A.length) S.malla(A); S.malla(M); if (E.length) S.malla(E, 1); for (let y = 3; y < n; y += 9) S.luz((y % 2 ? 1 : -1) * 3, v0 + y * CELDA, 3, T.frente === 'fuego' ? [1.3, .7, .35] : [.6, .8, 1.2], 8, .9);
  // Lo que viene detrás
  const g = S.frente = new THREE.Group(), ag = T.frente === 'agua'; S.G.add(g); const an = fin + 3, B = []; for (let k = 0; k < 15; k++) { const u = -an + k * an / 7; B.push(ag ? bola(R.r(.5, .9), u, R.r(.5, 1.1), R.r(-.3, .3), 0xe8f8ff, .5) : cono(R.r(.5, .8), R.r(1.8, 3), u, 1.1, R.r(-.3, .3), R.pick([0xff6a1a, 0xff9a2a, 0xffc84a]), 1, 6)); } S.malla(B, 1, {}, g); S.malla([caja(an * 2, ag ? 1 : .12, 90, 0, ag ? .2 : .05, 46, ag ? 0x2c6ab8 : 0x1c1418, ag ? .25 : 0), ...(ag ? [caja(an * 2, 1.5, 1.2, 0, .6, .8, 0x4a92dc, .3)] : [])], ag ? 1 : 0, {}, g); S.lf = S.luz(0, v0, 1.6, ag ? [.4, .8, 1.5] : [1.8, .7, .2], 9, 1.8);
  S.ponFrente = v => { g.position.z = -v; S.lf.p.copy(deUV(0, v, 1.6)); S.lf.p0?.copy(S.lf.p); }; S.v0 = v0; return S;
}

// ---------- La Brecha: las dos peleando en medio del mar y el sitio desde el que se mira
export function brecha(r, s) {
  const S = base(r, [[-5.6, -5.6, 5.6, 1.4]], [0, -4.4]), R = rng(s.semilla + 5), M = [], E = [], A = []; for (let i = 0; i < 9; i++) for (let j = 0; j < 6; j++) M.push(caja(1.22, .14 + R() * .05, 1.1, -5.2 + i * 1.3, .03, 5.1 - j * 1.2, R.pick([0x6c6470, 0x78707c, 0x625a68]), 0, R.r(-.03, .03))); for (let k = 0; k < 30; k++) { const u = R.r(-7, 7), v = R.r(1.9, 8); (u < 0 ? M : A).push(caja(R.r(.7, 1.6), R.r(.3, 1.2), R.r(.7, 1.3), u, .1, -v, u < 0 ? R.pick([0x5c3c30, 0x4a302a]) : R.pick([0x34567c, 0x2c4868]), 0, R.r(0, 3))); if (k % 2) E.push(u < 0 ? cono(.3, 1, u, .8, -v, 0xff7a2a, .9, 5) : cono(.4, 1.2, u, .7, -v, 0x6ac0ff, .7, 6)); }
  S.malla(M); S.malla(A); S.malla(E, 1); S.a = deUV(-3, 3.2); S.b = deUV(3, 3.2); S.luz(-4, 3, 3, [1.6, .6, .25], 8, 1.3); S.luz(4, 3, 3, [.3, .7, 1.6], 8, 1.3); S.luz(0, -3, 3, [.9, .9, 1.1], 7, .9);
  // La torre que asoma por detrás, solo si se sabe mirar
  const T = []; for (let k = 0; k < 6; k++) T.push(tubo(1.5 - k * .18, 1.6 - k * .18, 1.5, 0, .7 + k * 1.5, -8, k % 2 ? 0x8c8674 : 0xa09a86, 0, 9)); T.push(...[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(k => bola(.26, Math.cos(k * .8) * 1.5, 2 + k * .7, -8 + Math.sin(k * .8) * 1.5, 0x4cc87a, .5))); S.torre = S.malla(T); S.torre.position.y = -12; return S;
}
