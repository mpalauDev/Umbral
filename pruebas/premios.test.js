// Lo que dan los entrenadores: siempre una subida de nivel, nada de reliquias ni mechas, y lo bueno sale poco
import test from 'node:test';
import assert from 'node:assert/strict';
import { azar, J } from './util.js';
import { reparte } from '../roguelike/premios.js';
const K = J('roguelike/partida.json').piso.premios, R = J('roguelike/objetos.json').rarezas, tira = (elite, vale = () => true, n = 4000) => { const r = azar(7); return Array.from({ length: n }, () => reparte(K, elite, vale, r)); };

test('premios: cada fila da una sola cosa y su rareza existe', () => {
  for (const p of K.lista) { assert.ok(R[p.rareza], p.id); assert.equal(p.peso.length, 2, p.id); assert.equal(['nivel', 'bolas', 'llaves', 'mapa'].filter(k => p[k]).length, 1, p.id); assert.ok(!p.bolas || p.calidad >= 1, p.id); assert.ok(!p.reliquia && !p.mecha, p.id); }
  assert.deepEqual(K.lista.filter(p => p.nivel).map(p => p.nivel), [1, 2, 3]);
});
test('premios: tres cartas distintas, con una sola de nivel', () => {
  for (const e of [false, true]) for (const L of tira(e)) { assert.equal(L.length, K.opciones); assert.equal(new Set(L).size, L.length); assert.equal(L.filter(p => p.nivel).length, 1); const G = L.map(p => p.grupo).filter(Boolean); assert.equal(new Set(G).size, G.length); }
});
test('premios: cuantos más niveles, más raro; el mapa sale poco, y la élite da mejor', () => {
  const parte = (e, f) => tira(e).filter(L => L.some(f)).length / 4000, n = (e, k) => parte(e, p => p.nivel === k), mapa = e => parte(e, p => p.mapa);
  assert.ok(n(false, 1) > n(false, 2) && n(false, 2) > n(false, 3)); assert.ok(n(true, 3) > n(false, 3)); assert.ok(mapa(false) > 0 && mapa(false) < .1, mapa(false)); assert.ok(mapa(true) > mapa(false) && mapa(true) < .25, mapa(true));
});
test('premios: lo que no sirve no sale, y sin filas de sobra hay menos cartas', () => {
  assert.ok(tira(true, p => !p.mapa).every(L => !L.some(p => p.mapa))); assert.equal(reparte(K, false, p => p.nivel, azar(1)).length, 1); assert.deepEqual(reparte(K, false, () => false, azar(1)), []);
});
