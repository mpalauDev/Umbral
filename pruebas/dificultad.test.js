// Que la partida apriete: crecida de los rivales por planta, tope a la ventaja de nivel, rival de élite del principio y sombras
import test from 'node:test';
import assert from 'node:assert/strict';
import { durezaEn } from '../roguelike/equilibrio.js';
import { Mazmorra } from '../roguelike/mazmorra.js';
import { riesgoDe } from '../roguelike/lances.js';
import { Progreso } from '../criaturas/progreso.js';
import { aplicaMods } from '../contenido/mods.js';
import { validaJuego } from '../contenido/validador.js';
import { abre, montar, resto, ajustes, J } from './util.js';
const p = await abre('umbral'), D = montar(p), progreso = J('criaturas/progreso.json'), normal = J('roguelike/partida.json').partidaDemo.enemigos, riesgos = J('roguelike/riesgos.json');
const cerca = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} y no ${b}`);

test('rivales: la vida y el ataque suben en cada planta, y los riesgos van aparte', () => {
  const K = { crece: { vida: .3, ataque: .15 } }; cerca(durezaEn(K, 'vida', 0), 1); cerca(durezaEn(K, 'vida', 8), 3.4); cerca(durezaEn(K, 'ataque', 8), 2.2); cerca(durezaEn(K, 'vida', 1, 50), 1.95); cerca(durezaEn({}, 'vida', 5), 1); cerca(durezaEn(undefined, 'ataque', 5, 10), 1.1);
});
test('rivales: la primera planta es más suave, salvo su líder, y con casi todos los talentos se crecen', () => {
  const K = { crece: { vida: .5, ataque: .2 }, primera: { vida: .8, ataque: .9 }, veterania: { desde: .5, vida: 100, ataque: 60 } }; cerca(durezaEn(K, 'vida', 0), .8); cerca(durezaEn(K, 'vida', 0, 0, 0, true), 1); cerca(durezaEn(K, 'vida', 1), 1.5);
  cerca(durezaEn(K, 'vida', 1, 0, .5), 1.5); cerca(durezaEn(K, 'vida', 1, 0, .75), 2.25); cerca(durezaEn(K, 'ataque', 0, 0, 1, true), 1.6); cerca(durezaEn(K, 'vida', 1, 50, 1), 3, 'con sombras cuenta lo mayor'); cerca(durezaEn(K, 'vida', 1, 150, 1), 3.75);
  assert.ok(Number.isFinite(durezaEn({ veterania: { desde: 1, vida: 100 } }, 'vida', 1, 0, 1)));
});
test('rivales: el juego base lleva su propia crecida, y un mod la suya o la normal', () => {
  const G = p.juego.rival_growth; assert.deepEqual(D.partidaDemo.enemigos.crece, { vida: G.life, ataque: G.attack }); assert.deepEqual(D.partidaDemo.enemigos.entrenador, normal.entrenador);
  const mod = (creatures, game) => ({ id: 'x', nombre: 'x', version: '1', fuente: 'x', errores: [], avisos: [], manifest: {}, sprites: {}, iconos: {}, dibujos: {}, url: r => r, json: { ...(creatures ? { creatures: { creatures } } : {}), ...(game ? { game } : {}) } }), crece = m => { const r = aplicaMods(p, [m], { ...ajustes, progreso }); assert.deepEqual(r.mods[0].errores, []); return montar(r.p).partidaDemo.enemigos.crece; }, todas = p.tablas.creatures.map(c => ({ id: c.id, name: 'Otra' }));
  assert.deepEqual(crece(mod(todas.slice(0, 1))), D.partidaDemo.enemigos.crece, 'retocar una no cambia la dificultad'); assert.deepEqual(crece(mod(todas)), normal.crece); assert.deepEqual(crece(mod(todas, { rival_growth: { life: .4 } })), { vida: .4, ataque: normal.crece.ataque });
  for (const mal of [3, [], { life: -1 }, { life: 'x' }, { otra: 1 }]) assert.equal(validaJuego({ ...p.juego, rival_growth: mal }, p.tablas).filter(e => e.id === 'rival_growth').length, 1); assert.deepEqual(validaJuego(p.juego, p.tablas), []);
});
test('experiencia: por encima del rival baja hasta quedarse en nada', () => {
  const P = new Progreso({ ...D, progreso }, { especies: {} }), M = progreso.partida.margen, da = (nivel, rival) => { const c = { nivel, exp: 0 }, n = P.ganar(c, rival, 1); return n * 100 + c.exp; };
  assert.equal(da(50, 50), progreso.partida.expCombate); let antes = Infinity; for (let n = 50; n <= 50 + M.base + M.parte * 50; n++) { const v = da(n, 50); assert.ok(v < antes); antes = v; } assert.equal(antes, 0); assert.equal(da(90, 50), 0); assert.ok(da(25, 50) > da(50, 50));
});
test('rival de élite: el de la primera planta lleva una menos', () => {
  const s = { tipo: 'capitan', prof: 9 }, de = (i, sala = s) => Mazmorra.refuerzo.call({ D, recorrido: { i }, run: { mapa: { piso: { salas: [{ tipo: 'jefe', prof: 10 }] } } }, riesgo: () => 0 }, 'entrenador', sala); assert.equal(de(0), 0); assert.equal(de(1), 1); assert.equal(de(0, { ...s, tipo: 'entrenador' }), 1);
});
test('sombras: cada una aprieta más que la anterior y todas pagan ceniza', () => {
  const L = riesgos.sombras.lista, vale = (n, k) => riesgoDe(riesgos, { sombra: n }, k), claves = [...new Set(L.flatMap(s => Object.keys(s.efectos)))]; assert.equal(L.length, 8); assert.ok(claves.includes('ataque_rival'));
  L.forEach((s, i) => { assert.ok(s.efectos.ceniza > 0); for (const k of claves) assert.ok(vale(i + 1, k) >= vale(i, k)); }); assert.equal(vale(8, 'rivales'), 1); assert.equal(vale(8, 'vida_rival'), 150);
});
