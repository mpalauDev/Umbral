// El exterior del Refugio: que se pueda andar de la casa al puerto y al Salón, y que nadie acabe en el agua
import test from 'node:test';
import assert from 'node:assert/strict';
import { buildExterior, MUELLE, PUENTE } from '../refugio/exterior.js';
import { camino } from '../nucleo/util.js';

const juego = { gfx: { scene: { add() { } } }, meta: {}, D: {}, T: {} };
const con = o => buildExterior(juego, o), M = .33;
// Lo que se alcanza andando desde un punto, a pasos de 25 centímetros
const alcanza = (r, de) => {
  const P = .25, k = (i, j) => `${i}|${j}`, a = [Math.round(de.x / P), Math.round(de.z / P)], V = new Set([k(...a)]), Q = [a];
  while (Q.length) { const [i, j] = Q.shift(); for (const [u, v] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const n = [i + u, j + v]; if (!V.has(k(...n)) && r.free(n[0] * P, n[1] * P, M)) { V.add(k(...n)); Q.push(n); } } }
  return { toca: (p, d) => [...V].some(s => { const [i, j] = s.split('|'); return Math.hypot(i * P - p.x, j * P - p.z) < d; }), sitios: [...V].map(s => s.split('|').map(n => n * P)) };
};

test('de la puerta de la casa se llega al Salón, al puente y al capitán', () => {
  const r = con(), de = { x: r.casa.x, z: r.casa.z + 1.2 }; assert.ok(r.free(de.x, de.z, M), 'se sale de casa a un sitio libre');
  const A = alcanza(r, de); for (const [n, p, d] of [['la casa', r.casa, 1.4], ['el Salón', r.salon, 1.4], ['el puente', { x: 0, z: PUENTE.z }, .4], ['el capitán', r.muelle, 1.8]]) assert.ok(A.toca(p, d), `se llega a ${n}`);
});

test('el camino automático lleva de la casa al muelle y vuelve', () => {
  const r = con(), a = { x: r.casa.x, z: r.casa.z + 1.2 }, libre = (x, z) => r.free(x, z, M);
  for (const [p, q] of [[a, r.muelle], [{ x: 10.6, z: 1.7 }, a]]) { const L = camino(p, q, libre), u = L?.at(-1); assert.ok(u && Math.hypot(u.x - q.x, u.z - q.z) < 1.8, 'hay camino'); }
});

test('sin el puente en pie no se pasa al puerto', () => {
  const r = con({ entero: false }), A = alcanza(r, { x: r.casa.x, z: r.casa.z + 1.2 });
  assert.ok(A.toca(r.salon, 1.4)); assert.ok(!A.toca(r.muelle, 3)); assert.ok(A.sitios.every(([x]) => x < PUENTE.x), 'nadie cruza el río');
});

test('el puente sube y baja, y fuera de él se pisa a ras de suelo', () => {
  const r = con(); assert.ok(r.altura(0, PUENTE.z) > .4); assert.equal(r.altura(-PUENTE.x - 1, PUENTE.z), 0); assert.equal(r.altura(0, PUENTE.z + 4), 0);
  for (let x = -PUENTE.x + .1; x < PUENTE.x; x += .1) assert.ok(Math.abs(r.altura(x, PUENTE.z) - r.altura(x - .1, PUENTE.z)) < .12, 'sin escalones');
});

test('empujar contra el borde no saca a nadie del muelle ni de la orilla', () => {
  const r = con();
  for (const [x, z] of [[MUELLE.x1 - 1, 1.6], [r.casa.x, r.casa.z + 2], [0, PUENTE.z], [6, 4]]) for (let k = 0; k < 16; k++) {
    const a = k / 16 * Math.PI * 2, p = { x, z }; for (let i = 0; i < 400; i++) { p.x += Math.cos(a) * .08; p.z += Math.sin(a) * .08; r.move(p, .32); }
    assert.ok(r.free(p.x, p.z, .15), `desde ${x},${z} hacia ${k}: acaba en ${p.x.toFixed(1)},${p.z.toFixed(1)}`);
  }
});
