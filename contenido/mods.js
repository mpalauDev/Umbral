// Mods: carpetas o .zip con datos y dibujos que se ponen encima del juego base, sin tocarlo. Solo se leen JSON e imágenes; nunca se ejecuta nada.
// El formato, contado para quien los hace, está en MODS.md. Aquí: leer un mod, juntarlo con lo que hay debajo y comprobar que el resultado vale.
import { SHINY } from '../criaturas/trajes.js';
import { ARCHIVOS, TABLAS, VERSION_ESQUEMA, tablasDe } from './esquema.js';
import { valida, validaJuego, hayErrores } from './validador.js';
import { malaRuta, sobra, TOPES } from './zip.js';
import { NOMBRES, cambiado } from './sistemas.js';
import { leeGlosario } from './glosario.js';
// Lo que se edita desde el juego va a esta carpeta, que siempre queda la última
export const PROPIO = 'mis_fichas';
// Tablas en las que un mod sustituye todas las filas de un mismo dueño. En las demás se funde fila a fila por "id"
export const DUENO = { creature_stats: 'creature_id', creature_types: 'creature_id', creature_abilities: 'creature_id', creature_encounters: 'creature_id', learnsets: 'creature_id', move_effects: 'move_id', evolutions: 'from_creature_id' };
const objeto = v => !!v && typeof v === 'object' && !Array.isArray(v), J = JSON.stringify, limpio = r => Object.fromEntries(Object.entries(r).filter(([k, v]) => v !== null && k !== '__proto__'));
const TEXTOS = { trainers: { nombre: 1, oficio: 1, descripcion: 1, entrada: 1, derrota: 1 }, relics: { nombre: 1, texto: 1 } };

// ---------- leer
// fuente: { nombre, rutas: [...], pesa(ruta), lee(ruta) -> Uint8Array, url(ruta) -> dirección para pintarlo }
// original/ (lo trae la plantilla): cómo venían los datos. Lo que un archivo del mod lleve igual que ahí no cuenta como cambio.
// Devuelve { fuente, id, nombre, version, manifest, json, sistemas: { nombre: json }, glosario: { palabra: cambio }, sprites: { N: { gif, accion, meta } }, iconos, entrenadores: { id: { base, accion } }, errores: [texto], avisos: [texto] }
export async function leeMod(fuente) {
  const m = { fuente: fuente.nombre, id: null, nombre: fuente.nombre, version: '', manifest: null, json: {}, sistemas: {}, glosario: {}, sprites: {}, iconos: {}, entrenadores: {}, errores: [], avisos: [] }, mal = t => { m.errores.push(t); };
  let R = fuente.rutas.filter(r => !sobra(r)); for (const r of R) { const q = malaRuta(r); if (q) { mal(`La ruta "${r}" ${q}`); return m; } } if (R.length > TOPES.archivos) { mal(`Trae ${R.length} archivos y el máximo es ${TOPES.archivos}`); return m; }
  // Si todo está dentro de otra carpeta (pasa al descomprimir), se mira ahí
  let pre = ''; for (let i = 0; i < 3 && !R.some(r => r.toLowerCase() === pre.toLowerCase() + 'manifest.json'); i++) { const t = new Set(R.map(r => r.slice(pre.length).split('/')[0])); if (t.size !== 1 || !R.every(r => r.slice(pre.length).includes('/'))) break; pre += [...t][0] + '/'; }
  const mapa = new Map(), raros = []; for (const r of R) {
    const c = r.slice(pre.length).toLowerCase(), s = c.match(/^sprites\/0*(\d+)(_accion)?\.(gif|json)$/), h = c.match(/^(?:sprites\/)?shiny\/0*(\d+)(_accion)?\.gif$/), i = c.match(/^(?:iconos|entrenadores)\/([a-z0-9_]+)\.(png|gif)$/), a = c.match(/^(?:original\/)?([a-z_]+)\.json$/), y = c.match(/^(?:original\/)?sistemas\/([a-z_]+)\.json$/);
    if (s && !(s[2] && s[3] === 'json')) mapa.set(`sprites/${s[1]}${s[2] ?? ''}.${s[3]}`, r); else if (h) mapa.set(`sprites/shiny/${h[1]}${h[2] ?? ''}.gif`, r); else if (i) mapa.set(c, r); else if (a && ['manifest', 'game', 'settings', 'trainers', 'relics', 'glosario', ...ARCHIVOS].includes(a[1]) || y && NOMBRES.includes(y[1])) mapa.set(c, r); else if (!/\.(md|txt)$/.test(c)) raros.push(r.slice(pre.length));
  }
  if (raros.length) m.avisos.push(`No se usa${raros.length > 1 ? 'n' : ''} ${raros.slice(0, 4).join(', ')}${raros.length > 4 ? ` y ${raros.length - 4} más` : ''}: un mod solo lleva sus JSON, sprites/N.gif, sprites/shiny/N.gif, sistemas/nombre.json, iconos/objeto.png y entrenadores/id.png`);
  const lee = async c => {
    const r = mapa.get(c); if (!r) return undefined; if (fuente.pesa(r) > TOPES.json) { mal(`${c} pesa más de ${TOPES.json / 1e6} MB`); return undefined; }
    try { const o = JSON.parse(new TextDecoder().decode(await fuente.lee(r)).replace(/^\uFEFF/, '')); if (!objeto(o)) throw new Error('tiene que empezar por { y acabar en }'); return o; } catch (e) { mal(`${c} no se puede leer: ${explica(e.message)}`); return undefined; }
  };
  const M = m.manifest = await lee('manifest.json'); if (!M) { if (!m.errores.length) mal('Falta manifest.json'); return m; }
  for (const k of ['id', 'name', 'version']) if (typeof M[k] !== 'string' || !M[k].trim()) mal(`A manifest.json le falta "${k}"`); if (typeof M.id === 'string' && !/^[a-z0-9][a-z0-9_-]{0,59}$/.test(M.id)) mal('El "id" de manifest.json solo puede llevar minúsculas, números, guion y guion bajo');
  if (M.schema_version !== VERSION_ESQUEMA) mal(`"schema_version" es ${J(M.schema_version) ?? 'ninguna'} y este juego lee la ${VERSION_ESQUEMA}`); if (M.game === true) mal('"game" es true: eso es un catálogo completo, no un mod. Pon "game": false');
  if (M.former_ids !== undefined && !(objeto(M.former_ids) && Object.values(M.former_ids).every(v => typeof v === 'string'))) mal('"former_ids" tiene que ser { "id_antiguo": "id_nuevo" }');
  if (typeof M.id === 'string') m.id = M.id; if (typeof M.name === 'string') m.nombre = M.name.slice(0, 80); if (typeof M.version === 'string') m.version = M.version.slice(0, 20); if (m.errores.length) return m;
  await Promise.all([...[...ARCHIVOS, 'game', 'settings', 'trainers', 'relics', 'glosario'].map(async a => { const o = await lee(a + '.json'); if (o) m.json[a] = o; }), ...NOMBRES.map(async n => { const o = await lee(`sistemas/${n}.json`); if (o) m.sistemas[n] = o; })]);
  for (const a of ARCHIVOS) for (const [k, v] of Object.entries(m.json[a] ?? {})) { if (['schema_version', 'note', 'empty', 'own_levels'].includes(k)) continue; if (!tablasDe(a).includes(k)) m.avisos.push(`"${k}" no es una tabla de ${a}.json y no se usa`); else if (!Array.isArray(v) || !v.every(objeto)) mal(`"${k}", en ${a}.json, tiene que ser una lista de filas { … }`); }
  if (m.errores.length) return m;
  const antes = async c => mapa.has('original/' + c) ? await lee('original/' + c) : undefined; await Promise.all([...Object.keys(m.json).map(async a => { const o = await antes(a + '.json'); if (!o) return; const q = ARCHIVOS.includes(a) ? soloCambios(a, m.json[a], o) : cambiado(m.json[a], o); if (q) m.json[a] = q; else delete m.json[a]; }), ...Object.keys(m.sistemas).map(async n => { const o = await antes(`sistemas/${n}.json`); if (!o) return; const q = cambiado(m.sistemas[n], o); if (q) m.sistemas[n] = q; else delete m.sistemas[n]; })]);
  if (m.json.glosario) { m.glosario = leeGlosario(m.json.glosario, t => m.avisos.push(t)); delete m.json.glosario; }
  const S = n => m.sprites[n] ??= {}; await Promise.all([...mapa].map(async ([c, r]) => {
    const s = c.match(/^sprites\/(\d+)(_accion)?\.(gif|json)$/), h = c.match(/^sprites\/shiny\/(\d+)(_accion)?\.gif$/), i = c.match(/^iconos\/(.+)\.(png|gif)$/), t = c.match(/^entrenadores\/(.+?)(_accion)?\.(png|gif)$/); if (t) { if (fuente.pesa(r) > 1e6) m.avisos.push(`${c} pesa más de 1 MB y no se usa`); else (m.entrenadores[t[1]] ??= {})[t[2] ? 'accion' : 'base'] = r; return; } if (i) { if (fuente.pesa(r) > 1e6) m.avisos.push(`${c} pesa más de 1 MB y no se usa`); else m.iconos[i[1]] = r; return; } if (h) { if (fuente.pesa(r) > TOPES.gif) m.avisos.push(`${c} pesa más de ${TOPES.gif / 1e6} MB y no se usa`); else S(h[1])[h[2] ? 'shinyAccion' : 'shiny'] = r; return; } if (!s) return;
    if (s[3] === 'json') { const o = await lee(c); if (o) S(s[1]).meta = delDibujo(o, t => m.avisos.push(`${c}: ${t}`)); } else if (fuente.pesa(r) > TOPES.gif) m.avisos.push(`${c} pesa más de ${TOPES.gif / 1e6} MB: se verá el marcador`); else S(s[1])[s[2] ? 'accion' : 'gif'] = r;
  }));
  m.url = r => fuente.url(r); return m;
}
const explica = t => { const n = t.match(/line (\d+) column (\d+)/); return n ? `hay un error en la línea ${n[1]}, columna ${n[2]} (suele ser una coma o unas comillas)` : /JSON|token|Unexpected|Unterminated|Expected/.test(t) ? 'no es un JSON válido (suele ser una coma o unas comillas que faltan o sobran)' : t; };
// sprites/N.json: medidas, luz y brasas de un dibujo. Todo es opcional y solo se acepta lo que se sabe usar
const RAMPAS = /^[a-z_]{1,20}$/, num = (a, b) => v => Number.isFinite(v) && v >= a && v <= b, AJUSTE = {
  pies: num(0, 1024), alto: num(1, 1024), ancho: num(1, 1024), escala: num(.2, 4), light_power: num(0, 4), light_side: num(-3, 3), embers: v => typeof v === 'string' && RAMPAS.test(v), aura: v => /^#[0-9a-f]{6}$/i.test(v), none: v => v === true,
  cara: v => Array.isArray(v) && v.length === 2 && v.every(num(0, 1024)), luz: v => Array.isArray(v) && v.length === 3 && v.every(num(0, 4)), glow: v => Array.isArray(v) && v.length < 20 && v.every(q => objeto(q) && num(0, 1)(q.v) && [q.above, q.below].every(o => o === undefined || objeto(o) && Object.entries(o).every(([k, n]) => 'rgbxy'.includes(k) && Number.isFinite(n))))
};
export function delDibujo(o, avisa = () => { }) { const s = {}; for (const [k, v] of Object.entries(o)) { if (k === 'note') continue; if (!AJUSTE[k]) avisa(`"${k}" no se usa`); else if (!AJUSTE[k](v)) avisa(`"${k}" no vale`); else s[k] = v; } return s; }

// Las filas de una tabla del mod que no están igual en original/. En las que van por dueño, si cambia una fila cuentan todas las suyas
export function soloCambios(archivo, v, era) {
  const N = { ...v }, igual = (a, b) => J(a) === J(b); for (const t of tablasDe(archivo)) {
    const F = v[t], E = era[t]; if (!Array.isArray(F) || !Array.isArray(E) || t === 'evolution_conditions') continue; const k = DUENO[t];
    if (k) {
      const por = L => { const m = new Map(); for (const r of L) m.has(r[k]) ? m.get(r[k]).push(r) : m.set(r[k], [r]); return m; }, a = por(E), pide = (o, L) => t !== 'evolutions' ? [] : (o.evolution_conditions ?? []).filter(c => L.some(e => e.id === c.evolution_id));
      N[t] = [...por(F)].flatMap(([d, L]) => igual(L, a.get(d)) && igual(pide(v, L), pide(era, L)) ? [] : L); if (t === 'evolutions' && Array.isArray(v.evolution_conditions)) N.evolution_conditions = pide(v, N[t]); continue;
    }
    const a = new Map(E.map(r => [r.id, r])); N[t] = F.flatMap(r => { const o = a.get(r.id); if (!o) return [r]; if (igual(r, o)) return []; return [t === 'assets' || t === 'type_effectiveness' ? r : { id: r.id, ...Object.fromEntries(Object.entries(r).filter(([c, q]) => !igual(q, o[c]))) }]; });
  } return N;
}

// ---------- juntar
const nuevoId = (usados, id) => { let q = id, n = 2; while (usados.has(q)) q = `${id}~${n++}`; usados.add(q); return q; };
// Pone las tablas de un mod encima de T. No cambia T: devuelve otras
export function funde(T, json, avisa = () => { }) {
  const N = { ...T }, vacia = {}; for (const a of ARCHIVOS) for (const [t, L] of Object.entries(json[a]?.empty ?? {})) if (DUENO[t] && Array.isArray(L)) vacia[t] = L; else avisa(`"empty" de ${a}.json no sirve para "${t}"`);
  const da = Object.fromEntries(ARCHIVOS.flatMap(a => tablasDe(a).map(t => [t, json[a]?.[t]]))), cambia = new Map(); // id de evolución en el mod -> el que le toca
  for (const t of Object.keys(TABLAS)) {
    let F = (da[t] ?? []).map(limpio); if (t === 'evolution_conditions') continue; if (!F.length && !vacia[t]) continue; const B = T[t] ?? [];
    if (t === 'assets') { const n = F.length; F = F.filter(r => r.role === 'move_animation' && !r.path); if (F.length < n) avisa('assets.json: solo se usan las animaciones de movimientos. Los dibujos van en sprites/N.gif'); }
    const k = DUENO[t]; if (k) {
      // Todas las filas de ese dueño se cambian por las del mod
      const suyos = new Set([...F.map(r => r[k]), ...(vacia[t] ?? [])]), queda = B.filter(r => !suyos.has(r[k])), usados = new Set(queda.map(r => r.id)), cuenta = new Map();
      if (t === 'evolutions') for (const r of F) if (typeof r.id !== 'string') r.id = `${r.from_creature_id}.${r.to_creature_id}`;
      N[t] = [...queda, ...F.map(r => { const n = (cuenta.get(r[k]) ?? 0) + 1; cuenta.set(r[k], n); if (t === 'move_effects' && r.order === undefined) r.order = n; const id = nuevoId(usados, typeof r.id === 'string' && r.id ? r.id : [r[k], r.form_id, r.type_id ?? r.ability_id ?? r.move_id ?? r.zone_id ?? (t === 'creature_stats' ? 'stats' : n), r.slot === 'unlock' || r.acquisition_method === 'species_unlock' ? 'unlock' : ''].filter((x, i) => x && !(i === 2 && x === r[k])).join('.') + (t === 'move_effects' ? '.' + n : '')); if (t === 'evolutions') cambia.set(r.id, id); return { ...r, id }; })];
      continue;
    }
    // Fila a fila: lo que el mod no nombra se queda como estaba, y un campo a null se borra
    const crudo = da[t] ?? [], clave = t === 'type_effectiveness' ? r => `${r.attacking_type_id}|${r.defending_type_id}` : r => r.id, ix = new Map(B.map((r, i) => [clave(r), i])), S = B.slice(), usados = new Set(B.map(r => r.id));
    F.forEach((r, i) => { const c = clave(r), j = ix.get(c), quita = t === 'assets' ? {} : Object.fromEntries(Object.entries(crudo[i]).filter(([, v]) => v === null)); if (j !== undefined) { const f = { ...S[j], ...r, id: S[j].id }; for (const q of Object.keys(quita)) if (q !== 'id') delete f[q]; S[j] = f; } else { if (r.id === undefined && t === 'type_effectiveness') r.id = nuevoId(usados, c.replace('|', '.')); ix.set(c, S.length); S.push(r); } });
    N[t] = S;
  }
  // Las condiciones van con su evolución: se van las de las que ya no están
  const vivas = new Set(N.evolutions.map(e => e.id)), de = T.evolutions === N.evolutions ? T.evolution_conditions : T.evolution_conditions.filter(c => vivas.has(c.evolution_id) && !cambia.has(c.evolution_id)), U = new Set(de.map(c => c.id)), suyas = (da.evolution_conditions ?? []).map(limpio);
  N.evolution_conditions = [...de.filter(c => !suyas.some(r => r.evolution_id === c.evolution_id && !cambia.has(c.evolution_id))), ...suyas.map((r, i) => { const e = cambia.get(r.evolution_id) ?? r.evolution_id; return { ...r, evolution_id: e, id: nuevoId(U, typeof r.id === 'string' ? r.id : `${e}.${r.kind ?? i}`) }; })]; return N;
}
// Números de settings.json sobre los del juego: solo claves que ya existen y con la misma forma
export function ajusta(A, S, avisa = () => { }, ruta = '') {
  const N = { ...A }; for (const [k, v] of Object.entries(S)) { const r = ruta + k; if (k === 'note') continue; if (!Object.hasOwn(A, k)) avisa(`settings.json: "${r}" no existe y no se usa`); else if (objeto(A[k])) { if (objeto(v)) N[k] = ajusta(A[k], v, avisa, r + '.'); else avisa(`settings.json: "${r}" tiene que ser un grupo { … }`); } else if (typeof v === typeof A[k] && (typeof v !== 'number' || Number.isFinite(v)) && Array.isArray(v) === Array.isArray(A[k]) && (!Array.isArray(v) || v.every(Number.isFinite)) && typeof v !== 'string') N[k] = v; else avisa(`settings.json: "${r}" no vale`); } return N;
}
const cuenta = a => `${a.tabla === 'manifest' || !a.tabla ? '' : a.tabla}${a.id ? ` (${a.id})` : ''}${a.tabla ? ': ' : ''}${a.texto}`;
// Los niveles de evolución del juego han subido. Un mod hecho antes los trae más bajos: valen los de "evolution_levels" (game.json, por número de criatura), y si ahí pone un objeto, ese. Tampoco vale el objeto que pida un mod si el juego pone ahí un nivel.
// No se tocan los de mis_fichas ni los de un mod que lleve "own_levels": true en evolutions.json. Devuelve las condiciones y cuántas han cambiado
export function alDia(T, json, niveles = {}) {
  const suyas = new Set((json.evolutions?.evolutions ?? []).map(e => e.from_creature_id)), num = new Map(T.creatures.map(c => [c.id, c.number])), pide = new Map(T.evolutions.filter(e => suyas.has(e.from_creature_id)).map(e => [e.id, niveles[`${num.get(e.from_creature_id)}>${num.get(e.to_creature_id)}`]])); let n = 0;
  return { L: T.evolution_conditions.map(c => { const v = pide.get(c.evolution_id); if (v === undefined || !(c.kind === 'level' ? !(c.value >= v) : c.kind === 'item' && typeof v === 'number')) return c; n++; return { ...c, kind: typeof v === 'number' ? 'level' : 'item', value: v }; }), n };
}
const masNueva = (a, b) => a.localeCompare(b, 'en', { numeric: true }) > 0;
// Pone los mods sobre el paquete p, en orden: el último manda. El que no vale se queda fuera entero y se dice por qué.
// reglas: { combate, genes, captura, progreso }. Devuelve { p, reglas, textos, iconos, entrenadores, sistemas: [{ sistemas, avisa }] (para aplicaSistemas), glosario, mods: [{ id, nombre, fuente, vale, errores, avisos }], antiguos }
export function aplicaMods(p, mods, reglas) {
  const out = [], vistos = new Set(), capas = [], textos = { trainers: Object.create(null), relics: Object.create(null) }, iconos = {}, entrenadores = Object.create(null), antiguos = {}, sistemas = [], glosario = {}; let R = reglas;
  for (const m of mods) {
    const e = { id: m.id, nombre: m.nombre, version: m.version, fuente: m.fuente, errores: [...m.errores], avisos: [...m.avisos], vale: false }; out.push(e); if (e.errores.length) continue;
    const otro = mods.find(q => q !== m && q.id === m.id && !q.errores.length && masNueva(q.version, m.version)); if (otro) { e.errores.push(`Tienes una versión más nueva, la ${otro.version}, y se usa esa. Esta la puedes quitar`); continue; }
    if (vistos.has(m.id)) { e.errores.push(`Ya hay otro mod con el id "${m.id}"`); continue; }
    try {
      const avisa = t => e.avisos.push(t), T = funde(p.tablas, m.json, avisa), dia = m.id === PROPIO || m.json.evolutions?.own_levels ? null : alDia(T, m.json, p.juego.evolution_levels), g = m.json.game ? Object.fromEntries(Object.entries(m.json.game).filter(([k]) => !['note', 'schema_version'].includes(k))) : {}, juego = { ...p.juego, ...g }, muchas = (m.json.creatures?.creatures?.length ?? 0) * 2 >= p.tablas.creatures.length, nr = m.json.settings ? ajusta(R, Object.fromEntries(Object.entries(m.json.settings).filter(([k]) => k !== 'schema_version')), avisa) : R;
      if (dia?.n) { T.evolution_conditions = dia.L; avisa(`${dia.n} evoluciones llevaban niveles u objetos antiguos y usan los niveles de ahora. Para dejar los del mod, pon "own_levels": true en evolutions.json`); }
      // rival_growth va a medida de las criaturas de su catálogo: si el mod trae las suyas (la mitad o más) y no dice otra cosa, vale lo normal (partida.json)
      if (muchas && !('rival_growth' in g)) delete juego.rival_growth;
      // Un nombre de base que cambia de número o dos criaturas con el mismo número: se explica mejor aquí que en el validador
      const n0 = new Map(p.tablas.creatures.map(c => [c.number, c.id])); for (const c of m.json.creatures?.creatures ?? []) { const d = n0.get(c.number); if (d && c.id !== d && !p.tablas.creatures.some(q => q.id === c.id)) e.errores.push(`"${c.id}" lleva el número ${c.number}, que es de "${d}". Para cambiar esa criatura usa "id": "${d}"; para añadir otra, pon un número libre`); if (e.errores.length > 5) break; } if (e.errores.length) continue;
      const L = valida({ manifest: p.manifest, tablas: T }, { reglas: nr }); if (!hayErrores(L)) L.push(...validaJuego(juego, T)); const F = L.filter(a => a.nivel === 'error'); if (F.length) { e.errores.push(...F.slice(0, 12).map(cuenta), ...(F.length > 12 ? [`…y ${F.length - 12} errores más`] : [])); continue; }
      p = { ...p, tablas: T, juego }; R = nr; vistos.add(m.id); capas.push(m); e.vale = true; Object.assign(antiguos, m.manifest.former_ids ?? {}); Object.assign(glosario, m.glosario); if (Object.keys(m.sistemas ?? {}).length) sistemas.push({ sistemas: m.sistemas, avisa });
      for (const [q, C] of Object.entries(TEXTOS)) for (const [id, o] of Object.entries(m.json[q] ?? {})) if (objeto(o)) for (const [k, v] of Object.entries(o)) if (C[k] && typeof v === 'string') (textos[q][id] ??= {})[k] = v.replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`); else avisa(`${q}.json: "${k}" de "${id}" no se usa`);
      for (const [id, r] of Object.entries(m.iconos)) iconos[id] = m.url(r);
      for (const [id, q] of Object.entries(m.entrenadores ?? {})) { if (!q.base) { e.avisos.push(`entrenadores/${id}_accion.png no se usa sin entrenadores/${id}.png`); continue; } entrenadores[id] = { base: m.url(q.base), accion: q.accion ? m.url(q.accion) : null }; }
    } catch (x) { e.errores.push(`No se ha podido leer: ${x.message}`); }
  }
  // Los dibujos se ponen al final: van por número, y el número ya es el definitivo
  const porNum = new Map(p.tablas.creatures.map(c => [String(c.number), c.id])), dib = {}; capas.forEach(m => { const e = out.find(o => o.fuente === m.fuente && o.vale), sin = []; for (const [n, s] of Object.entries(m.sprites)) { if (n !== '0' && !porNum.has(n)) { sin.push(n); continue; } const d = dib[n] ??= {}; if (s.gif) { d.gif = m.url(s.gif); d.accion = d.shiny = d.shinyAccion = null; d.meta = {}; } if (s.shiny) { d.shiny = m.url(s.shiny); d.shinyAccion = null; } if (s.shinyAccion) d.shinyAccion = m.url(s.shinyAccion); if (s.accion) d.accion = m.url(s.accion); if (s.meta) { d.meta = { ...d.meta, ...s.meta }; if (s.meta.none) { d.gif = d.accion = d.shiny = d.shinyAccion = null; d.quita = true; } } if (s.gif) d.quita = false; } if (sin.length) e?.avisos.push(`Hay dibujos sin criatura con ese número: ${sin.slice(0, 6).join(', ')}${sin.length > 6 ? ` y ${sin.length - 6} más` : ''}`); });
  let A = p.tablas.assets; const fuera = new Set(), nuevas = []; for (const [n, d] of Object.entries(dib)) {
    if (n === '0') { if (d.gif) { fuera.add('#'); nuevas.push({ id: 'mod.0', role: 'placeholder', path: d.gif }); } continue; } const id = porNum.get(n); if (d.gif || d.quita) fuera.add(id);
    if (d.gif) nuevas.push({ id: `mod.${n}.idle`, role: 'idle', path: d.gif, creature_id: id, meta: d.meta }); else if (!d.quita && Object.keys(d.meta ?? {}).length) A = A.map(a => a.creature_id === id && a.role === 'idle' && !a.variant ? { ...a, meta: { ...a.meta, ...d.meta } } : a);
    if (d.accion) for (const [role, frames] of [['attack', [0, 1]], ['hurt', [2, 3]]]) nuevas.push({ id: `mod.${n}.${role}`, role, path: d.accion, creature_id: id, frames });
    if (d.shiny) { const { glow, ...meta } = d.meta ?? {}; nuevas.push({ id: `mod.${n}.shiny`, role: 'idle', variant: SHINY, path: d.shiny, creature_id: id, meta }); if (d.shinyAccion) for (const [role, frames] of [['attack', [0, 1]], ['hurt', [2, 3]]]) nuevas.push({ id: `mod.${n}.shiny.${role}`, role, variant: SHINY, path: d.shinyAccion, creature_id: id, frames }); }
  }
  if (nuevas.length || fuera.size) A = [...A.filter(a => !(a.role === 'placeholder' && fuera.has('#')) && !(a.creature_id && fuera.has(a.creature_id))), ...nuevas]; p = { ...p, tablas: { ...p.tablas, assets: A } };
  return { p, reglas: R, textos, iconos, entrenadores, sistemas, glosario, mods: out, antiguos };
}
// Partida guardada cuando un mod cambia los id: { antiguo: nuevo }. Vale repetirla: solo toca lo que siga con el nombre antiguo
export function migra(meta, antiguos) {
  const K = Object.keys(antiguos).filter(k => k !== antiguos[k]); if (!K.length) return false; const de = i => Object.hasOwn(antiguos, i) ? antiguos[i] : i; let n = 0;
  const lista = (L, f) => { if (!Array.isArray(L)) return L; const S = [...new Set(L.map(f))]; if (J(S) !== J(L)) n++; return S; }, seen = i => typeof i !== 'string' ? i : i.startsWith('m_') ? 'm_' + de(i.slice(2)) : de(i);
  meta.seen = lista(meta.seen, seen); meta.starters = lista(meta.starters, de); meta.buy = lista(meta.buy, i => typeof i === 'string' && i.endsWith('_inicial') ? de(i.slice(0, -8)) + '_inicial' : i);
  for (const t of ['especies', 'veces', 'variantes']) for (const k of K) if (meta[t] && Object.hasOwn(meta[t], k)) { const v = meta[t][k], a = antiguos[k]; delete meta[t][k]; n++; if (!Object.hasOwn(meta[t], a)) meta[t][a] = v; else if (t === 'especies') { if (v.shiny) meta[t][a].shiny = 1; meta[t][a].c = (meta[t][a].c || 0) + (v.c || 0) + (v.gasto || 0); } else if (t === 'veces') meta[t][a] += v; }
  for (const r of Array.isArray(meta.records) ? meta.records : []) for (const c of r.equipo || []) if (de(c.id) !== c.id) { c.id = de(c.id); n++; }
  return n > 0;
}
