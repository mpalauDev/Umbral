// La torre de la última planta de la segunda región: sus datos, a qué nivel se ponen los rivales y qué llevan (roguelike/torre-reglas.js)
import test from 'node:test';
import assert from 'node:assert/strict';
import { J, abre, montar } from './util.js';
import { fundeSistema } from '../contenido/sistemas.js';
import { nivelEquipo, nivelRival, movimientos, revisaTorre, DIBUJOS } from '../roguelike/torre-reglas.js';
const T = J('roguelike/torre.json'), D = montar(await abre('umbral')), fichas = J('entrenadores/fichas.json'), clon = o => structuredClone(o);

test('los datos de la torre valen: cinco pisos con gente, criaturas y movimientos que existen', () => {
  assert.deepEqual(revisaTorre(T), []); assert.equal(T.pisos.length, 5); assert.deepEqual(T.pisos.map(p => p.dibujo), DIBUJOS);
  for (const p of T.pisos) { assert.ok(fichas[p.entrenador], p.id); assert.ok(D.tipos[p.tipo], p.id); for (const q of p.equipo) { assert.ok(D.criaturas[q.criatura], q.criatura); for (const a of [...q.ataques ?? [], ...q.ademas ?? []]) assert.ok(D.ataques[a], a); } }
  const P = J('roguelike/plantas.json').lista.filter(p => p.torre); assert.equal(P.length, 1); assert.equal(J('roguelike/gimnasios.json').lideres.lista.find(l => l.planta === P[0].id).id, T.pisos.at(-1).entrenador, 'arriba espera quien da la medalla');
});
test('el nivel sale de la media de tus mejores y guarda la ventaja de cada rival', () => {
  assert.equal(nivelEquipo(T, [60, 10, 62, 58, 5]), 60); assert.equal(nivelEquipo(T, [30]), 30); assert.equal(nivelEquipo(T, []), 1);
  assert.equal(nivelRival(T, 40, 60), 60); assert.equal(nivelRival(T, 50, 60), 70); assert.equal(nivelRival(T, 47, 12), 47, 'nunca baja del que tiene escrito');
});
test('un equipo lleva sus movimientos escritos, o los de su nivel y alguno de más', () => {
  const hay = a => a !== 'no_existe', serie = ['golpe', 'a', 'b', 'c', 'd'];
  assert.deepEqual(movimientos({ ataques: ['x', 'no_existe', 'y'] }, serie, 'golpe', hay), ['golpe', 'x', 'y']); assert.deepEqual(movimientos({ ademas: ['x'] }, serie, 'golpe', hay), ['golpe', 'a', 'b', 'c', 'x']);
  assert.deepEqual(movimientos({ ataques: ['no_existe'] }, serie, 'golpe', hay), serie, 'si no existe ninguno, los de su nivel'); assert.deepEqual(movimientos({ ademas: ['a'] }, serie, 'golpe', hay), serie);
});
test('un mod cambia el nombre, un equipo o un tipo; los pisos no se añaden ni se quitan', () => {
  const con = m => { const A = []; return { v: fundeSistema('torre', clon(T), m, t => A.push(t)), A }; };
  const { v, A } = con({ nombre: 'Otra', pisos: [{ id: 'piso_2', tipo: 'fuego', equipo: [{ criatura: 'bicho_006', nivel: 50, ataques: ['tomar_el_testigo'] }] }] }); assert.deepEqual(A, []); assert.equal(v.nombre, 'Otra'); assert.equal(v.pisos[1].equipo.length, 1); assert.equal(v.pisos[1].entrenador, T.pisos[1].entrenador); assert.deepEqual(v.pisos[0], T.pisos[0]);
  const f = con({ pisos: [{ id: 'piso_6' }, { id: 'piso_1', quita: true }] }); assert.equal(f.v.pisos.length, 5); assert.equal(f.A.length, 2);
  for (const mal of [{ dibujo: 'nube' }, { fuerza: [1] }, { equipo: [] }, { equipo: [{ criatura: 'x' }] }, { equipo: [{ criatura: 'x', nivel: 5, ataques: ['a', 'b', 'c', 'd', 'e'] }] }]) { const Q = clon(T); Object.assign(Q.pisos[0], mal); assert.equal(revisaTorre(Q).length, 1, JSON.stringify(mal)); }
});
