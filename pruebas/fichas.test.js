// Lo que se edita desde el juego: captura por especie, zonas, progresión propia y cambios guardados en el navegador.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Catalogos, revisa } from '../contenido/cargador.js';
import { aFichas, deFichas } from '../contenido/bestiario.js';
import { proyecta } from '../contenido/proyeccion.js';
import { diferencia, aplica, guardaCambios, leeCambios } from '../contenido/cambios.js';
import { capturaDe } from '../motor/captura.js';
import { crearMotor } from '../motor/motor.js';
import { Progreso } from '../criaturas/progreso.js';
import { pesosDe, pesosComunes, tramoDe, aTono, avanceDe, modera, cifrasDe, sortea, idZona } from '../roguelike/zonas.js';
import { generarPiso } from '../roguelike/pisos.js';
import { abre, abreLegado, montar, leeDisco, ajustes, azar, J } from './util.js';
const U = await abre('umbral'), K = ajustes.captura, memoria = (o = {}) => ({ getItem: k => o[k] ?? null, setItem: (k, v) => { o[k] = v; }, removeItem: k => { delete o[k]; } });
function editado() {
  const B = aFichas(U.tablas), b = B.find(x => x.estado === 'lista' && x.rareza === 'comun' && x.aprende.length > 1 && !U.tablas.evolutions.some(e => [e.from_creature_id, e.to_creature_id].includes(x.clave))), [f] = b.aprende.splice(1, 1); b.desbloquea.ataques.push({ ataque: f.ataque, nivel: 2, caramelos: 6 });
  const libre = U.tablas.moves.find(m => m.id !== U.manifest.basic_move && !U.tablas.learnsets.some(l => l.creature_id === b.clave && l.move_id === m.id)).id; b.puede.push(libre);
  Object.assign(b, { captura: { base: 5, baja: 25, ultima: 0 }, zonas: { planta_1: 12, planta_2: 0 } }); return { b, libre, mov: f.ataque, T: deFichas(U.tablas, B) };
}
const E = editado(), P = { manifest: U.manifest, juego: U.juego, tablas: E.T }, D = { ...montar(P), progreso: J('criaturas/progreso.json') }, id = E.b.clave;

test('una ficha editada es correcta y vuelve igual al leerla', () => { assert.deepEqual(revisa({ ...P, avisos: [] }, ajustes).filter(a => a.nivel === 'error'), []); assert.deepEqual(aFichas(E.T).find(b => b.clave === id), JSON.parse(JSON.stringify(E.b))); });
test('captura: la de la ficha manda, y vacía sale la de su rareza', () => {
  const M = crearMotor(D), c = M.crear(id, 1), en = v => { c.vida = c.vidaMax * v; return M.probCaptura(c, M.campo()); }; assert.ok(en(1) > 0 && en(1) < en(.5)); assert.equal(en(.5), 15); assert.equal(en(0), 0);
  assert.equal(capturaDe({ rareza: 'rara' }, K).base, K.base.rara); assert.equal(capturaDe({ rareza: 'comun', captura: { base: 0 } }, K).baja, 0); assert.equal(capturaDe({ rareza: 'comun', captura: { baja: 100 } }, K).tope, 100);
});
test('captura: entre las comunes, cuanto más fuerte es la especie, más cuesta', () => {
  const de = (total, mas) => capturaDe({ rareza: 'comun', vida: total - 50, ataque: 10, defensa: 10, ataqueEsp: 10, defensaEsp: 10, velocidad: 10, ...mas }, K), F = K.porFuerza.comun;
  assert.equal(de(F.totalDebil).baja, F.bajaDebil); assert.equal(de(60).baja, F.bajaDebil); assert.equal(de(F.totalFuerte).baja, F.bajaFuerte); assert.equal(de(400).baja, F.bajaFuerte);
  for (let t = 60; t < 400; t += 10) { assert.ok(de(t + 10).baja <= de(t).baja); assert.equal(de(t).base, K.base.comun, 'con toda la vida no cambia'); }
  assert.equal(de(90, { rareza: 'rara' }).baja, capturaDe({ rareza: 'rara' }, K).baja); assert.equal(de(90, { captura: { baja: 30 } }).baja, 30); assert.equal(de(90, { captura: { base: 0 } }).baja, 0);
  // Una de las más débiles, de nivel 2 y casi sin vida, con la bola sencilla y sin ayudas
  const U2 = montar(U), M = crearMotor(U2), total = q => q.vida + q.ataque + q.defensa + q.ataqueEsp + q.defensaEsp + q.velocidad, k = Object.keys(U2.criaturas).find(i => { const q = U2.criaturas[i]; return q.rareza === 'comun' && total(q) <= F.totalDebil && q.captura.base === undefined; }), c = M.crear(k, 2); c.vida = 1; assert.ok(M.probCaptura(c, M.campo(), U2.bolas[0]) >= 90);
});
test('progresión propia: caramelos, IV de uno en uno y movimientos', () => {
  const G = new Progreso(D, {}); G.sumar(id, 9); assert.equal(G.genes(id).ivs.vida, 0); assert.equal(G.siguienteIv(id, 'vida').caramelos, 1); assert.ok(G.desbloquear(id, 'iv_vida')); assert.ok(G.desbloquear(id, 'iv_vida')); assert.equal(G.genes(id).ivs.vida, 2); assert.equal(G.caramelos(id), 6);
  const sabe = () => G.aprende(id, true).map(a => a.ataque); assert.ok(!sabe().includes(E.mov)); assert.ok(G.desbloquear(id, 'at_' + E.mov)); assert.ok(sabe().includes(E.mov)); assert.ok(!sabe().includes(E.libre)); assert.equal(G.caramelos(id), 0); assert.equal(G.falta(id, 'iv_vida'), 'Faltan 3 caramelos');
  G.reiniciar(id); assert.equal(G.caramelos(id), 9); G.sumar(id, 31 * 32 / 2); for (let i = 1; i <= 31; i++) assert.ok(G.desbloquear(id, 'iv_ataque')); assert.equal(G.caramelos(id), 9); assert.equal(G.genes(id).ivs.ataque, 31); assert.ok(!G.desbloquear(id, 'iv_ataque'));
});
test('naturalezas: se consiguen una vez, y la elegida es la del próximo salvaje', () => {
  const G = new Progreso(D, {}), N = Object.keys(D.naturalezas); assert.ok(!G.elegir(id, 'naturaleza', 'osada')); assert.equal(G.genes(id).naturaleza, 'seria'); assert.ok(new Set(Array.from({ length: 300 }, () => G.naturalezaSalvaje(id))).size > N.length / 2);
  assert.ok(G.consigue(id, 'osada')); assert.ok(!G.consigue(id, 'osada')); assert.ok(G.elegir(id, 'naturaleza', 'osada')); assert.equal(G.naturalezaSalvaje(id), 'osada'); assert.equal(G.genes(id).naturaleza, 'osada'); G.elegir(id, 'naturaleza', 'osada'); assert.equal(G.naturaleza(id), null);
});
test('una partida guardada con experiencia y puntos pasa a caramelos', () => {
  const G = new Progreso(D, { especies: { [id]: { xp: 103, nodos: ['iv_vida_1', 'iv_vida_2', 'na_osada', 'at_' + E.mov], naturaleza: 'osada' } } }); assert.equal(G.caramelos(id), 20); assert.equal(G.iv(id, 'vida'), 20); assert.equal(G.naturaleza(id), 'osada'); assert.ok(G.tiene(id, 'at_' + E.mov)); G.reiniciar(id); assert.equal(G.caramelos(id), 20);
});
test('zonas: el peso manda y un 0 no sale', () => {
  const Q = Object.fromEntries(Object.entries(D.criaturas).map(([k, c]) => [k, { rareza: c.rareza, num: c.num, zonas: c.zonas, evolucionada: !!c.previa, cifras: cifrasDe(c) }])), Z = J('roguelike/plantas.json').lista, W = i => pesosDe(Q, Z[i], idZona(Z[i], i), K, avanceDe(Z, i)); assert.equal(W(0)[id], 12); assert.equal(W(1)[id], undefined); assert.equal(W(2)[id], pesosComunes(Q, Z[2], K, avanceDe(Z, 2))[id]); assert.ok(Object.values(W(Z.length - 1)).includes(K.pesoSalvaje.comun));
  const r = azar(5); let n = 0; for (let i = 0; i < 20000; i++) if (sortea(['a', 'b'], { a: 3, b: 1 }, r) === 'a') n++; assert.ok(Math.abs(n / 20000 - .75) < .015);
  let v = 0; for (let s = 1; s <= 40; s++) for (const q of generarPiso({ semilla: s, criaturas: ['a', 'b', 'c'], pesos: { a: 50, b: 1, c: 1 } }).salas.filter(q => q.criaturas)) { assert.equal(new Set(q.criaturas).size, 2); if (q.criaturas.includes('a')) v++; else v -= 100; } assert.ok(v > 0);
});
test('zonas: los salvajes van de menos a más estadísticas, con la escala que sea y con pocos bichos', () => {
  const Z = J('roguelike/plantas.json').lista, censo = f => Object.fromEntries(Object.entries(montar(U).criaturas).map(([k, c]) => [k, { rareza: c.rareza, num: c.num, zonas: {}, cifras: f(cifrasDe(c)) }])), Q = censo(c => c), tramos = (Q, n) => Array.from({ length: n }, (_, i) => tramoDe(Q, { numeros: [1, 151] }, K, avanceDe(Array.from({ length: n }, () => ({ mundo: 1 })), i))), T = tramos(Q, 6), media = t => t.ids.reduce((s, i) => s + t.total(Q[i]), 0) / t.ids.length;
  for (const n of [2, 6, 9]) for (const [i, t] of tramos(Q, n).entries()) { const T = tramos(Q, n); assert.ok(t.ids.length >= 12); for (const id of t.ids) assert.ok(Q[id].num <= 151 && Q[id].rareza !== 'jefe', id); if (i) { assert.ok(media(t) > media(T[i - 1])); assert.ok(t.min >= T[i - 1].min && t.max >= T[i - 1].max); } }
  const W = [...Array.from({ length: 9 }, () => ({ mundo: 1 })), { mundo: 2 }, { mundo: 2 }]; assert.deepEqual([0, 4, 8, 10].map(i => avanceDe(W, i)), [0, .5, 1, 1]); assert.equal(avanceDe([{ mundo: 1 }], 0), 0);
  const M = censo(c => c.map((v, i) => v * [9, 2, 5, 1, 3, 7][i])); assert.deepEqual(tramos(M, 6).map(t => t.ids), T.map(t => t.ids), 'un mod con otra escala da el mismo orden');
  const pocos = Object.fromEntries(Object.entries(Q).slice(0, 9)), P = tramoDe(pocos, Z[0], K, 0); assert.ok(P.ids.length > 1 && P.ids.length <= 9); assert.deepEqual(tramoDe({}, Z[0], K, 0).ids, []);
  const L = [...T[5].ids.slice(-3), ...T[0].ids.slice(0, 2)]; assert.deepEqual(new Set(aTono(L, Q, T[0], 2)), new Set(T[0].ids.slice(0, 2))); assert.equal(aTono(L, Q, T[0], 4).length, 4);
  const j = Object.values(Q).find(q => q.num === 150), m = modera(j, Q, T[0], 1.3); assert.ok(m.vida < 1 && m.ataque < 1); assert.deepEqual(modera(Q[T[0].ids[0]], Q, T[5], 1.3), { vida: 1, ataque: 1 }); assert.deepEqual(modera(j, Q, T[0], undefined), { vida: 1, ataque: 1 });
});
test('cambios en el navegador: solo las filas distintas, y se ponen encima al cargar', async () => {
  const C = diferencia(U.tablas, E.T); assert.ok(Object.values(C).reduce((s, d) => s + Object.keys(d).length, 0) < 12); const orden = T => JSON.parse(JSON.stringify(Object.fromEntries(Object.entries(T).map(([t, F]) => [t, [...F].sort((a, b) => a.id < b.id ? -1 : 1)])))); assert.deepEqual(aFichas(orden(aplica(U.tablas, C))), aFichas(orden(E.T))); assert.deepEqual(diferencia(U.tablas, deFichas(U.tablas, aFichas(U.tablas))), {});
  const almacen = memoria(), abreU = () => new Catalogos({ lee: leeDisco, reglas: ajustes, base: false, almacen }).activo(); guardaCambios('umbral', U.tablas, E.T, almacen); let p = await abreU(); assert.equal(proyecta(p).criaturas[id].captura.base, 5); assert.ok(p.cambiado); guardaCambios('umbral', U.tablas, U.tablas, almacen); assert.equal(leeCambios('umbral', almacen), null);
  almacen.setItem('umbral-fichas:umbral', JSON.stringify({ learnsets: { z: { id: 'z', creature_id: 'nadie' } } })); p = await abreU(); assert.ok(p.vale && p.nota && !p.cambiado);
});
test('naturalezas: la inicial trae una al azar y la desbloquea; si has elegido una, sale con ella', () => {
  const N = Object.keys(D.naturalezas), G = new Progreso(D, {});
  assert.ok(new Set(Array.from({ length: 300 }, () => G.naturalezaInicial(id).naturaleza)).size > N.length / 2); const { naturaleza } = G.naturalezaInicial(id, () => .5); assert.ok(N.includes(naturaleza));
  assert.ok(G.consigue(id, naturaleza)); assert.deepEqual(G.naturalezas(id), [naturaleza]); assert.ok(G.elegir(id, 'naturaleza', naturaleza)); for (let i = 0; i < 20; i++) assert.equal(G.naturalezaInicial(id).naturaleza, naturaleza);
  assert.deepEqual(new Progreso({ ...D, naturalezas: {} }, {}).naturalezaInicial(id), {});
});
