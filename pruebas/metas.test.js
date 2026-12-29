// Las barras del final de la partida: qué tareas salen, en qué orden y cuáles se completan
import test from 'node:test';
import assert from 'node:assert/strict';
import { alEmpezar, deEntrenador, deFragua, deCaramelos, mejora } from '../roguelike/metas.js';
// Las clases de la base están abiertas desde el principio, pero un mod puede cerrar alguna con "pide"
const cerradas = [['a', 'combates', 10], ['b', 'planta', 2], ['c', 'partidas', 3], ['d', 'especies', 10]].map(([id, que, n]) => ({ id, nombre: id, icono: 'ojo', pide: { que, n } })), K = { lista: cerradas }, C = (combates, planta = 1, especies = 0, partidas = 0, criticos = 0) => ({ combates, planta, especies, partidas, criticos });

test('metas: solo salen las mejoras de entrenador que avanzan, y las conseguidas van al final', () => {
  assert.deepEqual(deEntrenador(K, C(4), C(4)), []);
  const L = deEntrenador(K, C(4, 1, 1, 0), C(12, 2, 4, 1)); assert.ok(L.length && L.length <= 4); assert.ok(L.every(m => m.a > m.de && m.a <= m.max && m.icono && m.dice)); assert.ok(L.at(-1).hecha);
  const h = L.map(m => m.hecha); assert.deepEqual(h, [...h].sort((a, b) => a - b)); // ninguna a medias detrás de una conseguida
  assert.ok(!deEntrenador(K, C(500, 9, 500, 500, 500), C(900, 9, 900, 900, 900)).length); // las que ya tenías no vuelven a salir
});
test('metas: la Fragua enseña lo recién alcanzado, lo que ya podías pagar o lo siguiente', () => {
  const L = [30, 60, 100].map(coste => ({ nombre: `c${coste}`, coste }));
  assert.equal(deFragua(L, 20, 70).nombre, 'c60'); assert.ok(deFragua(L, 20, 70).hecha); assert.equal(deFragua(L, 65, 90).nombre, 'c60');
  const q = deFragua(L, 5, 20); assert.deepEqual([q.nombre, q.de, q.a, q.max, q.hecha], ['c30', 5, 20, 30, false]); assert.equal(deFragua([], 5, 20), null);
});
test('metas: caramelos hacia lo más barato que falte', () => {
  const prog = { nodos: () => [{ k: 'a', t: 'ataque', id: 'x', caramelos: 0 }, { k: 'b', t: 'ataque', id: 'y', caramelos: 20 }, { k: 'c', t: 'habilidad', id: 'z', caramelos: 12 }], tiene: (_, k) => k === 'a', caramelos: () => 9 };
  assert.deepEqual(deCaramelos(prog, 'q', 4), { t: 'habilidad', id: 'z', de: 5, a: 9, max: 12, hecha: false }); assert.equal(deCaramelos({ ...prog, tiene: () => true }, 'q', 4), null);
});
test('metas: una partida guardada de antes, sin la cuenta del principio, también vale', () => {
  assert.deepEqual(alEmpezar({ wins: 3 }, C(10, 2, 5, 1)), C(7, 2, 5, 0)); assert.deepEqual(alEmpezar({ wins: 3, cuenta: C(1) }, C(10)), C(1));
  assert.ok(mejora({ planta: 1, wins: 1 }, null)); assert.ok(mejora({ planta: 2, wins: 1 }, { planta: 1, wins: 9 })); assert.ok(!mejora({ planta: 1, wins: 9 }, { planta: 1, wins: 9 }));
});
