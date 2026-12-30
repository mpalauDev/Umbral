// Una criatura debilitada solo vuelve con un objeto de revivir, y la partida nunca se queda sin nadie en pie
import test from 'node:test';
import assert from 'node:assert/strict';
import { Caidas, delante, paraLevantar } from '../roguelike/caidas.js';
import { Encuentros } from '../roguelike/encuentros.js';
import { aplicar, noSirve } from '../roguelike/objetos.js';
import { premioCofre } from '../roguelike/cofres.js';
import { encuentro } from '../roguelike/equilibrio.js';
import { rng } from '../nucleo/util.js';
import { nivelReal, ofrece, quedanMechas } from '../roguelike/mechas.js';
import { partida } from './partida-util.js';
import { abre, montar, resto, J } from './util.js';
import { Mazmorra } from '../roguelike/mazmorra.js';
const D = montar(await abre('umbral'), undefined, { ...resto(), plantas: J('roguelike/plantas.json').lista, marcas: J('roguelike/marcas.json') });
const juego = (vidas, mas = {}) => { const g = { D, has: () => false, entrena: () => 0, riesgo: () => 0, allies: [], ui: { dmg() { }, float() { }, hud() { } }, M: { entrar: c => c }, run: {}, ...mas }; Object.defineProperties(g, Object.getOwnPropertyDescriptors(Caidas)); g.ordena = () => { g.team = delante(g.team); }; g.team = vidas.map((v, i) => ({ id: i, vida: v, vidaMax: 100 })); return g; };

test('curar al equipo no levanta a nadie: hogueras, caldos, plantas y encuentros pasan por ahí', () => {
  const g = juego([40, 0, 90]); Mazmorra.cura.call(g, .5); assert.deepEqual(g.team.map(c => c.vida), [90, 0, 100]); Mazmorra.cura.call(g, 1); assert.equal(g.team[1].vida, 0);
});
test('un objeto de revivir sí, con sus mejoras, y solo a quien está caída', () => {
  const o = paraLevantar(D.objetos), g = juego([50, 0]); assert.ok(o && !o.todos); assert.ok(o.pesos.tienda > 0 && o.pesos.tesoro > 0); assert.equal(noSirve(o, g.team[1], g), ''); assert.ok(noSirve(o, g.team[0], g)); aplicar(o, g.team[1], g); assert.equal(g.team[1].vida, 100 * o.revive);
  const m = juego([50, 0], { entrena: e => e === 'revive' ? 50 : 0 }); aplicar({ revive: .5 }, m.team[1], m); assert.equal(m.team[1].vida, 75); const c = juego([50, 0], { has: id => id === 'campana_de_rescate' }); aplicar({ revive: .5 }, c.team[1], c); assert.equal(c.team[1].vida, 100);
  const l = juego([0, 50]); const q = l.team[0]; assert.equal(l.levanta(q, .5), 50); assert.equal(l.levanta(q, .5), 0);
});
test('si cae todo el equipo y hay otra oportunidad, vuelven las que empezaron el combate', () => {
  const g = juego([60, 0, 30]); g.apuntaVivas(); for (const c of g.team) c.vida = 0; g.reponVivas(.5); assert.deepEqual(g.team.map(c => [c.id, c.vida]), [[0, 50], [2, 50], [1, 0]]);
  const h = juego([60, 0]); h.apuntaVivas(); assert.equal(h.huboCaidas, false); h.team[0].vida = 0; assert.equal(h.huboCaidas, true);
});
test('un encuentro no puede dejarte sin nadie en pie, y cambiar la marca no levanta', () => {
  const de = vidas => { const g = juego(vidas); g.suyas = () => g.team; return Encuentros.prescindibles.call(g).map(c => c.id); }; assert.deepEqual(de([50, 0, 0]), [1, 2]); assert.deepEqual(de([50, 20]), [0, 1]); assert.deepEqual(de([50]), []);
  const c = { vida: 0, vidaMax: 100 }; Encuentros.marca.call({ setLevel() { } }, c, 'x'); assert.equal(c.vida, 0);
});
test('cofres: el objeto de revivir solo está a veces entre las tres, haya o no alguien debilitado', async () => {
  for (const vidas of [[50, 0], [50, 50]]) { let con = 0; const r = rng(5); for (let s = 0; s < 600; s++) { let L; const g = juego(vidas, { hero: null, menu: { def: () => true, bolsa: {}, obj: {}, dar() { } }, rnd: r, setLevel() { }, daBolas() { }, gana() { } }); g.run = { rel: [] }; g.ui.relics = l => { L = l; return l[0].id; }; await premioCofre(g); assert.equal(new Set(L).size, 3); if (L.some(p => p.ef.revive)) con++; } assert.ok(con > 50 && con < 135, `${con} de 600`); }
});
test('los salvajes se miden contra las que siguen en pie', () => {
  const ids = Object.keys(D.criaturas).slice(0, 3), g = partida(D, { pareja: ids, nivel: 10 }); g.team[0].vida = 0; const T = encuentro(g, { prof: 3 }); assert.equal(T.length, 2); assert.ok(T.every(Boolean));
});
test('una mecha al máximo no se vuelve a ofrecer, y cada una que se ofrece sube algo', () => {
  const K = J('roguelike/poderes.json'); let s = 7; const rnd = () => (s = s * 16807 % 2147483647) / 2147483647;
  for (let v = 0; v < 60; v++) { const tengo = {}; for (let n = 0; ; n++) {
    const L = ofrece(K, tengo, 3, rnd, v % 2 ? K.lista.slice(0, 4).map(m => m.id) : []); if (!L.length) { assert.ok(!quedanMechas(K, tengo)); assert.equal(n, K.lista.length * K.max); break; }
    assert.ok(quedanMechas(K, tengo)); for (const m of L) assert.ok((tengo[m.id] || 0) < K.max, m.id); const m = L[Math.floor(rnd() * L.length)], antes = nivelReal(K, tengo, m); tengo[m.id] = (tengo[m.id] || 0) + 1; assert.ok(nivelReal(K, tengo, m) > antes, `${m.id} no sube`);
  } }
});
