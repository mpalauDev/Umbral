// Lo que dan los entrenadores: una sola cosa al azar, nada de reliquias ni mechas, y lo bueno sale poco
import test from 'node:test';
import assert from 'node:assert/strict';
import { azar, J } from './util.js';
import { sorteaBotin, quienSube } from '../roguelike/premios.js';
const K = J('roguelike/partida.json').piso.premios, R = J('roguelike/objetos.json').rarezas, tira = (elite, vale = () => true, n = 4000) => { const r = azar(7); return Array.from({ length: n }, () => sorteaBotin(K, elite, vale, r)); };

test('premios: cada fila da una sola cosa y su rareza existe', () => {
  for (const p of K.lista) { assert.ok(R[p.rareza], p.id); assert.equal(p.peso.length, 2, p.id); assert.equal(['nivel', 'bolas', 'llaves', 'mapa'].filter(k => p[k]).length, 1, p.id); assert.ok(!p.bolas || p.calidad >= 1, p.id); assert.ok(!p.reliquia && !p.mecha, p.id); }
  assert.deepEqual(K.lista.filter(p => p.nivel).map(p => p.nivel), [1, 2, 3]);
});
test('premios: sale una sola cosa, y con el tiempo salen todas', () => {
  for (const e of [false, true]) { const T = tira(e); assert.ok(T.every(p => K.lista.includes(p))); assert.equal(new Set(T).size, K.lista.length); }
});
test('premios: cuantos más niveles, más raro; el mapa sale poco, y la élite da mejor', () => {
  const parte = (e, f) => tira(e).filter(f).length / 4000, n = (e, k) => parte(e, p => p.nivel === k), mapa = e => parte(e, p => p.mapa);
  assert.ok(n(false, 1) > n(false, 2) && n(false, 2) > n(false, 3)); assert.ok(n(true, 3) > n(false, 3)); assert.ok(mapa(false) > 0 && mapa(false) < .1, mapa(false)); assert.ok(mapa(true) > mapa(false) && mapa(true) < .25, mapa(true));
});
test('premios: lo que no sirve no sale, y si nada sirve no hay botín', () => {
  assert.ok(tira(true, p => !p.mapa).every(p => !p.mapa)); assert.equal(sorteaBotin(K, false, () => false, azar(1)), undefined);
});
test('premios: sube la de menos nivel, y si empatan la que va antes', () => {
  const a = { nivel: 7 }, b = { nivel: 4 }, c = { nivel: 4 }; assert.equal(quienSube([a, b, c]), b); assert.equal(quienSube([a]), a); assert.equal(quienSube([]), null);
});
