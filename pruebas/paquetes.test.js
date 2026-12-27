// Validador, cargador, importación, editor, recursos, escala e independencia del motor.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, existsSync } from 'node:fs';
import { valida, hayErrores } from '../contenido/validador.js';
import { Catalogos, POR_DEFECTO, revisa } from '../contenido/cargador.js';
import { TABLAS, vacias, escribeArchivo } from '../contenido/esquema.js';
import { importa, aUnJSON, aCSVs } from '../contenido/importar.js';
import { deCSV, aCSV } from '../contenido/csv.js';
import { aFichas, deFichas } from '../contenido/bestiario.js';
import { crearRecursos } from '../motor/recursos.js';
import { proyecta } from '../contenido/proyeccion.js';
import { crearMotor } from '../motor/motor.js';
import { abre, abreLegado, montar, legado, leeDisco, ajustes } from './util.js';
const R = new URL('../', import.meta.url), copia = p => structuredClone({ manifest: p.manifest, juego: p.juego, tablas: p.tablas }), U = await abre('umbral'), X = await abre('ejemplo'), V = await abreLegado();
const memoria = (o = {}) => ({ getItem: k => o[k] ?? null, setItem: (k, v) => { o[k] = v; }, removeItem: k => { delete o[k]; } });

test('los paquetes de la carpeta son correctos y el índice los nombra a todos', async () => {
  const D = readdirSync(new URL('paquetes/', R), { withFileTypes: true }).filter(d => d.isDirectory() && existsSync(new URL(`paquetes/${d.name}/manifest.json`, R))).map(d => d.name).sort(); assert.deepEqual((await leeDisco('paquetes/indice.json')).paquetes, D);
  for (const id of D) assert.deepEqual((await abre(id)).avisos.filter(a => a.nivel === 'error'), []);
});
test('los dibujos de Umbral existen', () => { for (const a of U.tablas.assets) if (a.path) assert.ok(existsSync(new URL(a.path.startsWith('/') ? a.path.slice(1) : 'paquetes/umbral/' + a.path, R)), a.path); });
const rotos = {
  'ID duplicado': [t => t.moves.push({ ...t.moves[0] }), /duplicado/], 'clave foránea rota': [t => { t.learnsets[0].move_id = 'nada'; }, /no existe en moves/], 'tipo que no existe': [t => { t.creature_types[0].type_id = 'nada'; }, /no existe en types/],
  'relación repetida': [t => t.creature_types.push({ ...t.creature_types[0], id: 'otro' }), /repetida/], 'dato de otro tipo': [t => { t.moves[1].power = 'mucho'; }, /un número/], 'valor fuera de la lista': [t => { t.moves[1].category = 'magico'; }, /tiene que ser physical/], 'precisión imposible': [t => { t.moves[1].accuracy = 140; }, /entre 1 y 100/],
  'efecto desconocido': [t => { t.move_effects[0].effect = 'explota'; }, /desconocido/], 'estado que no existe': [t => { t.move_effects.find(e => e.params?.status === 'sueno').params.status = 'nada'; }, /no existe/], 'condición mal escrita': [t => { t.move_effects[0].conditions = { 'self.colorr': 1 }; }, /./],
  'evolución en círculo': [t => { t.evolutions.push({ id: 'v', from_creature_id: 'gran_cubo', to_creature_id: 'cubo' }); t.evolution_conditions.push({ id: 'v1', evolution_id: 'v', kind: 'level', value: 9 }); }, /da la vuelta/], 'evolución sin condición': [t => { t.evolution_conditions = []; }, /ninguna condición/],
  'recurso con código': [t => { t.assets[1].path = 'javascript:alert(1)'; }, /ruta/], 'recursos en círculo': [t => { t.assets.push({ id: 'a1', role: 'main', path: 'a.png', fallback_asset_id: 'a2' }, { id: 'a2', role: 'main', path: 'b.png', fallback_asset_id: 'a1' }); }, /dan la vuelta/],
  'forma de otra criatura': [t => { t.creature_stats.find(s => s.form_id === 'cubo:abierto').creature_id = 'cono'; }, /no es de/], 'criatura sin estadísticas': [t => { t.creature_stats = t.creature_stats.filter(s => s.creature_id !== 'cono'); }, /estadísticas/], 'falta una tabla': [t => { delete t.moves; }, /Falta la tabla/], 'gancho desconocido': [t => { t.abilities[0].effects[0].hook = 'nada'; }, /Gancho/], 'versión sin declarar': [t => { t.learnsets[0].content_version = '9'; }, /content_versions/]
};
for (const [n, [rompe, dice]] of Object.entries(rotos)) test('el validador señala: ' + n, () => { const p = copia(X); rompe(p.tablas); const L = valida(p, { reglas: ajustes }).filter(a => a.nivel === 'error'); assert.ok(L.some(a => dice.test(a.texto)), JSON.stringify(L.slice(0, 3))); });
test('filas basura no rompen el validador', () => { for (const x of [null, 3, 'a', [], {}, { id: {} }]) for (const t of Object.keys(TABLAS)) { const p = copia(X); p.tablas[t].push(x); assert.ok(hayErrores(valida(p, { reglas: ajustes })), t + JSON.stringify(x)); } });
test('game.json que nombra a quien no está', () => { const p = copia(U); p.juego.starters.push('nadie'); p.avisos = []; assert.ok(revisa(p, ajustes).some(a => a.nivel === 'error' && /nadie/.test(a.texto))); });

test('cargador: detecta, activa el elegido y su versión', async () => {
  const C = new Catalogos({ lee: leeDisco, reglas: ajustes, base: false, almacen: memoria() }); assert.deepEqual((await C.detecta()).map(p => p.id), ['ejemplo', 'umbral']); assert.equal((await C.activo()).id, POR_DEFECTO);
  C.elige('ejemplo', '2.0'); const a = await C.activo(); assert.equal(a.id, 'ejemplo'); assert.equal(a.version, '2.0'); assert.equal(a.aviso, null); C.elige(POR_DEFECTO); assert.equal((await C.activo()).id, POR_DEFECTO);
});
test('cargador: un paquete roto, borrado o ilegible vuelve a Umbral y lo dice', async () => {
  const con = async (lee, id) => { const C = new Catalogos({ lee, reglas: ajustes, base: false, almacen: memoria() }); C.elige(id); return C.activo(); };
  let a = await con(leeDisco, 'borrado'); assert.equal(a.id, POR_DEFECTO); assert.match(a.aviso, /ya no está/);
  a = await con(async f => f === 'paquetes/ejemplo/moves.json' ? null : leeDisco(f), 'ejemplo'); assert.equal(a.id, POR_DEFECTO); assert.match(a.aviso, /errores/);
  a = await con(async f => { if (f === 'paquetes/ejemplo/moves.json') throw new Error('no es un JSON válido'); return leeDisco(f); }, 'ejemplo'); assert.equal(a.id, POR_DEFECTO);
  await assert.rejects(con(async f => f === 'paquetes/umbral/moves.json' ? null : leeDisco(f), POR_DEFECTO), /errores/);
});
const limpio = F => JSON.parse(JSON.stringify(F)); // sin las columnas undefined
test('ida y vuelta por JSON y por CSV, sin perder ni un dato', () => {
  for (const P of [U, X]) for (const L of [[['paquete.json', aUnJSON(P)]], aCSVs(P)]) { const q = importa(L.map(([nombre, texto]) => ({ nombre, texto }))); assert.deepEqual(q.avisos, []); assert.deepEqual(limpio(q.manifest), limpio(P.manifest)); assert.deepEqual(q.juego, P.juego); for (const t of Object.keys(TABLAS)) assert.deepEqual(limpio(q.tablas[t]), limpio(P.tablas[t]), t); }
});
test('CSV de Excel en español: punto y coma, coma decimal, comillas y saltos', () => {
  assert.deepEqual(deCSV('move_effects', '\ufeffid;move_id;order;effect;chance;params\r\na;b;1;damage;0,5;"{""hits"":2}"\r\n'), [{ id: 'a', move_id: 'b', order: 1, effect: 'damage', chance: .5, params: { hits: 2 } }]); const raro = [{ id: 'x', name: 'a "b"; c,\nd', effects: [{ hook: 'survive_ko' }] }]; assert.deepEqual(deCSV('abilities', aCSV('abilities', raro)), raro); assert.throws(() => deCSV('moves', 'name\nx'), /"id"/);
});
test('importar avisa de lo que no sirve', () => { const f = (nombre, texto) => importa([{ nombre, texto }]).avisos[0].texto; assert.match(f('fotos.csv', 'id\n1'), /ninguna tabla/); assert.match(f('a.json', '{'), /JSON válido/); assert.match(f('a.json', '{}'), /no es un archivo/); assert.match(f('a.txt', ''), /solo se admiten/); const d = importa([{ nombre: 'types.csv', texto: 'id,name\na,A' }, { nombre: 'types.json', texto: '{"types":[]}' }]); assert.ok(d.avisos.some(a => /más de un archivo/.test(a.texto))); });

test('el editor lee las mismas 151 fichas que antes y guardar sin cambios no cambia nada', () => {
  const B = aFichas(V.tablas), L = legado('bestiario.json'); assert.equal(B.length, L.length); for (const [i, a] of L.entries()) for (const k of ['id', 'clave', 'estado', 'nombre', 'tipos', 'rareza', 'aprende', 'habilidades', 'evolucion']) if (a[k] !== undefined) assert.deepEqual(B[i][k], a[k], `${a.clave}.${k}`);
  for (const P of [U, V, X]) { const T = deFichas(P.tablas, aFichas(P.tablas)); for (const t of Object.keys(TABLAS)) assert.equal(T[t].length, P.tablas[t].length, `${P.manifest.id} ${t}`); assert.ok(!hayErrores(revisa({ manifest: P.manifest, juego: P.juego, tablas: T }, ajustes))); if (P !== X) for (const a of ['creatures', 'abilities', 'learnsets', 'evolutions', 'assets']) assert.ok(escribeArchivo(a, T) === readFileSync(new URL(`${P === U ? 'paquetes/umbral' : 'pruebas/legado/catalogo'}/${a}.json`, R), 'utf8'), `${a}.json queda igual, letra a letra`); }
});
test('rellenar un hueco con nombre nuevo da un paquete correcto', () => { const U = V, B = aFichas(U.tablas), b = B.find(q => q.estado === 'vacia'), de = B[0]; Object.assign(b, { ...structuredClone(de), id: b.id, clave: 'prueba_nueva', nombre: 'Prueba', evolucion: null, sprite: {} }); const T = deFichas(U.tablas, B), q = { manifest: U.manifest, juego: U.juego, tablas: T }; assert.deepEqual(revisa(q, ajustes).filter(a => a.nivel === 'error'), []); assert.equal(T.creatures.length, U.tablas.creatures.length); assert.equal(Object.keys(proyecta(q).criaturas).length, 39); });

test('recursos: la cadena de alternativas acaba en la silueta', () => {
  const r = crearRecursos(X.tablas.assets); assert.equal(r.resuelve('cubo', 'attack').path, 'sprites/cubo_ataque.png'); assert.equal(r.resuelve('cubo', 'idle', { variante: 'azul' }).id, 'cubo.idle.azul'); assert.equal(r.resuelve('cubo', 'idle', { variante: 'no_hay' }).id, 'cubo.idle'); assert.equal(r.resuelve('esfera', 'idle').id, 'esfera.main'); assert.equal(r.resuelve('cono', 'idle').id, 'placeholder'); assert.equal(r.resuelve('cono', 'attack'), null); assert.equal(r.resuelve('gran_cubo:abierto', 'idle', { especie: 'gran_cubo' }).id, 'placeholder');
});
test('ningún archivo del motor ni del juego nombra una criatura, un movimiento o una habilidad de los catálogos', () => {
  const de = f => [...new Set([U, X].flatMap(P => f(P.tablas)))].filter(i => i?.length > 3), propios = de(T => [...T.creatures.filter(c => c.status !== 'draft').flatMap(c => [c.id, c.name]), ...T.abilities.map(a => a.id)]), movs = de(T => T.moves.map(m => m.id)), malos = [];
  // Algunos movimientos se llaman como un sonido o como una forma de animación (golpe, tormenta): fuera del motor solo cuentan si se comparan o se buscan como movimiento
  for (const d of ['motor', 'contenido', 'combate', 'criaturas', 'nucleo', 'refugio', 'roguelike', 'interfaz', 'catalogos', 'editor']) for (const f of readdirSync(new URL(d + '/', R))) if (f.endsWith('.js')) {
    const t = readFileSync(new URL(`${d}/${f}`, R), 'utf8').replace(/^\s*\/\/.*$/gm, ''), mira = (L, re) => { for (const i of L) if (re(i).test(t)) malos.push(`${d}/${f}: ${i}`); };
    mira(propios, i => new RegExp(`['"\`.]${i}['"\`]`)); mira(movs, i => d === 'motor' ? new RegExp(`['"]${i}['"]|ataques\\.${i}\\b`) : new RegExp(`(ataques?(\\.|\\[')|\\b(id|ataque|ultimo) [!=]== '|includes\\(')${i}\\b`));
  }
  assert.deepEqual(malos, []);
});
test('escala: 3.000 criaturas, 5.000 movimientos y 60.000 aprendizajes', () => {
  const T = vacias(), n = 3000, m = 5000, ty = Array.from({ length: 30 }, (_, i) => 't' + i); T.types = ty.map(id => ({ id, name: id, color: '#888888' })); for (const a of ty) for (const b of ty.slice(0, 10)) T.type_effectiveness.push({ id: a + b, attacking_type_id: a, defending_type_id: b, multiplier: 2 });
  for (let i = 0; i < m; i++) { T.moves.push({ id: 'm' + i, name: 'M' + i, type_id: ty[i % 30], category: 'physical', power: 10 + i % 40, target: 'opponent', charge_cost: i ? 1 : 0 }); T.move_effects.push({ id: `m${i}.1`, move_id: 'm' + i, order: 1, effect: 'damage' }); }
  for (let i = 0; i < 400; i++) T.abilities.push({ id: 'h' + i, name: 'H' + i, effects: [{ hook: 'speed', multiply: 1.1 }] });
  for (let i = 0; i < n; i++) { const c = 'c' + i; T.creatures.push({ id: c, number: i + 1, name: 'C' + i, basic_type_id: ty[i % 30] }); T.creature_stats.push({ id: c + 's', creature_id: c, hp: 90, attack: 15, defense: 15, sp_attack: 15, sp_defense: 15, speed: 10 }); for (const k of [0, 1, 2]) { T.creature_types.push({ id: c + 't' + k, creature_id: c, type_id: ty[(i + k) % 30], slot: k + 1 }); T.creature_abilities.push({ id: c + 'h' + k, creature_id: c, ability_id: 'h' + (i + k) % 400 }); } for (let k = 0; k < 20; k++) T.learnsets.push({ id: `${c}m${k}`, creature_id: c, move_id: 'm' + (i * 7 + k) % m, acquisition_method: 'level_up', acquisition_level: k + 1 }); if (i % 3 !== 2) { T.evolutions.push({ id: c + 'e', from_creature_id: c, to_creature_id: 'c' + (i + 1) }); T.evolution_conditions.push({ id: c + 'el', evolution_id: c + 'e', kind: 'level', value: 9 }); } }
  const p = { manifest: { id: 'grande', name: 'Grande', version: '1', schema_version: 1, basic_move: 'm0' }, juego: null, tablas: T, avisos: [] }, t0 = performance.now(); assert.deepEqual(revisa(p, ajustes), []); const t1 = performance.now(), D = montar(p), t2 = performance.now(); const M = crearMotor(D), c = M.entrar(M.crear('c2999', 5)); assert.equal(c.tipos.length, 3); assert.equal(Object.keys(D.criaturas).length, n);
  console.log(`# validar ${Math.round(t1 - t0)} ms, montar ${Math.round(t2 - t1)} ms`); assert.ok(t2 - t0 < 8000);
});
