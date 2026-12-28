import test from 'node:test';
import assert from 'node:assert/strict';
import { apunta, resumen, CUANTAS } from '../roguelike/records.js';
const R = (planta, wins, seg, fin) => resumen({ planta, wins, seg }, [{ id: 'x', nivel: 3, vida: 9 }], fin, 1);
test('récords: orden, puesto y tope de diez', () => {
  const m = {}; assert.equal(apunta(m, R(0, 0, 5)), 0, 'sin ningún combate ganado no entra'); assert.equal(apunta(m, R(1, 8, 300)), 1); assert.equal(apunta(m, R(1, 8, 200)), 1, 'a igualdad gana la más rápida'); assert.equal(apunta(m, R(2, 5, 900)), 1, 'llegar más abajo vale más'); assert.equal(apunta(m, R(1, 20, 900, true)), 1, 'acabar vale más que nada');
  for (let i = 0; i < 12; i++) apunta(m, R(3, i + 1, 10)); assert.equal(m.records.length, CUANTAS); assert.equal(m.records[0].fin, true); assert.equal(apunta(m, R(0, 1, 1)), 0); assert.deepEqual(m.records[0].equipo, [{ id: 'x', nivel: 3 }]);
});
