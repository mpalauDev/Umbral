// Fichas editadas desde el juego cuando no se puede escribir en sus archivos (la demo de la web, por ejemplo). Se guardan en el navegador
// solo las filas que cambian, así que una versión nueva del juego sigue trayendo lo suyo: { tabla: { id: fila, o null si se ha quitado } }.
import { TABLAS } from './esquema.js';
// El almacén del navegador, o null si no deja usarlo (hay marcos y modos privados en los que solo mencionarlo ya da error)
export const local = () => { try { return globalThis.localStorage ?? null; } catch { return null; } };
const CLAVE = 'umbral-fichas:', igual = (t, a, b) => { const v = r => JSON.stringify(Object.entries(r).filter(([k, x]) => x !== undefined && x !== null && x !== '' && x !== TABLAS[t].col[k]?.def).sort(([p], [q]) => p < q ? -1 : 1)); return v(a) === v(b); };
export function diferencia(T0, T1) {
  const C = {}; for (const t of Object.keys(T1)) { if (T1[t] === T0[t]) continue; const a = new Map((T0[t] ?? []).map(r => [r.id, r])), d = {}; for (const r of T1[t]) { const v = a.get(r.id); if (!v || !igual(t, v, r)) d[r.id] = r; a.delete(r.id); } for (const id of a.keys()) d[id] = null; if (Object.keys(d).length) C[t] = d; }
  return C;
}
export function aplica(T, C) { const N = { ...T }; for (const [t, d] of Object.entries(C)) if (Array.isArray(T[t])) { const q = new Map(Object.entries(d)), F = []; for (const r of T[t]) { if (!q.has(r.id)) F.push(r); else if (q.get(r.id)) F.push(q.get(r.id)); q.delete(r.id); } for (const r of q.values()) if (r) F.push(r); N[t] = F; } return N; }
export function leeCambios(id, almacen = local()) { try { const c = JSON.parse(almacen?.getItem(CLAVE + id)?.replace(/sprites\/0+(?=\d)/g, 'sprites/') ?? null); /* antes los dibujos llevaban ceros delante */ return c && typeof c === 'object' ? c : null; } catch { return null; } }
export function borraCambios(id, almacen = local()) { try { almacen?.removeItem(CLAVE + id); } catch { /* sin almacén no hay nada que borrar */ } }
export function guardaCambios(id, T0, T1, almacen = local()) { const C = diferencia(T0, T1); if (Object.keys(C).length) almacen.setItem(CLAVE + id, JSON.stringify(C)); else borraCambios(id, almacen); }
