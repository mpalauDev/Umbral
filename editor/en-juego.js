// Abre el editor de fichas encima del juego, desde el título o desde el Umbrario del Refugio. Si se guarda algo, el juego se vuelve a cargar
// para usarlo todo desde el principio; "volver" dice si después se entra directamente en el Refugio.
const VOLVER = 'umbral-volver';
export function abreFichas(g, especie, volver = '') {
  return new Promise((ok, mal) => {
    const e = document.createElement('div'), modo = g.mode; document.body.append(e); g.ui.hasModal = true; g.ui.key = () => { }; g.mode = 'fichas'; g.keys = {}; g.ptr = null; g.heroSpd = 0; for (const t of ['keydown', 'keyup']) e.addEventListener(t, v => v.stopPropagation()); // el juego se queda los espacios y las flechas
    const fin = guardado => { if (guardado) { try { sessionStorage.setItem(VOLVER, volver); } catch { /* vuelve al título */ } location.reload(); return; } e.remove(); g.ui.hasModal = false; g.ui.key = null; g.mode = modo; ok(); };
    import('./editor.js').then(m => m.montaEditor(e, { paquete: g.catalogo.id, especie, alSalir: fin })).catch(x => { console.error(x); fin(false); mal(x); });
  });
}
export function venias() { try { const v = sessionStorage.getItem(VOLVER); sessionStorage.removeItem(VOLVER); return v; } catch { return null; } }
