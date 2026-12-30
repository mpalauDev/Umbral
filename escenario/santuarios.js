// OJO, DESTRIPA: las tres salas de las aves. Aquí solo se dibujan y se mueven sus piezas; los planos, en roguelike/aves.js; qué pasa, en roguelike/santuarios.js.
// Todo va girado para verse recto en pantalla: u, a la derecha; v, hacia el fondo.
import * as THREE from '../vendor/three.module.min.js';
import { RIGHT, BACK } from '../render/gfx.js';
import { rng, TAU } from '../nucleo/util.js';
import { merge } from './world.js';
import { caja, tubo, bola, cono } from './muebles.js';
import { SALAS, HIELO, RAYO, FUEGO, PASOS, JAULA, cuarto, pasoRayo, botonRayo, generadorRayo, nuevoRayo, abiertosRayo, sueloRayo, isla, puente, subida, nuevoFuego, sueloFuego, chorrosDe, bordeDe, chispas, chorro } from '../roguelike/aves.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), PI2 = Math.PI / 2, LADO = 11;
export const deUV = (u, v, y = 0) => V(0, y, 0).addScaledVector(RIGHT, u).addScaledVector(BACK, v), aUV = p => [p.x * RIGHT.x + p.z * RIGHT.z, p.x * BACK.x + p.z * BACK.z];
// La sala de un ave, sin puertas y muy lejos del piso: se llega y se sale con un fundido
export const salaAve = (id, semilla) => ({ id: 'origen_ave_' + id, tipo: 'ave', ave: id, paso: 0, nombre: SALAS[id].nombre, tema: SALAS[id].tema, filas: Array(LADO).fill('#'.repeat(LADO)), ci: 5, cj: 5, puertas: [], props: [], oculta: true, sinVasijas: true, sinAdornos: true, prof: 1, orden: 950, semilla: (semilla % 1e6) + 17 * SALAS[id].cifra, x: 400, z: 520, w: LADO, h: LADO, rejilla: { x: 300, y: 200 } });

// Lo que comparten: el grupo girado, la cuerda para salir y el suelo que se pisa. suelo: rectángulos; se puede cambiar luego con S.pisa(L)
export function base(r, suelo, inicio) {
  const G = new THREE.Group(); G.rotation.y = Math.PI / 4; r.group.add(G); const llano = r.suelo, fijos = r.colliders.length; let borde = suelo ? bordeDe(suelo) : null; if (borde) r.suelo = (x, z) => borde(...aUV({ x, z }));
  const malla = (L, id = 0, defs = {}, a = G) => { const m = new THREE.Mesh(merge(L), r.env.mat(defs, id)); if (defs.STONE) m.material.uniforms.uMoss.value = .9; m.frustumCulled = false; a.add(m); return m; }, luz = (u, v, y, c, rad, i, slow = 1) => { const l = { p: deUV(u, v, y), c, r: rad, i, base: i, fl: u * 3 + v, slow, deSala: true }; r.lights.push(l); return l; };
  const cuerda = (u, v, y = 0) => { const L = [tubo(.05, .05, 7, u, 3.7, -v, 0xd8b888)]; for (let k = 0; k < 8; k++) L.push(bola(.1, u, y + .5 + k * .8, -v, 0xb08a5c)); malla(L); malla([tubo(.62, .62, .03, u, y + .03, -v, 0xffe8b0, .55, 16)], 1); luz(u, v, 1.6, [1.1, .95, .6], 3.4, 1); return deUV(u, v); };
  return { G, malla, luz, cuerda, inicio: deUV(...inicio), pisa: L => { borde = bordeDe(L); }, llano() { G.visible = false; r.suelo = llano; r.colliders.length = fijos; r.alza = 0; for (const l of r.lights) if (l.fl !== undefined && l.deSala) l.base = 0; } };
}
// La cifra de la sala, I, II o III, tallada en el suelo
const cifra = (n, u, v, y, c, e, k = 1) => [...Array.from({ length: n }, (_, i) => caja(.16 * k, .04, 1 * k, u + (i - (n - 1) / 2) * .42 * k, y, -v, c, e)), ...[-1, 1].map(q => caja((.3 + n * .42) * k, .04, .14 * k, u, y, -v + q * .55 * k, c, e))];

// ---------- I
export const CELDA = 1.45, enCelda = (x, y) => [(x - 4) * CELDA, (4 - y) * CELDA];
export function hielo(r, semilla) {
  const M = HIELO[semilla % HIELO.length], R = rng(semilla + 5), S = base(r, null, enCelda(4, 8)), H = [], N = [], P = [], F = [], K = CELDA, t = (x, y) => M[y][x], ini = [...M[8]].indexOf('E'); S.M = M; S.inicio = deUV(...enCelda(ini, 8));
  const pedrusco = (u, v, k = 1) => { P.push(caja(1.25 * k, .8 * k, 1.2 * k, u, .4 * k, -v, 0x54708c, 0, R.r(-.15, .15)), caja(.85 * k, .6 * k, .85 * k, u + R.r(-.12, .12), .95 * k, -v, 0x6484a0, 0, R.r(0, 1))); N.push(caja(.95 * k, .12, .9 * k, u, 1.26 * k, -v, 0xeaf8ff, 0, R.r(0, 1)), caja(1.1 * k, .1, .3, u, .84 * k, -v + .42 * k, 0xd8eef8)); if (R() < .5) H.push(cono(.16, .75, u + R.r(-.4, .4), 1.1 * k + .35, -v + R.r(-.3, .3), 0xa8ecff, .25, 5)); };
  for (let y = 0; y < 9; y++) for (let x = 0; x < 9; x++) { const [u, v] = enCelda(x, y), c = t(x, y), q = (x + y) % 2; if (c === 'E') { N.push(caja(K, .1, K, u, .05, -v, 0xeaf6ff)); continue; } F.push(caja(K - .03, .08, K - .03, u, .02, -v, q ? 0x5c9cbc : 0x6aacca)); if (R() < .4) F.push(caja(R.r(.3, .8), .02, .04, u + R.r(-.2, .2), .065, -v + R.r(-.4, .4), 0xb8e8f8, .1, R.r(0, 3))); if (c === '#') pedrusco(u, v); }
  // La orilla de nieve, con sus huecos en las salidas de los lados
  for (let k = -1; k <= 9; k++) for (const [x, y] of [[k, -1], [k, 9], [-1, k], [9, k]]) { if (x === ini && y === 9 || y >= 0 && y < 9 && (M[y][0] === 'S' && x === -1 || M[y][8] === 'S' && x === 9)) continue; const [u, v] = enCelda(x, y), h = R.r(.3, .7) * (y === 9 ? .6 : 1); N.push(caja(K * 1.04, h, K * 1.04, u, h / 2, -v, R.pick([0xd0e6f2, 0xdff0fa, 0xc4dcec]), 0, R.r(-.08, .08))); if (y !== 9 && R() < .35) pedrusco(u, v, R.r(.8, 1.15)); }
  for (let y = 0; y < 9; y++) for (const x of [0, 8]) if (t(x, y) === 'S') { const [u, v] = enCelda(x, y), q = x ? 1 : -1; F.push(caja(K, .05, K, u, .05, -v, 0x3c6c90)); for (let k = 0; k < 3; k++) for (const s of [-1, 1]) H.push(caja(.5, .03, .12, u + q * (k * .4 - .4), .1, -v + s * .17, 0xe0fbff, .7, s * q * .8)); H.push(caja(K, .03, K * .9, u + q * K, .04, -v, 0x24486a, .05)); }
  S.malla(F); S.malla(N); S.malla(P, 0, { STONE: 1 }); S.malla(H, 1);
  // Pedestal
  const px = M.map(f => f.indexOf('P')), py = px.findIndex(x => x >= 0), [pu, pv] = enCelda(px[py], py); S.malla([caja(1.35, .35, 1.35, pu, .18, -pv, 0x4c6c8c), caja(1, .6, 1, pu, .6, -pv, 0x7c9cb8), caja(1.25, .16, 1.25, pu, .96, -pv, 0xa8c8dc)], 0, { STONE: 1 }); S.malla([caja(.1, .4, .03, pu, .6, -pv + .52, 0xc8f8ff, .9), caja(.34, .06, .03, pu, .8, -pv + .52, 0xc8f8ff, .9), caja(.34, .06, .03, pu, .4, -pv + .52, 0xc8f8ff, .9)], 1);
  S.ave = deUV(pu, pv); S.alto = 1.04; const [gu, gv] = enCelda(px[py], py + 1); S.malla([caja(1.1, .02, 1.1, gu, .075, -gv, 0xc8f8ff, .45)], 1);
  // La losa que pide el bloque y la verja que abre
  const X = M.map(f => f.indexOf('X')), xy = X.findIndex(x => x >= 0), [xu, xv] = enCelda(X[xy], xy), Z = [], W = []; S.malla([caja(1.4, .03, 1.4, xu, .075, -xv, 0x2c5470), ...[-1, 1].flatMap(q => [caja(1.4, .1, .1, xu, .1, -xv + q * .66, 0xc8dcec), caja(.1, .1, 1.4, xu + q * .66, .1, -xv, 0xc8dcec)])]); S.losa = S.malla([caja(.95, .03, .95, xu, .1, -xv, 0x7ce0f8, .55), caja(.5, .04, .5, xu, .11, -xv, 0xe8fcff, .8)], 1); S.luzX = S.luz(xu, xv, 1, [.4, 1, 1.3], 2.6, .9);
  for (let y = 0; y < 9; y++) for (let x = 0; x < 9; x++) if (t(x, y) === 'V') { const [u, v] = enCelda(x, y); W.push([u, v]); for (const a of [-.42, 0, .42]) for (const b of [-.3, .3]) Z.push(cono(.21, 1.5 + (a ? 0 : .35), u + a, .75, -v + b, 0x8ae8ff, .35, 5)); Z.push(caja(1.3, .14, .12, u, .5, -v + .3, 0xe8fcff, .5)); S.malla([caja(1.25, .02, 1.25, u, .072, -v, 0x2c5470)]); }
  S.verja = S.malla(Z, 1); S.verjas = W.map(q => deUV(...q)); S.abierta = false;
  // El único bloque que se mueve
  const bx = M.map(f => f.indexOf('B')), by = bx.findIndex(x => x >= 0); S.bloque = S.malla([caja(1.28, 1.1, 1.28, 0, .6, 0, 0x7ce0f8, .22), caja(1.06, .06, 1.06, 0, 1.17, 0, 0xe8fcff, .4), ...[[0, .66], [.66, 0]].flatMap(([a, b]) => [caja(a ? .04 : .12, .55, a ? .12 : .04, a, .6, b, 0xffffff, .9), caja(a ? .04 : .6, .1, a ? .6 : .04, a, .92, b, 0xffffff, .5), caja(a ? .04 : .6, .1, a ? .6 : .04, a, .28, b, 0xffffff, .5)])], 1);
  S.ponBloque = (x, y) => { const [u, v] = enCelda(x, y); S.bloque.position.set(u, 0, -v); }; S.ponBloque(bx[by], by);
  S.malla([caja(K, .1, K * 1.1, enCelda(ini, 9)[0], .05, 5 * K, 0xeaf6ff)]); S.sale = S.cuerda(...enCelda(ini, 9)); S.luz(pu, pv, 2.6, [.5, .9, 1.2], 5, .5); S.luz(-4, 0, 2.5, [.4, .75, 1], 7, .35); S.luz(4, -2, 2.5, [.4, .75, 1], 7, .35);
  S.tick = dt => { S.verja.position.y += ((S.abierta ? -2.2 : 0) - S.verja.position.y) * Math.min(1, dt * 5); S.losa.visible = !S.abierta; S.luzX.base = S.abierta ? .2 : .9; }; return S;
}

// ---------- II
const AZUL = 0x6ad8ff, ORO = 0xffd83c, tinta = c => c.toLowerCase() === 'a' ? AZUL : ORO;
export function rayo(r, semilla) {
  const Q = RAYO.planos[semilla % RAYO.planos.length], S = base(r, sueloRayo(abiertosRayo(Q, nuevoRayo())), RAYO.inicio), R = rng(semilla + 9), P = [], F = [], B = [], g = 0x666c88, N = 2.175, X = 6.55, pared = (a, b, c, d, h = .75) => P.push(caja(c - a, h, d - b, (a + c) / 2, h / 2, -(b + d) / 2, 0x4c5066), caja(c - a + .06, .1, d - b + .06, (a + c) / 2, h, -(b + d) / 2, 0x7a7e96)); S.P = Q;
  for (let v = -6.3; v < 7; v += 1.1) for (let u = -6.05; u < 6.6; u += 1.1) F.push(caja(1.06, .06, 1.06, u, .01, -v, R.pick([g, 0x5e6480, 0x6e7490])), ...(R() < .25 ? [caja(.8, .02, .8, u, .045, -v, 0x565b74)] : []));
  // Muros entre cuartos, con su hueco en cada paso
  const pasa = (i, j) => i === 4 && j === JAULA || PASOS.some(([a, b]) => a === i && b === j), G = .22; for (let y = 0; y < 3; y++) for (let x = 0; x < 3; x++) { const i = y * 3 + x, [u, v] = cuarto(i); if (x < 2) { const w = u + N; if (pasa(i, i + 1)) { pared(w - G, v - N, w + G, v - 1); pared(w - G, v + 1, w + G, v + N); } else pared(w - G, v - N, w + G, v + N); } if (y < 2) { const w = v + N; pared(u - N, w - G, u - 1, w + G); pared(u + 1, w - G, u + N, w + G); } }
  pared(-X - .45, X, X + .45, X + .45, 1.1); pared(-X - .45, -X, -X, X, .55); pared(X, -X, X + .45, X, .55); pared(-X - .45, -X - .45, X + .45, -X, .3);
  // Bobinas del fondo
  for (const u of [-6.2, 6.2]) { P.push(tubo(.5, .6, .5, u, 1.3, -6.85, 0x3a3e50), tubo(.16, .16, 1.5, u, 2.2, -6.85, 0x9a7a50)); for (let k = 0; k < 5; k++) P.push(tubo(.34, .34, .1, u, 1.7 + k * .24, -6.85, 0xc87848, 0, 12)); P.push(bola(.32, u, 3.1, -6.85, 0xa8aec4)); }
  for (const c of RAYO.cables) { const l = c.a - c.de, m = (c.a + c.de) / 2; P.push(caja(l, .1, .3, m, .07, -c.v, 0x1c1e2a), caja(l, .05, .1, m, .13, -c.v, 0x6a5a2c)); }
  S.malla(F); S.malla(P, 0, {}); S.malla(cifra(2, 0, RAYO.inicio[1] + .1, .06, 0xffe88a, .35, .8), 1);
  S.chispas = RAYO.cables.map(c => ({ c, L: Array.from({ length: Math.ceil((c.a - c.de) / c.sep) + 1 }, () => { const m = S.malla([bola(.26, 0, .34, 0, 0xfffcc0, 1), caja(.7, .05, .05, 0, .34, 0, ORO, 1, .4, .2, .5), caja(.7, .05, .05, 0, .34, 0, ORO, 1, 1.4, 0, -.6), caja(.05, .7, .05, 0, .36, 0, 0xffffff, 1, .3, .5)], 1); return m; }) })); S.luzC = RAYO.cables.map(c => S.luz(0, c.v, .6, [1.4, 1.15, .4], 2.6, 1.1));
  // Arcos: dos postes de su color y tres rayos entre ellos. Con el paso libre queda la raya del suelo, para saber de qué color es
  S.arcos = PASOS.map((q, k) => {
    if (Q.arcos[k] === '.') return null; const [a, b, c, d] = pasoRayo(k), u = (a + c) / 2, v = (b + d) / 2, alto = c - a > d - b, o = tinta(Q.arcos[k]), en = (l, t = 0) => alto ? [u + t, v + l] : [u + l, v + t], pon = (w, h, f, l, y, t, col, e, giro = 0) => { const [x, z] = en(l, t); return alto ? caja(f, h, w, x, y, -z, col, e, 0, giro) : caja(w, h, f, x, y, -z, col, e, 0, 0, giro); };
    for (const l of [-1.02, 1.02]) { const [x, z] = en(l); B.push(tubo(.12, .18, 1.2, x, .6, -z, 0x8a8ea6), bola(.21, x, 1.32, -z, o, .7)); } const raya = S.malla([pon(1.7, .03, .22, 0, .065, 0, o, .55)], 1), on = S.malla([.3, .68, 1.06].flatMap(y => Array.from({ length: 6 }, (_, i) => pon(.36, .08, .08, -.78 + i * .31, y + (i % 2 ? .07 : -.07), 0, i % 2 ? 0xffffff : o, 1, i % 2 ? -.5 : .5))), 1); return { on, raya, l: S.luz(u, v, .8, o === AZUL ? [.5, 1.1, 1.5] : [1.5, 1.2, .4], 2.6, 1.2) };
  }); S.malla(B);
  { const L = [caja(1.9, .1, .12, 0, .95, -N, 0x8a8ea6), caja(1.9, .1, .12, 0, .35, -N, 0x8a8ea6)]; for (let q = -.83; q < .95; q += .28) L.push(tubo(.05, .05, 1.25, q, .62, -N, 0xa8acc4, 0, 6)); S.reja = S.malla(L); }
  // La jaula: solo postes, para que se vea quién hay dentro
  const J = []; for (const u of [-1.75, 1.75]) for (const v of [2.75, 6.3]) J.push(tubo(.08, .08, 2.6, u, 1.3, -v, 0x9a9eb6, 0, 6), bola(.15, u, 2.65, -v, ORO, .4)); for (const v of [2.75, 6.3]) J.push(caja(3.5, .07, .07, 0, 2.5, -v, 0x9a9eb6)); for (const u of [-1.75, 1.75]) J.push(caja(.07, .07, 3.55, u, 2.5, -4.52, 0x9a9eb6)); S.malla(J);
  S.botones = Object.entries(Q.botones).map(([i, c]) => { const [u, v] = botonRayo(+i); S.malla([caja(1.12, .08, 1.12, u, .05, -v, 0x2a2c3a)]); return { i: +i, c, u, v, on: S.malla([caja(.86, .12, .86, 0, 0, 0, tinta(c === 'x' ? 'a' : c), .6), ...(c === 'x' ? [caja(.43, .13, .87, .22, 0, 0, ORO, .6)] : []), caja(.34, .03, .34, 0, .08, 0, 0xffffff, .8)], 1), k: 0 }; });
  S.gen = Object.fromEntries(['A', 'B'].map(k => { const [u, v] = generadorRayo(Q[k]), c = k === 'A' ? AZUL : ORO, n = k === 'A' ? [0] : [-.18, .18]; S.malla([caja(1.05, .75, .75, u, .38, -v, 0x5a5e76), caja(1.16, .12, .86, u, .8, -v, 0x8a8ea6), tubo(.26, .26, .45, u, 1.02, -v, 0x3a3e50)]); S.malla(n.flatMap(q => [caja(.12, .42, .03, u + q, .4, -v + .39, 0xffffff, .8), caja(.12, .03, .5, u + q, .88, -v, 0xffffff, .8)]), 1); r.colliders.push({ ...(({ x, z }) => ({ x, z }))(deUV(u, v)), r: .5 }); return [k, { u, v, p: deUV(u, v), rueda: (() => { const m = S.malla([...[0, 1, 2].map(i => caja(.75, .1, .11, 0, 0, 0, 0xd0d4e8, .1, i * 1.047))]); m.position.set(u, 1.3, -v); return m; })(), on: S.malla([tubo(.29, .29, .12, u, 1.1, -v, c, 1), ...[-1, 1].map(q => caja(.05, .5, .6, u + q * .54, .4, -v, c, 1)), caja(.1, .06, 6.5 - v, u, .9, -(6.5 + v) / 2, c, 1), caja(Math.abs(u), .1, .1, u / 2, 1.22, -6.6, c, 1)], 1), l: S.luz(u, v, 1.6, k === 'A' ? [.5, 1.1, 1.5] : [1.5, 1.2, .4], 4, 0) }]; }));
  S.sale = S.cuerda(1.35, -5.75); S.ave = deUV(...RAYO.ave); S.alto = .1; S.luz(0, 4.6, 2.4, [1.3, 1.1, .5], 5, 1.4); S.luz(0, -5.6, 2.4, [.7, .75, 1], 6, 1); for (const u of [-4.35, 0, 4.35]) for (const v of [-4.6, 0, 4.4]) if (u || v < 1) S.luz(u, v, 2.6, [.7, .75, 1], 4, .8);
  // e: { a, o, A, B }; ab: qué pasos están abiertos; apagado: sin corriente
  S.tick = (dt, t, e, ab, apagado) => {
    S.chispas.forEach(({ c, L }, i) => { const U = apagado ? [] : chispas(c, t); L.forEach((m, k) => { m.visible = k < U.length; if (!m.visible) return; m.position.set(U[k], 0, -c.v); m.rotation.y = t * 9 + k; m.scale.setScalar(.85 + .3 * Math.abs(Math.sin(t * 23 + k * 2))); }); const l = S.luzC[i]; l.base = apagado ? 0 : 1.1; const p = deUV(U[U.length >> 1] ?? 0, c.v, .6); (l.p0 ??= l.p.clone()).copy(p); l.p.copy(p); });
    S.arcos.forEach((q, k) => { if (!q) return; const v = !ab[k] && !apagado; q.on.visible = v && Math.sin(t * 47 + k * 2) > -.85; q.on.position.y = Math.sin(t * 31 + k) * .04; q.l.base = v ? 1.2 : .15; });
    S.reja.position.y += ((ab[PASOS.length] ? -1.5 : 0) - S.reja.position.y) * Math.min(1, dt * 5);
    S.botones.forEach(b => { b.on.position.set(b.u, .1 - b.k * .07, -b.v); });
    for (const k of ['A', 'B']) { const q = S.gen[k], v = e[k] && !apagado; q.on.visible = v; q.l.base = v ? 1.5 : 0; if (v) q.rueda.rotation.y += dt * 7; }
  }; return S;
}

// ---------- III
export const ALTO = .4;
export function fuego(r, semilla) {
  const Q = FUEGO.planos[semilla % FUEGO.planos.length], e0 = nuevoFuego(Q), [iu, iv] = isla(Q.inicio), S = base(r, sueloFuego(Q, e0), [iu, iv - .9]), R = rng(semilla + 13), P = [], tonos = [0xb08c80, 0xbc988a, 0xa48074, 0xb49084], fijo = [...Array.from({ length: 12 }, (_, i) => { const [u, v] = isla(i); return [u - .98, v - (i === Q.inicio ? 1.75 : .98), u + .98, v + .98]; }), FUEGO.nido], borde = bordeDe(sueloFuego(Q, { ...e0, van: 3 })); r.alza = ALTO; S.P = Q;
  { const m = new THREE.PlaneGeometry(LADO * 2 - 2, LADO * 2 - 2); m.rotateX(-PI2); const n = m.attributes.position.count; m.setAttribute('acol', new THREE.BufferAttribute(new Float32Array(n * 4).fill(1), 4)); const lava = new THREE.Mesh(m, r.env.mat({ LAVA: 1 }, 1)); lava.position.set(.8, .07, .8); lava.frustumCulled = false; r.group.add(lava); S.lava = lava; }
  // Las islas: losas claras sobre una base oscura, para que no se confundan con los puentes
  for (const [a, b, c, d] of fijo) { P.push(caja(c - a + .16, ALTO - .06, d - b + .16, (a + c) / 2, ALTO / 2 - .05, -(b + d) / 2, 0x3c2830)); const m = Math.round((c - a) / .66), n = Math.round((d - b) / .66), w = (c - a) / m, h = (d - b) / n; for (let i = 0; i < m; i++) for (let k = 0; k < n; k++) P.push(caja(w - .03, .2, h - .03, a + (i + .5) * w, ALTO - .09 + R.r(-.02, .02), -(b + (k + .5) * h), R.pick(tonos), 0, R.r(-.03, .03))); }
  // Peñascos sueltos en la lava, lejos del camino
  for (let i = 0; i < 60; i++) { const u = R.r(-10, 10), v = R.r(-10, 10); if (Math.abs(u) + Math.abs(v) > 13 || borde(u, v) < .7) continue; const k = R.r(.25, .6); P.push(caja(k * 1.4, k, k * 1.2, u, k * .3, -v, R.pick([0x4a323a, 0x3c2830]), 0, R.r(0, 3), R.r(-.2, .2))); }
  S.malla(P, 0, { STONE: 1 });
  // Los puentes: losas finas que se hunden, y al lado una brasa por cada pasada que les queda
  const tabla = ([a, b, c, d]) => { const alto = d - b > c - a, l = alto ? d - b : c - a, n = 4, L = []; for (let i = 0; i < n; i++) { const q = (i + .5) * l / n; L.push(alto ? caja(1.45, .16, l / n - .08, (a + c) / 2, 0, -(b + q), R.pick([0x6c4646, 0x7a5250]), 0, R.r(-.05, .05)) : caja(l / n - .08, .16, 1.45, a + q, 0, -(b + d) / 2, R.pick([0x6c4646, 0x7a5250]), 0, R.r(-.05, .05))); } return L; };
  S.puentes = Q.puentes.map(([i, j, n]) => { const q = puente(i, j, .04), [a, b, c, d] = q, u = (a + c) / 2, v = (b + d) / 2, alto = d - b > c - a, m = S.malla(tabla(q), 0, { STONE: 1 }), marca = k => { const t = (k - 1) * .42; return alto ? [u + .82, v + t] : [u + t, v - .82]; }, brasas = Array.from({ length: n }, (_, k) => { const [x, z] = marca(k); return S.malla([bola(.15, x, .2, -z, 0xffc84a, 1), tubo(.2, .2, .08, x, .1, -z, 0x3a2028, 0, 8)], 1); }); return { m, brasas, y: 0, p: deUV(u, v, ALTO) }; });
  S.chorros = chorrosDe(Q).map(c => {
    const y = 0, brasa = S.malla([tubo(.44, .44, .04, c.u, y + .11, -c.v, 0xff9a3c, 1, 10), caja(.8, .03, .1, c.u, y + .14, -c.v, 0x2a1a20), caja(.1, .03, .8, c.u, y + .14, -c.v, 0x2a1a20)], 1), boca = S.malla([tubo(.54, .58, .06, c.u, y + .07, -c.v, 0x2a1a20, 0, 10)]);
    const pilar = S.malla([cono(.46, 1.9, 0, .95, 0, 0xff7a2e, 1, 8), cono(.3, 1.5, 0, .75, .12, 0xffd86a, 1, 7), cono(.2, 2.3, .1, 1.15, 0, 0xffb838, 1, 6)], 1); pilar.position.set(c.u, ALTO, -c.v); const l = S.luz(c.u, c.v, 1.2, [1.6, .7, .2], 3, 0, 0); return { c, brasa, boca, pilar, l, p: deUV(c.u, c.v, ALTO + .1), es: '' };
  });
  S.losas = Q.braseros.map((k, i) => { const [u, v] = isla(k); S.malla([caja(1.5, .06, 1.5, u, ALTO + .02, -v, 0x3a2830)]); const on = S.malla(cifra(i + 1, u, v, ALTO + .14, 0xffc84a, 1, .8), 1), m = S.malla([caja(1.25, .12, 1.25, 0, 0, 0, 0xa88074), ...cifra(i + 1, 0, 0, .07, 0x3c2028, 0, .8)]); m.position.set(u, ALTO + .06, -v); return { u, v, m, on, p: deUV(u, v, ALTO + .2), l: S.luz(u, v, 1.4, [1.5, .75, .25], 3, 0, 0) }; });
  // El nido y sus braseros
  const N = [], [au, av] = FUEGO.ave; for (let i = 0; i < 22; i++) { const a = i / 22 * TAU; N.push(caja(.7, .14, .16, au + Math.cos(a) * .85, ALTO + .1 + (i % 3) * .08, -av + Math.sin(a) * .7, R.pick([0x5a3428, 0x7a4a30, 0x3c2420]), 0, -a + PI2 + R.r(-.3, .3))); } S.malla(N);
  S.braseros = FUEGO.teas.map(([u, v]) => { S.malla([tubo(.14, .24, .7, u, ALTO + .35, -v, 0x7a5856), tubo(.36, .22, .24, u, ALTO + .78, -v, 0x9a7468, 0, 9)]); const w = deUV(u, v); r.colliders.push({ x: w.x, z: w.z, r: .35 }); return { p: deUV(u, v, ALTO + .95), l: S.luz(u, v, 1.9, [1.5, .75, .25], 4, 0, 0) }; });
  S.subida = S.malla(tabla(subida(Q, .04)), 0, { STONE: 1 }); S.subida.position.y = -1; { const [a, b, c, d] = subida(Q); S.pSube = deUV((a + c) / 2, (b + d) / 2, ALTO); }
  S.sale = S.cuerda(iu - .55, iv - 1.45, ALTO); S.ave = deUV(...FUEGO.ave); S.alto = ALTO + .15; S.luz(0, 5.8, 2.6, [1.4, .7, .3], 5, 1.3); S.luz(iu, iv, 2.2, [1.2, .8, .5], 4, .8); for (const [u, v] of [[-3.7, -3.7], [0, -3.7], [3.7, -3.7], [-3.7, 0], [0, 0], [3.7, 0], [-5.5, 5], [5.5, 5]]) S.luz(u, v, .5, [1.3, .42, .12], 4.2, 1.1);
  // e: el estado de la sala; k: cuánto ha subido el último puente; calla: sin fuego
  S.tick = (dt, t, e, k, calla) => {
    S.puentes.forEach((q, i) => { const n = e.quedan[i], y = n ? ALTO - .1 + (n === 1 ? Math.sin(t * 5 + i) * .015 : 0) : -.6; q.m.position.y = q.y += (y - q.y) * Math.min(1, dt * (n ? 6 : 2.5)); q.brasas.forEach((b, j) => { b.visible = j < n; b.position.y = q.y; }); });
    for (const q of S.chorros) { const hay = e.quedan[q.c.k] > 0; q.es = calla || !hay ? '' : chorro(q.c, t); const f = q.es === 'fuego'; q.boca.position.y = q.brasa.position.y = S.puentes[q.c.k].y; q.pilar.visible = f; if (f) { q.pilar.scale.set(.9 + .2 * Math.sin(t * 31), .85 + .2 * Math.sin(t * 23 + q.c.u), .9 + .2 * Math.cos(t * 27)); q.pilar.rotation.y = t * 6; } q.brasa.visible = f || q.es === 'aviso' && Math.sin(t * 26) > -.3; q.l.base = f ? 1.8 : q.es ? .8 : 0; }
    S.losas.forEach((l, i) => { const si = i < e.van; l.on.visible = si; l.m.position.y = ALTO + (si ? .02 : .08); l.l.base = si ? 1.3 : 0; }); S.braseros.forEach((q, i) => { q.l.base = i < e.van ? 1.5 : 0; }); S.subida.position.y = -1 + (ALTO - .1 + 1) * k;
  }; return S;
}

// Lo que queda cuando el ave hace saltar el acertijo: el suelo de la sala, libre para pelear, con los restos alrededor
function claro(r, S, id, semilla) {
  const R = rng(semilla + 41), G = new THREE.Group(), P = [], E = []; G.rotation.y = Math.PI / 4; S.llano(); r.group.add(G); if (S.lava) S.lava.visible = false;
  for (let i = 0; i < 26; i++) {
    const a = i / 26 * TAU + R.r(-.08, .08), l = R.r(7, 8.2), u = Math.cos(a) * l, v = Math.sin(a) * l, k = R.r(.5, 1); if (r.suelo(...(w => [w.x, w.z])(deUV(u, v))) > -.4) continue;
    if (id === 'hielo') { P.push(caja(.9 * k, .6 * k, .8 * k, u, .25 * k, -v, 0x54708c, 0, R.r(0, 3), R.r(-.3, .3))); E.push(cono(.22 * k, 1.2 * k, u + .3, .55 * k, -v, 0xa8ecff, .35, 5), caja(.8 * k, .1, .7 * k, u, .56 * k, -v, 0xeaf8ff, .1, R.r(0, 3))); }
    else if (id === 'rayo') { if (i % 3) P.push(caja(.8 * k, .35, .6 * k, u, .16, -v, 0x4c5066, 0, R.r(0, 3), R.r(-.3, .3))); else { P.push(tubo(.22, .3, .5, u, .25, -v, 0x3a3e50), tubo(.07, .07, 1.1, u, .9, -v, 0x9a7a50)); E.push(bola(.17, u, 1.5, -v, 0xffd83c, .8)); } }
    else { P.push(caja(1 * k, .5 * k, .8 * k, u, .2 * k, -v, 0x4a323a, 0, R.r(0, 3), R.r(-.3, .3))); E.push(tubo(.7 * k, .7 * k, .03, u, .03, -v, 0xff8a2c, 1, 9)); }
  }
  const mete = (L, defs, q) => { if (!L.length) return; const m = new THREE.Mesh(merge(L), r.env.mat(defs, q)); m.frustumCulled = false; G.add(m); }; mete(P, { STONE: 1 }, 0); mete(E, {}, 1);
  const c = { hielo: [.5, .9, 1.2], rayo: [1.3, 1.1, .45], fuego: [1.4, .55, .2] }[id]; for (const [u, v] of [[-5, 3], [5, 3], [0, -5]]) S.luz(u, v, 2.4, c, 6.5, .8);
}
// Cada sala, con su claro: S.arena() cambia una cosa por la otra
export const sala = (id, r, semilla) => { const S = { hielo, rayo, fuego }[id](r, semilla); S.arena = () => claro(r, S, id, semilla); return S; };

// Las tres marcas que se encienden en el suelo al acabar en orden. k: cuánto se ven
export function marcas(r, p) {
  const G = new THREE.Group(); G.rotation.y = Math.PI / 4; G.position.copy(p).setY(.05); const M = ['hielo', 'rayo', 'fuego'].map((id, i) => { const m = new THREE.Mesh(merge(cifra(i + 1, (i - 1) * 1.9, 0, 0, parseInt(SALAS[id].color.slice(1), 16), 1, .9)), r.env.mat({}, 1)); m.frustumCulled = false; m.visible = false; G.add(m); return m; }); r.group.add(G); return { M, quita() { r.group.remove(G); for (const m of M) { m.geometry.dispose(); m.material.dispose(); } } };
}

