// Lo que puede hacer un movimiento además de pegar: relevos, trampas, protecciones, golpes con condiciones y evoluciones con objeto.
// Los movimientos se inventan aquí, sobre el paquete de ejemplo: las reglas son del motor, no de un catálogo.
import test from 'node:test';
import assert from 'node:assert/strict';
import { crearMotor } from '../motor/motor.js';
import { Progreso } from '../criaturas/progreso.js';
import { abre, montar, resto, J } from './util.js';

const p = await abre('ejemplo');
const fila = (id, x, ...efs) => { p.tablas.moves.push({ id, name: id, type_id: p.tablas.moves.find(m => m.type_id).type_id, category: 'physical', target: 'opponent', pp: 10, ...x }); efs.forEach((e, i) => p.tablas.move_effects.push({ id: `${id}.${i + 1}`, move_id: id, order: i + 1, ...e })); };
const golpe = (id, params, ...mas) => fila(id, { power: 12 }, { effect: 'damage', params }, ...mas);
p.tablas.status_conditions.push({ id: 'callado', name: 'Callado', duration: 3, blocks_category: 'status' });
golpe('normal'); golpe('siempre_critico', { always_crit: true }); golpe('exacto', { fixed: 7 }); golpe('retirada', undefined, { effect: 'switch_out', phase: 'after' });
golpe('de_estreno', { needs: { 'self.rounds': 0 } }); golpe('se_adelanta', { needs: { 'target.choice': ['physical', 'special'] } }); golpe('con_la_defensa', { attack_from: 'defense' }); golpe('con_lo_suyo', { attack_from: 'target' });
golpe('rabia', undefined, { effect: 'rampage', phase: 'after', params: { rounds: [2, 2], status: 'callado' } }); golpe('atraviesa', { pierce_dodge: true }); golpe('arranca', undefined, { effect: 'remove_item', target: 'target', phase: 'hit' });
fila('se_estrella', { power: 12, accuracy: 50 }, { effect: 'damage', params: { crash: .5 } });
fila('calla', { category: 'status' }, { effect: 'apply_status', target: 'target', phase: 'hit', params: { status: 'callado' } });
fila('se_cubre', { category: 'status', target: 'self' }, { effect: 'dodge', target: 'self', params: { whole_round: true, fades: .33, contact_fraction: .125 } });
fila('pide_un_deseo', { category: 'status', target: 'self' }, { effect: 'heal', target: 'self', params: { fraction: .5, delay: 1 } });
fila('siembra', { category: 'status' }, { effect: 'set_trap', params: { trap: 'Púas', fraction: .125 } }); fila('barre', { category: 'status', target: 'self' }, { effect: 'clear_traps' });
fila('pasa_el_testigo', { category: 'status', target: 'self' }, { effect: 'switch_out', phase: 'after', params: { passes: true } }); fila('echa', { category: 'status' }, { effect: 'force_out', target: 'target', phase: 'hit' });
p.tablas.status_conditions.push({ id: 'velo', name: 'Velo', duration: 5, beneficial: true, guards: ['callado'] }); fila('se_vela', { category: 'status', target: 'all_allies' }, { effect: 'apply_status', target: 'all_allies', params: { status: 'velo' } });
const D = montar(p);
const duelo = (tira = () => .5, O = D) => { const M = crearMotor(O, tira), nueva = () => M.entrar(M.crear('cubo', 20, { ataques: ['toque', 'normal'] })), A = nueva(), B = nueva(), b = M.batalla([A, null], [B, null]); return { M, A, B, b, nueva, usa: (id, de = 0) => M.actuar(b, { lado: de, hueco: 0, ataque: id, objetivo: 0 }) }; };
const dar = (d, ...L) => { for (const c of [d.A, d.B]) { c.ataques = ['toque', ...L]; c.pp = Object.fromEntries(L.map(a => [a, 10])); } return d; };

test('golpe crítico seguro, vida exacta y daño medido con otra característica', () => {
  const d = duelo(), n = (a, x) => d.M.dano(d.A, d.B, a, {}, { azar: false, ...x });
  dar(d, 'siempre_critico', 'exacto'); assert.equal(d.usa('siempre_critico').golpes[0].critico, true); const v = d.B.vida; d.usa('exacto'); assert.equal(v - d.B.vida, 7);
  d.A.def = d.A.atk * 3; assert.ok(n('con_la_defensa') > n('normal') * 2); d.B.atk = d.A.atk * 3; assert.ok(n('con_lo_suyo') > n('normal') * 2);
});
test('la escala de las potencias cambia el daño de los movimientos, no el de vida exacta', () => {
  const O = { ...D, combate: { ...D.combate, escalaPotencia: .5 } }, n = (Q, a) => { const d = duelo(undefined, Q); return d.M.dano(d.A, d.B, a, {}, { azar: false }); };
  assert.ok(Math.abs(n(O, 'normal') - n(D, 'normal') / 2) <= 1); assert.equal(n(O, 'exacto'), 7);
});
test('un golpe con condición falla si no se cumple, y el que se estrella hiere a quien lo usa', () => {
  let d = dar(duelo(), 'de_estreno', 'se_adelanta', 'calla', 'normal'); assert.equal(d.usa('de_estreno').golpes[0].fallo, false); d.M.finRonda(d.b); assert.equal(d.usa('de_estreno').golpes[0].fallo, true);
  d = dar(duelo(), 'se_adelanta', 'calla', 'normal'); for (const [suya, falla] of [['calla', true], ['normal', false]]) { d.M.orden(d.b, [{ lado: 0, hueco: 0, ataque: 'se_adelanta', objetivo: 0 }, { lado: 1, hueco: 0, ataque: suya, objetivo: 0 }]); assert.equal(d.usa('se_adelanta').golpes[0].fallo, falla, suya); }
  d = dar(duelo(() => .9), 'se_estrella'); d.usa('se_estrella'); assert.equal(d.A.vida, d.A.vidaMax - Math.round(d.A.vidaMax / 2));
});
test('protegerse vale para toda la ronda, castiga el contacto y sale peor si se repite', () => {
  const d = dar(duelo(() => .5), 'se_cubre', 'normal', 'atraviesa'); d.usa('se_cubre'); for (const _ of [1, 2]) assert.equal(d.usa('normal', 1).golpes[0].fallo, true); assert.equal(d.A.vida, d.A.vidaMax); assert.ok(d.B.vida < d.B.vidaMax);
  assert.ok(d.usa('atraviesa', 1).golpes[0].dano > 0); d.M.finRonda(d.b); assert.ok(!d.A.esquiva); d.usa('se_cubre'); assert.ok(!d.A.esquiva, 'con .5 y una entre tres, la segunda seguida no sale');
});
test('un estado puede impedir una clase entera de movimientos', () => { const d = dar(duelo(), 'calla', 'normal'); d.usa('calla'); assert.ok(!d.M.legales(d.B).includes('calla')); assert.ok(d.M.legales(d.B).includes('normal')); });
test('la furia no deja elegir otro movimiento hasta que se pasa, y deja su estado', () => {
  const d = dar(duelo(), 'rabia', 'normal'); d.B.vida = d.B.vidaMax = 9999; d.usa('rabia'); assert.deepEqual(d.M.legales(d.A).filter(a => a !== 'toque'), ['rabia']); d.usa('rabia'); assert.ok(d.M.legales(d.A).includes('normal')); assert.ok(d.M.estados.tiene(d.A, 'callado'));
});
test('un deseo cura al acabar la ronda siguiente', () => { const d = dar(duelo(), 'pide_un_deseo'); d.A.vida = 10; d.usa('pide_un_deseo'); d.M.finRonda(d.b); assert.equal(d.A.vida, 10); d.M.finRonda(d.b); assert.equal(d.A.vida, 10 + Math.round(d.A.vidaMax / 2)); });
test('quien se retira tras acertar pide el relevo; si falla, se queda', () => { const d = dar(duelo(), 'retirada', 'se_cubre'); assert.equal(d.usa('retirada').relevo, true); d.usa('se_cubre', 1); assert.ok(!d.usa('retirada').relevo); });
test('pasar el testigo lo dice al pedir el relevo, para que quien salga herede las etapas', () => { const d = dar(duelo(), 'pasa_el_testigo'); assert.equal(d.usa('pasa_el_testigo').relevo, 'pasa'); });
test('echar al rival lo cambia por otra, y falla si no le queda nadie', () => {
  const d = dar(duelo(), 'echa'); d.b.banca = () => true; assert.deepEqual(d.usa('echa').relevos, [{ lado: 1, hueco: 0, azar: true }]);
  assert.equal(d.M.intenciones({ campo: d.b.campo, lados: [[d.b.lados[1][0]], [d.b.lados[0][0]]], banca: d.b.banca }).length, 1, 'un rival sabe valorarlo');
  d.b.banca = () => false; const ev = d.usa('echa'); assert.ok(!ev.relevos); assert.ok(ev.efectos.some(e => e.tipo === 'falla'));
});
test('un velo impide que los rivales pongan los estados de su lista, pero no los propios', () => {
  const d = dar(duelo(), 'se_vela', 'calla', 'rabia'); d.usa('se_vela'); d.usa('calla', 1); assert.ok(!d.M.estados.tiene(d.A, 'callado')); d.usa('calla'); assert.ok(d.M.estados.tiene(d.B, 'callado')); d.M.estados.pon(d.A, 'callado'); assert.ok(d.M.estados.tiene(d.A, 'callado'));
});
test('las trampas hieren a quien entra en ese lado hasta que alguien las quita', () => {
  const d = dar(duelo(), 'siembra', 'barre'); d.usa('siembra'); const entra = () => { const c = d.nueva(); d.b.lados[1][0] = c; d.M.llegada(d.b, c); return c; }; const c = entra(); assert.equal(c.vida, c.vidaMax - Math.round(c.vidaMax / 8));
  c.ataques.push('barre'); c.pp.barre = 1; d.usa('barre', 1); const e = entra(); assert.equal(e.vida, e.vidaMax);
});
test('un objeto arrancado vuelve a su dueña al acabar el combate', () => { const d = dar(duelo(), 'arranca'); d.B.objeto = 'algo'; d.usa('arranca'); assert.equal(d.B.objeto, null); d.M.devuelve(d.B); assert.equal(d.B.objeto, 'algo'); });

test('evoluciones con objeto: se sabe cuál, y un rival cambia de forma desde su nivel', async () => {
  const q = await abre('umbral'), e = q.tablas.evolutions[0], c = q.tablas.evolution_conditions.find(r => r.evolution_id === e.id); c.kind = 'item'; c.value = 'piedra_evolucion';
  const E = montar(q, undefined, resto()); E.progreso = J('criaturas/progreso.json'); const P = new Progreso(E, {}), n = E.progreso.partida.nivelObjeto;
  assert.deepEqual(P.conObjeto(e.from_creature_id), [{ a: e.to_creature_id, objeto: 'piedra_evolucion' }]); assert.equal(P.forma(e.from_creature_id, n - 1), e.from_creature_id); assert.notEqual(P.forma(e.from_creature_id, n), e.from_creature_id);
});
test('al evolucionar se ofrecen los movimientos que la forma nueva ya sabría y la anterior no', async () => {
  const E = montar(await abre('umbral'), undefined, resto()); E.progreso = J('criaturas/progreso.json'); const P = new Progreso(E, {}), id = E.reparto.iniciales[0], a = E.criaturas[id].evoluciones[0].a, L = P.alEvolucionar(id, a, 30), ya = E.criaturas[id].aprende.map(q => q.ataque);
  assert.ok(L.length <= 2); for (const m of L) { assert.ok(!ya.includes(m)); assert.ok(E.criaturas[a].aprende.some(q => q.ataque === m && q.nivel <= 30)); }
});
