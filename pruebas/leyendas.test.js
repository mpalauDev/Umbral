// OJO, DESTRIPA. Los legendarios de las islas y lo que cuenta la gente: que todo se pueda resolver con cualquier semilla y que cada pista lleve a algo
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { J } from './util.js';
import * as L from '../roguelike/leyendas.js';
import { LETRAS } from '../interfaz/cuaderno.js';

const C = J('roguelike/costa.json'), I = J('roguelike/islas.json').lista, F = J('entrenadores/fichas.json'), M = J('roguelike/mundos.json').lista.find(m => m.desenlaces);
test('leyendas: los tres tramos de la carrera y los tres pisos de losas se pueden pasar siempre', () => {
  for (let s = 0; s < 120; s++) for (let n = 0; n < 3; n++) {
    const T = L.tramo(s * 77, n); assert.ok(L.sePasa(T), `tramo ${n}, semilla ${s}`); assert.ok(T.every(f => f.length === T[0].length));
    const P = L.losas(s * 31, n), ya = new Set(), R = P.camino.map(q => L.pisaLosa(P, ya, q)); assert.ok(P.hay.size >= 8); assert.ok(R.slice(0, -1).every(r => r === 'sigue')); assert.equal(R.at(-1), 'abre'); assert.equal(L.pisaLosa(P, ya, P.inicio), 'rota');
    P.camino.slice(1).forEach((q, i) => { const a = P.camino[i], w = P.n[0]; assert.equal(Math.abs(q % w - a % w) + Math.abs(Math.floor(q / w) - Math.floor(a / w)), 1, 'cada losa toca a la anterior'); });
  }
});
test('leyendas: el triángulo no salta fuera, y andar en línea recta siempre vale', () => {
  for (let s = 0; s < 100; s++) { const T = L.triangulo(s); assert.equal(T.length, L.SALTOS + 1); T.forEach(p => assert.ok(Math.hypot(...p) < 5)); for (let i = 1; i < T.length; i++) { const d = Math.hypot(T[i][0] - T[i - 1][0], T[i][1] - T[i - 1][1]); assert.ok(L.recto(d, d)); } } assert.ok(!L.recto(12, 4));
});
test('leyendas: la isla que a veces está se deja ver, pero no siempre, y nunca se esconde más de tres veces seguidas', () => {
  for (let s = 0; s < 60; s++) { let no = 0, si = 0; for (let g = 0; g < 60; g++) if (L.seVe(s, g)) { no = 0; si++; } else assert.ok(++no <= 3); assert.ok(si > 15 && si < 55); }
});
test('leyendas: la pared del fondo mira quién va delante y quién cierra', () => {
  assert.ok(L.abrePared([['roca'], ['fuego'], ['agua']])); assert.ok(L.abrePared([['tierra', 'roca'], ['agua', 'volador']])); assert.ok(!L.abrePared([['agua'], ['roca']])); assert.ok(!L.abrePared([['roca', 'agua']]));
});
test('leyendas: las dos grandes cambian de fase con la vida y siempre avisan antes de un golpe', () => {
  for (const id of ['tierra', 'mar']) { assert.equal(L.ronda(id, 1, 1).fase, 1); let e = {}, avisado = false; for (let n = 1; n < 9; n++) { e = L.ronda(id, n, .5, e); assert.equal(e.fase, 2); if (e.golpea) assert.ok(avisado); avisado = e.avisa; } assert.equal(L.ronda(id, 9, .2, e).fase, 3); }
  for (const id of L.ORDEN) { const q = L.LEYENDAS[id]; if (q.pasiva) assert.ok(L.PASIVAS[q.pasiva]?.texto, id); if (q.isla) assert.ok(I[q.isla], id); if (q.nota) assert.ok(C.cuaderno[q.nota], id); }
});
test('costa: cada vecino está en una sala que existe, tiene ficha y siempre dice algo, y cada apunte existe y se puede escribir', () => {
  const dadas = new Set(); for (const [isla, G] of Object.entries(C.gente)) for (const g of G) { assert.ok(I[isla].salas.some(s => s.id === g.sala), `${isla}: ${g.sala}`); assert.ok(F[g.quien] || existsSync(new URL(`../entrenadores/sprites/${g.quien}.png`, import.meta.url)), g.quien); assert.ok(g.dice.length && g.dice.every(d => d.frases.length)); assert.ok(!g.dice[0].si && !g.dice[0].marea && !g.dice[0].medallas, `${g.id} se puede quedar callado`); if (g.nota) { assert.ok(C.cuaderno[g.nota], g.nota); dadas.add(g.nota); } }
  for (const [id, q] of Object.entries(C.cuaderno)) { assert.ok(q.titulo && q.texto && q.icono, id); for (const c of (q.puntos ?? '').replaceAll(' ', '')) assert.ok(LETRAS[c], `${id}: no hay puntos para «${c}»`); } assert.ok(dadas.size >= 6);
});
test('costa: el final cambia según a quién plantaste cara', () => { for (const k of ['tierra', 'mar', 'cielo']) { assert.ok(M.desenlaces[k].length >= 3); assert.ok(M.desenlaces[k].some(t => t.includes('{jefe}'))); } });
