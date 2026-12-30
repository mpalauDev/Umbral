// Objetos clave: las mecánicas que abren en combate, las piezas y el Bazar, los movimientos de serie y los cambios dentro de la partida
import test from 'node:test';
import assert from 'node:assert/strict';
import { crearMotor } from '../motor/motor.js';
import { despierta, duerme, comoSi, pasaRonda, danoDespierto, aciertaDespierto } from '../motor/despertar.js';
import { mecanicas, opciones, conQue, repasaClaves } from '../roguelike/claves.js';
import { hallaPieza, piezasUtiles, sorteaPieza } from '../roguelike/bazar.js';
import { rng } from '../nucleo/util.js';
import { articulos, compra, vale } from '../roguelike/bazar.js';
import { Progreso } from '../criaturas/progreso.js';
import { Crecer } from '../roguelike/crecer.js';
import { abre, montar, resto, J, azar } from './util.js';
const dones = J('roguelike/dones.json').lista, claves = J('roguelike/claves.json'), bazar = J('roguelike/bazar.json'), gimnasios = J('roguelike/gimnasios.json');
const D = montar(await abre('umbral'), undefined, { ...resto(), dones, claves, bazar, gimnasios, discos: J('roguelike/discos.json'), plantas: J('roguelike/plantas.json').lista, progreso: J('criaturas/progreso.json') });
const de = k => claves.lista.find(q => q.clase === k), don = k => dones.find(d => d.efecto === k.id).id, todo = () => ({ ceniza: 0, dones: claves.lista.map(don), piezas: bazar.lista.map(p => p.id) });
const piedra = bazar.lista.find(p => p.criatura), M = crearMotor(D, azar(7)), ids = Object.keys(D.criaturas);

test('claves: cada mecánica tiene su objeto clave, y cada pieza, su mecánica, su criatura y su tipo', () => {
  for (const k of claves.lista) { assert.ok(dones.some(d => d.efecto === k.id), k.id); assert.ok(['forma', 'unico', 'grande'].includes(k.clase)); }
  assert.equal(new Set(bazar.lista.map(p => p.id)).size, bazar.lista.length); for (const p of bazar.lista) { assert.ok(vale(D, p), p.id); assert.ok(p.precio > 0 && claves.lista.some(k => k.id === p.para)); }
  for (const t of Object.keys(D.tipos)) assert.ok(bazar.lista.some(p => p.tipo === t), t); assert.ok(!vale(D, { criatura: 'nadie' }));
});
test('claves: despertar cambia a la criatura y dormir la deja exactamente igual', () => {
  for (const k of claves.lista) { const c = M.crear(piedra.criatura, 30, {}), antes = structuredClone(c); assert.ok(despierta(c, k, { pieza: k.clase === 'forma' ? piedra : null, tipos: c.tipos })); assert.ok(!despierta(c, k, {})); assert.notDeepEqual(c, antes); duerme(c); assert.deepEqual(c, antes, k.id); assert.ok(!duerme(c)); }
  const c = M.crear(piedra.criatura, 30, {}); c.vida = 0; assert.ok(!despierta(c, de('grande')));
});
test('claves: la forma sube lo que dice su piedra y aguanta entrar y salir', () => {
  const c = M.crear(piedra.criatura, 30, {}), [s, m] = Object.entries(piedra.mejora)[0], q = { ataque: 'atk', defensa: 'def', ataqueEsp: 'ate', defensaEsp: 'dfe', velocidad: 'vel' }[s], v = c[q]; despierta(c, de('forma'), { pieza: piedra }); assert.ok(Math.abs(c[q] - v * m) < 1e-9); M.entrar(c); assert.ok(Math.abs(c[q] - v * m) < 1e-9); duerme(c); M.entrar(c); assert.equal(c[q], v);
});
test('claves: la grande gana vida, dura sus rondas y conserva la proporción; quien cae sigue caída', () => {
  const k = de('grande'), c = M.crear(piedra.criatura, 30, {}), max = c.vidaMax; c.vida = Math.round(max / 2); despierta(c, k); assert.equal(c.vidaMax, Math.round(max * k.vida)); assert.ok(Math.abs(c.vida / c.vidaMax - .5) < .02);
  for (let i = 1; i < k.rondas; i++) assert.ok(!pasaRonda(c)); assert.ok(pasaRonda(c)); c.vida = 0; duerme(c); assert.deepEqual([c.vida, c.vidaMax], [0, max]);
});
test('claves: el movimiento único solo vale con su tipo, y mirar cuánto haría no gasta nada', () => {
  const k = de('unico'), c = M.crear(piedra.criatura, 30, {}); const antes = structuredClone(c); assert.equal(comoSi(c, k, { tipos: ['agua'] }, () => danoDespierto(c, 'agua')), k.dano); assert.deepEqual(c, antes);
  despierta(c, k, { tipos: ['agua'] }); assert.equal(danoDespierto(c, 'fuego'), 1); assert.ok(aciertaDespierto(c, 'agua') && !aciertaDespierto(c, 'fuego'));
  const id = ids.find(i => M.crear(i, 40, {}).ataques.some(a => D.ataques[a].categoria !== 'estado' && !D.ataques[a].golpes && D.ataques[a].potencia && D.ataques[a].tipo === 'agua')), a = M.crear(id, 40, {}), r = M.crear(ids[0], 40, {}), b = M.batalla([a, null], [r, null]), at = a.ataques.find(q => D.ataques[q].categoria !== 'estado' && D.ataques[q].potencia && D.ataques[q].tipo === 'agua'), ve = () => M.prever(b, { lado: 0, hueco: 0, ataque: at, objetivo: 0 })[0].dano, n = ve(); assert.ok(Math.abs(comoSi(a, k, { tipos: ['agua'] }, ve) / n - k.dano) < .1);
});
test('claves: solo se puede usar lo que tienes, una vez por combate', () => {
  const c = M.crear(piedra.criatura, 40, {}), meta = todo(); assert.deepEqual(mecanicas(D, {}), []); assert.deepEqual(opciones(D, {}, c), []); assert.ok(opciones(D, meta, c).some(o => o.k.clase === 'forma'));
  assert.equal(conQue(D, { ...meta, piezas: [] }, de('forma'), c), null); assert.equal(conQue(D, { ...meta, piezas: [] }, de('unico'), c), null); const k = opciones(D, meta, c)[0].k; assert.ok(!opciones(D, meta, c, { [k.id]: true }).some(o => o.k === k)); despierta(c, de('grande')); assert.deepEqual(opciones(D, meta, c), []);
});
test('claves: quien ya tenía la medalla recibe el objeto clave que da ahora ese líder', () => {
  const l = gimnasios.lideres.lista[4], meta = { medallas: { [l.id]: 1 }, dones: ['manojo'] }; assert.deepEqual(repasaClaves(D, meta), [l.don]); assert.deepEqual(meta.dones, ['manojo', l.don]); assert.deepEqual(repasaClaves(D, meta), []);
});
test('bazar: se paga con la ceniza guardada, es para siempre y no se vende dos veces', () => {
  const S = Object.fromEntries(bazar.secciones.map(s => [s.clase, s])), meta = { ceniza: 1000, seen: [] }, a = articulos(D, meta, S.disco)[0]; assert.ok(compra(D, meta, a)); assert.equal(meta.ceniza, 1000 - a.precio); assert.deepEqual(meta.discos, [a.id]); assert.ok(!compra(D, meta, a)); assert.ok(articulos(D, meta, S.disco).find(q => q.id === a.id).tuyo);
  let p = articulos(D, meta, S.piedra)[0]; assert.match(p.falta, /^Consigue antes: /); assert.ok(!compra(D, meta, p)); meta.dones = [don(de('forma'))]; p = articulos(D, meta, S.piedra)[0]; assert.match(p.falta, /^Consigue antes a /); meta.seen.push(p.criatura); p = articulos(D, meta, S.piedra)[0]; assert.equal(p.falta, ''); assert.ok(compra(D, meta, p)); assert.deepEqual(meta.piezas, [p.id]);
  meta.ceniza = 0; meta.dones.push(don(de('unico'))); assert.ok(!compra(D, meta, articulos(D, meta, S.cristal)[0])); for (const s of bazar.secciones) for (const q of articulos(D, meta, s)) assert.ok(q.nombre && !/[{}]|undefined/.test(q.nombre + q.texto), q.id);
});

const id = ids.find(i => D.criaturas[i].evoluciones?.length && new Progreso(D, {}).puedeSaber(i).filter(a => a.nivel <= 25).length > 6);
test('serie: los elegidos entran puestos desde su nivel y el resto de huecos se llena como siempre', () => {
  const G = new Progreso(D, {}), S = G.puedeSaber(id), max = G.K.partida.ataquesMax; assert.deepEqual(G.deSerie(id, 25), G.ataques(id, 25, true)); assert.ok(G.ponSerie(id, S[0].ataque)); const L = G.deSerie(id, 25); assert.ok(L.includes(S[0].ataque) && L.length <= max + 1 && new Set(L).size === L.length); assert.equal(L[0], D.basico);
  const tarde = S.at(-1); assert.ok(G.ponSerie(id, tarde.ataque)); assert.ok(!G.deSerie(id, tarde.nivel - 1).includes(tarde.ataque)); assert.ok(G.deSerie(id, tarde.nivel).includes(tarde.ataque)); for (const a of S.slice(1, max - 1)) assert.ok(G.ponSerie(id, a.ataque)); assert.ok(!G.ponSerie(id, S[max].ataque)); assert.ok(!G.ponSerie(id, 'nada')); for (const a of G.serie(id)) G.ponSerie(id, a); assert.deepEqual(G.serie(id), []);
});
test('serie: al subir de nivel, el que toca entra solo en lugar de otro que no lo sea', () => {
  const G = new Progreso(D, {}), S = G.puedeSaber(id), a = S.find(q => q.nivel > 20) ?? S.at(-1); G.ponSerie(id, a.ataque); const c = M.crear(id, a.nivel, { ataques: [D.basico, ...S.filter(q => q !== a).slice(0, G.K.partida.ataquesMax).map(q => q.ataque)] }), cola = []; const g = { ...Crecer, prog: G, D }; g.ensena(c, G.serieEn(id, a.nivel, true), cola); assert.ok(c.ataques.includes(a.ataque)); assert.equal(cola.length, 0); assert.equal(c.ataques.length, G.K.partida.ataquesMax + 1);
});
test('partida: se cambian movimientos entre los que sabe sin recuperar PP', () => {
  const G = new Progreso(D, {}), c = M.recarga(M.crear(id, 25, { ataques: G.ataques(id, 25, true) })), max = G.K.partida.ataquesMax, a = c.ataques[1], b = G.sabe(c)[0]; assert.equal(c.ataques.length, max + 1); (c.pp ??= {})[a] = 1; assert.ok(!G.cambiaAtaque(c, b)); assert.ok(!G.cambiaAtaque(c, 'nada', a)); assert.ok(!G.cambiaAtaque(c, b, D.basico));
  assert.ok(G.cambiaAtaque(c, b, a)); assert.ok(c.ataques.includes(b) && !c.ataques.includes(a) && G.sabe(c).includes(a)); assert.ok(G.cambiaAtaque(c, a, b)); assert.equal(c.pp[a], 1);
});
test('partida: naturaleza y habilidad, entre las conseguidas, y siempre puede volver a la suya', () => {
  const N = Object.keys(D.naturalezas), G = new Progreso(D, {}); G.consigue(id, N[1]); const c = { ...M.crear(id, 20, {}), naturaleza: N[0], habilidad: D.criaturas[id].habilidades[0] }; assert.deepEqual(G.natDe(c, [N[2]]), [N[0], N[1], N[2]]); c.naturaleza = N[1]; assert.ok(G.natDe(c).includes(N[0])); assert.ok(G.habDe(c).includes(c.habilidad));
});
test('claves: un cofre da piezas que le sirven a tu equipo, sin repetir, y se pueden usar ya en esa partida', () => {
  const c = M.crear(piedra.criatura, 40, {}), raiz = i => D.criaturas[i].raiz ?? i, L = piezasUtiles(D, {}, [c], raiz); assert.ok(L.some(p => p.id === piedra.id)); assert.ok(L.every(p => !p.criatura || raiz(p.criatura) === raiz(c.id)));
  const antes = ids.find(i => D.criaturas[i].evolucion?.includes?.(c.id) || raiz(i) === raiz(c.id) && i !== c.id); if (antes) assert.ok(piezasUtiles(D, {}, [M.crear(antes, 5, {})], raiz).some(p => p.id === piedra.id));
  const vistas = new Set(); for (let s = 0; s < 60; s++) vistas.add(sorteaPieza(L, rng(s)).clase); assert.equal(vistas.size, new Set(L.map(p => p.clase)).size); assert.equal(sorteaPieza([], rng(1)), null);
  const meta = {}, run = {}; hallaPieza(D, meta, run, piedra); assert.deepEqual(meta.piezas, [piedra.id]); assert.deepEqual(run.presta, [piedra.para]); assert.ok(!piezasUtiles(D, meta, [c], raiz).some(p => p.id === piedra.id));
  assert.deepEqual(opciones(D, meta, c), [], 'en otra partida hace falta el objeto clave'); assert.ok(opciones(D, meta, c, {}, run.presta).some(o => o.k.clase === 'forma'));
  const con = todo(), r2 = {}; con.piezas = []; hallaPieza(D, con, r2, piedra); assert.equal(r2.presta, undefined);
});
