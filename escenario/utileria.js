// Lo que acompaña a los vecinos de las misiones: una jaula, un cuenco, una olla, un montón de tierra, una boca de túnel y una charca.
// Cada pieza: M, lo que no se mueve; V, lo que sí (o lo que brilla). Las usa roguelike/vecinos.js.
import * as THREE from '../vendor/three.module.min.js';
import { mat } from '../render/gfx.js';
import { TAU } from '../nucleo/util.js';
import { col, merge, block, at } from './world.js';

const caja = (w, h, d, x, y, z, c, e = 0, ry = 0) => col(at(block(w, h, d, Math.min(.04, w / 3, h / 3, d / 3)), x, y, z, ry), c, e);
const tubo = (a, b, h, x, y, z, c, e = 0, n = 10, rx = 0, rz = 0) => col(at(new THREE.CylinderGeometry(a, b, h, n), x, y, z, 0, rx, rz), c, e);
const bola = (r, x, y, z, c, e = 0) => col(at(new THREE.SphereGeometry(r, 9, 7), x, y, z), c, e);
const aro = (n, f) => Array.from({ length: n }, (_, i) => f(Math.cos(i / n * TAU), Math.sin(i / n * TAU), i));

const PIEZAS = {
  jaula: () => ({ M: [tubo(1, 1.08, .14, 0, .07, 0, 0x5a4034, 0, 14)], V: [...aro(12, (x, z) => tubo(.045, .045, 2.5, x * .92, 1.35, z * .92, 0x6a7088, 0, 6)), tubo(1, 1, .12, 0, .22, 0, 0x4c5268, 0, 14), tubo(1, 1, .12, 0, 2.55, 0, 0x4c5268, 0, 14), tubo(.12, .95, .5, 0, 2.86, 0, 0x5a6078, 0, 14), bola(.13, 0, 3.18, 0, 0xc89a48), caja(.34, .4, .16, .66, 1.2, .66, 0xe0b040, .1, Math.PI / 4)] }),
  cuenco: () => ({ M: [tubo(.44, .3, .24, 0, .12, 0, 0xc86a48, 0, 12), tubo(.38, .38, .04, 0, .24, 0, 0x7a4a2c, 0, 12)], V: aro(7, (x, z, i) => bola(.09, x * .2 * (i % 2 + .4), .28, z * .2 * (i % 2 + .4), [0xffc85a, 0xf0884a, 0x9ad85a][i % 3], .15)) }),
  olla: () => ({ M: [...aro(3, (x, z) => tubo(.04, .04, 1.5, x * .5, .7, z * .5, 0x6a4a34, 0, 5, z * .5, -x * .5)), tubo(.42, .34, .42, 0, .62, 0, 0x3a3c4c, 0, 12), ...aro(6, (x, z) => bola(.13, x * .5, .08, z * .5, 0x6a6478))], V: [tubo(.38, .38, .04, 0, .84, 0, 0xf0a040, .3, 12), bola(.07, .12, .88, .05, 0xf8f0d0, .2), bola(.06, -.14, .88, -.08, 0x8ad05a, .2)] }),
  monton: () => ({ M: [...aro(9, (x, z, i) => bola(.24 + i % 3 * .06, x * .78, .08, z * .78, i % 2 ? 0x8a6040 : 0x745034)), tubo(.62, .62, .05, 0, .03, 0, 0x1a0e14, 0, 14)] }),
  tunel: () => ({ M: [...aro(11, (x, z, i) => bola(.26 + i % 3 * .05, x * .92, .1, z * .92, i % 2 ? 0x8a6040 : 0x745034)), tubo(.8, .8, .05, 0, .03, 0, 0x120a10, 0, 16), caja(.12, 1.2, .12, -.98, .6, -.5, 0x7a5638), caja(.95, .42, .1, -.98, 1.15, -.44, 0xa87c54, 0, Math.PI / 4)], V: [caja(.5, .08, .06, -.95, 1.15, -.38, 0xffd45a, .8, Math.PI / 4)] }),
  charca: () => ({ M: [...aro(16, (x, z, i) => bola(.2 + i % 3 * .05, x * 1.95, .06, z * 1.95, i % 2 ? 0x7a7488 : 0x645e74)), tubo(1.85, 1.85, .05, 0, .03, 0, 0x1c4a78, .1, 24)], V: [tubo(1.5, 1.5, .02, 0, .065, 0, 0x2c6ea8, .2, 24), tubo(.7, .7, .02, .3, .08, -.2, 0x3c8ac8, .25, 18)] })
};
export function pieza(id) {
  const F = PIEZAS[id](), g = new THREE.Group(), v = new THREE.Group(); g.add(new THREE.Mesh(merge(F.M), mat({}, 0)), v); if (F.V) v.add(new THREE.Mesh(merge(F.V), mat({}, 1))); return { g, v };
}
