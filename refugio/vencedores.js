// Los que solo se consiguen completando una región en Hardcore: un entrenador y un aspecto por región.
// Usan las mismas piezas que portadores.js y el mismo esqueleto: ni la altura ni los choques cambian.
import { piezas } from './portadores.js';

const { tramo, anillo, placa, diamante, jaula, hombreras, peto, flecos, broche } = piezas, ORO = 0xffc94a, ORO2 = 0xd8942c, NEGRO = 0x1c1826, NEGRO2 = 0x2c2638;
const MAR = 0x2c7088, MAR2 = 0x1c4458, CORAL = 0xe8705c;
// Una caracola: vueltas cada vez más pequeñas
function caracola(s, b, [x, y, z], k) { for (let i = 0; i < 5; i++) { const r = (.07 - i * .013) * k; s.orb(b, [x + i * .032 * k, y + i * .016 * k, z + i * .006], [r, r, r * .8], i % 2 ? 0xf4b8a0 : 0xffe4d0, .15, false); } }
const quien = k => ({ coste: 0, requiere: 'regiones', ...k });
// Un farol redondo de papel con aros de madera
function papel(s, luz, m) { const [x, y, z] = [-.36, 1.38, .42]; s.orb('lamp', [x, y, z], [.135, .15, .135], luz[0], 1, false); diamante(s, 'lamp', [x, y, z + .1], .05, luz[1], 1); for (const h of [-.09, 0, .09]) anillo(s, 'lamp', [x, y + h, z], Math.sqrt(.15 * .15 - h * h) * .93, .011, m, 0, Math.PI / 2); tramo(s, 'lamp', [x, y + .13, z], [x, y + .17, z], .07, m); tramo(s, 'lamp', [x, y - .17, z], [x, y - .13, z], .06, m); tramo(s, 'lamp', [x, y - .3, z], [x, y - .16, z], .016, luz[0], .6); tramo(s, 'lamp', [x, y + .16, z], [x, 1.62, z], .02, m); }
// Una máscara de zorro, de frente
function zorro(s, b, [x, y, z], k, c, marca) { s.orb(b, [x, y, z], [.13 * k, .12 * k, .06 * k], c, 0, false); s.cone(b, [x, y - .02 * k, z + .04 * k], .06 * k, [x, y - .08 * k, z + .15 * k], .022 * k, c, .02, false); for (const q of [-1, 1]) { s.spike(b, [x + q * .07 * k, y + .08 * k, z], [x + q * .12 * k, y + .25 * k, z - .02], .05 * k, c, 0, false, .6); s.orb(b, [x + q * .055 * k, y + .015 * k, z + .055 * k], [.032 * k, .012 * k, .015 * k], marca, .4, false); } diamante(s, b, [x, y + .07 * k, z + .06 * k], .025 * k, marca, .5); }

// Entrenadores: el id es el de personajes.js
export const VENCEDORES = body => {
  const base = (s, p, forma) => body(s, { ...p, farol: forma === 'papel' ? s => papel(s, p.lamp, p.metal) : (s, m, l) => jaula(s, m, l, forma) });
  return [
    { id: 'onix', luz: [1.4, 1, .42], muestra: [NEGRO, ORO, 0xfff0b0], make(s) {
      base(s, { C: NEGRO, D: 0x121019, K: NEGRO2, B: 0x3a2c30, hood: false, face: false, skin: 0x241f30, hair: false, glove: NEGRO2, S: [ORO2, 0x7a4c1c, ORO], tail: true, pin: ORO, hem: .3, capeW: 1.3, trim: ORO, wood: 0x241c28, metal: ORO, knob: ORO, lamp: [0xffb838, 0xfff4c0] }, 'eclipse');
      // yelmo liso, con una grieta de oro y una corona de puntas de cristal
      s.ball('head', [0, 1.45, 0], [.27, .27, .27], NEGRO, .03); s.orb('head', [0, 1.42, .2], [.18, .17, .1], NEGRO2, 0, false); placa(s, 'head', [0, 1.44, .3], .27, .035, .03, 0xffe08a, .95); placa(s, 'head', [.05, 1.36, .29], .018, .14, .025, ORO, .6, .3); placa(s, 'head', [.01, 1.55, .27], .018, .12, .025, ORO, .6, -.25);
      anillo(s, 'head', [0, 1.62, -.02], .235, .032, ORO, .15, Math.PI / 2); for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2 + Math.PI / 2, h = i % 2 ? .15 : .26, x = Math.cos(a) * .235, z = Math.sin(a) * .235 - .02; s.spike('head', [x, 1.62, z], [x * 1.25, 1.64 + h, z * 1.25], .06, i % 2 ? ORO : 0x3c3450, i % 2 ? .2 : 0, false, .7); }
      hombreras(s, NEGRO2, ORO, true); peto(s, NEGRO2, ORO); flecos(s, 0x121019, ORO); broche(s, 0xffe9a0); for (const x of [-.16, .16]) s.leaf('hips', [x, .66, .2], [x * 1.3, .2, .24], .13, NEGRO2, 0, false, [0, 0, 1], ORO);
    } },
    { id: 'hanae', luz: [1.4, .62, .56], muestra: [0xc8303c, 0xf8ece0, NEGRO], make(s) {
      const R = 0xc8303c, W = 0xf8ece0, N = 0x2a2034;
      base(s, { C: W, D: R, K: N, B: 0x7a3c34, hood: false, hair: false, skin: 0xf6d4bc, glove: 0xf6d4bc, A: W, sleeve: .12, S: [R, 0x8c2034, 0xffc94a], tail: false, pin: ORO, hem: .32, capeW: 1.05, trim: ORO, wood: 0x5a3028, metal: 0x3c2430, knob: R, lamp: [0xff8a5a, 0xfff0c0] }, 'papel');
      // pelo negro recogido con dos moños y flequillo recto
      s.ball('head', [0, 1.5, -.05], [.29, .26, .28], N, .03); for (let i = 0; i < 5; i++) s.cone('head', [-.17 + i * .085, 1.63, .17], .06, [-.19 + i * .095, 1.49, .26], .035, i % 2 ? 0x3a2c48 : N, .02, false); s.ball('head', [0, 1.75, -.14], [.17, .13, .16], N, .02); for (const q of [-1, 1]) { s.cone('head', [q * .24, 1.5, 0], .07, [q * .27, 1.16, .06], .035, N, .02, false); tramo(s, 'head', [q * .05, 1.73, -.14], [q * .33, 1.86, -.1], .014, ORO); diamante(s, 'head', [q * .34, 1.87, -.1], .035, 0xff6a5a, .6); }
      zorro(s, 'head', [-.24, 1.6, .1], .95, W, R);
      // el lazo del kimono, las mangas largas y la falda de paneles
      placa(s, 'hips', [0, .72, 0], .5, .15, .42, R); placa(s, 'hips', [0, .72, .215], .52, .035, .02, ORO); for (const q of [-1, 1]) { s.leaf('hips', [0, .74, -.24], [q * .32, .9, -.3], .13, R, 0, false, [0, 0, 1], ORO); s.leaf('hips', [0, .7, -.24], [q * .16, .3, -.34], .1, 0x8c2034, 0, false, [0, 0, 1], ORO); placa(s, 'chest', [q * .055, 1, .2], .035, .26, .03, R, 0, q * -.38); } s.leaf('armL', [.32, .95, .02], [.4, .5, -.02], .13, W, 0, true, [1, 0, .3], R);
      for (const [x, y] of [[-.14, .42], [.12, .34], [.02, .5], [-.03, .28]]) diamante(s, 'hips', [x, y, .3], .034, 0xff9ab0, .2, [1, 1, .4]); flecos(s, R, ORO);
    } },
    { id: 'galerna', luz: [.62, 1.2, 1.35], muestra: [MAR, CORAL, 0xf4ecd8], make(s) {
      base(s, { C: MAR, D: MAR2, K: 0x20303c, B: 0x6a4630, hood: false, hair: false, skin: 0xe8bc98, glove: 0x6a4630, A: 0xf4ecd8, sleeve: .1, S: [CORAL, 0xa8443c, 0xffc8a0], tail: true, pin: ORO, hem: .31, capeW: 1.2, trim: 0xf4ecd8, wood: 0x6a5040, metal: ORO, knob: CORAL, lamp: [0x6ae8f0, 0xf0ffff] }, 'eclipse');
      // pelo blanco de sal, corto y revuelto, y un sombrero de agua con el ala hacia atrás
      s.ball('head', [0, 1.5, -.04], [.285, .25, .28], 0xe8f0f0, .03); for (let i = 0; i < 6; i++) s.cone('head', [-.2 + i * .08, 1.6, .17], .055, [-.25 + i * .1, 1.45 + (i % 2) * .03, .27], .02, i % 2 ? 0xc8dce0 : 0xe8f0f0, .02, false); for (const q of [-1, 1]) s.cone('head', [q * .25, 1.5, 0], .07, [q * .31, 1.28, .04], .025, 0xc8dce0, .02, false);
      s.ball('head', [0, 1.7, -.03], [.25, .15, .25], MAR2, .02); anillo(s, 'head', [0, 1.64, -.04], .3, .045, MAR2, 0, Math.PI / 2 - .14); anillo(s, 'head', [0, 1.68, -.03], .245, .022, ORO, .1, Math.PI / 2 - .1); s.leaf('head', [0, 1.64, -.22], [0, 1.44, -.5], .2, MAR2, 0, false, [0, 0, 1], ORO); caracola(s, 'head', [.22, 1.72, .12], .8);
      // chaquetón abierto, pañuelo y red al cinto
      hombreras(s, MAR2, ORO, false); placa(s, 'hips', [0, .72, 0], .5, .1, .42, 0x6a4630); placa(s, 'hips', [0, .72, .215], .1, .09, .02, ORO); for (const q of [-1, 1]) { for (const y of [.86, .98, 1.1]) s.orb('chest', [q * .1, y, .23], [.022, .022, .014], ORO, .1, false); s.leaf('hips', [q * .15, .68, .2], [q * .21, .24, .24], .13, MAR, 0, false, [0, 0, 1], 0xf4ecd8); } caracola(s, 'hips', [-.2, .66, .26], .9); flecos(s, MAR2, 0xf4ecd8);
    } }
  ];
};

// Aspectos: valen con cualquier entrenador
export const ASPECTOS = body => [
  quien({ id: 'obsidiana', dura: 'region_1', nombre: 'Obsidiana y oro', falta: 'Completa Albor en Hardcore', texto: 'La capa de siempre, pero esta vez la noche te tiene miedo a ti.', luz: [1.45, 1.02, .4], muestra: [NEGRO, ORO, 0xfff4d0],
    make(s) { body(s, { C: NEGRO2, D: NEGRO, K: 0x15121c, B: 0x3a2a2c, H: NEGRO2, A: NEGRO2, glove: ORO2, hair: 0xfff0c8, hair2: 0xe8c880, S: [ORO, ORO2, 0xffe9a0], pin: ORO, trim: ORO, capeW: 1.12, wood: NEGRO, metal: ORO, knob: ORO, lamp: [0xffb030, 0xfff6c8], peak: [0, 1.78, -.42] }); anillo(s, 'head', [0, 1.62, 0], .3, .022, ORO, .2, Math.PI / 2 - .25); diamante(s, 'head', [0, 1.69, .3], .06, 0xffe08a, .9, [.8, 1.3, .6]); for (const x of [-.26, -.09, .09, .26]) s.leaf('c3', [x, .4, -.34], [x * 1.3, .04, -.42], .08, NEGRO, 0, false, [0, 0, 1], ORO); for (const [x, y] of [[-.18, .9], [.15, .7], [.02, .5]]) diamante(s, y > .6 ? 'c2' : 'c3', [x, y - .1, -.36], .035, ORO, .7); } }),
  quien({ id: 'seda', dura: 'region_2', nombre: 'Seda de Akari', falta: 'Completa Akari en Hardcore', texto: 'Bordada a la luz de ocho faroles. Nadie ha encontrado la última puntada.', luz: [1.3, .72, .8], muestra: [0x2c3a78, 0xff9ac0, ORO],
    make(s) { const A = 0x2c3a78, P = 0xff9ac0; body(s, { C: A, D: 0x1c2450, K: 0x241c38, B: 0x5a3038, H: 0x35468c, A: A, sleeve: .12, hair: 0x2a2034, hair2: 0x40304c, S: [P, 0xd05a88, 0xfff0f4], pin: ORO, trim: P, hem: .32, capeW: 1.1, wood: 0x5a3028, metal: 0x3c2430, knob: P, lamp: [0xff8ab0, 0xfff0e0], farol: s => papel(s, [0xff9aa8, 0xfff4e0], 0x5a3028) }); for (const [b, x, y, z] of [['c1', .1, .9, -.3], ['c2', -.12, .66, -.4], ['c2', .08, .52, -.44], ['c3', -.04, .34, -.5], ['c3', .16, .26, -.46]]) for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2; s.orb(b, [x + Math.cos(a) * .045, y + Math.sin(a) * .045, z], [.03, .03, .014], P, .15, false); } placa(s, 'hips', [0, .7, .02], .5, .13, .44, 0xd05a88); placa(s, 'hips', [0, .7, .25], .5, .03, .02, ORO); zorro(s, 'head', [.25, 1.62, .06], .8, 0xfff4ec, 0xd05a88); } }),
  quien({ id: 'pleamar', dura: 'region_3', nombre: 'Capa de pleamar', falta: 'Completa Bajamar en Hardcore', texto: 'Por dentro sigue mojada. Por mucho que la tiendas, sigue mojada.', luz: [.55, 1.15, 1.35], muestra: [0x1c5a78, 0xf4ecd8, CORAL],
    make(s) { body(s, { C: 0x1c5a78, D: 0x123a54, K: 0x1a2c3c, B: 0x6a4630, H: 0x246c8a, A: 0x1c5a78, glove: 0x6a4630, hair: 0x3a2c34, hair2: 0x584450, S: [CORAL, 0xa8443c, 0xffc8a0], pin: 0xffe4d0, trim: 0xf4ecd8, hem: .32, capeW: 1.14, wood: 0x6a5040, metal: 0x8a98a0, knob: 0x6ae8f0, lamp: [0x5ae0f0, 0xf0ffff], peak: [0, 1.74, -.4] }); for (const [b, y, n, z, w] of [['c2', .62, 5, -.4, .26], ['c3', .34, 6, -.47, .33]]) for (let i = 0; i < n; i++) { const x = (i / (n - 1) * 2 - 1) * w; s.orb(b, [x, y + (i % 2) * .03, z + Math.abs(x) * .2], [.045, .02, .014], 0xf4ecd8, .15, false); } caracola(s, 'chest', [-.06, 1.16, .24], .9); for (const [x, y] of [[-.16, .24], [.1, .18], [.2, .3]]) s.orb('c3', [x, y, -.5], [.03, .03, .014], 0x8af0f8, .6, false); } })
];
