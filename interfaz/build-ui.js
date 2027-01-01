// Tu build: las clases de entrenador que llevas, los huecos que te quedan, las mechas y lo demás. En el mapa, a la izquierda; y al elegir una clase, al lado de las cartas.
// Qué lleva, en roguelike/activas.js (build). La ficha y el detalle son los mismos que en combate: mejoras-ui.js. Estilos, en build.css.
import { build, deClase } from '../roguelike/activas.js';
import { ficha, detalle, arrima } from './mejoras-ui.js';
import { snd } from '../audio/audio.js';
const E = (c, h = '') => { const e = document.createElement('div'); e.className = c; e.innerHTML = h; return e; };
const HUECO = 'libre', libre = '<button type="button" class="mjc lib" data-f="libre" aria-expanded="false" aria-label="Hueco libre"><span class="mi">+</span><span class="mt2"><b>Hueco libre</b></span></button>';
const sobre = (n, k) => `<div class="mjh"><b>${n === 1 ? 'Te queda un hueco' : `Te quedan ${n} huecos`}</b><p>Puedes combinar ${k} clases de entrenador en una partida. Al llegar a cada planta eliges una: nueva, o subir de nivel una que ya llevas.</p></div>`;

export class Build {
  constructor(ui) {
    this.ui = ui; this.caja = E('bld'); this.caja.hidden = true; this.caja.setAttribute('role', 'group'); this.caja.setAttribute('aria-label', 'Tu build'); ui.root.append(this.caja);
    const de = e => e.target.closest?.('.mjc');
    this.caja.addEventListener('pointerover', e => { if (e.pointerType === 'mouse' && !this.fija && de(e)) this.abre(de(e).dataset.f); });
    this.caja.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse' && !this.fija) this.abre(null); });
    // Un clic la deja abierta; otro la cierra
    this.caja.addEventListener('click', e => { const f = de(e)?.dataset.f; if (!f) return; const otra = !(this.fija && this.fuente === f); this.fija = otra; this.abre(otra ? f : null); });
    addEventListener('resize', () => { if (!this.caja.hidden) this.sitio(); });
    addEventListener('pointerdown', e => { if (this.fuente && !e.target.closest?.('.bld,.mjd')) this.abre(null); }, true);
  }
  lee() { const g = this.ui.g, D = g.D; return build(g.run, g.lecciones(), D.entrenador.maxClases, g.mechas(), D.poderes.max); }
  get lista() { return this.B ? [...this.B.clases, ...this.B.otras] : []; }
  boton(f) { return [...this.caja.querySelectorAll('.mjc')].find(b => b.dataset.f === f); }
  // En el mapa. Se llama a menudo (ui.hud): solo se rehace si algo ha cambiado, para no cerrar lo que estés leyendo
  pinta() {
    const g = this.ui.g; if (!g.run) { this.abre(null); this.B = this.k = null; this.caja.hidden = true; return; }
    const B = this.lee(), k = JSON.stringify([B.libres, [...B.clases, ...B.otras].map(m => [m.fuente, m.nombre, m.nivel, m.max, m.textos, !!m.gastada])]), antes = this.B; this.caja.hidden = false; this.sitio(); if (k === this.k) return;
    this.B = B; this.k = k; this.caja.innerHTML = `<div class="hcs">${B.clases.map(m => ficha(m)).join('')}${libre.repeat(B.libres)}</div>${B.otras.length ? `<div class="otr">${B.otras.map(m => ficha(m, { cls: m.gastada ? 'gastada' : '' })).join('')}</div>` : ''}`;
    for (const m of antes ? B.clases : []) if (m.nivel > (antes.clases.find(q => q.fuente === m.fuente)?.nivel || 0)) { const b = this.boton(m.fuente); b.dataset.t = `Nivel ${m.nivel}`; b.classList.add('nace'); setTimeout(() => b.classList.remove('nace'), 1700); }
    if (this.fuente) this.abre(this.boton(this.fuente) ? this.fuente : null);
  }
  // Debajo de lo de arriba, que ocupa una fila o varias
  sitio() { const t = document.querySelector('#top'), y = Math.max(0, ...['#path', '#bag', '#rel', '#cora', '#sys'].map(s => t.querySelector(s)).filter(e => e?.offsetHeight && e.childNodes.length).map(e => e.getBoundingClientRect().bottom)); this.caja.style.top = Math.max(52, y + 14) + 'px'; }
  cierra() { this.pop?.remove(); this.pop = null; }
  abre(f) {
    if (!f) this.fija = false; if (!f && !this.fuente) return; const igual = f === this.fuente && this.pop; this.cierra(); this.fuente = f; for (const b of this.caja.querySelectorAll('.mjc')) b.setAttribute('aria-expanded', b.dataset.f === f); if (!f) return; if (!igual) snd('ui_mover');
    const b = this.boton(f), m = this.lista.find(q => q.fuente === f); if (!b) return; this.globo(this.ui.root, b, m ? detalle(m, { pie: m.gastada ? 'Ya la has gastado' : '' }) : sobre(this.B.libres, this.ui.g.D.entrenador.maxClases), m?.color);
  }
  globo(donde, junto, html, color = '#c8b4dc') { this.cierra(); const e = this.pop = E('mjd', html); e.style.setProperty('--c', color); donde.append(e); arrima(e, junto); }
  // Con la Z: de una a la siguiente, y a ninguna
  siguiente() { const L = this.lista, i = L.findIndex(m => m.fuente === this.fuente), q = L[i + 1]?.fuente ?? null; this.fija = !!q; this.abre(q); }

  // ---------- al elegir una clase. m: la ventana; L: las que se ofrecen. Al lado salen tus huecos y, debajo de todo, los niveles de la que mires; si es una de las ofrecidas, también dónde iría
  elige(m, L) {
    this.abre(null); const B = this.lee(), max = this.ui.g.D.entrenador.maxClases, lado = m.querySelector('.tub'), ofrece = new Map(L.map(q => [q.id, deClase({ ...q, nivel: q.tengo, textos: [] })]));
    lado.innerHTML = `<h3>Tu build <small>${B.libres ? `${B.libres} ${B.libres === 1 ? 'hueco libre' : 'huecos libres'} de ${max}` : 'sin huecos libres'}</small></h3><div class="hcs"></div>`; const panel = E('mjd niv'); lado.after(panel); panel.setAttribute('aria-live', 'polite'); const nota = m.querySelector('.nt2'); if (nota) lado.append(nota);
    const caja = lado.querySelector('.hcs'), ancho = () => getComputedStyle(panel).display !== 'none'; let visto;
    const huecos = o => { caja.innerHTML = B.clases.map(q => ficha(q, { sube: o?.fuente === q.fuente, cls: o?.fuente === q.fuente ? 'mira' : '' })).join('') + (o && !o.nivel ? ficha(o, { sube: true, cls: 'mira nueva' }) : '') + libre.repeat(Math.max(0, B.libres - (o && !o.nivel ? 1 : 0))); };
    const pon = (f, o, q, junto) => { // o: la ofrecida que se mira; q: lo que se lee
      const html = q ? detalle(q, { sube: !!o }) : sobre(B.libres, max), c = q?.color ?? '#c8b4dc'; if (ancho()) { this.cierra(); panel.innerHTML = html; panel.style.setProperty('--c', c); } else if (junto) this.globo(m, junto, html, c); visto = f;
    };
    const carta = (id, junto) => { const o = ofrece.get(id); if (visto === 'c' + id && !junto) return; huecos(o); pon('c' + id, o, o, junto); };
    const hueco = b => { const f = b.dataset.f; if (visto === f && ancho()) return; pon(f, null, f === HUECO ? null : B.clases.find(q => q.fuente === f) ?? ofrece.get(f.slice(6)), b); };
    const mira = e => { const b = e.target.closest?.('.mjc'), k = e.target.closest?.('.card'); if (b && lado.contains(b)) hueco(b); else if (k) carta(k.dataset.v, !ancho() && e.target.closest('.vn')); };
    m.addEventListener('pointerover', e => { if (e.pointerType === 'mouse') mira(e); }); m.addEventListener('focusin', mira);
    // «Ver niveles» está dentro de la carta: leer no es elegir
    m.addEventListener('click', e => { const v = e.target.closest?.('.vn'); if (v) { e.stopPropagation(); e.preventDefault(); carta(v.dataset.n, v); } else if (e.target.closest?.('.mjc')) mira(e); else if (this.pop) { e.stopPropagation(); if (!e.target.closest?.('.mjd')) this.cierra(); } }, true); // con el detalle abierto, tocar fuera solo lo cierra
    m.addEventListener('scroll', () => this.cierra()); carta(L[0].id);
  }
}
