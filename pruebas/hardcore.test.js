// Hardcore: lo que cae no vuelve por ningún camino, ni con objetos, ni con otra oportunidad, ni cerrando el juego. Y los entrenadores rematan
import test from 'node:test';
import assert from 'node:assert/strict';
import { Caidas, paraLevantar } from '../roguelike/caidas.js';
import { Secretas } from '../roguelike/secretas.js';
import { noSirve } from '../roguelike/objetos.js';
import { quedanPremios } from '../roguelike/cofres.js';
import { regreso } from '../roguelike/armados.js';
import { ganchosRasgo, rasgoEn, RASGOS, nuevoCombate } from '../roguelike/rasgos.js';
import { SKINS, skinOwned } from '../refugio/skins.js';
import { PERSONAJES, compraEntrenador, disponible } from '../roguelike/personajes.js';
import { Viaje } from '../roguelike/viaje.js';
import { crearMotor } from '../motor/motor.js';
import { abre, montar, resto, J, azar } from './util.js';

const D = montar(await abre('umbral'), undefined, { ...resto(), plantas: J('roguelike/plantas.json').lista, marcas: J('roguelike/marcas.json') }), K = J('roguelike/regiones.json');
const juego = (vidas, run = { hardcore: true }) => { const g = { D: { ...D, regiones: K }, has: () => false, entrena: () => 0, riesgo: () => 0, run, meta: {}, guardadas: 0, suelta(c) { c.objeto = null; }, prog: { base: id => id }, ui: { banner() { }, float() { }, hud() { } } }; Object.defineProperties(g, { ...Object.getOwnPropertyDescriptors(Viaje), ...Object.getOwnPropertyDescriptors(Caidas) }); g.ordena = () => { }; g.save = function () { this.guardadas++; }; g.team = vidas.map((v, i) => ({ id: 'c' + i, nombre: 'C' + i, nivel: 5 + i, vida: v, vidaMax: 100, mods: {} })); return g; };

test('ningún objeto levanta en Hardcore, y no se vende ni sale de los cofres', () => {
  const o = paraLevantar(D.objetos), g = juego([0, 50]); assert.ok(noSirve(o, g.team[0], g)); assert.equal(g.objetoRevivir, null); assert.equal(g.levanta(g.team[0], 1), 0); assert.equal(g.team[0].vida, 0);
  const n = juego([0, 50], {}); assert.equal(noSirve(o, n.team[0], n), ''); assert.equal(n.objetoRevivir.id, o.id);
  for (const [q, hay] of [[g, false], [n, true]]) { q.menu = { def: () => true, bolsa: {}, obj: {}, sortear: () => null }; q.run.rel = []; assert.equal(quedanPremios(q).some(p => p.ef.revive), hay); assert.equal(!!Secretas.objetosSecretos.call(q, {}).revivir, hay); }
});
test('las que caen salen del equipo, sueltan su objeto y quedan apuntadas', () => {
  const g = juego([0, 50, 0]); g.team[0].objeto = 'x'; const caidas = g.team.filter(c => !c.vida); assert.equal(g.pierdeCaidas(), 2); assert.deepEqual(g.team.map(c => c.id), ['c1']); assert.ok(caidas.every(c => c.muerta && !c.objeto)); assert.equal(g.run.caidas.length, 2); assert.equal(g.pierdeCaidas(), 0);
  const n = juego([0, 50], {}); assert.equal(n.pierdeCaidas(), 0); assert.equal(n.team.length, 2, 'en normal se queda debilitada');
});
test('cerrar el juego a mitad de un combate no devuelve a la que ha caído', () => {
  const g = juego([50, 60]); g.meta.partida = JSON.parse(JSON.stringify({ run: { planta: 0 }, team: g.team })); g.team[0].vida = 0; g.apuntaMuerte(g.team[0]); assert.deepEqual(g.meta.partida.team.map(c => c.id), ['c1']); assert.equal(g.meta.partida.run.caidas.length, 1); assert.ok(g.guardadas);
  g.team.push({ id: 'nueva', nivel: 3, vida: 10, vidaMax: 10, mods: {} }); g.team[1].vida = 0; g.apuntaMuerte(g.team[1]); assert.deepEqual(g.meta.partida.team.map(c => c.id), ['nueva'], 'si no queda ninguna de las guardadas, siguen las que están en pie');
  const n = juego([0], {}); n.meta.partida = { run: {}, team: [{ id: 'c0' }] }; n.apuntaMuerte(n.team[0]); assert.equal(n.meta.partida.team.length, 1);
});
test('quien revive en normal, en Hardcore evita una caída y solo una vez por partida', async () => {
  const id = Object.keys(RASGOS).find(k => RASGOS[k].duro), g = juego([80, 80], { entrenador: id, hardcore: true, planta: 0 }); nuevoCombate(g.run); assert.equal(rasgoEn(g.run).efecto, 'salva'); const S = ganchosRasgo(g), rival = {};
  assert.equal(S.salva(rival, g.team[0]), true); nuevoCombate(g.run); g.run.planta = 3; assert.equal(S.salva(rival, g.team[1]), false); g.team[0].vida = 0; g.ui.modal = async () => '0'; await regreso(g); assert.equal(g.team[0].vida, 0);
  assert.equal(rasgoEn({ entrenador: id }).efecto, 'regreso'); assert.ok(PERSONAJES.find(p => p.id === id).texto.includes('Hardcore'));
});
test('los entrenadores en Hardcore rematan siempre que pueden', () => {
  const ids = Object.keys(D.criaturas).filter(i => D.criaturas[i].rareza !== 'jefe').slice(0, 40), at = Object.keys(D.ataques).filter(a => D.ataques[a].danos.length && D.ataques[a].categoria !== 'estado' && !D.ataques[a].retraso && !D.ataques[a].contraataca && D.ataques[a].ia !== false && !D.ataques[a].dano?.needs); let casos = 0;
  for (let s = 0; s < 40; s++) { const M = crearMotor(D, azar(s)), a = M.crear(ids[s], 40, { ataques: [at[s * 3 % at.length], at[s * 7 % at.length]] }), b = M.crear(ids[(s * 5 + 1) % 40], 40, {}), campo = M.campo(); a.estratega = true; b.vida = 1; if (!M.legales(a).some(q => at.includes(q) && M.dano(a, b, q, campo, { azar: false }) >= 1)) continue; casos++; const { ataque } = M.decidir(a, [b], campo); assert.ok(M.dano(a, b, ataque, campo, { azar: false }) >= 1, ataque); }
  assert.ok(casos > 25);
});
test('los premios de Hardcore: ni se compran ni salen antes de completar su región', () => {
  const abiertas = K.lista.filter(r => !r.misterio), duros = PERSONAJES.filter(p => p.pide?.tipo.startsWith('duro:')); assert.deepEqual(duros.map(p => p.pide.tipo.slice(5)), abiertas.map(r => r.id));
  for (const p of duros) { const m = { ceniza: 9999, regiones: { hechas: { [p.pide.tipo.slice(5)]: { normal: 3, hardcore: 0 } } } }; assert.equal(compraEntrenador(m, p.id), false); assert.equal(disponible(m, p.id), false); m.regiones.hechas[p.pide.tipo.slice(5)].hardcore = 1; assert.equal(disponible(m, p.id), true); assert.equal(m.ceniza, 9999); }
  for (const r of abiertas) { const k = SKINS.find(k => k.dura === r.id), m = { regiones: { hechas: { [r.id]: { normal: 1, hardcore: 0 } } } }; assert.ok(k); assert.equal(skinOwned(m, k.id), false); m.regiones.hechas[r.id].hardcore = 1; assert.equal(skinOwned(m, k.id), true); assert.ok(J('roguelike/mejoras.json').reliquias.lista.some(q => q.dura === r.id && q.bonus)); }
});
test('los rasgos de los entrenadores de Hardcore cuentan bien', () => {
  const rival = { vida: 100, vidaMax: 100 }, g = juego([80, 80], { entrenador: 'hanae', planta: 0 }), S = ganchosRasgo(g); nuevoCombate(g.run); assert.equal(S.dano(g.team[0], rival, 100, {}), 100); g.team[1].vida = 0; assert.equal(S.dano(g.team[0], rival, 100, {}), 125); assert.equal(S.dano(rival, g.team[0], 100, {}), 100);
  const h = juego([80, 80], { entrenador: 'onix', planta: 0 }), T = ganchosRasgo(h), e = {}; nuevoCombate(h.run); assert.equal(T.dano(h.team[0], rival, 100, { evento: e }), 120); assert.equal(T.dano(h.team[0], rival, 100, { evento: e }), 120, 'los golpes del mismo ataque cuentan'); assert.equal(T.dano(h.team[0], rival, 100, { evento: {} }), 100); nuevoCombate(h.run); assert.equal(T.dano(h.team[1], rival, 100, { evento: {} }), 120);
});
test('los números de Hardcore salen de regiones.json', () => {
  const g = juego([50]); assert.equal(g.efectoDuro('precio'), 20); assert.equal(g.efectoDuro('ceniza'), 75); assert.equal(g.penaCura, .5); const n = juego([50], {}); assert.equal(n.efectoDuro('ceniza'), 0); assert.equal(n.penaCura, 0);
});
