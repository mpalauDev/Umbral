// El guía de la primera sala: sus frases, cuándo toca cada una y el ambiente del laboratorio
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { rellena, charla } from '../roguelike/lideres.js';
import { generarPiso } from '../roguelike/pisos.js';
import { temasDe } from '../escenario/estilos.js';

const lee = f => JSON.parse(readFileSync(new URL('../' + f, import.meta.url), 'utf8'));
const W = lee('roguelike/mundos.json').lista, P = lee('roguelike/plantas.json').lista, F = lee('entrenadores/fichas.json');
const HUECOS = ['nombre', 'criatura', 'profesor', 'lider', 'medalla', 'tipo', 'medallas'];

test('guía: existe su ficha y su dibujo, y cada frase usa solo huecos conocidos', () => {
  for (const p of P.filter(p => p.guia)) {
    const G = W[p.mundo - 1].guia; assert.ok(F[G.id]); for (const k of ['sprite', 'accion']) assert.ok(existsSync(new URL('../entrenadores/sprites/' + F[G.id][k], import.meta.url)));
    for (const [L, si] of [[G.recibe, HUECOS], [G.llama, [...HUECOS, 'ganada']], [G.charla.flatMap(q => q.frases), HUECOS], [G.fin, HUECOS]]) { assert.ok(L.length); for (const t of L) for (const [, k] of t.matchAll(/\{(\w+)\}/g)) assert.ok(si.includes(k), `${k} en «${t}»`); }
  }
  assert.equal(rellena('{a} y {b}', { a: 0 }), '0 y {b}');
});
test('guía: dice lo que toca según las medallas, y lo último al terminar', () => {
  const G = W[0].guia, d = n => charla(G, n); assert.equal(G.charla[0].desde, 0); assert.equal(d(0), G.charla[0].frases); assert.equal(d(1), G.charla[1].frases); assert.equal(d(7), G.charla[2].frases); assert.equal(d(8), G.charla[3].frases); assert.equal(charla(G, 8, true), G.fin);
});
test('la primera planta empieza en el laboratorio y sale al pueblo; las demás no cambian', () => {
  const p = P[0], T = temasDe(p, {}), A = lee('escenario/estilos/albor.json').ambientes; assert.ok(A[p.temaInicio.split('.')[1]]);
  for (let semilla = 1; semilla < 25; semilla++) {
    const a = generarPiso({ semilla, ...T }), b = generarPiso({ semilla, temas: T.temas, temaJefe: T.temaJefe }), t = id => a.salas.find(s => s.id === id).tema;
    assert.equal(t('i'), p.temaInicio); assert.equal(t('c1'), p.temas[0]); assert.equal(t('j'), p.temaJefe); assert.deepEqual(a.salas.map(s => [s.id, s.x, s.z, s.semilla]), b.salas.map(s => [s.id, s.x, s.z, s.semilla]));
  }
});
