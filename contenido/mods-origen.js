// De dónde salen los mods: la carpeta mods/ del juego (mods/indice.json, que escribe el servidor al vuelo) y los .zip importados desde el menú, que se guardan en este navegador.
import { abreZip } from './zip.js';
import { leeMod, PROPIO } from './mods.js';
import { local } from './cambios.js';
const CLAVE = 'umbral-mods', tipo = r => ({ gif: 'image/gif', png: 'image/png' }[r.split('.').pop().toLowerCase()] ?? 'application/octet-stream'), ruta = r => r.split('/').map(encodeURIComponent).join('/');
// Orden y activos: { orden: [fuente], no: [fuente] }. Un mod nuevo entra activo y el último, pero por debajo de mis_fichas
export const leeOrden = (a = local()) => { try { const o = JSON.parse(a?.getItem(CLAVE)); return { orden: Array.isArray(o?.orden) ? o.orden : [], no: Array.isArray(o?.no) ? o.no : [] }; } catch { return { orden: [], no: [] }; } };
export const guardaOrden = (o, a = local()) => { try { a?.setItem(CLAVE, JSON.stringify(o)); } catch { /* sin almacén vale para esta vez */ } };
export function ordena(nombres, { orden }) { const p = n => { const i = orden.indexOf(n); return i < 0 ? n === PROPIO ? 1e9 : 1e6 : i; }; return [...nombres].sort((a, b) => p(a) - p(b) || (a < b ? -1 : 1)); }

export const deCarpeta = ({ nombre, archivos }) => { const T = new Map(archivos); return { nombre, rutas: [...T.keys()], pesa: r => T.get(r) ?? 0, url: r => `/mods/${ruta(nombre)}/${ruta(r)}`, lee: async r => { const q = await fetch(`mods/${ruta(nombre)}/${ruta(r)}`, { cache: 'no-cache' }); if (!q.ok) throw new Error('no se encuentra'); return new Uint8Array(await q.arrayBuffer()); } }; };
// Las imágenes de un .zip se sacan una vez y se dan como blob: así el resto del juego las pide igual que un archivo
export async function deZip(nombre, buf) { const z = await abreZip(buf), U = new Map(); return { nombre, rutas: z.rutas, pesa: z.pesa, lee: z.lee, url: r => U.get(r) ?? '', prepara: async L => { for (const r of L) if (!U.has(r)) try { U.set(r, URL.createObjectURL(new Blob([await z.lee(r)], { type: tipo(r) }))); } catch { /* un dibujo roto sale como el marcador */ } } }; }

// Un mod guardado archivo a archivo en este navegador: lo que se edita desde el juego cuando no hay carpeta donde escribir. archivos: { ruta: bytes }
export function deMemoria({ nombre, archivos }) { const U = new Map(), T = new Map(Object.entries(archivos)); return { nombre, rutas: [...T.keys()], pesa: r => T.get(r)?.length ?? 0, lee: async r => T.get(r), url: r => U.get(r) ?? U.set(r, URL.createObjectURL(new Blob([T.get(r)], { type: tipo(r) }))).get(r) }; }

// ---------- .zip importados (IndexedDB)
const pide = r => new Promise((ok, mal) => { r.onsuccess = () => ok(r.result); r.onerror = () => mal(r.error); });
let bd; const abre = () => bd ??= new Promise((ok, mal) => { const r = indexedDB.open('umbral-mods', 1); r.onupgradeneeded = () => r.result.createObjectStore('zips', { keyPath: 'nombre' }); r.onsuccess = () => ok(r.result); r.onerror = () => mal(r.error); });
const almacen = async m => (await abre()).transaction('zips', m).objectStore('zips');
export const importados = async () => { try { return await pide((await almacen('readonly')).getAll()); } catch { return []; } };
export const guardaZip = async (nombre, datos) => pide((await almacen('readwrite')).put({ nombre, datos }));
// Añade o cambia archivos de un mod de este navegador. L: [[ruta, bytes]]
export async function guardaArchivos(nombre, L) { const z = await pide((await almacen('readonly')).get(nombre)); return pide((await almacen('readwrite')).put({ nombre, archivos: { ...z?.archivos, ...Object.fromEntries(L) } })); }
export const borraZip = async nombre => pide((await almacen('readwrite')).delete(nombre));

// Todas las fuentes que hay: { nombre, donde: 'carpeta' | 'navegador', abre() }. En una web publicada nadie puede escribir en mods/: su indice.json lleva "solo_lectura": true y sus mods "fijo": true, y lo que se edite se queda en el navegador
export async function fuentes() {
  let L = []; try { const r = await fetch('mods/indice.json', { cache: 'no-cache' }); if (r.ok) L = (await r.json()).mods ?? []; } catch { /* sin servidor que las cuente no hay carpeta de mods */ }
  const F = L.filter(m => m && typeof m.nombre === 'string').map(m => ({ nombre: m.nombre, donde: 'carpeta', suelto: m.tipo !== 'zip' && !m.fijo, abre: async () => m.tipo === 'zip' ? deZip(m.nombre, await (await fetch('mods/' + ruta(m.nombre), { cache: 'no-cache' })).arrayBuffer()) : deCarpeta(m) })), hay = new Set(F.map(f => f.nombre));
  for (const z of await importados()) if (!hay.has(z.nombre)) F.push({ nombre: z.nombre, donde: 'navegador', suelto: !!z.archivos, abre: async () => z.archivos ? deMemoria(z) : deZip(z.nombre, z.datos) }); return F;
}
// Lee las fuentes activas en orden. Devuelve { mods, todas: [{ nombre, donde, activo }] }
export async function leeMods() {
  const F = await fuentes(), o = leeOrden(), por = new Map(F.map(f => [f.nombre, f])), todas = ordena(por.keys(), o).map(n => ({ nombre: n, donde: por.get(n).donde, suelto: por.get(n).suelto, activo: !o.no.includes(n) })), mods = [];
  for (const f of todas) if (f.activo) mods.push(await leeUno(por.get(f.nombre))); return { mods, todas };
}
// dibujos: false si solo se quiere saber qué trae, sin sacar las imágenes de un .zip
export async function leeUno(f, dibujos = true) {
  try { const q = await f.abre(), m = await leeMod(q); if (dibujos) await q.prepara?.([...Object.values(m.sprites).flatMap(s => [s.gif, s.accion, s.shiny, s.shinyAccion]), ...Object.values(m.iconos), ...Object.values(m.entrenadores).flatMap(t => [t.base, t.accion])].filter(Boolean)); return m; }
  catch (e) { return { fuente: f.nombre, id: null, nombre: f.nombre, version: '', manifest: null, json: {}, sistemas: {}, glosario: {}, sprites: {}, iconos: {}, entrenadores: {}, errores: [e.message], avisos: [] }; }
}
