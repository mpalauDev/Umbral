// El mapa de una región de islas: la carta de navegar, con todas las islas, y lo que cambia en el de siempre cuando es el de una isla. Lo usa menu.js.
import { icon } from './icons.js';
import { noise } from '../nucleo/util.js';
import { contornoIsla } from '../escenario/isla.js';
import { paginaCuaderno } from './cuaderno.js';

const INK = '#4a2434', hx = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)), COMUN = { x: .5, y: .5, r: 20, color: '#8aa070', motivos: [] };
const ESTADO = q => q.cerrada ? ['ce', 'Cerrada'] : q.aqui ? ['aq', 'Estás aquí'] : q.ganada ? ['ok', 'Medalla ganada'] : q.pisada ? ['vi', 'Visitada'] : ['', 'Sin visitar'];
const fichas = g => g.islas().map((q, k) => ({ ...q, k: k + 1, c: { ...COMUN, ...g.D.islas.lista[q.p.id].carta } }));

// Los botones para cambiar de la isla a la carta y al cuaderno
export const vistas = m => `<div class="vistas">${[['', 'Esta isla'], ['islas', 'Las islas'], ['cuaderno', 'Cuaderno']].map(([v, t]) => `<button data-a="carta" data-v="${v}" class="${v === (m.carta || '') ? 'on' : ''}" aria-pressed="${v === (m.carta || '')}">${t}</button>`).join('')}</div>`;
const nombre = g => g.D.mundos?.[g.planta.mundo - 1]?.nombre ?? g.region.nombre, marea = g => { const K = g.D.islas.mareas[g.marea]; return `<p class="mar">${icon(K.icono, INK, 2)}<b>${K.nombre}.</b> ${K.texto}.${g.isla?.faro ? ` Se cambia con la rueda de «${g.isla.salas.find(s => s.id === g.isla.faro).nombre}».` : ''}</p>`; };
export function notaIsla(m) {
  const g = m.g, q = g.islas().find(q => q.aqui), l = g.lider; return `<h2>${g.planta.nombre} <small>${nombre(g)}</small></h2><p class="nt">${q.ganada ? 'Ya tienes su medalla. El barco espera en el muelle' : l ? `Vence a ${g.T[l.id].nombre} para ganar la ${l.medalla.nombre}` : g.isla?.sinLider ? 'Aquí no hay medalla. Hay otras cosas' : 'Vence a quien la guarda'}</p>${marea(g)}<dl class="cta">${g.estadisticas().filter(([t]) => t !== 'Planta').slice(0, 4).map(([t, v]) => `<div><dt>${t}</dt><dd>${v}</dd></div>`).join('')}</dl>`;
}
export function paginaIslas(m) {
  if (m.carta === 'cuaderno') return paginaCuaderno(m, vistas);
  const g = m.g, L = fichas(g), q = L.find(q => q.p.id === m.sel.isla) || L.find(q => q.aqui); m.sel.isla = q.p.id; const ir = g.puedeZarpar, ho = g.puedeIrHoguera(q.p.id), nota = g.battle ? 'No en combate' : 'Ahora no puedes';
  const d = `<div class="fi"><h2>${icon(q.ganada ? 'bola' : 'agua', INK, 3)}${q.p.nombre}</h2><p class="es">${ESTADO(q)[1]}</p><p>${q.c.nota || ''}</p>${q.aqui ? '' : `<button class="bt" data-a="zarpa" data-v="${q.p.id}" ${ir && !q.cerrada ? '' : 'disabled'}>${q.cerrada || (ir ? 'Navegar hasta aquí' : nota)}</button>`}${q.hoguera ? `<button class="bt" data-a="hogar" data-v="${q.p.id}" ${ho ? '' : 'disabled'}>${ho ? 'Ir a su hoguera' : q.aqui ? 'Ya estás en su hoguera' : nota}</button>` : q.cerrada ? '' : `<p class="es">Enciende su hoguera para volver a ella desde aquí</p>`}</div>`;
  return [`${vistas(m)}<h2>${nombre(g)}</h2><p class="nt">${g.cuantasGanadas} ${g.cuantasGanadas === 1 ? 'medalla' : 'medallas'} de ${g.cuantosLideres}</p>${marea(g)}<p class="nt">Elige una isla para navegar hasta ella. En todas encuentras lo que dejaste, y entre hogueras viajas al momento.</p>`, `<div class="plano carta"><canvas></canvas><div class="mc"></div></div>${d}`];
}
// Dibujitos de la carta: «qué x y color», desde el centro de la isla
const DIBUJO = {
  arbol(px, x, y) { px('#5a3c34', x, y + 3, 1, 3); px('#2c6a40', x - 2, y, 5, 3); px('#2c6a40', x - 1, y - 2, 3, 2); },
  casa(px, x, y, c = '#b0483c') { px('#f0e0c0', x - 2, y, 5, 4); px(c, x - 3, y - 2, 7, 2); px('#4a3030', x, y + 2, 1, 2); },
  faro(px, x, y) { for (let k = 0; k < 9; k++) px(k >> 1 & 1 ? '#c84a4a' : '#f4ead8', x - 1, y + k, 3); px('#ffe060', x - 1, y - 2, 3, 2); px('#6a3038', x - 1, y - 3, 3); },
  pico(px, x, y, c = '#6a5048') { for (let k = 0; k < 9; k++) px(c, x - k, y + k, 2 * k + 1); for (let k = 0; k < 3; k++) px('#e8dcc8', x - k, y + k, 2 * k + 1); }
};
export function pintaIslas(m) {
  if (m.carta === 'cuaderno') return;
  const g = m.g, S = m.S, caja = m.el.querySelector('.plano'), w = Math.floor((caja.clientWidth - (m.movil ? 0 : 232)) / S), h = Math.floor(caja.clientHeight / S), cv = caja.firstChild; if (w < 20 || h < 20) return; cv.width = w; cv.height = h; cv.style.width = w * S + 'px'; cv.style.height = h * S + 'px';
  const libre = !m.movil && caja.clientHeight < 480 ? w - 300 / S : w, k = Math.min(1, libre / 230, h / 150), L = fichas(g).map(q => ({ ...q, x: q.c.x * libre, y: q.c.y * h, r: q.c.r * k })), x = cv.getContext('2d'), im = x.createImageData(w, h);
  const dentro = (q, i, j) => { const dx = (i - q.x) / 1.3, dy = (j - q.y) * 1.25, a = Math.atan2(dy, dx); return q.r + (noise(Math.cos(a) * 1.7 + q.k * 9, Math.sin(a) * 1.7 + q.k * 5) - .5) * q.r * .9 + (noise(i * .2 + q.k, j * .2) - .5) * 5 - Math.hypot(dx, dy); };
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    let M = -1e9, q = null; for (const z of L) { const e = dentro(z, i, j); if (e > M) { M = e; q = z; } } let c, a = 255;
    if (M > 0) { let b = hx(q.c.color); if (!q.pisada) b = b.map(v => v * .35 + 130); const t = noise(i * .22 + q.k * 7, j * .22), s = t > .62 ? .8 : t > .5 ? .93 : 1.05; c = M < 1.3 ? q.p.id === m.sel.isla ? [178, 44, 40] : [70, 42, 40] : M < 3.4 ? [240, 216, 160] : b.map(v => Math.min(255, v * s)); }
    else { c = [92, 148, 156]; a = M > -2.6 ? 150 : M > -6 && M < -4.8 ? 120 : noise(i * .09 + 40, j * .3) > .6 && Math.sin(j * 1.1 + Math.sin(i * .13) * 1.6) > .7 ? 120 : 34; }
    im.data.set([...c, a], (j * w + i) * 4);
  }
  x.putImageData(im, 0, 0); const px = (c, a, b, u = 1, v = 1) => { x.fillStyle = c; x.fillRect(Math.round(a), Math.round(b), u, v); };
  // Las rutas: cada isla con la más cercana de las que ya están unidas, primero entre las que has pisado
  const une = [L.find(q => q.aqui)], resto = L.filter(q => !q.aqui), rutas = [], lejos = (a, b) => Math.hypot(a.x - b.x, a.y - b.y); while (resto.length) { let m = null; for (const A of une) for (const B of resto) { const d = lejos(A, B) + (A.pisada && B.pisada ? 0 : 1e4); if (!m || d < m.d) m = { A, B, d }; } rutas.push(m); une.push(m.B); resto.splice(resto.indexOf(m.B), 1); }
  for (const { A, B } of rutas) { const n = Math.round(lejos(A, B) / 5), ya = A.pisada && B.pisada; for (let t = 0; t <= n; t++) { const X = A.x + (B.x - A.x) * t / n, Y = A.y + (B.y - A.y) * t / n; if (L.every(z => dentro(z, X, Y) < 0) && (ya || t % 2)) px(ya ? '#b03a34' : '#6a5040', X - 1, Y - 1, 3, 2); } }
  for (const q of L) if (q.pisada) for (const d of q.c.motivos) { const [n, a, b, c] = d.split(' '); DIBUJO[n]?.(px, q.x + a * k, q.y + b * k, c); }
  const B = L.find(q => q.aqui), X = B.x + B.r * 1.55, Y = B.y + B.r * .45; px('#7a4230', X - 6, Y, 13, 2); px('#7a4230', X - 4, Y + 2, 9, 2); px('#5a3c34', X, Y - 11, 1, 11); for (let t = 0; t < 8; t++) px('#f4ead8', X + 2, Y - 10 + t, 2 + (t * .7 | 0));
  caja.querySelector('.mc').innerHTML = L.map(q => { const [c, t] = ESTADO(q); return `<button data-a="isla" data-v="${q.p.id}" class="is ${q.p.id === m.sel.isla ? 'on' : ''}" style="left:${q.x * S}px;top:${(q.y + q.r * .85 + 3) * S}px"><b>${q.p.nombre}</b><small class="${c}">${t}</small></button>`; }).join('');
}
// Lo que se ve alrededor de las salas en el mapa de una isla: su tierra, la arena y el mar. a, b: losetas del plano
export function fondoIsla(g) {
  const piso = g.run.mapa.piso; if (!piso.isla) return undefined; const s = piso.salas[0], mi = s.x / 2 - s.ci - s.rejilla.x, mj = s.z / 2 - s.cj - s.rejilla.y, { tierra } = contornoIsla(piso, g.isla), sube = g.marea === 'alta' ? 2 : 8;
  return (a, b, tr, i, j) => { const d = tierra((a + mi) * 2 - 1, (b + mj) * 2 - 1); if (d < -.6) return [108, 138, 78, tr < .5 ? 120 : 84]; if (d < sube) return [226, 190, 116, tr < .5 ? 150 : 110]; if (d < sube + 1.6) return [70, 120, 140, 190]; return [92, 148, 156, noise(i * .09 + 40, j * .3) > .6 && Math.sin(j * 1.1 + Math.sin(i * .13) * 1.6) > .7 ? 130 : 50]; };
}
