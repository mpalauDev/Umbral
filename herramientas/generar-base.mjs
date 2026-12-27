// Genera las 1000 criaturas del juego base: "Bicho 1" a "Bicho 1000", con el Noveno en el 150. Con la misma semilla sale siempre lo mismo.
// Escribe creatures.json, learnsets.json, evolutions.json, game.json, assets.json (solo las animaciones y el marcador) y la parte de abilities.json
// que dice qué habilidad tiene cada una. No toca movimientos, tipos, habilidades, naturalezas ni objetos.
// Uso: node herramientas/generar-base.mjs [cuántas] [semilla]
import { readFileSync, writeFileSync } from 'node:fs';
import { vacias, escribeArchivo, tablasDe } from '../contenido/esquema.js';
const N = +(process.argv[2] ?? 1000), S = +(process.argv[3] ?? 2026), B = new URL('../paquetes/umbral/', import.meta.url), L = f => JSON.parse(readFileSync(new URL(f + '.json', B), 'utf8'));
const rnd = (s => () => { s = s + 0x6d2b79f5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; })(S);
const ent = (a, b) => a + Math.floor(rnd() * (b - a + 1)), uno = A => A[Math.floor(rnd() * A.length)];
export const idDe = n => 'bicho_' + String(n).padStart(3, '0');
const M = L('moves'), T = L('types').types.map(t => t.id), H = L('abilities').abilities, R = L('assets').assets, X = vacias();

// Estadísticas dentro de lo que ya usaba el juego. Se reparten en puestos para que ninguna salga claramente mejor que otra
const RANGO = { hp: [72, 113], attack: [14, 30], defense: [14, 22], sp_attack: [10, 27], sp_defense: [14, 21], speed: [4, 20] }, RANGO_JEFE = { hp: [94, 94], attack: [17, 20], defense: [16, 18], sp_attack: [18, 20], sp_defense: [16, 18], speed: [7, 15] };
const cifras = G => { const K = Object.keys(G), p = K.map(() => rnd()), m = p.reduce((s, v) => s + v, 0) / K.length; return Object.fromEntries(K.map((k, i) => { const v = Math.max(0, Math.min(1, p[i] - m + .5)); return [k, Math.round(G[k][0] + v * (G[k][1] - G[k][0]))]; })); };
const hace = id => M.move_effects.some(e => e.move_id === id && e.effect === 'damage'), barato = m => Number.isInteger(m.charge_cost) && m.charge_cost <= 1, BASICO = L('manifest').basic_move, LISTA = M.moves.filter(m => m.id !== BASICO && m.type_id);
const JEFES = [149, 150, 151].filter(n => n <= N), INICIALES = [1, 2, 3], vuelan = new Set(['volador', 'fantasma']);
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
// La única con ficha y dibujo propios: el jefe del laboratorio, al final del primer mundo. Se pone encima de la genérica para no mover el sorteo de las demás
if (N >= 150) {
  const id = idDe(150), cambia = (t, L) => { const i = X[t].findIndex(f => f.creature_id === id), n = X[t].filter(f => f.creature_id === id).length; X[t].splice(i, n, ...L.map(f => ({ id: `${id}.${f.type_id ?? f.ability_id ?? f.move_id}${f.additional_conditions ? '.unlock' : ''}`, creature_id: id, ...f }))); };
  Object.assign(X.creatures[149], { name: 'Noveno', basic_type_id: 'electrico', floats: true, description: 'Ocho luces distintas cosidas a un cuerpo de cristal. Las ocho primeras veces no salió bien' });
  cambia('creature_types', ['electrico', 'siniestro'].map((type_id, i) => ({ type_id, ...(i ? { slot: 2 } : {}) }))); cambia('creature_abilities', [{ ability_id: 'reserva' }]);
  cambia('learnsets', [...[['chispazo', 1], ['mirada_negra', 1], ['tanido', 2], ['eclipse', 3]].map(([move_id, n]) => ({ move_id, acquisition_method: 'level_up', acquisition_level: n })), ...[['astas_rayo', 4, 2], ['fractura', 5, 5], ['dentellada', 6, 9]].map(([move_id, n, points]) => ({ move_id, acquisition_method: 'species_unlock', acquisition_level: n, additional_conditions: { points } }))]);
}
X.abilities = H; X.assets = R.filter(a => ['placeholder', 'move_animation'].includes(a.role));
if (N >= 150) X.assets.unshift({ id: 'bicho_150.idle', role: 'idle', creature_id: idDe(150), path: '/criaturas/sprites/150.gif', meta: { pies: 184, alto: 182, ancho: 176, cara: [84, 46], aura: '#6ff0d0' } }), X.assets.push(...[['attack', [0, 1]], ['hurt', [2, 3]]].map(([role, frames]) => ({ id: 'bicho_150.' + role, role, creature_id: idDe(150), path: '/criaturas/sprites/150_accion.gif', frames })));
for (const a of ['creatures', 'learnsets', 'abilities', 'evolutions', 'assets']) writeFileSync(new URL(a + '.json', B), escribeArchivo(a, Object.fromEntries(tablasDe(a).map(t => [t, X[t]]))));
const ini = INICIALES.map(idDe), todos = Array.from({ length: Math.min(N, 151) }, (_, i) => i + 1).filter(n => !JEFES.includes(n)), tanda = (a, k) => todos.filter(n => n > 3 && n % k === a % k).map(idDe);
const juego = {
  note: 'Quién sale en la partida. Lo que falte se deduce de las criaturas del catálogo.', starters: ini, default_starters: ini.slice(0, 2), title_creature: ini[0],
  first_encounters: Object.fromEntries(ini.map((i, k) => [i, tanda(k, 3)])), bosses: Object.fromEntries(JEFES.map((n, k) => [idDe(n), { multVida: 2.5 + k * .3, escolta: [idDe(20 + k * 7), idDe(23 + k * 7)] }])),
  trainers: Object.fromEntries(['apagafaroles', 'saqueador', 'alquimista', 'campanero', 'picapedrero'].map((t, k) => [t, tanda(k, 12)])), starting_items: ['unguento', 'unguento']
}; juego.trainers.capitan = tanda(5, 4);
writeFileSync(new URL('game.json', B), '{\n' + Object.entries(juego).map(([k, v]) => `  ${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(',\n') + '\n}\n');
console.log(`${N} criaturas, ${X.learnsets.length} movimientos aprendidos`);
