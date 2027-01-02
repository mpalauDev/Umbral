// Mods: juntar, dibujos que faltan, mods que no valen, .zip peligrosos, partidas guardadas y escribir un mod desde el editor.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { deflateRawSync, crc32 } from 'node:zlib';
import { leeMod, aplicaMods, migra, delDibujo } from '../contenido/mods.js';
import { deMemoria, deZip, ordena } from '../contenido/mods-origen.js';
import { abreZip, malaRuta, TOPES } from '../contenido/zip.js';
import { archivosDe } from '../contenido/mods-escribe.js';
import { aFichas, deFichas } from '../contenido/bestiario.js';
import { proyecta } from '../contenido/proyeccion.js';
import { crearRecursos } from '../motor/recursos.js';
import { crearMotor } from '../motor/motor.js';
import { Progreso } from '../criaturas/progreso.js';
import { generarPiso, refuerzoEn } from '../roguelike/pisos.js';
import { censoDe, dentro, pesoComun } from '../roguelike/zonas.js';
import { abre, montar, ajustes, J } from './util.js';
const R = new URL('../', import.meta.url), U = await abre('umbral'), reglas = { ...ajustes, progreso: J('criaturas/progreso.json') }, by = t => new TextEncoder().encode(typeof t === 'string' ? t : JSON.stringify(t)), GIF = by('GIF89a...');
const mani = (id, x) => ({ id, name: 'Mod ' + id, version: '1.0.0', schema_version: 1, game: false, ...x });
const mod = (id, archivos = {}, x) => leeMod({ ...deMemoria({ nombre: id, archivos: Object.fromEntries(Object.entries({ 'manifest.json': mani(id, x), ...archivos }).map(([r, v]) => [r, v instanceof Uint8Array ? v : by(v)])) }), url: r => `/mods/${id}/${r}` });
const pon = (...M) => aplicaMods(U, M, reglas), criatura = (r, id) => proyecta(r.p).criaturas[id], dibujo = (r, id) => crearRecursos(r.p.tablas.assets).resuelve(id, 'idle')?.path;
const carpeta = c => { const A = {}, mira = d => { for (const f of readdirSync(new URL(c + d, R))) if (statSync(new URL(c + d + f, R)).isDirectory()) mira(d + f + '/'); else A[d + f] = new Uint8Array(readFileSync(new URL(c + d + f, R))); }; mira(''); return A; };
// Un .zip hecho a mano, para poder hacerlo mal
function zip(L) {
  const T = [], C = []; let en = 0; for (const { ruta, datos = by('x'), real, modo = 0, marcas = 0, metodo = 8 } of L) {
    const n = Buffer.from(ruta), q = metodo === 8 ? deflateRawSync(datos) : Buffer.from(datos), a = Buffer.alloc(30), c = Buffer.alloc(46), cr = crc32(datos), t = real ?? datos.length;
    a.writeUInt32LE(0x04034b50, 0); a.writeUInt16LE(metodo, 8); a.writeUInt32LE(cr, 14); a.writeUInt32LE(q.length, 18); a.writeUInt32LE(t, 22); a.writeUInt16LE(n.length, 26);
    c.writeUInt32LE(0x02014b50, 0); c.writeUInt16LE(3 << 8, 4); c.writeUInt16LE(marcas, 8); c.writeUInt16LE(metodo, 10); c.writeUInt32LE(cr, 16); c.writeUInt32LE(q.length, 20); c.writeUInt32LE(t, 24); c.writeUInt16LE(n.length, 28); c.writeUInt32LE(modo * 65536, 38); c.writeUInt32LE(en, 42); T.push(a, n, q); C.push(c, n); en += 30 + n.length + q.length;
  } const i = Buffer.concat(C), f = Buffer.alloc(22); f.writeUInt32LE(0x06054b50, 0); f.writeUInt16LE(L.length, 8); f.writeUInt16LE(L.length, 10); f.writeUInt32LE(i.length, 12); f.writeUInt32LE(en, 16); return new Uint8Array(Buffer.concat([...T, i, f]));
}

test('la base: 386 bichos con nombre propio y el resto genéricos, solo el jefe del laboratorio con dibujo, y todos empiezan con algún movimiento', () => {
  const C = U.tablas.creatures; const N = 1025, F = C.slice(N); assert.ok(C.slice(0, N).every((c, i) => c.number === i + 1 && (i < 386 ? !/^Bicho \d/.test(c.name) : c.name === `Bicho ${i + 1}`) && c.id === 'bicho_' + String(i + 1).padStart(3, '0'))); assert.equal(new Set(C.map(c => c.name)).size, C.length); assert.equal(F.length, 326); assert.ok(F.every((c, i) => c.number === 10001 + i && c.id === 'bicho_' + c.number && c.appears === 'never' && C.findIndex(q => q.id === c.variant_of) < N)); assert.equal(C[149].name, 'Noveno'); assert.deepEqual(readdirSync(new URL('criaturas/sprites/', R)).sort(), ['0.gif', '150.gif', '150_accion.gif']);
  const G = new Progreso({ ...montar(U), progreso: reglas.progreso }, {}); for (const c of C) { const n = G.ataques(c.id, 1).length; assert.ok(c.number <= 386 || c.number > 1025 ? n >= 2 && n <= 5 : n === 3 && G.ataques(c.id, 3).length === 5, c.id); }
});
test('juntar: el mod cambia lo que nombra y lo demás se queda', async () => {
  const B4 = U.tablas.creatures[3].name;
  const r = pon(await mod('a', { 'creatures.json': { creatures: [{ id: 'bicho_004', name: 'Cuarto' }, { id: 'nuevo', number: 20001, name: 'Nuevo', basic_type_id: 'agua' }], creature_stats: [{ creature_id: 'bicho_004', hp: 200, attack: 1, defense: 1, sp_attack: 1, sp_defense: 1, speed: 1 }, { creature_id: 'nuevo', hp: 9, attack: 9, defense: 9, sp_attack: 9, sp_defense: 9, speed: 9 }], creature_types: [{ creature_id: 'nuevo', type_id: 'agua' }] }, 'abilities.json': { creature_abilities: [{ creature_id: 'nuevo', ability_id: U.tablas.abilities[0].id }] }, 'learnsets.json': { learnsets: [{ creature_id: 'nuevo', move_id: U.tablas.moves[1].id, acquisition_method: 'level_up', acquisition_level: 1 }] } }));
  assert.deepEqual(r.mods.map(m => [m.vale, m.errores]), [[true, []]]); const c = criatura(r, 'bicho_004'), b = proyecta(U).criaturas.bicho_004; assert.equal(c.nombre, 'Cuarto'); assert.equal(c.vida, 200); assert.deepEqual(c.tipos, b.tipos); assert.deepEqual(c.aprende, b.aprende); assert.deepEqual(criatura(r, 'bicho_005'), proyecta(U).criaturas.bicho_005); assert.equal(criatura(r, 'nuevo').num, 20001); assert.equal(U.tablas.creatures[3].name, B4, 'la base no se toca');
});
test('formas alternativas: salen donde su especie, si la ficha lo dice', async () => {
  const id = 'bicho_10091', K = montar(U).captura, planta = { numeros: [1, 151] }, Q = async c => censoDe(proyecta(pon(await mod('a', { 'creatures.json': { creatures: [{ id, ...c }] } })).p).criaturas), pesa = (q, p = planta) => pesoComun(q[id], p, K);
  const b = censoDe(proyecta(U).criaturas), w = await Q({ appears: 'wild' }), r = await Q({ appears: 'rival' }), o = b[id].orden; assert.ok(o <= 151 && b[id].num === 10091);
  assert.deepEqual([pesa(b), dentro(b[id], planta)], [0, false], 'en el juego base no sale'); assert.ok(pesa(w) > 0); assert.equal(pesa(w, { numeros: [o + 1, 151] }), 0); assert.deepEqual([pesa(r), dentro(r[id], planta)], [0, true], 'solo la llevan los entrenadores');
  const L = Object.keys(b); assert.ok(L.indexOf(id) > L.indexOf('bicho_' + String(o).padStart(3, '0')) && L.indexOf(id) < L.indexOf('bicho_' + String(o + 1).padStart(3, '0')), 'va detrás de su especie');
  const m = pon(await mod('a', { 'creatures.json': { creatures: [{ id, variant_of: id }] } })); assert.match(m.mods[0].errores.join(), /variant_of/);
});
test('dos mods: manda el último, y el orden lo eliges tú', async () => {
  const n = t => ({ 'creatures.json': { creatures: [{ id: 'bicho_001', name: t }] }, 'sprites/1.gif': GIF }), a = await mod('a', n('A')), b = await mod('b', n('B')); assert.equal(criatura(pon(a, b), 'bicho_001').nombre, 'B'); assert.equal(criatura(pon(b, a), 'bicho_001').nombre, 'A'); assert.equal(dibujo(pon(a, b), 'bicho_001'), '/mods/b/sprites/1.gif');
  assert.deepEqual(ordena(['z', 'mis_fichas', 'b', 'a'], { orden: ['b'] }), ['b', 'a', 'z', 'mis_fichas']); assert.match(pon(a, a).mods[1].errores[0], /Ya hay otro mod/);
});
test('niveles de evolución: los antiguos de un mod se ponen al día, salvo que diga que son suyos', async () => {
  const evo = (value, x) => ({ 'evolutions.json': { ...x, evolutions: [{ id: 'e', from_creature_id: 'bicho_001', to_creature_id: 'bicho_002' }], evolution_conditions: [{ evolution_id: 'e', kind: typeof value === 'number' ? 'level' : 'item', value }] } });
  const nivel = r => r.p.tablas.evolution_conditions.filter(c => c.evolution_id === 'e').map(c => [c.kind, c.value]), sale = async (id, value, x) => { const r = pon(await mod(id, evo(value, x))); return [nivel(r), r.mods[0].avisos.length]; };
  assert.deepEqual(await sale('a', 5), [[['level', 16]], 1]); assert.deepEqual(await sale('a', 20), [[['level', 20]], 0]);
  assert.deepEqual(await sale('a', 'piedra_evolucion'), [[['level', 16]], 1]); assert.deepEqual(await sale('a', 'piedra_evolucion', { own_levels: true }), [[['item', 'piedra_evolucion']], 0]);
  assert.deepEqual(await sale('a', 5, { own_levels: true }), [[['level', 5]], 0]); assert.deepEqual(await sale('mis_fichas', 5), [[['level', 5]], 0]);
});
test('dos versiones del mismo mod: vale la más nueva, estén en el orden que estén', async () => {
  const v = (version, name) => mod('a', { 'creatures.json': { creatures: [{ id: 'bicho_001', name }] } }, { version }), a = await v('1.9.0', 'Viejo'), b = await v('1.10.0', 'Nuevo');
  for (const L of [[a, b], [b, a]]) { const r = pon(...L); assert.equal(criatura(r, 'bicho_001').nombre, 'Nuevo'); assert.deepEqual(r.mods.map(m => m.vale), L.map(m => m === b)); assert.match(r.mods.find(m => !m.vale).errores[0], /más nueva, la 1\.10\.0/); }
});
test('dibujos: por número, y sin dibujo sale el marcador', async () => {
  const r = pon(await mod('a', { 'sprites/7.gif': GIF, 'sprites/7_accion.gif': GIF, 'sprites/007.json': { pies: 60, escala: 1.5 }, 'sprites/5000.gif': GIF, 'iconos/unguento.png': GIF })); assert.equal(dibujo(r, 'bicho_007'), '/mods/a/sprites/7.gif'); assert.equal(dibujo(r, 'bicho_008'), '/criaturas/sprites/0.gif'); assert.equal(r.iconos.unguento, '/mods/a/iconos/unguento.png'); assert.match(r.mods[0].avisos.join(), /5000/);
  const R = crearRecursos(r.p.tablas.assets); assert.equal(R.resuelve('bicho_007', 'attack').path, '/mods/a/sprites/7_accion.gif'); assert.deepEqual(R.resuelve('bicho_007', 'idle').meta, { pies: 60, escala: 1.5 }); assert.equal(dibujo(pon(await mod('a', { 'sprites/7.gif': GIF }), await mod('b', { 'sprites/7.json': { none: true } })), 'bicho_007'), '/criaturas/sprites/0.gif');
  assert.equal(dibujo(pon(await mod('a', { 'sprites/0.gif': GIF })), 'bicho_009'), '/mods/a/sprites/0.gif'); assert.deepEqual(delDibujo({ pies: 'x', alto: 9, script: 'alert(1)' }), { alto: 9 });
});
const malos = {
  'sin manifest.json': [{ 'manifest.json': undefined }, /Falta manifest/], 'JSON roto': [{ 'creatures.json': by('{ "creatures": [ ,] }') }, /creatures\.json no se puede leer/], 'otra versión del formato': [{}, /schema_version/, { schema_version: 9 }], 'un catálogo entero': [{}, /"game" es true/, { game: true }], 'id con espacios': [{}, /minúsculas/, { id: 'Mi Mod' }],
  'tipo que no existe': [{ 'creatures.json': { creature_types: [{ creature_id: 'bicho_001', type_id: 'chicle' }] } }, /no existe en types/], 'movimiento que no existe': [{ 'learnsets.json': { learnsets: [{ creature_id: 'bicho_001', move_id: 'nada', acquisition_method: 'level_up', acquisition_level: 1 }] } }, /no existe en moves/], 'vida que no es un número': [{ 'creatures.json': { creature_stats: [{ creature_id: 'bicho_001', hp: 'mucha', attack: 1, defense: 1, sp_attack: 1, sp_defense: 1, speed: 1 }] } }, /número/], 'número ocupado': [{ 'creatures.json': { creatures: [{ id: 'otro', number: 5, name: 'Otro' }] } }, /lleva el número 5/], 'tabla que no es una lista': [{ 'creatures.json': { creatures: { id: 'x' } } }, /tiene que ser una lista/], 'ruta que sale de la carpeta': [{ '../fuera.json': {} }, /sale de la carpeta/]
};
for (const [n, [A, re, x]] of Object.entries(malos)) test(`mod que no vale: ${n}`, async () => {
  let m; if (n === 'sin manifest.json') m = await leeMod(deMemoria({ nombre: 'malo', archivos: { 'creatures.json': by('{}') } })); else m = await mod('malo', A, x); const bien = await mod('bien', { 'creatures.json': { creatures: [{ id: 'bicho_002', name: 'Dos' }] } }), r = pon(m, bien);
  assert.equal(r.mods[0].vale, false); assert.match(r.mods[0].errores.join('\n'), re); assert.equal(r.mods[1].vale, true, 'los demás se cargan'); assert.equal(criatura(r, 'bicho_002').nombre, 'Dos'); assert.equal(criatura(r, 'bicho_001').nombre, U.tablas.creatures[0].name);
});
test('solo datos: el código y los archivos raros se ignoran, y los textos no pueden meter HTML', async () => {
  const m = await mod('a', { 'truco.js': by('alert(1)'), 'pagina.html': by('<script>'), 'sprites/1.svg': by('<svg onload=alert(1)>'), 'creatures.json': { creatures: [{ id: 'bicho_001', name: '<img src=x onerror=alert(1)>' }] }, 'relics.json': { brasero: { nombre: '<b>x</b>' } } }), r = pon(m); assert.ok(r.mods[0].vale); assert.match(m.avisos[0], /truco\.js/); assert.deepEqual(m.sprites, {}); assert.doesNotMatch(criatura(r, 'bicho_001').nombre, /[<>]/); for (const o of Object.values(r.textos.relics)) assert.doesNotMatch(o.nombre, /[<>]/);
});
test('.zip: se lee como una carpeta, aunque venga dentro de otra', async () => {
  const m = await leeMod(await deZip('a.zip', zip([{ ruta: 'cosa/' , datos: by('') }, { ruta: 'cosa/manifest.json', datos: by(mani('a')) }, { ruta: 'cosa/creatures.json', datos: by({ creatures: [{ id: 'bicho_001', name: 'Zip' }] }), metodo: 0 }, { ruta: 'cosa/sprites/1.gif', datos: GIF }]))); assert.deepEqual(m.errores, []); assert.equal(criatura(pon(m), 'bicho_001').nombre, 'Zip'); assert.ok(m.sprites[1].gif);
});
test('.zip peligrosos: rutas que salen, enlaces, tamaños y mentiras', async () => {
  const no = async (L, re, T) => assert.rejects(async () => { const z = await abreZip(zip(L), T); for (const r of z.rutas) await z.lee(r); }, re);
  for (const ruta of ['../fuera.json', 'a/../../fuera.json', '/etc/algo.json', 'C:/algo.json', 'a\\..\\b.json']) { await no([{ ruta }], /La ruta/); assert.ok(malaRuta(ruta), ruta); } await no([{ ruta: 'a.json', modo: 0xa1ff }], /enlace/); await no([{ ruta: 'a.json', marcas: 1 }], /contraseña/); await no([{ ruta: 'a.json' }, { ruta: 'a.json' }], /dos veces/);
  await no([{ ruta: 'a.gif', datos: new Uint8Array(3e6), real: 1000 }], /más grande de lo que dice/); await no([{ ruta: 'a.gif', datos: new Uint8Array(9e6) }], /pesa más de 8 MB/); await no([{ ruta: 'a.json' }, { ruta: 'b.json' }], /máximo es 1/, { ...TOPES, archivos: 1 }); await no([{ ruta: 'a.gif', datos: new Uint8Array(900) }, { ruta: 'b.gif', datos: new Uint8Array(900) }], /Descomprimido/, { ...TOPES, total: 1000 }); await assert.rejects(() => abreZip(by('no soy un zip, de verdad que no')), /No es un \.zip/);
});
test('quitar un mod no rompe la partida: el progreso sigue en el número de cada criatura', async () => {
  const m = await mod('a', { 'creatures.json': { creatures: [{ id: 'extra', number: 20001, name: 'Extra', basic_type_id: 'agua' }], creature_stats: [{ creature_id: 'extra', hp: 9, attack: 9, defense: 9, sp_attack: 9, sp_defense: 9, speed: 9 }], creature_types: [{ creature_id: 'extra', type_id: 'agua' }] }, 'abilities.json': { creature_abilities: [{ creature_id: 'extra', ability_id: U.tablas.abilities[0].id }] }, 'learnsets.json': { learnsets: [{ creature_id: 'extra', move_id: U.tablas.moves[1].id, acquisition_method: 'level_up', acquisition_level: 1 }] } }, { former_ids: { viejo: 'bicho_001' } });
  const r = pon(m); assert.ok(r.mods[0].vale, r.mods[0].errores.join()); const meta = { seen: ['viejo', 'm_viejo', 'extra'], starters: ['viejo'], buy: ['viejo_inicial', 'vitrina'], especies: { viejo: { c: 5, gasto: 2 }, extra: { c: 9 } }, veces: { viejo: 2 } }; assert.ok(migra(meta, r.antiguos)); assert.ok(!migra(meta, r.antiguos), 'repetirla no hace nada');
  assert.deepEqual(meta.seen, ['bicho_001', 'm_bicho_001', 'extra']); assert.deepEqual(meta.starters, ['bicho_001']); assert.deepEqual(meta.buy, ['bicho_001_inicial', 'vitrina']); assert.equal(meta.especies.bicho_001.c, 5); assert.equal(meta.veces.bicho_001, 2);
  const G = new Progreso({ ...montar(U), progreso: reglas.progreso }, meta); assert.equal(G.caramelos('bicho_001'), 5); assert.equal(meta.especies.extra.c, 9, 'lo de la criatura que ya no está se guarda por si vuelve'); crearMotor({ ...montar(U) }).crear('bicho_001', 3);
});
test('un movimiento comprado que ahora es gratis devuelve sus caramelos', () => {
  const D = { ...montar(U), progreso: reglas.progreso }, a = D.criaturas.bicho_001.aprende.at(-1).ataque, meta = { especies: { bicho_001: { c: 1, gasto: 5 + 3, iv: { vida: 2 }, nodos: ['at_' + a], nat: [] } } }, G = new Progreso(D, meta); assert.equal(G.caramelos('bicho_001'), 6); assert.deepEqual(meta.especies.bicho_001.nodos, []); assert.equal(meta.especies.bicho_001.gasto, 3);
});
test('el mod de ejemplo y la plantilla son correctos', async () => {
  const lee = async c => leeMod({ ...deMemoria({ nombre: c, archivos: carpeta(`mods-ejemplo/${c}/`) }), url: r => `/mods/${c}/${r}` }), e = await lee('criaturas-de-umbral'), r = pon(e); assert.deepEqual([r.mods[0].vale, r.mods[0].errores, r.mods[0].avisos], [true, [], []]); assert.equal(Object.keys(e.sprites).length, 38); assert.equal(criatura(r, 'bicho_001').nombre, 'Brasilla'); assert.equal(r.antiguos.brasilla, 'bicho_001');
  const G = new Progreso({ ...montar(r.p), progreso: reglas.progreso }, {}); for (let i = 1; i <= 38; i++) { const c = 'bicho_' + String(i).padStart(3, '0'); if (r.p.tablas.creatures[i - 1].rarity !== 'jefe') assert.equal(G.ataques(c, 3).length, 5, c); }
  const t = pon(await lee('plantilla-vacia')); assert.deepEqual([t.mods[0].vale, t.mods[0].errores, t.mods[0].avisos], [true, [], []]);
});
test('editar fichas: solo se escribe lo que cambia, y al leerlo sale lo mismo', async () => {
  const igual = (a, b) => assert.deepEqual(JSON.parse(JSON.stringify(aFichas(a))), JSON.parse(JSON.stringify(aFichas(b)))), T = deFichas(U.tablas, aFichas(U.tablas)); assert.deepEqual(archivosDe(U.tablas, T), []);
  const B = aFichas(U.tablas), b = B[3], c = B[4]; b.nombre = 'Cuatro'; b.aprende.pop(); b.evolucion = { nivel: 7, a: 5 }; b.vuela = !b.vuela; c.habilidades = []; c.desbloquea.habilidades = []; const N = deFichas(U.tablas, B), L = archivosDe(U.tablas, N), S = L.reduce((s, q) => s + q[1].length, 0); assert.ok(S < 4000, `${S} letras`);
  const m = await mod('mio', Object.fromEntries(L.map(([a, t]) => [a, by(t)]))), r = pon(m); assert.deepEqual(r.mods[0].errores, []); igual(r.p.tablas, N);
  // Volver a editar encima, y deshacerlo todo
  const B2 = aFichas(r.p.tablas); B2[3].evolucion = null; const N2 = deFichas(r.p.tablas, B2), L2 = archivosDe(U.tablas, N2, m.json), m2 = await mod('mio', Object.fromEntries(Object.entries({ ...Object.fromEntries(Object.entries(m.json).map(([a, o]) => [a + '.json', by(o)])), ...Object.fromEntries(L2.map(([a, t]) => [a, by(t)])) }))); igual(pon(m2).p.tablas, N2); const L3 = archivosDe(U.tablas, T, m.json); for (const [, t] of L3) assert.deepEqual(Object.keys(JSON.parse(t)), ['schema_version']);
});
test('salas: más enemigos cuanto más cerca del jefe, y los atajos de rocas nunca hacen falta para llegar', () => {
  const E = J('roguelike/partida.json').partidaDemo.enemigos; assert.ok(E); const t = [[0, 0], [.5, 1], [.9, 2]]; assert.deepEqual([0, .4, .5, .95].map(k => refuerzoEn(t, k)), [0, 0, 1, 2]); let rocas = 0;
  for (let s = 1; s <= 80; s++) { const p = generarPiso({ semilla: s, criaturas: Array.from({ length: 12 }, (_, i) => 'c' + i) }); for (const q of p.salas) if (q.criaturas) { assert.equal(new Set(q.criaturas).size, q.criaturas.length); assert.equal(q.criaturas.length, 2); } const ve = new Set(['i']); for (let n = 0; n !== ve.size;) { n = ve.size; for (const e of p.enlaces) if (!e.barrera && !e.secreto && !e.atajo) { if (ve.has(e.a)) ve.add(e.b); else if (ve.has(e.b)) ve.add(e.a); } } assert.ok(ve.has(p.salas.find(q => q.tipo === 'jefe').id)); rocas += p.enlaces.filter(e => e.barrera === 'rocas').length; } assert.ok(rocas > 40, `${rocas} pasos con rocas en 80 pisos`);
});
test('los ejemplos de MODS.md se cargan tal como están escritos', async () => {
  const L = [...readFileSync(new URL('MODS.md', R), 'utf8').matchAll(/```json (\S+)\n([\s\S]*?)```/g)]; assert.ok(L.length > 9); const m = await leeMod(deMemoria({ nombre: 'doc', archivos: Object.fromEntries(L.map(([, a, t]) => [a, by(t)])) })), r = pon(m); assert.deepEqual([r.mods[0].errores, r.mods[0].avisos], [[], []]); assert.equal(criatura(r, 'bicho_004').nombre, 'Lumino'); assert.ok(proyecta(r.p).ataques.chispa_guia);
});
