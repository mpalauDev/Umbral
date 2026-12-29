// Reglas del árbol de talentos, las mejoras permanentes de la Fragua. Sin gráficos ni DOM. K es talentos.json; tengo, { id: nivel } de la partida guardada (meta.talentos).
import { porGancho } from '../motor/habilidades.js';

export const talento = (K, id) => K.lista.find(t => t.id === id) ?? null;
export const nivelDe = (tengo, t) => Math.min(t.costes.length, Math.max(0, Math.floor(tengo?.[t.id]) || 0));
const al = (L, nivel) => L[Math.min(nivel, L.length) - 1];
export const textoDe = (t, nivel) => t.textos ? al(t.textos, nivel) : t.texto.replaceAll('{v}', t.valores ? String(al(t.valores, nivel)).replace('.', ',') : '');
// Lo que da a un nivel: { efecto: cuánto }
const da = (t, nivel) => ({ ...(t.efecto ? { [t.efecto]: al(t.valores, nivel) } : {}), ...t.da });
// Cuánto vale un efecto sumando todos los talentos que lo dan; 0 si no hay ninguno comprado
export const valeTalento = (K, tengo, efecto) => K.lista.reduce((s, t) => { const n = nivelDe(tengo, t); return s + (n ? da(t, n)[efecto] || 0 : 0); }, 0);
// Niveles comprados en una rama
export const enRama = (K, tengo, rama) => K.lista.reduce((s, t) => s + (t.rama === rama ? nivelDe(tengo, t) : 0), 0);
// Qué parte del árbol se tiene, de 0 a 1, contando niveles. De las cimas de cada rama solo cabe una
export function avance(K, tengo) { let n = 0, m = 0; const cimas = new Set(); for (const t of K.lista) { n += nivelDe(tengo, t); if (!t.cima || !cimas.has(t.rama)) m += t.costes.length; if (t.cima) cimas.add(t.rama); } return m ? Math.min(1, n / m) : 0; }
// Ceniza que vale lo comprado de un talento
const gastado = (tengo, t) => t.costes.slice(0, nivelDe(tengo, t)).reduce((a, b) => a + b, 0);

// Cómo está un talento: nivel, max, coste (null si no queda nada que comprar) y faltan (1 si aún está cerrado). Uno se abre con cualquiera de los que nombra en "tras".
// cambia: la otra cima de su rama que se devolvería al comprarlo, porque solo cabe una; el coste ya la descuenta. meta: hace falta para los que piden terminar un mundo (fin)
export function estado(K, tengo, t, meta = null) {
  const nivel = nivelDe(tengo, t), max = t.costes.length, abre = !t.tras?.length || t.tras.some(id => nivelDe(tengo, talento(K, id)) > 0), lejos = !!t.fin && !meta?.mundos?.[t.fin]?.fin;
  const cambia = t.cima && !nivel ? K.lista.find(o => o !== t && o.cima && o.rama === t.rama && nivelDe(tengo, o)) ?? null : null;
  return { nivel, max, coste: nivel < max ? t.costes[nivel] - (cambia ? gastado(tengo, cambia) : 0) : null, faltan: nivel || abre && !lejos ? 0 : 1, lejos: !nivel && lejos, cambia };
}
// Compra un nivel con la ceniza guardada. Devuelve si se ha podido
export function compra(K, meta, id) {
  const t = talento(K, id); if (!t) return false; const e = estado(K, meta.talentos, t, meta); if (e.coste === null || e.faltan || !(meta.ceniza >= e.coste)) return false;
  meta.ceniza -= e.coste; const T = meta.talentos ||= {}; if (e.cambia) delete T[e.cambia.id]; T[id] = e.nivel + 1; return true;
}
// Ceniza que devolvería reiniciar el árbol, y reiniciarlo: se recupera toda
export const valorArbol = (K, tengo) => K.lista.reduce((s, t) => s + gastado(tengo, t), 0);
export function reinicia(K, meta) { const n = valorArbol(K, meta.talentos); meta.ceniza += n; meta.talentos = {}; return n; }
// Las mejoras de un solo nivel de antes (meta.buy) son ahora talentos con el mismo id: se pasan una vez
export function alDia(K, meta) {
  const L = (meta.buy || []).filter(id => talento(K, id)); if (!L.length) return false; const T = meta.talentos ||= {}; for (const id of L) T[id] = Math.max(1, T[id] || 0);
  meta.buy = meta.buy.filter(id => !L.includes(id)); return true;
}

// ---------- lo que lee el motor
// Un número de una pasiva puede salir del valor del talento: "v" es ese tanto por ciento; "+v" y "-v", un multiplicador que sube o baja eso
const cifra = (x, v) => x === 'v' ? v / 100 : x === '+v' ? 1 + v / 100 : x === '-v' ? 1 - v / 100 : x;
// "malos" en una condición de estado vale por todos los estados que perjudican
const conMalos = (c, malos) => c && typeof c === 'object' && !Array.isArray(c) ? Object.fromEntries(Object.entries(c).map(([k, v]) => [k, v === 'malos' ? malos : Array.isArray(v) ? v.map(q => conMalos(q, malos)) : conMalos(v, malos)])) : c;
export function pasivasDe(t, nivel, malos = []) { const v = t.valores ? al(t.valores, nivel) : 0; return (t.pasivas ?? []).map(p => ({ ...Object.fromEntries(Object.entries(p).map(([k, x]) => [k, cifra(x, v)])), ...(p.when ? { when: conMalos(p.when, malos) } : {}) })); }
// Todas las compradas, agrupadas por gancho como las de una habilidad, o null si no hay
export function pasivas(K, tengo, estados = {}) {
  const malos = Object.keys(estados).filter(s => estados[s].scope !== 'field' && !estados[s].beneficial), G = {};
  for (const t of K.lista) { const n = nivelDe(tengo, t); if (n && t.pasivas) for (const [h, L] of Object.entries(porGancho('talento.' + t.id, pasivasDe(t, n, malos)))) (G[h] ??= []).push(...L); }
  return Object.keys(G).length ? G : null;
}
// Lo que lee el motor en criatura.mods, en tanto por uno: lo de la partida (entrenador.json) y lo permanente, sumados
export const sumaMods = (mods, K, tengo, efectos) => { for (const e of efectos) { const v = valeTalento(K, tengo, e) / 100; if (v) mods['entrenador.' + e] = (mods['entrenador.' + e] || 0) + v; } return mods; };
