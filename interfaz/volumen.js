// Ajuste del volumen: las tres barras y «Silenciar». Las usan Ajustes y el panel que abre el botón «Sonido». Estilos, en partida.css.
import { snd, volumen } from '../audio/audio.js';

const N = [['master', 'General'], ['music', 'Música'], ['sfx', 'Efectos']], pct = k => Math.round((volumen(k) ?? 1) * 100);
const boton = g => g.meta.mute ? 'Activar sonido' : 'Silenciar';
// Lo que pone en los botones que abren el panel: el volumen general, o «no» si no se oye nada
export const nivelSonido = g => g.meta.mute || !pct('master') ? 'no' : `${pct('master')} %`;
export const barras = g => `<div class="vols${g.meta.mute ? ' mudo' : ''}">${N.map(([k, n]) => `<label class="aj vol"><span>${n}</span><input type="range" min="0" max="100" step="5" value="${pct(k)}" data-vol="${k}" style="--v:${pct(k)}%"><output>${pct(k)} %</output></label>`).join('')}<button class="lnk" data-mudo>${boton(g)}</button></div>`;
// Da vida a las barras que haya dentro de e. Mover una quita el silencio
export function conecta(e, g) {
  const L = e.querySelector('.vols'), b = L.querySelector('[data-mudo]'), pinta = () => { L.classList.toggle('mudo', !!g.meta.mute); b.textContent = boton(g); };
  b.onclick = () => { g.toggleMute(); pinta(); snd('ui_confirmar'); };
  L.querySelectorAll('input').forEach(i => {
    i.oninput = () => { volumen(i.dataset.vol, i.value / 100); i.style.setProperty('--v', i.value + '%'); i.nextElementSibling.textContent = i.value + ' %'; if (g.meta.mute) g.toggleMute(); else g.pintaSonido(); pinta(); };
    i.onchange = () => { if (i.dataset.vol !== 'music') snd('ui_confirmar'); }; // una muestra de cómo queda; la música ya se oye
    i.addEventListener('keydown', v => { if (/^(Arrow|Page|Home|End)/.test(v.key)) v.stopPropagation(); }); // si no, el juego se queda las flechas
  });
}
// El panel suelto. Va por encima de todo y no toca ui.key, así que también se abre en mitad de un combate. Se resuelve al cerrarlo
export function panelVolumen(g) {
  if (document.querySelector('.pvol')) return Promise.resolve();
  return new Promise(ok => {
    const e = document.createElement('div'), quieto = g.mode === 'explore', antes = document.activeElement; e.className = 'modal ajus pvol';
    e.innerHTML = `<div class="in" role="dialog" aria-label="Volumen"><h2>Volumen</h2>${barras(g)}<button class="go" data-fin>Listo</button></div>`;
    if (quieto) g.mode = 'choice'; g.keys = {}; document.body.append(e); conecta(e, g); e.querySelector('input').focus();
    const teclas = v => { if (v.key === 'Escape' || (v.key === 'Enter' && !v.target.closest?.('.pvol button'))) { v.preventDefault(); v.stopImmediatePropagation(); fin(); } else if (!e.contains(v.target)) v.stopImmediatePropagation(); };
    const fin = () => { removeEventListener('keydown', teclas, true); if (quieto && g.mode === 'choice') g.mode = 'explore'; snd('ui_confirmar'); e.remove(); antes?.focus?.({ preventScroll: true }); ok(); };
    addEventListener('keydown', teclas, true); e.addEventListener('keydown', v => v.stopPropagation());
    e.querySelector('[data-fin]').onclick = fin; e.addEventListener('click', v => { if (v.target === e) fin(); });
  });
}
