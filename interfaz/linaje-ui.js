// Página «Linaje» de la ficha del Umbrario: los desafíos de una familia, sus dones y el rango que llevan. Solo dibuja; las reglas están en criaturas/progreso.js. M es el Menu.
import { icon } from './icons.js';
import { barra, dulce } from './ficha-ui.js';

const plural = (n, uno, mas) => `${n} ${n === 1 ? uno : mas}`;
// Las formas que comparten todo lo que se mejora. sabe: 2 conseguida, 1 vista, 0 sin descubrir
export function comparten(M, id, sabe) {
  const F = M.g.prog.familia(id); if (F.length < 2) return '';
  return `<div class="lcm"><span>${F.slice(0, 9).map(f => `<i class="mini">${M.spr(f, sabe(f) ? 1 : 0, sabe(f) ? '' : 'som')}</i>`).join('')}</span><p>Toda la familia comparte lo que mejores: no se pierde al evolucionar.</p></div>`;
}
export function linaje(M, id, sabe) {
  const g = M.g, P = g.prog, R = P.rango(id), L = P.desafios(id), puestos = L.filter(d => d.puesto).length, hub = M.hub;
  const premio = R.sig && [R.sig.iv > R.iv && `los IV suben hasta ${R.sig.iv}`, R.sig.huecos > R.huecos && `llevas ${R.sig.huecos} dones a la vez`].filter(Boolean).join(' y ');
  const cab = `<div class="lrg ${R.sig ? '' : 'max'}"><b>${R.hechos}<small>/${R.total}</small></b><div><p>${R.sig ? `Con ${plural(R.faltan, 'desafío más', 'desafíos más')}, ${premio}` : 'Linaje completo: todo abierto'}</p>${barra(R.hechos, R.total, 'iv')}</div><span><small>Dones</small>${Array.from({ length: R.huecos }, (_, i) => `<u class="${i < puestos ? 'si' : ''}"></u>`).join('')}</span></div>`;
  const orden = [...L].sort((p, q) => q.puesto - p.puesto || q.hecho - p.hecho || q.van / q.n - p.van / p.n);
  const fila = d => { const boton = d.hecho ? hub ? `<button class="mj" data-a="don" data-v="${d.id}" ${!d.puesto && puestos >= R.huecos ? 'disabled title="Quita antes otro don"' : ''} aria-label="${d.puesto ? 'Quitar' : 'Poner'} ${d.don.nombre}">${d.puesto ? 'Quitar' : 'Poner'}</button>` : `<em class="mx">${d.puesto ? 'Puesto' : 'Tuyo'}</em>` : `<span class="lpr">${dulce(d.caramelos)}</span>`;
    return `<div class="lds ${d.hecho ? 'si' : ''} ${d.puesto ? 'on' : ''}"><span class="li">${icon(d.icono, d.hecho ? '#ffd45a' : '#a890b8', 3)}</span><div><b>${d.nombre}</b>${d.hecho ? '' : `<p>${d.dice}</p><div class="lpg">${barra(d.van, d.n, 'xp')}<small>${d.van}/${d.n}</small></div>`}<p class="ldn">${icon(d.hecho ? 'luz' : 'cerradura', d.hecho ? '#a03c08' : '#7a5038', 1.5)}<span><i>${d.don.nombre}.</i> ${d.don.texto}</span></p></div>${boton}</div>`; };
  return `${comparten(M, id, sabe)}${cab}<div class="lls">${orden.map(fila).join('')}</div><p class="nt">Los desafíos suman entre todas las partidas, con cualquier forma de la familia. ${hub ? 'Los dones puestos valen desde tu próxima partida.' : 'Los dones se cambian en el Refugio.'}</p>`;
}
