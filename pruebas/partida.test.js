// Reglas de la partida: mechas, barreras, cofres y que cada piso generado se pueda terminar sin llaves ni habilidades
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { prendidas, nivelReal, valorDe, textoDe, ofrece } from '../roguelike/mechas.js';
import { FLUJOS, generarPiso } from '../roguelike/pisos.js';

const lee = f => JSON.parse(readFileSync(new URL('../' + f, import.meta.url)));
const K = lee('roguelike/poderes.json'), P = lee('roguelike/plantas.json'), Q = lee('roguelike/partida.json').piso, M = lee('roguelike/mejoras.json');
const azar = s => () => (s = s * 16807 % 2147483647) / 2147483647;

test('mechas: cada una tiene llama, icono y un valor por nivel, más el de la llama prendida', () => {
  for (const m of K.lista) { assert.ok(K.llamas[m.llama], m.id); assert.ok(m.icono, m.id); assert.equal(m.valores.length, K.max + 1, m.id); for (let n = 1; n <= K.max + 1; n++) assert.ok(!/undefined|\{v\}/.test(textoDe(m, n)), m.id); }
  assert.equal(new Set(K.lista.map(m => m.efecto)).size, K.lista.length, 'dos mechas con el mismo efecto');
});
test('mechas: dos de la misma llama la prenden y suben un nivel; una sola, no', () => {
  const [a, b] = K.lista.filter(m => m.llama === K.lista[0].llama), una = { [a.id]: 1 }, dos = { [a.id]: 1, [b.id]: 1 };
  assert.deepEqual(prendidas(K, una), []); assert.equal(nivelReal(K, una, a), 1); assert.deepEqual(prendidas(K, dos), [a.llama]); assert.equal(nivelReal(K, dos, a), 2); assert.equal(valorDe(K, dos, a.efecto), a.valores[1]); assert.equal(valorDe(K, {}, a.efecto), 0);
});
test('mechas: se ofrecen distintas, nunca una al máximo, y sin repetir al barajar si hay de sobra', () => {
  const llena = K.lista[0], tengo = { [llena.id]: K.max };
  for (let s = 1; s < 60; s++) { const L = ofrece(K, tengo, 3, azar(s)), O = ofrece(K, tengo, 3, azar(s + 99), L.map(m => m.id)); assert.equal(new Set(L).size, 3); assert.ok(!L.includes(llena)); assert.ok(O.every(m => !L.includes(m))); assert.ok(L.some(m => m.llama === llena.llama)); }
  assert.equal(ofrece(K, Object.fromEntries(K.lista.map(m => [m.id, K.max])), 3, azar(1)).length, 0);
});
test('plantas: mundo, estilo y barreras existen', () => {
  for (const p of P.lista) { assert.ok(P.mundos[p.mundo - 1], p.nombre); lee(`escenario/estilos/${p.estilo}.json`); for (const b of p.barreras) assert.ok(['rocas', 'zarzas', 'sello'].includes(b), b); }
  for (const p of M.permanentes?.lista ?? []) if (p.mundo) assert.ok(P.lista.some(q => q.mundo === p.mundo), p.id);
});
test('cofres y secretos: siempre hay algo dentro y algún sorteo posible', () => {
  const C = Object.entries(Q.cofres).filter(([k]) => k !== 'nota'); for (const [k, c] of C) assert.ok(c.reliquia || c.mecha, k); assert.ok(C.some(([, c]) => c.peso > 0)); assert.ok(Q.cofres.madera && Q.cofres.dorado);
});
test('pisos: del principio al jefe, y a la tienda y el altar, sin abrir ninguna barrera ni encontrar un secreto', () => {
  for (const [i, f] of FLUJOS.entries()) for (const semilla of [3, 71]) {
    const p = generarPiso({ semilla, flujo: i, barreras: ['zarzas', 'sello'], criaturas: ['a', 'b', 'c', 'd'], secretos: [.9, .35] }), ve = new Set([p.inicio]);
    // un atajo solo se abre desde su lado, así que para llegar no cuenta
    for (let n = 0; n !== ve.size;) { n = ve.size; for (const e of p.enlaces) { if (e.barrera || e.secreto || e.atajo) continue; if (ve.has(e.a)) ve.add(e.b); if (ve.has(e.b)) ve.add(e.a); } }
    for (const t of ['jefe', 'tienda', 'altar', 'hoguera', 'capitan']) assert.ok(p.salas.some(s => s.tipo === t && ve.has(s.id)), `${f.nombre}: no se llega a ${t}`);
    const v = p.salas.find(s => s.tipo === 'boveda'), L = p.enlaces.filter(e => e.a === v.id || e.b === v.id); assert.ok(L.length === 1 && L[0].barrera === 'cerradura', `${f.nombre}: la cámara sellada debe tener una sola puerta, con cerradura`);
  }
});
