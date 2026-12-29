// Valida un paquete: estructura, tipos de dato, ID duplicados, claves foráneas, efectos, condiciones y ciclos.
// Devuelve una lista de avisos { nivel: 'error' | 'aviso', tabla, id, texto }. Con algún error, el paquete no se puede activar.
import { TABLAS, ARCHIVOS, VERSION_ESQUEMA, LUGARES } from './esquema.js';
import { EFECTOS, FUENTES } from '../motor/efectos.js';
import { GANCHOS, REACCIONA, ACCIONES } from '../motor/habilidades.js';
import { revisaCondicion } from '../motor/condiciones.js';
import { CAMPO } from '../motor/estadisticas.js';
import { METODOS } from '../motor/aprendizaje.js';
import { REQUISITOS } from '../motor/evolucion.js';
import { PAPELES } from '../motor/recursos.js';

const ID = /^[a-z0-9][a-z0-9_.:~-]*$/i, vale = v => v !== undefined && v !== null && v !== '';
const TIPO = { id: v => typeof v === 'string' && ID.test(v), texto: v => typeof v === 'string', num: v => Number.isFinite(v), ent: v => Number.isInteger(v), bool: v => typeof v === 'boolean', json: () => true };
const NOMBRE = { id: 'un identificador', texto: 'un texto', num: 'un número', ent: 'un número entero', bool: 'true o false' };
export const hayErrores = L => L.some(a => a.nivel === 'error');

// reglas: combate/ajustes.json, para comprobar los { "rule": "combate.x" }; sin él no se miran
export function valida({ manifest, tablas }, { reglas = null, version = null } = {}) {
  const L = [], pon = (nivel, tabla, id, texto) => L.push({ nivel, tabla, id: id ?? null, texto }), mal = (...a) => pon('error', ...a), ojo = (...a) => pon('aviso', ...a);
  // ---------- manifest
  if (!manifest || typeof manifest !== 'object') { mal('manifest', null, 'Falta manifest.json o no se puede leer'); return L; }
  for (const k of ['id', 'name', 'version']) if (typeof manifest[k] !== 'string' || !manifest[k]) mal('manifest', null, `Falta "${k}"`);
  if (manifest.id && !/^[a-z0-9][a-z0-9_-]*$/.test(manifest.id)) mal('manifest', null, 'El "id" solo puede llevar minúsculas, números, guion y guion bajo');
  if (manifest.schema_version !== VERSION_ESQUEMA) mal('manifest', null, `"schema_version" es ${manifest.schema_version} y este motor lee la ${VERSION_ESQUEMA}`);
  const V = manifest.content_versions; if (V !== undefined && !(Array.isArray(V) && V.length && V.every(x => typeof x === 'string'))) mal('manifest', null, '"content_versions" tiene que ser una lista de textos');

  // ---------- filas: columnas, tipos y duplicados
  const ix = {}, borrador = new Set((Array.isArray(tablas.creatures) ? tablas.creatures : []).filter(c => c?.status === 'draft').map(c => c.id));
  for (const [t, { col, unica, opcional }] of Object.entries(TABLAS)) {
    const F = tablas[t]; ix[t] = new Map(); if (F === undefined && opcional) { tablas = { ...tablas, [t]: [] }; continue; } if (!Array.isArray(F)) { mal(t, null, 'Falta la tabla o no es una lista'); tablas = { ...tablas, [t]: [] }; continue; }
    const vistas = new Set();
    F.forEach((r, i) => {
      if (!r || typeof r !== 'object' || Array.isArray(r)) return mal(t, `fila ${i + 1}`, 'No es un objeto');
      const id = r.id ?? `fila ${i + 1}`;
      for (const [k, c] of Object.entries(col)) {
        const v = r[k]; if (!vale(v)) { if (c.ob) (borrador.has(r.creature_id) ? ojo : mal)(t, id, `Falta "${k}"`); continue; } // una ficha sin terminar puede estar a medias
        if (!TIPO[c.t](v)) { mal(t, id, `"${k}" tiene que ser ${NOMBRE[c.t]}`); continue; }
        if (c.en && !c.en.includes(v)) mal(t, id, `"${k}" es "${v}" y tiene que ser ${c.en.join(', ')}`);
        if (c.min !== undefined && v < c.min || c.max !== undefined && v > c.max) mal(t, id, `"${k}" es ${v} y tiene que estar entre ${c.min ?? 'cualquiera'} y ${c.max ?? 'cualquiera'}`);
      }
      for (const k of Object.keys(r)) if (!col[k]) ojo(t, id, `Columna desconocida "${k}"`);
      if (typeof r.id === 'string') { if (ix[t].has(r.id)) mal(t, r.id, 'Identificador duplicado'); else ix[t].set(r.id, r); }
      if (unica) { const k = unica.map(q => r[q] ?? '').join('|'); if (vistas.has(k)) mal(t, id, `Relación repetida (${unica.filter(q => vale(r[q])).map(q => r[q]).join(', ')})`); vistas.add(k); }
    });
  }
  const hay = (t, id) => ix[t].has(id), filas = t => tablas[t].filter(r => r && typeof r === 'object');

  // ---------- claves foráneas
  for (const [t, { col }] of Object.entries(TABLAS)) for (const [k, c] of Object.entries(col)) if (c.fk) for (const r of filas(t)) if (vale(r[k]) && !hay(c.fk, r[k])) mal(t, r.id, `"${k}" apunta a "${r[k]}", que no existe en ${c.fk}`);
  for (const t of ['creature_stats', 'creature_types', 'creature_abilities', 'learnsets', 'assets']) for (const r of filas(t)) if (r.form_id && hay('creature_forms', r.form_id) && ix.creature_forms.get(r.form_id).creature_id !== r.creature_id) mal(t, r.id, `La forma "${r.form_id}" no es de "${r.creature_id}"`);

  for (const f of filas('creature_forms')) if (typeof f.id === 'string' && !f.id.startsWith(f.creature_id + ':')) mal('creature_forms', f.id, `El ID de una forma empieza por el de su criatura: "${f.creature_id}:nombre"`);
  for (const y of filas('types')) if (vale(y.color) && !/^#[0-9a-f]{6}$/i.test(y.color)) mal('types', y.id, '"color" tiene que ser del tipo #ff8a3c');

  // ---------- criaturas terminadas
  const de = (t, k = 'creature_id') => { const m = new Map(); for (const r of filas(t)) if (!r.form_id) (m.get(r[k]) ?? m.set(r[k], []).get(r[k])).push(r); return m; };
  const st = de('creature_stats'), ty = de('creature_types'), le = de('learnsets'), num = new Map();
  for (const c of filas('creatures')) {
    if (num.has(c.number)) mal('creatures', c.id, `El número ${c.number} ya es de "${num.get(c.number)}"`); num.set(c.number, c.id);
    if (vale(c.rarity) && !['inicial', 'comun', 'rara', 'jefe'].includes(c.rarity)) mal('creatures', c.id, `"rarity" es "${c.rarity}" y tiene que ser inicial, comun, rara o jefe`);
    if (vale(c.variant_of) && (c.variant_of === c.id || vale(ix.creatures.get(c.variant_of)?.variant_of))) mal('creatures', c.id, `"variant_of" tiene que ser la especie de siempre, no "${c.variant_of}", que es ella misma u otra forma`);
    if (c.status === 'draft') continue;
    if (!c.name) mal('creatures', c.id, 'Falta el nombre'); if (!st.has(c.id)) mal('creatures', c.id, 'No tiene estadísticas en creature_stats'); if (!ty.has(c.id)) mal('creatures', c.id, 'No tiene ningún tipo en creature_types');
    if (!c.basic_type_id) mal('creatures', c.id, 'Falta "basic_type_id", el tipo de su movimiento básico'); if (!le.has(c.id)) ojo('creatures', c.id, 'No aprende ningún movimiento: solo tendrá el básico');
  }
  if (filas('creatures').filter(c => c.status !== 'draft' && c.rarity !== 'jefe').length < 2) mal('creatures', null, 'Hacen falta al menos dos criaturas terminadas que no sean jefes: el combate es de dos contra dos');
  const basico = manifest.basic_move; if (!basico) mal('manifest', null, 'Falta "basic_move", el movimiento que saben todas'); else if (!hay('moves', basico)) mal('manifest', null, `"basic_move" es "${basico}", que no existe en moves`); else if (vale(ix.moves.get(basico).charge_cost) && ix.moves.get(basico).charge_cost !== 0) mal('manifest', null, 'El movimiento básico no puede costar carga');

  // ---------- números, condiciones y efectos
  const refs = (t, id, R) => { for (const [a, b] of R) if (!hay(a, b)) mal(t, id, `Una condición nombra "${b}", que no existe en ${a}`); };
  const cond = (t, id, c) => { const R = []; for (const m of revisaCondicion(c, R)) mal(t, id, m); refs(t, id, R); };
  const numero = (t, id, k, v) => { if (typeof v === 'number') return; if (v && typeof v === 'object' && !Array.isArray(v)) { if (typeof v.rule === 'string') { if (reglas && v.rule.split('.').reduce((o, q) => o?.[q], reglas) === undefined) mal(t, id, `"${k}" usa la regla "${v.rule}", que no existe`); return; } if (typeof v.value === 'number') return; } mal(t, id, `"${k}" tiene que ser un número, { rule } o { value, mod }`); };
  const orden = new Set(), efectos = new Map();
  for (const e of filas('move_effects')) {
    const d = EFECTOS[e.effect], p = e.params ?? {}, q = `${e.move_id}|${e.order}`; if (orden.has(q)) mal('move_effects', e.id, `"${e.move_id}" ya tiene un efecto en el orden ${e.order}`); orden.add(q); (efectos.get(e.move_id) ?? efectos.set(e.move_id, []).get(e.move_id)).push(e); cond('move_effects', e.id, e.conditions);
    if (!d) { mal('move_effects', e.id, `Efecto desconocido "${e.effect}"`); continue; }
    for (const k of d.pide ?? []) if (!vale(p[k])) mal('move_effects', e.id, `A "${e.effect}" le falta "${k}"`); for (const k of Object.keys(p)) if (!d.params.includes(k)) ojo('move_effects', e.id, `"${e.effect}" no usa "${k}"`);
    for (const k of ['fraction', 'power', 'duration', 'amount']) if (vale(p[k])) numero('move_effects', e.id, k, p[k]);
    if (p.status && p.status !== 'all') for (const s of [].concat(p.status)) if (!hay('status_conditions', s)) mal('move_effects', e.id, `Pone el estado "${s}", que no existe`); else if (ix.status_conditions.get(s).scope === 'field') mal('move_effects', e.id, `"${s}" es un efecto de campo: usa set_field`);
    if (p.field && ix.status_conditions.get(p.field)?.scope !== 'field') mal('move_effects', e.id, `"${p.field}" no es un efecto de campo de status_conditions`);
    if (p.stat && !CAMPO[p.stat]) mal('move_effects', e.id, `Estadística desconocida "${p.stat}"`); if (e.effect === 'modify_stat' && !p.stages && !p.fraction) mal('move_effects', e.id, 'Falta "stages" o "fraction"');
    if (e.effect === 'change_form' && p.form && !hay('creature_forms', p.form) && ![...ix.creature_forms.values()].some(f => f.id.endsWith(':' + p.form))) mal('move_effects', e.id, `La forma "${p.form}" no existe`);
    for (const x of p.terms ?? []) { if (!FUENTES[x.source]) mal('move_effects', e.id, `Fuente de potencia desconocida "${x.source}"`); numero('move_effects', e.id, 'factor', x.factor); } for (const x of p.multipliers ?? []) { cond('move_effects', e.id, x.when); numero('move_effects', e.id, 'multiply', x.multiply); }
    if (p.hits !== undefined && !(p.hits > 0 || Array.isArray(p.hits) && p.hits.length === 2 && p.hits[0] > 0 && p.hits[1] >= p.hits[0])) mal('move_effects', e.id, '"hits" tiene que ser un número o [mínimo, máximo]');
  }
  for (const m of filas('moves')) {
    const E = efectos.get(m.id) ?? [], c = m.charge_cost; if (!E.length) mal('moves', m.id, 'No tiene ningún efecto en move_effects');
    if (vale(c) && !(Number.isInteger(c) && c >= 0) && !(c && c.all === true && Number.isInteger(c.min))) mal('moves', m.id, '"charge_cost" tiene que ser un número o { "all": true, "min": n }');
    if (E.some(e => e.effect === 'damage') && !m.power && !E.some(e => e.effect === 'damage' && (e.params?.power || e.params?.terms?.length))) mal('moves', m.id, 'Hace daño pero no tiene potencia');
    { const d = E.filter(e => e.effect === 'damage').sort((a, b) => a.order - b.order)[0]; if (d && (d.chance < 1 || d.conditions)) ojo('move_effects', d.id, 'El primer daño de un movimiento se hace siempre: para que pueda fallar, usa "accuracy"'); }
    if (m.category !== 'status' && !E.some(e => ['damage', 'counter', 'copy_move'].includes(e.effect))) mal('moves', m.id, `Es de categoría ${m.category} pero no hace daño`);
    if (E.some(e => e.effect === 'damage' && ['self', 'all_allies'].includes(m.target))) mal('moves', m.id, 'Hace daño pero no apunta a un rival');
    if (m.ai && m.ai !== false) { if (!Array.isArray(m.ai.rules)) mal('moves', m.id, '"ai" necesita una lista "rules", o ser false'); else for (const r of m.ai.rules) { cond('moves', m.id, r.when); if (!(r.p >= 0 && r.p <= 1)) mal('moves', m.id, 'Cada regla de "ai" necesita "p" entre 0 y 1'); } }
  }
  const listaDe = (t, id, k, v, tabla) => { if (!vale(v)) return; if (!Array.isArray(v)) return mal(t, id, `"${k}" tiene que ser una lista`); for (const x of v) if (!hay(tabla, x)) mal(t, id, `"${k}" nombra "${x}", que no existe en ${tabla}`); };
  for (const s of filas('status_conditions')) {
    if (Array.isArray(s.duration)) { if (!(s.duration.length === 2 && s.duration[0] > 0 && s.duration[1] >= s.duration[0])) mal('status_conditions', s.id, '"duration" tiene que ser un número o [mínimo, máximo]'); } else numero('status_conditions', s.id, 'duration', s.duration);
    listaDe('status_conditions', s.id, 'immune_types', s.immune_types, 'types'); listaDe('status_conditions', s.id, 'cured_by_types', s.cured_by_types, 'types');
    const d = s.display; if (vale(d) && (typeof d !== 'object' || vale(d.color) && !/^#[0-9a-f]{6}$/i.test(d.color) || ['icon', 'fx', 'tick'].some(k => vale(d[k]) && !/^[a-z0-9_]+$/i.test(d[k])))) mal('status_conditions', s.id, '"display" no vale: color del tipo #ff8a3c, e icon, fx y tick con el nombre de uno que exista');
    for (const [t, v] of Object.entries(s.boosts ?? {})) if (!hay('types', t) || !(v >= 0)) mal('status_conditions', s.id, `"boosts" necesita un tipo que exista y un número: "${t}"`);
    const h = s.self_hit; if (vale(h) && !(h && typeof h === 'object' && (h.power === undefined || h.power > 0) && (h.chance === undefined || h.chance >= 0 && h.chance <= 1))) mal('status_conditions', s.id, '"self_hit" necesita "power" y "chance" (de 0 a 1)'); if (s.tick) { if (Array.isArray(s.tick.fraction) ? !s.tick.fraction.length : !vale(s.tick.fraction)) mal('status_conditions', s.id, '"tick" necesita "fraction"'); else if (!Array.isArray(s.tick.fraction)) numero('status_conditions', s.id, 'tick', s.tick.fraction); } for (const [k, v] of Object.entries(s.modifiers ?? {})) if (!['damage_dealt', 'damage_taken', 'speed', 'accuracy', 'evasion', 'physical_dealt', 'special_dealt', 'physical_taken', 'special_taken'].includes(k)) mal('status_conditions', s.id, `Modificador desconocido "${k}"`); else numero('status_conditions', s.id, k, v); }
  // Efectos de una habilidad o de un objeto equipado
  const pasivas = (t, id, L) => {
    if (!Array.isArray(L)) { if (vale(L)) mal(t, id, 'Los efectos tienen que ser una lista'); return; }
    for (const e of L) {
      const G = GANCHOS[e?.hook]; if (!G) { mal(t, id, `Gancho desconocido "${e?.hook}"`); continue; }
      for (const k of G) if (!vale(e[k])) mal(t, id, `A "${e.hook}" le falta "${k}"`);
      if (REACCIONA.includes(e.hook) && !ACCIONES.some(k => vale(e[k]))) mal(t, id, `"${e.hook}" no hace nada: le falta ${ACCIONES.join(', ')}`);
      cond(t, id, e.when); for (const k of ['multiply', 'fraction', 'add', 'charge', 'heal_fraction', 'hp_fraction', 'stages', 'uses', 'heal', 'at_least', 'multiply_speed']) if (vale(e[k]) && !Number.isFinite(e[k])) mal(t, id, `"${k}" tiene que ser un número`);
      if (vale(e.chance) && !(e.chance >= 0 && e.chance <= 1)) mal(t, id, '"chance" tiene que estar entre 0 y 1');
      if (vale(e.status) && e.status !== 'all') for (const s of [].concat(e.status)) if (ix.status_conditions.get(s)?.scope === 'field' || !hay('status_conditions', s)) mal(t, id, `Nombra el estado "${s}", que no existe`);
      if (vale(e.stat)) for (const s of [].concat(e.stat)) if (!CAMPO[s] && !(e.hook === 'stat' && s === 'highest')) mal(t, id, `Estadística desconocida "${s}"`); if (vale(e.stages) && !vale(e.stat)) mal(t, id, 'A "stages" le falta "stat"');
      if (e.hook === 'type_immunity' && vale(e.type) && !hay('types', e.type)) mal(t, id, `El tipo "${e.type}" no existe`); if (vale(e.field) && e.field !== 'all') for (const f of [].concat(e.field)) if (ix.status_conditions.get(f)?.scope !== 'field') mal(t, id, `"${f}" no es un efecto de campo`);
      if (vale(e.move)) listaDe(t, id, 'move', [].concat(e.move), 'moves'); if (Array.isArray(e.cure)) listaDe(t, id, 'cure', e.cure, 'status_conditions'); if (vale(e.switch) && !['self', 'foe'].includes(e.switch)) mal(t, id, '"switch" tiene que ser "self" o "foe"');
    }
  };
  for (const a of filas('abilities')) pasivas('abilities', a.id, a.effects);
  for (const o of filas('items')) {
    if (vale(o.colors) && !(Array.isArray(o.colors) && o.colors.length === 3 && o.colors.every(c => typeof c === 'string' && /^#[0-9a-f]{6}$/i.test(c)))) mal('items', o.id, '"colors" son tres colores: ["#arriba", "#franja", "#abajo"]');
    pasivas('items', o.id, o.held); cond('items', o.id, o.needs); listaDe('items', o.id, 'cures', o.cures, 'status_conditions');
    if (vale(o.weights)) for (const [k, p] of Object.entries(o.weights)) if (!LUGARES[k]) mal('items', o.id, `"weights" no conoce el sitio "${k}": ${Object.keys(LUGARES).join(', ')}`); else if (!(p >= 0)) mal('items', o.id, `El peso de "${k}" tiene que ser un número`);
    if (vale(o.icon) && !/^[a-z0-9_]+$/i.test(o.icon)) mal('items', o.id, '"icon" es el id de otro objeto. Para un dibujo propio, pon iconos/' + o.id + '.png en tu mod');
  }

  // ---------- aprendizaje, evolución y recursos
  for (const r of filas('learnsets')) { const m = METODOS[r.acquisition_method]; if (!m) ojo('learnsets', r.id, `Método "${r.acquisition_method}" sin registrar: el dato se guarda, pero nada lo activa`); else if (m.nivel && !(r.acquisition_level > 0)) mal('learnsets', r.id, `"${r.acquisition_method}" necesita "acquisition_level"`); for (const x of m?.revisa?.(r.additional_conditions ?? {}) ?? []) mal('learnsets', r.id, x); cond('learnsets', r.id, r.additional_conditions?.when); if (r.content_version && !(V ?? []).includes(r.content_version)) mal('learnsets', r.id, `La versión "${r.content_version}" no está en "content_versions"`); }
  const conds = new Set(), sale = new Map();
  for (const c of filas('evolution_conditions')) { conds.add(c.evolution_id); const q = REQUISITOS[c.kind]; if (!q) mal('evolution_conditions', c.id, `Condición de evolución desconocida "${c.kind}"`); else if (c.kind === 'condition') cond('evolution_conditions', c.id, c.value); else if (!q.vale(c.value)) mal('evolution_conditions', c.id, `"value" no sirve para "${c.kind}"`); }
  for (const e of filas('evolutions')) { if (!conds.has(e.id)) mal('evolutions', e.id, 'No tiene ninguna condición en evolution_conditions'); (sale.get(e.from_creature_id) ?? sale.set(e.from_creature_id, []).get(e.from_creature_id)).push(e.to_creature_id); const a = ix.creatures.get(e.to_creature_id), b = ix.creatures.get(e.from_creature_id); if (a?.status === 'draft' && b?.status !== 'draft') ojo('evolutions', e.id, `Evoluciona en "${e.to_creature_id}", que está sin terminar: no evolucionará`); }
  { const est = new Map(), ve = raiz => { const pila = [[raiz, 0]]; est.set(raiz, 1); while (pila.length) { const p = pila[pila.length - 1], S = sale.get(p[0]) ?? []; if (p[1] >= S.length) { est.set(p[0], 2); pila.pop(); continue; } const q = S[p[1]++]; if (est.get(q) === 1) mal('evolutions', p[0], `La evolución da la vuelta y vuelve a "${q}"`); else if (!est.get(q)) { est.set(q, 1); pila.push([q, 0]); } } }; for (const k of sale.keys()) if (!est.get(k)) ve(k); }
  for (const a of filas('assets')) { if (!a.path && a.role !== 'move_animation') mal('assets', a.id, 'Falta "path"'); if (!PAPELES.includes(a.role) && !['move_animation', 'placeholder'].includes(a.role)) ojo('assets', a.id, `Uso desconocido "${a.role}"`); if (a.path && !/^data:image\/[a-z+.-]+;base64,[\w+/=]+$/i.test(a.path) && (/["'()<>\\:]|^\/\//.test(a.path))) mal('assets', a.id, 'La ruta tiene que ser un archivo del juego o un data:image, sin comillas ni paréntesis'); const visto = new Set(); for (let q = a; q?.fallback_asset_id; q = ix.assets.get(q.fallback_asset_id)) { if (visto.has(q.id)) { mal('assets', a.id, 'Los recursos alternativos dan la vuelta'); break; } visto.add(q.id); } }
  return L;
}
// Partes opcionales de game.json: quién sale como inicial, jefe o en el equipo de cada entrenador
export function validaJuego(juego, tablas) {
  if (!juego) return []; const L = [], listas = new Set(tablas.creatures.filter(c => c.status !== 'draft').map(c => c.id)), mira = (donde, ids) => { for (const i of [].concat(ids ?? [])) if (!listas.has(i)) L.push({ nivel: 'error', tabla: 'game', id: donde, texto: `Nombra a "${i}", que no existe o está sin terminar` }); };
  mira('starters', juego.starters); mira('default_starters', juego.default_starters); mira('title_creature', juego.title_creature); for (const [k, v] of Object.entries(juego.first_encounters ?? {})) { mira('first_encounters', k); mira('first_encounters', v); } for (const [k, v] of Object.entries(juego.bosses ?? {})) { mira('bosses', k); mira('bosses', v?.escolta); if (!(v?.multVida > 0) || !v.escolta?.length) L.push({ nivel: 'error', tabla: 'game', id: 'bosses', texto: `Al jefe "${k}" le falta "multVida" (un número) o "escolta" (una lista de criaturas)` }); } for (const [k, v] of Object.entries(juego.trainers ?? {})) mira('trainers.' + k, v);
  if (juego.later_starters !== undefined) { const S = juego.later_starters; if (!S || typeof S !== 'object' || Array.isArray(S)) L.push({ nivel: 'error', tabla: 'game', id: 'later_starters', texto: 'Tiene que ser un grupo { "mundo_2": [criaturas] }' }); else for (const [k, v] of Object.entries(S)) { if (!/^mundo_\d+$/.test(k) || !Array.isArray(v)) L.push({ nivel: 'error', tabla: 'game', id: 'later_starters', texto: `"${k}" tiene que ser un mundo ("mundo_2", "mundo_3"…) con una lista de criaturas` }); else mira('later_starters.' + k, v); } }
  for (const o of juego.starting_items ?? []) if (!(tablas.items ?? []).some(q => q.id === o)) L.push({ nivel: 'error', tabla: 'game', id: 'starting_items', texto: `Nombra el objeto "${o}", que no existe` });
  for (const [k, r] of Object.entries(juego.zone_numbers ?? {})) if (r !== null && !(Array.isArray(r) && r.length === 2 && r[0] >= 0 && r[1] >= r[0])) L.push({ nivel: 'error', tabla: 'game', id: 'zone_numbers', texto: `"${k}" tiene que ser [primero, último] o null` });
  if (juego.rival_growth !== undefined) { const G = juego.rival_growth; if (!G || typeof G !== 'object' || Array.isArray(G) || Object.entries(G).some(([k, v]) => !['life', 'attack'].includes(k) || !Number.isFinite(v) || v < 0 || v > 2)) L.push({ nivel: 'error', tabla: 'game', id: 'rival_growth', texto: 'Tiene que ser { "life": número, "attack": número }, de 0 a 2' }); }
  for (const [k, v] of Object.entries(juego.zone_bosses ?? {})) mira('zone_bosses.' + k, v);
  if (juego.gyms !== undefined) {
    const mal = (d, t) => L.push({ nivel: 'error', tabla: 'game', id: d, texto: t }), G = v => v && typeof v === 'object' && !Array.isArray(v);
    if (!G(juego.gyms)) mal('gyms', 'Tiene que ser un grupo { "lider_1": { … } }'); else for (const [k, g] of Object.entries(juego.gyms)) {
      const d = 'gyms.' + k; if (!/^lider_\d+$/.test(k) || !G(g)) { mal(d, 'Cada líder se llama "lider_1", "lider_2"… y lleva un grupo { … }'); continue; }
      if (g.type !== undefined && !tablas.types.some(t => t.id === g.type)) mal(d, `El tipo "${g.type}" no existe`); if (g.size !== undefined && !(Number.isInteger(g.size) && g.size >= 1 && g.size <= 6)) mal(d, '"size" tiene que ser un número entero de 1 a 6');
      if (g.team !== undefined && !(Array.isArray(g.team) && g.team.length >= 1 && g.team.length <= 6)) mal(d, '"team" tiene que ser una lista de 1 a 6 criaturas'); else mira(d, g.team); if (g.ace !== undefined && typeof g.ace !== 'string') mal(d, '"ace" tiene que ser el id de una criatura'); else mira(d, g.ace);
      if (g.medal !== undefined && typeof g.medal !== 'string') mal(d, '"medal" tiene que ser un texto'); if (g.color !== undefined && !/^#[0-9a-f]{6}$/i.test(g.color)) mal(d, '"color" tiene que ser como "#c8a878"');
    }
  }
  if (juego.worlds !== undefined) {
    const mal = (d, t) => L.push({ nivel: 'error', tabla: 'game', id: d, texto: t }), T = v => typeof v === 'string', G = v => v && typeof v === 'object' && !Array.isArray(v), lista = v => Array.isArray(v) && v.length > 0 && v.every(T);
    if (!G(juego.worlds)) mal('worlds', 'Tiene que ser un grupo { "mundo_1": { … } }'); else for (const [k, w] of Object.entries(juego.worlds)) {
      const d = 'worlds.' + k; if (!/^mundo_\d+$/.test(k) || !G(w)) { mal(d, 'Cada mundo se llama "mundo_1", "mundo_2"… y lleva un grupo { … }'); continue; }
      for (const q of ['name', 'tagline', 'boss_line']) if (w[q] !== undefined && !T(w[q])) mal(d, `"${q}" tiene que ser un texto`); if (w.color !== undefined && !/^#[0-9a-f]{6}$/i.test(w.color)) mal(d, '"color" tiene que ser como "#ffd46a"');
      for (const q of ['story', 'ending', ...(G(w.floors) && Object.values(w.floors).every(T) ? [] : ['floors'])]) if (w[q] !== undefined && !lista(w[q])) mal(d, `"${q}" tiene que ser una lista de textos`); if (w.rooms !== undefined && !(G(w.rooms) && Object.values(w.rooms).every(T))) mal(d, '"rooms" tiene que ser un grupo de textos');
      if (w.inscriptions !== undefined && !(Array.isArray(w.inscriptions) && w.inscriptions.every(v => G(v) && T(v.title) && T(v.text) && (v.floor > 0 || T(v.floor) && /^[a-z0-9_]+$/.test(v.floor))))) mal(d, 'Cada una de "inscriptions" lleva "floor" (1, 2 o el id de una planta), "title" y "text"');
    }
  }
  return L;
}
export const ARCHIVOS_OBLIGATORIOS = ARCHIVOS;
