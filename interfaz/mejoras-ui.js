// Las mejoras del entrenador durante el combate: una ficha por cada una, que se toca para leer qué hace y que salta cuando se nota. Y el rótulo de los golpes críticos.
// Cuáles son, en roguelike/activas.js. Cuándo se notan lo dice el motor; quien llama es combate/battle.js (luce). Estilos, en mejoras.css.
import { icon } from './icons.js';
import { activas } from '../roguelike/activas.js';
import { sendaDe } from '../roguelike/lecciones.js';
import { quieto } from './festejos.js';
import { snd } from '../audio/audio.js';
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`), E = (c, h = '') => { const e = document.createElement('div'); e.className = c; e.innerHTML = h; return e; };
const veces = n => n ? `En este combate se ha notado ${n === 1 ? 'una vez' : `${n} veces`}` : 'En este combate aún no se ha notado';

// ---------- piezas sueltas: las usan el combate, el mapa y la pantalla de elegir clase (interfaz/build-ui.js), para que una mejora se vea igual en todas partes
// m: una de activas(). sube: la ficha enseña el nivel que ganaría
export const ficha = (m, { cls = '', sube = false } = {}) => `<button type="button" class="mjc ${cls}" data-f="${esc(m.fuente)}" style="--c:${esc(m.color)}" aria-expanded="false" aria-label="${esc(m.nombre)}${m.nivel ? `, nivel ${m.nivel}${m.max ? ` de ${m.max}` : ''}` : ''}"><span class="mi">${icon(m.icono, m.color, 3)}</span><span class="mt2"><b>${esc(m.nombre)}</b>${m.max ? `<i>${Array.from({ length: m.max }, (_, i) => `<u class="${i < m.nivel ? 'on' : sube && i === m.nivel ? 'ya' : ''}"></u>`).join('')}</i>` : ''}</span></button>`;
// Lo que hace, nivel a nivel: lo que tienes, lo que ganas si la eliges (sube) y lo que queda por subir
const GRUPO = { tiene: 'Lo que tienes', sube: 'Lo que ganas si la eliges', falta: 'Por subir' }, CORTO = { tiene: 'Lo tienes', sube: 'Lo ganas ahora', falta: 'Por subir' };
function niveles(m, sube) { let antes; return `<ul class="nvs">${sendaDe(m, m.nivel || 0, sube).map(q => { const g = q.estado === 'pisado' ? 'tiene' : q.estado, t = g === antes ? '' : `<li class="gr">${GRUPO[antes = g]}</li>`; return `${t}<li class="${q.estado}" data-e="${CORTO[g]}"><b>${q.n}</b><span>${esc(q.texto)}${q.estado === 'pisado' ? ' <small>Ya lo mejora otro nivel</small>' : ''}</span></li>`; }).join('')}</ul>`; }
export const detalle = (m, { sube = false, pie = '' } = {}) => `<header>${icon(m.icono, m.color, 3)}<div><b>${esc(m.nombre)}</b><small>${esc(m.de)}${m.max ? m.nivel ? `, nivel ${m.nivel} de ${m.max}` : ', nuevo' : ''}</small></div></header>${m.lore ? `<p class="lor">${m.texto ? `<b>${esc(m.texto)}.</b> ` : ''}«${esc(m.lore)}»</p>` : ''}${m.niveles ? niveles(m, sube) : `<ul>${m.textos.map(t => `<li>${esc(t)}</li>`).join('')}</ul>`}<p class="pie">${esc(pie)}</p>`;
// Coloca el detalle junto a su ficha: al lado o, si van en fila, debajo
export function arrima(e, ficha, fila = innerWidth <= 700) { const r = ficha.getBoundingClientRect(); e.style.left = Math.max(10, Math.min(fila ? r.left : r.right + 12, innerWidth - 10 - e.offsetWidth)) + 'px'; e.style.top = Math.max(10, Math.min(fila ? r.bottom + 10 : r.top, innerHeight - 10 - e.offsetHeight)) + 'px'; }

export class Mejoras {
  constructor(ui) {
    this.ui = ui; this.L = []; this.caja = E('mejs'); this.caja.hidden = true; this.caja.setAttribute('role', 'group'); this.caja.setAttribute('aria-label', 'Tus mejoras de entrenador'); ui.root.append(this.caja);
    this.caja.addEventListener('click', e => { const b = e.target.closest('.mjc'); if (b) this.abre(b.dataset.f === this.fuente ? null : b.dataset.f); });
    addEventListener('pointerdown', e => { if (this.fuente && !e.target.closest?.('.mejs,.mjd')) this.abre(null); }, true);
  }
  // Las pinta al empezar un combate; sin combate, las quita
  empieza(on) {
    this.abre(null); this.n = {}; const g = this.ui.g; this.L = on && g.run ? activas(g.run, g.lecciones()) : []; this.caja.hidden = !this.L.length; this.caja.classList.toggle('muchas', this.L.length > 4);
    this.caja.innerHTML = this.L.map(m => ficha(m)).join('');
    this.ancho = this.L.length && innerWidth > 700 ? this.caja.offsetLeft + this.caja.offsetWidth + 14 : 0; this.repasa();
  }
  boton(f) { return [...this.caja.children].find(b => b.dataset.f === f); }
  de(f) { return this.L.find(m => m.fuente === f); }
  // Las que valen una vez se apagan al gastarse
  repasa() {
    const g = this.ui.g; if (this.L.length && innerWidth <= 700) this.caja.style.top = Math.max(52, ...['10', '11'].map(k => this.ui.pl[k]).filter(p => !p.hidden).map(p => p.offsetTop + p.offsetHeight)) + 12 + 'px'; else this.caja.style.top = ''; // en el móvil, debajo de las placas rivales
    if (this.L.length && g.run) for (const m of activas(g.run, g.lecciones())) { const q = this.de(m.fuente); if (q) q.gastada = m.gastada; this.boton(m.fuente)?.classList.toggle('gastada', !!m.gastada); }
  }

  // ---------- el detalle
  abre(f) {
    if (!f && !this.fuente) return; this.ficha?.remove(); this.ficha = null; this.fuente = f; for (const b of this.caja.children) b.setAttribute('aria-expanded', b.dataset.f === f); const m = f && this.de(f); snd('ui_mover'); if (!m) return;
    const e = this.ficha = E('mjd', detalle(m)); e.style.setProperty('--c', m.color); this.ui.root.append(e); this.pie(); arrima(e, this.boton(f));
  }
  pie() { const m = this.de(this.fuente), p = this.ficha?.querySelector('.pie'); if (p) p.textContent = m.gastada ? 'Ya la has gastado' : veces(this.n[m.fuente]); }
  // Con el teclado o el mando: de una a la siguiente, y a ninguna
  siguiente() { const i = this.L.findIndex(m => m.fuente === this.fuente); this.abre(this.L[i + 1]?.fuente ?? null); }

  // ---------- cuando se nota
  // fuerte: ha cambiado lo que pasa, y su icono vuela hasta la criatura (punto: [x, y] en pantalla). Si solo suma, la ficha da un toque de luz
  enciende(f, fuerte, punto) {
    const b = this.boton(f), m = this.de(f); if (!b) return; this.n[f] = (this.n[f] || 0) + 1; this.pie();
    b.classList.remove('salta', 'toca'); void b.offsetWidth; b.classList.add(fuerte ? 'salta' : 'toca'); clearTimeout(b.t); b.t = setTimeout(() => b.classList.remove('salta', 'toca'), fuerte ? 1500 : 600);
    if (!fuerte) return; snd('mejora', { gain: .35, rate: 1.5 }); if (punto && !quieto()) this.vuela(b.querySelector('.mi'), m, punto);
  }
  vuela(de, m, [x, y]) {
    const r = de.getBoundingClientRect(), x0 = r.left + r.width / 2, y0 = r.top + r.height / 2, pasos = Array.from({ length: 9 }, (_, i) => { const t = i / 8; return [x0 + (x - x0) * t, y0 + (y - y0) * t - Math.sin(t * Math.PI) * 70, t]; });
    for (let k = 0; k < 7; k++) { // el icono y su estela de píxeles
      const e = E(k ? 'mjv es' : 'mjv', k ? '' : icon(m.icono, m.color, 4)); e.style.setProperty('--c', m.color); this.ui.root.append(e); const s = k ? 1 - k * .11 : 1;
      e.animate(pasos.map(([a, b, t]) => ({ transform: `translate(${a}px,${b}px) translate(-50%,-50%) scale(${s * (k ? 1 : .8 + t * .5)})`, opacity: k ? .9 - k * .1 : 1 })), { duration: 340, delay: k * 22, fill: 'both', easing: 'cubic-bezier(.5,0,.9,.6)' }).finished.then(() => e.remove(), () => e.remove());
    }
    setTimeout(() => { const e = E('mjv lle', '<s></s>' + icon(m.icono, m.color, 5)); e.style.setProperty('--c', m.color); e.style.left = x + 'px'; e.style.top = y + 'px'; this.ui.root.append(e); setTimeout(() => e.remove(), 620); }, 340);
  }

  // ---------- golpe crítico
  // [x, y]: encima de quien lo recibe. mio: lo ha dado una de las tuyas. extra: otra línea, como «¡Muy eficaz!». fuentes: las mejoras que lo han hecho más fácil
  critico([x, y], dano, { mio, extra = '', fuentes = [], centro = [x, y] }) {
    const M = fuentes.map(f => this.de(f)).filter(Boolean), W = innerWidth, chico = W <= 700, q = chico ? 104 : 170; x = Math.max(q, Math.min(W - q, x)); y = Math.max(chico ? 210 : 190, y);
    const e = E('crt' + (mio ? '' : ' suyo'), `<div class="est"></div><b>¡CRÍTICO!</b><strong>${+dano || 0}</strong>${extra || M.length ? `<p>${extra ? `<span>${esc(extra)}</span>` : ''}${M.map(m => `<span style="color:${esc(m.color)}">${icon(m.icono, m.color, 2)}${esc(m.nombre)}</span>`).join('')}</p>` : ''}`); e.style.left = x + 'px'; e.style.top = y + 'px'; this.ui.root.append(e); setTimeout(() => e.remove(), 1400);
    if (quieto() || this.ui.g.meta.quieto) return; const l = E('crl' + (mio ? '' : ' suyo')); l.style.setProperty('--x', centro[0] + 'px'); l.style.setProperty('--y', centro[1] + 'px'); this.ui.root.prepend(l); setTimeout(() => l.remove(), 520);
  }
}
