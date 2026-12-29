// Puente entre las tablas del paquete y la ficha por especie con la que trabaja el editor (y el antiguo bestiario.json).
// Al guardar solo se tocan las filas que la ficha conoce: formas, otros métodos de aprendizaje y columnas extra se conservan.
import { caramelos, SALE } from './esquema.js';
const STAT = { vida: 'hp', ataque: 'attack', defensa: 'defense', ataqueEsp: 'sp_attack', defensaEsp: 'sp_defense', velocidad: 'speed' };
const hueco = v => v ?? '';
const agrupa = (F, k) => { const m = new Map(); for (const r of F) (m.get(r[k]) ?? m.set(r[k], []).get(r[k])).push(r); return m; };
const deFicha = { creature_stats: r => !r.form_id, creature_types: r => !r.form_id, creature_encounters: () => true, creature_abilities: r => !r.form_id, learnsets: r => !r.form_id && !r.content_version && !r.additional_conditions?.when && ['level_up', 'species_unlock', 'learnable'].includes(r.acquisition_method) };

export function aFichas(T) {
  const g = Object.fromEntries(Object.entries(deFicha).map(([t, f]) => [t, agrupa(T[t].filter(f), 'creature_id')])), ev = agrupa(T.evolutions, 'from_creature_id'), co = agrupa(T.evolution_conditions, 'evolution_id'), num = new Map(T.creatures.map(c => [c.id, c.number])), idle = new Map(T.assets.filter(a => a.creature_id && !a.form_id && !a.variant && a.role === 'idle').map(a => [a.creature_id, a]));
  return [...T.creatures].sort((a, b) => a.number - b.number).map(c => {
    const de = t => g[t].get(c.id) ?? [], s = de('creature_stats')[0], L = de('learnsets'), H = de('creature_abilities'), e = (ev.get(c.id) ?? [])[0], q = e && (co.get(e.id) ?? []).find(x => ['level', 'item'].includes(x.kind)), im = idle.get(c.id);
    return { id: c.number, clave: c.id, estado: c.status === 'draft' ? 'vacia' : 'lista', nombre: c.name ?? '', tipos: de('creature_types').sort((a, b) => (a.slot ?? 1) - (b.slot ?? 1)).map(t => t.type_id), rareza: c.rarity ?? 'comun', descripcion: c.description ?? '',
      ...Object.fromEntries(Object.entries(STAT).map(([k, p]) => [k, s?.[p] ?? 0])), tipoGolpe: c.basic_type_id ?? '', captura: { base: hueco(c.capture_rate), baja: hueco(c.capture_rate_low), ultima: hueco(c.last_light_rate) },
      zonas: Object.fromEntries(de('creature_encounters').map(z => [z.zone_id, z.weight])), vuela: !!c.floats, ...(c.variant_of ? { orden: num.get(c.variant_of) } : {}), ...(c.appears ? { sale: SALE[c.appears] } : {}), ...(c.flees_at_round ? { huyeEnRonda: c.flees_at_round } : {}),
      aprende: L.filter(f => f.acquisition_method === 'level_up').map(f => ({ nivel: f.acquisition_level, ataque: f.move_id })), puede: L.filter(f => f.acquisition_method === 'learnable').map(f => f.move_id), habilidades: H.filter(h => h.slot !== 'unlock').map(h => h.ability_id),
      desbloquea: { ataques: L.filter(f => f.acquisition_method === 'species_unlock').map(f => ({ ataque: f.move_id, nivel: f.acquisition_level, caramelos: caramelos(f.additional_conditions) })), habilidades: H.filter(h => h.slot === 'unlock').map(h => ({ id: h.ability_id, caramelos: caramelos(h) })) },
      evolucion: e ? { ...(q?.kind === 'item' ? { objeto: q.value } : { nivel: q?.value ?? 1 }), a: num.get(e.to_creature_id) } : null, sprite: im ? im.meta ?? {} : null };
  });
}

// Devuelve tablas nuevas con las fichas B dentro. ruta(ficha, accion): archivo del dibujo
export function deFichas(T, B, ruta = (b, accion) => `/criaturas/sprites/${b.id}${accion ? '_accion' : ''}.gif`) {
  // Una ficha que estrena nombre cambia de clave: se cambia en todas las filas que la nombraban
  const nueva = new Map(B.map(b => [b.id, b.clave])), cambia = new Map(T.creatures.filter(c => nueva.has(c.number) && nueva.get(c.number) !== c.id).map(c => [c.id, nueva.get(c.number)]));
  if (cambia.size) T = Object.fromEntries(Object.entries(T).map(([t, F]) => [t, F.map(r => { const q = { ...r }; for (const k of ['creature_id', 'from_creature_id', 'to_creature_id']) if (cambia.has(q[k])) q[k] = cambia.get(q[k]); if (t === 'creatures' && cambia.has(q.id)) q.id = cambia.get(q.id); return q; })]));
  const claves = new Set(B.map(b => b.clave)), porNum = new Map(B.map(b => [b.id, b.clave])), antes = agrupa(T.creatures, 'id'), im0 = new Map(T.assets.filter(a => a.role === 'idle' && a.creature_id && !a.form_id && !a.variant).map(a => [a.creature_id, a])), N = Object.fromEntries(Object.keys(T).map(t => [t, []]));
  const quita = v => Object.fromEntries(Object.entries(v).filter(([, x]) => x !== undefined && x !== '' && x !== null));
  for (const b of B) {
    const c = b.clave;
    N.creatures.push(quita({ ...antes.get(c)?.[0], id: c, number: b.id, status: b.estado === 'lista' ? undefined : 'draft', name: b.nombre, description: b.descripcion, rarity: b.rareza, basic_type_id: b.tipoGolpe, floats: b.vuela || undefined, flees_at_round: b.huyeEnRonda || undefined, capture_rate: b.captura?.base, capture_rate_low: b.captura?.baja, last_light_rate: b.captura?.ultima }));
    for (const [z, w] of Object.entries(b.zonas ?? {})) if (w !== '' && w !== null) N.creature_encounters.push({ id: `${c}.${z}`, creature_id: c, zone_id: z, weight: w });
    if (Object.keys(STAT).some(k => b[k] > 0)) N.creature_stats.push(quita({ id: `${c}.stats`, creature_id: c, ...Object.fromEntries(Object.entries(STAT).map(([k, p]) => [p, b[k] || undefined])) }));
    b.tipos.forEach((t, i) => N.creature_types.push({ id: `${c}.${t}`, creature_id: c, type_id: t, slot: i + 1 }));
    // Las filas a medio elegir de una ficha sin terminar no se guardan
    for (const h of b.habilidades) if (h) N.creature_abilities.push({ id: `${c}.${h}`, creature_id: c, ability_id: h, slot: 'natural' });
    for (const h of b.desbloquea.habilidades) if (h.id) N.creature_abilities.push({ id: `${c}.${h.id}.unlock`, creature_id: c, ability_id: h.id, slot: 'unlock', points: h.caramelos });
    for (const a of b.aprende) if (a.ataque) N.learnsets.push({ id: `${c}.${a.ataque}`, creature_id: c, move_id: a.ataque, acquisition_method: 'level_up', acquisition_level: a.nivel });
    for (const a of b.desbloquea.ataques) if (a.ataque) N.learnsets.push({ id: `${c}.${a.ataque}.unlock`, creature_id: c, move_id: a.ataque, acquisition_method: 'species_unlock', acquisition_level: a.nivel, additional_conditions: { points: a.caramelos } });
    for (const m of b.puede ?? []) if (m) N.learnsets.push({ id: `${c}.${m}.puede`, creature_id: c, move_id: m, acquisition_method: 'learnable' });
    // La ficha lleva una sola evolución por nivel u objeto, que es la primera; las demás del paquete se quedan
    const viejas = T.evolutions.filter(e => e.from_creature_id === c), e = b.evolucion, a = e && porNum.get(e.a), id = viejas[0]?.id ?? `${c}.evo`, resto = viejas.slice(1).filter(v => v.to_creature_id !== a);
    if (a) { const extra = T.evolution_conditions.filter(x => x.evolution_id === id && !['level', 'item'].includes(x.kind)); N.evolutions.push({ ...viejas[0], id, from_creature_id: c, to_creature_id: a }); N.evolution_conditions.push(e.objeto !== undefined ? { id: `${id}.item`, evolution_id: id, kind: 'item', value: e.objeto } : { id: `${id}.level`, evolution_id: id, kind: 'level', value: e.nivel }, ...extra); }
    for (const v of resto) { N.evolutions.push(v); N.evolution_conditions.push(...T.evolution_conditions.filter(x => x.evolution_id === v.id)); }
    if (b.sprite) { const previa = im0.get(c), meta = Object.keys(b.sprite).length ? b.sprite : undefined; N.assets.push(quita({ ...previa, id: previa?.id ?? `${c}.idle`, role: 'idle', creature_id: c, path: previa?.path ?? ruta(b), meta })); }
  }
  // Lo que la ficha no conoce, detrás y tal como estaba
  for (const t of Object.keys(T)) if (deFicha[t]) N[t].push(...T[t].filter(r => !deFicha[t](r) || !claves.has(r.creature_id))); else if (t === 'creatures') N[t].push(...T[t].filter(r => !claves.has(r.id))); else if (t === 'assets') { const sin = new Set(B.filter(b => !b.sprite).map(b => b.clave)), ya = new Set(N.assets.map(a => a.id)); N[t].push(...T[t].filter(a => !ya.has(a.id) && !(sin.has(a.creature_id) && a.role === 'idle' && !a.form_id && !a.variant))); } else if (t === 'evolutions') N[t].push(...T[t].filter(e => !claves.has(e.from_creature_id))); else if (t === 'evolution_conditions') { const ids = new Set(T.evolutions.filter(e => !claves.has(e.from_creature_id)).map(e => e.id)); N[t].push(...T[t].filter(x => ids.has(x.evolution_id))); } else N[t] = T[t];
  return N;
}
