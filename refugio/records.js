// La estela de los récords del Refugio: las diez mejores partidas y con qué equipo se hicieron. Las reglas, en roguelike/records.js
import { traje } from '../criaturas/trajes.js';
import { icon, TC } from '../interfaz/icons.js';
import { necesita } from '../criaturas/actor.js';
import { listaRarezas } from '../interfaz/rarezas.js';
import { CUANTAS } from '../roguelike/records.js';
import { regionDe } from '../roguelike/regiones.js';
const tiempo = s => `${s >= 3600 ? Math.floor(s / 3600) + ':' : ''}${String(Math.floor(s / 60) % 60).padStart(s >= 3600 ? 2 : 1, '0')}:${String(s % 60).padStart(2, '0')}`;
const cuando = t => t ? new Date(t).toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' }) : '';
export async function verRecords(g) {
  const D = g.D, L = (g.meta.records || []).slice(0, CUANTAS); await necesita(L.flatMap(r => r.equipo).filter(c => D.criaturas[c.id]).map(traje));
  const fila = (r, i) => `<li class="${i < 3 ? 'p' + (i + 1) : ''}"><b class="pu">${i + 1}</b><div class="re">${r.nombres?.length ? `<b class="qn">${r.nombres.join(' y ')}</b>` : ''}<b>${r.fin ? 'Partida completada' : D.plantas[r.planta - 1]?.nombre ?? `Planta ${r.planta}`}</b><small>${[`${r.wins} ${r.wins === 1 ? 'combate' : 'combates'}`, `${r.capturas} ${r.capturas === 1 ? 'captura' : 'capturas'}`, tiempo(r.seg), r.region ? regionDe(D.regiones, r.region)?.nombre : '', r.hardcore ? 'Hardcore' : '', r.sombra ? `sombra ${r.sombra}` : '', r.dos ? 'dos jugadores' : '', cuando(r.fecha)].filter(Boolean).join(', ')}</small></div><div class="eqr">${r.equipo.map(c => { const q = D.criaturas[c.id]; return q ? `<figure style="--c:${TC[q.tipos[0]]}" title="${c.mote ? `${c.mote}, ` : ''}${q.nombre}, nivel ${c.nivel}"><img src="${g.ui.pt(traje(c))}" alt="${q.nombre}"><figcaption>${c.nivel}</figcaption>${r.equipo.some(x => x.mote) ? `<span>${c.mote || q.nombre}</span>` : ''}</figure>` : `<figure title="Ya no está en el juego">${icon('duda', '#a890c0', 3)}<figcaption>${c.nivel}</figcaption></figure>`; }).join('')}</div></li>`;
  const libres = Array.from({ length: CUANTAS - L.length }, (_, i) => `<li class="no"><b class="pu">${L.length + i + 1}</b><div class="re"><small>Puesto libre</small></div></li>`).join('');
  await g.ui.modal(`<h2>Mejores partidas</h2><p>${L.length ? 'Cuenta hasta dónde llegaste, los combates que ganaste y el tiempo.' : 'Aquí quedarán tus diez mejores partidas, con tu nombre y el equipo que llevabas.'}</p><ol class="recs">${L.map(fila).join('')}${libres}</ol>${listaRarezas(g.meta)}<button class="go" data-v="ok" data-k="Escape" data-enter>Volver</button>`, 0, 'rec');
}
