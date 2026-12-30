// Genera las criaturas del juego base: 1025 especies y, detrás, un hueco por cada forma alternativa. Las 251 primeras salen de base-151.json y base-251.json, con nombre, características y movimientos propios;
// las demás son genéricas ("Bicho 252" a "Bicho 1025") y con la misma semilla sale siempre lo mismo.
// Escribe creatures.json, learnsets.json, evolutions.json, game.json, assets.json (solo las animaciones y el marcador) y la parte de abilities.json
// que dice qué habilidad tiene cada una. No toca movimientos, tipos, habilidades, naturalezas ni objetos.
// Las formas alternativas (formas-base.json) van del número 10001 en adelante: son copias de su especie, sin dibujo, que no salen en la partida (appears: never)
// hasta que un mod las rellena. Añadir números al final no cambia los anteriores.
// Uso: node herramientas/generar-base.mjs [cuántas] [semilla]
import { readFileSync, writeFileSync } from 'node:fs';
import { vacias, escribeArchivo, tablasDe } from '../contenido/esquema.js';
const N = +(process.argv[2] ?? 1025), S = +(process.argv[3] ?? 2026), B = new URL('../paquetes/umbral/', import.meta.url), L = f => JSON.parse(readFileSync(new URL(f + '.json', B), 'utf8'));
const rnd = (s => () => { s = s + 0x6d2b79f5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; })(S);
const ent = (a, b) => a + Math.floor(rnd() * (b - a + 1)), uno = A => A[Math.floor(rnd() * A.length)];
export const idDe = n => 'bicho_' + String(n).padStart(3, '0');
const M = L('moves'), T = L('types').types.map(t => t.id), H = L('abilities').abilities, R = L('assets').assets, X = vacias(), F = JSON.parse(readFileSync(new URL('base-151.json', import.meta.url), 'utf8')), F2 = JSON.parse(readFileSync(new URL('base-251.json', import.meta.url), 'utf8'));

// Estadísticas dentro de lo que ya usaba el juego. Se reparten en puestos para que ninguna salga claramente mejor que otra
const RANGO = { hp: [72, 113], attack: [14, 30], defense: [14, 22], sp_attack: [10, 27], sp_defense: [14, 21], speed: [4, 20] }, RANGO_JEFE = { hp: [94, 94], attack: [17, 20], defense: [16, 18], sp_attack: [18, 20], sp_defense: [16, 18], speed: [7, 15] };
const cifras = G => { const K = Object.keys(G), p = K.map(() => rnd()), m = p.reduce((s, v) => s + v, 0) / K.length; return Object.fromEntries(K.map((k, i) => { const v = Math.max(0, Math.min(1, p[i] - m + .5)); return [k, Math.round(G[k][0] + v * (G[k][1] - G[k][0]))]; })); };
const hace = id => M.move_effects.some(e => e.move_id === id && e.effect === 'damage'), barato = m => Number.isInteger(m.charge_cost) && m.charge_cost <= 1, BASICO = L('manifest').basic_move, SUYOS = new Set(F.movimientos), LISTA = M.moves.filter(m => m.id !== BASICO && m.type_id && !SUYOS.has(m.id));
const JEFES = [149, 150, 151].filter(n => n <= N), INICIALES = [1, 4, 7], LUEGO = { mundo_2: [152, 155, 158] }, vuelan = new Set(['volador', 'fantasma']);
for (let n = 1; n <= N; n++) {
  // Cada tipo sale como principal las mismas veces, y una de cada dos tiene un segundo
  const id = idDe(n), jefe = JEFES.includes(n), t1 = T[(n - 1) % T.length], t2 = rnd() < .5 ? uno(T.filter(t => t !== t1)) : null, rarity = jefe ? 'jefe' : INICIALES.includes(n) ? 'inicial' : n % 5 === 0 ? 'rara' : 'comun';
  X.creatures.push({ id, number: n, name: 'Bicho ' + n, description: `Ficha genérica número ${n}`, rarity, basic_type_id: t1, ...(vuelan.has(t1) ? { floats: true } : {}), ...(n % 40 === 0 ? { traits: ['reveals_map'] } : {}) });
  X.creature_stats.push({ id: id + '.stats', creature_id: id, ...cifras(jefe ? RANGO_JEFE : RANGO) });
  [t1, t2].forEach((t, i) => t && X.creature_types.push({ id: `${id}.${t}`, creature_id: id, type_id: t, slot: i + 1 }));
  const h = uno(H).id; X.creature_abilities.push({ id: `${id}.${h}`, creature_id: id, ability_id: h, slot: 'natural' });
  // Siete movimientos: el primero pega, es de su tipo y es barato; el resto, de sus tipos o de cualquiera. Cuatro se aprenden solos y tres se compran con caramelos
  const suyos = [], pon = A => { const m = uno(A.filter(q => !suyos.includes(q))); if (m) suyos.push(m); }, de = LISTA.filter(m => m.type_id === t1 || m.type_id === t2);
  pon(LISTA.filter(m => m.type_id === t1 && hace(m.id) && barato(m))); if (!suyos.length) pon(LISTA.filter(m => hace(m.id) && barato(m))); pon(de.filter(m => !suyos.includes(m)).length ? de : LISTA); while (suyos.length < 7) pon(rnd() < .5 && de.some(m => !suyos.includes(m)) ? de : LISTA);
  suyos.forEach((m, i) => X.learnsets.push({ id: `${id}.${m.id}${i < 4 ? '' : '.unlock'}`, creature_id: id, move_id: m.id, ...(i < 4 ? { acquisition_method: 'level_up', acquisition_level: [1, 1, 2, 3][i] } : { acquisition_method: 'species_unlock', acquisition_level: [4, 5, 6][i - 4], additional_conditions: { points: [2, 5, 9][i - 4] } }) }));
}
// Las 251 primeras: su ficha sustituye a la genérica. Se hace al final para no mover el sorteo de las demás
for (const f of [...F.criaturas, ...F2.criaturas].filter(f => f.n <= N)) {
  const id = idDe(f.n), cambia = (t, L) => { const i = X[t].findIndex(r => r.creature_id === id), n = X[t].filter(r => r.creature_id === id).length; X[t].splice(i, n, ...L.map(r => ({ creature_id: id, ...r }))); }, c = X.creatures[f.n - 1], K = Object.keys(RANGO);
  X.creatures[f.n - 1] = { id, number: f.n, name: f.nombre, description: f.texto, rarity: f.rareza, basic_type_id: f.golpe, ...(f.flota ? { floats: true } : {}), ...(c.traits ? { traits: c.traits } : {}) };
  cambia('creature_stats', [{ id: id + '.stats', ...Object.fromEntries(K.map((k, i) => [k, f.cifras[i]])) }]); cambia('creature_types', f.tipos.map((type_id, i) => ({ id: `${id}.${type_id}`, type_id, slot: i + 1 })));
  cambia('creature_abilities', [...f.natural.map(h => ({ id: `${id}.${h}`, ability_id: h, slot: 'natural' })), ...f.compraHab.map(([h, points]) => ({ id: `${id}.${h}.unlock`, ability_id: h, slot: 'unlock', points }))]);
  cambia('learnsets', [...f.nivel.map(([m, n]) => ({ id: `${id}.${m}`, move_id: m, acquisition_method: 'level_up', acquisition_level: n })), ...f.compra.map(([m, n, points]) => ({ id: `${id}.${m}.unlock`, move_id: m, acquisition_method: 'species_unlock', acquisition_level: n, additional_conditions: { points } })), ...f.puede.map(m => ({ id: `${id}.${m}.puede`, move_id: m, acquisition_method: 'learnable' }))]);
  for (const a of [...(f.evoluciona ?? []), ...(F2.siguen[f.n] ?? [])].filter(a => a <= N)) { const v = `${id}.${idDe(a)}`, pide = F.evoluciones[`${f.n}>${a}`], kind = typeof pide === 'number' ? 'level' : 'item'; X.evolutions.push({ id: v, from_creature_id: id, to_creature_id: idDe(a) }); X.evolution_conditions.push({ id: `${v}.${kind}`, evolution_id: v, kind, value: pide }); const hora = F2.fases[`${f.n}>${a}`]; if (hora) X.evolution_conditions.push({ id: `${v}.phase`, evolution_id: v, kind: 'phase', value: hora }); }
}
// Un hueco por forma alternativa: la especie de la que es forma cada número, desde el primero
const FO = JSON.parse(readFileSync(new URL('formas-base.json', import.meta.url), 'utf8')), van = {};
FO.especies.forEach((n, i) => {
  if (n > N) return; const de = idDe(n), id = idDe(FO.primera + i), c = X.creatures[n - 1], k = van[n] = (van[n] ?? 0) + 1;
  X.creatures.push({ id, number: FO.primera + i, name: `${c.name}, forma ${k}`, description: `Forma alternativa del número ${n}`, rarity: c.rarity === 'jefe' ? 'jefe' : 'comun', basic_type_id: c.basic_type_id, ...(c.floats ? { floats: true } : {}), variant_of: de, appears: 'never' });
  for (const t of ['creature_stats', 'creature_types', 'creature_abilities', 'learnsets']) X[t].push(...X[t].filter(r => r.creature_id === de).map(r => ({ ...r, id: r.id.replace(de, id), creature_id: id })));
});
X.abilities = H; X.assets = R.filter(a => ['placeholder', 'move_animation'].includes(a.role) && !SUYOS.has(a.move_id)); X.assets.push(...Object.entries(F.animaciones).map(([m, meta]) => ({ id: 'move.' + m, role: 'move_animation', move_id: m, meta })));
if (N >= 150) X.assets.unshift({ id: 'bicho_150.idle', role: 'idle', creature_id: idDe(150), path: '/criaturas/sprites/150.gif', meta: { pies: 184, alto: 182, ancho: 176, cara: [84, 46], aura: '#6ff0d0' } }), X.assets.push(...[['attack', [0, 1]], ['hurt', [2, 3]]].map(([role, frames]) => ({ id: 'bicho_150.' + role, role, creature_id: idDe(150), path: '/criaturas/sprites/150_accion.gif', frames })));
for (const a of ['creatures', 'learnsets', 'abilities', 'evolutions', 'assets']) writeFileSync(new URL(a + '.json', B), escribeArchivo(a, Object.fromEntries(tablasDe(a).map(t => [t, X[t]]))));
// Tu segunda criatura nunca llega ya evolucionada: las evoluciones se consiguen jugando
const crecidas = new Set(X.evolutions.map(e => e.to_creature_id));
const ini = INICIALES.map(idDe), todos = Array.from({ length: Math.min(N, 151) }, (_, i) => i + 1).filter(n => !JEFES.includes(n) && !INICIALES.includes(n)), tanda = (a, k) => todos.filter(n => n % k === a % k).map(idDe).filter(id => !crecidas.has(id));
// Equipo de cada rival: las criaturas de las 151 que tengan alguno de sus tipos
const TEMAS = { ascuas: ['fuego'], escarcha: ['hielo', 'agua'], bobina: ['electrico', 'acero'], peste: ['veneno'], asta: ['acero', 'roca'], seta: ['planta', 'bicho'], velo: ['siniestro', 'volador'], veta: ['roca', 'tierra'], corsaria: ['agua', 'volador'], bufon: ['hada', 'normal'], orbita: ['psiquico'], lobo: ['normal'], marea: ['agua'], ronin: ['lucha', 'tierra'], alba: ['dragon', 'fuego'], cuervo: ['fantasma', 'volador'] };
// Los de la segunda región llevan las suyas, de la 152 a la 251
const TEMAS_2 = { akari_monje: ['normal', 'psiquico'], akari_miko: ['hada', 'psiquico', 'fantasma'], akari_samurai: ['acero', 'lucha', 'siniestro'], akari_pescadora: ['agua'], akari_buhonero: ['normal', 'electrico'], akari_ninja: ['siniestro', 'veneno', 'bicho'], akari_anciano: ['planta', 'tierra', 'roca'], akari_domador: ['dragon', 'fuego', 'volador', 'hielo'] }, dos = F2.criaturas.filter(f => f.n <= N && f.rareza === 'comun').map(f => idDe(f.n));
const de = (L, M = todos.map(idDe)) => M.filter(id => X.creature_types.some(t => t.creature_id === id && L.includes(t.type_id)));
const juego = {
  note: 'Quién sale en la partida. Lo que falte se deduce de las criaturas del catálogo.', starters: ini, default_starters: ini.slice(0, 2), later_starters: Object.fromEntries(Object.entries(LUEGO).map(([m, L]) => [m, L.filter(n => n <= N).map(idDe)])), title_creature: ini[0],
  first_encounters: Object.fromEntries(ini.map((i, k) => [i, tanda(k, 3)])), bosses: Object.fromEntries(JEFES.map((n, k) => [idDe(n), { multVida: 2.5 + k * .3, escolta: [idDe(20 + k * 7), idDe(23 + k * 7)] }])),
  trainers: Object.fromEntries([...Object.entries(TEMAS).map(([t, L]) => [t, de(L)]), ...Object.entries(TEMAS_2).map(([t, L]) => [t, de(L, dos)])]), starting_items: ['unguento', 'unguento', 'mecha'], rival_growth: { life: .2, attack: .08 }, evolution_levels: F.evoluciones
};
writeFileSync(new URL('game.json', B), '{\n' + Object.entries(juego).map(([k, v]) => `  ${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(',\n') + '\n}\n');
console.log(`${X.creatures.length} criaturas, ${X.learnsets.length} movimientos aprendidos`);
