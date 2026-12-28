// Bolas de captura: clases, probabilidad, sorteo por planta, a quién se puede capturar y que un mod las cambie sin tocar código
import test from 'node:test';
import assert from 'node:assert/strict';
import { crearMotor } from '../motor/motor.js';
import { proyecta } from '../contenido/proyeccion.js';
import { funde } from '../contenido/mods.js';
import { alDia, cuantas, deSalida, noSePuede, quedan, sorteaBola } from '../roguelike/bolas.js';
import { abre, ajustes, montar, azar } from './util.js';

const U = await abre('umbral'), D = montar(U), B = D.bolas, K = ajustes.captura, M = crearMotor(D);
test('cada clase captura mejor que la anterior, y la segura no falla', () => {
  assert.ok(B.length >= 3); assert.ok(!D.objetos.some(o => B.some(b => b.id === o.id)), 'una bola no va con los objetos de la mochila');
  for (const rareza of ['comun', 'rara']) {
    const id = Object.keys(D.criaturas).find(k => D.criaturas[k].rareza === rareza); if (!id) continue; const c = M.crear(id, 1), en = (v, b) => { c.vida = c.vidaMax * v; return M.probCaptura(c, M.campo(), b); };
    for (const b of B) { assert.equal(en(1, b), 0); assert.equal(en(0, b), 0); assert.ok(en(.2, b) > en(.8, b) || b.segura); if (b.segura) assert.equal(en(.9, b), 100); else assert.ok(en(.1, b) <= K.tope); }
    const L = B.map(b => en(.5, b)); for (let i = 1; i < L.length; i++) assert.ok(L[i] > L[i - 1], `${rareza}: ${L}`);
  }
  const c = M.crear(Object.keys(D.criaturas)[0], 1, { entrenador: true }); c.vida = 1; assert.equal(M.probCaptura(c, M.campo(), B.at(-1)), 0);
});
test('solo se captura al último que queda en pie, y a uno por combate', () => {
  assert.ok(noSePuede({ enPie: 2, reserva: 0, capturados: 0 })); assert.ok(noSePuede({ enPie: 1, reserva: 1, capturados: 0 })); assert.ok(noSePuede({ enPie: 1, reserva: 0, capturados: 1 })); assert.equal(noSePuede({ enPie: 1, reserva: 0, capturados: 0 }), '');
});
test('sorteo: siempre sale una, y ninguna antes de su planta', () => {
  for (const sitio of ['hallazgo', 'tienda']) for (let planta = 0; planta < 6; planta++) for (let s = 1; s < 80; s++) { const b = B.find(q => q.id === sorteaBola(B, sitio, planta, azar(s))); assert.ok(b && b.desde <= planta + 1 && b.pesos[sitio] > 0); }
  assert.notEqual(sorteaBola(B, 'tienda', 5, azar(1), [B[0].id]), B[0].id);
});
test('se empieza con las que dicen los ajustes, y una partida con faroles sigue valiendo', () => {
  assert.equal(cuantas(deSalida(B, K, 2)), cuantas(K.bolasIniciales) + 2); assert.deepEqual(alDia(B, { faroles: 3, ceniza: 1 }), { ceniza: 1, bolas: { [B[0].id]: 3 } });
  assert.deepEqual(alDia(B, { bolas: { [B[1].id]: 2, de_un_mod: 1 } }).bolas, { [B[1].id]: 2, [B[0].id]: 1 }); assert.deepEqual(quedan(B, { [B[1].id]: 1, [B[0].id]: 0 }), [B[1]]);
});
test('un mod cambia el nombre de una sin perder lo demás, y puede añadir otra', () => {
  const T = funde(U.tablas, { items: { items: [{ id: B[0].id, name: '<b>Otra</b>' }, { id: 'nueva', name: 'Nueva', capture_power: 1.2, weights: { found: 1 } }] } }), N = proyecta({ manifest: U.manifest, tablas: T }).bolas;
  assert.equal(N.length, B.length + 1); assert.ok(!N[0].nombre.includes('<') && N[0].nombre.includes('Otra')); assert.equal(N[0].potencia, B[0].potencia); assert.deepEqual(N[0].pesos, B[0].pesos); assert.equal(N[1].id, 'nueva');
});
