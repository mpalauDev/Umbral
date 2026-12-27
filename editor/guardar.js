// Dónde acaba lo que se edita. Lo del juego base va a un mod (conMods y guardaMod); lo de otro catálogo, a su sitio (guarda), que devuelve 'archivos' (JUGAR.bat y EDITOR.bat: se escribe en la carpeta del juego), 'base' (un catálogo importado)
// o 'navegador' (la web: no hay dónde escribir, así que los cambios se quedan en este navegador; ver contenido/cambios.js).
import { ARCHIVOS, escribeArchivo } from '../contenido/esquema.js';
import { guardaBase } from '../contenido/base.js';
import { guardaCambios, borraCambios } from '../contenido/cambios.js';
import { leeMods, guardaArchivos } from '../contenido/mods-origen.js';
import { aplicaMods, PROPIO } from '../contenido/mods.js';
import { archivosDe } from '../contenido/mods-escribe.js';
const EDITABLES = ARCHIVOS.filter(a => a !== 'types'), comoTexto = f => new Promise((ok, mal) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = () => mal(r.error); r.readAsDataURL(f); });
const sube = (ruta, cuerpo) => fetch(ruta, { method: 'PUT', headers: { 'X-Umbral': 'editor' }, body: cuerpo });
// [[archivo, texto]] de los que cambian respecto a los del juego
export const cambiados = (P, T) => EDITABLES.map(a => [`${a}.json`, escribeArchivo(a, T)]).filter(([a, t]) => t !== escribeArchivo(a.slice(0, -5), P.originales));
export function descarga(L) { for (const [nombre, cuerpo] of L) { const a = document.createElement('a'), url = URL.createObjectURL(new Blob([cuerpo])); a.href = url; a.download = nombre; a.click(); setTimeout(() => URL.revokeObjectURL(url), 5000); } }

// P: el paquete abierto. T: sus tablas nuevas. gifs: [[id del recurso, File, ruta]]
export async function guarda(P, T, gifs) {
  const dentro = async () => { const q = new Map(); for (const [id, f] of gifs) q.set(id, await comoTexto(f)); return q.size ? { ...T, assets: T.assets.map(a => { if (!q.has(a.id)) return a; const { frames, ...r } = a; return { ...r, path: q.get(a.id) }; }) } : T; };
  if (P.origen === 'base') { T = await dentro(); await guardaBase({ manifest: P.manifest, juego: P.juego, tablas: T }); return { donde: 'base', tablas: T }; }
  const L = [...gifs.map(([, f, ruta]) => [ruta, f]), ...cambiados(P, T).map(([a, t]) => [`paquetes/${P.id}/${a}`, t])];
  for (const [i, [ruta, cuerpo]] of L.entries()) {
    let r = null; try { r = await sube(ruta, cuerpo); } catch { /* sin servidor */ }
    if (r?.status === 204) continue; // lo que responde servidor.ps1 cuando ha escrito el archivo
    if (i) throw new Error(`No se ha podido escribir ${ruta}. Los archivos anteriores sí se han guardado: vuelve a intentarlo`);
    T = await dentro(); try { guardaCambios(P.id, P.originales, T); } catch { throw new Error('El navegador no deja guardar más. Descarga los archivos para no perder los cambios'); } return { donde: 'navegador', tablas: T };
  }
  borraCambios(P.id); return { donde: 'archivos', tablas: T };
}

// ---------- el juego base se edita con un mod
const MANIFEST = JSON.stringify({ id: PROPIO, name: 'Mis fichas', version: '1.0.0', schema_version: 1, game: false }, null, 2) + '\n', bytes = t => new TextEncoder().encode(t);
// Prepara P para editar: pone los mods activos y elige en cuál se escribe. Si el último es una carpeta, en ese; si no, en "mis_fichas", que se crea.
// P.mod: { nombre, donde, json, nuevo, metas }. P.originales queda como lo que hay debajo de él
export async function conMods(P, reglas) {
  let mods = [], todas = []; try { ({ mods, todas } = await leeMods()); } catch { /* sin mods */ }
  const T0 = P.tablas, todo = aplicaMods(P, mods, reglas), u = todo.mods.filter(m => m.vale).at(-1), f = todas.find(q => q.nombre === u?.fuente), suyo = f?.suelto ? u.fuente : null, m = mods.find(q => q.fuente === suyo);
  P.originales = suyo ? aplicaMods({ ...P, tablas: T0 }, mods.filter(q => q !== m), reglas).p.tablas : todo.p.tablas; P.tablas = todo.p.tablas; P.juego = todo.p.juego;
  const sirve = await fetch('mods/indice.json', { cache: 'no-cache' }).then(async r => r.ok && !(await r.json()).solo_lectura).catch(() => false);
  P.mod = { nombre: suyo ?? PROPIO, donde: suyo ? f.donde : sirve ? 'carpeta' : 'navegador', json: { ...m?.json }, nuevo: !suyo, metas: new Set(Object.entries(m?.sprites ?? {}).filter(([, s]) => s.meta).map(([n]) => n)) }; P.cambiado = P.mod.donde === 'navegador' && !!suyo;
}
export const paraDescargar = P => [['manifest.json', MANIFEST], ...archivosDe(P.originales, P.tablas)];
// gifs: { número: archivo }. sinGif: números a los que se les quita el dibujo
export async function guardaMod(P, T, gifs, sinGif) {
  const X = P.mod, C = archivosDe(P.originales, T, X.json), L = C.map(([a, t]) => [a, bytes(t)]);
  for (const [n, f] of Object.entries(gifs)) { L.push([`sprites/${n}.gif`, new Uint8Array(await f.arrayBuffer())]); if (X.metas.has(n)) L.push([`sprites/${n}.json`, bytes('{}\n')]); }
  for (const n of sinGif) L.push([`sprites/${n}.json`, bytes('{ "none": true }\n')]);
  if (X.nuevo) L.unshift(['manifest.json', bytes(MANIFEST)]);
  if (X.donde === 'navegador') try { await guardaArchivos(X.nombre, L); P.cambiado = true; } catch { throw new Error('El navegador no deja guardar más. Descarga los archivos para no perder los cambios'); }
  else for (const [i, [ruta, cuerpo]] of L.entries()) {
    let r = null; try { r = await sube(`mods/${X.nombre}/${ruta}`, cuerpo); } catch { /* sin servidor */ } if (r?.status === 204) continue;
    throw new Error(i ? `No se ha podido escribir mods/${X.nombre}/${ruta}. Los archivos anteriores sí se han guardado: vuelve a intentarlo` : `No se puede escribir en mods/${X.nombre}. Comprueba que el juego está abierto con JUGAR.bat y que el nombre de la carpeta lleva solo minúsculas, números y guiones`);
  }
  X.nuevo = false; for (const [a, t] of C) X.json[a.slice(0, -5)] = JSON.parse(t); for (const n of sinGif) X.metas.add(String(n));
  const nuevo = new Map(Object.entries(gifs).map(([n, f]) => [T.creatures.find(c => c.number === +n)?.id, X.donde === 'carpeta' ? `/mods/${X.nombre}/sprites/${n}.gif?v=${Date.now()}` : URL.createObjectURL(f)]));
  return { donde: X.donde, tablas: { ...T, assets: T.assets.map(a => { if (a.role !== 'idle' || !nuevo.has(a.creature_id)) return a; const { frames, ...r } = a; return { ...r, path: nuevo.get(a.creature_id) }; }) } };
}
