// Lo que se ve de los peligros de las islas: las lámparas de la mina, la ceniza amontonada, las piedras que caen, las burbujas de aire y los cofres de los espejos. Aquí solo se dibuja; las reglas, en roguelike/peligros.js.
import * as THREE from '../vendor/three.module.min.js';
import { TAU } from '../nucleo/util.js';
import { merge } from './world.js';
import { caja, tubo, bola, cono } from './muebles.js';
import { lisa, aro } from './oriental.js';

const malla = (r, L, x, z) => { const m = new THREE.Mesh(merge(L), r.env.mat({}, 0)); m.position.set(x, 0, z); r.group.add(m); return m; };
// Lámpara de mina sobre un poste. pon(si): encendida o no
export function lampara(r, x, z) {
  malla(r, [tubo(.1, .14, 2, 0, 1, 0, 0x6a4a34, 0, 7), caja(.7, .1, .12, .28, 1.95, 0, 0x6a4a34), tubo(.2, .26, .14, .55, 1.3, 0, 0x5c6070, 0, 8), tubo(.24, .14, .16, .55, 1.84, 0, 0x5c6070, 0, 8), aro(.12, .03, .55, 1.95, 0, 0x5c6070)], x, z);
  const no = malla(r, [tubo(.17, .17, .42, .55, 1.57, 0, 0x3a4050, 0, 8)], x, z), si = malla(r, [tubo(.17, .17, .42, .55, 1.57, 0, 0xffc860, 1, 8), bola(.12, .55, 1.56, 0, 0xffffff, 1)], x, z); return { pon(v) { si.visible = v; no.visible = !v; } };
}
// Un cuadro eléctrico pequeño, para las salas que no traen el suyo. pon(color): el del barrio que tiene luz
export function cuadro(r, x, z) { malla(r, [tubo(.08, .1, 1.1, 0, .55, 0, 0x484c5a, 0, 6), caja(.9, .8, .3, 0, 1.4, 0, 0x7c8494), caja(1, .1, .4, 0, 1.84, 0, 0xe0b030), tubo(.05, .05, .4, .22, 1.5, .24, 0xc84a3c, 0, 6, .6), bola(.09, .22, 1.66, .36, 0xff6a5a, .5)], x, z); }
export const ceniza = (r, x, z) => malla(r, [cono(.55, .42, 0, .2, 0, 0x9a8e94, 0, 9), cono(.34, .3, .38, .14, .2, 0xb4a8ac, 0, 8), cono(.3, .26, -.34, .12, .22, 0x867a80, 0, 8), bola(.07, .1, .42, .1, 0xffa050, 1)], x, z);
export const burbuja = (r, x, z) => malla(r, [bola(.42, 0, .8, 0, 0x8ae8ff, .55), bola(.12, -.14, .98, .28, 0xffffff, 1), tubo(.3, .5, .12, 0, .06, 0, 0xd8d4cc, 0, 9)], x, z);
export const estrella = (r, x, z) => malla(r, [...[0, 1, 2, 3, 4].map(k => cono(.16, .6, Math.cos(k / 5 * TAU + TAU / 4) * .3, .9 + Math.sin(k / 5 * TAU + TAU / 4) * .3, 0, 0xffe07a, 1, 4, 0, k / 5 * TAU)), bola(.26, 0, .9, 0, 0xfff6c0, 1)], x, z);
// Una piedra que va a caer: la sombra avisa y crece; después, la piedra. pon(k): de 0 a 1, lo que lleva de aviso; cae(k): de 0 a 1, lo que lleva de caída
export function piedra(r, x, z) {
  const o = malla(r, [tubo(1, 1, .03, 0, .05, 0, 0x20101c, 0, 18)], x, z), a = malla(r, [aro(1.05, .05, 0, .07, 0, 0xff7a3c, .9, 0, Math.PI / 2)], x, z), p = malla(r, [caja(.9, .8, .85, 0, 0, 0, 0x5c4a48, 0, .4, .3), caja(.7, .9, .6, .1, .1, .1, 0x6c5854, 0, 1.1, .2, .4), lisa(.3, .1, .32, .3, .36, .2, 0xff8a3a, .9)], x, z); p.visible = false;
  return { pon(k) { o.scale.set(.2 + k * .8, 1, .2 + k * .8); a.scale.set(1.9 - k * .9, 1, 1.9 - k * .9); }, cae(k) { p.visible = true; p.position.y = .4 + 9 * (1 - k * k); p.rotation.x = k * 3; }, quita() { for (const m of [o, a, p]) { r.group.remove(m); m.geometry.dispose(); } } };
}
