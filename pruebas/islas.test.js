// Islas: que cada una quepa, se pueda terminar con cualquier marea y se recuerde al volver
import test from 'node:test';
import assert from 'node:assert/strict';
import { J } from './util.js';
import { pisoIsla, cambiaMarea, otraMarea, alcanza, choques, resumen, repone, MAREAS } from '../roguelike/islas.js';
import { Terreno } from '../roguelike/terreno.js';

const K = J('roguelike/islas.json'), P = J('roguelike/plantas.json').lista, G = J('roguelike/regiones.json'), IDS = ['a', 'b', 'c', 'd'];
const isla = (def, semilla, marea) => pisoIsla({ semilla, def, marea, criaturas: IDS, pesos: {} }), DIR = { 'x-': [-1, 0], 'x+': [1, 0], 'z-': [0, -1], 'z+': [0, 1] };
const junto = (T, ve, [i, j]) => [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => ve.has(`${i + a},${j + b}`) && T.n(i + a, j + b) === T.n(i, j));

test('islas: cada una es una planta de una región con archipiélago', () => { for (const id of Object.keys(K.lista)) { const p = P.findIndex(q => q.id === id); assert.ok(p >= 0, id); assert.ok(G.lista.some(r => r.archipielago && P.findIndex(q => q.id === r.desde) <= p && p <= P.findIndex(q => q.id === r.hasta)), id); } });
test('islas: en cualquier partida las salas y los pasillos no se pisan, y los sitios no se mueven', () => {
  for (const [id, def] of Object.entries(K.lista)) for (const m of MAREAS) for (let s = 1; s <= 60; s++) { const p = isla(def, s * 7919, m); assert.deepEqual(choques(p), [], `${id} ${s}`); for (const q of [...def.salas, ...def.grietas.sitios.filter(g => p.salas.some(s => s.id === g.id))]) { const r = p.salas.find(r => r.id === q.id); assert.deepEqual([r.x, r.z], [q.x, q.z]); assert.ok(!(r.x % 2) && !(r.z % 2)); } assert.deepEqual(isla(def, s * 7919, m), p, 'la misma semilla da la misma isla'); }
});
test('islas: se llega al líder con cualquier marea, y a todo cambiándola', () => {
  for (const [id, def] of Object.entries(K.lista)) { const p = isla(def, 5); for (const m of MAREAS) { const ve = alcanza(p, m); for (const t of [...(def.sinLider ? [] : ['jefe']), 'hoguera', 'tienda']) assert.ok(p.salas.some(s => s.tipo === t && ve.has(s.id)), `${id} ${m}: ${t}`); if (def.faro) assert.ok(ve.has(def.faro), id); } const todas = new Set((def.faro ? [def.inicioMarea] : MAREAS).flatMap(m => [...alcanza(p, m, true)])); assert.equal(todas.size, p.salas.length, id); }
});
test('islas: las zonas se resuelven desde cada puerta sin habilidades, suba o baje el mar', () => {
  for (const def of Object.values(K.lista)) for (let s = 1; s <= 30; s++) { const p = isla(def, s * 31); for (let v = 0; v < 2; v++) { for (const z of p.salas.filter(q => q.mapa && q.tipo === 'zona')) { const T = new Terreno(z), D = z.puertas.map(d => T.loseta(d.x - DIR[d.lado][0], d.z - DIR[d.lado][1])); for (const d of D) { const ve = T.alcanza(d); for (const q of D) assert.ok(ve.has(q.join()), `${z.nombre}: ${d} ${q}`); for (const m of T.busca('V1234$')) if (T.t(...m) !== '$' || z.mareas) assert.ok(junto(T, ve, m), `${z.nombre} ${p.marea}: ${T.t(...m)}`); } } cambiaMarea(p, otraMarea(p.marea)); } }
  for (const def of Object.values(K.lista)) for (const q of def.salas.filter(q => q.marea)) { const n = m => q.marea[m].mapa.join('').replace(/[^dgkl]/g, '').length; assert.equal(n('baja'), n('alta'), 'los mismos rivales'); for (const m of MAREAS) assert.deepEqual([q.marea[m].mapa.length, ...new Set(q.marea[m].mapa.map(l => l.length))], [q.marea.baja.mapa.length, q.marea.baja.mapa[0].length]); }
});
test('islas: al volver está como la dejaste, y el resumen se puede guardar', () => {
  const def = Object.values(K.lista)[0], p = isla(def, 9), mapa = { piso: p, visitadas: ['i', 'pueblo'], conocidas: ['bosque'], limpias: ['i'] }; p.salas[2].vencidos = ['x']; p.salas[1].fuego = 1; const r = JSON.parse(JSON.stringify(resumen(mapa, [3], { i: 1 }, { pueblo: [], i: [{ fijo: true }, { go() { } }] })));
  const q = isla(def, 9), m = repone(q, r); assert.deepEqual(q.salas[2].vencidos, ['x']); assert.equal(q.salas[1].fuego, 1); assert.ok(q.salas.find(s => s.id === 'pueblo').usada); assert.ok(!q.salas.find(s => s.id === 'i').usada); assert.deepEqual([m.visitadas, m.conocidas, m.limpias, [...m.abiertos], m.hecho], [['i', 'pueblo'], ['bosque'], ['i'], [3], { i: 1 }]);
  assert.deepEqual(repone(isla(def, 9), { visitadas: ['i', 'no_existe'] }).visitadas, ['i'], 'una sala que ya no está no rompe nada');
});
test('islas: en cada partida hay salas ocultas y cofres enterrados, y no siempre en el mismo sitio', () => {
  for (const [id, def] of Object.entries(K.lista)) { const V = new Set(), B = new Set(); for (let s = 1; s <= 40; s++) { const p = isla(def, s * 613), S = new Set(def.grietas.sitios.map(g => g.id)), X = p.enlaces.filter(e => e.secreto && S.has(e.b)), C = p.salas.filter(q => q.enterrado); assert.equal(X.length, def.grietas.cuantas, id); assert.equal(C.length, def.enterrados.cuantos, id); for (const e of X) { const d = p.salas.find(q => q.id === e.a).puertas.find(q => q.destino === e.b); assert.ok(d.secreta && ['x-', 'z-'].includes(d.lado), 'la grieta se ve'); V.add(e.b); } C.forEach(q => B.add(q.id)); } assert.equal(V.size, def.grietas.sitios.length); assert.ok(B.size > def.enterrados.cuantos); }
});

test('islas: la rueda del faro y los cofres enterrados no esperan a que abras nada', async () => {
  const { Archipielago } = await import('../roguelike/archipielago.js'), P = [], g = Object.create({}, Object.getOwnPropertyDescriptors(Archipielago)); Object.defineProperties(g, { isla: { value: Object.values(K.lista)[0] }, marea: { value: 'baja' } });
  Object.assign(g, { D: { islas: K }, clear: false, mode: 'explore', pv: { limpia: () => true }, ensenaAviso() { } }); g.ponRueda(P, { id: 'faro' }, {}); assert.equal(P.length, 1); assert.ok(P[0].vale(), 'con el cofre sin abrir también se ve');
});

test('islas: cada marea trae lo suyo, en salas a las que se llega con ella, y siempre se puede pasar', async () => {
  const { TIPOS_RESTO } = await import('../escenario/lugares.js'), { Mareas } = await import('../roguelike/mareas.js');
  for (const [id, def] of Object.entries(K.lista)) for (let s = 1; s <= 30; s++) {
    const p = isla(def, s * 97); for (const q of p.trae) { assert.ok(K.restos[q.tipo] && TIPOS_RESTO.includes(q.tipo) && Mareas['resto_' + K.restos[q.tipo].que], q.tipo); assert.ok(alcanza(p, q.marea, false).has(q.sala) || def.faro && alcanza(p, q.marea, true).has(q.sala), `${id}: ${q.sala}`); }
    if (!def.trae) continue; for (const m of MAREAS)  assert.equal(p.trae.filter(q => q.marea === m).length, def.trae[m].tipos.length, `${id} ${m}`); for (const h of def.huertos || []) assert.ok(p.huertos[h], `${id}: huerto de ${h}`);
    const T = [...p.trae, ...p.salas.filter(q => q.enterrado).map(q => ({ sala: q.id, ...q.enterrado }))]; T.forEach((a, i) => { for (const b of T.slice(i + 1)) if (a.sala === b.sala) assert.ok(Math.hypot(a.x - b.x, a.z - b.z) > 2, `${id}: se pisan en ${a.sala}`); });
  }
});
test('islas: la hierba vuelve a llenarse una vez con cada marea', async () => {
  const { Mareas } = await import('../roguelike/mareas.js'), s = { id: 'b', tipo: 'captura' }, R = { hecho: { b: 1 }, mapa: { piso: { salas: [s] } } }, g = Object.assign(Object.create({}, Object.getOwnPropertyDescriptors(Mareas)), { run: R, pv: { actual: 'faro', rehace() { } } });
  g.rebrota('baja', 'alta'); assert.ok(!R.hecho.b); R.hecho.b = 1; g.rebrota('alta', 'baja'); assert.ok(R.hecho.b, 'con la baja ya se peleó'); g.rebrota('baja', 'alta'); assert.ok(R.hecho.b, 'y con la alta también');
});
test('islas: una partida de antes recupera la medalla que ya había ganado, y solo esa vez', async () => {
  const { Archipielago } = await import('../roguelike/archipielago.js'), lista = [{ id: 'l1', planta: 'isla_a' }], de = (run, medallas) => { const g = Object.create({}, Object.getOwnPropertyDescriptors(Archipielago)); Object.defineProperty(g, 'archipielago', { value: true }); Object.assign(g, { run, planta: { id: 'isla_a' }, meta: { medallas }, D: { gimnasios: { lideres: { lista } } } }); g.rescataMedalla(); return run.medallas ?? []; };
  assert.deepEqual(de({}, { l1: 1 }), ['isla_a']); assert.deepEqual(de({ medallas: ['isla_a'] }, { l1: 1 }), ['isla_a']); assert.deepEqual(de({}, {}), [], 'sin haberlo vencido no se regala'); assert.deepEqual(de({ medallaGuardada: 1 }, { l1: 1 }), [], 'las partidas de ahora ya la guardan: una medalla de otra partida no cuenta');
});
