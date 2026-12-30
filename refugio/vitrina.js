// Lo que enseñan los expositores del Refugio, de cerca: las medallas, los objetos clave y las piezas compradas. El mueble, en vitrinas.js
import { icon } from '../interfaz/icons.js';
import { medalla } from '../interfaz/escenas.js';
import { listaClaves, comoSale } from '../interfaz/claves-ui.js';
import { misPiezas } from '../roguelike/claves.js';
import { pieza, vale } from '../roguelike/bazar.js';
import { dibujoPieza } from './bazar.js';
import { abierta, regionDe, primera } from '../roguelike/regiones.js';

const carta = (dib, nombre, texto, mia, pie = '') => `<li class="${mia ? '' : 'no'}"><span class="dv">${dib}</span><div><b>${nombre}</b><small>${texto}</small></div>${pie}</li>`;
export async function verVitrina(g, hoja = 'medallas') {
  const D = g.D, M = g.meta.medallas ?? {}, L = (D.gimnasios?.lideres.lista ?? []).filter(l => !l.region || abierta(D.regiones, g.meta, l.region)), C = listaClaves(g), P = misPiezas(D, g.meta).filter(p => vale(D, p)).map(p => pieza(D, p));
  const H = { medallas: ['Medallas', L.filter(l => M[l.id]).length, L.length], claves: ['Objetos clave', C.filter(q => q.mia).length, C.length], piezas: [D.bazar.secciones.filter(s => s.pieza).map(s => s.nombre).join(' y '), P.length, D.bazar.lista.filter(p => vale(D, p)).length] };
  for (;;) {
    const donde = l => D.plantas.find(p => p.id === l.planta)?.nombre ?? '', de = l => (l.region ? regionDe(D.regiones, l.region) : primera(D.regiones)).nombre, cuerpo = {
      medallas: () => L.map(l => { const n = M[l.id] || 0, d = D.dones?.find(q => q.id === l.don); return carta(medalla(l, 3, !!n, !!g.meta.medallasDuras?.[l.id]), n ? l.medalla.nombre : 'Sin conseguir', n ? `${g.T[l.id]?.nombre ?? ''}, ${donde(l)} (${de(l)})${d ? `. Te dio: ${d.nombre}` : ''}` : `La guarda quien manda en ${donde(l)} (${de(l)})`, n, n > 1 ? `<i>×${n}</i>` : ''); }),
      claves: () => C.map(({ d, mia }) => carta(icon(d.icono, mia ? '#ffd45a' : '#6a5a7a', 3), d.nombre, mia ? d.texto : `${comoSale(g.menu, d)}.`, mia)),
      piezas: () => P.map(p => carta(dibujoPieza(g, p, 3), p.nombre, p.texto, true))
    }[hoja]().join('');
    const v = await g.ui.modal(`<h2>Lo que has conseguido</h2><div class="vtb" role="tablist">${Object.entries(H).map(([k, [n, a, b]], i) => `<button role="tab" data-v="${k}" data-k="${i + 1}" aria-selected="${k === hoja}">${n}<small>${a} de ${b}</small></button>`).join('')}</div><ul class="vtl">${cuerpo || `<li class="no"><div><small>Aún no tienes ninguna. Se compran en ${D.bazar.nombre}.</small></div></li>`}</ul><button class="go" data-v="" data-k="Escape" data-enter>Volver</button>`, 0, 'vit');
    if (!v) return; hoja = v;
  }
}
