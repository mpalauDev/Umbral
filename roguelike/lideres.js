// Reglas de los gimnasios: qué plantas forman una partida, qué lleva cada líder, qué vale una medalla repetida, qué salas llevan varios entrenadores y cuánta suerte hay en la hierba.
// Sin gráficos ni nombres propios. Los datos están en gimnasios.json; lo que se ve, en gimnasios.js.
import { aTono, sortea } from './zonas.js';

// Las plantas de una partida que pasa por la i: desde la siguiente a un "fin" hasta el próximo "fin". { desde, hasta }, las dos incluidas
export function recorridoDe(lista, i) { let desde = i, hasta = i; while (desde > 0 && !lista[desde - 1].fin) desde--; while (hasta < lista.length - 1 && !lista[hasta].fin) hasta++; return { desde, hasta }; }
export const liderDe = (K, planta) => K?.lideres.lista.find(l => l.planta === planta?.id) ?? null;

// Equipo de un líder: n ids de familias distintas, el as el último. Q: el censo de zonas.js con "tipos" y "raiz". pesos: las salvajes de la planta. t: su tramo. cabe(id): si puede salir aquí. rnd.baraja(L): la lista en otro orden.
// Primero las de su tipo que salen en la planta; si no llegan, las demás de su tipo que quepan, las más parecidas en fuerza; y si en todo el juego no hay bastantes, las de la planta
export function equipoDe(lider, Q, pesos, t, cabe, baraja) {
  const n = lider.equipo; let L = (lider.criaturas ?? []).filter(id => Q[id]); if (L.length) return lider.crece ? L.slice(-n) : L; // un equipo escrito a mano se respeta en su orden y entero; si crece con tus medallas, salen las últimas n
  // Su compañera sale siempre, la última; el resto del equipo se sortea alrededor
  const as = Q[lider.companera] ? lider.companera : null; if (as) { const { companera, ...resto } = lider; if (n < 2) return [as]; return [...equipoDe({ ...resto, equipo: n - 1 }, Object.fromEntries(Object.entries(Q).filter(([, q]) => q.raiz !== Q[as].raiz)), Object.fromEntries(Object.entries(pesos).filter(([id]) => Q[id]?.raiz !== Q[as].raiz)), t, cabe, baraja), as]; }
  const suyo = id => Q[id].tipos.includes(lider.tipo), pon = M => { for (const id of M) if (L.length < n && !L.some(q => q === id || Q[q].raiz === Q[id].raiz)) L.push(id); };
  pon(baraja(Object.keys(pesos).filter(suyo))); if (L.length < n) pon(aTono(Object.keys(Q).filter(id => suyo(id) && Q[id].rareza !== 'jefe' && cabe(id)), Q, t, n)); if (L.length < n) pon(baraja(Object.keys(pesos)));
  return L.sort((a, b) => t.total(Q[a]) - t.total(Q[b]));
}
// Ceniza de una medalla que ya tenías. i: cuántas plantas se han pasado antes en esta partida
export const cenizaDe = (K, i) => K.medallas.base + K.medallas.porPlanta * i;

// Cuántos entrenadores hay en cada sala de entrenador: { sala: n }. ids: esas salas, en orden. i: planta de la partida, desde 0
export function gruposDe(K, ids, i, rnd) {
  const G = K.grupos, cuantos = () => i + 1 >= G.tresDesde && rnd() < G.tres ? 3 : 2, S = Object.fromEntries(ids.map(id => [id, rnd() < G.prob ? cuantos() : 1])), solas = ids.filter(id => S[id] === 1);
  // La primera sala de entrenador de la partida es siempre de uno: ahí se aprende
  if (i === 0 && ids.length > 1) { S[ids[0]] = 1; } const libres = solas.filter(id => i || id !== ids[0]); let faltan = G.minimo - ids.filter(id => S[id] > 1).length; while (faltan-- > 0 && libres.length) S[libres.splice(Math.floor(rnd() * libres.length), 1)[0]] = cuantos(); return S;
}
// La suerte de una sala de hierba: una fila de salvajes.suerte
export const suerteDe = (K, rnd, raras = 1) => { const L = K.salvajes.suerte; return L[sortea(L.map((_, i) => i), L.map(s => s.peso * (s.raras ? raras : 1)), rnd)]; };

// Partidas guardadas cuando cambia la lista de plantas. La planta se guarda con su id; las de antes solo llevaban su puesto, y eran planta_1 a planta_6
export function reubica(meta, plantas) {
  const de = id => plantas.findIndex(p => p.id === id), q = meta.partida; let n = 0;
  if (!meta.lista) { meta.lista = 2; n++; const m = meta.marca; const pasa = r => { if (r?.planta) r.planta = Math.max(1, de(`planta_${r.planta}`) + 1); }; pasa(m); if (Array.isArray(meta.records)) meta.records.forEach(pasa); if (q?.v === 1) { q.v = 2; q.id = `planta_${q.run.planta + 1}`; q.run.planta = -1; const d = de(`planta_${(q.run.desde || 0) + 1}`); q.run.desde = Math.max(0, d); } }
  if (q?.id) { const i = de(q.id); if (i < 0) { meta.ceniza = (meta.ceniza || 0) + (q.run?.ceniza || 0); delete meta.partida; n++; } else if (i !== q.run.planta) { q.run.planta = i; delete q.run.vista; delete q.run.rescate; n++; } }
  return n > 0;
}
// Frases del guía (guia, en mundos.json). rellena: cambia {hueco} por su valor. charla: lo que dice si le hablas, según tus medallas; cada fila vale desde "desde", y "fin" cuando has terminado su mundo
export const rellena = (t, H) => t.replace(/\{(\w+)\}/g, (q, k) => H[k] ?? q);
export const charla = (G, medallas, fin = false) => fin && G.fin?.length ? G.fin : G.charla.filter(q => medallas >= q.desde).at(-1).frases;
