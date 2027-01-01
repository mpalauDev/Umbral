// Con qué bola se atrapó cada criatura: una tuya nace sin ninguna, conserva la que se le dé y no la pierde al subir de nivel.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Crecer } from '../roguelike/crecer.js';
import { abre, montar } from './util.js';
import { partida } from './partida-util.js';
const D = montar(await abre('umbral')), [a, b] = Object.keys(D.criaturas);
test('la bola con la que se atrapó va con la criatura', () => {
  const g = partida({ ...D, plantas: D.plantas ?? [{ id: 'planta_1' }] }, { pareja: [a, b] }); Object.assign(g, { mecha: () => 0, talento: () => 0, crecida: Crecer.crecida, setLevel: Crecer.setLevel, mio: Crecer.mio });
  const c = g.mio(a, 5); assert.equal(c.bola, '');
  c.bola = D.bolas[0].id; g.setLevel(c, 6); assert.equal(c.bola, D.bolas[0].id); assert.equal(JSON.parse(JSON.stringify(c)).bola, D.bolas[0].id);
});
