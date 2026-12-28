// Qué rival espera en cada sala de entrenador o de élite. El rango de élite depende de la sala (s.tipo), no del dibujo: todos entran en el mismo sorteo.
// salas: las de la planta. lista: { id: ... } de rivales. usados: los que ya han salido en la partida, en orden; aquí se le añaden los nuevos. cuantos: { sala: n } de las salas con varios.
// s.trs lleva todos los de una sala y s.tr, el que da la cara. Nadie repite hasta que han salido todos, y entonces vuelve primero el que hace más que no sale
export function repartirRivales(salas, lista, usados, rnd, cuantos = {}) {
  const orden = rnd.shuffle(Object.keys(lista)).sort((a, b) => usados.lastIndexOf(a) - usados.lastIndexOf(b)); let k = 0;
  for (const s of salas.filter(s => s.tipo === 'entrenador' || s.tipo === 'capitan').sort((a, b) => a.orden - b.orden)) {
    const n = Math.min(cuantos[s.id] ?? 1, orden.length); s.trs = Array.from({ length: n }, () => orden[k++ % orden.length]); s.tr = s.trs[0]; usados.push(...s.trs);
  }
}
