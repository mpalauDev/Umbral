// Reglas de los talentos, las mejoras permanentes con niveles. Sin gráficos ni DOM. K es talentos.json; tengo, { id: nivel } de la partida guardada (meta.talentos).
export const nivelDe = (tengo, t) => Math.min(t.valores.length, Math.max(0, Math.floor(tengo?.[t.id]) || 0));
export const textoDe = (t, nivel) => t.textos ? t.textos[Math.min(nivel, t.textos.length) - 1] : t.texto.replace('{v}', t.valores[Math.min(nivel, t.valores.length) - 1]);
// Cuánto vale un efecto; 0 si no se ha comprado
export function valeTalento(K, tengo, efecto) { const t = K.lista.find(t => t.efecto === efecto), n = t ? nivelDe(tengo, t) : 0; return n ? t.valores[n - 1] : 0; }
// Niveles comprados en una rama
export const enRama = (K, tengo, rama) => K.lista.reduce((s, t) => s + (t.rama === rama ? nivelDe(tengo, t) : 0), 0);
// Cómo está un talento: { nivel, max, coste (null si no queda nada que comprar), faltan (niveles de su rama que aún pide) }
export function estado(K, tengo, t) { const nivel = nivelDe(tengo, t), max = t.valores.length; return { nivel, max, coste: nivel < max ? t.costes[nivel] : null, faltan: nivel ? 0 : Math.max(0, (t.pide || 0) - enRama(K, tengo, t.rama)) }; }
// Compra un nivel con la ceniza guardada. Devuelve si se ha podido
export function compra(K, meta, id) {
  const t = K.lista.find(t => t.id === id); if (!t) return false; const e = estado(K, meta.talentos, t); if (e.coste === null || e.faltan || !(meta.ceniza >= e.coste)) return false;
  meta.ceniza -= e.coste; (meta.talentos ||= {})[id] = e.nivel + 1; return true;
}
// Lo que lee el motor en criatura.mods, en tanto por uno: lo de la partida (entrenador.json) y lo permanente, sumados
export const sumaMods = (mods, K, tengo, efectos) => { for (const e of efectos) { const v = valeTalento(K, tengo, e) / 100; if (v) mods['entrenador.' + e] = (mods['entrenador.' + e] || 0) + v; } return mods; };
