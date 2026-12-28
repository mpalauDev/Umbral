// Reglas de las mejoras de entrenador. Sin gráficos ni DOM. K es entrenador.json; tengo, { id: nivel } de la partida; cuenta, { combates, criticos, especies, planta, partidas }.
const PIDE = { combates: n => `Gana ${n} combates`, criticos: n => `Da ${n} golpes críticos`, especies: n => `Captura ${n} especies distintas`, planta: n => `Llega a la planta ${n}`, partidas: n => `Termina ${n} partidas` };
export const abierta = (m, cuenta) => !m.pide || (cuenta[m.pide.que] || 0) >= m.pide.n;
export const pideTexto = m => PIDE[m.pide.que](m.pide.n);
export const llevas = (m, cuenta) => Math.min(m.pide.n, cuenta[m.pide.que] || 0);
export const dice = (m, nivel) => m.texto.replace('{v}', m.valores[Math.min(nivel, m.valores.length) - 1]);
// Cuánto vale ahora un efecto; 0 si no llevas su mejora
export function vale(K, tengo, efecto) { const m = K.lista.find(m => m.efecto === efecto), n = m && tengo?.[m.id] || 0; return n ? m.valores[Math.min(n, m.valores.length) - 1] : 0; }
// Lo que lee el motor en criatura.mods, en tanto por uno
export const modsEntrenador = (K, tengo) => Object.fromEntries(K.combate.map(e => ['entrenador.' + e, vale(K, tengo, e) / 100]).filter(([, v]) => v));
// Las que se pueden ofrecer: abiertas y sin llegar al máximo. mas: opciones de más
export function ofreceMejoras(K, tengo, cuenta, rnd, mas = 0) {
  const L = K.lista.filter(m => abierta(m, cuenta) && (tengo[m.id] || 0) < K.max); for (let i = L.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [L[i], L[j]] = [L[j], L[i]]; } return L.slice(0, K.opciones + mas);
}
// Una renovación evita repetir opciones siempre que existan otras disponibles.
export const puedeRenovar = (K, tengo, cuenta, L) => K.lista.some(m => abierta(m, cuenta) && (tengo[m.id] || 0) < K.max && !L.some(q => q.id === m.id));
export function renuevaMejoras(K, tengo, cuenta, rnd, L) {
  const antes = new Set(L.map(q => q.id));
  const todas = ofreceMejoras({ ...K, opciones: K.lista.length }, tengo, cuenta, rnd);
  return todas.sort((a, b) => Number(antes.has(a.id)) - Number(antes.has(b.id))).slice(0, L.length);
}
// La que está más cerca de abrirse, o null si ya están todas
export const proxima = (K, cuenta) => K.lista.filter(m => !abierta(m, cuenta)).sort((a, b) => llevas(b, cuenta) / b.pide.n - llevas(a, cuenta) / a.pide.n)[0] ?? null;
