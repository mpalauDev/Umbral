// Los objetos clave y las piezas (piedras y cristales) en el menú: su bolsillo de la mochila y su lista en Mejoras. Solo dibuja; las reglas, en roguelike/claves.js y bazar.js. M es el Menu.
import { oculta } from '../roguelike/regiones.js';
import { icon } from './icons.js';
import { pieza, vale } from '../roguelike/bazar.js';
import { misPiezas } from '../roguelike/claves.js';

// Los que existen en este catálogo, y cuáles tienes
export const listaClaves = g => (g.D.dones ?? []).filter(d => d.planta && !oculta(g.D.regiones, g.D.plantas, g.D.plantas.find(p => p.id === d.planta)) || d.mision || g.meta.dones?.includes(d.id)).map(d => ({ d, mia: !!g.meta.dones?.includes(d.id) }));
export const comoSale = (M, d) => d.mision ? `Te lo da una misión: ${M.quienEnsena(d)}` : `Lo da ${M.quienEnsena(d)} la primera vez que le vences`;
// Filas del bolsillo Clave de la mochila, detrás de la llave y la ceniza: { id, nombre, texto, ic, color }
export function clavesMochila(M) {
  const g = M.g; return [...listaClaves(g).filter(q => q.mia).map(({ d }) => ({ id: 'clave_' + d.id, nombre: d.nombre, texto: `${d.texto} Lo llevas siempre contigo.`, ic: d.icono, color: '#ffd45a', pie: 'Objeto clave' })),
    ...misPiezas(g.D, g.meta).filter(p => vale(g.D, p)).map(p => pieza(g.D, p)).map(p => ({ id: 'pieza_' + p.id, nombre: p.nombre, texto: p.texto, ic: p.icono, color: p.color, pie: 'Tuya para siempre' }))];
}
export const dibClave = (o, z) => `<span class="art" style="--s:${z}">${icon(o.ic, o.color, z * 1.4)}</span>`;
// La lista de Mejoras: los que tienes y cómo se consiguen los demás
export const clavesMejoras = (M, tinta) => listaClaves(M.g).map(({ d, mia }) => `<div class="me ${mia ? 'ow' : 'lk'}"><span class="art">${icon(d.icono, tinta, 3)}</span><div><b>${d.nombre}</b><p>${mia ? d.texto : `${comoSale(M, d)}. ${d.texto}`}</p></div>${mia ? '<span class="se">Tuyo</span>' : ''}</div>`).join('');
