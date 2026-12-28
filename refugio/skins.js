// Skins de la farolera. Cada una es una escultura completa sobre el mismo esqueleto:
// se cambia solo la geometría, así que animaciones, choques y luz funcionan igual.
import * as THREE from '../vendor/three.module.min.js';
import { Sculpt } from '../render/sculpt.js';

const SK = 0xf6d9b8;
const V = (x, y, z) => new THREE.Vector3(x, y, z);

// Cuerpo común. `p` son los colores; `head`, `cape` y `tail` permiten cambiar la silueta.
function body(s, p) {
  s.cone('chest', [0, 1.1, 0], .15, [0, .66, 0], .23, p.C, .1).cone('hips', [0, .72, 0], .24, [0, .5, 0], p.hem || .28, p.C, .08);
  if (p.cape !== false) { const w = p.capeW || 1; s.cone('c1', [0, 1.05, -.1], .16, [0, .74, -.2], .22 * w, p.D, .1).cone('c2', [0, .74, -.2], .22 * w, [0, .42, -.28], .26 * w, p.D, .1).cone('c3', [0, .42, -.28], .24 * w, [0, .2, -.34], .2 * w, p.D, .08); }
  if (p.hood !== false) s.ball('head', [0, 1.45, -.03], [.31, .31, .32], p.H || p.C, .1);
  if (p.peak) s.cone('head', [0, 1.6, -.14], .2, p.peak, .06, p.H || p.C, .14);
  s.ball('head', [0, 1.41, .12], [.225, .215, .2], p.skin || SK, .02);
  if (p.hair !== false) { const h = p.hair || 0xf4f0ff, h2 = p.hair2 || 0xd8cff0; s.ball('head', [0, 1.56, .2], [.2, .1, .13], h, .03).cone('head', [.1, 1.58, .27], .07, [.17, 1.4, .3], .03, h, .03, false).cone('head', [-.08, 1.6, .27], .07, [-.2, 1.44, .27], .03, h2, .03, false); }
  s.cone('armL', [.2, 1.08, .02], .1, [.32, .84, .05], p.sleeve || .085, p.A || p.C, .06).ball('handL', [.34, .77, .08], .075, p.glove || SK, .02)
    .cone('legL', [.12, .56, 0], .1, [.12, .3, 0], .085, p.K, .05).cone('footL', [.12, .24, 0], .095, [.12, .08, .05], .105, p.B, .04).ball('footL', [.12, .07, .1], [.1, .07, .15], p.B, .04);
  if (p.S) s.cone('chest', [0, 1.18, .02], .2, [0, 1.12, .02], .22, p.S[0], .02);
  if (p.S && p.tail !== false) s.cone('s1', [.08, 1.16, -.18], .09, [.16, 1.14, -.46], .085, p.S[0], .05).cone('s2', [.16, 1.14, -.46], .085, [.2, 1.1, -.76], .08, p.S[1], .05).cone('s3', [.2, 1.1, -.76], .08, [.24, 1.06, -1.0], .03, p.S[2], .05);
  if (p.face !== false) s.orb('head', [.095, 1.4, .305], [.034, .055, .03], p.eye || 0x1a1228, p.eyeE || 0, true).orb('head', [.108, 1.425, .33], [.013, .017, .012], 0xffffff, .7, true).orb('head', [.16, 1.335, .275], [.035, .018, .02], 0xf09080, 0, true);
  if (p.pin) s.orb('chest', [0, 1.05, .24], [.05, .05, .03], p.pin, .8, false);
  if (p.trim) s.spot([0, .52, .1], [.5, .06, .5], p.trim).spot([0, .2, -.34], [.4, .06, .4], p.trim);
  // vara y farol
  const pole = (a, b, r, c) => { const A = V(...a), B = V(...b), g = new THREE.CylinderGeometry(r, r, A.distanceTo(B), 6); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), B.clone().sub(A).normalize())); g.translate(...A.add(B).multiplyScalar(.5).toArray()); s.geo('handR', g, c); };
  const w = p.wood || 0x70482e, m = p.metal || 0x3a2030, l = p.lamp || [0xffd45a, 0xfff6d0];
  pole([-.36, .3, .1], [-.36, 1.62, .1], .032, w); pole([-.36, 1.6, .1], [-.36, 1.66, .42], .028, w); s.orb('handR', [-.36, 1.63, .1], .055, p.knob || 0xffb84a, 0, false);
  // la bola que cuelga de la vara: media de color, media clara y la faja, con su cierre delante
  const bola = (g, c, e = 0) => { g.translate(-.36, 1.36, .42); s.geo('lamp', g, c, e); }, media = arriba => new THREE.SphereGeometry(.15, 12, 6, 0, Math.PI * 2, arriba ? 0 : Math.PI / 2, Math.PI / 2);
  bola(media(true), l[0], .85); bola(media(false), l[1], .85); bola(new THREE.CylinderGeometry(.157, .157, .035, 12), m); bola(new THREE.SphereGeometry(.05, 8, 6).translate(0, 0, .14), l[1], 1); bola(new THREE.CylinderGeometry(.015, .015, .14, 4).translate(0, .21, 0), m);
}
const box = (s, b, x, y, z, w, h, d, c, em = 0, ry = 0) => { const g = new THREE.BoxGeometry(w, h, d); g.rotateY(ry); g.translate(x, y, z); s.geo(b, g, c, em); };

export const SKINS = [
  { id: 'farolera', nombre: 'Domadora', texto: 'La capa de siempre, remendada tres veces.', coste: 0, luz: [1.25, .82, .42], muestra: [0x2f7d76, 0xff7a2e, 0xf4f0ff] },
  { id: 'brasa', nombre: 'Pelaje de brasa', texto: 'Capucha con orejas y una cola que no quema. Casi nunca.', coste: 0, luz: [1.35, .74, .34], muestra: [0xe05a2c, 0x3a2430, 0xffc84a],
    make(s) {
      body(s, { C: 0xd8522a, D: 0x9c3428, K: 0x33222c, B: 0x2a1c26, H: 0xe8662e, A: 0xd8522a, glove: 0x33222c, hair: 0xffe2a8, hair2: 0xf8b860, S: [0x4a2430, 0, 0], tail: false, pin: 0xffc84a, trim: 0xffc070, capeW: .85, wood: 0x4a2c2a, knob: 0xff8a3c, lamp: [0xff9a3c, 0xfff0a0] });
      s.cone('head', [.17, 1.66, -.04], .13, [.31, 2.02, -.1], .035, 0xe8662e, .05, true); s.spike('head', [.185, 1.7, .05], [.3, 1.96, -.02], .075, 0x5a2030, 0, true, .5);
      // cola de fuego: naranja en la raíz, blanca en la punta
      s.cone('s1', [0, .72, -.3], .07, [.04, .74, -.52], .13, 0xc8401f, .1).cone('s2', [.04, .74, -.52], .14, [.1, .96, -.8], .19, 0xff7a2e, .12).cone('s3', [.1, .96, -.8], .18, [.14, 1.36, -.92], .03, 0xffb838, .1).cone('s3', [.08, .98, -.86], .11, [-.06, 1.24, -1.02], .03, 0xffd860, .08);
      s.spot([.12, 1.14, -.9], [.2, .3, .22], 0xffd860, false, .8).spot([.1, .92, -.8], [.13, .15, .15], 0xfff0a0, false, .9);
    } },
  { id: 'ala', nombre: 'Ala de noche', texto: 'De plumón y sombra. Los pasillos no la oyen llegar.', coste: 0, luz: [.95, .82, .62], muestra: [0x5c44a8, 0xe07aa0, 0xf4e8d4],
    make(s) {
      body(s, { C: 0x5c44a8, D: 0x40307c, K: 0x281e48, B: 0x2a2140, H: 0x6a50bc, hair: 0xf4e8d4, hair2: 0xd8c4b8, S: [0xc85a8c, 0, 0], tail: false, pin: 0x6ff0e0, capeW: 1.18, eye: 0x1c8c94, wood: 0x40304c, knob: 0xe0a848, lamp: [0xffd45a, 0xffffff] });
      s.cone('head', [.18, 1.64, -.02], .12, [.36, 1.94, -.05], .03, 0x6a50bc, .06, true); s.spike('head', [.2, 1.68, .06], [.35, 1.9, .02], .07, 0xe07aa0, 0, true, .5);
      // alas plegadas a los lados con puntas, y estrellas en la espalda
      for (const [x, y, z, a, b, c] of [[.2, .98, -.2, .56, .6, -.38], [.18, .8, -.26, .46, .3, -.46]]) s.leaf('c1', [x, y, z], [a, b, c], .17, 0x4c3a94, 0, true, [0, .3, -1], 0x7a62cc);
      for (const x of [-.24, -.08, .08, .24]) s.spike('c3', [x, .24, -.36], [x * 1.3, .02, -.42], .1, 0x40307c, 0, false, .4);
      for (const [x, y] of [[.1, .82], [-.12, .66], [.05, .48], [-.06, .94], [.15, .6]]) s.orb('c2', [x, y, -.47 + Math.abs(y - .55) * .14], [.02, .02, .02], 0xffe08a, .9, false);
    } },
  { id: 'torre', nombre: 'Guardia de la torre', texto: 'El yelmo pesa como una torre. Dentro queda luz encendida.', coste: 0, luz: [1.2, .9, .45], muestra: [0x9298b4, 0x5c9a3c, 0xffd45a],
    make(s) {
      const G = 0x9298b4, G2 = 0x6c7090, G3 = 0xb8bccf;
      body(s, { C: 0x747a98, D: 0x4c8038, K: 0x4c4252, B: 0x5a5e7a, hood: false, hair: 0xd8906c, hair2: 0xb87058, A: G2, glove: 0x8a6a58, S: [0x6caa44, 0, 0], tail: false, pin: 0xffd45a, trim: G3, hem: .3, wood: 0x6a5a58, metal: 0x44465e, knob: G });
      s.ball('head', [0, 1.45, -.06], [.29, .27, .28], G2, .04);
      const c = new THREE.CylinderGeometry(.3, .33, .34, 10); c.translate(0, 1.74, -.03); s.geo('head', c, G); const r = new THREE.CylinderGeometry(.36, .33, .09, 10); r.translate(0, 1.93, -.03); s.geo('head', r, G3);
      for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; box(s, 'head', Math.sin(a) * .3, 2.03, Math.cos(a) * .3 - .03, .15, .14, .11, i % 2 ? G : G3, 0, a); }
      box(s, 'head', 0, 1.75, .285, .15, .18, .05, 0x3a3048); box(s, 'head', 0, 1.75, .305, .1, .13, .04, 0xffd45a, 1); box(s, 'head', 0, 1.75, .33, .022, .14, .02, 0x3a3048);
      s.ball('chest', [.25, 1.1, 0], [.14, .1, .14], G, .03, true);
      for (const [x, y, z, a, b, c2] of [[.2, 1.98, -.14, .42, 1.8, -.24], [-.1, 1.98, -.26, -.2, 1.72, -.44], [.1, 1.0, -.26, .28, .76, -.46], [-.14, .9, -.3, -.32, .62, -.46], [.02, .72, -.44, .08, .44, -.58]]) s.leaf(y > 1.5 ? 'head' : 'c1', [x, y, z], [a, b, c2], .09, 0x6caa44, 0, false, [0, 1, -.4], 0xa8dc5c);
    } },
  { id: 'escarcha', nombre: 'Juramento de escarcha', texto: 'Una armadura que cruje al andar y un penacho que no se derrite.', coste: 40, luz: [.62, .95, 1.3], muestra: [0x78a8d0, 0xf0b840, 0xc83a4a],
    make(s) {
      const A = 0x5c7ea8, A2 = 0x8cb8dc, O = 0xf0b840;
      body(s, { C: 0x4c6c98, D: 0x3c88c0, K: 0x2c3854, B: 0x5c7ea8, H: A, A: A2, glove: 0x3c4c6c, hair: false, S: [0xc83a4a, 0xa82c44, 0xe85a5a], pin: 0xbff4ff, trim: 0xbfe8ff, wood: 0x50607c, metal: 0x2c3854, knob: O, lamp: [0x7cdcff, 0xffffff], face: false, skin: 0x182038 });
      s.orb('head', [.09, 1.42, .3], [.045, .035, .03], 0x9cf4ff, 1, true);
      s.cone('head', [0, 1.74, .12], .035, [0, 1.52, .34], .035, O, .02).cone('head', [0, 1.52, .34], .035, [0, 1.3, .36], .025, O, .02); s.cone('head', [.02, 1.58, .3], .035, [.24, 1.56, .18], .035, O, .02, true); s.ball('head', [0, 1.24, .1], [.23, .08, .2], A2, .03);
      for (const [y, z, Y, Z, r, c] of [[1.72, .02, 2.08, -.06, .1, 0xe8fbff], [1.72, -.1, 2.1, -.34, .12, 0xa8e8ff], [1.66, -.2, 1.94, -.58, .12, 0x6cc8f4], [1.56, -.26, 1.66, -.66, .11, 0x4ca0e0]]) s.spike('head', [0, y, z], [0, Y, Z], r, c, .12, false, 1, 0xffffff);
      s.ball('chest', [.26, 1.12, 0], [.15, .11, .15], A2, .03, true); s.spike('chest', [.3, 1.17, 0], [.44, 1.36, -.04], .07, 0xbff4ff, .25, true);
      for (const x of [-.18, 0, .18]) s.spike('c3', [x, .26, -.36], [x * 1.2, .0, -.44], .09, 0x8cdcff, .1, false, .5);
    } },
  { id: 'polilla', nombre: 'Vestido de polilla', texto: 'Hecho de páginas sueltas. Siempre busca la luz.', coste: 60, luz: [1.3, .98, .62], muestra: [0xf0dcb0, 0xb03a5c, 0x48d0c8],
    make(s) {
      const W = 0xf4e2b8, R = 0xb03a5c;
      body(s, { C: 0xc8a888, D: R, K: 0x5c3048, B: 0x7c3850, H: 0xf0dcc0, A: 0xf4e6cc, glove: 0x7c3850, hair: 0xb05c74, hair2: 0x8c4460, S: [0xb03a5c, 0, 0], tail: false, pin: 0x48e0d4, trim: R, hem: .34, cape: false, sleeve: .11, eye: 0x147c80, wood: 0x7c4450, knob: 0xf0b848, lamp: [0xffc85a, 0xffffff] });
      s.ball('chest', [0, 1.09, -.06], [.29, .11, .23], 0xfff4dc, .05);
      // cuatro alas abiertas en la espalda
      s.leaf('c1', [.06, 1.04, -.2], [.82, 1.4, -.44], .27, W, 0, true, [0, .3, -1], R).leaf('c2', [.06, .86, -.24], [.66, .42, -.44], .22, 0xe8c890, 0, true, [0, .3, -1], R);
      s.orb('c1', [.52, 1.23, -.39], [.075, .075, .05], 0x48e0d4, .6, true).orb('c1', [.52, 1.23, -.43], [.035, .035, .04], 0x2a1830, 0, true).orb('c2', [.44, .6, -.42], [.05, .05, .04], 0xe85a80, .3, true);
      s.cone('head', [.08, 1.7, .08], .028, [.2, 1.98, .16], .022, 0x7c3850, .02, true).cone('head', [.2, 1.98, .16], .024, [.4, 2.08, .14], .045, 0xd8788c, .02, true);
    } },
  { id: 'umbral', nombre: 'Heredera del Umbral', texto: 'La máscara estaba tibia cuando la recogiste.', coste: 0, requiere: 'jefe', falta: 'Vence a un jefe final', luz: [1.35, .5, .62], muestra: [0x5a3c90, 0xf4e8d0, 0xff5a7a],
    make(s) {
      const H = 0xf4e8d0, H2 = 0xccb098;
      body(s, { C: 0x4c3078, D: 0x32205c, K: 0x20163c, B: 0x2a1c48, H: 0x5a3c90, A: 0x6a44a0, sleeve: .12, glove: 0x20163c, hair: false, S: [0xa83060, 0x7c2454, 0xff5a7a], pin: 0xff5a7a, trim: 0xd8407a, hem: .33, capeW: 1.15, face: false, skin: H, wood: 0x3a2850, metal: 0x20163c, knob: H, lamp: [0xff6a7a, 0xffe0d8] });
      s.cone('head', [0, 1.4, .24], .12, [0, 1.26, .4], .07, H, .06); s.orb('head', [.095, 1.44, .3], [.075, .065, .045], 0x180c28, 0, true).orb('head', [.095, 1.44, .345], [.03, .03, .02], 0xff5a7a, 1, true); s.spot([0, 1.56, .3], [.045, .1, .12], 0xff5a7a, false, .8);
      s.cone('head', [.13, 1.68, 0], .045, [.32, 1.94, -.06], .042, H2, .03, true).cone('head', [.32, 1.94, -.06], .042, [.42, 2.24, -.04], .022, H2, .03, true).cone('head', [.32, 1.94, -.06], .036, [.56, 2.02, .02], .022, H2, .03, true).cone('head', [.24, 1.82, -.03], .03, [.18, 2.06, .02], .02, H2, .02, true);
      for (const x of [-.26, -.09, .09, .26]) s.spike('c3', [x, .24, -.36], [x * 1.35, -.0, -.46], .1, 0x32205c, 0, false, .5);
    } }
];
export const skinOf = id => SKINS.find(s => s.id === id) || SKINS[0];
const geos = {};
// Geometría de una skin para ese protagonista (se esculpe una vez y se guarda)
export function skinGeo(hero, id) {
  const k = skinOf(id); hero.baseGeo ||= hero.geometry; if (!k.make) return hero.baseGeo;
  if (!geos[k.id]) { const s = new Sculpt(hero.B); k.make(s); geos[k.id] = s.build(.028); } return geos[k.id];
}
export const skinReady = id => !skinOf(id).make || !!geos[id];
export const skinOwned = (meta, id) => { const k = skinOf(id); return k.requiere ? !!meta[k.requiere] : !k.coste || (meta.skins || []).includes(k.id); };
// Viste al protagonista de la partida y tiñe la luz de su farol
export function wear(game, id) { const k = skinOf(id); game.hero.geometry = skinGeo(game.hero, k.id); if (game.lamp) game.lamp.c = k.luz.slice(); return k.id; }
