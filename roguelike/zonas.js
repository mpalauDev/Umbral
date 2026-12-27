// Qué criaturas salen salvajes en cada zona (cada planta de plantas.json) y con qué peso. Lo usan el juego y el editor.
// La probabilidad de una criatura es su peso entre la suma de los pesos de la zona. Sin fila propia en la ficha, el peso sale de su rareza.
export const idZona = (planta, i) => planta.id ?? `planta_${i + 1}`;
// ¿Puede aparecer aquí? planta.numeros: [primero, último]. Vale para todo lo que sale en la planta, también si su ficha le pone peso
export const dentro = (q, planta) => !planta.numeros || q.num >= planta.numeros[0] && q.num <= planta.numeros[1];
// q: { rareza, num, zonas, evolucionada } (evolucionada: es la forma evolucionada de otra). K: "captura" de combate/ajustes.json
export function pesoComun(q, planta, K) { return dentro(q, planta) && ['comun', 'rara'].includes(q.rareza) && !q.evolucionada && (!planta.criaturas || planta.criaturas.includes(q.num)) ? K.pesoSalvaje?.[q.rareza] ?? 1 : 0; }
export const pesoDe = (q, planta, zona, K) => q.rareza === 'jefe' || !dentro(q, planta) ? 0 : q.zonas?.[zona] ?? pesoComun(q, planta, K);
// { id: peso } de las que pueden salir. Q: { id: q }. Una zona que se queda sin nadie usa los pesos comunes
export function pesosDe(Q, planta, zona, K) { const L = f => Object.fromEntries(Object.entries(Q).map(([id, q]) => [id, f(q)]).filter(([, p]) => p > 0)), P = L(q => pesoDe(q, planta, zona, K)); return Object.keys(P).length ? P : L(q => pesoComun(q, planta, K)); }
// Una al azar según su peso. rnd: de 0 a 1
export function sortea(L, pesos, rnd) { let r = rnd() * L.reduce((s, i) => s + (pesos[i] ?? 0), 0); for (const i of L) if ((r -= pesos[i] ?? 0) < 0) return i; return L[L.length - 1]; }
