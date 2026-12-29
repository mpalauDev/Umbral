// OJO, DESTRIPA: las tres salas de las aves. Aquí solo se dibujan y se mueven sus piezas; los planos, en roguelike/aves.js; qué pasa, en roguelike/santuarios.js.
// Todo va girado para verse recto en pantalla: u, a la derecha; v, hacia el fondo.
import * as THREE from '../vendor/three.module.min.js';
import { RIGHT, BACK } from '../render/gfx.js';
import { rng, TAU } from '../nucleo/util.js';
import { merge } from './world.js';
import { caja, tubo, bola, cono } from './muebles.js';
import { SALAS, HIELO, RAYO, FUEGO, bordeDe, chispas, chorro } from '../roguelike/aves.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), PI2 = Math.PI / 2, LADO = 11;
export const deUV = (u, v, y = 0) => V(0, y, 0).addScaledVector(RIGHT, u).addScaledVector(BACK, v), aUV = p => [p.x * RIGHT.x + p.z * RIGHT.z, p.x * BACK.x + p.z * BACK.z];
// La sala de un ave, sin puertas y muy lejos del piso: se llega y se sale con un fundido
export const salaAve = (id, semilla) => ({ id: 'origen_ave_' + id, tipo: 'ave', ave: id, paso: 0, nombre: SALAS[id].nombre, tema: SALAS[id].tema, filas: Array(LADO).fill('#'.repeat(LADO)), ci: 5, cj: 5, puertas: [], props: [], oculta: true, sinVasijas: true, sinAdornos: true, prof: 1, orden: 950, semilla: (semilla % 1e6) + 17 * SALAS[id].cifra, x: 400, z: 520, w: LADO, h: LADO, rejilla: { x: 300, y: 200 } });

// Lo que comparten: el grupo girado, la cuerda para salir y el suelo que se pisa. suelo: rectángulos; se puede cambiar luego con S.pisa(L)
function base(r, suelo, inicio) {
  const G = new THREE.Group(); G.rotation.y = Math.PI / 4; r.group.add(G); let borde = suelo ? bordeDe(suelo) : null; if (borde) r.suelo = (x, z) => borde(...aUV({ x, z }));
  const malla = (L, id = 0, defs = {}, a = G) => { const m = new THREE.Mesh(merge(L), r.env.mat(defs, id)); if (defs.STONE) m.material.uniforms.uMoss.value = .9; m.frustumCulled = false; a.add(m); return m; }, luz = (u, v, y, c, rad, i, slow = 1) => { const l = { p: deUV(u, v, y), c, r: rad, i, base: i, fl: u * 3 + v, slow }; r.lights.push(l); return l; };
  const cuerda = (u, v, y = 0) => { const L = [tubo(.05, .05, 7, u, 3.7, -v, 0xd8b888)]; for (let k = 0; k < 8; k++) L.push(bola(.1, u, y + .5 + k * .8, -v, 0xb08a5c)); malla(L); malla([tubo(.62, .62, .03, u, y + .03, -v, 0xffe8b0, .55, 16)], 1); luz(u, v, 1.6, [1.1, .95, .6], 3.4, 1); return deUV(u, v); };
  return { G, malla, luz, cuerda, inicio: deUV(...inicio), pisa: L => { borde = bordeDe(L); } };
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
  // El único bloque que se mueve
  const bx = M.map(f => f.indexOf('B')), by = bx.findIndex(x => x >= 0); S.bloque = S.malla([caja(1.28, 1.1, 1.28, 0, .6, 0, 0x7ce0f8, .22), caja(1.06, .06, 1.06, 0, 1.17, 0, 0xe8fcff, .4), ...[[0, .66], [.66, 0]].flatMap(([a, b]) => [caja(a ? .04 : .12, .55, a ? .12 : .04, a, .6, b, 0xffffff, .9), caja(a ? .04 : .6, .1, a ? .6 : .04, a, .92, b, 0xffffff, .5), caja(a ? .04 : .6, .1, a ? .6 : .04, a, .28, b, 0xffffff, .5)])], 1);
  S.ponBloque = (x, y) => { const [u, v] = enCelda(x, y); S.bloque.position.set(u, 0, -v); }; S.ponBloque(bx[by], by);
  S.malla([caja(K, .1, K * 1.1, enCelda(ini, 9)[0], .05, 5 * K, 0xeaf6ff)]); S.sale = S.cuerda(...enCelda(ini, 9)); S.luz(pu, pv, 2.6, [.5, .9, 1.2], 5, .5); S.luz(-4, 0, 2.5, [.4, .75, 1], 7, .35); S.luz(4, -2, 2.5, [.4, .75, 1], 7, .35); S.tick = () => { }; return S;
}

// ---------- II
const AZUL = 0x6ad8ff, ORO = 0xffd83c;
export function rayo(r, semilla) {
  const Q = RAYO.suelo, S = base(r, Object.values(Q), RAYO.inicio), R = rng(semilla + 9), P = [], F = [], g = 0x4a4e62, pared = (a, b, c, d, h = .95) => P.push(caja(c - a, h, d - b, (a + c) / 2, h / 2, -(b + d) / 2, 0x4c5066), caja(c - a + .06, .12, d - b + .06, (a + c) / 2, h, -(b + d) / 2, 0x7a7e96));
  for (let v = -6.3; v < 7; v += 1.1) for (let u = -6.05; u < 6.6; u += 1.1) F.push(caja(1.06, .06, 1.06, u, .01, -v, R.pick([g, 0x444858, 0x505468])), ...(R() < .25 ? [caja(.8, .02, .8, u, .045, -v, 0x3a3e50)] : []));
  pared(-6.95, .2, -5.2, 1.85); pared(-3.4, .2, -1, 1.85); pared(1, .2, 3.4, 1.85); pared(5.2, .2, 6.95, 1.85); pared(-2.7, 1.85, -1.95, 6.95); pared(1.95, 1.85, 2.7, 6.95); pared(-7, 6.6, 7, 7.1, 1.1); pared(-7.1, -7.1, -6.6, 7.1, .55); pared(6.6, -7.1, 7.1, 7.1, .55); pared(-7, -7.3, 7, -6.85, .3);
  // Bobinas del fondo
  for (const u of [-6.2, 6.2]) { P.push(tubo(.5, .6, .5, u, 1.3, -6.95, 0x3a3e50), tubo(.16, .16, 1.5, u, 2.2, -6.95, 0x9a7a50)); for (let k = 0; k < 5; k++) P.push(tubo(.34, .34, .1, u, 1.7 + k * .24, -6.95, 0xc87848, 0, 12)); P.push(bola(.32, u, 3.1, -6.95, 0xa8aec4)); }
  for (const c of RAYO.cables) { const l = c.a - c.de, m = (c.a + c.de) / 2; P.push(caja(l, .1, .3, m, .07, -c.v, 0x1c1e2a), caja(l, .05, .1, m, .13, -c.v, 0x6a5a2c)); for (const u of [c.de + .15, c.a - .15]) P.push(caja(.4, .45, .55, u, .22, -c.v, 0x7a7e96)); }
  S.malla(F); S.malla(P, 0, {}); S.malla(cifra(2, 0, -4.95, .06, 0xffe88a, .35, .8), 1);
  S.chispas = RAYO.cables.map(c => ({ c, L: Array.from({ length: Math.ceil((c.a - c.de) / c.sep) + 1 }, () => { const m = S.malla([bola(.26, 0, .34, 0, 0xfffcc0, 1), caja(.7, .05, .05, 0, .34, 0, ORO, 1, .4, .2, .5), caja(.7, .05, .05, 0, .34, 0, ORO, 1, 1.4, 0, -.6), caja(.05, .7, .05, 0, .36, 0, 0xffffff, 1, .3, .5)], 1); return m; }) })); S.luzC = RAYO.cables.map(c => S.luz(0, c.v, .6, [1.4, 1.15, .4], 2.6, 1.3));
  // Arcos: dos postes y tres rayos entre ellos
  const arco = (u, c) => { S.malla([...[-1, 1].flatMap(q => [tubo(.13, .2, 1.3, u + q * .95, .65, -1.3, 0x8a8ea6), bola(.2, u + q * .95, 1.4, -1.3, c, .5)])]); const on = S.malla([.3, .7, 1.1].flatMap((y, k) => Array.from({ length: 6 }, (_, i) => caja(.36, .07, .07, u - .78 + i * .31, y + (i % 2 ? .08 : -.08), -1.3, i % 2 ? 0xffffff : c, 1, 0, 0, (i % 2 ? -.5 : .5)))), 1), l = S.luz(u, 1.2, .8, c === AZUL ? [.5, 1.1, 1.5] : [1.5, 1.2, .4], 3, 1.4); return { on, l, u }; };
  S.arcoA = arco(-4.3, AZUL); S.arcoB = arco(4.3, ORO);
  const reja = (u, v, w) => { const L = [caja(w, .1, .12, u, .95, -v, 0x8a8ea6), caja(w, .1, .12, u, .35, -v, 0x8a8ea6)]; for (let q = -w / 2 + .12; q < w / 2; q += .28) L.push(tubo(.05, .05, 1.25, u + q, .62, -v, 0xa8acc4, 0, 6)); return S.malla(L); }; S.rejaB = reja(4.3, 2, 1.9); S.rejaC = reja(0, 1.5, 2.1);
  // La jaula: solo postes, para que se vea quién hay dentro
  const J = []; for (const u of [-1.75, 1.75]) for (const v of [2.3, 6.3]) J.push(tubo(.08, .08, 2.6, u, 1.3, -v, 0x9a9eb6, 0, 6), bola(.15, u, 2.65, -v, ORO, .4)); for (const v of [2.3, 6.3]) J.push(caja(3.5, .07, .07, 0, 2.5, -v, 0x9a9eb6)); for (const u of [-1.75, 1.75]) J.push(caja(.07, .07, 4, u, 2.5, -4.3, 0x9a9eb6)); S.malla(J);
  S.botones = RAYO.botones.map(([u, v], i) => { S.malla([caja(1.7, .08, 1, u, .05, -v, 0x2a2c3a)]); return { u, v, on: S.malla([caja(1.4, .12, .74, 0, 0, 0, i ? ORO : AZUL, .6), caja(.5, .03, .3, 0, .08, 0, 0xffffff, .8)], 1), k: 0 }; });
  S.gen = Object.fromEntries(Object.entries(RAYO.generadores).map(([k, [u, v]]) => { const c = k === 'A' ? AZUL : ORO; S.malla([caja(1.3, .9, .9, u, .45, -v, 0x5a5e76), caja(1.44, .14, 1.04, u, .95, -v, 0x8a8ea6), tubo(.3, .3, .5, u, 1.2, -v, 0x3a3e50), caja(.24, .06, .03, u - (k === 'A' ? 0 : .16), .55, -v + .47, 0xffffff, .6)]); r.colliders.push({ ...(({ x, z }) => ({ x, z }))(deUV(u, v)), r: .62 }); const q = Math.sign(u); return [k, { u, v, p: deUV(u, v), rueda: (() => { const m = S.malla([...[0, 1, 2].map(i => caja(.9, .1, .12, 0, 0, 0, 0xd0d4e8, .1, i * 1.047))]); m.position.set(u, 1.5, -v); return m; })(), on: S.malla([caja(.7, .16, .03, u, .45, -v + .47, c, 1), tubo(.32, .32, .12, u, 1.3, -v, c, 1), caja(Math.abs(u) + .1, .14, .14, u / 2, 1.22, -6.85, c, 1), caja(.14, .14, 6.95 - v, u, 1.22, -(6.95 + v) / 2, c, 1), caja(.14, .14, 1.3, q * .12, 1.22, -6.3, c, 1)], 1), l: S.luz(u, v, 1.6, k === 'A' ? [.5, 1.1, 1.5] : [1.5, 1.2, .4], 4.5, 0) }]; }));
  S.sale = S.cuerda(-1.9, -6.1); S.ave = deUV(...RAYO.ave); S.alto = .1; S.luz(0, 4.6, 2.4, [1.3, 1.1, .5], 5, 1.4); S.luz(0, -5.6, 2.4, [.7, .75, 1], 6, 1);
  // e: { polo, A, B }; ab: qué tramos están abiertos; apagado: sin corriente
  S.tick = (dt, t, e, ab, apagado) => {
    S.chispas.forEach(({ c, L }, i) => { const U = apagado ? [] : chispas(c, t); L.forEach((m, k) => { m.visible = k < U.length; if (!m.visible) return; m.position.set(U[k], 0, -c.v); m.rotation.y = t * 9 + k; m.scale.setScalar(.85 + .3 * Math.abs(Math.sin(t * 23 + k * 2))); }); const l = S.luzC[i]; l.base = apagado ? 0 : 1.3; const p = deUV(U[U.length >> 1] ?? 0, c.v, .6); (l.p0 ??= l.p.clone()).copy(p); l.p.copy(p); });
    for (const [a, on] of [[S.arcoA, e.polo === 0], [S.arcoB, e.polo === 1]]) { const v = on && !apagado; a.on.visible = v && Math.sin(t * 47) > -.8; a.on.position.y = Math.sin(t * 31) * .04; a.l.base = v ? 1.4 : 0; }
    for (const [m, on] of [[S.rejaB, e.A], [S.rejaC, ab.C]]) m.position.y += ((on ? -1.5 : 0) - m.position.y) * Math.min(1, dt * 5);
    S.botones.forEach((b, i) => { b.on.position.set(b.u, .1 - b.k * .07, -b.v); });
    for (const k of ['A', 'B']) { const q = S.gen[k], v = e[k] && !apagado; q.on.visible = v; q.l.base = v ? 1.5 : 0; if (v) q.rueda.rotation.y += dt * 7; }
  }; return S;
}

// ---------- III
export const ALTO = .4;
export function fuego(r, semilla) {
  const Q = FUEGO.suelo, L0 = Object.values(Q), S = base(r, L0, FUEGO.inicio), R = rng(semilla + 13), P = [], borde = bordeDe(L0), piedra = (u, v, q, e = 0) => P.push(caja(q, ALTO + .1, q, u, ALTO / 2 - .04 + R.r(-.03, .015) + e, -v, R.pick([0x6a4c50, 0x7a5856, 0x5c4248, 0x745050]), 0, R.r(-.03, .03))); r.alza = ALTO;
  { const m = new THREE.PlaneGeometry(LADO * 2 - 2, LADO * 2 - 2); m.rotateX(-PI2); const n = m.attributes.position.count; m.setAttribute('acol', new THREE.BufferAttribute(new Float32Array(n * 4).fill(1), 4)); const lava = new THREE.Mesh(m, r.env.mat({ LAVA: 1 }, 1)); lava.position.set(.8, .07, .8); lava.frustumCulled = false; r.group.add(lava); }
  for (let v = -7; v < 7.3; v += .72) for (let u = -6.7; u < 7; u += .72) if (borde(u, v) < .02) piedra(u, v, .74);
  // Peñascos sueltos en la lava, lejos del camino
  for (let i = 0; i < 46; i++) { const u = R.r(-10, 10), v = R.r(-10, 10); if (Math.abs(u) + Math.abs(v) > 13 || borde(u, v) < 1 || bordeDe([FUEGO.puente])(u, v) < .8) continue; const k = R.r(.3, .8); P.push(caja(k * 1.4, k, k * 1.2, u, k * .3, -v, R.pick([0x4a323a, 0x3c2830]), 0, R.r(0, 3), R.r(-.2, .2))); }
  S.malla(P, 0, { STONE: 1 }); S.malla(cifra(3, 0, -5.55, ALTO + .06, 0xffb060, .5, .7), 1);
  S.chorros = FUEGO.chorros.map(c => {
    const y = ALTO + .03; S.malla([tubo(.6, .66, .08, c.u, y, -c.v, 0x2a1a20, 0, 10), ...Array.from({ length: c.n }, (_, i) => bola(.07, c.u + (i - (c.n - 1) / 2) * .22, y + .05, -c.v + .72, 0xffd08a, .9))]); const brasa = S.malla([tubo(.44, .44, .04, c.u, y + .05, -c.v, 0xff9a3c, 1, 10), caja(.8, .03, .1, c.u, y + .08, -c.v, 0x2a1a20), caja(.1, .03, .8, c.u, y + .08, -c.v, 0x2a1a20)], 1);
    const pilar = S.malla([cono(.46, 1.9, 0, .95, 0, 0xff7a2e, 1, 8), cono(.3, 1.5, 0, .75, .12, 0xffd86a, 1, 7), cono(.2, 2.3, .1, 1.15, 0, 0xffb838, 1, 6)], 1); pilar.position.set(c.u, ALTO, -c.v); const l = S.luz(c.u, c.v, 1.2, [1.6, .7, .2], 3.2, 0, 0); return { c, brasa, pilar, l, p: deUV(c.u, c.v, ALTO + .1), es: '' };
  });
  S.losas = FUEGO.islas.map(([u, v], i) => { S.malla([caja(1.5, .06, 1.5, u, ALTO + .02, -v, 0x3a2830)]); const on = S.malla(cifra(i + 1, u, v, ALTO + .14, 0xffc84a, 1, .8), 1), m = S.malla([caja(1.25, .12, 1.25, 0, 0, 0, 0x9a7468), ...cifra(i + 1, 0, 0, .07, 0x5a3c40, 0, .8)]); m.position.set(u, ALTO + .06, -v); return { u, v, m, on }; });
  // El nido y sus braseros
  const N = []; for (let i = 0; i < 22; i++) { const a = i / 22 * TAU; N.push(caja(.7, .14, .16, FUEGO.ave[0] + Math.cos(a) * .85, ALTO + .1 + (i % 3) * .08, -FUEGO.ave[1] + Math.sin(a) * .7, R.pick([0x5a3428, 0x7a4a30, 0x3c2420]), 0, -a + PI2 + R.r(-.3, .3))); } S.malla(N);
  S.braseros = FUEGO.braseros.map(([u, v]) => { S.malla([tubo(.14, .24, .7, u, ALTO + .35, -v, 0x7a5856), tubo(.4, .24, .24, u, ALTO + .78, -v, 0x9a7468, 0, 9)]); const w = deUV(u, v); r.colliders.push({ x: w.x, z: w.z, r: .4 }); return { p: deUV(u, v, ALTO + .95), l: S.luz(u, v, 1.9, [1.5, .75, .25], 4, 0, 0) }; });
  const [a, b, c, d] = FUEGO.puente, B = []; for (let u = a + .4; u < c; u += .62) for (const q of [-.42, .42]) B.push(caja(.58, .4, .82, u, 0, -(b + d) / 2 + q, R.pick([0x8a6860, 0x9a7468]), 0, R.r(-.04, .04))); S.puente = S.malla(B, 0, { STONE: 1 }); S.puente.position.y = -1; S.abrePuente = () => S.pisa([...L0, FUEGO.puente]);
  S.sale = S.cuerda(-1.05, -6.9, ALTO); S.ave = deUV(...FUEGO.ave); S.alto = ALTO + .15; S.luz(0, 0, 2.6, [1.4, .7, .3], 6, 1.5); for (const [u, v] of [[-2.8, -3.6], [2.8, -3.6], [-2.6, 2.6], [2.6, 2.6], [5, -5.5], [-8, 3], [8, 3]]) S.luz(u, v, .5, [1.3, .42, .12], 4.6, 1.1);
  // on: braseros encendidos; k: cuánto ha subido el puente; calla: sin fuego
  S.tick = (dt, t, on, k, calla) => {
    for (const q of S.chorros) { q.es = calla ? '' : chorro(q.c, t); const f = q.es === 'fuego'; q.pilar.visible = f; if (f) { q.pilar.scale.set(.9 + .2 * Math.sin(t * 31), .85 + .2 * Math.sin(t * 23 + q.c.u), .9 + .2 * Math.cos(t * 27)); q.pilar.rotation.y = t * 6; } q.brasa.visible = f || q.es === 'aviso' && Math.sin(t * 26) > -.3; q.l.base = f ? 2 : q.es ? .8 : 0; }
    S.losas.forEach((l, i) => { l.on.visible = on[i]; l.m.position.y = ALTO + (on[i] ? .02 : .08); }); S.braseros.forEach((q, i) => { q.l.base = on[i] ? 1.6 : 0; }); S.puente.position.y = -1 + (ALTO - .16 + 1) * k;
  }; return S;
}

// Las tres marcas que se encienden en el suelo al acabar en orden. k: cuánto se ven
export function marcas(r, p) {
  const G = new THREE.Group(); G.rotation.y = Math.PI / 4; G.position.copy(p).setY(.05); const M = ['hielo', 'rayo', 'fuego'].map((id, i) => { const m = new THREE.Mesh(merge(cifra(i + 1, (i - 1) * 1.9, 0, 0, parseInt(SALAS[id].color.slice(1), 16), 1, .9)), r.env.mat({}, 1)); m.frustumCulled = false; m.visible = false; G.add(m); return m; }); r.group.add(G); return { M, quita() { r.group.remove(G); for (const m of M) { m.geometry.dispose(); m.material.dispose(); } } };
}

