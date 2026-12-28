// Las tareas que avanzan con una partida, para las barras del final: hasta dónde has llegado, mejoras de entrenador por abrir y lo que ya puedes pagar en la Fragua. Sin gráficos ni DOM.
import { pideTexto } from './lecciones.js';

const TOPE = 4; // mejoras de entrenador que salen a la vez
const barra = (de, a, max) => ({ de: Math.max(0, Math.min(max, de)), a: Math.max(0, Math.min(max, a)), max, hecha: a >= max });
// Lo que llevabas al empezar. run.cuenta se apunta en newRun; una partida guardada de antes no la trae y se deduce lo que se puede
export const alEmpezar = (run, ahora) => run.cuenta ?? { ...ahora, combates: Math.max(0, ahora.combates - run.wins), partidas: Math.max(0, ahora.partidas - 1) };
// Mejoras de entrenador que han avanzado y aún no tenías. Primero las que siguen a medias, de menos a más; las conseguidas, al final. K es entrenador.json
export function deEntrenador(K, antes, ahora) {
  const L = K.lista.filter(m => m.pide && (antes[m.pide.que] || 0) < m.pide.n && (ahora[m.pide.que] || 0) > (antes[m.pide.que] || 0)).map(m => ({ icono: m.icono, nombre: m.nombre, dice: pideTexto(m), ...barra(antes[m.pide.que] || 0, ahora[m.pide.que], m.pide.n) }));
  return L.sort((p, q) => q.a / q.max - p.a / p.max).slice(0, TOPE).reverse();
}
// Qué enseñar de la Fragua. L: [{ nombre, coste, icono }], lo que está a la venta. Primero, lo más caro a lo que acabas de llegar; si no, a lo que ya llegabas; si no, lo siguiente. null si no queda nada
export function deFragua(L, antes, ahora) {
  const caro = [...L].sort((p, q) => q.coste - p.coste), q = caro.find(t => t.coste > antes && t.coste <= ahora) ?? caro.find(t => t.coste <= ahora) ?? caro.at(-1);
  return q ? { icono: q.icono, nombre: q.nombre, dice: 'En la Fragua, con tu ceniza', ...barra(antes, ahora, q.coste) } : null;
}
// Lo siguiente que se compra con caramelos en una familia: el movimiento o la habilidad más barato que falte, o null. n: los que acabas de ganar
export function deCaramelos(prog, id, n) {
  const q = prog.nodos(id).filter(k => !prog.tiene(id, k.k) && !prog.cerrado?.(id, k.k)).sort((a, b) => a.caramelos - b.caramelos)[0], t = prog.caramelos(id); return q ? { t: q.t, id: q.id, ...barra(t - n, t, q.caramelos) } : null;
}
// ¿Mejora la marca? antes: { planta, wins } o nada
export const mejora = (marca, antes) => !antes || marca.planta > antes.planta || marca.planta === antes.planta && marca.wins > antes.wins;
