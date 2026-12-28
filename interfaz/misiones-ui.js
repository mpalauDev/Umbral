// Pantallas de las misiones secundarias: la hoja del encargo, el aviso de cuánto llevas, el premio y el diario del menú.
// Los textos salen de roguelike/misiones.json; el aspecto, en misiones.css. Lo que pasa en la mazmorra, en roguelike/vecinos.js.
import { icon } from './icons.js';
import { arte } from './menu-arte.js';
import { barra } from './ficha-ui.js';
import { fullPortrait, portrait } from '../criaturas/actor.js';
import { donDe, misionDe, pasoDe } from '../roguelike/misiones.js';

const INK = '#3a1a2c', ORO = '#ffd45a';
const cara = (v, cls = '') => `<img class="vcara ${cls}" src="${fullPortrait('t_' + v)}" alt="">`;
const plazo = m => m.plazo ? 'Solo en esta partida' : 'Sin prisa: sigue en las próximas partidas';
// Lo que se gana. Si es una habilidad del personaje, el nombre y el dibujo son los suyos
const premioDe = (g, m) => ({ ...m.premio, ...(donDe(m, g.D.dones) ?? {}), efecto: m.premio.efecto });

// La hoja del encargo. Devuelve si se acepta
export async function cartaMision(g, m, premio) {
  const n = m.pasos.length, v = await g.ui.modal(`<div class="mcab">${cara(m.vecino)}<div><small>${m.grande ? 'Misión grande' : 'Misión secundaria'}</small><h2>${m.nombre}</h2><p>${g.T[m.vecino].nombre}, ${g.T[m.vecino].oficio.toLowerCase()}</p></div></div>
    <div class="mpide"><b>${m.pasos[0].texto}</b>${n > 1 ? `<span>y ${n - 1} encargos más después</span>` : ''}<em>${plazo(m)}</em></div>
    <div class="mprem">${icon(premio.icono, ORO, 4)}<div><small>Desbloqueo permanente</small><b>${premio.nombre}</b><p>${premio.texto}</p></div></div>
    <div class="bts"><button class="go" data-v="si" data-k="1" data-enter>Acepto</button><button class="lnk" data-v="no" data-k="Escape">Ahora no</button></div>`, 0, 'mis');
  return v === 'si';
}

// Aviso que no corta el juego: cuánto llevas. Cada misión tiene el suyo; si ya está en pantalla, se actualiza. rota: la cuenta vuelve a cero
export function avisoMision(g, m, paso, van, rota = false) {
  let c = document.querySelector('#avmis'); if (!c) { c = document.createElement('div'); c.id = 'avmis'; c.setAttribute('aria-live', 'polite'); document.body.append(c); }
  let e = c.querySelector(`[data-id="${m.id}"]`); if (!e) { e = document.createElement('div'); e.dataset.id = m.id; e.innerHTML = `<img alt="" src="${portrait('t_' + m.vecino)}"><div><b></b><p></p><span class="bm"><i></i></span></div><em></em>`; c.append(e); while (c.children.length > 3) c.firstChild.remove(); }
  e.className = rota ? 'rota' : ''; e.querySelector('b').textContent = m.nombre; e.querySelector('p').textContent = rota ? 'La cuenta vuelve a cero' : paso.texto; e.querySelector('em').textContent = `${van}/${paso.n}`; const i = e.querySelector('i'); requestAnimationFrame(() => { i.style.width = van / paso.n * 100 + '%'; });
  clearTimeout(e._t); e._t = setTimeout(() => { e.classList.add('out'); setTimeout(() => e.remove(), 300); }, 3600);
}

// Misión cumplida: lo que ya es tuyo para siempre
export function premioMision(g, m, premio) {
  return g.ui.modal(`<div class="mray"></div><small class="mk1">Misión cumplida</small><h2>${m.nombre}</h2><div class="mgana">${cara(m.vecino, 'fiesta')}<div class="mico">${icon(premio.icono, ORO, 8)}</div></div><b class="mnom">${premio.nombre}</b><p>${premio.texto}</p><em class="msi">Tuyo para siempre, en todas las partidas</em><button class="go" data-v="ok" data-k="1" data-enter>Me lo quedo</button>`, 0, 'mis fin');
}

// La sección Misiones del menú: [página izquierda, página derecha]. M es el menú; M.sel.mision, la que se está mirando
export function diarioMisiones(M) {
  const g = M.g, K = g.D.misiones, A = g.activas, H = g.misiones.hechas, T = g.T, van = Object.keys(A).map(id => misionDe(K, id)).filter(Boolean), hechas = K.lista.filter(m => H[m.id]), sel = [...van, ...hechas].find(m => m.id === M.sel.mision) ?? van[0] ?? hechas[0];
  const fila = m => { const e = A[m.id], p = pasoDe(m, e); return `<button class="mfi ${sel === m ? 'on' : ''}" data-a="mision" data-v="${m.id}"><img src="${portrait('t_' + m.vecino)}" alt=""><span><b>${m.nombre}</b><small>${p.texto}</small><span class="lpg">${barra(e.van, p.n, 'iv')}<small>${e.van} de ${p.n}</small></span></span></button>`; };
  const L = `<h2>Diario de misiones</h2><p class="nt">Te las encarga la gente que te encuentras por el camino</p>${van.map(fila).join('') || '<div class="va"><p>No llevas ninguna misión. Ayuda a quien esté en apuros ahí abajo: suelen agradecerlo.</p></div>'}
    <h3>Desbloqueos permanentes: ${hechas.length} de ${K.lista.length}</h3><div class="msel">${K.lista.map(m => H[m.id] ? `<button class="${sel === m ? 'on' : ''}" data-a="mision" data-v="${m.id}" aria-label="${premioDe(g, m).nombre}" title="${premioDe(g, m).nombre}">${icon(m.premio.icono, ORO, 3)}</button>` : `<span title="Aún no lo tienes">${icon('duda', '#8a6a58', 2)}</span>`).join('')}</div>`;
  if (!sel) return [L, `<div class="va mva">${arte('misiones', 6)}<p>Hay ${K.lista.length} misiones repartidas por la mazmorra. Cada una enseña algo que ya no se pierde.</p></div>`];
  const e = A[sel.id], P = premioDe(g, sel), n = e ? e.paso : sel.pasos.length, frase = e && n ? sel.pasos[n - 1].cumple.at(-1) : e ? sel.pide.at(-1) : sel.pasos.at(-1).cumple.at(-1);
  return [L, `<div class="mfic"><div class="mq">${cara(sel.vecino)}<div><h2>${sel.nombre}</h2><p>${T[sel.vecino].nombre}, ${T[sel.vecino].oficio.toLowerCase()}</p>${e ? `<em>${plazo(sel)}</em>` : '<em class="ok">Cumplida</em>'}</div></div><blockquote>${frase}</blockquote>
    <h3>${sel.pasos.length > 1 ? 'Pasos' : 'Qué te ha pedido'}</h3><ol class="mpa">${sel.pasos.map((p, i) => i < n ? `<li class="ok"><b>✓</b><span>${p.texto}</span></li>` : i === n ? `<li class="on"><b>${i + 1}</b><span>${p.texto}<span class="lpg">${barra(e.van, p.n, 'iv')}<small>${e.van} de ${p.n}</small></span>${p.distinto && e.vistos?.length ? M.tipos(e.vistos) : ''}${e.roto ? '<small>Esta planta ya no cuenta. Empieza de nuevo en la siguiente.</small>' : ''}</span></li>` : `<li><b>${i + 1}</b><span>Aún no te lo ha contado</span></li>`).join('')}</ol>
    <h3>${e ? 'Lo que ganarás' : 'Lo que has ganado'}</h3><div class="me ${e ? '' : 'ow2'}"><span class="art">${icon(P.icono, e ? INK : ORO, 3)}</span><div><b>${P.nombre}</b><p>${P.texto}</p></div></div></div>`];
}
