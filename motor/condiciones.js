// Condiciones en datos. Las usan los efectos de los movimientos, las habilidades, la IA, el aprendizaje y la evolución.
//   { "target.status": "quema" }                     el rival tiene ese estado (vale una lista: cualquiera de ellos)
//   { "self.hp": { "lt": 0.5 }, "field": "oscuras" } menos de media vida Y ese efecto en el campo
//   { "any": [cond, cond] }  { "not": cond }
// Pruebas: un valor (igual), o { eq, not, in, not_in, lt, lte, gt, gte }.
// Cada dato devuelve [valor, escala]: "hp" se compara como parte de la vida máxima sin dividir, para no perder precisión.
const lista = v => Array.isArray(v) ? v : [v];
const estados = c => Object.keys(c?.estados ?? {}).filter(k => c.estados[k].rondas > 0);
const deCriatura = {
  hp: c => [c.vida, c.vidaMax], level: c => [c.nivel], charge: c => [c.carga], shield: c => [c.muro], defense: c => [c.def, c.defBase],
  status: c => [estados(c)], type: c => [c.tipos], ability: c => [c.habilidad], nature: c => [c.naturaleza], creature: c => [c.id], move: c => [c.ataques],
  dodging: c => [!!c.esquiva], pending: c => [c.espera > 0], disabled: c => [c.bloqueoRondas > 0], streak: c => [c.racha], last_move: c => [c.ultimo ?? null], boss: c => [!!c.jefe], trainer: c => [!!c.entrenador], untouched: c => [!c.gastado?.tocado], held_item: c => [c.objeto ?? null], can_evolve: c => [!!c.evoluciona],
  choice: c => [c.clase ?? null], rounds: c => [c.turnos ?? 0] // qué clase de movimiento va a usar (done: ya ha actuado) y cuántas rondas lleva en el campo
};
// status, sin nadie delante: el estado que se está poniendo (en on_status)
const DATOS = { status: x => [x.estado ?? null], field: x => [Object.keys(x.campo ?? {}).filter(k => x.campo[k] > 0)], item: x => [x.objeto ?? null], method: x => [x.metodo ?? null],
  // El movimiento que se está usando: su clase (physical, special, status), su tipo y cuánto le hace al rival (2 es muy eficaz)
  'move.id': x => [x.mov?.id], 'move.category': x => [{ fisico: 'physical', especial: 'special', estado: 'status' }[x.mov?.categoria]], 'move.type': x => [x.mov?.tipo], 'move.effectiveness': x => [x.mov?.eficacia ?? 1],
  // A quién va, si absorbe vida y si el campo le favorece ("type": a su tipo; "move": ese movimiento mejora con él)
  'move.target': x => [{ uno: 'opponent', area: 'all_opponents', azar: 'random_opponent' }[x.mov?.alcance] ?? 'self'], 'move.drains': x => [!!x.mov?.absorbe], 'move.weather': x => [x.mov?.campo ?? []] };
for (const [k, f] of Object.entries(deCriatura)) { DATOS['self.' + k] = x => x.self ? f(x.self) : [undefined]; DATOS['target.' + k] = x => x.target ? f(x.target) : [undefined]; }

const PRUEBAS = {
  eq: (v, q) => Array.isArray(v) ? lista(q).some(x => v.includes(x)) : v === q,
  not: (v, q) => !PRUEBAS.eq(v, q),
  in: (v, q) => lista(v).some(x => q.includes(x)),
  not_in: (v, q) => !PRUEBAS.in(v, q),
  lt: (v, q, e) => v < q * e, lte: (v, q, e) => v <= q * e, gt: (v, q, e) => v > q * e, gte: (v, q, e) => v >= q * e
};
// Un sistema nuevo puede añadir aquí sus propios datos (por ejemplo, la hora del día)
export const registraDato = (nombre, f) => { DATOS[nombre] = f; };

export function cumple(cond, x) {
  if (!cond) return true;
  for (const [k, t] of Object.entries(cond)) {
    if (k === 'any') { if (!t.some(c => cumple(c, x))) return false; continue; }
    if (k === 'not') { if (cumple(t, x)) return false; continue; }
    const f = DATOS[k]; if (!f) return false;
    const [v, e = 1] = f(x);
    if (t && typeof t === 'object' && !Array.isArray(t)) { for (const [op, q] of Object.entries(t)) if (!PRUEBAS[op]?.(v, q, e)) return false; }
    else if (!PRUEBAS.eq(v, t) && !(Array.isArray(t) && t.includes(v))) return false;
  }
  return true;
}
// Motivos por los que una condición está mal escrita (para el validador). refs recoge los ID que nombra: [tabla, id]
const TABLA = { status: 'status_conditions', type: 'types', ability: 'abilities', creature: 'creatures', move: 'moves', last_move: 'moves', id: 'moves', held_item: 'items', field: 'status_conditions' };
export function revisaCondicion(cond, refs = []) {
  if (cond === null || cond === undefined) return [];
  if (typeof cond !== 'object' || Array.isArray(cond)) return ['una condición tiene que ser un objeto'];
  const L = [];
  for (const [k, t] of Object.entries(cond)) {
    if (k === 'any') { if (Array.isArray(t)) for (const c of t) L.push(...revisaCondicion(c, refs)); else L.push('"any" necesita una lista'); continue; }
    if (k === 'not') { L.push(...revisaCondicion(t, refs)); continue; }
    if (!DATOS[k]) { L.push(`condición desconocida "${k}"`); continue; }
    const tabla = TABLA[k.split('.').pop()], apunta = v => { if (tabla) for (const id of lista(v)) if (typeof id === 'string') refs.push([tabla, id]); };
    if (t && typeof t === 'object' && !Array.isArray(t)) for (const [op, q] of Object.entries(t)) { if (!PRUEBAS[op]) L.push(`comparación desconocida "${op}" en "${k}"`); else apunta(q); } else apunta(t);
  }
  return L;
}
