// El Bazar del Refugio: qué se vende, cuánto cuesta y qué falta para poder comprarlo. Sin gráficos ni DOM. Los datos, en bazar.json; lo tuyo, en meta.discos y meta.piezas.
import { coleccion } from './discos.js';
import { tengoClave } from './claves.js';
const pon = (t = '', q) => t.replaceAll('{criatura}', q.criatura ?? '').replaceAll('{tipo}', q.tipo ?? '');
// Una pieza con el nombre y el texto que se leen
export function pieza(D, p) {
  const s = D.bazar.secciones.find(q => q.clase === p.clase) ?? {}, q = { criatura: D.criaturas[p.criatura]?.nombre, tipo: D.tipos[p.tipo]?.nombre };
  return { ...p, nombre: pon(p.nombre ?? s.pieza ?? p.id, q), texto: pon(p.texto ?? s.texto, { ...q, tipo: q.tipo?.toLowerCase() }), icono: p.icono ?? (p.tipo || s.icono), color: p.color ?? D.tipos[p.tipo ?? D.criaturas[p.criatura]?.tipos[0]]?.color ?? '#ffe08a' };
}
// Una que pide algo que no está en este catálogo no se enseña
export const vale = (D, p) => (!p.criatura || !!D.criaturas[p.criatura]) && (!p.tipo || !!D.tipos[p.tipo]);
// Todo lo de una sección: [{ id, nombre, texto, icono, color, precio, tuyo, falta, clase }]. falta: por qué no se puede comprar aunque llegue la ceniza
export function articulos(D, meta, seccion) {
  if (seccion.clase === 'disco') return coleccion(D, D.discos, meta.discos ?? []).map(d => ({ id: d.id, num: d.num, clase: 'disco', nombre: D.ataques[d.id].nombre, texto: seccion.texto, icono: 'disco', tipo: d.tipo, color: D.tipos[d.tipo]?.color ?? '#8af0dc', precio: d.clase.precio, tuyo: !!meta.discos?.includes(d.id), falta: '' }));
  return D.bazar.lista.filter(p => p.clase === seccion.clase && vale(D, p)).map(p => {
    const clave = D.dones?.find(d => d.efecto === p.para), conoce = !p.criatura || meta.seen?.includes(p.criatura) || meta.starters?.includes(p.criatura);
    return { ...pieza(D, p), tuyo: !!meta.piezas?.includes(p.id), falta: p.para && !tengoClave(D, meta, p.para) ? `Consigue antes: ${clave?.nombre ?? 'su objeto clave'}` : conoce ? '' : `Consigue antes a ${D.criaturas[p.criatura].nombre}` };
  });
}
// Compra y paga con la ceniza guardada. false si no se puede
export function compra(D, meta, a) {
  if (!a || a.tuyo || a.falta || !(meta.ceniza >= a.precio)) return false; const L = a.clase === 'disco' ? meta.discos ||= [] : meta.piezas ||= []; if (L.includes(a.id)) return false;
  meta.ceniza -= a.precio; L.push(a.id); return true;
}
