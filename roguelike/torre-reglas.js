// Las reglas de la torre, sin gráficos: a qué nivel se ponen los rivales y qué lleva cada uno. Los datos, en torre.json.
export const DIBUJOS = ['cristales', 'bambu', 'dojo', 'noche', 'azotea'];
// El nivel de tu equipo al entrar: la media de tus mejores
export const nivelEquipo = (K, niveles) => { const L = [...niveles].sort((a, b) => b - a).slice(0, K.nivel.mejores); return L.length ? Math.round(L.reduce((s, n) => s + n, 0) / L.length) : 1; };
// El de un rival: su ventaja sobre la base se mantiene, y nunca baja del que tiene escrito
export const nivelRival = (K, suyo, equipo) => Math.max(suyo, equipo + suyo - K.nivel.base);
// Los movimientos de una fila del equipo. serie: los que tendría por su nivel, con el básico delante. existe(id): si está en el catálogo
export function movimientos(q, serie, basico, existe) {
  const L = (q.ataques ?? []).filter(existe); if (L.length) return [basico, ...L.filter(a => a !== basico)];
  const mas = (q.ademas ?? []).filter(a => existe(a) && !serie.includes(a)), hueco = Math.max(1, 5 - mas.length); return [...serie.slice(0, hueco), ...mas];
}
// Para los mods (contenido/sistemas.js): qué está mal escrito
export function revisaTorre(T) {
  const E = [], n = (v, a, b) => typeof v === 'number' && v >= a && v <= b, par = v => Array.isArray(v) && v.length === 2 && v.every(q => n(q, .1, 10));
  if (!n(T.nivel.mejores, 1, 6) || !n(T.nivel.base, 1, 999)) E.push('"nivel" lleva "mejores", de 1 a 6, y "base", de 1 a 999');
  for (const p of T.pisos) {
    if (!DIBUJOS.includes(p.dibujo)) E.push(`${p.id}: "dibujo" es uno de ${DIBUJOS.join(', ')}`); if (!par(p.fuerza)) E.push(`${p.id}: "fuerza" lleva dos números de 0.1 a 10, la vida y el ataque`);
    if (!Array.isArray(p.equipo) || p.equipo.length < 1 || p.equipo.length > 6) { E.push(`${p.id}: "equipo" lleva de 1 a 6 criaturas`); continue; }
    for (const q of p.equipo) if (typeof q?.criatura !== 'string' || !n(q.nivel, 1, 999) || [q.ataques, q.ademas].some(L => L !== undefined && !(Array.isArray(L) && L.length <= 4 && L.every(a => typeof a === 'string')))) E.push(`${p.id}: cada fila de "equipo" lleva "criatura", "nivel" y, si quieres, "ataques" o "ademas", con cuatro como mucho`);
  } return E;
}
