// La torre de los maestros: la explanada con la torre vista desde fuera y el interior de cada piso. Solo dibuja y dice dónde está cada cosa; las reglas, en roguelike/torre.js.
// Se trabaja de frente, como en santuarios.js: u a la derecha y v hacia el fondo; las piezas van en (u, alto, -v).
import { rng, TAU } from '../nucleo/util.js';
import { caja, tubo, bola, cono } from './muebles.js';
import { arco, aro, lisa, copa, farolPapel, tejadoCurvo, PARED } from './oriental.js';
import { base, deUV } from './santuarios.js';

const P2 = Math.PI / 2, ORO = 0xe8b040, NEGRO = 0x2c2430, ROJO = 0xc83c34, MAD = 0x6a4434;
// Un color de cada cosa por piso: el papel de las paredes, la tarima, los postes, las vigas, las tejas y la luz
export const PISOS = {
  cristales: { papel: 0xd88aff, suelo: [0x5c4478, 0x6a4f8a, 0x523c6c], poste: 0x8a4ac0, viga: 0x5a2c80, teja: 0x6a4a98, luz: [1.1, .6, 1.4] },
  bambu: { papel: 0xb4e878, suelo: [0x4a5a40, 0x56684a, 0x425238], poste: 0x5a3c78, viga: 0x3c2c54, teja: 0x4a6a5c, luz: [.7, 1.1, .6] },
  dojo: { papel: 0xffb070, suelo: [0xa8744c, 0x9c6a44, 0xb48058], poste: 0x8a3428, viga: 0x6a2820, teja: 0x8c3c3c, luz: [1.5, .85, .45] },
  noche: { papel: 0x6a8aff, suelo: [0x2c3048, 0x343a56, 0x262a40], poste: 0x2a2c48, viga: 0x1c1e34, teja: 0x3c4a7c, luz: [.5, .65, 1.35] },
  azotea: { papel: 0xffd86a, suelo: [0xb08850, 0xa47c48, 0xbc945a], poste: ROJO, viga: 0x9c2c30, teja: 0x3c5a7c, luz: [.5, .36, .22], cielo: true }
};
const DIBUJOS = Object.keys(PISOS);
// ---------- por fuera: el camino, el tenderete, la hoguera y la torre, con un piso de cada color. tonos: los dibujos de sus pisos, de abajo arriba
// Devuelve lo de base() y dónde está cada cosa: puerta, fuego, pedestales y grieta
export function torre(r, tonos) {
  const S = base(r, [[-8, -6.9, 8, .5], [-1.2, 0, 1.2, 1.3]], [0, -4.6]), T = tonos.map(k => PISOS[k]), R = rng(7), M = [], G = [], z0 = -5.2, choca = (u, z, q) => { const p = deUV(u, -z); r.colliders.push({ x: p.x, z: p.z, r: q }); };
  for (let i = 0; i < 9; i++) for (const q of [-1, 0, 1]) M.push(caja(1.1, .08, .78, q * 1.15, .03, 5.6 - i * .84, R.pick([0xb8a8b0, 0xa898a4, 0xc4b4b8])));
  M.push(...arco(3.9, 3, 0, 3.9, ROJO, .2));
  for (const q of [-1, 1]) for (const z of [2, -.4]) { M.push(tubo(.1, .16, 1.1, q * 2.5, .55, z, 0x9a96a4, 0, 6), caja(.6, .5, .6, q * 2.5, 1.3, z, 0x8a8694), cono(.6, .4, q * 2.5, 1.75, z, 0x6a6674, 0, 4)); G.push(caja(.36, .32, .64, q * 2.5, 1.3, z, 0xffd07a, .9)); S.luz(q * 2.5, -z, 1.3, [1.4, .9, .45], 3.2, 1); }
  // escalinata y basamento
  M.push(caja(9.4, .5, 6.4, 0, .25, z0, 0x9a8c98), caja(8.6, .4, 5.7, 0, .7, z0, 0xb0a2ac)); for (let i = 0; i < 4; i++) M.push(caja(2.6, .22, .36, 0, .11 + i * .22, z0 + 4.3 - i * .34, 0xc8bcc0));
  let y = .9; const W = [6.6, 5.7, 4.8, 3.9, 3], H = [2.3, 1.9, 1.75, 1.6, 1.5];
  T.forEach((t, i) => { const w = W[i], h = H[i], d = w * .62, f = z0 + d / 2;
    M.push(caja(w, h, d, 0, y + h / 2, z0, 0xe8dccc), caja(w + .1, .16, d + .1, 0, y + .08, z0, t.viga), caja(w + .1, .18, d + .1, 0, y + h - .1, z0, t.viga));
    const n = 5 - (i > 2 ? 2 : 0); for (let k = 0; k <= n; k++) M.push(caja(.18, h, .16, -w / 2 + .09 + k * (w - .18) / n, y + h / 2, f + .05, t.poste));
    for (let k = 0; k < n; k++) { const u = -w / 2 + .09 + (k + .5) * (w - .18) / n, a = (w - .18) / n - .3; if (!i && k === 2) { M.push(caja(a + .1, h * .8, .1, u, y + h * .42, f + .04, 0x4a2430), caja(.05, h * .8, .14, u, y + h * .42, f + .06, ORO)); continue; } G.push(caja(a, h * .55, .06, u, y + h * .5, f + .04, t.papel, .75)); M.push(caja(.05, h * .55, .1, u, y + h * .5, f + .05, t.viga), caja(a, .05, .1, u, y + h * .5, f + .05, t.viga)); }
    M.push(...tejadoCurvo(w * 1.42, d * 1.5, y + h, .62, 0, z0, t.teja, i === 4 ? .15 : .62)); for (const q of [-1, 1]) { const [a, b] = farolPapel(q * w * .68, y + h - .42, f + .5, .2, t.papel); M.push(...a); G.push(...b); }
    S.luz(0, -f - 1.1, y + h * .5, t.luz, 3.6, .9); y += h + .62; });
  M.push(tubo(.05, .08, 1.5, 0, y + .5, z0, ORO, 0, 6)); for (let i = 0; i < 5; i++) M.push(aro(.26 - i * .035, .04, 0, y + .15 + i * .2, z0, ORO, 0, 0, P2)); G.push(bola(.15, 0, y + 1.3, z0, 0xffe89a, 1));
  for (const q of [-1, 1]) { M.push(...copa(R, q * 6.4, 2.7, -1.6, 1.5, [0xf58ab4, 0xffbcd6]), tubo(.16, .3, 2.3, q * 6.4, 1.1, -1.6, 0x5e3c3a)); }
  for (const [n, x, z] of [['tienda_noren', -6, 1.6]]) { const q = PARED[n](R); for (const g of q.M) { g.translate(x, 0, z); M.push(g); } for (const g of q.G ?? []) { g.translate(x, 0, z); G.push(g); } }
  for (let i = 0; i < 7; i++) { const a = i / 7 * TAU; M.push(bola(.2, 6 + Math.cos(a) * .6, .12, 2.6 + Math.sin(a) * .6, 0x7a7280)); } for (const a of [0, 1, 2]) M.push(tubo(.08, .08, .9, 6, .18, 2.6, 0x5a3828, 0, 6, P2, a)); G.push(cono(.3, .8, 6, .6, 2.6, 0xff9a3c, 1, 6), cono(.17, .5, 6, .5, 2.75, 0xffe08a, 1, 6)); S.luz(6, -2.6, 1, [1.7, .9, .35], 4.5, 1.6);
  S.pedestales = [[-7, 3.3], [-5.5, 3.3], [-4, 3.3], [-6.3, 5.5], [-4.8, 5.5], [-3.3, 5.5], [3.3, 5.5], [4.8, 5.5]].map(([u, z]) => { M.push(caja(.9, .5, .9, u, .25, z, 0x8a7a88), caja(1.06, .12, 1.06, u, .55, z, 0xb0a2ac)); choca(u, z, .52); S.luz(u, -z, 1.5, [1.1, .85, .45], 2.4, .7); return deUV(u, -z, .62); });
  for (const q of [-1, 1]) { choca(q * 2.5, 2, .42); choca(q * 2.5, -.4, .42); choca(q * 1.95, 3.9, .3); } choca(6, 2.6, .8); for (const u of [-7, -6, -5]) choca(u, 1.6, .9);
  S.fuego = deUV(6, -2.6, .4); S.puerta = deUV(0, .9); S.grieta = deUV(5.6, -.2); S.malla(M); S.malla(G, 1); return S;
}
// ---------- por dentro. dibujo: cuál de PISOS; n: qué piso es, desde 0; ultimo: sin escalera ni brasero
// S.abre(de golpe): retira la reja de la escalera. S.sube, S.brasero: sus sitios. S.jefe: dónde espera quien lo guarda
export function piso(r, dibujo, n, ultimo) {
  const t = PISOS[dibujo], i = DIBUJOS.indexOf(dibujo), S = base(r, [[-6.5, -5, 6.5, 4.9]], [-3.2, -2.6]), R = rng(9 + n), F = [], M = [], G = [], k = 1.05, cielo = !!t.cielo, choca = (u, z, q) => { const p = deUV(u, -z); r.colliders.push({ x: p.x, z: p.z, r: q }); };
  for (let a = 0; a < 17; a++) for (let j = 0; j < 7; j++) { const x = Math.max(-6.9, -7.8 + j * 2.4 + (a % 2) * 1.1), b = Math.min(6.9, -5.44 + j * 2.4 + (a % 2) * 1.1); if (b - x > .1) F.push(caja(b - x, .08, .62, (x + b) / 2, .02, 5.2 - a * .66, R.pick(t.suelo))); } S.malla(F);
  M.push(caja(14.2, .5, .3, 0, .2, 5.7, t.viga)); for (const q of [-1, 1]) { M.push(caja(.3, .5, 11.4, q * 7.05, .2, .1, t.viga)); for (let a = 0; a < 6; a++) M.push(caja(.12, .9, .12, q * 6.9, .5, 4.6 - a * 1.9, t.poste)); M.push(caja(.1, .1, 10, q * 6.9, .9, 0, t.poste)); }
  G.push(aro(3.9, .05, 0, .09, 0, t.papel, .7, 0, P2), aro(1.5, .04, 0, .09, 0, t.papel, .6, 0, P2));
  if (!cielo) { for (let a = 0; a <= 7; a++) M.push(caja(.26, 3.5 * k, .26, -6.8 + a * 1.943, 1.75 * k, -5.35, t.poste)); for (let a = 0; a < 7; a++) { const u = -5.83 + a * 1.943; M.push(caja(1.75, .5, .12, u, .25, -5.4, t.viga)); G.push(caja(1.66, 2.3 * k, .06, u, .5 + 1.15 * k, -5.42, t.papel, .42)); for (const y of [.9, 1.6, 2.3]) M.push(caja(1.7, .05, .1, u, y * k + .2, -5.38, t.viga)); for (const x of [-.4, .4]) M.push(caja(.05, 2.3 * k, .1, u + x, .5 + 1.15 * k, -5.38, t.viga)); } M.push(caja(14.2, .24, .5, 0, 3.5 * k, -5.35, t.viga), caja(14.8, .18, 1, 0, 3.72 * k, -5.3, t.teja)); }
  const par = f => { for (const q of [-1, 1]) for (const z of [-3.9, 0, 3.6]) f(q * 5.9, z, q); }; if (!cielo) for (const q of [-1, 1]) for (const z of [-3.9, 0, 3.6]) choca(q * 5.9, z, .5);
  if (i === 0) { par((u, z) => { M.push(tubo(.3, .42, .5, u, .25, z, 0x3a2c54, 0, 8)); G.push(cono(.34, .8, u, 1.25, z, 0xe8a0ff, .8, 4), Object.assign(cono(.34, .5, u, .72, z, 0xb870f0, .8, 4, P2 * 2))); }); M.push(tubo(1.1, 1.2, .1, 0, 2, -5.1, ORO, 0, 20, P2)); G.push(tubo(.95, .95, .12, 0, 2, -5.06, 0xf0d0ff, .8, 20, P2), bola(.4, 0, 2, -5, 0x8a3ad8, .7)); }
  if (i === 1) { par((u, z) => { for (let a = 0; a < 5; a++) { const h = R.r(2, 3.6), x = u + R.r(-.5, .5), w = z + R.r(-.5, .5); M.push(tubo(.07, .09, h, x, h / 2, w, R.pick([0x7aa44c, 0x6a943c]), 0, 6), cono(.34, .7, x, h, w, 0x5cb048, 0, 5)); } }); for (const [u, z] of [[-3.8, 3.2], [3.9, 2.8], [-4.2, -2.6]]) { M.push(tubo(.95, 1.05, .1, u, .1, z, 0x3c3050, 0, 16)); G.push(tubo(.82, .82, .12, u, .11, z, 0xb060e0, .6, 16)); } M.push(caja(1.5, 2, .1, 0, 1.9, -5.15, 0x3c2c54)); G.push(cono(.42, .7, 0, 2, -5.05, 0xd070f0, .8, 4)); }
  if (i === 2) { par((u, z) => { M.push(tubo(.16, .22, 1.9, u, .95, z, 0x8a5a38, 0, 8), tubo(.28, .28, .7, u, 1.3, z, 0xd8c8a0, 0, 10), caja(1, .12, .12, u, 1.5, z, 0x8a5a38)); }); for (const u of [-3.9, 3.9]) { M.push(caja(1.2, 1, .9, u, .5, -3.9, 0x7c7480, 0, .3), caja(.9, .7, .8, u + .1, 1.3, -3.9, 0x948a94, 0, .8)); } M.push(caja(2.2, 1.5, .1, 0, 2.1, -5.15, 0xf0e4d0), tubo(.5, .5, .12, 0, 2.1, -5.1, ROJO, 0, 18, P2)); }
  if (i === 3) { G.push(bola(1.05, 0, 2.3, -5.3, 0xe8f0ff, 1)); par((u, z) => { M.push(tubo(.07, .11, 2, u, 1, z, 0x1c1828, 0, 6), caja(.55, .66, .55, u, 2.2, z, 0x1a1830), cono(.5, .32, u, 2.7, z, 0x141222, 0, 4)); G.push(caja(.36, .42, .58, u, 2.2, z, 0x8aa4ff, .8)); }); for (let a = 0; a < 40; a++) G.push(lisa(.14, .02, .09, R.r(-6, 6), .08, R.r(-4, 5), 0x8a9aff, .5, R.r(0, 3))); }
  if (cielo) { for (const q of [-1, 1]) { for (let a = 0; a < 70; a++) { const z = a / 69, x = q * (5.7 + Math.sin(z * 11) * .6), w = -4.7 + z * 8.8, h = .35 + (1 - z) ** 3 * 1.1 + Math.abs(Math.sin(z * 9)) * .55, e = .44 - z * .3; M.push(bola(e, x, h, w, a % 6 < 3 ? 0x2c8468 : 0x3a9c7c)); if (!(a % 4)) M.push(cono(.13, .4, x, h + e, w, ORO, 0, 5)); } M.push(caja(.95, .8, 1, q * 5.6, 1.75, -4.8, 0x3a9c7c), caja(.66, .34, .8, q * 5.6, 1.6, -4.1, 0x2c8468), caja(.56, .14, .7, q * 5.6, 1.33, -4.1, 0xf0e4d0)); for (const e of [-1, 1]) { M.push(cono(.09, .7, q * 5.5 + e * .3, 2.3, -5.2, ORO, 0, 5, 0, -e * .35)); G.push(bola(.1, q * 5.5 + e * .3, 1.75, -4.45, 0xffe040, 1)); } }
    M.push(caja(3.4, .3, 1.8, 0, .2, -4.2, 0x8a7a84), caja(2.6, .3, 1.4, 0, .5, -4.4, 0xa89aa0), caja(1.5, 2.1, .3, 0, 1.7, -4.9, ROJO), caja(1.7, .2, .4, 0, 2.8, -4.9, ORO), caja(1.4, .3, .9, 0, .9, -4.5, 0x9c2c30)); G.push(tubo(.4, .4, .08, 0, 2, -4.7, 0xffe07a, .9, 16, P2)); for (const u of [-3, 3]) { M.push(tubo(.5, .25, .6, u, .9, -4.4, 0x4a3a48, 0, 10), tubo(.14, .3, .7, u, .35, -4.4, 0x4a3a48)); G.push(cono(.36, .9, u, 1.6, -4.4, 0xff9a3c, 1, 6), cono(.2, .6, u, 1.45, -4.25, 0xffe08a, 1, 6)); S.luz(u, 4.4, 1.8, [1.8, 1, .4], 5, 1.6); } }
  S.malla(M); S.malla(G, 1); for (const [u, v] of [[-4, 1], [4, 1], [0, -3.4], [0, 3.6]]) S.luz(u, v, 3, t.luz, 6.5, .8);
  S.jefe = deUV(1.6, .6); if (ultimo) { for (const q of [-1, 1]) for (const z of [-4, -2.4, -.8, .8, 2.4, 4]) choca(q * 5.9, z, .9); for (const u of [-1.2, 0, 1.2, 3, -3]) choca(u, -4.3, .8); return S; }
  // La escalera al piso siguiente, pegada al fondo, con una reja hasta que se gana
  const E = [], V = [], L = []; for (let a = 0; a < 7; a++) E.push(caja(.62, .3 + a * .34, 1.5, 2.2 + a * .6, .15 + a * .17, -4.4, a % 2 ? 0x9a7048 : 0xb08858), caja(.64, .05, 1.54, 2.2 + a * .6, .32 + a * .34, -4.4, 0xd8b078)); for (let a = 0; a < 4; a++) E.push(tubo(.05, .05, 1, 2.4 + a * 1.1, .9 + a * .62, -3.62, t.poste, 0, 6)); E.push(caja(4.1, .1, .1, 4, 2.1, -3.62, t.poste, 0, 0, 0, .52)); S.malla(E);
  for (let a = 0; a < 5; a++) V.push(tubo(.05, .05, 1.9, 1.72, .95, -5.05 + a * .33, 0x4a4058, 0, 6)); for (const y of [.5, 1.5]) V.push(caja(.08, .1, 1.5, 1.72, y, -4.4, 0x5a4e6c)); const reja = S.malla(V); L.push(caja(.1, .34, .3, 1.5, 2.3, -3.7, 0xffe08a, 1), lisa(1, .02, 1.3, 1.1, .1, -4.4, 0xffe08a, .8)); const luz = S.malla(L, 1); luz.visible = false; const foco = S.luz(1.4, 4.3, 1.8, [1.6, 1.2, .5], 4, 0);
  for (let a = 0; a < 7; a++) choca(2.2 + a * .6, -4.4, .8); S.sube = deUV(1.1, 3.9); S.abre = q => { luz.visible = true; foco.base = 1.5; reja.position.y = 0; if (q) reja.visible = false; }; S.reja = reja;
  // El brasero, apagado hasta que se gana
  M.length = 0; M.push(tubo(.62, .34, .5, -4.2, .62, -3.3, 0x4a3a48, 0, 10), tubo(.16, .36, .5, -4.2, .25, -3.3, 0x3a2c38, 0, 8), tubo(.5, .5, .06, -4.2, .86, -3.3, 0x2a1c24, 0, 10)); S.malla(M); choca(-4.2, -3.3, .6); S.brasero = deUV(-4.2, 3.3, .9); return S;
}

// ---------- las salas del piso. No tienen puertas: se pasa de una a otra con un fundido. En el mapa van una encima de otra
const LADO = 11;
const sala = (id, tipo, n, semilla, tema, x) => ({ id, tipo, nombre: '', tema, filas: Array(LADO).fill('#'.repeat(LADO)), ci: 5, cj: 5, puertas: [], props: [], torre: { n }, sinVasijas: true, sinAdornos: true, sinVecino: true, prof: n + 1, orden: n, semilla: semilla % 1e6 + 97 * n, x: n * 70, z: 0, w: LADO, h: LADO, rejilla: { x: -7 * n, y: -7 * n }, ...x });
// pisos: [{ tema, dibujo }], de abajo arriba. El último es el del jefe de la planta
export function pisoTorre(semilla, tema, pisos) {
  const S = [sala('i', 'inicio', 0, semilla, tema), ...pisos.map((p, i) => { const fin = i === pisos.length - 1; return sala(fin ? 'j' : 'p' + (i + 1), fin ? 'jefe' : 'maestro', i + 1, semilla, p.tema, { grande: true }); })];
  return { semilla, torre: true, rejilla: { w: 90, h: 90 }, flujo: null, temas: [tema], salas: S, enlaces: [], inicio: 'i', jefe: 'j' };
}
// Dónde se aparece al subir a un piso, dónde se empieza en la explanada y los dos puntos por los que pasa la cámara al enseñar la torre
export const ENTRA = () => deUV(-3.2, -2.6), LLEGA = () => deUV(0, -4.6), VISTA = () => [deUV(0, 3, 1.5), deUV(0, 5, 11)];
