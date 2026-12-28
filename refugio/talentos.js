// La pantalla de la Fragua: el árbol de talentos, con sus tres ramas. Las reglas, en roguelike/talentos.js; qué hay, dónde se dibuja y cuánto cuesta, en roguelike/talentos.json.
import { icon } from '../interfaz/icons.js';
import { snd } from '../audio/audio.js';
import { talento, nivelDe, estado, textoDe, compra, enRama, valorArbol, reinicia } from '../roguelike/talentos.js';

const COLS = 7;
/** Abre la pantalla. alComprar(talento, rama) se llama tras cada compra o al reiniciar (sin talento), ya guardado. Acaba al salir. */
export function verTalentos(g, alComprar) {
  const K = g.D.talentos, m = g.meta, R = K.ramas, dedo = matchMedia('(pointer:coarse)').matches, est = t => estado(K, m.talentos, t, m), de = t => R.findIndex(r => r.id === t.rama), filas = Math.max(...K.lista.map(t => t.y)) + 1;
  // Se abre en lo primero que se pueda comprar
  let sel = K.lista.find(t => { const q = est(t); return q.coste !== null && !q.faltan && !q.cambia && q.coste <= m.ceniza; }) ?? K.lista[0], seguro = false, recien = null;
  return new Promise(res => {
    const e = document.createElement('div'); e.className = 'modal tal'; e.innerHTML = '<div class="in"></div>'; document.body.append(e); g.ui.hasModal = true; const caja = e.firstChild;
    const clase = q => [q.nivel ? 'tiene' : '', q.faltan ? 'cerrado' : q.coste === null ? 'lleno' : q.coste <= m.ceniza && !q.cambia ? 'alcanza' : ''].join(' ');
    const nudo = t => { const q = est(t), c = R[de(t)].color; return `<button class="nd ${clase(q)} ${t.cima ? 'cima' : ''} ${t === sel ? 'on' : ''} ${recien === t.id ? 'nuevo' : ''}" data-t="${t.id}" style="--x:${t.x};--y:${t.y}" aria-pressed="${t === sel}" aria-label="${t.nombre}, nivel ${q.nivel} de ${q.max}" title="${t.nombre}">${icon(t.icono, q.nivel ? '#1b1022' : q.faltan ? '#6a5a7a' : c, 2)}<u>${q.nivel}/${q.max}</u></button>`; };
    // Una línea por cada camino. Encendida si tienes los dos extremos; a medias, si ya puedes seguir por ahí
    const caminos = j => K.lista.filter(t => de(t) === j).flatMap(t => (t.tras ?? []).map(id => { const p = talento(K, id), a = nivelDe(m.talentos, p), b = nivelDe(m.talentos, t); return `<line x1="${p.x + .5}" y1="${p.y + .5}" x2="${t.x + .5}" y2="${t.y + .5}" class="${a && b ? 'si' : a ? 'va' : ''}"/>`; })).join('');
    const pide = t => { const q = est(t); return q.lejos ? `Antes, termina ${g.D.mundos?.find(w => w.id === t.fin)?.nombre ?? 'el mapa anterior'}` : `Antes, aprende ${t.tras.map(id => talento(K, id).nombre).join(' o ')}`; };
    const pie = () => {
      const t = sel, r = R[de(t)], q = est(t), falta = q.coste - m.ceniza, puede = q.coste !== null && !q.faltan && falta <= 0;
      const boton = q.coste === null ? q.max > 1 ? 'Al máximo' : 'Aprendido' : q.faltan ? 'Cerrado' : falta > 0 ? `Te falta${falta === 1 ? '' : 'n'} ${falta} de ceniza` : q.cambia ? q.coste > 0 ? `Cambiar por ${q.coste}` : 'Cambiar gratis' : `${q.nivel ? 'Mejorar' : 'Aprender'} por ${q.coste}`;
      return `<footer style="--c:${r.color}"><div><b>${t.nombre}</b><small>${t.cima ? 'Cima: solo una por rama' : `${r.nombre}${q.max > 1 ? `, nivel ${q.nivel} de ${q.max}` : ''}`}</small>${q.nivel ? `<p class="an">${q.coste === null ? '' : 'Ahora: '}${textoDe(t, q.nivel)}</p>` : ''}${q.coste === null ? '' : `<p>${q.nivel ? 'Siguiente: ' : ''}${textoDe(t, q.nivel + 1)}</p>`}${q.faltan ? `<p class="fa">${pide(t)}</p>` : q.cambia ? `<p class="fa">Entra en lugar de ${q.cambia.nombre}</p>` : ''}</div><button class="go" ${puede ? '' : 'disabled'}>${boton}</button></footer>`;
    };
    const pinta = () => {
      const w = document.documentElement.clientWidth, h = innerHeight, una = w < 900, paso = Math.floor(una ? Math.min(56, (w - 40) / COLS) : Math.min(54, (w - 150) / (COLS * R.length))), alto = Math.floor(Math.max(paso + 6, Math.min(74, (h - (una ? 330 : 262)) / filas))), j0 = de(sel), v = valorArbol(K, m.talentos), y = caja.scrollTop;
      e.classList.toggle('una', una); caja.style.setProperty('--p', paso + 'px'); caja.style.setProperty('--a', alto + 'px');
      caja.innerHTML = `<header><h2>Fragua</h2><button class="lnk re" ${v ? '' : 'disabled'}>${seguro ? `¿Seguro? Recuperas ${v}` : 'Reiniciar'}</button><span class="cz">${icon('ceniza', '#ffc94a', 2)}${m.ceniza}</span><button class="lnk sal">Volver${dedo ? '' : ' (Esc)'}</button></header><p class="nt">Tus habilidades duran para siempre. Empieza por arriba y elige por dónde sigue cada rama. Reiniciar devuelve toda la ceniza.</p>${una ? `<div class="tb">${R.map((r, j) => `<button data-r="${j}" class="${j === j0 ? 'on' : ''}" style="--c:${r.color}" aria-pressed="${j === j0}">${r.nombre}</button>`).join('')}</div>` : ''}<div class="arbs">${R.map((r, j) => una && j !== j0 ? '' : `<section style="--c:${r.color}"><h3>${icon(r.icono, r.color, 2)}${r.nombre}<small>${r.lema}</small><b>${enRama(K, m.talentos, r.id)}</b></h3><div class="arb" style="--f:${filas}"><svg viewBox="0 0 ${COLS} ${filas}" preserveAspectRatio="none" aria-hidden="true">${caminos(j)}</svg>${K.lista.filter(t => de(t) === j).map(nudo).join('')}</div></section>`).join('')}</div>${pie()}`;
      caja.scrollTop = y; caja.querySelectorAll('.nd').forEach(b => { b.onclick = () => elige(talento(K, b.dataset.t)); }); caja.querySelectorAll('[data-r]').forEach(b => { b.onclick = () => elige(K.lista.find(t => de(t) === +b.dataset.r)); });
      caja.querySelector('.go').onclick = paga; caja.querySelector('.sal').onclick = fin; caja.querySelector('.re').onclick = borra; recien = null;
    };
    const elige = t => { if (!t || t === sel && !seguro) return; sel = t; seguro = false; snd('ui_mover'); pinta(); caja.querySelector('.nd.on').scrollIntoView({ block: 'nearest', inline: 'nearest' }); };
    // La más cercana en esa dirección, contando las tres ramas una al lado de otra
    const mueve = (dx, dy) => { const X = t => de(t) * (COLS + 1) + t.x, L = K.lista.map(t => ({ t, a: (X(t) - X(sel)) * dx + (t.y - sel.y) * dy, b: Math.abs((X(t) - X(sel)) * dy) + Math.abs((t.y - sel.y) * dx) })).filter(q => q.a > 0 && (dx || de(q.t) === de(sel))); elige(L.sort((p, q) => p.a + p.b * 2.5 - q.a - q.b * 2.5)[0]?.t); };
    const paga = () => { if (!compra(K, m, sel.id)) return snd('ui_error'); g.save(); snd('potenciar'); snd('reliquia'); recien = sel.id; seguro = false; alComprar?.(sel, R[de(sel)]); pinta(); };
    const borra = () => { if (!valorArbol(K, m.talentos)) return; if (!seguro) { seguro = true; snd('ui_mover'); return pinta(); } reinicia(K, m); g.save(); seguro = false; snd('cambio'); alComprar?.(null); pinta(); };
    const fin = () => { g.ui.key = null; g.ui.hasModal = false; removeEventListener('resize', pinta); snd('ui_cancelar'); e.classList.add('out'); setTimeout(() => e.remove(), 180); res(); };
    g.ui.key = k => { if (k === 'ArrowDown' || k === 's') mueve(0, 1); else if (k === 'ArrowUp' || k === 'w') mueve(0, -1); else if (k === 'ArrowRight' || k === 'd') mueve(1, 0); else if (k === 'ArrowLeft' || k === 'a') mueve(-1, 0); else if (k === 'Enter' || k === 'e' || k === ' ') paga(); else if (k === 'Escape') fin(); };
    addEventListener('resize', pinta); pinta();
  });
}
