// El mapamundi del capitán: una carta dibujada píxel a píxel con las regiones de roguelike/regiones.json. Se elige una, normal o en Hardcore, y se zarpa.
// Vale el teclado (flechas, Intro, Esc), el ratón, el dedo y el mando. Devuelve { id, hardcore } o null.
import { icon } from './icons.js';
import { medalla } from './escenas.js';
import { noise, rng } from '../nucleo/util.js';
import { snd } from '../audio/audio.js';
import { abierta, hardcoreAbierto, conseguido, regionDe, tramoDe, deRegion } from '../roguelike/regiones.js';

const A = 384, B = 232, n6 = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), reloj = s => s ? `${Math.floor(s / 3600) ? Math.floor(s / 3600) + ':' : ''}${String(Math.floor(s / 60) % 60).padStart(s >= 3600 ? 2 : 1, '0')}:${String(Math.round(s) % 60).padStart(2, '0')}` : '—';
const ROMANO = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];

// Todo lo que el mapa cuenta de una región, sin dibujar nada
export function datosRegion(g, r) {
  const D = g.D, K = D.regiones, m = g.meta, q = conseguido(m, r.id), L = (D.gimnasios?.lideres.lista ?? []).filter(l => deRegion(K, l, r)), t = tramoDe(D.plantas, r), S = Object.keys(D.criaturas).filter(i => { const c = D.criaturas[i]; return c.num >= r.numeros[0] && c.num <= r.numeros[1] && !c.formaDe && c.sale !== 'nunca'; }), seen = new Set([...m.seen, ...(m.starters || [])]), suyas = S.filter(i => seen.has(i)).length;
  return { r, abierta: abierta(K, m, r.id) && !!t, hardcore: hardcoreAbierto(K, m, r.id), lideres: L, total: t ? L.filter(l => D.plantas.findIndex(p => p.id === l.planta) < t.hasta || !l.region).length : 0, medallas: t ? L.filter(l => m.medallas?.[l.id] && (!l.region || D.plantas.findIndex(p => p.id === l.planta) < t.hasta)).length : 0, normal: q?.normal || 0, duro: q?.hardcore || 0, jefe: !!(q?.normal || q?.hardcore), mejor: q?.mejor, mejorDuro: q?.mejorHardcore, umbrario: S.length ? Math.floor(suyas / S.length * 100) : 0, suyas, especies: S.length, tras: r.tras && regionDe(K, r.tras)?.nombre };
}

// La carta: papel, mar con olas, una isla por región y niebla sobre las que faltan
function pinta(cv, K, D, sel, t) {
  const x = cv.getContext('2d'); if (!cv.base) {
    const im = x.createImageData(A, B), P = (i, j, c) => { const o = (j * A + i) * 4; im.data[o] = c[0]; im.data[o + 1] = c[1]; im.data[o + 2] = c[2]; im.data[o + 3] = 255; };
    const isla = (r, k, i, j) => { const [u, v] = r.mapa, dx = (i - u * A) / 1.35, dy = j - v * B, a = Math.atan2(dy, dx), R = (r.misterio ? 27 : 33) + (noise(Math.cos(a) * 1.7 + k * 9, Math.sin(a) * 1.7 + k * 5) - .5) * 30 + (noise(i * .16 + k, j * .16) - .5) * 9; return R - Math.hypot(dx, dy); };
    for (let j = 0; j < B; j++) for (let i = 0; i < A; i++) {
      const g = (noise(i * .05, j * .05) - .5) * 14 + ((i * 7 + j * 13) % 5 - 2) * 1.4, borde = Math.min(i, j, A - 1 - i, B - 1 - j); let c = [206 + g, 178 + g, 132 + g]; if (borde < 5) c = borde === 2 || borde === 4 ? [122, 78, 52] : [168 + g, 126 + g, 84 + g];
      else { let m = -1e9, r = null, k = 0; K.lista.forEach((q, z) => { const e = isla(q, z + 1, i, j); if (e > m) { m = e; r = q; k = z; } }); const col = n6(r.color), niebla = r.misterio || !D[k].abierta;
        if (m > 0) { const h = noise(i * .13 + k * 7, j * .13) * .7 + noise(i * .33, j * .33) * .3, s = m < 1.6 ? .52 : m < 4.5 ? 1.12 : h > .62 ? .78 : h > .5 ? .92 : 1.02, base = niebla ? [150, 128, 118] : col.map((q, z) => q * .5 + [120, 118, 72][z] * .5); c = m < 1.6 ? [92, 58, 44] : m < 4.5 ? [232, 208, 156] : base.map(q => q * s + g * .5); }
        else { const o = Math.sin(j * .9 + Math.sin(i * .11 + k) * 1.6), hh = noise(i * .09 + 40, j * .3); c = m > -4 ? [176 + g, 158 + g, 128 + g] : m > -9 && m < -7.4 ? [168 + g, 150 + g, 122 + g] : hh > .66 && o > .72 ? [166, 142, 112] : [206 + g, 178 + g, 132 + g]; } }
      P(i, j, c.map(v => Math.max(0, Math.min(255, v))));
    }
    const q = document.createElement('canvas'); q.width = A; q.height = B; const y = q.getContext('2d'); y.putImageData(im, 0, 0); const px = (c, ...L) => { y.fillStyle = c; for (const [a, b, w = 1, h = 1] of L) y.fillRect(Math.round(a), Math.round(b), w, h); };
    // montañas, árboles, torres y arcos, según la región
    K.lista.forEach((r, k) => { const R = rng(k * 77 + 5), [u, v] = r.mapa, cx = u * A, cy = v * B; if (r.misterio || !D[k].abierta) return; for (let i = 0; i < 26; i++) { const a = R() * 6.28, d = Math.sqrt(R()) * 24, i0 = Math.round(cx + Math.cos(a) * d * 1.3), j0 = Math.round(cy + Math.sin(a) * d); if (isla(r, k + 1, i0, j0) < 8) continue; const T = R();
      if (T < .28) { px('#5c4438', [i0, j0 - 6, 1, 1], [i0 - 1, j0 - 5, 3], [i0 - 2, j0 - 4, 5], [i0 - 3, j0 - 3, 7], [i0 - 4, j0 - 2, 9]); px('#f0e4d0', [i0, j0 - 6], [i0 - 1, j0 - 5, 2]); px('#8a6c58', [i0 - 1, j0 - 4, 2], [i0 - 2, j0 - 3, 3], [i0 - 3, j0 - 2, 4]); } else if (T < .8) { px('#5a3c34', [i0, j0 - 1, 1, 2]); px(k === 1 ? ['#e87aa4', '#f8a8c8'][i % 2] : ['#4c8248', '#6ca054'][i % 2], [i0 - 1, j0 - 4, 3, 3], [i0, j0 - 5]); } else if (k === 1) px('#c83c34', [i0 - 3, j0 - 5, 7], [i0 - 2, j0 - 3, 5], [i0 - 2, j0 - 5, 1, 5], [i0 + 2, j0 - 5, 1, 5]); else { px('#e8d8c0', [i0 - 1, j0 - 5, 3, 5]); px('#b8503c', [i0 - 2, j0 - 6, 5], [i0 - 1, j0 - 7, 3]); } } });
    // rosa de los vientos, serpiente marina y barquito
    { const a = A - 34, b = 34; for (let i = 1; i < 14; i++) { const w = Math.max(1, Math.round((14 - i) / 4)); px(i > 7 ? '#7a4e34' : '#a8503c', [a - (w >> 1), b - i, w], [a - (w >> 1), b + i, w], [a - i, b - (w >> 1), 1, w], [a + i, b - (w >> 1), 1, w]); } for (let i = 1; i < 7; i++) px('#7a4e34', [a - i, b - i], [a + i, b - i], [a - i, b + i], [a + i, b + i]); px('#ffe0a0', [a - 1, b - 1, 3, 3]); }
    { const a = 40, b = 46; for (let k = 0; k < 3; k++) for (let i = -5; i <= 5; i++) { const h = Math.round(Math.sqrt(25 - i * i)); px('#5a7a78', [a + k * 14 + i, b - h, 1, 2]); } px('#5a7a78', [a - 10, b - 9, 5, 3], [a - 6, b - 7, 2, 7]); px('#a8503c', [a - 9, b - 8]); }
    cv.base = q;
  }
  x.imageSmoothingEnabled = false; x.drawImage(cv.base, 0, 0);
  // ruta de puntos entre regiones, que avanza
  const pt = r => [r.mapa[0] * A, r.mapa[1] * B]; for (let i = 1; i < K.lista.length; i++) { const [a, b] = pt(K.lista[i - 1]), [c, d] = pt(K.lista[i]), n = Math.round(Math.hypot(c - a, d - b) / 7), va = D[i].abierta; for (let k = 3; k < n - 3; k++) { const u = k / n, s = Math.sin(u * Math.PI) * 14; if (!va && k % 3) continue; x.fillStyle = va && (k + Math.floor(t * 4)) % 4 === 0 ? '#ffe9a8' : va ? '#a8503c' : '#a88a6a'; x.fillRect(Math.round(a + (c - a) * u), Math.round(b + (d - b) * u - s), 3, 2); } }
  // niebla que se mueve
  K.lista.forEach((r, k) => { if (D[k].abierta) return; const [a, b] = pt(r); for (let i = 0; i < 22; i++) { const u = i * 2.4 + k, d = 8 + i * 1.6, px = Math.round(a + Math.cos(u) * d * 1.2 + Math.sin(t * .5 + i) * 4), py = Math.round(b + Math.sin(u) * d * .7), w = 16 + i % 4 * 4; x.fillStyle = i % 3 ? '#e4d6c0d8' : '#f4ead8d8'; x.fillRect(px - w / 2, py - 3, w, 6); x.fillRect(px - w / 2 + 3, py - 5, w - 6, 10); } });
  const [a, b] = pt(K.lista[sel]), z = Math.round(Math.sin(t * 5) * 2); x.fillStyle = '#3a1c2c'; x.fillRect(a - 5, b - 45 + z, 11, 9); x.fillRect(a - 3, b - 36 + z, 7, 3); x.fillRect(a - 1, b - 33 + z, 3, 3); x.fillStyle = K.lista[sel].color; x.fillRect(a - 4, b - 44 + z, 9, 7); x.fillRect(a - 2, b - 37 + z, 5, 3); x.fillRect(a, b - 34 + z, 1, 3); x.fillStyle = '#fff6e0'; x.fillRect(a - 2, b - 42 + z, 2, 2);
}

export function mapamundi(g, inicial) {
  const K = g.D.regiones, D = K.lista.map(r => datosRegion(g, r)); let i = Math.max(0, K.lista.findIndex(r => r.id === inicial)), duro = false, vivo = true, ya = false;
  return new Promise(res => {
    const e = document.createElement('div'); e.className = 'mundi'; e.innerHTML = `<div class="mm-in" role="dialog" aria-label="Mapa del capitán"><h2>El mapa del capitán</h2><div class="mm-c"><canvas width="${A}" height="${B}"></canvas>${K.lista.map((r, k) => `<button class="mm-r" data-r="${k}" style="left:${r.mapa[0] * 100}%;top:${r.mapa[1] * 100}%;--c:${r.color}"></button>`).join('')}</div><div class="mm-f"></div></div>`; document.body.append(e);
    const cv = e.querySelector('canvas'), f = e.querySelector('.mm-f'), t0 = performance.now(), fin = v => { if (ya) return; ya = true; vivo = false; if (g.ui.key === tecla) g.ui.key = null; e.classList.add('out'); setTimeout(() => e.remove(), 200); res(v); };
    const va = () => { const d = D[i]; if (!d.abierta || duro && !d.hardcore) return snd('ui_error'); snd('ui_confirmar'); fin({ id: d.r.id, hardcore: duro }); };
    const hoja = () => {
      const d = D[i], r = d.r, dato = (n, v) => `<div><dt>${n}</dt><dd>${v}</dd></div>`; if (duro && !d.hardcore) duro = false;
      e.querySelectorAll('.mm-r').forEach((b, k) => { const q = D[k]; b.className = `mm-r ${k === i ? 'on' : ''} ${q.abierta ? '' : 'no'}`; b.innerHTML = `<b>${q.abierta || !q.r.misterio ? q.r.nombre : '¿?'}</b><small>Región ${ROMANO[q.r.generacion] ?? q.r.generacion}</small>`; b.setAttribute('aria-pressed', k === i); });
      f.style.setProperty('--c', r.color); f.innerHTML = `<h3>${r.misterio ? 'Tierra sin nombre' : r.nombre}<small>Región ${ROMANO[r.generacion] ?? r.generacion}</small></h3><p>${r.texto}</p>${d.abierta ? `<div class="mm-m" title="Medallas">${d.lideres.map(l => medalla(l, 2, !!g.meta.medallas?.[l.id], !!g.meta.medallasDuras?.[l.id])).join('')}</div><dl>${dato('Medallas', `${d.medallas} de ${d.total}`)}${dato('Jefe final', d.jefe ? 'Vencido' : 'Sin vencer')}${dato('Umbrario', `${d.umbrario}% <i>(${d.suyas} de ${d.especies})</i>`)}${dato('Mejor tiempo', reloj(d.mejor))}${dato('Victorias', d.normal)}${dato('En Hardcore', d.duro ? `${d.duro} <i>(${reloj(d.mejorDuro)})</i>` : d.hardcore ? '0' : 'Cerrado')}</dl><div class="mm-d" role="group" aria-label="Dificultad"><button data-d="0" aria-pressed="${!duro}">Normal</button><button data-d="1" aria-pressed="${duro}" ${d.hardcore ? '' : 'disabled'}>${icon('jefe', d.hardcore ? '#ffb84a' : '#6a5a7a', 2)}Hardcore</button></div><p class="mm-n">${duro ? K.hardcore.avisos[0] + '.' : d.hardcore ? 'Con cada región completada se abre su Hardcore.' : `Completa ${r.nombre} para abrir su Hardcore.`}</p>` : `<p class="mm-n">${icon('cerradura', '#b8a4cc', 3)} ${r.misterio ? 'Nadie ha vuelto de allí con un mapa. Todavía.' : `Completa ${d.tras} para que el capitán pueda llevarte.`}</p>`}<button class="go" ${d.abierta ? '' : 'disabled'}>${d.abierta ? `Zarpar a ${r.nombre}${duro ? ' en Hardcore' : ''}` : 'Ruta cerrada'}</button><button class="lnk">Volver al muelle</button>`;
      f.querySelectorAll('[data-d]').forEach(b => { b.onclick = () => { duro = b.dataset.d === '1'; snd('ui_mover'); hoja(); }; }); f.querySelector('.go').onclick = va; f.querySelector('.lnk').onclick = () => { snd('ui_cancelar'); fin(null); };
    };
    const sel = k => { i = (k + D.length) % D.length; duro = false; snd('ui_mover'); hoja(); }, tecla = k => { if (performance.now() - t0 < 200) return; if (k === 'ArrowRight' || k === 'd') sel(i + 1); else if (k === 'ArrowLeft' || k === 'a') sel(i - 1); else if (['ArrowUp', 'ArrowDown', 'w', 's'].includes(k)) { if (D[i].hardcore) { duro = !duro; snd('ui_mover'); hoja(); } else snd('ui_error'); } else if (k === 'Enter' || k === 'e' || k === ' ') va(); else if (k === 'Escape') { snd('ui_cancelar'); fin(null); } };
    e.querySelectorAll('.mm-r').forEach((b, k) => { b.onclick = () => sel(k); }); g.ui.key = tecla; hoja(); const pasa = n => { if (!vivo) return; pinta(cv, K, D, i, n / 1000); setTimeout(() => requestAnimationFrame(pasa), 70); }; requestAnimationFrame(pasa);
  });
}
