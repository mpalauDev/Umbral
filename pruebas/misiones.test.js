// Misiones secundarias: cómo se cuentan, cuándo se ofrecen y que los datos estén completos
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { J } from './util.js';
import { misionDe, encaja, nueva, pasoDe, avanza, ofrecibles, donDe, elige, favorDe, deMisiones } from '../roguelike/misiones.js';

const K = J('roguelike/misiones.json'), DONES = J('roguelike/dones.json').lista, lee = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const una = (pasos, premio = { efecto: 'x', valor: 2 }) => ({ id: 'a', pasos, premio });

test('misiones: un suceso cuenta si cumple todo lo que pide el paso', () => {
  const p = { que: 'captura', si: { tipo: 'agua' }, n: 2 };
  assert.ok(encaja(p, 'captura', { tipo: ['roca', 'agua'] })); assert.ok(!encaja(p, 'captura', { tipo: ['roca'] })); assert.ok(!encaja(p, 'derrota', { tipo: ['agua'] })); assert.ok(!encaja(p, 'captura')); assert.ok(!encaja(undefined, 'captura'));
  assert.ok(encaja({ que: 'combate', si: { rival: ['elite', 'lider'] } }, 'combate', { rival: 'lider' }));
});
test('misiones: se avanza paso a paso y no se pasa de la cuenta', () => {
  const m = una([{ que: 'cofre', n: 2 }, { que: 'sala', n: 1 }]), e = nueva();
  assert.equal(avanza(m, e, 'sala'), null); assert.deepEqual(avanza(m, e, 'cofre'), { suma: 1 }); const q = avanza(m, e, 'cofre', {}, 5); assert.equal(q.suma, 1); assert.equal(q.pasa, m.pasos[0]); assert.equal(q.fin, false); assert.equal(pasoDe(m, e), m.pasos[1]);
  assert.ok(avanza(m, e, 'sala').fin); assert.equal(avanza(m, e, 'sala'), null);
});
test('misiones: lo que rompe la cuenta la pone a cero, y la planta rota no vale', () => {
  const m = misionDe(K, 'fiambrera'), e = nueva(); assert.ok(avanza(m, e, 'planta')); assert.ok(avanza(m, e, 'hoguera').rota); assert.equal(e.van, 0); assert.equal(avanza(m, e, 'planta'), null);
  assert.ok(avanza(m, e, 'planta')); assert.ok(avanza(m, e, 'planta').fin);
  const s = misionDe(K, 'socorro'), f = nueva(); for (let i = 0; i < 4; i++) avanza(s, f, 'combate', { caidas: false }); assert.ok(avanza(s, f, 'combate', { caidas: true }).rota); for (let i = 0; i < 4; i++) avanza(s, f, 'combate', { caidas: false }); assert.ok(avanza(s, f, 'combate', { caidas: false }).fin);
});
test('misiones: los distintos no se repiten, y con dos tipos cuenta uno por criatura', () => {
  const m = misionDe(K, 'retratos'), e = nueva(); avanza(m, e, 'captura', { tipo: ['agua'] }); assert.equal(avanza(m, e, 'captura', { tipo: ['agua'] }), null); assert.deepEqual(avanza(m, e, 'captura', { tipo: ['agua', 'roca'] }), { suma: 1 }); assert.deepEqual(e.vistos, ['agua', 'roca']);
});
test('misiones: no se ofrecen las hechas, las que llevas, las que no dan tiempo ni una habilidad que nadie tenga', () => {
  const ids = o => ofrecibles(K, { dones: DONES, quedan: 9, ...o }).map(m => m.id), todas = K.lista.map(m => m.id);
  assert.deepEqual(ids({}), todas); assert.ok(!ids({ hechas: { tunel: 1 } }).includes('tunel')); assert.ok(!ids({ activas: { tunel: nueva() } }).includes('tunel')); assert.ok(!ids({ quedan: 0 }).includes('fiambrera')); assert.ok(!ids({ dones: [] }).includes('cana'));
  assert.equal(elige([], Math.random), null); assert.equal(elige(K.lista, () => 0), K.lista[0]); assert.equal(elige(K.lista, () => .99999), K.lista.at(-1));
});
test('misiones: el premio solo vale cuando está cumplida', () => {
  const m = K.lista.find(m => m.premio.efecto === 'regateo'); assert.equal(favorDe(K, undefined, 'regateo'), 0); assert.equal(favorDe(K, { [m.id]: 1 }, 'regateo'), m.premio.valor); assert.equal(favorDe(K, { [m.id]: 1 }, undefined), 0, 'una misión que da una habilidad no cuenta como efecto');
  const [b] = deMisiones(K, { tunel: { paso: 0, van: 1 } }, {}, { tunel: 1 }); assert.ok(b.hecha); assert.deepEqual([b.de, b.a, b.max], [1, 3, 3]);
});
test('misiones: los datos están completos', () => {
  const ids = K.lista.map(m => m.id), codigo = lee('roguelike/vecinos.js') + ['nucleo/game.js', 'roguelike/mazmorra.js', 'roguelike/farol.js', 'roguelike/encuentros.js', 'roguelike/crecer.js', 'roguelike/vasijas.js', 'roguelike/gimnasios.js', 'roguelike/entrenador.js'].map(lee).join(''), fichas = J('entrenadores/fichas.json'), iconos = lee('interfaz/icons.js');
  assert.equal(new Set(ids).size, ids.length); for (const id in K.gente) { assert.ok(!fichas[id]); for (const s of ['', '_accion']) assert.ok(existsSync(new URL(`../entrenadores/sprites/${id}${s}.png`, import.meta.url)), id + s); }
  for (const m of K.lista) {
    assert.ok(K.gente[m.vecino], m.id); assert.match(codigo, new RegExp(`\\n  ${m.escena}: \\{ salas`), `${m.id}: escena`); assert.ok(m.encuentro.length && m.pide.length && m.pasos.length, m.id);
    for (const p of m.pasos) { assert.ok(p.n > 0 && p.texto && p.cumple.length, m.id); assert.ok(codigo.includes(`suceso('${p.que}'`), `${m.id}: nadie cuenta "${p.que}"`); }
    assert.match(iconos, new RegExp(`\\b${m.premio.icono}\\b[:' =]`), `${m.id}: icono`); assert.ok(m.premio.nombre && m.premio.texto, m.id);
    if (m.premio.don) assert.ok(donDe(m, DONES), m.id); else assert.ok(codigo.includes(`favor('${m.premio.efecto}')`) || /^(mecha|entrena):/.test(m.premio.efecto), `${m.id}: nadie usa "${m.premio.efecto}"`);
  }
  for (const d of DONES.filter(d => d.mision)) assert.ok(misionDe(K, d.mision)?.premio.don, d.id);
});
