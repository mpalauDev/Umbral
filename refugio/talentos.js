// La pantalla de talentos de la Fragua: tres ramas con mejoras permanentes por niveles. Las reglas, en roguelike/talentos.js; los datos, en roguelike/talentos.json.
import { icon } from '../interfaz/icons.js';
import { snd } from '../audio/audio.js';
import { estado, textoDe, compra, enRama } from '../roguelike/talentos.js';

/** Abre la pantalla. alComprar(talento, rama) se llama tras cada compra, ya guardada. Devuelve 'faroles' si se pide la otra lista de mejoras, o '' al salir. */
export function verTalentos(g, alComprar) {
  const K = g.D.talentos, m = g.meta, R = K.ramas, T = R.map(r => K.lista.filter(t => t.rama === r.id)), dedo = matchMedia('(pointer:coarse)').matches;
  // Se abre en lo primero que se pueda comprar
  let c = 0, f = 0; for (let j = 0, hay = false; j < R.length && !hay; j++) { const i = T[j].findIndex(t => { const e = estado(K, m.talentos, t); return e.coste !== null && !e.faltan && e.coste <= m.ceniza; }); if (i >= 0) { c = j; f = i; hay = true; } }
  return new Promise(res => {
    const e = document.createElement('div'); e.className = 'modal tal'; e.innerHTML = '<div class="in"></div>'; document.body.append(e); g.ui.hasModal = true; const caja = e.firstChild; let recien = null;
    const pips = q => `<em>${Array.from({ length: q.max }, (_, k) => `<u class="${k < q.nivel ? 'si' : ''}"></u>`).join('')}</em>`;
    const boton = (t, j, i) => { const q = estado(K, m.talentos, t), lleno = q.coste === null, clase = q.faltan ? 'cerrado' : lleno ? 'lleno' : q.coste <= m.ceniza ? 'alcanza' : ''; return `<button class="tn ${clase} ${q.nivel ? 'tiene' : ''} ${j === c && i === f ? 'on' : ''} ${recien === t.id ? 'nuevo' : ''}" data-j="${j}" data-i="${i}" aria-pressed="${j === c && i === f}"><i>${icon(q.faltan ? 'cerradura' : t.icono, q.faltan ? '#6a5a7a' : q.nivel ? R[j].color : '#b8a4cc', 3)}</i><b>${t.nombre}</b>${pips(q)}<span>${q.faltan ? `Pide ${q.faltan} más` : lleno ? 'Al máximo' : `${icon('ceniza', '#d8cfe8', 1.5)}${q.coste}`}</span></button>`; };
    const pinta = () => {
      const t = T[c][f], r = R[c], q = estado(K, m.talentos, t), falta = q.coste - m.ceniza, puede = q.coste !== null && !q.faltan && falta <= 0;
      caja.innerHTML = `<header><h2>Fragua</h2><div class="tb"><button class="on" aria-pressed="true">Talentos</button><button data-faroles>Faroles${dedo ? '' : ' <kbd>Tab</kbd>'}</button></div><span class="cz">${icon('ceniza', '#d8cfe8', 2)}${m.ceniza}</span></header><p class="nt">Duran para siempre. La ceniza se gana en cada partida, llegues hasta donde llegues.</p><div class="rms">${R.map((r, j) => `<section style="--c:${r.color}"><h3>${icon(r.icono, r.color, 2)}${r.nombre}<small>${r.lema}</small><b>${enRama(K, m.talentos, r.id)}</b></h3>${T[j].map((t, i) => boton(t, j, i)).join('')}</section>`).join('')}</div>
<footer style="--c:${r.color}"><div><b>${t.nombre}</b>${q.nivel ? `<p class="an">Ahora: ${textoDe(t, q.nivel)}</p>` : ''}${q.coste === null ? '' : `<p>${q.nivel ? 'Siguiente: ' : ''}${textoDe(t, q.nivel + 1)}</p>`}</div><button class="go" ${puede ? '' : 'disabled'}>${q.coste === null ? 'Al máximo' : q.faltan ? `Compra ${q.faltan} ${q.faltan === 1 ? 'nivel' : 'niveles'} más de ${r.nombre}` : falta > 0 ? `Te falta${falta === 1 ? '' : 'n'} ${falta} de ceniza` : `${q.nivel ? 'Avivar' : 'Encender'} por ${q.coste}`}</button><button class="lnk">Volver${dedo ? '' : ' (Esc)'}</button></footer>`;
      caja.querySelectorAll('.tn').forEach(b => { b.onclick = () => elige(+b.dataset.j, +b.dataset.i); }); caja.querySelector('.go').onclick = paga; caja.querySelector('.lnk').onclick = () => fin(''); caja.querySelector('[data-faroles]').onclick = () => fin('faroles');
      const on = caja.querySelector('.tn.on'); if (recien === null) on.scrollIntoView({ block: 'nearest', inline: 'nearest' }); recien = null;
    };
    const elige = (j, i) => { j = (j + R.length) % R.length; i = (i + T[j].length) % T[j].length; if (j === c && i === f) return; c = j; f = i; snd('ui_mover'); pinta(); };
    const paga = () => { const t = T[c][f]; if (!compra(K, m, t.id)) return snd('ui_error'); g.save(); snd('potenciar'); snd('reliquia'); recien = t.id; alComprar?.(t, R[c]); pinta(); };
    const fin = v => { g.ui.key = null; g.ui.hasModal = false; snd(v ? 'ui_confirmar' : 'ui_cancelar'); e.classList.add('out'); setTimeout(() => e.remove(), 180); res(v); };
    g.ui.key = k => { if (k === 'ArrowDown' || k === 's') elige(c, f + 1); else if (k === 'ArrowUp' || k === 'w') elige(c, f - 1); else if (k === 'ArrowRight' || k === 'd') elige(c + 1, f); else if (k === 'ArrowLeft' || k === 'a') elige(c - 1, f); else if (k === 'Enter' || k === 'e' || k === ' ') paga(); else if (k === 'Tab') fin('faroles'); else if (k === 'Escape') fin(''); };
    pinta();
  });
}
