// Va dentro del marco aislado, antes que el juego. Allí el navegador no deja usar localStorage, sessionStorage ni IndexedDB: esto los imita
// y le pasa lo que se guarda a la página de fuera (portada.js), que decide si lo acepta.
(() => {
  'use strict';
  if (window === top) { const p = location.pathname.split('/').pop(); location.replace('./' + (p && p !== 'index.html' ? '?p=' + encodeURIComponent(p) : '')); return; }
  let D; try { D = JSON.parse(window.name); } catch { /* nada guardado */ } D = { local: { ...D?.local }, sesion: { ...D?.sesion } };
  const fuera = m => parent.postMessage(m, new URL(document.baseURI).origin), copia = () => { window.name = JSON.stringify(D); }; // window.name aguanta las recargas del marco
  const almacen = (cual, avisa) => { const T = new Map(Object.entries(D[cual])), pon = (k, v) => { if (v === null) { T.delete(k); delete D[cual][k]; } else { T.set(k, v); D[cual][k] = v; } copia(); avisa?.(k, v); }; return { getItem: k => T.get(String(k)) ?? null, setItem: (k, v) => pon(String(k), String(v)), removeItem: k => { if (T.has(String(k))) pon(String(k), null); }, clear: () => { for (const k of [...T.keys()]) pon(k, null); }, key: i => [...T.keys()][i] ?? null, get length() { return T.size; } }; };
  const define = (n, v) => Object.defineProperty(window, n, { value: v, configurable: true });
  define('localStorage', almacen('local', (k, v) => fuera({ umbral: 'guarda', k, v }))); define('sessionStorage', almacen('sesion'));

  // Solo lo que usa contenido/mods-origen.js: un almacén, "zips", con getAll, get, put y delete
  let n = 0; const E = new Map(); addEventListener('message', e => { if (e.source !== parent || e.data?.umbral !== 'mods') return; const f = E.get(e.data.n); E.delete(e.data.n); f?.(e.data); });
  const pide = (op, dato) => { const r = { result: undefined, error: null }; E.set(++n, m => { if ('mal' in m) { r.error = new Error(m.mal); r.onerror?.({ target: r }); } else { r.result = m.ok; r.onsuccess?.({ target: r }); } }); try { fuera({ umbral: 'mods', n, op, dato }); } catch (x) { const f = E.get(n); E.delete(n); queueMicrotask(() => f({ mal: x.message })); } return r; };
  const zips = { getAll: () => pide('getAll'), get: k => pide('get', k), put: v => pide('put', v), delete: k => pide('delete', k) };
  define('indexedDB', { open(nombre) { const r = { result: null, error: null }; queueMicrotask(() => { if (nombre === 'umbral-mods') { r.result = { transaction: () => ({ objectStore: () => zips }) }; r.onsuccess?.({ target: r }); } else { r.error = new Error('En la web no se guardan catálogos importados'); r.onerror?.({ target: r }); } }); return r; } });

  // Desde un marco aislado, una imagen solo se puede leer píxel a píxel si se pide con CORS
  const Imagen = window.Image; window.Image = function (w, h) { const i = new Imagen(w, h); i.crossOrigin = 'anonymous'; return i; }; window.Image.prototype = Imagen.prototype;
  // El juego enseña «Buscar actualizaciones» si existe esto
  define('umbralWeb', { actualizaciones: () => fuera({ umbral: 'actualizaciones' }) });
})();
