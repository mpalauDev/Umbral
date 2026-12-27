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
import { pesosDe, sortea, idZona } from '../roguelike/zonas.js';
import { generarPiso } from '../roguelike/pisos.js';
import { abre, abreLegado, montar, leeDisco, ajustes, azar, J } from './util.js';
const U = await abre('umbral'), K = ajustes.captura, memoria = (o = {}) => ({ getItem: k => o[k] ?? null, setItem: (k, v) => { o[k] = v; }, removeItem: k => { delete o[k]; } });
function editado() {
  const B = aFichas(U.tablas), b = B.find(x => x.estado === 'lista' && x.rareza === 'comun' && x.aprende.length > 1), [f] = b.aprende.splice(1, 1); b.desbloquea.ataques.push({ ataque: f.ataque, nivel: 2, caramelos: 6 });
  const libre = U.tablas.moves.find(m => m.id !== U.manifest.basic_move && !U.tablas.learnsets.some(l => l.creature_id === b.clave && l.move_id === m.id)).id; b.puede.push(libre);
  Object.assign(b, { captura: { base: 5, baja: 25, ultima: 0 }, zonas: { planta_1: 12, planta_2: 0 } }); return { b, libre, mov: f.ataque, T: deFichas(U.tablas, B) };
}
const E = editado(), P = { manifest: U.manifest, juego: U.juego, tablas: E.T }, D = { ...montar(P), progreso: J('criaturas/progreso.json') }, id = E.b.clave;

test('una ficha editada es correcta y vuelve igual al leerla', () => { assert.deepEqual(revisa({ ...P, avisos: [] }, ajustes).filter(a => a.nivel === 'error'), []); assert.deepEqual(aFichas(E.T).find(b => b.clave === id), JSON.parse(JSON.stringify(E.b))); });
test('captura: la de la ficha manda, y vacía sale la de su rareza', () => {
  const M = crearMotor(D), c = M.crear(id, 1), en = v => { c.vida = c.vidaMax * v; return M.probCaptura(c, M.campo()); }; assert.equal(en(1), 0); assert.equal(en(.5), 15); assert.equal(en(0), 0);
  assert.equal(capturaDe({ rareza: 'rara' }, K).base, K.base.rara); assert.equal(capturaDe({ rareza: 'comun', captura: { base: 0 } }, K).baja, 0); assert.equal(capturaDe({ rareza: 'comun', captura: { baja: 100 } }, K).tope, 100);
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
  const Q = Object.fromEntries(Object.entries(D.criaturas).map(([k, c]) => [k, { rareza: c.rareza, num: c.num, zonas: c.zonas, evolucionada: !!c.previa }])), Z = J('roguelike/plantas.json').lista, W = i => pesosDe(Q, Z[i], idZona(Z[i], i), K); assert.equal(W(0)[id], 12); assert.equal(W(1)[id], undefined); assert.equal(W(2)[id], K.pesoSalvaje.comun);
  const r = azar(5); let n = 0; for (let i = 0; i < 20000; i++) if (sortea(['a', 'b'], { a: 3, b: 1 }, r) === 'a') n++; assert.ok(Math.abs(n / 20000 - .75) < .015);
  let v = 0; for (let s = 1; s <= 40; s++) for (const q of generarPiso({ semilla: s, criaturas: ['a', 'b', 'c'], pesos: { a: 50, b: 1, c: 1 } }).salas.filter(q => q.criaturas)) { assert.equal(new Set(q.criaturas).size, 2); if (q.criaturas.includes('a')) v++; else v -= 100; } assert.ok(v > 0);
});
test('cambios en el navegador: solo las filas distintas, y se ponen encima al cargar', async () => {
  const C = diferencia(U.tablas, E.T); assert.ok(Object.values(C).reduce((s, d) => s + Object.keys(d).length, 0) < 12); const orden = T => JSON.parse(JSON.stringify(Object.fromEntries(Object.entries(T).map(([t, F]) => [t, [...F].sort((a, b) => a.id < b.id ? -1 : 1)])))); assert.deepEqual(aFichas(orden(aplica(U.tablas, C))), aFichas(orden(E.T))); assert.deepEqual(diferencia(U.tablas, deFichas(U.tablas, aFichas(U.tablas))), {});
  const almacen = memoria(), abreU = () => new Catalogos({ lee: leeDisco, reglas: ajustes, base: false, almacen }).activo(); guardaCambios('umbral', U.tablas, E.T, almacen); let p = await abreU(); assert.equal(proyecta(p).criaturas[id].captura.base, 5); assert.ok(p.cambiado); guardaCambios('umbral', U.tablas, U.tablas, almacen); assert.equal(leeCambios('umbral', almacen), null);
  almacen.setItem('umbral-fichas:umbral', JSON.stringify({ learnsets: { z: { id: 'z', creature_id: 'nadie' } } })); p = await abreU(); assert.ok(p.vale && p.nota && !p.cambiado);
});
