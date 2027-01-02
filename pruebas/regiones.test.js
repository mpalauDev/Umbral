// Regiones: qué se abre y cuándo, partidas guardadas de antes, paso del día, herencia, Hardcore, victorias seguidas y Salón de la Fama
import test from 'node:test';
import assert from 'node:assert/strict';
import { J, azar } from './util.js';
import * as G from '../roguelike/regiones.js';

const K = J('roguelike/regiones.json'), P = J('roguelike/plantas.json').lista, LD = J('roguelike/gimnasios.json').lideres.lista, RG = J('roguelike/riesgos.json');
const A = K.lista[0].id, B = K.lista[1].id;

test('regiones: ids distintos, cada una detrás de la anterior y las del futuro, cerradas', () => {
  assert.equal(new Set(K.lista.map(r => r.id)).size, K.lista.length); K.lista.forEach((r, i) => { assert.equal(r.tras, K.lista[i - 1]?.id); assert.ok(r.nombre && r.texto && /^#[0-9a-f]{6}$/i.test(r.color)); if (!r.misterio) assert.ok(r.desde && r.hasta); });
  const m = {}; G.completa(K, m, A); G.completa(K, m, B); for (const r of K.lista.filter(r => r.misterio)) assert.equal(G.abierta(K, m, r.id), false);
});
test('regiones: completar la primera abre la siguiente, su Hardcore y el exterior, para siempre', () => {
  const m = {}; assert.ok(G.abierta(K, m, A)); assert.ok(!G.abierta(K, m, B)); assert.ok(!G.hardcoreAbierto(K, m, A)); assert.ok(!G.exteriorAbierto(K, m));
  const r = G.completa(K, m, A, { seg: 900, fecha: 5, sello: 'x' }); assert.deepEqual([r.nueva, r.primera, r.abre], [true, true, [B]]); assert.ok(G.abierta(K, m, B)); assert.ok(G.hardcoreAbierto(K, m, A)); assert.ok(!G.hardcoreAbierto(K, m, B)); assert.ok(G.exteriorAbierto(K, m));
  assert.equal(G.siguiente(K, A).id, B); const ult = K.lista.filter(r => !r.misterio).at(-1).id; assert.equal(G.siguiente(K, ult), null, 'una región sin hacer no se ofrece');
});
test('regiones: la misma partida no cuenta dos veces, y se guarda el mejor tiempo', () => {
  const m = {}; G.completa(K, m, A, { seg: 900, sello: 'x' }); const copia = structuredClone(m); assert.equal(G.completa(K, m, A, { seg: 100, sello: 'x' }).nueva, false); assert.deepEqual(m, copia);
  G.completa(K, m, A, { seg: 700, sello: 'y' }); G.completa(K, m, A, { seg: 800, sello: 'z' }); G.completa(K, m, A, { seg: 999, sello: 'w', hardcore: true }); assert.deepEqual([m.regiones.hechas[A].normal, m.regiones.hechas[A].hardcore, m.regiones.hechas[A].mejor, m.regiones.hechas[A].mejorHardcore], [3, 1, 700, 999]);
});
test('victorias seguidas: cada premio se da una sola vez', () => {
  const m = {}; assert.equal(G.completa(K, m, A, { sello: 'a', cadena: 1 }).ceniza, 0); const r = G.completa(K, m, B, { sello: 'b', cadena: 2 }); assert.ok(r.ceniza >= 250); assert.ok(!r.premios.some(p => p.titulo), 'quedan regiones'); const n = K.lista.filter(r => !r.misterio).length; assert.ok(G.completa(K, m, K.lista[2].id, { sello: 'd', cadena: n }).premios.some(p => p.titulo)); assert.equal(G.titulos(K, m).length, 1);
  assert.equal(G.completa(K, m, B, { sello: 'c', cadena: 2 }).premios.length, 0); assert.equal(new Set(m.regiones.premios).size, m.regiones.premios.length);
});
test('partidas de antes: quien ya había terminado lo tiene todo abierto, sin equipos inventados', () => {
  const fin = G.tramoDe(P, K.lista[0]).hasta + 1, nada = {}; assert.ok(G.migra(K, nada, P, LD)); assert.ok(!G.exteriorAbierto(K, nada)); assert.equal(G.migra(K, nada, P, LD), false, 'solo una vez');
  for (const m of [{ mundos: { mundo_1: { fin: 'X' } } }, { hitos: { historia: 1 } }, { records: [{ fin: true, planta: fin, seg: 1200, fecha: 9 }, { fin: true, planta: fin, seg: 800 }] }, { jefe: 1, medallas: Object.fromEntries(LD.map(l => [l.id, 1])) }]) { const antes = structuredClone(m); G.migra(K, m, P, LD); assert.ok(G.abierta(K, m, B)); assert.ok(G.hardcoreAbierto(K, m, A)); assert.equal(m.salon, undefined); const { regiones, ...resto } = m; assert.deepEqual(resto, antes, 'no toca lo demás'); }
  const r = { records: [{ fin: true, planta: fin, seg: 1200 }, { fin: true, planta: fin, seg: 800 }] }; G.migra(K, r, P, LD); assert.equal(r.regiones.hechas[A].mejor, 800); assert.equal(r.regiones.hechas[A].normal, 2);
  for (const m of [{ jefe: 1 }, { jefe: 1, medallas: { [LD[0].id]: 1 } }, { records: [{ fin: false, planta: fin }] }]) { G.migra(K, m, P, LD); assert.ok(!G.exteriorAbierto(K, m), 'a medias no cuenta'); }
});
test('plantas: cada una es de una región, y su puesto cuenta desde la primera de la suya', () => {
  P.forEach((p, i) => assert.ok(G.regionEn(K, P, i))); assert.equal(G.puestoEn(K, P, 0), 0); assert.equal(G.puestoEn(K, P, 8), 8);
  const t = G.tramoDe(P, K.lista[1]); if (t) { assert.equal(G.puestoEn(K, P, t.desde), 0); assert.equal(G.regionEn(K, P, t.desde).id, B); assert.equal(G.regionEn(K, P, t.desde - 1).id, A); }
});
test('día y noche: cambia cada tantas salas nuevas, y volver a entrar no lo mueve', () => {
  const n = K.ciclo.salas, F = K.ciclo.fases, run = {}; assert.equal(F.length, 4); for (let i = 1; i < n; i++) assert.equal(G.cuentaSala(K, run, 's' + i), null); for (let i = 0; i < 20; i++) assert.equal(G.cuentaSala(K, run, 's1'), null); assert.equal(G.faseDe(K, run.dia.n).id, F[0].id);
  assert.equal(G.cuentaSala(K, run, 'nueva').id, F[1].id); const copia = JSON.parse(JSON.stringify(run)); assert.equal(G.faseDe(K, copia.dia.n).id, F[1].id, 'se guarda'); assert.equal(G.faseDe(K, n * F.length).id, F[0].id, 'da la vuelta');
  const w = G.pesosFase(F[3], { a: 1, b: 1 }, id => id === 'a' ? ['fantasma'] : ['fuego']); assert.ok(w.a > w.b && w.b === 1, 'ninguna deja de salir');
});
test('salvajes: noventa y cinco de cada cien son de la región', () => {
  const w = G.mezcla({ a: 3, b: 1, c: 40, d: 7 }, id => 'ab'.includes(id), K.mezcla.fuera), s = Object.values(w).reduce((a, b) => a + b, 0); assert.ok(Math.abs((w.c + w.d) / s - .05) < 1e-9); assert.ok(Math.abs(w.a / w.b - 3) < 1e-9); assert.deepEqual(G.mezcla({ a: 2 }, () => true, 5), { a: 2 });
});
const C = { x1: { num: 1, rareza: 'comun' }, x2: { num: 2, rareza: 'comun' }, y: { num: 3, rareza: 'rara' }, leg: { num: 4, rareza: 'rara' }, jefe: { num: 5, rareza: 'jefe' } }, base = id => id === 'x2' ? 'x1' : id;
test('herencia: ni legendarias, ni jefes, ni caídas, y vuelve a su primera forma con lo suyo', () => {
  const T = [{ id: 'x2', nivel: 40, ivs: { vida: 31 }, naturaleza: 'n', mote: 'Pepa', objeto: 'o', exp: 99, ataques: ['z'] }, { id: 'x1' }, { id: 'leg' }, { id: 'jefe' }, { id: 'y', muerta: true }], L = G.heredables(K, C, base, T, [4]); assert.deepEqual(L.map(c => c.id), ['x2']);
  const h = G.heredada(base, L[0]); assert.deepEqual(h, { id: 'x1', ivs: { vida: 31 }, naturaleza: 'n', mote: 'Pepa' }); h.ivs.vida = 0; assert.equal(T[0].ivs.vida, 31, 'es una copia'); assert.deepEqual(G.heredables(K, C, base, [{ id: 'leg' }, { id: 'jefe' }], [4]), []); assert.equal(G.sorteaHerencia([], () => 0), null);
  const D = [{ id: 'x1', j: 0 }, { id: 'y', j: 1 }]; assert.deepEqual(G.heredables(K, C, base, D, [], 1).map(c => c.id), ['y'], 'con dos jugadores, cada uno de los suyos');
});
test('herencia: recargar da siempre la misma', () => { const L = ['a', 'b', 'c', 'd', 'e', 'f']; for (let s = 1; s < 40; s++) assert.equal(G.sorteaHerencia(L, azar(s)), G.sorteaHerencia(L, azar(s))); assert.equal(new Set(Array.from({ length: 80 }, (_, s) => G.sorteaHerencia(L, azar(s)))).size, 6); });
test('Hardcore: sus efectos usan claves conocidas y solo valen en Hardcore; las caídas no vuelven', () => {
  const claves = new Set([...RG.augurios.lista, ...RG.sombras.lista].flatMap(q => Object.keys(q.efectos))); for (const k of Object.keys(K.hardcore.efectos)) assert.ok(claves.has(k), k); assert.equal(G.efectoHardcore(K, { hardcore: true }, 'ceniza'), 75); assert.equal(G.efectoHardcore(K, {}, 'ceniza'), 0); assert.equal(G.efectoHardcore(K, null, 'precio'), 0); assert.ok(K.hardcore.curaCombate > 0 && K.hardcore.curaCombate < 100);
  const run = { planta: 2 }, T = [{ id: 'a', vida: 0, nivel: 4, mote: 'M' }, { id: 'b', vida: 5 }]; assert.deepEqual(G.entierra(run, T).map(c => c.id), ['a']); assert.deepEqual(run.caidas, [{ id: 'a', nivel: 4, mote: 'M', planta: 2 }]);
});
test('Salón de la Fama: copias sueltas, sin repetir partida, con tope y sin perder la mejor', () => {
  const m = {}, c = { id: 'a', nivel: 9, ivs: { vida: 3 }, ataques: ['q'], mods: { x: 1 } }, run = { sello: 's0', seg: 100, seed: 7 }, p = G.placa({ region: A, run, equipo: [c, { id: 'z', muerta: true }], entrenador: 'e', skin: 'k', medallas: ['m'] }); assert.ok(G.alSalon(K, m, p)); assert.equal(G.alSalon(K, m, p), false); c.ivs.vida = 9; c.nivel = 1; assert.equal(m.salon.equipos[0].equipo[0].ivs.vida, 3); assert.equal(m.salon.equipos[0].equipo.length, 1); assert.equal(m.salon.equipos[0].equipo[0].mods, undefined);
  for (let i = 1; i < K.salon.equipos + 15; i++) G.alSalon(K, m, G.placa({ region: A, run: { sello: 's' + i, seg: 500 + i, seed: i }, equipo: [c] })); assert.equal(m.salon.equipos.length, K.salon.equipos); assert.ok(m.salon.equipos.some(q => q.sello === 's0'), 'la más rápida se queda');
  const r = { sello: 'h', caidas: [{ id: 'a', nivel: 3, planta: 1 }] }; assert.equal(G.alMemorial(K, m, A, r), 1); assert.equal(G.alMemorial(K, m, A, r), 0); assert.equal(m.salon.caidas.length, 1);
});
