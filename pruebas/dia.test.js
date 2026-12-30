// El paso del día: encuentros y evoluciones que dependen de la hora, solo en las regiones donde pasa el tiempo
import test from 'node:test';
import assert from 'node:assert/strict';
import { eligeLance } from '../roguelike/lances.js';
import { regionDe, cuando } from '../roguelike/regiones.js';
import { evolucionQueToca, REQUISITOS } from '../motor/evolucion.js';
import { Progreso } from '../criaturas/progreso.js';
import { abre, montar, J, azar } from './util.js';

const EN = J('roguelike/encuentros.json'), R = J('roguelike/regiones.json'), fases = R.ciclo.fases.map(f => f.id), D = montar(await abre('umbral'));

test('cada encuentro de una región sale solo allí y a sus horas', () => {
  for (const e of EN.lista.filter(e => e.region)) { assert.ok(regionDe(R, e.region)?.ciclo); for (const f of e.fase || []) assert.ok(fases.includes(f)); }
  for (const f of fases) { const salen = new Set(); for (let s = 0; s < 500; s++) salen.add(eligeLance(EN, azar(s), [], { region: 'region_2', fase: f })); for (const e of EN.lista) assert.equal(salen.has(e.id), !e.fase || e.fase.includes(f), e.id + ' ' + f); }
  for (let s = 0; s < 200; s++) assert.ok(!EN.lista.find(e => e.id === eligeLance(EN, azar(s), [], { region: 'region_1' })).region);
});
test('las evoluciones con hora esperan a que llegue, y donde no pasa el tiempo valen siempre', () => {
  const S = [{ a: 'sol', condiciones: [{ kind: 'level', value: 5 }, { kind: 'phase', value: ['amanecer', 'dia'] }] }, { a: 'luna', condiciones: [{ kind: 'level', value: 5 }, { kind: 'phase', value: 'noche' }] }], va = fase => evolucionQueToca(S, { nivel: 5, fase });
  assert.equal(va('dia'), 'sol'); assert.equal(va('noche'), 'luna'); assert.equal(va('atardecer'), null); assert.equal(va(''), 'sol'); assert.equal(cuando(R, ['amanecer', 'dia']), 'al amanecer o de día');
  for (const v of ['', [], 3, null]) assert.equal(REQUISITOS.phase.vale(v), false);
});
test('las horas de las evoluciones del juego base existen, y las ramas cambian con ellas', () => {
  const con = Object.entries(D.criaturas).filter(([, c]) => c.evoluciones.some(e => e.condiciones.some(q => q.kind === 'phase'))); assert.ok(con.length); const p = new Progreso(D, {});
  for (const [id, c] of con) { for (const e of c.evoluciones) for (const q of e.condiciones) if (q.kind === 'phase') assert.ok([].concat(q.value).every(f => fases.includes(f))); const n = f => { p.fase = f; return p.ramas(id, 60).length; }; assert.equal(n(''), c.evoluciones.length); assert.ok(fases.every(f => n(f) < c.evoluciones.length && n(f) > 0)); }
});
test('cada fase cuenta lo que hace', () => { for (const f of R.ciclo.fases) { assert.ok(f.texto && f.cuando && f.icono); assert.ok(Object.keys(f.efectos).every(k => J('roguelike/riesgos.json').nota.includes(k) || k === 'marcadas')); } });
