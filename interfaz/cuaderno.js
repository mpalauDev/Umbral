// El cuaderno de las islas, que se abre desde el mapa, y las letras de puntos de las paredes. Qué hay apuntado, en meta.cuaderno (roguelike/lugarenos.js); los textos, en roguelike/costa.json.
import { icon } from './icons.js';

const INK = '#4a2434', esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
// El alfabeto de puntos de verdad: cada letra, los puntos que lleva, del 1 al 6 (la columna izquierda de arriba abajo, y luego la derecha)
export const LETRAS = { a: '1', b: '12', c: '14', d: '145', e: '15', f: '124', g: '1245', h: '125', i: '24', j: '245', k: '13', l: '123', m: '134', n: '1345', ñ: '12456', o: '135', p: '1234', q: '12345', r: '1235', s: '234', t: '2345', u: '136', v: '1236', w: '2456', x: '1346', y: '13456', z: '1356', ',': '2', á: '12356', é: '2346', í: '34', ó: '346', ú: '23456' };
const celda = (q, letra = '') => `<i class="pt"${letra ? ` data-l="${letra}"` : ''}>${[1, 4, 2, 5, 3, 6].map(n => `<b class="${q.includes(n) ? 's' : ''}"></b>`).join('')}</i>`;
// Un texto en puntos. Cada palabra va entera en su línea
export const enPuntos = t => `<div class="puntos" role="img" aria-label="Letras de puntos">${t.toLowerCase().split(' ').map(w => `<span>${[...w].filter(c => LETRAS[c]).map(c => celda(LETRAS[c])).join('')}</span>`).join('')}</div>`;
export const alfabeto = () => `<div class="puntos abc">${Object.keys(LETRAS).filter(c => /[a-zñ,]/.test(c)).map(c => celda(LETRAS[c], c)).join('')}</div>`;
export const apunte = q => `<article><h3>${icon(q.icono, INK, 2)}${esc(q.titulo)}</h3><p>${esc(q.texto)}</p>${q.puntos ? enPuntos(q.puntos) : ''}${q.alfabeto ? alfabeto() : ''}</article>`;
export function paginaCuaderno(m, vistas) {
  const L = m.g.cuaderno, ve = L.filter(q => q.puntos || q.alfabeto || q.icono === 'dragon' || q.icono === 'estrella' || q.icono === 'duda'), oye = L.filter(q => !ve.includes(q)), parte = (t, A) => A.length ? `<h3 class="pa">${t}</h3>${A.map(apunte).join('')}` : '';
  return [`${vistas(m)}<h2>El cuaderno</h2><p class="nt">Lo que has visto y lo que te han contado. No todo el mundo dice la verdad, y el cuaderno no sabe quién.</p><p class="nt">Se queda contigo de una partida a otra.</p>`, `<div class="cuaderno" tabindex="0">${L.length ? parte('Lo que has visto', ve) + parte('Lo que has oído', oye) : '<p class="vacio">Está en blanco. Habla con la gente y lee las paredes.</p>'}</div>`];
}
