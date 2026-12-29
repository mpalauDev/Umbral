// Qué criaturas salen salvajes en cada zona (cada planta de plantas.json) y con qué peso. Lo usan el juego y el editor.
// La probabilidad de una criatura es su peso entre la suma de los pesos de la zona. Sin fila propia en la ficha, el peso sale de su rareza
// y solo salen las que están en el tramo de estadísticas de la planta: de las más flojas a las más fuertes según se baja.
export const idZona = (planta, i) => planta.id ?? `planta_${i + 1}`;
// ¿Puede aparecer aquí? planta.numeros: [primero, último]. Vale para todo lo que sale en la planta, también si su ficha le pone peso
// Una forma alternativa cuenta con el número de su especie (orden). sale: "salvaje"; "rival", solo la llevan los entrenadores; "nunca", no sale por sí sola
export const dentro = (q, planta, n = q.orden ?? q.num) => q.sale !== 'nunca' && (!planta.numeros || n >= planta.numeros[0] && n <= planta.numeros[1]);
// Lo que se necesita saber de cada criatura para lo de abajo
export const censoDe = criaturas => Object.fromEntries(Object.entries(criaturas).map(([k, c]) => [k, { rareza: c.rareza, num: c.num, orden: c.orden, sale: c.sale, zonas: c.zonas, evolucionada: !!c.previa, tipos: c.tipos, raiz: c.raiz, cifras: cifrasDe(c) }]));
// q: { rareza, num, orden, sale, zonas, evolucionada, cifras } (evolucionada: es la forma evolucionada de otra; cifras: sus seis estadísticas). K: "captura" de combate/ajustes.json
export const pesoComun = (q, planta, K) => dentro(q, planta) && q.sale !== 'rival' && ['comun', 'rara'].includes(q.rareza) && !q.evolucionada && (!planta.criaturas || planta.criaturas.includes(q.num)) ? K.pesoSalvaje?.[q.rareza] ?? 1 : 0;
const STATS = ['vida', 'ataque', 'defensa', 'ataqueEsp', 'defensaEsp', 'velocidad'], MINIMO = 12;
export const cifrasDe = c => STATS.map(s => c[s]);
// Total de estadísticas, con cada una medida contra la media de las criaturas L. Así la vida, que usa cifras más altas, cuenta igual que las demás, y vale para cualquier escala que traiga un mod. 100: una criatura media
export function medidor(L) {
  const F = L.map(q => q.cifras).filter(Boolean), M = STATS.map((_, i) => F.reduce((s, c) => s + c[i], 0) / F.length || 1);
  return q => q.cifras ? q.cifras.reduce((s, v, i) => s + v / M[i], 0) * 100 / STATS.length : 100;
}
// Por dónde va la partida en la planta i de la lista: 0 la primera, 1 la última. Se cuenta dentro de su mundo; si el mundo tiene menos de tres plantas no da para una partida entera, y se cuenta en toda la lista
export function avanceDe(lista, i) { const M = lista.filter(p => p.mundo === lista[i].mundo), L = M.length < 3 ? lista : M; return L.length > 1 ? L.indexOf(lista[i]) / (L.length - 1) : 0; }
// [desde, hasta], en % de las que pueden salir ordenadas de menos a más total: de PRIMERA en la primera planta a ULTIMA en la última, sean cuantas sean. planta.fuerza lo fija a mano
const PRIMERA = [0, 25], ULTIMA = [70, 100], fuerzaDe = (planta, avance) => planta.fuerza ?? PRIMERA.map((v, i) => v + (ULTIMA[i] - v) * avance);
// Tramo de una planta: { ids, total(q), min, max }. Se cuenta con las que haya, así que un mod no tiene que decir nada. Si se queda corto, se ensancha con las más cercanas
export function tramoDe(Q, planta, K, avance) {
  const L = Object.entries(Q).filter(([, q]) => pesoComun(q, planta, K) > 0), total = medidor(L.map(([, q]) => q)), T = L.map(([id, q]) => [id, total(q)]).sort((a, b) => a[1] - b[1] || Q[a[0]].num - Q[b[0]].num), n = T.length, [d, h] = fuerzaDe(planta, avance);
  let a = Math.min(n, Math.floor(n * d / 100)), b = Math.max(a, Math.ceil(n * h / 100)); while (b - a < Math.min(MINIMO, n)) if (a > 0 && (b >= n || T[a][1] - T[a - 1][1] < T[b][1] - T[b - 1][1])) a--; else b++;
  const S = T.slice(a, b); return { ids: S.map(([id]) => id), total, min: S[0]?.[1] ?? 0, max: S.at(-1)?.[1] ?? 0 };
}
// Pesos sin contar lo que digan las fichas: { id: peso }
export const pesosComunes = (Q, planta, K, avance) => Object.fromEntries(tramoDe(Q, planta, K, avance).ids.map(id => [id, pesoComun(Q[id], planta, K)]));
// { id: peso } de las que pueden salir. Q: { id: q }. El peso que pone una ficha manda, esté o no en el tramo. Una zona que se queda sin nadie usa los pesos comunes
export function pesosDe(Q, planta, zona, K, avance) {
  const C = pesosComunes(Q, planta, K, avance), P = Object.fromEntries(Object.entries(Q).map(([id, q]) => [id, q.rareza === 'jefe' || !dentro(q, planta) ? 0 : q.zonas?.[zona] ?? C[id] ?? 0]).filter(([, p]) => p > 0)); return Object.keys(P).length ? P : C;
}
// Los ids de L que encajan con el tramo t; si no llegan a n, también los más cercanos. Para los entrenadores
export function aTono(L, Q, t, n) { const lejos = id => { const v = t.total(Q[id]); return v < t.min ? t.min - v : Math.max(0, v - t.max); }, D = L.map(id => [id, lejos(id)]).sort((a, b) => a[1] - b[1]); return D.filter(([, d], i) => !d || i < n).map(([id]) => id); }
// Un jefe muy por encima de lo que sale en su planta se modera: ni su vida ni su mejor ataque pasan de tanto veces la media del tramo. Devuelve por cuánto se multiplican, 1 como mucho
export function modera(q, Q, t, tanto) { const C = t.ids.map(id => Q[id].cifras), m = f => C.reduce((s, c) => s + f(c), 0) / C.length, golpe = c => Math.max(c[1], c[3]), k = f => C.length && tanto ? Math.min(1, m(f) * tanto / f(q.cifras)) : 1; return { vida: k(c => c[0]), ataque: k(golpe) }; }
// Una al azar según su peso. rnd: de 0 a 1
export function sortea(L, pesos, rnd) { let r = rnd() * L.reduce((s, i) => s + (pesos[i] ?? 0), 0); for (const i of L) if ((r -= pesos[i] ?? 0) < 0) return i; return L[L.length - 1]; }
