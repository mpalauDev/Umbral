// Los discos en el menú: el bolsillo de la mochila, donde se enseñan, y el álbum del Umbrario, con los que faltan. Solo dibuja; las reglas están en roguelike/discos.js. M es el Menu.
import { traje } from '../criaturas/trajes.js';
import { icon, TC, TN } from './icons.js';
import { deQuien } from './ui.js';
import { detalle } from './ficha-ui.js';
import { noAprende } from '../roguelike/discos.js';

const num = d => String(d.num).padStart(2, '0'), ficha = (M, d) => detalle(M.g, d.id, { tipoGolpe: d.tipo });
const cabecera = (M, d, bajo, volver = '') => `<div class="obd">${volver}<div class="vt">${icon('disco', TC[d.tipo], M.movil ? 7 : 10)}</div><div><h2>${M.g.D.ataques[d.id].nombre}</h2><small>Disco ${num(d)}, ${d.clase.nombre.toLowerCase()}</small><p>${bajo}</p></div></div>`;

export function bolsilloDiscos(M, pes) {
  const g = M.g, L = g.discos().filter(d => g.misDiscos.includes(d.id)), s = L.find(d => d.id === M.sel.mochila) || L[0]; M.sel.mochila = s?.id ?? null;
  const a = `${pes}<div class="obs">${L.map(d => `<button class="oj ${d === s ? 'on' : ''}" data-a="mochila" data-v="${d.id}"><span>${icon('disco', TC[d.tipo], 3)}</span><b>${g.D.ataques[d.id].nombre}</b><i>${icon(d.tipo, TC[d.tipo], 2)}</i></button>`).join('') || '<p class="vac">Aún no tienes discos. Se compran en el Bazar del Refugio y se quedan contigo para siempre.</p>'}</div>`; if (!s) return [a, ''];
  const quien = g.team.map((c, i) => { const no = noAprende(g.D, c, s) || (g.battle ? 'No en combate' : ''); return `<button class="us" data-a="ensena" data-v="${i}" ${no ? 'disabled' : ''} style="--c:${TC[c.tipos[0]]}"><span class="mini">${M.spr(traje(c), 1)}</span><b>${deQuien(c)}${c.nombre}</b><span class="uv">Nv ${c.nivel} ${c.tipos.map(t => icon(t, TC[t], 1.5)).join('')}</span><em>${no || 'Enseñar'}</em></button>`; }).join('');
  return [a, `${cabecera(M, s, 'Tuyo para siempre. No se gasta.', M.movil ? '<button class="vuelve" data-a="fuera">◀ Mochila</button>' : '')}${ficha(M, s)}<h3>¿Quién lo aprende?</h3><div class="uss">${quien}</div>`];
}
export function album(M, tab) {
  const g = M.g, L = g.discos(), mio = d => g.misDiscos.includes(d.id), s = L.find(d => d.id === M.sel.disco) || L.find(mio) || L[0]; M.sel.disco = s?.id; if (!s) return [`${tab}<p class="vac">No hay discos en este catálogo.</p>`, ''];
  return [`${tab}<h3 class="dch">Discos: ${L.filter(mio).length} de ${L.length}</h3><div class="dcs">${L.map(d => `<button data-a="disco" data-v="${d.id}" class="${mio(d) ? '' : 'lk'} ${d === s ? 'on' : ''}" style="--c:${TC[d.tipo]}" title="${TN[d.tipo]}" aria-label="${g.D.ataques[d.id].nombre}${mio(d) ? '' : ', sin conseguir'}">${icon('disco', mio(d) ? TC[d.tipo] : '#7a5a4a', 3)}<small>${num(d)}</small></button>`).join('')}</div>`,
    `${cabecera(M, s, mio(s) ? 'Tuyo para siempre. Se enseña desde la mochila, en cualquier partida.' : `Sin conseguir. En el Bazar del Refugio cuesta ${s.clase.precio} de ceniza.`)}${ficha(M, s)}<p class="nt">Lo aprenden las criaturas ${s.tipo === 'normal' ? 'de cualquier tipo' : `de tipo ${TN[s.tipo].toLowerCase()}, y las que ya lo tengan en su familia`}${s.clase.nivel > 1 ? `, desde el nivel ${s.clase.nivel}` : ''}.</p>`];
}
