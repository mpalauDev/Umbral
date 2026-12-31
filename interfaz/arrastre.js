// Arrastrar una placa del equipo sobre otra para cambiarlas de sitio. Con ratón, al mover; con el dedo, tras mantenerla pulsada un momento, para que deslizar siga moviendo la lista.
// Lo llama menu.js al abrir el menú. El cambio en sí es "cambia", en menu.js. M es el Menu y e, su elemento.
import { snd } from '../audio/audio.js';

const ESPERA = 260, UMBRAL = 6, BORDE = 46;
const cruzan = (M, i, j) => { const T = M.g.team; return i !== j && !!T[i] && !!T[j] && T[i].j === T[j].j; }; // a dos jugadores, cada uno ordena las suyas

export function arrastre(M, e) {
  let a = null, traga = 0; // a: { b: placa, i, id, x, y, dedo, t: espera, v: la copia que va con el puntero, sobre: placa de debajo }
  const mira = () => { const n = document.elementFromPoint(a.px, a.py)?.closest?.('#menu .cr[data-a=equipo]') ?? null, s = n && cruzan(M, a.i, +n.dataset.v) ? n : null; if (s === a.sobre) return; a.sobre?.classList.remove('aqui'); s?.classList.add('aqui'); a.sobre = s; if (s) snd('ui_mover'); };
  const pasea = () => { // cerca del borde, la lista se mueve sola
    if (!a?.v) return; if (!M.on || !a.b.isConnected) return suelta(false); const c = M.movil ? e.querySelector('.sc') : e.querySelector('#p1'), r = c.getBoundingClientRect(), d = a.py < r.top + BORDE ? -7 : a.py > r.bottom - BORDE ? 7 : 0; if (d) { c.scrollTop += d; mira(); } requestAnimationFrame(pasea);
  };
  const lleva = () => { a.v.style.translate = `${a.px - a.x}px ${a.py - a.y}px`; mira(); };
  const coge = () => {
    clearTimeout(a.t); const r = a.b.getBoundingClientRect(), v = a.v = a.b.cloneNode(true); v.classList.add('vuela'); v.removeAttribute('data-a'); v.setAttribute('aria-hidden', 'true'); v.tabIndex = -1; Object.assign(v.style, { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px' });
    e.append(v); a.b.classList.add('hueco'); e.classList.add('lleva'); snd('ui_confirmar'); if (a.dedo) navigator.vibrate?.(12); lleva(); requestAnimationFrame(pasea);
  };
  const suelta = vale => {
    if (!a) return; const { b, i, v, sobre, t } = a; a = null; clearTimeout(t); if (!v) return; v.remove(); b.classList.remove('hueco'); sobre?.classList.remove('aqui'); e.classList.remove('lleva'); traga = performance.now() + 80;
    if (vale && sobre && M.on) { M.sel.equipo = i; M.cambia(+sobre.dataset.v); }
  };
  e.addEventListener('pointerdown', v => {
    const b = v.target.closest('.cr[data-a=equipo]'); if (a) return suelta(false); if (!b || v.button || !v.isPrimary || M.g.battle || M.g.team.length < 2) return;
    a = { b, i: +b.dataset.v, id: v.pointerId, x: v.clientX, y: v.clientY, px: v.clientX, py: v.clientY, dedo: v.pointerType !== 'mouse', v: null, sobre: null }; if (a.dedo) a.t = setTimeout(coge, ESPERA);
  });
  e.addEventListener('pointermove', v => {
    if (!a || v.pointerId !== a.id) return; if (!a.dedo && !v.buttons) return suelta(false); a.px = v.clientX; a.py = v.clientY; if (a.v) return lleva();
    if (Math.hypot(a.px - a.x, a.py - a.y) > UMBRAL) a.dedo ? suelta(false) : coge();
  });
  e.addEventListener('pointerup', v => { if (v.pointerId === a?.id) suelta(true); });
  e.addEventListener('pointercancel', v => { if (v.pointerId === a?.id) suelta(false); });
  e.addEventListener('pointerleave', () => { if (a && !a.dedo) suelta(false); });
  e.addEventListener('touchmove', v => { if (a?.v && v.cancelable) v.preventDefault(); }, { passive: false }); // con una en la mano, la lista no se desliza
  e.addEventListener('contextmenu', v => { if (a) v.preventDefault(); });
  e.addEventListener('dragstart', v => v.preventDefault());
  e.addEventListener('click', v => { if (performance.now() < traga) { v.stopImmediatePropagation(); v.preventDefault(); } traga = 0; }, true); // soltar no cuenta como tocar
}
