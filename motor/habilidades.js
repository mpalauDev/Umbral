// Pasivas: lo que hace una habilidad, un objeto equipado o un talento de la Fragua (mods['entrenador.pasivas']). Cada una es una lista de efectos con un gancho (hook), y el motor pregunta por gancho.
//   damage_dealt, damage_taken, speed   { multiply }          damage_dealt admite own_type (solo su tipo) y per_repeat (crece al repetir movimiento)
//   stat                                { stat, multiply }    una característica, también accuracy y evasion
//   status_immunity                     { status: [...] }     status: "all" protege de todos
//   type_immunity                       { type }              no le afecta ese tipo; con heal_fraction, además se cura
//   stat_drop_immunity, secondary_immunity   {}               no le bajan características (con own, tampoco sus propios movimientos) / solo recibe el daño de los golpes
//   survive_ko                          {}                    aguanta con 1 de vida un golpe que lo derrotaría
//   contact_damage                      { fraction }          daño a quien le pega de cerca
//   contact_status, hit_status          { status }            estado para quien le pega de cerca / para quien recibe su golpe
//   lock_move                           {}                    solo puede repetir el primer movimiento que use (el básico, siempre)
//   forbid_category                     { category }          no puede usar esa clase de movimientos
//   priority                            { add }               actúa antes (o después, si es negativo)
//   hp_cost, drain                      { fraction }          al hacer daño pierde esa parte de su vida / se cura esa parte del daño
//   shield_rounds, field_rounds         { add }               sus escudos o sus efectos de campo duran más
//   max_hits                            { at_least }          los golpes múltiples dan el máximo; con at_least, solo se asegura ese mínimo
//   skip_delay                          {}                    los movimientos con espera caen ya
//   crit_chance                         { add }               probabilidad de golpe crítico de más, de 0 a 1
//   status_rounds                       { status, add }       esos estados, cuando los pone, duran más rondas
//   hazard_immunity, free_switch        {}                    no le hacen nada las trampas de entrada / se puede retirar aunque la sujeten
//   field_immunity                      { field }             no le hace daño ese efecto de campo ("all", ninguno)
//   move_immunity                       { move: [...] }       no le afectan esos movimientos
//   En "stat", stat: "highest" es su mejor característica (sin contar la vida); si es la velocidad, vale multiply_speed
// Y los que reaccionan a algo: enter_battle, on_ko, round_end, on_hit (recibe daño), on_status (le ponen un estado; se mira con "status"), on_drop (le bajan algo), on_disable (le bloquean un movimiento), low_hp.
//   Hacen lo que lleven: charge, heal_fraction, hp_fraction (pierde vida), stat + stages, status (se lo pone), cure (se quita todos los estados, o solo los de una lista), restore (recupera lo que le hayan bajado),
//   heal (vida exacta), unlock (recupera el movimiento bloqueado), switch: "self" (se retira y sale otra) o "foe" (se va quien le ha pegado). Sin nadie en la reserva, un relevo no se gasta.
//   enter_battle admite target: "foes" (para los rivales) y field (pone un efecto de campo).
// Un efecto puede llevar "fuente": de qué mejora del entrenador sale (roguelike/activas.js). El motor la apunta cuando se nota en el combate (avisa, en motor.js).
// Todos admiten "when" con una condición, "chance" (de 0 a 1) y "uses": cuántas veces vale por combate. Los que llevan el mismo "shared" se reparten sus usos.
import { cumple } from './condiciones.js';
import { CAMPO } from './estadisticas.js';
const ACCION = ['charge', 'heal_fraction', 'hp_fraction', 'stages', 'status', 'cure', 'restore', 'field', 'heal', 'unlock', 'switch'];
export const GANCHOS = {
  damage_dealt: ['multiply'], damage_taken: ['multiply'], speed: ['multiply'], stat: ['stat', 'multiply'], status_immunity: ['status'], type_immunity: ['type'], stat_drop_immunity: [], secondary_immunity: [], survive_ko: [],
  contact_damage: ['fraction'], contact_status: ['status'], hit_status: ['status'], lock_move: [], forbid_category: ['category'], priority: ['add'], hp_cost: ['fraction'], drain: ['fraction'], shield_rounds: ['add'], field_rounds: ['add'], max_hits: [], skip_delay: [], crit_chance: ['add'], status_rounds: ['status', 'add'], hazard_immunity: [], free_switch: [], field_immunity: ['field'], move_immunity: ['move'],
  enter_battle: [], on_ko: [], round_end: [], on_hit: [], on_status: [], on_drop: [], on_disable: [], low_hp: []
};
// Los que reaccionan necesitan al menos una de estas claves
export const REACCIONA = ['enter_battle', 'on_ko', 'round_end', 'on_hit', 'on_status', 'on_drop', 'on_disable', 'low_hp'], ACCIONES = ACCION;
// Agrupa una lista de efectos por gancho. Cada efecto con "uses" lleva una marca para contar sus usos
export const porGancho = (id, efectos) => { const G = {}; efectos.forEach((e, i) => (G[e.hook] ??= []).push(e.uses ? { ...e, _k: `${id}#${e.shared ?? i}` } : e)); return G; };
const NADA = [], CLASE = { physical: 'fisico', special: 'especial', status: 'estado' };
// mejor(c): qué característica tiene más alta, por su propiedad en combate
export function crearHabilidades(D, rnd = Math.random, mejor = () => null) {
  const efectos = (c, gancho) => { const h = D.habilidades?.[c?.habilidad]?.ganchos?.[gancho], o = c?.objeto ? D.equipo?.[c.objeto]?.ganchos?.[gancho] : null, t = c?.mods?.['entrenador.pasivas']?.[gancho]; return o || t ? [...h ?? NADA, ...o ?? NADA, ...t ?? NADA] : h ?? NADA; };
  const queda = (c, e) => !e.uses || (c.gastado?.[e._k] ?? 0) < e.uses;
  const activos = (c, gancho, x) => efectos(c, gancho).filter(e => queda(c, e) && cumple(e.when, { self: c, ...x }));
  // Cuenta un uso. avisa: a quién contarle que un objeto se ha activado
  let avisa = null, nota = () => {};
  const usa = (c, e) => { if (e.uses) { (c.gastado ??= {})[e._k] = (c.gastado[e._k] ?? 0) + 1; if (c.objeto && e._k.startsWith(c.objeto + '#')) avisa?.(c, c.objeto); } };
  const suerte = e => e.chance === undefined || e.chance === null || rnd() < e.chance;
  return {
    activos, usa, suerte, escucha: f => { avisa = f; }, anota: f => { nota = f; },
    // Aplica los multiplicadores uno a uno sobre p, en su orden. real = false: es una previsión, sin azar y sin gastar nada
    multiplica: (p, c, gancho, x, propio, real = false) => {
      for (const e of activos(c, gancho, x)) {
        if (e.own_type && !propio) continue; if (e.chance !== undefined && (!real || !suerte(e))) continue;
        p *= e.per_repeat ? 1 + (e.multiply - 1) * Math.min(5, c.seguidas ?? 0) : e.multiply; if (real) { usa(c, e); nota(e, !!e.uses); }
      }
      return p;
    },
    // Multiplicador de una característica (por su propiedad en combate: atk, def, ate, dfe, vel, precision, evasion)
    stat: (c, campo, x) => { let m = 1; for (const e of activos(c, 'stat', x)) if (e.stat === 'highest' ? mejor(c) === campo : CAMPO[e.stat] === campo) m *= e.stat === 'highest' && campo === 'vel' ? e.multiply_speed ?? e.multiply : e.multiply; return m; },
    // Rondas de más que dura un estado que pone c
    dura: (c, estado) => activos(c, 'status_rounds').reduce((s, e) => s + ([].concat(e.status).includes(estado) ? e.add : 0), 0),
    libraCampo: (c, campo) => activos(c, 'field_immunity').some(e => e.field === 'all' || [].concat(e.field).includes(campo)),
    libraMovimiento: (c, id, x) => activos(c, 'move_immunity', x).some(e => [].concat(e.move).includes(id)),
    suma: (c, gancho, k, x) => activos(c, gancho, x).reduce((s, e) => s + (e[k] ?? 0), 0),
    tiene: (c, gancho, x) => activos(c, gancho, x).length > 0,
    // El primero que se activa de verdad: tira su probabilidad y gasta su uso. null si ninguno
    dispara: (c, gancho, x) => { for (const e of activos(c, gancho, x)) if (suerte(e)) { usa(c, e); return e; } return null; },
    inmune: (c, estado) => activos(c, 'status_immunity').some(e => e.status === 'all' || e.status.includes(estado)),
    inmuneTipo: (c, tipo, x) => activos(c, 'type_immunity', x).find(e => e.type === tipo) ?? null,
    prohibe: (c, categoria) => activos(c, 'forbid_category').some(e => CLASE[e.category] === categoria)
  };
}
