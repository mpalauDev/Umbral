// Discos de movimiento: la colección, quién puede aprenderlos, qué saca la tienda y que no se pierden
import test from 'node:test';
import assert from 'node:assert/strict';
import { catalogo, coleccion, compatible, noAprende, ofrece, Discos } from '../roguelike/discos.js';
import { PLANTILLAS } from '../roguelike/plantillas.js';
import { abre, montar, resto, J } from './util.js';
const K = J('roguelike/discos.json'), D = montar(await abre('umbral'), undefined, { ...resto(), plantas: J('roguelike/plantas.json').lista }), L = catalogo(D, K);
const azar = s => () => (s = s * 16807 % 2147483647) / 2147483647, bicho = (id, nivel = 20, ataques = [D.basico]) => ({ id, nivel, ataques });

test('discos: sin repetir, uno por tipo y clase, y todos los tipos tienen alguno', () => {
  assert.equal(new Set(L.map(d => d.id)).size, L.length); assert.equal(new Set(L.map(d => d.tipo + d.clase.id)).size, L.length); assert.deepEqual(L.map(d => d.num), L.map((_, i) => i + 1));
  for (const t of Object.keys(D.tipos)) assert.ok(L.some(d => d.tipo === t), t); for (const d of L) assert.ok(D.ataques[d.id] && d.id !== D.basico && d.clase.precio >= 60);
});
test('discos: lo aprende quien es de su tipo o lo tiene en la familia, desde su nivel y si no lo sabe ya', () => {
  const d = L.find(q => q.tipo !== 'normal' && q.clase.nivel > 1), si = Object.keys(D.criaturas).find(i => D.criaturas[i].tipos.includes(d.tipo)), no = Object.keys(D.criaturas).find(i => !compatible(D, i, d));
  assert.equal(noAprende(D, bicho(si), d), ''); assert.match(noAprende(D, bicho(si, 1), d), /nivel/); assert.equal(noAprende(D, bicho(si, 20, [d.id]), d), 'Ya lo sabe'); assert.equal(noAprende(D, bicho(no), d), 'No puede aprenderlo'); assert.ok(compatible(D, no, L.find(q => q.tipo === 'normal')));
});
test('discos: la tienda no repite los tuyos y el primero sirve a tu equipo', () => {
  const equipo = [bicho(D.reparto.iniciales[0], 1)], tengo = L.slice(0, 5).map(d => d.id);
  for (let s = 1; s < 40; s++) { const O = ofrece(D, { ...K, enTienda: 2 }, tengo, equipo, azar(s)); assert.equal(O.length, 2); assert.ok(O.every(d => !tengo.includes(d.id))); assert.equal(noAprende(D, equipo[0], O[0]), ''); }
  assert.deepEqual(ofrece(D, K, L.map(d => d.id), equipo, azar(1)), []);
});
test('discos: comprar uno lo guarda para siempre y salir sin guardar no devuelve la ceniza', () => {
  const g = Object.defineProperties({ D: { ...D, discos: K }, meta: { partida: { run: { ceniza: 100 } } }, veces: 0, save() { this.veces++; } }, Object.getOwnPropertyDescriptors(Discos)), id = L[0].id;
  assert.ok(g.ganaDisco(id, 60)); assert.equal(g.ganaDisco(id, 60), false); assert.deepEqual(g.meta.discos, [id]); assert.equal(g.meta.partida.run.ceniza, 40); assert.equal(g.veces, 1);
});
test('discos: uno tuyo que ya no se vende sigue en la colección', () => {
  const fuera = Object.keys(D.ataques).find(a => a !== D.basico && !L.some(d => d.id === a)), C = coleccion(D, K, [fuera, 'no_existe', L[0].id]); assert.equal(C.length, L.length + 1); assert.equal(C.at(-1).id, fuera); assert.ok(C.at(-1).clase);
});
test('discos: en las tiendas hay pedestales para todo', () => { for (const p of PLANTILLAS.tienda) assert.ok(p.filas.join('').split('m').length - 1 >= 7 + K.enTienda, p.nombre); });
