// Cargador de paquetes de contenido: detecta, lee, valida y activa catálogos. El motor nunca abre un archivo por su cuenta.
// Hay dos orígenes: la carpeta paquetes/ (paquetes/indice.json dice cuáles) y la base de datos local, con los importados.
import { ARCHIVOS, OPCIONALES, TABLAS, tablasDe, vacias } from './esquema.js';
import { leeCambios, aplica, borraCambios, local } from './cambios.js';
import { valida, validaJuego, hayErrores } from './validador.js';
import { listaBase, leeBase } from './base.js';
export const POR_DEFECTO = 'umbral', CLAVE = 'umbral-catalogo';
const mal = (texto, tabla = 'paquete') => ({ nivel: 'error', tabla, id: null, texto });

// Junta archivos sueltos ({ nombre: objeto }) en un paquete. Lo que no se pueda usar queda en avisos
export function arma(archivos, avisos = []) {
  const tablas = vacias(); for (const a of ARCHIVOS) { const o = archivos[a]; if (!o && OPCIONALES.includes(a)) continue; if (!o || typeof o !== 'object') { avisos.push(mal(`Falta ${a}.json`, a)); continue; } for (const t of tablasDe(a)) if (o[t] !== undefined) tablas[t] = o[t]; else if (!TABLAS[t].opcional) avisos.push(mal(`A ${a}.json le falta "${t}"`, t)); for (const k of Object.keys(o)) if (!['schema_version', 'note'].includes(k) && !tablasDe(a).includes(k)) avisos.push({ nivel: 'aviso', tabla: a, id: null, texto: `"${k}" no es una tabla de ${a}.json` }); }
  return { manifest: archivos.manifest ?? null, juego: archivos.game ?? null, tablas, avisos };
}
// lee(ruta) devuelve el objeto del JSON, o null si no existe
export const leeWeb = async ruta => { const r = await fetch(ruta, { cache: 'no-cache' }); if (r.status === 404) return null; if (!r.ok) throw new Error(`${ruta}: ${r.status}`); try { return await r.json(); } catch { throw new Error(`${ruta} no es un JSON válido`); } };
export async function leeCarpeta(id, lee = leeWeb) {
  const avisos = [], uno = async n => { try { return await lee(`paquetes/${id}/${n}.json`); } catch (e) { avisos.push(mal(e.message, n)); return null; } }, N = ['manifest', ...ARCHIVOS]; const R = await Promise.all(N.map(uno)), archivos = Object.fromEntries(N.map((n, i) => [n, R[i]]));
  if (archivos.manifest?.game) archivos.game = await uno('game'); return arma(archivos, avisos);
}
// Un catálogo sin natures.json o sin items.json usa los del juego, menos los objetos que hablen de estados o tipos que él no tiene
export async function presta(p, lee, reglas) {
  const T = { ...p.tablas }; for (const a of OPCIONALES) if (tablasDe(a).every(t => !T[t]?.length)) { let o = null; try { o = await lee(`paquetes/${POR_DEFECTO}/${a}.json`); } catch { /* sin ellos */ } for (const t of tablasDe(a)) if (o?.[t]) T[t] = o[t]; }
  if (T.items !== p.tablas.items) { const hay = new Set(T.status_conditions.map(e => e.id)), solo = o => Array.isArray(o.cures) ? { ...o, cures: o.cures.filter(e => hay.has(e)) } : o; T.items = T.items.map(solo).filter((o, i, L) => !(L[i].cures && !L[i].cures.length)); const malos = new Set(valida({ manifest: p.manifest, tablas: T }, { reglas }).filter(a => a.nivel === 'error' && a.tabla === 'items').map(a => a.id)); T.items = T.items.filter(o => !malos.has(o.id)); }
  // Un catálogo con objetos propios pero sin bolas usa las del juego: sin ellas no se podría capturar
  if (!T.items.some(o => o.capture_power > 0 || o.capture_always)) { let o = null; try { o = await lee(`paquetes/${POR_DEFECTO}/items.json`); } catch { /* sin ellas */ } const hay = new Set(T.items.map(q => q.id)); T.items = [...T.items, ...(o?.items ?? []).filter(q => q.capture_power > 0 && !hay.has(q.id))]; }
  return T;
}
export function revisa(p, reglas) { const L = [...p.avisos ?? [], ...valida(p, { reglas })]; if (!hayErrores(L)) L.push(...validaJuego(p.juego, p.tablas)); return L; }

export class Catalogos {
  constructor({ lee = leeWeb, reglas = null, base = true, almacen = local() } = {}) { Object.assign(this, { lee, reglas, base, almacen }); }
  // [{ id, origen }]. Si un importado se llama como uno de la carpeta, manda el de la carpeta
  async detecta() { let L = []; try { L = (await this.lee('paquetes/indice.json'))?.paquetes ?? []; } catch { /* sin índice queda el de siempre */ } if (!L.includes(POR_DEFECTO)) L = [POR_DEFECTO, ...L]; const out = L.map(id => ({ id, origen: 'carpeta' })); if (this.base) for (const id of await listaBase()) if (!L.includes(id)) out.push({ id, origen: 'base' }); return out; }
  async lee1({ id, origen }) { const p = origen === 'base' ? { avisos: [], ...await leeBase(id) } : await leeCarpeta(id, this.lee); if (p.manifest && p.manifest.id !== id) p.avisos.push(mal(`El manifest dice que es "${p.manifest.id}", pero está guardado como "${id}"`, 'manifest')); if (id !== POR_DEFECTO && p.manifest) p.tablas = await presta(p, this.lee, this.reglas); return { id, origen, ...p }; }
  // Lee y valida un paquete: { id, origen, manifest, juego, tablas, avisos, vale }
  // Si en este navegador hay fichas editadas de un paquete de la carpeta, se ponen encima. originales: las tablas sin esos cambios; nota: por qué no se han podido usar
  async abre(ref) {
    let p; try { p = await this.lee1(ref); } catch (e) { return { ...ref, manifest: null, juego: null, tablas: vacias(), originales: vacias(), avisos: [mal(e.message)], vale: false }; }
    p.originales = p.tablas; const c = p.origen === 'carpeta' && leeCambios(p.id, this.almacen);
    if (c) { const q = { ...p, tablas: aplica(p.tablas, c), cambiado: true }; q.avisos = revisa(q, this.reglas); if (!hayErrores(q.avisos)) return { ...q, vale: true }; p.nota = 'Las fichas que editaste en este navegador no encajan con esta versión del juego. Se usan las originales'; }
    p.avisos = revisa(p, this.reglas); p.vale = !hayErrores(p.avisos); return p;
  }
  olvidaCambios(id) { borraCambios(id, this.almacen); }
  // Selección guardada: { id, version }
  get elegido() { try { return JSON.parse(this.almacen?.getItem(CLAVE)) || { id: POR_DEFECTO }; } catch { return { id: POR_DEFECTO }; } }
  elige(id, version) { if (id === POR_DEFECTO && !version) this.almacen?.removeItem(CLAVE); else this.almacen?.setItem(CLAVE, JSON.stringify({ id, ...(version ? { version } : {}) })); }
  // El catálogo activo. Si tiene errores o ya no está, se usa el de siempre y "aviso" cuenta por qué
  async activo() {
    const e = this.elegido, L = await this.detecta(), ref = L.find(p => p.id === e.id); let aviso = null, p = ref && await this.abre(ref);
    if (!p?.vale) { aviso = !ref ? `El catálogo "${e.id}" ya no está` : `El catálogo "${p.manifest?.name ?? e.id}" tiene errores`; const fallo = p; if (e.id !== POR_DEFECTO) p = await this.abre({ id: POR_DEFECTO, origen: 'carpeta' }); if (!p?.vale) throw Object.assign(new Error('El catálogo del juego tiene errores'), { avisos: (p ?? fallo)?.avisos ?? [] }); }
    return { ...p, version: p.manifest.content_versions?.includes(e.version) ? e.version : p.manifest.default_content_version ?? p.manifest.content_versions?.[0] ?? null, aviso, cuantos: L.length };
  }
}
