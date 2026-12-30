// Panel del modo trucos. Mientras se desarrolla el juego, la pestaña «···» del borde izquierdo está siempre a la vista, por encima de todo: título, casa, mazmorra, combate, menús y escenas.
// La tecla º también lo abre y lo cierra.
import { TRUCOS, ACCIONES, esDios, pegaTruco } from '../roguelike/trucos.js';
import { snd } from '../audio/audio.js';

export function preparaTrucos(g) {
  const b = document.createElement('button'), p = document.createElement('aside'); let reloj = 0;
  b.id = 'tru'; b.textContent = '···'; b.title = 'Trucos'; b.setAttribute('aria-label', 'Trucos'); p.id = 'trucos'; p.hidden = true; document.body.append(b, p); for (const q of [b, p]) for (const v of ['pointerdown', 'pointerup']) q.addEventListener(v, e => e.stopPropagation()); // que no acelere ni cierre lo que haya debajo
  const marca = () => { const A = g.meta.trucos?.activos; b.classList.toggle('on', !!A && Object.keys(A).length > 0); };
  const fila = (id, nombre, texto, on, pega = pegaTruco(id)) => `<button class="tr${id === 'dios' || pega ? ' dios' : ''}" data-t="${id}" role="switch" aria-checked="${on}" title="${texto}"${pega ? ' disabled' : ''}><b>${nombre}</b><i>${on && !pega ? 'Sí' : 'No'}</i>${id === 'dios' || pega ? `<span>${pega || texto}</span>` : ''}</button>`;
  const pinta = () => { const A = g.meta.trucos?.activos ?? {}; p.innerHTML = `<header><b>Trucos</b><button data-x aria-label="Cerrar">×</button></header>${fila('dios', 'Modo dios', 'Inmortal, daño infinito, primero y sin fallar', esDios(A))}${TRUCOS.map(t => fila(t.id, t.nombre, t.texto, !!A[t.id])).join('')}<div class="ac">${ACCIONES.map(a => `<button data-h="${a.id}">${a.nombre}</button>`).join('')}</div><button class="lnk" data-o>Apagar todo</button>`; puede(); marca(); };
  const puede = () => { for (const q of p.querySelectorAll('[data-h]')) q.disabled = !g.puedeTruco(q.dataset.h); };
  const abre = on => { p.hidden = !on; clearInterval(reloj); if (on) { pinta(); reloj = setInterval(puede, 200); } };
  b.onclick = () => { b.blur(); snd('ui_confirmar'); abre(p.hidden); };
  p.addEventListener('click', e => {
    const q = e.target.closest('button'); if (!q) return; q.blur(); const { t, h } = q.dataset;
    if (t) { snd(g.cambiaTruco(t) ? 'potenciar' : 'ui_mover', { gain: .5 }); return pinta(); }
    if (h) { snd(g.haceTruco(h) ? 'ui_confirmar' : 'ui_error'); return puede(); }
    if ('o' in q.dataset) { delete g.meta.trucos; g.ponTrucos(); g.save(); snd('ui_confirmar'); return pinta(); } snd('ui_confirmar'); abre(false);
  });
  // Antes que el juego: así la tecla no hace nada más
  addEventListener('keydown', e => { if (e.repeat || e.key !== 'º' && e.key !== '`' || e.target.closest?.('input:not([type=range]), textarea, select')) return; e.stopImmediatePropagation(); e.preventDefault(); abre(p.hidden); }, true);
  marca();
}
