// Piezas que se rompen de un golpe: vasijas, cajas y barriles, y el frasco que sale de ellas
import * as THREE from '../vendor/three.module.min.js';
import { col, merge, block, at, jarG } from './world.js';

const hecho = {}, una = (id, f) => () => hecho[id] ??= f();
const caja = una('caja', () => { const L = [col(at(block(.5, .5, .5, .03), 0, .27, 0), 0xc88a50)], M = 0x8a5630; for (const y of [.06, .48]) L.push(col(at(block(.57, .09, .57, .02), 0, y, 0), M)); for (const x of [-1, 1]) for (const z of [-1, 1]) L.push(col(at(block(.09, .5, .09, .02), x * .24, .27, z * .24), M)); return merge(L); });
const barril = una('barril', () => { const L = [col(new THREE.LatheGeometry([[0, 0], [.2, 0], [.27, .18], [.28, .32], [.27, .46], [.2, .64], [.17, .64], [.17, .6], [0, .6]].map(p => new THREE.Vector2(...p)), 10), 0x96562e)]; for (const y of [.16, .48]) L.push(col(at(new THREE.CylinderGeometry(.285, .285, .06, 10), 0, y, 0), 0x8a90a8)); return merge(L); });
// geo: su malla; r: cuánto ocupa; rampa y r0: color de los trozos; tono: cómo suena al partirse
export const ROMPIBLES = {
  vasija: { geo: jarG, r: .28, rampa: 'fuego', r0: .55, tono: 1 },
  caja: { geo: caja, r: .34, rampa: 'tierra', r0: .4, tono: .72 },
  barril: { geo: barril, r: .3, rampa: 'tierra', r0: .5, tono: .6 }
};
// Cambia el dibujo de una que ya está puesta en la sala
export function vistelo(j, tipo) { const t = ROMPIBLES[tipo]; j.tipo = tipo; j.m.geometry = t.geo(); j.r = t.r * j.m.scale.x; }
export function ponRompible(room, tipo, x, z, R) {
  const t = ROMPIBLES[tipo], q = R.r(.85, 1.2), m = new THREE.Mesh(t.geo(), room.env.mat({}, 0)); m.scale.setScalar(q); m.position.set(x, 0, z); m.rotation.y = R() * 6; room.group.add(m); room.jars.push({ m, x, z, r: t.r * q, on: true, tipo });
}
// Frasco de poción, o un hatillo si es otro objeto
export function frasco(material, pocion) {
  const P = pocion ? [col(at(new THREE.SphereGeometry(.2, 9, 7), 0, 0, 0), 0x7ad85a, .7), col(at(new THREE.CylinderGeometry(.08, .1, .2, 8), 0, .22, 0), 0xd8f0ff, .4), col(at(new THREE.CylinderGeometry(.1, .1, .09, 8), 0, .34, 0), 0x8a4a2c)] : [col(at(new THREE.SphereGeometry(.2, 8, 6), 0, 0, 0), 0xc89a5c, .4), col(at(new THREE.ConeGeometry(.13, .18, 7), 0, .22, 0, 0, Math.PI), 0xe0b878, .4)];
  const g = new THREE.Group(); g.add(new THREE.Mesh(merge(P), material.clone())); return g;
}
