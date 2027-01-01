// Glosario de un mod (glosario.json): las palabras del juego y por cuáles se cambian. { "palabras": { "Umbrario": "Cuaderno", "el Umbrario": "la libreta" } }
// Se aplica a todo el texto que se ve (interfaz/glosario.js). Aquí, solo leerlo y cambiar un texto, sin pantalla.
export const PALABRAS = {
  'Umbrario': 'Umbrario', 'el Umbrario': 'el Umbrario', 'del Umbrario': 'del Umbrario', 'Refugio': 'Refugio', 'el Refugio': 'el Refugio', 'del Refugio': 'del Refugio', 'Fragua': 'Fragua', 'la Fragua': 'la Fragua',
  'criatura': 'criatura', 'criaturas': 'criaturas', 'bola de captura': 'bola de captura', 'bolas de captura': 'bolas de captura', 'bola': 'bola', 'bolas': 'bolas', 'ceniza': 'ceniza', 'caramelo': 'caramelo', 'caramelos': 'caramelos',
  'medalla': 'medalla', 'medallas': 'medallas', 'gimnasio': 'gimnasio', 'gimnasios': 'gimnasios', 'disco': 'disco', 'discos': 'discos', 'mecha': 'mecha', 'mechas': 'mechas', 'reliquia': 'reliquia', 'reliquias': 'reliquias',
  'tributo': 'tributo', 'tributos': 'tributos', 'linaje': 'linaje', 'hoguera': 'hoguera', 'hogueras': 'hogueras', 'altar': 'altar', 'altares': 'altares', 'vasija': 'vasija', 'vasijas': 'vasijas', 'augurio': 'augurio', 'augurios': 'augurios', 'montacargas': 'montacargas', 'hierba alta': 'hierba alta'
};
// El nombre del juego no lo cambia ningún mod
const NOMBRE = 'umbral';
const TOPE = 400, LARGO = 300;
// Devuelve { palabra: cambio }, sin las del juego que se quedan igual. Una expresión del mod escrita igual a los dos lados sí cuenta: protege un nombre de los demás cambios
export function leeGlosario(o, avisa = () => { }) {
  const P = o?.palabras, G = {}; if (P === undefined) return G; if (!P || typeof P !== 'object' || Array.isArray(P)) { avisa('glosario.json: "palabras" tiene que ser un grupo { "palabra": "cambio" }'); return G; }
  for (const [k, v] of Object.entries(P)) { const q = k.trim(); if (k === '__proto__') continue; if (q.toLowerCase() === NOMBRE) { if (v !== q) avisa('glosario.json: "Umbral" es el nombre del juego y no se cambia'); continue; } if (Object.keys(G).length >= TOPE) { avisa(`glosario.json: solo se usan las ${TOPE} primeras palabras`); break; } if (q.length < 2 || q.length > LARGO || typeof v !== 'string' || !v.trim() || v.length > LARGO) avisa(`glosario.json: "${q.slice(0, 40)}" no se usa. Hace falta un texto, de 2 a ${LARGO} letras`); else if (v !== q || !Object.hasOwn(PALABRAS, q)) G[q] = v; } return G;
}
const mayus = t => t.replace(/\p{L}/u, c => c.toUpperCase()), gritado = t => t.length > 1 && t === t.toUpperCase() && t !== t.toLowerCase();
// Una función que cambia un texto. Gana la expresión más larga y cada trozo se cambia una sola vez. Una palabra en minúsculas vale también con mayúscula; una que la lleva (Umbrario) solo vale así o toda en mayúsculas
export function creaGlosario(G) {
  const K = Object.keys(G).sort((a, b) => b.length - a.length); if (!K.length) return null; const por = new Map(); for (const k of K) por.has(k.toLowerCase()) || por.set(k.toLowerCase(), []), por.get(k.toLowerCase()).push(k);
  const R = new RegExp(`(?<![\\p{L}\\p{N}])(?:${K.map(k => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s+')).join('|')})(?![\\p{L}\\p{N}])`, 'giu');
  return t => t.replace(R, x => { const L = por.get(x.toLowerCase().replace(/\s+/g, ' ')) ?? [], k = L.find(k => k === x) ?? L.find(k => k === k.toLowerCase()) ?? L.find(k => gritado(x) || mayus(k) === x); if (!k) return x; const v = G[k]; return x === k ? v : gritado(x) ? v.toUpperCase() : x[0] !== x[0].toLowerCase() ? mayus(v) : v; });
}
