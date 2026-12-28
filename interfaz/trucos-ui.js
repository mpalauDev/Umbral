// Panel del modo trucos. Se descubre tocando cinco veces seguidas el título «UMBRAL» o el rótulo «Ajustes»; desde entonces hay un botón «···» arriba a la derecha, y la tecla º lo abre y lo cierra.
import { TRUCOS, ACCIONES, esDios } from '../roguelike/trucos.js';
import { snd } from '../audio/audio.js';
const TOQUES = 5, ENTRE = 700, SITIO = '.tt h1, .ajus h2';

export function preparaTrucos(g) {
  const b = document.createElement('button'), p = document.createElement('aside'); let n = 0, t0 = 0, reloj = 0;
  b.id = 'tru'; b.textContent = '···'; b.title = 'Trucos'; b.setAttribute('aria-label', 'Trucos'); p.id = 'trucos'; p.hidden = true; document.querySelector('#sys').append(b); document.body.append(p);
  const visto = () => !!g.meta.trucos?.visto, marca = () => { const A = g.meta.trucos?.activos; b.hidden = !visto(); b.classList.toggle('on', !!A && Object.keys(A).length > 0); };
  const fila = (id, nombre, texto, on) => `<button class="tr${id === 'dios' ? ' dios' : ''}" data-t="${id}" role="switch" aria-checked="${on}" title="${texto}"><b>${nombre}</b><i>${on ? 'Sí' : 'No'}</i>${id === 'dios' ? `<span>${texto}</span>` : ''}</button>`;
  const pinta = () => { const A = g.meta.trucos?.activos ?? {}; p.innerHTML = `<header><b>Trucos</b><button data-x aria-label="Cerrar">×</button></header>${fila('dios', 'Modo dios', 'Inmortal, daño infinito, primero y sin fallar', esDios(A))}${TRUCOS.map(t => fila(t.id, t.nombre, t.texto, !!A[t.id])).join('')}<div class="ac">${ACCIONES.map(a => `<button data-h="${a.id}">${a.nombre}</button>`).join('')}</div><button class="lnk" data-o>Apagar todo y esconder</button>`; puede(); marca(); };
  const puede = () => { for (const q of p.querySelectorAll('[data-h]')) q.disabled = !g.puedeTruco(q.dataset.h); };
  const abre = on => { p.hidden = !on; clearInterval(reloj); if (on) { pinta(); reloj = setInterval(puede, 200); } };
  b.onclick = () => { b.blur(); snd('ui_confirmar'); abre(p.hidden); };
  p.addEventListener('click', e => {
    const q = e.target.closest('button'); if (!q) return; q.blur(); const { t, h } = q.dataset;
    if (t) { snd(g.cambiaTruco(t) ? 'potenciar' : 'ui_mover', { gain: .5 }); return pinta(); }
    if (h) { snd(g.haceTruco(h) ? 'ui_confirmar' : 'ui_error'); return puede(); }
    if ('o' in q.dataset) { delete g.meta.trucos; g.ponTrucos(); g.save(); marca(); } snd('ui_confirmar'); abre(false);
  });
  document.addEventListener('click', e => {
    if (!e.target.closest?.(SITIO)) return; const t = performance.now(); n = t - t0 < ENTRE ? n + 1 : 1; t0 = t; if (n < TOQUES) return; n = 0;
    (g.meta.trucos ||= {}).visto = 1; g.save(); snd('reliquia'); abre(true);
  });
  // Antes que el juego: así la tecla no hace nada más
  addEventListener('keydown', e => { if (!visto() || e.repeat || e.key !== 'º' && e.key !== '`' || e.target.closest?.('input, textarea')) return; e.stopImmediatePropagation(); e.preventDefault(); abre(p.hidden); }, true);
  marca();
}
