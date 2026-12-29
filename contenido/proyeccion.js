// De tablas a los objetos con los que trabajan el motor y la interfaz (game.D). Aquí se unen las relaciones una sola vez, al cargar.
import { deVersion } from '../motor/aprendizaje.js';
import { caramelos, LUGARES, SALE } from './esquema.js';
import { porGancho } from '../motor/habilidades.js';
const STAT = { vida: 'hp', ataque: 'attack', defensa: 'defense', ataqueEsp: 'sp_attack', defensaEsp: 'sp_defense', velocidad: 'speed' };
const CATEGORIA = { physical: 'fisico', special: 'especial', status: 'estado' }, ALCANCE = { opponent: 'uno', all_opponents: 'area', random_opponent: 'azar', self: 'propio', all_allies: 'aliadas' };
// Los textos de un paquete acaban en HTML: se neutralizan aquí
const seguro = t => t === undefined || t === null ? t : String(t).replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
const agrupa = (filas, k) => { const m = new Map(); for (const r of filas) { const v = typeof k === 'function' ? k(r) : r[k]; if (m.has(v)) m.get(v).push(r); else m.set(v, [r]); } return m; };

// PP de un movimiento que no los dice: cuanto más pega, menos veces se puede usar
export const ppDeSerie = m => m.category === 'status' ? 20 : [[12, 30], [16, 20], [20, 15], [28, 10]].find(([p]) => (m.power ?? 14) <= p)?.[1] ?? 5;
function ataque(m, efectos, estados) {
  const E = efectos.map(e => { const p = e.phase ?? 'use'; return { ...e.params, effect: e.effect, phase: p, target: e.target ?? (p === 'hit' ? 'target' : ['self', 'all_allies'].includes(m.target) ? m.target : 'self'), chance: e.chance, conditions: e.conditions }; });
  const de = n => E.find(e => e.effect === n), danos = E.filter(e => e.effect === 'damage'), dano = danos[0], c = m.charge_cost ?? 0, num = v => v && typeof v === 'object' ? v.value : v, pone = E.filter(e => e.effect === 'apply_status').map(e => e.status), fase = f => E.filter(e => e.phase === f && e.effect !== 'damage');
  return {
    nombre: seguro(m.name), texto: seguro(m.description), tipo: m.type_id || 'propio', categoria: CATEGORIA[m.category], alcance: ALCANCE[m.target], prioridad: m.priority ?? 0,
    coste: c.all ? 'todo' : c, costeMin: c.min, conserva: c.keep, potencia: m.power ?? 0, precision: m.accuracy ?? null, pp: m.pp ?? null, ia: m.ai,
    efectos: E, fases: { use: fase('use'), hit: fase('hit'), after: fase('after') }, danos, dano, repite: danos.some(e => e.terms?.some(t => t.source === 'streak')), copia: !!de('copy_move'), contraataca: de('counter') ?? null, retraso: dano?.delay ?? 0,
    // Resumen para la interfaz
    golpes: dano?.hits, esquiva: !!de('dodge'), muroPct: num(de('shield')?.fraction), mod: de('shield')?.fraction?.mod, cura: num(de('heal')?.fraction), daCarga: de('gain_charge')?.amount, pone, provoca: pone.some(s => estados[s]?.redirects), anima: pone.map(s => estados[s]?.modifiers?.damage_dealt).find(Boolean) ?? null
  };
}
// Objetos de la mochila, con los nombres que usa roguelike/objetos.js. "held" son los efectos que hace mientras lo lleva una criatura
const DE = Object.fromEntries(Object.entries(STAT).map(([k, v]) => [v, k]));
function losObjetos(filas) {
  const equipo = {}, objetos = filas.map(o => {
    if (o.held?.length) equipo[o.id] = { ganchos: porGancho(o.id, o.held) };
    const d = { id: o.id, nombre: seguro(o.name), texto: seguro(o.description ?? ''), precio: o.price ?? 0, dibujo: o.icon, donde: { battle: 'combate', outside: 'fuera' }[o.where], todos: o.whole_team, vida: o.heal, vidaPct: o.heal_fraction, revive: o.revive, quita: o.cures, carga: o.charge, anima: o.cheers, nivel: o.levels, naturaleza: o.changes_nature, evoluciona: o.evolves, ensena: o.teaches, mapa: o.reveals_map, equipa: !!o.held?.length, rareza: o.held?.length ? o.rarity ?? 'raro' : undefined, pide: o.needs, pesos: Object.fromEntries(Object.entries(o.weights ?? {}).map(([k, p]) => [LUGARES[k] ?? k, p])) };
    for (const k of Object.keys(d)) if (d[k] === undefined || d[k] === false) delete d[k]; return d;
  });
  // Las bolas de captura no van en la mochila con los demás: se cuentan aparte (roguelike/bolas.js)
  const pesos = new Map(objetos.map(o => [o.id, o])), bolas = filas.filter(o => o.capture_power > 0 || o.capture_always).map(o => ({ ...pesos.get(o.id), potencia: o.capture_power ?? 1, segura: !!o.capture_always, desde: o.from_floor ?? 1, colores: o.colors ?? ['#c08a54', '#ffc04a', '#8a5634'] })).sort((a, b) => a.segura - b.segura || a.potencia - b.potencia), es = new Set(bolas.map(b => b.id));
  return { objetos: objetos.filter(o => !es.has(o.id)), equipo, bolas };
}
// Tablas -> piezas de D. version: qué filas de learnsets valen
export function proyecta({ manifest, tablas: T }, version = manifest.default_content_version ?? manifest.content_versions?.[0] ?? null) {
  const tipos = Object.fromEntries(T.types.map(t => [t.id, { nombre: seguro(t.name), color: t.color, icono: t.icon, contra: {} }]));
  for (const r of T.type_effectiveness) if (r.multiplier !== 1) tipos[r.attacking_type_id].contra[r.defending_type_id] = r.multiplier;
  const estadosAlterados = Object.fromEntries(T.status_conditions.map(s => [s.id, { ...s, name: seguro(s.name), display: { ...s.display, applied: seguro(s.display?.applied) } }]));
  const ef = agrupa(T.move_effects, 'move_id'), ataques = Object.fromEntries(T.moves.map(m => [m.id, ataque(m.id === manifest.basic_move ? { ...m, pp: null } : { ...m, pp: m.pp ?? ppDeSerie(m) }, (ef.get(m.id) ?? []).sort((a, b) => a.order - b.order), estadosAlterados)]));
  const habilidades = Object.fromEntries(T.abilities.map(a => [a.id, { nombre: seguro(a.name), texto: seguro(a.description), ganchos: porGancho(a.id, a.effects) }]));
  const { objetos, equipo, bolas } = losObjetos(T.items ?? []);

  // Las filas de una forma van con el ID de la forma; las demás, con el de la criatura
  const due = r => r.form_id || r.creature_id, st = agrupa(T.creature_stats, due), ty = agrupa(T.creature_types, due), ab = agrupa(T.creature_abilities, due), le = agrupa(deVersion(T.learnsets, version), due), zo = agrupa(T.creature_encounters ?? [], 'creature_id'), ev = agrupa(T.evolutions, 'from_creature_id'), co = agrupa(T.evolution_conditions, 'evolution_id'), num = new Map(T.creatures.map(c => [c.id, c.number]));
  const cuerpo = (id, padre) => {
    const s = st.get(id)?.[0], A = ab.get(id), L = le.get(id), o = padre ? { ...padre } : {};
    if (s) for (const [k, q] of Object.entries(STAT)) o[k] = s[q];
    if (ty.has(id) || !padre) o.tipos = (ty.get(id) ?? []).sort((a, b) => (a.slot ?? 1) - (b.slot ?? 1)).map(t => t.type_id);
    if (A || !padre) o.habilidades = (A ?? []).filter(a => a.slot !== 'unlock').map(a => a.ability_id);
    if (L || !padre) { o.aprendizaje = L ?? []; o.aprende = o.aprendizaje.filter(f => f.acquisition_method === 'level_up').map(f => ({ nivel: f.acquisition_level, ataque: f.move_id })); o.ataques = [manifest.basic_move, ...o.aprende.map(a => a.ataque)]; }
    if (!padre) o.desbloquea = { ataques: o.aprendizaje.filter(f => f.acquisition_method === 'species_unlock').map(f => ({ ataque: f.move_id, nivel: f.acquisition_level, caramelos: caramelos(f.additional_conditions) })), habilidades: (A ?? []).filter(a => a.slot === 'unlock').map(a => ({ id: a.ability_id, caramelos: caramelos(a) })) };
    return o;
  };
  // orden: el número con el que cuenta una criatura. El de una forma alternativa (variant_of) es el de su especie: sale en las mismas plantas y va detrás de ella en el Umbrario
  const criaturas = {}, formas = [], ordenDe = c => num.get(c.variant_of) ?? c.number;
  for (const c of T.creatures.filter(c => c.status !== 'draft').sort((a, b) => ordenDe(a) - ordenDe(b) || a.number - b.number)) criaturas[c.id] = { ...cuerpo(c.id), num: c.number, orden: ordenDe(c), ...(c.variant_of ? { varianteDe: c.variant_of } : {}), sale: SALE[c.appears ?? 'wild'], nombre: seguro(c.name), descripcion: seguro(c.description ?? ''), rareza: c.rarity ?? 'comun', tipoGolpe: c.basic_type_id, vuela: !!c.floats, peso: c.weight, ...(c.flees_at_round ? { huyeEnRonda: c.flees_at_round } : {}), rasgos: c.traits ?? [], captura: { base: c.capture_rate, baja: c.capture_rate_low, ultima: c.last_light_rate }, zonas: Object.fromEntries((zo.get(c.id) ?? []).map(z => [z.zone_id, z.weight])), evoluciones: [], evolucion: null };
  // Evoluciones: siguiente es la primera salida, que es la que enseña la interfaz; raiz, la primera forma de la familia
  for (const [de, L] of ev) if (criaturas[de]) for (const e of L.sort((a, b) => (a.order ?? 1) - (b.order ?? 1))) {
    if (!criaturas[e.to_creature_id]) continue; const q = criaturas[de], condiciones = (co.get(e.id) ?? []).map(({ kind, value }) => ({ kind, value })), dato = k => condiciones.find(c => c.kind === k)?.value;
    q.evoluciones.push({ a: e.to_creature_id, condiciones }); if (!q.siguiente) { q.siguiente = e.to_creature_id; q.evolucion = { ...(dato('item') !== undefined ? { objeto: dato('item') } : dato('level') !== undefined ? { nivel: dato('level') } : { especial: true }), a: num.get(e.to_creature_id) }; } criaturas[e.to_creature_id].previa ??= de;
  }
  for (const k of Object.keys(criaturas)) { let r = k; const v = new Set([k]); while (criaturas[r].previa && !v.has(criaturas[r].previa)) v.add(r = criaturas[r].previa); criaturas[k].raiz = r; }
  // Las formas se encuentran por su ID, pero no salen al recorrer la lista: no son especies aparte
  for (const f of T.creature_forms) { const p = criaturas[f.creature_id]; if (!p) continue; Object.defineProperty(criaturas, f.id, { enumerable: false, value: { ...cuerpo(f.id, p), nombre: seguro(f.name), descripcion: seguro(f.description ?? p.descripcion), formaDe: f.creature_id } }); formas.push(f.id); }
  const nat = Object.fromEntries((T.natures ?? []).map(n => [n.id, { nombre: seguro(n.name), sube: DE[n.raises] ?? null, baja: DE[n.lowers] ?? null }]));
  return { ...(Object.keys(nat).length ? { naturalezas: nat } : {}), objetos, equipo, bolas, tipos, ataques, habilidades, estadosAlterados, ordenEstados: T.status_conditions.filter(s => s.scope !== 'field').map(s => s.id), ordenCampo: T.status_conditions.filter(s => s.scope === 'field').map(s => s.id), criaturas, formas, basico: manifest.basic_move, numFichas: T.creatures.length };
}

// Quién sale en la partida. Lo que el paquete no diga en game.json se deduce de sus criaturas
export function repartoDe(juego, D) {
  const J = juego ?? {}, K = Object.keys(D.criaturas), R = r => K.filter(k => D.criaturas[k].rareza === r), libres = K.filter(k => D.criaturas[k].rareza !== 'jefe' && !D.criaturas[k].previa && !D.criaturas[k].varianteDe), fuerza = k => ['vida', 'ataque', 'defensa', 'ataqueEsp', 'defensaEsp', 'velocidad'].reduce((s, q) => s + D.criaturas[k][q], 0);
  const iniciales = J.starters ?? [...new Set([...R('inicial'), ...libres])].slice(0, 3), escolta = k => libres.filter(q => q !== k).slice(0, 2), jefes = R('jefe').length ? R('jefe') : [...K].sort((a, b) => fuerza(b) - fuerza(a)).slice(0, 1);
  // Las que se abren al llegar a cada mundo, sin repetir. Un mod que cambie "starters" puede haber usado alguna de la base
  const ya = new Set(iniciales), luego = Object.fromEntries(Object.entries(J.later_starters ?? {}).map(([m, L]) => [m, L.filter(i => D.criaturas[i] && !ya.has(i) && ya.add(i))]).filter(([, L]) => L.length));
  return { iniciales, luego, porDefecto: J.default_starters ?? iniciales.slice(0, 2), portada: J.title_creature ?? iniciales[0], primeras: Object.fromEntries([...ya].map(i => [i, J.first_encounters?.[i] ?? libres.filter(k => k !== i)])), jefes: J.bosses ?? Object.fromEntries(jefes.map(k => [k, { multVida: 2.5, escolta: escolta(k) }])), entrenadores: J.trainers ?? null, libres };
}
// Clases de sala tal como se escriben en game.json (worlds.<mundo>.rooms)
export const SALA_DE = { start: 'inicio', capture: 'captura', shop: 'tienda', campfire: 'hoguera', altar: 'altar', treasure: 'tesoro', boss: 'jefe', event: 'encuentro' };
// Nombres de las plantas de un mundo (worlds.<mundo>.floors): un grupo { id de planta: nombre } o una lista. Una lista corta nombra las primeras, y su último nombre es el de la última planta:
// así un mod hecho cuando cada mundo tenía dos sigue nombrando la primera y la del jefe
const delPiso = (F, i, n, ids) => !Array.isArray(F) ? F[ids[i]] : F.length >= n || F.length < 2 ? F[i] : i === n - 1 ? F.at(-1) : i < F.length - 1 ? F[i] : undefined;
// Planta de una inscripción: su id, o 1 para la primera y 2 para la última
const numeroDe = (f, n, ids) => typeof f === 'string' ? ids.indexOf(f) + 1 : f === 2 ? n : f;
// Une el reparto a los ajustes de la partida (roguelike/partida.json y entrenadores/equipos.json), que no nombran criaturas
export function monta(piezas, juego, { ajustes, partida, equipos, ...resto }) {
  const D = { ...ajustes, ...partida, ...resto, ...piezas }; if (juego?.starting_items) D.deSalida = juego.starting_items; const R = D.reparto = repartoDe(juego, D), P = partida.partidaDemo;
  // rival_growth: cuánto se endurecen los rivales en cada planta. Cambia solo lo que se escribe
  const G = juego?.rival_growth, crece = { ...P.enemigos?.crece, ...(G?.life !== undefined ? { vida: G.life } : {}), ...(G?.attack !== undefined ? { ataque: G.attack } : {}) };
  D.partidaDemo = { ...P, ...(P.enemigos ? { enemigos: { ...P.enemigos, crece } } : {}), starters: Object.fromEntries(Object.keys(R.primeras).map(i => [i, { primera: R.primeras[i] }])), jefes: { ...P.jefes, lista: R.jefes } };
  D.entrenadores = { ...equipos, lista: Object.fromEntries(Object.entries(equipos.lista).map(([k, t]) => [k, { ...t, criaturas: R.entrenadores?.[k] ?? R.libres }])) };
  // Un catálogo o un mod puede cambiar qué números salen en cada planta
  // Un gimnasio que no se nombra lleva los números de la primera planta: los mods de antes de los gimnasios solo hablan de planta_1 a planta_6
  if (juego?.zone_numbers && D.plantas) { const Z = juego.zone_numbers; D.plantas = D.plantas.map((p, i) => { const k = p.id ?? `planta_${i + 1}`, de = k in Z ? k : /^gimnasio_/.test(k) ? 'planta_1' : k; return de in Z ? { ...p, numeros: Z[de] } : p; }); }
  // …quién es el jefe fijo de una planta (id de criatura, varios o null)…
  if (juego?.zone_bosses && D.plantas) D.plantas = D.plantas.map((p, i) => { const k = p.id ?? `planta_${i + 1}`; if (!(k in juego.zone_bosses)) return p; const { jefes, ...q } = p, L = [].concat(juego.zone_bosses[k] ?? []).map(id => D.criaturas[id]?.num).filter(n => n !== undefined); return L.length ? { ...q, jefes: L } : q; });
  // …de qué tipo es cada líder de gimnasio, qué equipo lleva y cómo es su medalla…
  if (juego?.gyms && D.gimnasios) { const K = D.gimnasios.lideres; D.gimnasios = { ...D.gimnasios, lideres: { ...K, lista: K.lista.map(l => { const g = juego.gyms[l.id]; if (!g) return l; const pon = { tipo: g.type, equipo: g.size, criaturas: g.team, companera: g.ace, medalla: { ...l.medalla, ...(g.type ? { icono: g.type } : {}), ...(g.medal ? { nombre: seguro(g.medal) } : {}), ...(g.color ? { color: g.color } : {}) } }; return { ...l, ...Object.fromEntries(Object.entries(pon).filter(([, v]) => v !== undefined)) }; }) } }; }
  // …y cómo se llama y qué cuenta cada mundo. Se cambia solo lo que se escribe
  if (juego?.worlds && D.mundos) D.mundos = D.mundos.map(m => { const w = juego.worlds[m.id], de = m => (D.plantas ?? []).filter(p => `mundo_${p.mundo}` === m.id).map(p => p.id); if (!w) return m; const L = q => q?.map(seguro), pon = { nombre: seguro(w.name), texto: seguro(w.tagline), color: w.color, historia: L(w.story), desenlace: L(w.ending), jefe: seguro(w.boss_line), plantas: w.floors && m.plantas.map((q, i) => seguro(delPiso(w.floors, i, m.plantas.length, de(m))) ?? q), salas: w.rooms && { ...m.salas, ...Object.fromEntries(Object.entries(SALA_DE).filter(([k]) => w.rooms[k]).map(([k, v]) => [v, seguro(w.rooms[k])])) }, voces: w.inscriptions?.map(v => ({ planta: numeroDe(v.floor, m.plantas.length, de(m)), titulo: seguro(v.title), texto: seguro(v.text) })) }; return { ...m, ...Object.fromEntries(Object.entries(pon).filter(([, v]) => v !== undefined)) }; });
  return D;
}
