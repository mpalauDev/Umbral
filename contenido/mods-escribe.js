// El camino contrario a "funde": de las tablas editadas a los archivos de un mod. Solo lleva lo que cambia respecto a lo que hay debajo,
// así que una versión nueva del juego sigue trayendo lo suyo.
import { ARCHIVOS, TABLAS, VERSION_ESQUEMA, tablasDe } from './esquema.js';
import { DUENO } from './mods.js';
const J = JSON.stringify, util = (t, r) => Object.fromEntries(Object.keys(TABLAS[t].col).filter(k => r[k] !== undefined && r[k] !== null && r[k] !== '' && r[k] !== TABLAS[t].col[k].def).map(k => [k, r[k]]));
const agrupa = (F, k) => { const m = new Map(); for (const r of F ?? []) (m.get(r[k]) ?? m.set(r[k], []).get(r[k])).push(r); return m; }, sinId = (t, L) => J(L.map(r => { const { id, ...q } = util(t, r); return J(q); }).sort());
// Filas de T1 que no están igual en T0: { tabla: [filas], empty: { tabla: [dueños que se quedan sin nada] } }
export function cambiosDe(T0, T1) {
  const N = {}, empty = {}, conds = T => agrupa(T.evolution_conditions, 'evolution_id'), c0 = conds(T0), c1 = conds(T1);
  for (const t of Object.keys(TABLAS)) {
    if (t === 'evolution_conditions' || t === 'assets') continue; const k = DUENO[t], F = N[t] = [];
    if (k) {
      const a = agrupa(T0[t], k), b = agrupa(T1[t], k), marca = (L, c) => sinId(t, L ?? []) + (t === 'evolutions' ? J((L ?? []).map(e => [e.to_creature_id, sinId('evolution_conditions', (c.get(e.id) ?? []).map(({ evolution_id, ...q }) => q))]).sort()) : '');
      for (const [d, L] of b) if (marca(L, c1) !== marca(a.get(d), c0)) F.push(...L.map(r => util(t, r))); for (const d of a.keys()) if (!b.has(d)) (empty[t] ??= []).push(d); continue;
    }
    const a = new Map((T0[t] ?? []).map(r => [r.id, util(t, r)])); for (const r of T1[t] ?? []) {
      const q = util(t, r), v = a.get(r.id); if (!v) { F.push(q); continue; } const d = { id: r.id }; for (const c of new Set([...Object.keys(v), ...Object.keys(q)])) if (J(v[c]) !== J(q[c])) d[c] = q[c] ?? TABLAS[t].col[c].def ?? null; if (Object.keys(d).length > 1) F.push(d);
    }
  }
  const suyas = new Set(N.evolutions.map(e => e.id)); N.evolution_conditions = (T1.evolution_conditions ?? []).filter(c => suyas.has(c.evolution_id)).map(r => util('evolution_conditions', r)); return { tablas: N, empty };
}
// Un archivo del mod, con una fila por línea
export function escribeMod(archivo, { tablas, empty }, nota) {
  const T = tablasDe(archivo), L = T.filter(t => tablas[t]?.length).map(t => `  ${J(t)}: [\n${tablas[t].map(r => '    ' + J(r)).join(',\n')}\n  ]`), E = Object.fromEntries(T.filter(t => empty[t]?.length).map(t => [t, empty[t]]));
  return `{\n${[`  "schema_version": ${VERSION_ESQUEMA}`, ...(nota ? [`  "note": ${J(nota)}`] : []), ...(archivo === 'evolutions' && tablas.evolutions?.length ? ['  "own_levels": true'] : []), ...(Object.keys(E).length ? [`  "empty": ${J(E)}`] : []), ...L].join(',\n')}\n}\n`;
}
// Los archivos que hay que escribir para que el mod, puesto sobre T0, dé T1: [[archivo, texto]]. antes: los JSON que ya tenía.
// Tipos y dibujos no se editan desde el juego, así que esos archivos no se tocan
export function archivosDe(T0, T1, antes = {}) {
  const C = cambiosDe(T0, T1), out = []; for (const a of ARCHIVOS) {
    if (['types', 'assets', 'natures', 'items'].includes(a)) continue; const hay = tablasDe(a).some(t => C.tablas[t]?.length || C.empty[t]?.length); if (!hay && !antes[a]) continue;
    const s = escribeMod(a, C, antes[a]?.note); if (!antes[a] || J(JSON.parse(s)) !== J(antes[a])) out.push([a + '.json', s]);
  } return out;
}
