// Alguien te habla: retrato, nombre y una frase cada vez, escrita letra a letra. Un toque o una tecla completa la frase y pasa a la siguiente; Escape lo salta entero.
import { fullPortrait } from '../criaturas/actor.js';
import { snd } from '../audio/audio.js';

// quien: id de entrenadores/fichas.json. L: frases. Todo se pone como texto, nunca como HTML
export function dialogo(g, quien, L) {
  const claro = t => String(t).replace(/&#(\d+);/g, (_, n) => String.fromCharCode(n)); L = L.map(claro);
  return new Promise(ok => {
    const e = document.createElement('div'); e.className = 'dlg'; e.innerHTML = '<div class="q" role="dialog"><img alt=""><div><b></b><p aria-live="polite"></p></div><i>▼</i><button class="lnk">Saltar</button></div>';
    e.querySelector('img').src = fullPortrait('t_' + quien); e.querySelector('b').textContent = claro(g.T[quien].nombre); document.body.append(e);
    const p = e.querySelector('p'), t0 = performance.now(); let i = -1, n = 0, h = 0, ya = false;
    const pinta = () => { p.textContent = L[i].slice(0, n); e.classList.toggle('ya', n >= L[i].length); };
    const fin = () => { if (ya) return; ya = true; clearInterval(h); if (g.ui.key === tecla) g.ui.key = null; e.classList.add('out'); setTimeout(() => e.remove(), 200); ok(); };
    const sigue = () => { if (ya) return; if (i >= 0 && n < L[i].length) { n = L[i].length; return pinta(); } if (++i >= L.length) return fin(); n = 0; pinta(); clearInterval(h); h = setInterval(() => { if (n >= L[i].length) return; n++; pinta(); if (n % 3 === 1) snd('ui_mover', { gain: .3, rate: .8 }); }, 24); };
    const tecla = k => { if (performance.now() - t0 < 250) return; if (k === 'Escape') fin(); else sigue(); };
    e.addEventListener('pointerdown', v => { if (!v.target.closest('button')) tecla(); }); e.querySelector('button').onclick = fin; g.ui.key = tecla; sigue();
  });
}
