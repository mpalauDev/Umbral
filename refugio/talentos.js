// La pantalla de la Fragua: el árbol de habilidades, con sus tres ramas. Las reglas, en roguelike/talentos.js; qué hay, dónde se dibuja y cuánto cuesta, en roguelike/talentos.json; el dibujo y las luces, en refugio/arbol.js; estilos, en refugio/arbol.css.
import { icon } from '../interfaz/icons.js';
import { late } from '../interfaz/festejos.js';
import { snd } from '../audio/audio.js';
import { talento, nivelDe, estado, textoDe, compra, enRama, valorArbol, reinicia } from '../roguelike/talentos.js';
import { ALTO, ANCHO, centroRama, escenaArbol, medallon } from './arbol.js';

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`), cifras = s => esc(s).replace(/(?<![&#\d])\d+(?:,\d+)?%?/g, n => `<em>${n}</em>`);
// Lo que sube de un nivel al siguiente. Si solo cambian los números, en una frase: 4% ➜ 8%
const cambio = (a, b) => { const n = /\d+(?:,\d+)?%?/g, A = a.match(n) ?? [], B = b.match(n) ?? []; if (a.replace(n, '#') !== b.replace(n, '#')) return null; let i = 0; return esc(b.replace(n, '\u0001')).replace(/\u0001/g, () => { const x = A[i], y = B[i++]; return x === y ? `<em>${y}</em>` : `<s>${x}</s><var></var><em>${y}</em>`; }); };
/** Abre la pantalla. alComprar(talento, rama) se llama tras cada compra o al reiniciar (sin talento), ya guardado. Acaba al salir. */
export function verTalentos(g, alComprar) {
  const K = g.D.talentos, m = g.meta, R = K.ramas, dedo = matchMedia('(pointer:coarse)').matches, est = t => estado(K, m.talentos, t, m), de = t => R.findIndex(r => r.id === t.rama), total = R.map(r => K.lista.reduce((s, t) => s + (t.rama === r.id ? t.costes.length : 0), 0));
  const alcanza = q => q.coste !== null && !q.faltan && !q.cambia && q.coste <= m.ceniza, clase = q => q.nivel ? q.nivel === q.max ? 'lleno' : 'tiene' : q.faltan ? 'cerrado' : alcanza(q) ? 'alcanza' : 'falta';
  // Se abre en lo primero que se pueda comprar
  let sel = K.lista.find(t => alcanza(est(t))) ?? K.lista[0], mira = null, seguro = false, cuenta = m.ceniza, racha = 0, ultima = 0, una = false, u = 1, cam = [0, 0], va = [0, 0], vista = [0, 0, 0, 0], arrastre = null, vivo = true;
  return new Promise(res => {
    const e = document.createElement('div'); e.className = 'modal tal'; e.setAttribute('role', 'dialog'); e.setAttribute('aria-label', 'Árbol de habilidades');
    e.innerHTML = `<div class="esc"><canvas></canvas><div class="mun">${R.map((r, j) => `<div class="rot" data-j="${j}" style="--c:${r.color}"><b>${esc(r.nombre)}</b><small>${esc(r.lema)}</small><i><s></s></i></div>`).join('')}${K.lista.map(t => `<button class="nd ${t.cima ? 'cima' : ''}" data-t="${t.id}" style="--c:${R[de(t)].color};--y:${t.y}"><span></span><u>${'<i></i>'.repeat(t.costes.length)}</u></button>`).join('')}</div></div><header><h2>Fragua</h2><button class="lnk re"></button><span class="cz">${icon('ceniza', '#ffc94a', 3)}<b></b></span><button class="lnk sal">Volver${dedo ? '' : ' (Esc)'}</button></header><div class="tb">${R.map((r, j) => `<button data-r="${j}" style="--c:${r.color}">${esc(r.nombre)}<small></small></button>`).join('')}</div><footer></footer><div class="gran" aria-hidden="true"></div>`;
    document.body.append(e); g.ui.hasModal = true; const $ = s => e.querySelector(s), mun = $('.mun'), pie = $('footer'), N = Object.fromEntries([...e.querySelectorAll('.nd')].map(b => [b.dataset.t, b])), bolsa = $('.cz b');
    const A = escenaArbol($('canvas'), { K, sacude: g.gfx.sacude ?? 1, color: j => R[j].color, nivel: id => nivelDe(m.talentos, talento(K, id)), alcanza: id => alcanza(est(talento(K, id))) });

    const pide = (t, q) => q.lejos ? `Antes, termina ${g.D.mundos?.find(w => w.id === t.fin)?.nombre ?? 'el mapa anterior'}` : `Antes, aprende ${t.tras.map(id => talento(K, id).nombre).join(' o ')}`;
    const pips = (n, max) => `<u>${Array.from({ length: max }, (_, i) => `<i class="${i < n ? 'si' : ''}"></i>`).join('')}</u>`;
    const dice = (t, q) => { const ya = q.nivel && textoDe(t, q.nivel), va = q.coste !== null && textoDe(t, q.nivel + 1), junto = ya && va && cambio(ya, va); return junto ? `<p>${junto}</p>` : `${ya ? `<p class="${va ? 'an' : ''}">${va ? '<small>Ahora</small>' : ''}${cifras(ya)}</p>` : ''}${va ? `<p>${ya ? '<small>Después</small>' : ''}${cifras(va)}</p>` : ''}`; };
    const pintaPie = () => {
      const t = mira ?? sel, r = R[de(t)], q = est(t), falta = q.coste - m.ceniza, puede = q.coste !== null && !q.faltan && falta <= 0;
      const boton = q.coste === null ? q.max > 1 ? 'Al máximo' : 'Aprendido' : q.faltan ? 'Cerrado' : falta > 0 ? `Te falta${falta === 1 ? '' : 'n'} ${falta}` : `${q.cambia ? 'Cambiar' : q.nivel ? 'Mejorar' : 'Aprender'} ${q.cambia && !(q.coste > 0) ? 'gratis' : `${icon('ceniza', '#7a3a12', 2)}${q.coste}`}`;
      pie.style.setProperty('--c', r.color); pie.className = `${clase(q)} ${puede ? 'puede' : ''}`; const [dib, lado] = medallon(de(t), r.color, clase(q), t.cima, !t.tras);
      pie.innerHTML = `<span class="me"><img alt="" src="${dib}" style="--l:${lado}">${icon(t.icono, q.faltan && !q.nivel ? '#7a6890' : '#fff3e0', 3)}</span><div class="tx"><b>${esc(t.nombre)}</b>${t.cima ? '<small>Cima: solo una por rama</small>' : pips(q.nivel, q.max)}${dice(t, q)}${q.faltan ? `<p class="fa">${esc(pide(t, q))}</p>` : q.cambia ? `<p class="fa">Entra en lugar de ${esc(q.cambia.nombre)}</p>` : ''}</div><button class="go" ${puede && !mira ? '' : puede ? 'tabindex="-1"' : 'disabled'}>${boton}</button>`;
      pie.querySelector('.go').onclick = () => { if (mira) { sel = mira; mira = null; } paga(); };
    };
    const pinta = () => {
      for (const t of K.lista) { const q = est(t), b = N[t.id], c = clase(q), j = de(t), k = [c, q.nivel, q.faltan].join(); if (b._k !== k) { b._k = k; const [dib, lado] = medallon(j, R[j].color, c, t.cima, !t.tras); b.classList.remove('cerrado', 'falta', 'alcanza', 'tiene', 'lleno'); b.classList.add(c); b.style.setProperty('--l', lado); b.firstChild.style.backgroundImage = `url(${dib})`; b.firstChild.innerHTML = icon(t.icono, c === 'cerrado' ? '#5d4b74' : c === 'falta' ? '#a08cb4' : c === 'alcanza' ? R[j].color : '#fff8ec', 1); [...b.lastChild.children].forEach((i, n) => i.classList.toggle('si', n < q.nivel)); b.setAttribute('aria-label', `${t.nombre}, nivel ${q.nivel} de ${q.max}${q.faltan && !q.nivel ? ', cerrada' : ''}`); } b.classList.toggle('mas', c === 'tiene' && alcanza(q)); b.classList.toggle('on', t === sel); b.setAttribute('aria-pressed', t === sel); }
      R.forEach((r, j) => { const n = enRama(K, m.talentos, r.id); e.querySelector(`.rot[data-j="${j}"] s`).style.width = `${n / total[j] * 100}%`; const b = e.querySelector(`[data-r="${j}"]`); b.classList.toggle('on', j === de(sel)); b.setAttribute('aria-pressed', j === de(sel)); b.lastChild.textContent = `${n} de ${total[j]}`; });
      const v = valorArbol(K, m.talentos), re = $('.re'); re.disabled = !v; re.textContent = seguro ? `¿Seguro? Recuperas ${v}` : 'Reiniciar'; bolsa.textContent = cuenta; A.elige(sel); pintaPie(); A.redibuja();
    };
    // La bolsa baja o sube sola hasta lo que hay
    const sueltaBolsa = (de, ms) => { const t0 = performance.now(), f = ya => { if (!vivo || cuenta === m.ceniza) return; const k = Math.min(1, (ya - t0) / ms); cuenta = Math.round(de + (m.ceniza - de) * k); bolsa.textContent = cuenta; if (k < 1) requestAnimationFrame(f); }; requestAnimationFrame(f); };

    // ---------- encuadre: en pantallas grandes cabe todo; en las pequeñas se mira una rama y la cámara va detrás de la elegida
    const encuadra = ya => {
      const [X, Y, w, h] = vista; if (una) { const [, y] = A.sitio(sel.id), alto = 500 * u, cy = alto < h ? 296 * u : Math.max(62 * u + h / 2, Math.min(545 * u - h / 2, y)); va = [centroRama(K, de(sel)) * u - X - w / 2, cy - Y - h / 2]; } else va = [(ANCHO * u - w) / 2, 0]; if (ya) cam = [...va]; mueve();
    };
    const mueve = () => { mun.style.transform = `translate(${-Math.round(cam[0] / 3) * 3}px,${-Math.round(cam[1] / 3) * 3}px)`; A.camara(cam[0], cam[1]); };
    const mide = () => {
      const w = document.documentElement.clientWidth, h = innerHeight; una = w < 1100 || h < 560; const baja = una && h < 560; e.classList.toggle('una', una); e.classList.toggle('baja', baja);
      if (una) { vista = baja ? [0, 46, w - 300, h - 46] : [0, 112, w, h - 112 - 206]; u = Math.max(.86, Math.min(1.25, vista[2] / 418, vista[3] / 470)); } else { vista = [0, 0, w, h]; u = Math.min(1.9, w / ANCHO, h / ALTO); }
      const k = u >= 1.3 ? 3 : 2; e.style.setProperty('--k', k); A.mide(w, h, u, una); for (const t of K.lista) { const [X, Y] = A.sitio(t.id); N[t.id].style.left = `${X}px`; N[t.id].style.top = `${Y}px`; } R.forEach((r, j) => { const c = e.querySelector(`.rot[data-j="${j}"]`); c.style.left = `${centroRama(K, j) * u}px`; c.style.top = `${37 * u}px`; }); encuadra(true); pinta();
    };
    let antes = performance.now(); const sigue = ya => { if (!vivo) return; const k = 1 - Math.exp(-9 * Math.min(.05, (ya - antes) / 1000)); antes = ya; if (!arrastre && (Math.abs(va[0] - cam[0]) > .5 || Math.abs(va[1] - cam[1]) > .5)) { cam = [cam[0] + (va[0] - cam[0]) * k, cam[1] + (va[1] - cam[1]) * k]; mueve(); A.redibuja(); } requestAnimationFrame(sigue); };

    const elige = t => { if (!t || t === sel && !seguro) return; sel = t; mira = null; seguro = false; snd('ui_mover'); late(N[t.id], 'toca'); encuadra(); pinta(); late(pie, 'cambia'); };
    // La más cercana en esa dirección, por cómo se ven en el árbol
    const anda = (dx, dy) => { const [X, Y] = A.sitio(sel.id); elige(K.lista.filter(t => t !== sel).map(t => { const [a, b] = A.sitio(t.id), x = a - X, y = b - Y; return { t, a: x * dx + y * dy, b: Math.abs(x * dy) + Math.abs(y * dx) }; }).filter(q => q.a > 8 && q.b < q.a * 2.2 + 12).sort((p, q) => p.a + p.b * 1.8 - q.a - q.b * 1.8)[0]?.t); };
    const cartel = (t, q) => { const b = N[t.id], c = document.createElement('div'); c.className = 'sub'; c.style.cssText = `--c:${R[de(t)].color};left:${b.style.left};top:${b.style.top}`; c.textContent = q.nivel === q.max && q.max > 1 ? '¡Al máximo!' : q.nivel === 1 ? '¡Aprendida!' : `Nivel ${q.nivel}`; mun.append(c); setTimeout(() => c.remove(), 1100); };
    const paga = () => {
      A.prisa(); const t = sel, r = R[de(t)], antesDe = m.ceniza, abiertas = new Set(K.lista.filter(k => !est(k).faltan).map(k => k.id)); if (!compra(K, m, t.id)) { snd('ui_error'); A.niega(t.id); late(N[t.id], 'no'); late(pie, 'no'); return; }
      g.save(); seguro = false; const ya = performance.now(); racha = ya - ultima < 2600 ? racha + 1 : 0; ultima = ya; const q = est(t), b = $('.cz').getBoundingClientRect(); alComprar?.(t, r); sueltaBolsa(antesDe, 420); late($('.cz'), 'paga'); snd('ui_confirmar'); pie.querySelector('.go').classList.add('dado');
      A.compra({ id: t.id, desde: [b.left + 16, b.top + b.height / 2], nivel: q.nivel, max: q.max, cima: !!t.cima, racha, abre: K.lista.filter(k => k.tras?.includes(t.id) && !est(k).faltan && !abiertas.has(k.id)).map(k => k.id),
        alGolpe: () => { if (!vivo) return; pinta(); late(N[t.id], 'pum'); late(pie, 'pum'); if (!t.cima) return cartel(t, q); const G = $('.gran'); G.style.setProperty('--c', r.color); G.innerHTML = `<small>Cima de ${esc(r.nombre)}</small><b>${esc(t.nombre)}</b>`; late(G, 'va'); }, alAbrir: id => { if (vivo && id) late(N[id], 'abre'); } });
    };
    const borra = () => { if (!valorArbol(K, m.talentos)) return; if (!seguro) { seguro = true; snd('ui_mover'); return pinta(); } A.prisa(); const v = m.ceniza; reinicia(K, m); g.save(); seguro = false; snd('cambio'); alComprar?.(null); sel = K.lista.find(t => de(t) === de(sel) && !t.tras) ?? sel; encuadra(); const b = $('.cz').getBoundingClientRect(); A.reinicia([b.left + 16, b.top + b.height / 2], k => { if (!vivo) return; cuenta = Math.round(v + (m.ceniza - v) * k); bolsa.textContent = cuenta; late($('.cz'), 'cobra'); }); pinta(); };
    const fin = () => { A.prisa(); vivo = false; g.gfx.tapado = false; A.cierra(); g.ui.key = null; g.ui.hasModal = false; removeEventListener('resize', mide); snd('ui_cancelar'); e.classList.add('out'); setTimeout(() => e.remove(), 180); res(); };

    // Un toque elige; otro sobre la misma la compra. Con ratón, pasar por encima la enseña
    for (const t of K.lista) { const b = N[t.id]; b.onclick = () => { if (arrastre?.lejos) return; if (t === sel) paga(); else elige(t); }; if (!dedo) { b.onpointerenter = () => { if (t === sel) return; mira = t; pintaPie(); }; b.onpointerleave = () => { if (mira === t) { mira = null; pintaPie(); } }; } }
    e.querySelectorAll('[data-r]').forEach(b => { b.onclick = () => { const L = K.lista.filter(t => de(t) === +b.dataset.r); if (de(sel) !== +b.dataset.r) elige(L.find(t => alcanza(est(t))) ?? L[0]); }; }); $('.sal').onclick = fin; $('.re').onclick = borra;
    // En pantallas pequeñas se arrastra: a los lados cambia de rama
    const E = $('.esc'); E.onpointerdown = ev => { arrastre = una ? { x: ev.clientX, y: ev.clientY, c: [...cam], lejos: false } : null; };
    E.onpointermove = ev => { if (!una) return A.raton(ev.clientX / innerWidth - .5, ev.clientY / innerHeight - .5); if (!arrastre) return; const dx = ev.clientX - arrastre.x, dy = ev.clientY - arrastre.y; if (Math.hypot(dx, dy) > 12) arrastre.lejos = true; if (arrastre.lejos) { cam = [arrastre.c[0] - dx, arrastre.c[1] - dy]; mueve(); } };
    const suelta = ev => { const a = arrastre; if (!a) return; setTimeout(() => { arrastre = null; }, 0); if (!a.lejos) return; const dx = ev.clientX - a.x, j = de(sel) - Math.sign(dx); if (Math.abs(dx) > 60 && R[j]) e.querySelector(`[data-r="${j}"]`).click(); else if (e.classList.contains('baja')) va = [va[0], Math.max(-46 + 62 * u, Math.min(545 * u - innerHeight, cam[1]))]; }; E.onpointerup = suelta; E.onpointercancel = suelta;
    g.ui.key = k => { if (k === 'ArrowDown' || k === 's') anda(0, 1); else if (k === 'ArrowUp' || k === 'w') anda(0, -1); else if (k === 'ArrowRight' || k === 'd') anda(1, 0); else if (k === 'ArrowLeft' || k === 'a') anda(-1, 0); else if (k === 'Enter' || k === 'e' || k === ' ') paga(); else if (k === 'Escape') fin(); };
    addEventListener('resize', mide); mide(); requestAnimationFrame(sigue); setTimeout(() => { g.gfx.tapado = vivo; }, 300); // La sala no se ve: no hace falta dibujarla
  });
}
