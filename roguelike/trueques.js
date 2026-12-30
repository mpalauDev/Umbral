// Cambiar una de tus criaturas por otra al azar de fuerza parecida: en qué gimnasios sale alguien que cambia, cuánta fuerza se busca y quién puede tocar. Sin gráficos ni nombres propios.
// Los números y los textos están en trueques.json (K); lo que pasa en la partida, en cambistas.js.
import { fuerza } from './equilibrio.js';
import { rng } from '../nucleo/util.js';

// [{ planta, id }]: una persona por tramo, sin repetir mientras queden. planta: puesto en el recorrido, desde 0. La misma semilla da siempre lo mismo
export function paradas(K, semilla) { const r = rng(semilla + 613), L = r.shuffle([...K.lista]); return L.length ? K.tramos.map(([a, b], i) => ({ planta: a + Math.floor(r() * (b - a + 1)), id: L[i % L.length].id })) : []; }

// La fuerza que tiene que rondar la que recibes: la de la que entregas, algo más si es de las flojas del equipo. Nunca menos
export function buscada(K, c, equipo) { const f = fuerza(c), media = equipo.reduce((s, q) => s + fuerza(q), 0) / (equipo.length || 1); return f * Math.min(1 + K.empuje, Math.max(1, media / f)); }

// ¿Es una forma que a ese nivel ya se ha alcanzado, y que no está a punto de cambiar sola? Así nadie recibe una evolución antes de tiempo ni una que evolucione al subir el primer nivel
export function deSuNivel(D, prog, id, nivel) {
  const con = prog.K.partida.nivelObjeto ?? Infinity, vistas = new Set(); if (prog.evoluciona(id, nivel + 1)) return false;
  for (let i = id; D.criaturas[i].previa && !vistas.has(i); i = D.criaturas[i].previa) { vistas.add(i); const r = prog.ficha(D.criaturas[i].previa).evoluciones.find(e => e.a === i); if (!r || !(r.condiciones.length ? r.condiciones : [{}]).every(q => q.kind === 'level' ? nivel >= q.value : nivel >= con)) return false; }
  return true;
}

// Las especies que pueden tocar por c. cabe(id): sale en esta planta; legendaria(id); abierta(id): ya desbloqueada; mia(id): familia que ya tienes registrada
// Una legendaria solo puede tocar si entregas otra, y si ya la has desbloqueado
export function candidatas({ D, prog, c, equipo, cabe, legendaria, abierta, mia }) {
  const suyas = new Set([c, ...equipo].map(q => prog.base(q.id))), L = Object.keys(D.criaturas).filter(id => { const q = D.criaturas[id]; return q.rareza !== 'jefe' && (q.rareza !== 'inicial' || mia(id)) && !q.formaDe && !q.varianteDe && !['nunca', 'rival'].includes(q.sale) && cabe(id) && (!legendaria(id) || legendaria(c.id) && abierta(id)) && deSuNivel(D, prog, id, c.nivel); });
  const nuevas = L.filter(id => !suyas.has(prog.base(id))); return nuevas.length ? nuevas : L.filter(id => id !== c.id);
}

// Elige entre criaturas ya creadas. Dentro de la banda todas valen igual; si son pocas, se completa con las más cercanas
export function elige(K, L, busca, rnd) {
  const lejos = q => Math.abs(fuerza(q) / busca - 1), O = L.map(q => [q, lejos(q)]).sort((a, b) => a[1] - b[1]), dentro = O.filter(q => q[1] <= K.banda), P = dentro.length >= K.minimo ? dentro : O.slice(0, K.minimo); return P.length ? P[Math.floor(rnd() * P.length)][0] : null;
}

// Cuánta vida y ataque de más (rep) necesita para no quedarse por debajo de la banda. con(rep): la fuerza que tendría
export function compensacion(K, busca, con) { let r = 0; while (con(r) < busca * (1 - K.banda) && r + .02 <= K.compensa) r = Math.round((r + .02) * 100) / 100; return r; }
