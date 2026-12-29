// La plantilla de mod (mods-ejemplo/plantilla) está al día con el juego, y tal cual no cambia nada
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { J, abre, ajustes } from './util.js';
import { plantilla, DONDE } from '../herramientas/plantilla-mod.mjs';
import { leeMod, aplicaMods } from '../contenido/mods.js';
const P = plantilla(), codifica = new TextEncoder(), fuente = o => ({ nombre: 'p', rutas: Object.keys(o), pesa: r => o[r].length, lee: async r => codifica.encode(o[r]), url: r => r }), reglas = { ...ajustes, progreso: J('criaturas/progreso.json') };
test('la plantilla está al día: si falla, pasa node herramientas/plantilla-mod.mjs', () => { for (const [r, t] of Object.entries(P)) { const f = new URL('../' + DONDE + r, import.meta.url); assert.ok(existsSync(f) && readFileSync(f, 'utf8').replace(/\r\n/g, '\n') === t.replace(/\r\n/g, '\n'), `${r} se ha quedado atrás: pasa node herramientas/plantilla-mod.mjs`); } });
test('sin tocar nada, vale y no cambia nada', async () => {
  const m = await leeMod(fuente(P)); assert.deepEqual(m.errores, []); assert.deepEqual(m.avisos, []); assert.deepEqual(m.sistemas, {}); assert.deepEqual(m.glosario, {}); assert.equal(m.json.game, undefined); assert.equal(m.json.settings, undefined); assert.equal(m.json.trainers, undefined);
  const base = await abre('umbral'), r = aplicaMods(base, [m], reglas); assert.ok(r.mods[0].vale, r.mods[0].errores.join()); assert.deepEqual(r.mods[0].avisos, []); assert.deepEqual(r.p.tablas, base.tablas); assert.deepEqual(r.p.juego, base.juego); assert.deepEqual(r.reglas, reglas);
});
test('un cambio de cada clase llega, y solo ese', async () => {
  const base = await abre('umbral'), Q = { ...P }, cambia = (r, f) => { const o = JSON.parse(Q[r]); f(o); Q[r] = JSON.stringify(o); };
  cambia('creatures.json', o => { o.creatures[3].name = 'Zeta'; }); cambia('moves.json', o => { o.moves[2].name = 'Yota'; }); cambia('game.json', o => { o.gyms = { lider_1: { ace: 'bicho_095' } }; }); cambia('settings.json', o => { o.captura.tope = 80; }); cambia('trainers.json', o => { o.lider_1.nombre = 'Equis'; }); cambia('glosario.json', o => { o.palabras.ceniza = 'monedas'; }); cambia('sistemas/partida.json', o => { o.piso.tienda.llave = 99; });
  cambia('evolutions.json', o => { o.evolution_conditions[0].value = 3; }); const m = await leeMod(fuente(Q)), r = aplicaMods(base, [m], reglas); assert.ok(r.mods[0].vale, r.mods[0].errores.join()); assert.deepEqual(r.mods[0].avisos, []);
  assert.equal(r.p.tablas.creatures[3].name, 'Zeta'); assert.equal(m.json.creatures.creatures.length, 1); assert.equal(r.p.juego.gyms.lider_1.ace, 'bicho_095'); assert.equal(r.reglas.captura.tope, 80); assert.equal(r.textos.trainers.lider_1.nombre, 'Equis'); assert.deepEqual(r.glosario, { ceniza: 'monedas' }); assert.deepEqual(r.sistemas[0].sistemas, { partida: { piso: { tienda: { llave: 99 } } } });
  assert.equal(r.p.tablas.evolution_conditions.length, base.tablas.evolution_conditions.length); assert.equal(r.p.tablas.evolution_conditions.filter(c => c.value === 3).length, base.tablas.evolution_conditions.filter(c => c.value === 3).length + 1);
});
