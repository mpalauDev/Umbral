// Gimnasios: plantas de una partida, equipos de los líderes, medallas, salas con varios entrenadores, hierba alta y partidas guardadas de antes
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { recorridoDe, liderDe, equipoDe, cenizaDe, gruposDe, suerteDe, reubica } from '../roguelike/lideres.js';
import { FLUJOS, generarPiso } from '../roguelike/pisos.js';
import { monta } from '../contenido/proyeccion.js';
import { validaJuego } from '../contenido/validador.js';

const url = f => new URL('../' + f, import.meta.url), lee = f => JSON.parse(readFileSync(url(f)));
const K = lee('roguelike/gimnasios.json'), P = lee('roguelike/plantas.json').lista, W = lee('roguelike/mundos.json').lista, F = lee('entrenadores/fichas.json'), DO = lee('roguelike/dones.json');
const azar = s => () => (s = s * 16807 % 2147483647) / 2147483647, de = id => P.findIndex(p => p.id === id), LD = K.lideres.lista;

test('gimnasios: ocho líderes seguidos y después el laboratorio, que cierra la partida', () => {
  const r = recorridoDe(P, 0); assert.deepEqual([r.desde, r.hasta], [0, 8]); for (let i = 0; i < 8; i++) assert.ok(liderDe(K, P[i]), P[i].id); assert.equal(liderDe(K, P[8]), null); assert.ok(P[8].fin); assert.equal(liderDe(K, P[0]).tipo, 'roca');
  assert.deepEqual(recorridoDe(P, 9), { desde: 9, hasta: 12 }); assert.deepEqual(recorridoDe(P, 13), { desde: 13, hasta: de('akari_palacio') }); assert.deepEqual(recorridoDe(P, 4), r); assert.deepEqual(recorridoDe([{}, {}], 1), { desde: 0, hasta: 1 });
  assert.equal(new Set(P.map(p => p.id)).size, P.length); for (const R of [...new Set(LD.map(l => l.region))].map(r => LD.filter(l => l.region === r))) assert.equal(new Set(R.map(l => l.tipo)).size, R.length);
});
test('gimnasios: cada líder tiene ficha, dibujos y una habilidad distinta que existe', () => {
  const dones = JSON.stringify(DO); assert.equal(new Set(LD.map(l => l.don)).size, LD.length); assert.equal(new Set(LD.map(l => l.medalla.nombre)).size, LD.length);
  for (const l of LD) { assert.ok(de(l.planta) >= 0, l.id); assert.ok((F[l.id] ?? F.lista?.[l.id])?.nombre, l.id); assert.ok(dones.includes(`"id": "${l.don}"`) || dones.includes(`"id":"${l.don}"`), l.don); for (const s of ['', '_accion']) assert.ok(existsSync(url(`entrenadores/sprites/${l.id}${s}.png`)), l.id + s); }
});
const c = (raiz, tipos, total, rareza = 'comun') => ({ raiz, tipos, total, rareza }), Q = { a: c('a', ['roca'], 300), a2: c('a', ['roca'], 420), b: c('b', ['roca'], 250), d: c('d', ['agua'], 280), e: c('e', ['roca'], 500), j: c('j', ['roca'], 600, 'jefe') }, t = { total: q => q.total, dentro: () => true, centro: 300, desde: 200, hasta: 600, min: 200, max: 600 };
test('líderes: equipo de su tipo, sin repetir familia ni llevar jefes, y el más fuerte al final', () => {
  const L = equipoDe({ equipo: 2, tipo: 'roca' }, Q, { a: 1, a2: 1, b: 1, d: 1 }, t, () => true, L => [...L]); assert.deepEqual(L, ['b', 'a']);
  assert.deepEqual(equipoDe({ equipo: 2, tipo: 'roca', criaturas: ['d', 'zz', 'a'] }, Q, {}, t, () => true, L => L), ['d', 'a']);
  // En las islas, un equipo escrito a mano crece con tus medallas: salen las últimas, y el as no falta nunca
  assert.deepEqual(equipoDe({ equipo: 2, crece: true, tipo: 'roca', criaturas: ['d', 'b', 'a'] }, Q, {}, t, () => true, L => L), ['b', 'a']);
  const M = equipoDe({ equipo: 3, tipo: 'agua' }, Q, { a: 1, b: 1, d: 1 }, t, () => false, L => [...L]); assert.equal(M.length, 3); assert.ok(M.includes('d'), 'si no hay bastantes de su tipo, completa con las de la planta');
});
test('medallas: repetir una da ceniza, y más cuanto más abajo', () => { assert.ok(cenizaDe(K, 0) > 0); assert.ok(cenizaDe(K, 7) > cenizaDe(K, 0)); });
test('grupos: siempre hay alguna sala con varios, y la primera de la partida es de uno', () => {
  for (let i = 0; i < 9; i++) for (let s = 1; s < 80; s++) { const S = gruposDe(K, ['x', 'y', 'z'], i, azar(s)), n = Object.values(S); assert.ok(n.some(v => v > 1)); assert.ok(n.every(v => v >= 1 && v <= 3)); if (!i) assert.equal(S.x, 1); if (i + 1 < K.grupos.tresDesde) assert.ok(n.every(v => v < 3)); }
  assert.deepEqual(gruposDe(K, [], 3, azar(1)), {});
});
test('hierba alta: una sala de captura por planta, y lo raro sale poco', () => {
  for (const [i] of FLUJOS.entries()) assert.equal(generarPiso({ semilla: 5 + i, flujo: i, barreras: ['rocas', 'sello'], criaturas: ['a', 'b', 'c', 'd'], secretos: [.9, .35] }).salas.filter(s => s.tipo === 'captura').length, 1, FLUJOS[i].nombre);
  const r = azar(9), T = {}; for (let i = 0; i < 2000; i++) { const q = suerteDe(K, r).id; T[q] = (T[q] || 0) + 1; } const [n, a, b] = K.salvajes.suerte.map(q => T[q.id]); assert.ok(n > a && a > b && b > 0);
});
test('partidas guardadas: las de antes caen en la misma planta, y una planta quitada no rompe nada', () => {
  const m = { marca: { planta: 2 }, records: [{ planta: 3 }], partida: { v: 1, run: { planta: 2, desde: 2, vista: 2 } } }; assert.ok(reubica(m, P)); assert.equal(m.partida.v, 2); assert.equal(m.partida.id, 'planta_3'); assert.equal(m.partida.run.planta, de('planta_3')); assert.equal(m.partida.run.desde, de('planta_3')); assert.equal(m.marca.planta, de('planta_2') + 1); assert.equal(m.records[0].planta, de('planta_3') + 1);
  const copia = structuredClone(m); assert.equal(reubica(m, P), false); assert.deepEqual(m, copia);
  const q = { lista: 2, ceniza: 5, partida: { v: 2, id: 'no_existe', run: { planta: 1, ceniza: 7 } } }; assert.ok(reubica(q, P)); assert.equal(q.ceniza, 12); assert.equal(q.partida, undefined); const nada = {}; reubica(nada, P); assert.equal(nada.lista, 2);
});
test('mods: cambian líderes, medallas y nombres de plantas, y sus textos se escapan', () => {
  const base = { ajustes: {}, partida: { partidaDemo: { jefes: {} } }, equipos: { lista: {} }, plantas: P, mundos: W, gimnasios: K }, cr = { criaturas: { x: { num: 7, rareza: 'comun', previa: '' } } };
  const D = monta(cr, { gyms: { lider_1: { type: 'agua', size: 2, medal: 'M<i>', color: '#112233' } }, worlds: { mundo_1: { floors: ['Uno', 'Final'] } } }, base), l = D.gimnasios.lideres.lista[0];
  assert.deepEqual([l.tipo, l.equipo, l.medalla.nombre, l.medalla.color, l.don], ['agua', 2, 'M&#60;i&#62;', '#112233', LD[0].don]); assert.deepEqual(D.gimnasios.lideres.lista[1], LD[1]);
  assert.equal(D.mundos[0].plantas[0], 'Uno'); assert.equal(D.mundos[0].plantas.at(-1), 'Final'); assert.equal(D.mundos[0].plantas[3], W[0].plantas[3]); assert.equal(D.mundos[0].plantas.length, 9);
  assert.equal(monta(cr, { worlds: { mundo_1: { floors: { gimnasio_3: 'Tres' } } } }, base).mundos[0].plantas[2], 'Tres');
  assert.ok(validaJuego({ gyms: { otro: {} } }, { creatures: [] }).length); assert.ok(validaJuego({ gyms: { lider_1: { type: 'no_hay' } } }, { creatures: [], types: [] }).length); assert.equal(validaJuego({ gyms: { lider_1: { type: 'agua', size: 3, medal: 'Perla', color: '#58b4f8' } } }, { creatures: [], types: [{ id: 'agua' }] }).length, 0);
  const Z = monta(cr, { zone_numbers: { planta_1: [1, 38], gimnasio_4: [5, 9] } }, base).plantas; assert.deepEqual(Z[0].numeros, [1, 38]); assert.deepEqual(Z[1].numeros, [1, 38]); assert.deepEqual(Z[3].numeros, [5, 9]); assert.deepEqual(Z[8].numeros, P[8].numeros);
});
