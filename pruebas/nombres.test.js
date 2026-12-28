import test from 'node:test';
import assert from 'node:assert/strict';
import { LARGO, limpia, nombra } from '../roguelike/nombres.js';
import { resumen } from '../roguelike/records.js';
test('nombres: se recortan, no llevan HTML y no valen vacíos', () => {
  assert.equal(limpia('  Ñandú   azul '), 'Ñandú azul'); assert.equal(limpia('<b onclick="x">&'), 'b onclickx'); assert.equal([...limpia('a'.repeat(40))].length, LARGO); assert.equal(limpia("D'Artacán"), 'D’Artacán');
  for (const t of ['', '   ', '...', '<>', null, undefined]) assert.equal(limpia(t), '');
});
test('nombres: el puesto se conserva al evolucionar y, sin él, sale el de la especie', () => {
  const D = { criaturas: { a: { nombre: 'Uno' }, b: { nombre: 'Dos' } } }, c = { id: 'a' }; assert.equal(nombra(D, c).nombre, 'Uno'); c.id = 'b'; assert.equal(nombra(D, c).nombre, 'Dos'); c.mote = 'Pepa'; c.id = 'a'; assert.equal(nombra(D, c).nombre, 'Pepa');
});
test('nombres: los récords guardan el del personaje y los de las capturas', () => {
  const r = resumen({ planta: 0, wins: 1, nombres: ['Ana'] }, [{ id: 'a', nivel: 2 }, { id: 'b', nivel: 3, mote: 'Pepa' }], false, 1); assert.deepEqual(r.nombres, ['Ana']); assert.deepEqual(r.equipo, [{ id: 'a', nivel: 2 }, { id: 'b', nivel: 3, mote: 'Pepa' }]);
});
