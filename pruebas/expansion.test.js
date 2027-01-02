// Rivales, mejoras de cofre, evolución con varias salidas y captura adaptativa
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { abre, montar, resto, J } from './util.js';
import { partida } from './partida-util.js';
import { premios, premioCofre } from '../roguelike/cofres.js';
import { repartirRivales } from '../roguelike/rivales.js';
import { encuentro, amenaza, fase } from '../roguelike/equilibrio.js';
import { sortea } from '../roguelike/zonas.js';
import { gruposDe } from '../roguelike/lideres.js';
import { Crecer } from '../roguelike/crecer.js';
import { Progreso } from '../criaturas/progreso.js';
import { rng } from '../nucleo/util.js';

const RIVALES = 'ascuas escarcha bobina peste asta seta velo veta corsaria bufon orbita lobo marea ronin alba cuervo'.split(' ').sort(), todos = J('entrenadores/equipos.json').lista, lista = Object.fromEntries(Object.entries(todos).filter(([, t]) => !t.region)), RIVALES_2 = Object.keys(todos).filter(k => todos[k].region === 'region_2').sort(), RIVALES_3 = Object.keys(todos).filter(k => todos[k].region === 'region_3').sort();
const GUIAS = J('roguelike/mundos.json').lista.map(m => m.guia?.id).filter(k => k && !todos[k]).concat(Object.keys(J('entrenadores/fichas.json')).filter(k => k.startsWith('bajamar_') && !todos[k])); // quien te recibe en otra región, o vive en ella, y no combate
const p = await abre('umbral'), D = montar(p, undefined, { ...resto(), plantas: J('roguelike/plantas.json').lista }), INI = D.reparto.iniciales;

test('rivales: 16 en la primera región y 8 en la segunda, con ficha, equipo y dos hojas de 256 × 64, y los de antes ya no están', () => {
  assert.deepEqual(Object.keys(lista).sort(), RIVALES); const F = J('entrenadores/fichas.json'); assert.deepEqual(Object.keys(F).filter(k => !/^(lider|maestro)_/.test(k) && !['profesor', 'enfermera', 'capitan', 'sombra', ...GUIAS].includes(k)).sort(), [...RIVALES, ...RIVALES_2, ...RIVALES_3].sort()); assert.equal(RIVALES_2.length, 8);
  assert.deepEqual(Object.keys(J('paquetes/umbral/game.json').trainers).filter(k => !GUIAS.includes(k)).sort(), [...RIVALES, ...RIVALES_2, ...RIVALES_3].sort());
  for (const k of [...RIVALES, ...RIVALES_2, ...RIVALES_3]) { for (const c of ['nombre', 'oficio', 'entrada', 'derrota']) assert.ok(F[k][c], `${k}: ${c}`); assert.ok(D.entrenadores.lista[k].criaturas.length >= 6, k); for (const s of ['', '_accion']) { const i = readFileSync(new URL(`../entrenadores/sprites/${k}${s}.png`, import.meta.url)); assert.deepEqual([i.readUInt32BE(16), i.readUInt32BE(20)], [256, 64], k + s); } }
});
test('rivales: nadie repite hasta que han salido los 16, y todos pueden ser de élite', () => {
  const elite = new Set(); for (let s = 0; s < 500; s++) {
    const usados = [], rnd = rng(s); for (let i = 0; i < 3; i++) { const S = ['entrenador', 'entrenador', 'entrenador', 'capitan', 'jefe'].map((tipo, orden) => ({ id: orden, tipo, orden })); repartirRivales(S, lista, usados, rnd); elite.add(S[3].tr); assert.equal(S[4].tr, undefined); }
    assert.equal(new Set(usados).size, 12);
  } assert.deepEqual([...elite].sort(), RIVALES);
});
test('rivales: con salas de varios, ninguno sale dos veces en la misma planta en toda la partida', () => {
  const K = J('roguelike/gimnasios.json'); for (let s = 0; s < 200; s++) {
    const usados = [], rnd = rng(s); for (let i = 0; i < 9; i++) {
      const S = [...Array(5)].map((_, k) => ({ id: 's' + k, tipo: 'entrenador', orden: k })).concat({ id: 'e', tipo: 'capitan', orden: 5 }), G = gruposDe(K, S.slice(0, 5).map(q => q.id), i, rnd), antes = usados.length; repartirRivales(S, lista, usados, rnd, G);
      for (const q of S) { assert.equal(q.trs.length, G[q.id] ?? 1); assert.equal(q.tr, q.trs[0]); } const L = usados.slice(antes); assert.equal(new Set(L).size, L.length);
    } assert.equal(new Set(usados.slice(0, 16)).size, 16);
  }
});
const falsa = () => { const g = { run: { rel: [], ceniza: 0 }, objetoRevivir: { id: 'revive' }, caidas: [], bolas: 0, team: [], menu: { def: () => true, bolsa: {}, obj: {}, dar(id, n) { this.bolsa[id] = (this.bolsa[id] || 0) + n; } }, rnd: Object.assign(() => .99, { shuffle: l => l }), ui: { relics: l => l[0].id, hud: () => { } }, daBolas: n => { g.bolas += n; }, gana: n => { g.run.ceniza += n; } }; return g; };
test('cofres: cada mejora se ofrece una sola vez y da lo que dice', async () => {
  const g = falsa(); for (let i = 0; i < 30; i++) await premioCofre(g); g.rnd = Object.assign(() => 0, { shuffle: l => l }); await premioCofre(g); assert.equal(g.run.rel.length, premios.length - 1); assert.equal(new Set(g.run.rel).size, premios.length - 1); assert.ok(g.menu.bolsa.revive > 0); assert.ok(!g.run.rel.includes('tesoro_rescate'));
  assert.equal(g.bolas, 2); assert.equal(g.run.ceniza, 18); assert.equal(g.run.reroll, true); assert.deepEqual(g.run.bonus, { salud: .18, fuerza: .16, exp: .25, cura: .08 });
});
test('cofres: la vida y el ataque de más se conservan al subir de nivel, y se suman a lo de las repetidas', () => {
  const g = partida(D, { pareja: INI.slice(0, 2) }); Object.assign(g, { mecha: () => 0, talento: () => 0, crecida: Crecer.crecida, setLevel: Crecer.setLevel }); const [c] = g.team, sin = g.mk(c.id, 5, { ivs: c.ivs, naturaleza: c.naturaleza });
  g.run.bonus = { salud: .12, fuerza: .1 }; g.setLevel(c, 5); assert.ok(Math.abs(c.vidaMax / sin.vidaMax - 1.12) < .02); assert.ok(Math.abs(c.atk / sin.atk - 1.1) < 1e-6); assert.ok(Math.abs(c.ate / sin.ate - 1.1) < 1e-6); c.rep = .1; g.setLevel(c, 5); assert.ok(Math.abs(c.atk / sin.atk - 1.2) < 1e-6);
});
test('evolución: con varias salidas por nivel se ofrecen todas las que valen, y solo esas', () => {
  const niv = v => [{ kind: 'level', value: v }], P = new Progreso({ criaturas: { a: { evoluciones: [{ a: 'b', condiciones: niv(7) }, { a: 'c', condiciones: niv(7) }, { a: 'd', condiciones: niv(9) }, { a: 'e', condiciones: [{ kind: 'item', value: 'x' }] }] } } }, {});
  assert.deepEqual(P.ramas('a', 6), []); assert.deepEqual(P.ramas('a', 7), ['b', 'c']); assert.deepEqual(P.ramas('a', 9), ['b', 'c', 'd']);
});
test('captura adaptativa: las fases y sus topes', () => {
  assert.equal(fase({ first: true, wins: 0 }, 1, 0).id, 'inicio'); assert.equal(fase({ wins: 5 }, 1, 0).id, 'inicio'); assert.equal(fase({ wins: 2 }, 3, 0).id, 'suave'); const r = i => fase({ wins: 9 }, 2, i); assert.equal(r(0).tope, 1.13); assert.equal(r(0).limite, .64); assert.ok(Math.abs(r(2).tope - 1.22) < 1e-9); assert.deepEqual(r(8), r(2));
});
test('captura adaptativa: el primer encuentro es de dos comunes distintas, de tu nivel, y pega menos que uno sorteado sin mirar tu equipo', () => {
  for (const [a, b] of [[0, 1], [1, 2], [2, 0]]) { const g = partida(D, { pareja: [INI[a], INI[b]] }), vistas = new Set(), P = g.pesosSalvajes(), T = [0, 0]; for (let k = 0; k < 150; k++) { g.run.first = true; const L = encuentro(g, { prof: 1, criaturas: [1, 2, 3] }); assert.equal(L.length, 2); assert.notEqual(g.prog.base(L[0].id), g.prog.base(L[1].id)); for (const c of L) { vistas.add(c.id); assert.equal(c.nivel, 1); assert.equal(D.criaturas[c.id].rareza, 'comun'); T[0] += amenaza(g, c, g.team); T[1] += amenaza(g, g.mk(sortea(Object.keys(P), P, g.rnd), 1, D.partidaDemo.primera), g.team); } } assert.ok(T[0] < T[1] * .95, String(T)); assert.ok(vistas.size > 8, 'salen siempre las mismas'); }
});
test('captura adaptativa: respeta el número de la sala, el rastro raro, la lista pedida y los niveles del augurio', () => {
  const planta = D.plantas.findIndex((_, i) => Object.keys(partida(D, { pareja: INI.slice(0, 2), planta: i, nivel: 12 }).pesosSalvajes()).some(id => D.criaturas[id].rareza === 'rara')), g = partida(D, { pareja: INI.slice(0, 2), planta, nivel: 12 }), s = { prof: 3, criaturas: [1, 2, 3, 4] }; assert.equal(encuentro(g, s).length, 2); assert.equal(encuentro(g, s, { rara: true })[0].nivel, 12); for (let k = 0; k < 30; k++) assert.equal(D.criaturas[encuentro(g, s, { rara: true })[0].id].rareza, 'rara');
  g.nivelSala = () => 14; assert.ok(encuentro(g, s, { nivelExtra: 2 }).every(c => c.nivel === 14)); // el augurio va aparte del tope de nivel
 const dos = Object.keys(g.pesosSalvajes()).slice(0, 6); assert.ok(encuentro(g, s, { entre: dos }).every(c => dos.includes(c.id))); assert.ok(g.run.recientes.length <= 30);
});
test('captura adaptativa: al volver a una sala pendiente no se repite el grupo si hay otras', () => {
  const g = partida(D, { pareja: INI.slice(0, 2), planta: 2, nivel: 8 }), s = { prof: 3, criaturas: [1, 2] }; for (let k = 0; k < 40; k++) { const antes = s.anteriores ?? [], L = encuentro(g, s).map(c => c.id); assert.ok(L.every(i => !antes.includes(i))); s.anteriores = L; }
});
