// Base de datos local (IndexedDB) para los paquetes importados desde catalogos.html. Los de la carpeta paquetes/ no pasan por aquí.
// "paquetes" guarda manifest y game.json; hay un almacén por tabla del modelo, con clave [paquete, id] e índices por cada clave foránea.
import { TABLAS, vacias } from './esquema.js';
const NOMBRE = 'umbral-contenido', V = 2, T = Object.keys(TABLAS), pide = r => new Promise((ok, mal) => { r.onsuccess = () => ok(r.result); r.onerror = () => mal(r.error); });
let bd; const abre = () => bd ??= new Promise((ok, mal) => {
  const r = indexedDB.open(NOMBRE, V); r.onerror = () => mal(r.error); r.onsuccess = () => ok(r.result);
  r.onupgradeneeded = () => { const d = r.result, hay = n => d.objectStoreNames.contains(n); if (!hay('paquetes')) d.createObjectStore('paquetes', { keyPath: 'id' }); for (const t of T) if (!hay(t)) { const s = d.createObjectStore(t, { keyPath: ['pack_id', 'id'] }); s.createIndex('pack_id', 'pack_id'); for (const [k, c] of Object.entries(TABLAS[t].col)) if (c.fk) s.createIndex(k, ['pack_id', k]); } };
});
const fin = x => new Promise((ok, mal) => { x.oncomplete = () => ok(); x.onerror = x.onabort = () => mal(x.error); });
const rango = id => IDBKeyRange.only(id);
export async function listaBase() { try { return (await pide((await abre()).transaction('paquetes').objectStore('paquetes').getAll())).map(p => p.id); } catch { return []; } }
export async function leeBase(id) { const x = (await abre()).transaction(['paquetes', ...T]), p = await pide(x.objectStore('paquetes').get(id)); if (!p) throw new Error(`El paquete "${id}" no está en la base de datos`); const tablas = vacias(); await Promise.all(T.map(async t => { tablas[t] = (await pide(x.objectStore(t).index('pack_id').getAll(rango(id)))).sort((a, b) => a._n - b._n).map(({ pack_id, _n, ...r }) => r); })); return { manifest: p.manifest, juego: p.juego, tablas }; }
// Todo o nada: si una fila falla, el paquete anterior se queda como estaba
export async function guardaBase({ manifest, juego, tablas }) { const x = (await abre()).transaction(['paquetes', ...T], 'readwrite'), f = fin(x); borraFilas(x, manifest.id); x.objectStore('paquetes').put({ id: manifest.id, manifest, juego: juego ?? null }); for (const t of T) tablas[t].forEach((r, i) => x.objectStore(t).put({ ...r, pack_id: manifest.id, _n: i })); await f; }
const borraFilas = (x, id) => { for (const t of T) x.objectStore(t).delete(IDBKeyRange.bound([id], [id, []])); };
export async function borraBase(id) { const x = (await abre()).transaction(['paquetes', ...T], 'readwrite'), f = fin(x); borraFilas(x, id); x.objectStore('paquetes').delete(id); await f; }
