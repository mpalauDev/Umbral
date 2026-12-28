// Página que envuelve el juego en la web pública. El juego va en un marco aislado (sandbox sin allow-same-origin): no ve las sesiones ni los datos
// de otras webs que compartan dirección con él. Aquí solo se le guarda lo suyo y se piden las actualizaciones. Este archivo NO se publica desde main.
(() => {
  'use strict';
  const $ = id => document.getElementById(id), MIO = /^umbral(?![a-z0-9])/, CLAVE = 'actualizador-clave', API = '_web/api/', TOPE = 4e6;
  const quiere = new URLSearchParams(location.search), PAGINAS = ['index.html', 'catalogos.html', 'editor.html'], pagina = PAGINAS.includes(quiere.get('p')) ? quiere.get('p') : PAGINAS[0];

  // ---------- Almacén del juego. Solo entran y salen claves que empiezan por "umbral"
  const lee = () => { const o = {}; try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (MIO.test(k)) o[k] = localStorage.getItem(k); } } catch { /* sin almacén se juega igual */ } return o; };
  const guarda = (k, v) => { if (typeof k !== 'string' || !MIO.test(k) || k.length > 200) return; try { if (v === null) localStorage.removeItem(k); else if (typeof v === 'string' && v.length < TOPE) localStorage.setItem(k, v); } catch { /* sin sitio */ } };

  // Los mods importados en este navegador: la misma base de datos que usa contenido/mods-origen.js
  let bd; const pide = r => new Promise((ok, mal) => { r.onsuccess = () => ok(r.result); r.onerror = () => mal(r.error); });
  const base = () => bd ??= new Promise((ok, mal) => { const r = indexedDB.open('umbral-mods', 1); r.onupgradeneeded = () => r.result.createObjectStore('zips', { keyPath: 'nombre' }); r.onsuccess = () => ok(r.result); r.onerror = () => mal(r.error); });
  const MODS = { getAll: 'readonly', get: 'readonly', put: 'readwrite', delete: 'readwrite' };
  const mods = async (op, dato) => { if (!Object.hasOwn(MODS, op)) throw new Error('no permitido'); const s = (await base()).transaction('zips', MODS[op]).objectStore('zips'); return pide(op === 'getAll' ? s.getAll() : s[op](dato)); };

  const marco = document.createElement('iframe');
  marco.title = 'Umbral'; marco.setAttribute('sandbox', 'allow-scripts allow-downloads allow-modals allow-forms allow-pointer-lock'); marco.allow = 'autoplay *; fullscreen *; gamepad *; clipboard-write *';
  marco.name = JSON.stringify({ local: lee(), sesion: {} }); marco.src = pagina; marco.addEventListener('load', () => marco.focus());
  addEventListener('message', async e => {
    if (e.source !== marco.contentWindow || e.origin !== 'null') return; const m = e.data; if (!m || typeof m !== 'object') return;
    if (m.umbral === 'guarda') guarda(m.k, m.v);
    else if (m.umbral === 'actualizaciones') abre();
    else if (m.umbral === 'mods') { let r; try { r = { umbral: 'mods', n: m.n, ok: await mods(m.op, m.dato) }; } catch (x) { r = { umbral: 'mods', n: m.n, mal: String(x?.message ?? x) }; } e.source.postMessage(r, '*'); }
  });
  document.body.prepend(marco);

  // ---------- Actualizaciones
  const caja = $('act'), ok = $('act-ok'), dice = t => { $('act-e').textContent = t; }; let visto = null, cargada = null, alPulsar = null, ocupado = false;
  const estado = async () => { const r = await fetch(API + 'estado', { cache: 'no-store' }); if (!r.ok) throw new Error(); return r.json(); };
  const clave = () => { try { return localStorage.getItem(CLAVE) || ''; } catch { return ''; } }, ponClave = v => { try { if (v) localStorage.setItem(CLAVE, v); else localStorage.removeItem(CLAVE); } catch { /* se pide cada vez */ } };
  const boton = (t, f) => { ok.hidden = !t; ok.textContent = t || ''; alPulsar = f; };
  estado().then(s => { cargada = s.publicado; }).catch(() => { });
  const recarga = () => { location.replace(location.pathname); };
  // El historial de main. "puesta" es la que sirve el servidor; las que van por encima son nuevas
  function lista(L = [], puesta = null) {
    const n = L.findIndex(c => c.commit === puesta); $('act-h').hidden = !L.length;
    $('act-l').replaceChildren(...L.map((c, i) => {
      const li = document.createElement('li'), s = document.createElement('small'), f = new Date(c.fecha), m = i === n ? 'Instalada' : i < n ? 'Nueva' : '';
      if (m) { const b = document.createElement('b'); b.textContent = m; b.className = i === n ? 'si' : ''; li.append(b); }
      s.textContent = `${Number.isNaN(+f) ? c.fecha : f.toLocaleString('es-ES', { dateStyle: 'medium', timeStyle: 'short' })}, ${c.autor}, ${c.commit.slice(0, 7)}`; li.append(c.titulo, s); return li;
    }));
  }
  async function abre() {
    if (caja.open) return; caja.showModal(); await busca();
  }
  async function busca() {
    boton(''); lista(); $('act-f').hidden = true; dice('Buscando una versión nueva…');
    let s; try { s = await estado(); } catch { dice('No se ha podido comprobar. Inténtalo dentro de un momento.'); return boton('Reintentar', busca); }
    if (s.error) { dice('El servidor no ha podido consultar GitHub. Inténtalo dentro de un momento.'); return boton('Reintentar', busca); }
    lista(s.historial, s.publicado);
    if (cargada && s.publicado !== cargada && s.publicado === s.disponible) { dice('El servidor ya tiene una versión más nueva que la que estás jugando. Recarga para usarla: vuelves al título.'); return boton('Recargar', recarga); }
    if (s.publicado === s.disponible) return dice('Tienes la última versión.');
    visto = s.disponible; $('act-f').hidden = !!clave();
    dice(`Hay una versión nueva, con ${s.ficheros} ${s.ficheros === 1 ? 'archivo cambiado' : 'archivos cambiados'}. Se instala para todo el que juegue aquí y te devuelve al título.${clave() ? '' : ' Solo puede instalarla quien lleva el servidor.'}`); boton('Instalar y recargar', instala);
  }
  async function instala() {
    if (ocupado) return; const k = clave() || $('act-c').value.trim(); if (!k) { $('act-c').focus(); return dice('Escribe la clave del servidor.'); }
    ocupado = ok.disabled = true; $('act-no').disabled = true; dice('Instalando la versión nueva…');
    try {
      const r = await fetch(API + 'aplicar', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ clave: k, commit: visto }) }), s = await r.json().catch(() => ({}));
      if (r.ok) { if ($('act-r').checked || clave()) ponClave(k); dice('Instalada. Recargando…'); return recarga(); }
      if (r.status === 403) { ponClave(''); $('act-c').value = ''; $('act-f').hidden = false; $('act-c').focus(); dice('La clave no es correcta.'); }
      else if (r.status === 409) { dice('Ha salido otra versión mientras tanto. Vuelve a mirar los cambios.'); boton('Ver los cambios', busca); }
      else if (r.status === 429) dice('Demasiados intentos. Espera un minuto.');
      else dice(`No se ha instalado y sigue la versión anterior. ${s.motivo || ''}`);
    } catch { dice('Se ha cortado la conexión. Vuelve a buscar para saber si se ha instalado.'); boton('Volver a buscar', busca); } finally { ocupado = ok.disabled = false; $('act-no').disabled = false; }
  }
  ok.addEventListener('click', () => alPulsar?.()); $('act-f').addEventListener('submit', e => { e.preventDefault(); alPulsar?.(); });
  $('act-no').addEventListener('click', () => caja.close()); caja.addEventListener('cancel', e => { if (ocupado) e.preventDefault(); }); caja.addEventListener('close', () => marco.focus());
  // Con ?actualizar se abre aunque el juego no arranque
  if (quiere.has('actualizar')) abre();
})();
