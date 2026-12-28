// Vasijas: qué sueltan y dónde se ponen
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { premioVasija, sitios } from '../roguelike/vasijas.js';
import { rng } from '../nucleo/util.js';
import { abre, montar } from './util.js';

const K = JSON.parse(readFileSync(new URL('../roguelike/partida.json', import.meta.url))).piso.vasijas;
test('sueltan pociones, bolas, objetos y ceniza, con la frecuencia que dice partida.json', () => {
  const R = rng(5), n = 20000, T = {}; for (let i = 0; i < n; i++) { const q = premioVasija(K, 0, R); T[q] = (T[q] || 0) + 1; }
  for (const k of ['pocion', 'bola', 'objeto']) assert.ok(Math.abs(T[k] / n - K[k]) < .01, `${k}: ${T[k] / n}`); assert.ok(T.ceniza > T.pocion && T[''] > 0);
});
test('una sala que ya ha dado sus premios solo suelta ceniza', () => { const R = rng(8); for (let i = 0; i < 3000; i++) assert.ok(['ceniza', ''].includes(premioVasija(K, K.maxPorSala, R))); });
test('el juego base tiene pociones y otros objetos que esconder en ellas', async () => {
  const L = montar(await abre('umbral')).objetos.filter(o => o.pesos.vasijas > 0); assert.ok(L.some(o => o.vida || o.vidaPct)); assert.ok(L.some(o => !(o.vida || o.vidaPct)));
});
test('se ponen junto al borde, lejos de las puertas y sin pasarse de la cuenta', () => {
  const suelo = (x, z) => Math.max(Math.abs(x), Math.abs(z)) - 9, puerta = { pos: { x: 0, z: -8 } }, mata = { x: 5, z: 5, r: 2 };
  for (let s = 1; s < 60; s++) {
    const room = { lim: { x0: -9, x1: 9, z0: -9, z1: 9 }, suelo, free: (x, z, m) => suelo(x, z) < -m - .2, doors: [puerta], jars: [{ x: -7.5, z: 7.5 }] }, L = sitios(room, 6, [mata], rng(s)); assert.ok(L.length >= 3 && L.length <= 5, `${L.length}`);
    for (const q of L) { assert.ok(room.free(q.x, q.z, .4)); assert.ok(Math.hypot(q.x, q.z + 8) > 2.2); assert.ok(Math.hypot(q.x - 5, q.z - 5) > 2.2); }
  }
});
