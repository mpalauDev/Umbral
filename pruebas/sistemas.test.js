// Un mod puede cambiar los sistemas de la partida (contenido/sistemas.js) y las palabras del juego (contenido/glosario.js)
import test from 'node:test';
import assert from 'node:assert/strict';
import { J } from './util.js';
import { SISTEMAS, DE_CODIGO, NOMBRES, fundeSistema, aplicaSistemas, cambiado, iconosDe } from '../contenido/sistemas.js';
import { creaGlosario, leeGlosario } from '../contenido/glosario.js';
import { leeMod, soloCambios } from '../contenido/mods.js';
import { equipoDe } from '../roguelike/lideres.js';
const S = Object.fromEntries(Object.entries(SISTEMAS).map(([k, r]) => [k, J(r + '.json')])), con = (n, m) => { const A = []; return { v: fundeSistema(n, S[n], m, t => A.push(t)), A }; };
const fuente = o => ({ nombre: 'x', rutas: Object.keys(o), pesa: r => o[r].length, lee: async r => new TextEncoder().encode(o[r]), url: r => r });
const MAN = JSON.stringify({ id: 'x', name: 'X', version: '1.0.0', schema_version: 1, game: false });

test('todos los sistemas existen y son un grupo', () => { for (const [k, v] of Object.entries(S)) assert.ok(v && !Array.isArray(v), k); assert.equal(NOMBRES.length, Object.keys(SISTEMAS).length + Object.keys(DE_CODIGO).length); });
test('un mod cambia una fila campo a campo y no toca las demás ni la base', () => {
  const antes = JSON.stringify(S.dones), { v, A } = con('dones', { lista: [{ id: 'tabla', nombre: 'Balsa' }] }), q = v.lista.find(d => d.id === 'tabla'), o = S.dones.lista.find(d => d.id === 'tabla');
  assert.deepEqual(A, []); assert.deepEqual(q, { ...o, nombre: 'Balsa' }); assert.equal(v.lista.length, S.dones.lista.length); assert.equal(JSON.stringify(S.dones), antes);
});
test('se añaden y se quitan filas donde se puede', () => {
  const f = { ...S.marcas.lista[0], id: 'nueva' }; assert.equal(con('marcas', { lista: [f] }).v.lista.at(-1).id, 'nueva'); assert.ok(!con('marcas', { lista: [{ id: S.marcas.lista[0].id, quita: true }] }).v.lista.some(q => q.id === S.marcas.lista[0].id));
  const p = con('plantas', { lista: [{ id: 'otra' }, { id: 'planta_1', quita: true }] }); assert.equal(p.v.lista.length, S.plantas.lista.length); assert.equal(p.A.length, 2); assert.match(con('marcas', { lista: [{ id: 'coja' }] }).A.join(), /le falta/);
});
test('lo que no vale se avisa y se queda como estaba', () => {
  const { v, A } = con('talentos', { nada: 1, ramas: 'no', lista: [{ id: S.talentos.lista[0].id, costes: 'gratis', nombre: 3, color: 'red' }] }); assert.deepEqual(v.lista[0].costes, S.talentos.lista[0].costes); assert.equal(v.lista[0].nombre, S.talentos.lista[0].nombre); assert.equal(v.nada, undefined); assert.deepEqual(v.ramas, S.talentos.ramas); assert.ok(A.length >= 4);
  assert.deepEqual(con('partida', JSON.parse('{"piso":{"heroe":{"corazones":1e999}},"__proto__":{"x":1}}')).v.piso, S.partida.piso); assert.equal({}.x, undefined);
});
test('los textos de un mod no pueden traer HTML', () => { const { v } = con('dones', { lista: [{ id: 'tabla', nombre: '<img src=x onerror="a">' }] }); assert.ok(!/[<>"]/.test(v.lista.find(d => d.id === 'tabla').nombre)); });
test('un sistema desconocido o roto no para a los demás', () => { const A = [], v = aplicaSistemas(S, [{ sistemas: { raro: {}, lazos: { variado: { valor: 20 } } }, avisa: t => A.push(t) }]); assert.equal(v.lazos.variado.valor, 20); assert.equal(v.lazos.variado.desde, S.lazos.variado.desde); assert.equal(A.length, 1); });
test('de un mod hecho con la plantilla solo cuenta lo que cambia', async () => {
  assert.equal(cambiado(S.talentos, S.talentos), undefined); const T = structuredClone(S.talentos); T.lista[2].nombre = 'Otro'; assert.deepEqual(cambiado(T, S.talentos), { lista: [{ id: T.lista[2].id, nombre: 'Otro' }] });
  const mv = J('paquetes/umbral/moves.json'), m2 = structuredClone(mv), k = mv.move_effects[0].move_id; m2.moves[1].name = 'Z'; m2.move_effects[0].chance = .5; const c = soloCambios('moves', m2, mv); assert.deepEqual(c.moves, [{ id: mv.moves[1].id, name: 'Z' }]); assert.equal(c.move_effects.length, mv.move_effects.filter(e => e.move_id === k).length); assert.equal(c.status_conditions.length, 0);
  const s = JSON.stringify(S.talentos), m = await leeMod(fuente({ 'manifest.json': MAN, 'sistemas/talentos.json': s, 'original/sistemas/talentos.json': s, 'sistemas/dones.json': '{"lista":[{"id":"tabla","nombre":"Balsa"}]}', 'glosario.json': '{"palabras":{"bola":"canica","ceniza":"ceniza"}}' }));
  assert.deepEqual(m.errores, []); assert.deepEqual(m.avisos, []); assert.deepEqual(Object.keys(m.sistemas), ['dones']); assert.deepEqual(m.glosario, { bola: 'canica' });
});
test('ningún mod cambia el nombre del juego', () => {
  const avisos = [], G = leeGlosario({ palabras: { Umbral: 'Otro', UMBRAL: 'OTRO', ' umbral ': 'otro', Umbrario: 'Cuaderno' } }, t => avisos.push(t)); assert.deepEqual(G, { Umbrario: 'Cuaderno' }); assert.equal(avisos.length, 3); assert.equal(creaGlosario(G)('Umbral, UMBRAL y Umbrario'), 'Umbral, UMBRAL y Cuaderno');
  assert.deepEqual(leeGlosario({ palabras: { Umbral: 'Umbral' } }, t => avisos.push(t)), {}); assert.equal(avisos.length, 3);
});
test('el glosario cambia palabras enteras, con sus mayúsculas, y una sola vez', () => {
  const f = creaGlosario({ bola: 'canica', 'el Umbrario': 'la libreta', Umbrario: 'libreta', ceniza: 'bola' }); assert.equal(f('Una bola, BOLA y Bola. Bolas no'), 'Una canica, CANICA y Canica. Bolas no'); assert.equal(f('Mira el Umbrario. El Umbrario. Umbrario'), 'Mira la libreta. La libreta. libreta'); assert.equal(f('ceniza'), 'bola'); assert.equal(f('umbrario'), 'umbrario');
  assert.equal(creaGlosario({}), null); const A = []; assert.deepEqual(leeGlosario({ palabras: { a: 'b', hola: 3, si: 'no' } }, t => A.push(t)), { si: 'no' }); assert.equal(A.length, 2);
});
test('un icono del mod llega a su fila, y el del sistema manda sobre el general', () => { const M = structuredClone({ talentos: S.talentos, dones: S.dones }), id = M.dones.lista[0].id, P = iconosDe(M, { [id]: 'a.png', ['dones_' + id]: 'b.png', ui_ceniza: 'c.png' }); assert.equal(P[M.dones.lista[0].icono], 'b.png'); assert.equal(P.ceniza, 'c.png'); });
test('la compañera de un líder va siempre la última y no se repite su familia', () => {
  const Q = Object.fromEntries(['a', 'b', 'c', 'd', 'a2'].map((k, i) => [k, { tipos: ['roca'], raiz: k[0], rareza: 'comun', n: i }])), t = { total: q => -q.n }, L = equipoDe({ tipo: 'roca', equipo: 3, companera: 'a' }, Q, { a: 1, b: 1, c: 1, d: 1, a2: 1 }, t, () => true, x => x); assert.equal(L.length, 3); assert.equal(L.at(-1), 'a'); assert.ok(!L.includes('a2'));
  assert.deepEqual(equipoDe({ tipo: 'roca', equipo: 1, companera: 'a' }, Q, { a: 1 }, t, () => true, x => x), ['a']);
});
test('una expresión igual a los dos lados se queda como está', () => {
  const f = creaGlosario(leeGlosario({ palabras: { bola: 'canica', bolas: 'bolas', 'Bola de fuego': 'Bola de fuego' } })); assert.equal(f('Bola de fuego: una bola, dos bolas'), 'Bola de fuego: una canica, dos bolas');
});

test('un campo opcional que ninguna fila lleva no avisa; uno mal escrito, sí', () => {
  const base = { lideres: { lista: [{ id: 'lider_1', equipo: 3 }] } }, dice = q => { const A = []; const v = fundeSistema('gimnasios', base, { lideres: { lista: [{ id: 'lider_1', ...q }] } }, a => A.push(a)); return [v.lideres.lista[0], A.length]; };
  assert.deepEqual(dice({ companera: 'bicho_095' }), [{ id: 'lider_1', equipo: 3, companera: 'bicho_095' }, 0]); assert.equal(dice({ companerra: 'bicho_095' })[1], 1);
});

test('un icono con el nombre del sistema vale también para una fila sin dibujo', () => {
  const S = { bazar: { lista: [{ id: 'cristal_agua', tipo: 'agua' }, { id: 'cristal_fuego' }] } }, P = iconosDe(S, { bazar_cristal_agua: 'a.png', cristal_fuego: 'f.png' });
  assert.deepEqual(P, { mod_bazar_cristal_agua: 'a.png' }); assert.equal(S.bazar.lista[0].icono, 'mod_bazar_cristal_agua'); assert.equal(S.bazar.lista[1].icono, undefined);
});
