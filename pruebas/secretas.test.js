// Salas secretas: qué esconden
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { eligeSecreto, Secretas, SECRETOS } from '../roguelike/secretas.js';
import { sorteaObjeto } from '../roguelike/objetos.js';
import { abre, montar } from './util.js';
import { rng } from '../nucleo/util.js';

const P = JSON.parse(readFileSync(new URL('../roguelike/partida.json', import.meta.url))).piso, K = P.secreta;
test('salen todas las clases de secreto y ninguna dos veces seguidas', () => {
  const T = {}; let u = null; for (let s = 1; s < 600; s++) { const q = eligeSecreto(K, rng(s), u); assert.ok(SECRETOS.includes(q)); assert.notEqual(q, u); T[q] = (T[q] || 0) + 1; u = q; }
  for (const k of SECRETOS) assert.ok(T[k] > 25, `${k}: ${T[k]}`); assert.ok(P.cofres[K.cofre.clase]);
});
test('si algo no se puede poner sale otra cosa, y nunca una sala vacía', () => {
  for (let s = 1; s < 200; s++) assert.notEqual(eligeSecreto(K, rng(s), null, k => k !== 'objeto'), 'objeto');
  assert.equal(eligeSecreto({}, rng(1)), 'alijo'); assert.equal(eligeSecreto({ trato: { peso: 1 } }, rng(1), 'trato'), 'trato');
});
test('el objeto de equipar es de los buenos y sale como mucho una vez; el de mochila no es de equipar ni de revivir', async () => {
  const D = montar(await abre('umbral')), reglas = JSON.parse(readFileSync(new URL('../roguelike/objetos.json', import.meta.url))), de = id => D.objetos.find(o => o.id === id), rnd = rng(7);
  const g = { rnd, run: {}, objetoRevivir: { id: 'x' }, menu: { bolsa: {}, obj: reglas, sortear: (sitio, r, f) => sorteaObjeto(D.objetos, reglas, sitio, r, f) } };
  for (let i = 0; i < 300; i++) { const O = Secretas.objetosSecretos.call(g, K), c = de(O.competitivo), o = de(O.objeto); assert.ok(c.equipa && K.competitivo.rarezas.includes(c.rareza)); assert.ok(!o.equipa && !o.revive); assert.equal(O.revivir, 'x'); }
  g.run.competitivo = 1; g.menu.bolsa.x = 9; const O = Secretas.objetosSecretos.call(g, K); assert.equal(O.competitivo, null); assert.equal(O.revivir, null);
});
test('la enfermera tiene frases para cada caso y su dibujo', () => {
  const E = K.enfermera; assert.ok(E.vida > 0 && E.vida <= 1 && E.cura < E.vida); for (const k of ['caida', 'heridas', 'sanas', 'adios']) assert.ok(E.dice[k].length);
  for (const f of ['enfermera.png', 'enfermera_accion.png']) assert.ok(existsSync(new URL('../entrenadores/sprites/' + f, import.meta.url)));
});
