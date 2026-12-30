// Pantallas de cambiar una criatura por otra: elegir cuál entregas, confirmarlo y comparar la que se va con la que llega.
// Quién lo ofrece y qué dice, en roguelike/trueques.json; el cambio, en roguelike/cambistas.js; el aspecto, en trueque.css.
import { traje } from '../criaturas/trajes.js';
import { icon, TC } from './icons.js';
import { deQuien } from './ui.js';
import { fullPortrait } from '../criaturas/actor.js';
import { fuerza } from '../roguelike/equilibrio.js';

const N = c => Math.round(fuerza(c)), FILAS = [['Vida', 'vidaMax'], ['Ataque', 'atk'], ['Defensa', 'def'], ['At. especial', 'ate'], ['Def. especial', 'dfe'], ['Velocidad', 'vel']];
const pesa = (c, E) => `<em class="fz">${icon('combate', E.color, 2)}Fuerza ${N(c)}</em>`, entera = c => `<img class="pp" src="${fullPortrait(traje(c))}" alt="">`, tipos = c => c.tipos.map(t => icon(t, TC[t], 2)).join('');

// Devuelve la criatura elegida, o null. Una debilitada no se puede entregar: no volvería nadie sano por ella
export async function eligeTrueque(g, E) {
  const L = g.team, i = +await g.ui.modal(`<h2>¿Cuál entregas?</h2><p>Recibirás otra al azar, del mismo nivel y de fuerza parecida.</p><div class="cards el">${L.map((t, k) => `<button class="card" style="--c:${E.color}" data-v="${k}" data-k="${k + 1}" ${t.vida > 0 ? '' : 'disabled'}><kbd>${k + 1}</kbd>${g.ui.dibujo(traje(t))}<b>${deQuien(t)}${g.ui.sello(t)}${t.nombre}</b><span>${t.vida > 0 ? `Nv ${t.nivel}, ${t.vida}/${t.vidaMax}` : 'Debilitada'}</span>${pesa(t, E)}</button>`).join('')}</div><button class="lnk" data-v="-1" data-k="Escape">Ninguna, mejor no</button>`, 0, 'trq'); return L[i] ?? null;
}

// busca: la fuerza que rondará la que llegue
export async function confirmaTrueque(g, E, c, busca) {
  return await g.ui.modal(`<h2>¿Te despides de ${c.nombre}?</h2><div class="tqv" style="--c:${E.color}"><div>${entera(c)}<b>${c.nombre}</b>${pesa(c, E)}</div><i>${icon('cambio', E.color, 5)}</i><div><span class="duda">?</span><b>Al azar</b><em class="fz">Fuerza cerca de ${Math.round(busca)}</em></div></div><p>No se puede deshacer.${c.objeto ? ' Lo que lleva puesto vuelve a tu mochila.' : ''} La nueva llegará con la misma parte de vida que le queda a esta.</p><div class="bts"><button class="go" data-v="si" data-k="1">Cambiarla</button><button class="lnk" data-v="no" data-k="Escape">Elegir otra</button></div>`, 0, 'trq') === 'si';
}

// a: la que se ha ido; b: la que ha llegado
export function resultadoTrueque(g, E, a, b) {
  const lado = (c, t) => `<div><small>${t}</small>${entera(c)}<b>${c.nombre}</b><span>${tipos(c)} Nv ${c.nivel}</span></div>`, fila = (t, x, y) => `<tr><td>${Math.round(x)}</td><th>${t}</th><td class="${Math.round(y) > Math.round(x) ? 'mas' : Math.round(y) < Math.round(x) ? 'menos' : ''}">${Math.round(y)}</td></tr>`;
  return g.ui.modal(`<h2>${deQuien(b, 1)}${b.nombre} va contigo</h2><div class="tqv" style="--c:${E.color}">${lado(a, 'Se va')}<i>${icon('cambio', E.color, 5)}</i>${lado(b, 'Llega')}</div><table class="tqt">${FILAS.map(([t, k]) => fila(t, a[k], b[k])).join('')}<tfoot>${fila('Fuerza', fuerza(a), fuerza(b))}</tfoot></table><button class="go" data-v="ok" data-k="1" data-enter>Seguir</button>`, 0, 'trq');
}
