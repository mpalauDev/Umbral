// Reglas de las misiones secundarias. Sin gráficos ni DOM. K es misiones.json; T, las que llevas: { id: { paso, van, vistos, roto } }; hechas, { id: veces }.
export const misionDe = (K, id) => K.lista.find(m => m.id === id) ?? null;
// ¿Cumple el suceso lo que pide "si"? Una lista vale por cualquiera de sus valores, en la misión o en el suceso
const L = v => Array.isArray(v) ? v : [v];
export const encaja = (f, que, dato = {}) => !!f && f.que === que && Object.entries(f.si || {}).every(([k, v]) => L(dato[k]).some(q => L(v).includes(q)));

export const nueva = () => ({ paso: 0, van: 0 });
export const pasoDe = (m, e) => m.pasos[Math.min(e.paso, m.pasos.length - 1)];
// Cuenta un suceso en una misión y cambia su estado e. n: cuánto suma. Devuelve null si no le toca, o { suma, pasa: el paso cumplido, fin }
export function avanza(m, e, que, dato = {}, n = 1) {
  const p = m.pasos[e.paso]; if (!p) return null;
  if (encaja(p.rompe, que, dato)) { const habia = e.van > 0; e.van = 0; if (p.que === 'planta') e.roto = true; return habia ? { suma: 0, rota: true } : null; }
  if (!encaja(p, que, dato)) return null;
  if (e.roto) { delete e.roto; return null; } // la planta en la que se rompió no cuenta
  if (p.distinto) { const V = e.vistos ||= [], q = L(dato[p.distinto]).find(v => v !== undefined && !V.includes(v)); if (q === undefined) return null; V.push(q); n = 1; }
  const antes = e.van; e.van = Math.min(p.n, e.van + n); const suma = e.van - antes; if (e.van < p.n) return suma ? { suma } : null;
  e.paso++; e.van = 0; delete e.vistos; delete e.roto; return { suma, pasa: p, fin: e.paso >= m.pasos.length };
}
// Las que se pueden ofrecer ahora. quedan: plantas que faltan por delante. dones: la lista de dones.json. hay(m): otra condición del juego
export const ofrecibles = (K, { activas = {}, hechas = {}, quedan = 0, dones = [] }) => K.lista.filter(m => !activas[m.id] && !hechas[m.id] && quedan >= (m.quedan || 0) && (!m.premio.don || donDe(m, dones)));
export const donDe = (m, dones = []) => m.premio.don ? dones.find(d => d.mision === m.id) ?? null : null;
export function elige(lista, rnd) { let r = rnd() * lista.reduce((s, m) => s + (m.peso || 1), 0); for (const m of lista) if ((r -= m.peso || 1) < 0) return m; return lista.at(-1) ?? null; }
// Lo que valen juntos los premios ganados con ese efecto
export const favorDe = (K, hechas, efecto) => K.lista.reduce((s, m) => s + (m.premio.efecto === efecto && hechas?.[m.id] ? m.premio.valor ?? 1 : 0), 0);
// Barras para el final de la partida. antes: { id: { paso, van } } de las que han avanzado en ella
export function deMisiones(K, antes, activas, hechas) {
  return Object.entries(antes || {}).map(([id, a]) => {
    const m = misionDe(K, id), e = activas[id]; if (!m || !e && !hechas[id]) return null; const fin = !e, p = fin ? m.pasos.at(-1) : pasoDe(m, e), mismo = !fin && a.paso === e.paso || fin && a.paso === m.pasos.length - 1;
    return { icono: m.premio.icono, nombre: m.nombre, dice: p.texto, de: mismo ? a.van : 0, a: fin ? p.n : e.van, max: p.n, hecha: fin };
  }).filter(Boolean).slice(0, 4);
}
