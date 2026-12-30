// Cambiar una criatura por otra al azar: cuántas veces por partida, que la fuerza se parezca y que no sirva para hacer trampas
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { abre, montar, resto, J, azar } from './util.js';
import { partida } from './partida-util.js';
import { paradas, buscada, deSuNivel, candidatas, elige, compensacion } from '../roguelike/trueques.js';
import { fuerza } from '../roguelike/equilibrio.js';
import { dentro } from '../roguelike/zonas.js';

const K = J('roguelike/trueques.json'), P = J('roguelike/partida.json').piso, D = montar(await abre('umbral'), undefined, { ...resto(), plantas: J('roguelike/plantas.json').lista }), INI = D.reparto.iniciales, LEG = new Set(P.legendarios.numeros), es = id => LEG.has(D.criaturas[id].num);
const opciones = (g, c, x = {}) => candidatas({ D, prog: g.prog, c, equipo: g.team, cabe: id => dentro(D.criaturas[id], D.plantas[g.run.planta]), legendaria: es, abierta: () => false, mia: () => false, ...x });

test('trueques: dos por partida, uno en cada mitad de las ocho medallas, con personas distintas y siempre los mismos con la misma semilla', () => {
  const vistas = new Set(); for (let s = 1; s <= 300; s++) { const L = paradas(K, s * 7919); assert.equal(L.length, 2); assert.deepEqual(L, paradas(K, s * 7919)); assert.notEqual(L[0].id, L[1].id); L.forEach((q, i) => { assert.ok(q.planta >= K.tramos[i][0] && q.planta <= K.tramos[i][1]); vistas.add(q.planta); }); }
  assert.deepEqual([...vistas].sort(), [1, 2, 3, 4, 5, 6, 7]); assert.ok(J('roguelike/plantas.json').lista.slice(0, 8).every(p => p.id === 'planta_1' || p.id.startsWith('gimnasio_')));
});
test('trueques: cada persona tiene dibujo, nombre propio y todas sus frases', () => {
  const otros = { ...J('entrenadores/fichas.json'), ...J('roguelike/misiones.json').gente }; for (const id in K.gente) { assert.ok(!otros[id], id); for (const s of ['', '_accion']) assert.ok(existsSync(new URL(`../entrenadores/sprites/${id}${s}.png`, import.meta.url)), id + s); }
  for (const e of K.lista) { assert.ok(K.gente[e.quien], e.id); for (const k of ['saluda', 'propone', 'rechaza', 'entrega', 'hecho', 'adios']) assert.ok(e[k].length && e[k].every(t => t.length < 130), `${e.id}.${k}`); }
});
test('trueques: la que llega ronda la fuerza de la que se va, en todos los gimnasios', () => {
  let n = 0, fuera = 0; for (let i = 1; i < 8; i++) for (let s = 1; s <= 25; s++) {
    const r = azar(s * 131 + i), nivel = 6 + i * 5, W = Object.keys(D.criaturas).filter(id => !es(id) && dentro(D.criaturas[id], D.plantas[i]) && D.criaturas[id].rareza !== 'jefe' && deSuNivel(D, partida(D, { pareja: INI.slice(0, 1) }).prog, id, nivel)), g = partida(D, { pareja: [0, 1, 2].map(() => W[Math.floor(r() * W.length)]), planta: i, nivel }), c = g.team[0], busca = buscada(K, c, g.team);
    assert.ok(busca >= fuerza(c) - 1e-9 && busca <= fuerza(c) * (1 + K.empuje) + 1e-9); const L = opciones(g, c).map(id => g.mk(id, nivel)), q = elige(K, L, busca, r); n++; assert.ok(q.id !== c.id && !es(q.id)); assert.ok(!g.team.some(t => g.prog.base(t.id) === g.prog.base(q.id)));
    const dentroBanda = L.filter(x => Math.abs(fuerza(x) / busca - 1) <= K.banda).length; if (dentroBanda >= K.minimo) assert.ok(Math.abs(fuerza(q) / busca - 1) <= K.banda); else fuera++;
  } assert.ok(fuera < n * .15, `${fuera} de ${n} sin bastantes parecidas`);
});
test('trueques: es al azar, y solo se recibe algo muy fuerte si se entrega algo muy fuerte', () => {
  const g = partida(D, { pareja: INI.slice(0, 2), planta: 5, nivel: 30 }), T = opciones(g, g.team[0]).map(id => g.mk(id, 30)).sort((a, b) => fuerza(a) - fuerza(b)), floja = T[Math.floor(T.length * .2)], fuerte = T[Math.floor(T.length * .9)], salen = busca => new Set(Array.from({ length: 200 }, (_, s) => elige(K, T, busca, azar(s + 1))));
  const A = salen(fuerza(floja)), B = salen(fuerza(fuerte)), max = L => Math.max(...[...L].map(fuerza)), min = L => Math.min(...[...L].map(fuerza)); assert.ok(A.size >= K.minimo && B.size >= K.minimo); assert.ok(max(A) < fuerza(fuerte)); assert.ok(min(B) > fuerza(floja));
});
test('trueques: las legendarias, solo por otra legendaria y solo si ya están desbloqueadas', () => {
  const l = Object.keys(D.criaturas).find(id => es(id) && dentro(D.criaturas[id], D.plantas[5]) && D.criaturas[id].rareza !== 'jefe'), otra = Object.keys(D.criaturas).find(id => id !== l && es(id) && dentro(D.criaturas[id], D.plantas[5]) && D.criaturas[id].rareza !== 'jefe'); assert.ok(l && otra);
  const g = partida(D, { pareja: [INI[0], l], planta: 5, nivel: 40 }), [c, L] = g.team; assert.ok(!opciones(g, c, { abierta: () => true }).some(es)); assert.ok(!opciones(g, L).some(es)); assert.ok(opciones(g, L, { abierta: id => id === otra }).includes(otra));
});
test('trueques: nadie llega evolucionado antes de tiempo ni a punto de evolucionar', () => {
  const g = partida(D, { pareja: INI.slice(0, 1), planta: 1, nivel: 5 }), sube = Object.keys(D.criaturas).find(id => g.prog.evoluciona(id, 99) && !D.criaturas[id].previa), v = Array.from({ length: 99 }, (_, i) => i + 1).find(n => g.prog.evoluciona(sube, n)), a = g.prog.evoluciona(sube, v);
  assert.ok(deSuNivel(D, g.prog, sube, v - 2)); assert.ok(!deSuNivel(D, g.prog, sube, v - 1)); assert.ok(!deSuNivel(D, g.prog, a, v - 1)); assert.equal(deSuNivel(D, g.prog, a, v), !g.prog.evoluciona(a, v + 1));
});
test('trueques: si nadie llega a la fuerza de la que entregas se compensa, con un tope, y cambiar no cura ni revive', () => {
  assert.equal(compensacion(K, 100, () => 95), 0); const r = compensacion(K, 100, x => 70 * (1 + x)); assert.ok(70 * (1 + r) >= 90 && r < .35); assert.equal(compensacion(K, 1e9, () => 1), K.compensa);
  const lee = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8'); assert.match(lee('roguelike/cambistas.js'), /n\.vida = Math\.max\(1, Math\.round\(c\.vida \/ c\.vidaMax \* n\.vidaMax\)\)/); assert.match(lee('interfaz/trueque-ui.js'), /t\.vida > 0 \? '' : 'disabled'/); assert.match(lee('roguelike/encuentros.js'), /o\.da\?\.trueque \? this\.team\.filter\(q => q\.vida > 0\)/);
});
