// Qué le falta a una ficha para poder salir en el juego. Devuelve una lista de avisos, vacía si está bien.
const STATS = ['vida', 'ataque', 'defensa', 'ataqueEsp', 'defensaEsp', 'velocidad'];
export function revisa(b, D) {
  const L = [], de = b.desbloquea, e = b.evolucion; if (b.estado !== 'lista') return L;
  if (!b.nombre) L.push('Falta el nombre'); if (!b.tipos.length) L.push('Falta el tipo'); if (!b.tipoGolpe) L.push('Falta el tipo del Golpe'); if (STATS.some(s => !(b[s] > 0))) L.push('Las seis características tienen que ser mayores que 0');
  const movs = [...b.aprende.map(a => a.ataque), ...de.ataques.map(a => a.ataque), ...b.puede ?? []];
  if (movs.some(a => !D.ataques[a])) L.push('Hay un movimiento sin elegir'); if (b.habilidades.some(h => !D.habilidades[h]) || de.habilidades.some(h => !D.habilidades[h.id])) L.push('Hay una habilidad sin elegir');
  const dos = T => T.filter((a, i) => a && T.indexOf(a) !== i), rep = dos(movs); if (rep.length) L.push(`${D.ataques[rep[0]]?.nombre} está dos veces`);
  if (dos(b.habilidades).length || dos(de.habilidades.map(h => h.id)).length) L.push('Hay una habilidad repetida');
  if (e) { const a = D.B.find(x => x.id === e.a); if (!a) L.push('Elige en qué evoluciona'); else { if (a.estado !== 'lista') L.push(`Evoluciona en la N.º ${a.id}, que todavía no sale en el juego`); for (let x = a, n = 0; x && n < 160; n++) { if (x.id === b.id) { L.push('La evolución da la vuelta y vuelve a esta misma especie'); break; } x = D.B.find(y => y.id === x.evolucion?.a); } } }
  return L;
}
export function claveDe(b, B) { const k = b.nombre.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '') || b.clave; return B.some(x => x !== b && x.clave === k) ? `${k}_${b.id}` : k; }
