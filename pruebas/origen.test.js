// OJO, DESTRIPA la misión secreta de los ocho gimnasios
import test from 'node:test';
import assert from 'node:assert/strict';
import { abre, montar, ajustes, J } from './util.js';
import { rng } from '../nucleo/util.js';
import { crearMotor } from '../motor/motor.js';
import { generarPiso } from '../roguelike/pisos.js';
import { cifrasDe, medidor } from '../roguelike/zonas.js';
import { GANCHOS } from '../motor/habilidades.js';
import { MARCAS, NOTAS, PASIVAS, nuevo, toca, salasDe, pisa, movimientos, premios, sorteaPremio, sorteaPasiva, sumaOrigen, ganchosOrigen } from '../roguelike/origen.js';

const K = J('roguelike/partida.json').piso.origen, o = (n, fin = '') => ({ orden: [2, 0, 1], n, fin, pasiva: '' });
test('misión secreta: los azulejos se reparten por las plantas y la cámara llega al final', () => {
  assert.equal(NOTAS.length, MARCAS.length); let n = 0; const L = []; for (let i = 0; i < 9; i++) { const q = toca(K, o(n), i, true); L.push(q); if (q === 'marca') n++; }
  assert.deepEqual(L, ['marca', '', 'marca', '', 'marca', '', 'camara', 'camara', '']);
  assert.equal(toca(K, o(0), 3, true), 'marca', 'el que se te pasa espera en la planta siguiente'); assert.equal(toca(K, o(1), 3, true), 'marca'); assert.equal(toca(K, o(2), 7, true), 'marca'); assert.equal(toca(K, o(0), 0, false), '', 'solo en los gimnasios');
  for (const fin of ['ganada', 'perdida']) assert.equal(toca(K, o(3, fin), 7, true), '', 'una vez por partida'); assert.equal(toca(undefined, o(0), 0, true), '');
  const q = nuevo(rng(4)); assert.deepEqual([...q.orden].sort(), [0, 1, 2]); assert.deepEqual(JSON.parse(JSON.stringify(q)), q, 'se guarda con la partida');
});
test('misión secreta: en todas las plantas hay alguna sala a la que llegar sin romper nada', () => {
  for (let i = 0; i < 40; i++) { const piso = generarPiso({ semilla: 100 + i * 7919, temas: ['a', 'b'], temaJefe: 'a', criaturas: ['x'], pesos: { x: 1 }, barreras: ['rocas', 'zarzas'], secretos: [.95, .35] }), L = salasDe(K, piso, rng(i)); assert.ok(L.length, `semilla ${i}`); for (const id of L) assert.ok(K.salas.includes(piso.salas.find(s => s.id === id).tipo)); }
});
test('misión secreta: las baldosas van del último azulejo al primero', () => {
  assert.equal(pisa([2, 0, 1], [1]), 'bien'); assert.equal(pisa([2, 0, 1], [1, 0]), 'bien'); assert.equal(pisa([2, 0, 1], [1, 0, 2]), 'abre'); assert.equal(pisa([2, 0, 1], [2]), 'mal'); assert.equal(pisa([2, 0, 1], [1, 2]), 'mal');
});
const D = montar(await abre('umbral')), M = crearMotor(D, rng(3)), C = D.criaturas, suya = Object.keys(C).find(i => C[i].num === K.numero);
test('misión secreta: quien guarda la cámara existe y elige lo que más duele', () => {
  assert.ok(suya); const c = M.crear(suya, 20), T = Object.keys(C).filter(i => C[i].rareza === 'comun').slice(0, 40).filter((_, i) => i % 19 === 0).map(i => M.crear(i, 20)), dano = (t, q) => M.dano(c, t, q, M.campo(), { azar: false }) / t.vidaMax, L = movimientos(K, D.ataques, D.basico, T, c.tipos, dano);
  assert.equal(L.length, K.movimientos + 1); assert.equal(L[0], D.basico); assert.equal(new Set(L.map(a => D.ataques[a].tipo)).size, L.length); assert.ok(c.tipos.includes(D.ataques[L[1]].tipo)); for (const t of T) assert.ok(Math.max(...L.slice(1).map(q => dano(t, q))) >= dano(t, D.basico));
});
const LEG = J('roguelike/partida.json').piso.legendarios.numeros, saca = (mias = [], abierto = () => false) => premios(K.premio, C, mias, K.numero, LEG, abierto), raiz = i => C[i].raiz ?? i;
test('misión secreta: el premio está evolucionado del todo, cada rango es mejor que el anterior y no repite familia', () => {
  const R = saca(), L = R.flatMap(r => r.ids), mia = raiz(R[0].ids[0]); assert.deepEqual(R.map(r => r.id), ['medio', 'bueno', 'muy_bueno']); for (const r of R) assert.ok(r.ids.length > 10, r.id);
  for (const i of L) { assert.equal(C[i].evoluciones?.length || 0, 0); assert.notEqual(C[i].rareza, 'jefe'); assert.notEqual(C[i].num, K.numero); assert.ok(!LEG.includes(C[i].num)); } assert.ok(!saca([mia]).some(r => r.ids.some(i => raiz(i) === mia)));
  const q = i => ({ cifras: cifrasDe(C[i]) }), total = medidor(L.map(q)), M = R.map(r => r.ids.reduce((s, i) => s + total(q(i)), 0) / r.ids.length); assert.ok(M[0] < M[1] && M[1] < M[2], M.join());
});
test('misión secreta: un legendario solo sale si está desbloqueado, y muy pocas veces', () => {
  const id = Object.keys(C).find(i => LEG.includes(C[i].num) && C[i].num !== K.numero && C[i].rareza !== 'jefe' && !C[i].evoluciones?.length), R = saca([], i => i === id), rnd = rng(5), n = {}; assert.deepEqual(R.at(-1).ids, [id]); assert.ok(!saca([raiz(id)], i => i === id).some(r => r.legendarios), 'si ya lo llevas, no se repite');
  for (let i = 0; i < 6000; i++) { const s = sorteaPremio(R, rnd); assert.ok(s.rango.ids.includes(s.id)); n[s.rango.id] = (n[s.rango.id] || 0) + 1; } assert.ok(n.legendario > 0 && n.legendario < 6000 * .02, JSON.stringify(n)); assert.ok(n.medio > n.bueno && n.bueno > n.muy_bueno && n.muy_bueno > n.legendario);
});
test('misión secreta: las pasivas usan ganchos que existen y se van con la partida', () => {
  assert.equal(new Set(PASIVAS.map(p => p.id)).size, PASIVAS.length); for (const p of PASIVAS) { assert.ok(p.efectos || p.entrena || p.pp); for (const e of p.efectos ?? []) assert.ok(e.hook in GANCHOS, e.hook); }
  assert.equal(sumaOrigen({ pasiva: 'memoria' }, 'experiencia'), 40); assert.equal(sumaOrigen(undefined, 'experiencia'), 0); assert.deepEqual(ganchosOrigen({ pasiva: '' }), {}); assert.ok(ganchosOrigen({ pasiva: 'piel' }).damage_taken); assert.ok(PASIVAS.some(p => p.id === sorteaPasiva(rng(2)))); assert.equal(nuevo(rng(1)).pasiva, '');
});
