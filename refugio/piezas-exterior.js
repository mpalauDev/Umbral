// Piezas grandes del exterior del Refugio: la fachada de la casa, el pabellón del Salón de la Fama, el barco de expedición y los árboles.
// Cada función devuelve geometrías ya pintadas: { M: mates, G: brillantes, L: luces [{ p, c, r, i }] }. No crean mallas, salvo barco().
import * as THREE from '../vendor/three.module.min.js';
import { mat } from '../render/gfx.js';
import { TAU } from '../nucleo/util.js';
import { col, at, merge } from '../escenario/world.js';
import { caja, tubo, bola, cono, cupula } from '../escenario/muebles.js';
import { tono, lisa, aro } from '../escenario/oriental.js';

const PI2 = Math.PI / 2, PIEDRA = [0x9a8494, 0x8a7488, 0xac94a0], MADERA = 0x7a5438, VIGA = 0x5a3c2c, YESO = 0xf0dcc0, LUZ = 0xffd070;
export const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const mueve = (L, x, y, z, ry = 0) => { const m = new THREE.Matrix4().makeRotationY(ry).setPosition(x, y, z); for (const g of L) g.applyMatrix4(m); return L; };

// Tejado a dos aguas con la cumbre a lo largo de x, de tejas en hiladas. w: largo; d: fondo entero; y: altura del alero; h: hasta la cumbre
export function dosAguas(R, w, d, y, h, x, z, c, n = 7) {
  const M = [], a = Math.atan2(h, d / 2), l = Math.hypot(h, d / 2) / n; for (const q of [-1, 1]) for (let j = 0; j < n; j++) { const t = (j + .5) / n, N = Math.round(w / .55); for (let i = 0; i < N; i++) M.push(lisa(w / N * .97, .11, l * 1.16, x - w / 2 + w * (i + .5) / N, y + h * t + .05 + R() * .03, z + q * d / 2 * (1 - t), tono(c, R.r(.84, 1.12)), 0, 0, q * a)); }
  M.push(caja(w + .16, .2, .26, x, y + h + .1, z, tono(c, .7))); for (const s of [-1, 1]) for (const q of [-1, 1]) M.push(lisa(.14, .2, Math.hypot(h, d / 2) + .12, x + s * w / 2, y + h / 2 - .02, z + q * d / 4, VIGA, 0, 0, q * a)); return M;
}
const triangulo = (w, h, d, x, y, z, c, ry = 0) => { const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(0, h); s.closePath(); return col(at(new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }).translate(0, 0, -d / 2), x, y, z, ry), c); };
// Ventana de luz cálida con cruceta, contraventanas y macetero. Mira a +z
function ventana(R, x, y, z, w = .8, h = 1, flores = true) {
  const M = [caja(w + .22, .1, .16, x, y + h / 2 + .06, z + .03, VIGA), caja(w + .26, .12, .24, x, y - h / 2 - .05, z + .07, VIGA), lisa(.06, h, .06, x, y, z + .07, VIGA), lisa(w, .06, .06, x, y + .06, z + .07, VIGA)], G = [caja(w, h, .06, x, y, z + .02, LUZ, .8)];
  for (const q of [-1, 1]) { M.push(caja(w * .42, h + .08, .07, x + q * (w * .73 + .04), y, z + .05, 0x3c7c80)); for (let i = 0; i < 4; i++) M.push(lisa(w * .32, .05, .03, x + q * (w * .73 + .04), y - h * .34 + i * h * .23, z + .1, 0x2c6068)); }
  if (flores) { M.push(caja(w + .1, .2, .24, x, y - h / 2 - .2, z + .18, 0x8a5438)); for (let i = 0; i < 6; i++) { const a = x - w / 2 + w * (i + .5) / 6; M.push(bola(.11, a, y - h / 2 - .08, z + .2, 0x4c8a3c)); G.push(bola(.07, a + R.r(-.04, .04), y - h / 2 + .04, z + .25, R.pick([0xff7a8a, 0xffd45a, 0xffffff, 0xff9ad8]), .25)); } } return { M, G };
}
const farolPared = (x, y, z) => ({ M: [lisa(.06, .06, .34, x, y + .28, z + .16, 0x3a2c40), cono(.17, .14, x, y + .2, z + .3, 0x3a2c40, 0, 4), caja(.22, .05, .22, x, y - .17, z + .3, 0x3a2c40)], G: [caja(.16, .26, .16, x, y, z + .3, LUZ, 1)] });

// La casa vista desde fuera: planta baja de piedra, piso de entramado, tejado de teja y la chimenea de la Fragua. La puerta queda en (0, 0) mirando a +z
export function casa(R, estandartes = []) {
  const M = [], G = [], W = 8, D = 5, pon = q => { M.push(...q.M); G.push(...q.G); };
  // planta baja, sillar a sillar por las dos caras que se ven
  for (let j = 0; j < 5; j++) { for (let i = 0; i < 9; i++) { const x = -W / 2 + (i + .5) * W / 9 + (j % 2 ? .22 : 0); if (Math.abs(x) < 1.02 && j < 4 || x > W / 2 - .2) continue; M.push(caja(W / 9 * .97, .5, .5, x, .25 + j * .5, -.25 + R.r(-.03, .05), R.pick(PIEDRA))); } for (let i = 0; i < 6; i++) M.push(caja(.5, .5, D / 6 * .97, W / 2 - .25 + R.r(-.03, .05), .25 + j * .5, -D + (i + .5) * D / 6 + (j % 2 ? .1 : -.05), R.pick(PIEDRA))); }
  M.push(caja(W - .4, 2.5, D - .4, 0, 1.25, -D / 2 - .1, PIEDRA[1]), caja(W + .5, .22, D + .5, 0, 2.6, -D / 2, VIGA));
  // piso de arriba, de yeso y vigas, y los hastiales
  M.push(caja(W + .1, 1.9, D + .1, 0, 3.6, -D / 2, YESO)); for (let i = 0; i <= 6; i++) M.push(caja(.17, 1.9, .1, -W / 2 + i * W / 6, 3.6, .1, VIGA)); for (let i = 0; i <= 3; i++) M.push(caja(.1, 1.9, .17, W / 2 + .1, 3.6, -D + i * D / 3, VIGA)); for (const y of [2.75, 4.5]) M.push(caja(W + .2, .15, .1, 0, y, .1, VIGA), caja(.1, .15, D + .2, W / 2 + .1, y, -D / 2, VIGA)); for (const q of [-1, 1]) M.push(lisa(.13, 1.75, .08, q * W * .416, 3.6, .11, VIGA, 0, 0, 0, q * .6));
  M.push(triangulo(D + .1, 2.3, .16, W / 2, 4.55, -D / 2, YESO, PI2), triangulo(D + .1, 2.3, .16, -W / 2, 4.55, -D / 2, YESO, PI2), caja(.1, 2, .16, W / 2 + .12, 5.4, -D / 2, VIGA)); { const v = ventana(R, 0, 0, 0, .6, .6, false); mueve([...v.M, ...v.G], W / 2 + .1, 5.15, -D / 2, PI2); pon(v); } { const v = ventana(R, 0, 0, 0, .8, .95); mueve([...v.M, ...v.G], W / 2 + .06, 1.4, -D / 2, PI2); pon(v); }
  M.push(...dosAguas(R, W + 1.1, D + 1.6, 4.35, 2.65, 0, -D / 2, 0xa8484c, 9));
  // buhardilla
  M.push(caja(1.5, 1.1, 1.6, -2.1, 5.3, -.75, YESO), caja(1.62, .12, .1, -2.1, 4.85, .08, VIGA)); pon(ventana(R, -2.1, 5.35, .06, .62, .62, false)); { const T = dosAguas(R, 2.1, 1.9, 0, .8, 0, 0, 0xa8484c, 3); mueve(T, -2.1, 5.85, -.75, PI2); M.push(...T, triangulo(1.6, .75, .12, -2.1, 5.85, .05, YESO)); }
  // chimenea
  for (let j = 0; j < 9; j++) M.push(caja(1 - (j > 6 ? -.12 : 0), .4, 1, 2.5, 4.7 + j * .4, -D / 2 - .9, PIEDRA[j % 3])); M.push(tubo(.2, .26, .5, 2.5, 8.5, -D / 2 - .9, 0xa8684c, 0, 8));
  // puerta con arco, escalón y porche
  for (let k = 0; k <= 8; k++) { const a = Math.PI * k / 8; M.push(at(caja(.42, .4, .7, 0, 0, 0, k === 4 ? 0xd8b0a0 : PIEDRA[k % 2 * 2]), Math.cos(a) * 1.12, 1.55 + Math.sin(a) * 1.05, .02, 0, 0, a - PI2)); } for (const q of [-1, 1]) for (let k = 0; k < 3; k++) M.push(caja(.44, .5, .72, q * 1.12, .25 + k * .5, .02, PIEDRA[k % 2]));
  M.push(caja(1.8, 1.6, .16, 0, .8, .02, 0x5a3424), col(at(new THREE.CylinderGeometry(.9, .9, .16, 18, 1, false, -PI2, Math.PI), 0, 1.58, .02, 0, PI2), 0x5a3424)); for (let i = 0; i < 5; i++) M.push(lisa(.31, 2.05 - Math.abs(i - 2) * .16, .06, -.68 + i * .34, 1.03 - Math.abs(i - 2) * .06, .12, i % 2 ? 0x8a5a34 : 0x9c6840)); for (const y of [.5, 1.4]) M.push(lisa(1.66, .1, .04, 0, y, .17, 0x3a2c40)); G.push(bola(.08, .55, .95, .2, 0xffd45a, .5), caja(.34, .34, .05, 0, 1.75, .17, LUZ, .9));
  M.push(caja(2.6, .16, 1, 0, .08, .55, PIEDRA[2]), caja(3.1, .08, 1.6, 0, .04, .8, PIEDRA[0]), caja(3, .12, 1.5, 0, 2.95, .72, 0x8c3c44, 0, 0, .28)); for (const q of [-1, 1]) M.push(tubo(.07, .08, 2.75, q * 1.35, 1.38, 1.2, VIGA, 0, 7)); for (const q of [-1, 1]) pon(farolPared(q * 1.62, 1.9, .1));
  for (const x of [-2.75, 2.75]) pon(ventana(R, x, 1.45, .04, .95, 1.05)); for (const x of [-2, 0, 2]) pon(ventana(R, x, 3.65, .08, .72, .95, x !== 0));
  // el emblema del farol sobre la puerta
  M.push(aro(.42, .06, 0, 4.75, .2, 0xd89a38), caja(.24, .34, .1, 0, 4.72, .2, 0x3a2c40)); G.push(caja(.16, .24, .12, 0, 4.72, .22, 0x8af0dc, 1));
  // estandartes ganados: uno por región, dorado si fue en Hardcore
  estandartes.forEach((c, i) => { const x = i % 2 ? 3.45 - (i >> 1) * .6 : -3.45 + (i >> 1) * .6; M.push(tubo(.035, .035, .7, x, 4.42, .28, 0xd89a38, 0, 5, 0, PI2), lisa(.52, 1.35, .04, x, 3.72, .28, c.color), lisa(.52, .12, .05, x, 3.12, .29, c.oro ? 0xffd45a : tono(c.color, .7)), lisa(.4, .4, .04, x, 3.02, .27, c.color, 0, 0, 0, PI2 / 2)); G.push(col(at(new THREE.OctahedronGeometry(.13), x, 3.8, .34), c.oro ? 0xffd45a : 0xfff0d0, c.oro ? .8 : .4)); });
  // hiedra
  for (let i = 0; i < 46; i++) { const a = R(), y = a * 3.4, x = -W / 2 + .1 + R() * (1.3 - a * .9); M.push(col(at(new THREE.IcosahedronGeometry(R.r(.12, .22), 0), x, y + .15, .12 + R() * .08, R() * 6), R.pick([0x4c8a3c, 0x68a848, 0x3c7434, 0xd87a3a]))); }
  return { M, G, L: [{ p: V(0, 1.7, 1.6), c: [1.25, .8, .4], r: 6, i: 1.5 }, { p: V(-2.8, 1.8, 1.6), c: [1.2, .8, .42], r: 4.4, i: 1 }, { p: V(2.8, 1.8, 1.6), c: [1.2, .8, .42], r: 4.4, i: 1 }] };
}

// El Salón de la Fama por fuera: un templete de mármol con puerta dorada. La puerta queda en (0, 0) mirando a +z
export function templete(R) {
  const M = [], G = [], B = 0xe8dcec, S = 0xc4b4d0; M.push(caja(5, .22, 4.2, 0, .11, -1.6, S), caja(4.5, .22, 3.8, 0, .33, -1.7, B), caja(2, .12, .5, 0, .06, .72, S), caja(3.7, 2.7, 2.6, 0, 1.75, -2.2, 0xd4c4dc)); for (const x of [-1.95, -1.05, 1.05, 1.95]) { M.push(tubo(.19, .22, 2.4, x, 1.66, -.2, B, 0, 10), caja(.52, .16, .52, x, .5, -.2, S), caja(.52, .16, .52, x, 2.9, -.2, S)); } M.push(caja(4.7, .36, 3.9, 0, 3.14, -1.7, B), caja(4.9, .1, 4.1, 0, 3.36, -1.7, 0xd89a38), triangulo(4.7, 1.15, .3, 0, 3.4, .12, B), ...dosAguas(R, 3.9, 4.9, 0, 1.25, 0, 0, 0x5a4a78, 5).map(g => (mueve([g], 0, 3.38, -1.75, PI2), g)));
  M.push(caja(1.5, 2.1, .14, 0, 1.45, -.88, 0x5a3a24), aro(.32, .05, 0, 3.85, .32, 0xd89a38)); for (const q of [-1, 1]) { M.push(caja(.68, 2, .1, q * .37, 1.44, -.8, 0xc8902c)); for (const y of [.95, 1.75]) M.push(caja(.46, .58, .05, q * .37, y, -.73, 0xf0bc50)); G.push(bola(.06, q * .1, 1.4, -.68, 0xffffff, .6)); } G.push(col(at(new THREE.OctahedronGeometry(.2), 0, 3.85, .34), 0xffd45a, 1));
  for (const q of [-1, 1]) { M.push(tubo(.3, .2, .3, q * 1.5, .95, .35, 0x4a3c50, 0, 9), tubo(.1, .16, .5, q * 1.5, .6, .35, 0x4a3c50, 0, 8)); G.push(cono(.2, .5, q * 1.5, 1.3, .35, 0xffc060, 1, 7), cono(.11, .32, q * 1.5, 1.28, .42, 0xfff0a0, 1, 6)); }
  return { M, G, L: [{ p: V(0, 1.7, .9), c: [1.2, .92, .5], r: 5.4, i: 1.4 }] };
}

// Barco de expedición. Proa hacia +x, cubierta a la altura 0,75 sobre su origen, que va en la línea de flotación. Devuelve un grupo con las luces en coordenadas suyas
export function barco(R) {
  const g = new THREE.Group(), M = [], G = [], L = 9.4, N = 26, F = 7, P = [], I = [], C = [], casco = [0x5a3428, 0x6c4030, 0x7c4a34, 0x8a5438, 0xb8503c, 0xe8d0a0, 0x7c4a34, 0x8a5438];
  const manga = t => 1.5 * Math.pow(Math.max(0, 1 - Math.pow(Math.max(0, (t - .42) / .58), 2.4)), .75) * (t < .1 ? .8 + t * 2 : 1), borda = t => .95 + Math.pow(Math.abs(t - .42) * 1.55, 2.1) * .95 + (t < .24 ? .3 : 0);
  // tablas del casco, hilada a hilada
  for (const q of [-1, 1]) for (let j = 0; j < F; j++) for (let i = 0; i < N; i++) { const a = i / N, b = (i + 1) / N, pt = (t, f) => [-L / 2 + t * L + (t > .8 ? (t - .8) * f * 1.6 : 0), -.75 + (borda(t) + .75) * f, q * manga(t) * (.42 + .58 * Math.sqrt(f))], K = [pt(a, j / F), pt(b, j / F), pt(b, (j + 1) / F), pt(a, (j + 1) / F)], o = P.length / 3; for (const p of K) P.push(...p); const h = tono(casco[j], .92 + (i * 7 + j * 3) % 5 * .035), r = [(h >> 16 & 255) / 255, (h >> 8 & 255) / 255, (h & 255) / 255, 0]; for (let k = 0; k < 4; k++) C.push(...r); q > 0 ? I.push(o, o + 1, o + 2, o, o + 2, o + 3) : I.push(o, o + 2, o + 1, o, o + 3, o + 2); }
  const s = new THREE.BufferGeometry(); s.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); s.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(P.length / 3 * 2), 2)); s.setAttribute('acol', new THREE.Float32BufferAttribute(C, 4)); s.setIndex(I); s.computeVertexNormals(); M.push(s);
  // popa, cubierta, castillo y borda
  M.push(caja(.2, 2.1, 2.2, -L / 2 + .02, .45, 0, 0x7c4a34), caja(.1, .5, 1.5, -L / 2 - .1, .95, 0, 0xd89a38)); for (const z of [-.45, 0, .45]) G.push(caja(.08, .34, .28, -L / 2 - .14, .95, z, LUZ, 1));
  for (let i = 0; i < 24; i++) { const t = (i + .5) / 25, w = manga(t) * 1.86; if (w < .15) continue; M.push(lisa(L / 25 * .94, .1, w, -L / 2 + t * L, .62, 0, i % 3 ? 0xb88a58 : 0xa87a4c)); if (t < .27) M.push(lisa(L / 25 * .94, .1, w, -L / 2 + t * L, 1.32, 0, i % 2 ? 0xb88a58 : 0xa87a4c)); }
  M.push(caja(.12, .74, 2.4, -L / 2 + .27 * L, .98, 0, 0x7c4a34), caja(.6, .6, .06, -L / 2 + .27 * L + .04, .95, .5, 0x5a3424, 0, PI2)); for (let i = 0; i < 4; i++) M.push(caja(.24, .1, .7, -L / 2 + .27 * L + .85 - i * .2, .7 + i * .17, -.6, 0x9a6a40));
  for (const q of [-1, 1]) for (let i = 0; i < 24; i++) { const t = (i + .5) / 24.5, x = -L / 2 + t * L + (t > .8 ? (t - .8) * 1.6 : 0), y = borda(t); if (manga(t) < .1) continue; M.push(lisa(L / 24 * 1.05, .12, .14, x, y + .34, q * manga(t), 0xd89a38, 0, 0, 0, Math.atan2(borda(t + .02) - y, .02 * L))); if (i % 2) M.push(lisa(.08, .34, .08, x, y + .16, q * manga(t), 0x8a5438)); }
  // palos, vergas, cofa y jarcia
  const palo = (x, h, r = .12) => M.push(tubo(r * .7, r, h, x, .6 + h / 2, 0, 0x7a5438, 0, 8), bola(.12, x, .65 + h, 0, 0xffd45a)); palo(.55, 6.4, .15); palo(-2.6, 4.8); M.push(tubo(.05, .1, 2.6, L / 2 + .9, 2.05, 0, 0x7a5438, 0, 7, 0, -1.15), tubo(.42, .32, .36, .55, 5.35, 0, 0x8a5438, 0, 9));
  const V2 = (a, b, r = .016, c = 0x3a2c30) => { const d = b.clone().sub(a), q = new THREE.CylinderGeometry(r, r, d.length(), 4); q.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.clone().normalize())); const m = a.clone().add(b).multiplyScalar(.5); q.translate(m.x, m.y, m.z); M.push(col(q, c)); };
  for (const q of [-1, 1]) for (const k of [-.6, 0, .6]) { V2(V(.55, 5.2, 0), V(.55 + k * 1.2, 1.2, q * 1.42)); V2(V(-2.6, 4.2, 0), V(-2.6 + k, 1.7, q * 1.3)); } V2(V(.55, 6.6, 0), V(L / 2 + 1.9, 2.6, 0)); V2(V(.55, 6.6, 0), V(-2.6, 5.2, 0));
  const vela = (x, y, w, h, c, c2, e) => { M.push(tubo(.06, .06, w + .4, x, y + h / 2 + .04, 0, 0x6a4830, 0, 6, PI2)); const p = new THREE.PlaneGeometry(w, h, 12, 8), a = p.attributes.position, K = new Float32Array(a.count * 4); for (let i = 0; i < a.count; i++) { const u = a.getX(i) / w * 2, v = a.getY(i) / h * 2; a.setZ(i, (1 - u * u) * (1 - v * v * .7) * .62); const f = Math.floor((a.getX(i) / w + .5) * 5.99) % 2 ? c : c2; K.set([(f >> 16 & 255) / 255, (f >> 8 & 255) / 255, (f & 255) / 255, .22], i * 4); } p.computeVertexNormals(); p.setAttribute('acol', new THREE.BufferAttribute(K, 4)); p.rotateY(PI2); const m = new THREE.Mesh(p, mat({ CLOTH: 1 }, 0)); m.position.set(x, y, 0); m.material.side = THREE.DoubleSide; g.add(m); if (e) { G.push(at(caja(.06, .52, .4, 0, 0, 0, 0x8af0dc, .7), x + .68, y + .05, 0)); M.push(at(caja(.05, .8, .66, 0, 0, 0, 0x3a2c40), x + .63, y + .05, 0)); } };
  vela(.55, 3.55, 3.5, 2.5, 0xf4e4c4, 0xe0c8a0, true); vela(.55, 5.75, 2.3, 1.2, 0xc8483c, 0xe06a50); vela(-2.6, 3.6, 2.5, 1.8, 0xf4e4c4, 0xe0c8a0);
  // mascarón, timón, faroles, cajas y ancla
  M.push(cono(.2, .7, L / 2 + .55, 1.75, 0, 0xffd45a, 0, 6, 0, -1.1), bola(.2, L / 2 + .3, 1.6, 0, 0xf0bc50), aro(.36, .05, -3.9, 2, 0, 0x8a5438, 0, PI2), tubo(.05, .07, .7, -3.95, 1.65, 0, 0x6a4830, 0, 6)); for (let i = 0; i < 4; i++) M.push(at(caja(.04, .95, .05, 0, 0, 0, 0x8a5438), -3.9, 2, 0, 0, i * PI2 / 2)); M.push(caja(.6, .55, .55, 2, .95, .45, 0x9a6a40), caja(.45, .42, .45, 2.1, 1.43, .4, 0x8a5838), tubo(.28, .28, .6, 1.95, .97, -.6, 0x8a5438, 0, 9));
  const luces = []; for (const [x, y, z] of [[-L / 2 + .15, 2.75, 0], [L / 2 + .1, 2.4, 0], [.55, 4.6, .42]]) { M.push(tubo(.03, .03, .5, x, y - .4, z, 0x3a2c40, 0, 5), cono(.18, .16, x, y + .22, z, 0x3a2c40, 0, 6)); G.push(tubo(.13, .13, .3, x, y, z, LUZ, 1, 7)); luces.push({ p: V(x, y, z), c: [1.25, .82, .42], r: 5, i: 1.2 }); }
  const cuerpo = new THREE.Mesh(merge(M), mat({}, 0)), brillo = new THREE.Mesh(merge(G), mat({}, 1)); cuerpo.material.side = THREE.DoubleSide; cuerpo.frustumCulled = brillo.frustumCulled = false; g.add(cuerpo, brillo);
  const ban = new THREE.Mesh(col(new THREE.PlaneGeometry(.5, 1.1, 2, 6), 0x5fe0d0, .2), mat({ CLOTH: 1 }, 0)); ban.material.side = THREE.DoubleSide; ban.rotation.z = PI2; ban.position.set(0, 6.7, 0); g.add(ban); g.luces = luces; return g;
}

// Tronco y copa. Las hojas van aparte, en la lista de matas de la escena: [x, y, z, tamaño, nx, ny, nz, color]
export function arbol(R, x, z, k, hojas, C, tronco = 0x6a3c48) {
  const M = [tubo(.16 * k, .34 * k, 1.7 * k, x, .8 * k, z, tronco, 0, 8, 0, R.r(-.08, .08))]; for (let i = 0; i < 4; i++) { const a = i * 1.6 + R(); M.push(tubo(.05 * k, .11 * k, 1.1 * k, x + Math.cos(a) * .32 * k, 1.95 * k, z + Math.sin(a) * .32 * k, tronco, 0, 6, Math.sin(a) * .7, -Math.cos(a) * .7), tubo(.05 * k, .13 * k, .7 * k, x + Math.cos(a) * .3 * k, .09 * k, z + Math.sin(a) * .3 * k, tronco, 0, 6, Math.sin(a) * 1.25, -Math.cos(a) * 1.25)); }
  for (const [cx, cy, cz, r, n] of [[0, 2.9, 0, 1.05, 120], [.75, 2.55, -.25, .72, 60], [-.65, 2.5, -.2, .75, 60], [.15, 2.4, .75, .72, 60], [-.1, 3.55, 0, .7, 55]]) for (let i = 0; i < n; i++) { const v = V(R() - .5, R() - .5, R() - .5).normalize(), d = r * R.r(.65, 1.05) * k; hojas.push([x + cx * k + v.x * d, cy * k + v.y * d * .72, z + cz * k + v.z * d, .26 * k * R.r(.75, 1.2), v.x, v.y + .25, v.z, v.y > .35 ? C[1] : v.y < -.25 ? C[2] : C[0]]); }
  return M;
}
