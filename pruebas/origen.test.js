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
test('misión secreta: el premio está evolucionado del todo, es de los buenos y no repite familia', () => {
  const P = premios(K.premio, C, [], K.numero), L = Object.keys(P), mia = C[L[0]].raiz ?? L[0]; assert.ok(L.length > 20); for (const i of L) { assert.equal(C[i].evoluciones?.length || 0, 0); assert.notEqual(C[i].rareza, 'jefe'); assert.notEqual(C[i].num, K.numero); }
  assert.ok(!Object.keys(premios(K.premio, C, [mia], K.numero)).some(i => (C[i].raiz ?? i) === mia)); const q = i => ({ cifras: cifrasDe(C[i]) }), total = medidor(Object.keys(C).map(q)), media = X => X.reduce((s, i) => s + total(q(i)), 0) / X.length; assert.ok(media(L) > media(Object.keys(C)) + 4, 'mejores que la media'); assert.ok(L.includes(sorteaPremio(P, rng(9))));
});
test('misión secreta: las pasivas usan ganchos que existen y se van con la partida', () => {
  assert.equal(new Set(PASIVAS.map(p => p.id)).size, PASIVAS.length); for (const p of PASIVAS) { assert.ok(p.efectos || p.entrena || p.pp); for (const e of p.efectos ?? []) assert.ok(e.hook in GANCHOS, e.hook); }
  assert.equal(sumaOrigen({ pasiva: 'memoria' }, 'experiencia'), 40); assert.equal(sumaOrigen(undefined, 'experiencia'), 0); assert.deepEqual(ganchosOrigen({ pasiva: '' }), {}); assert.ok(ganchosOrigen({ pasiva: 'piel' }).damage_taken); assert.ok(PASIVAS.some(p => p.id === sorteaPasiva(rng(2)))); assert.equal(nuevo(rng(1)).pasiva, '');
});
