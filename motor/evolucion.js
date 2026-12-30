// Evolución. Cada salida (evolutions) se cumple cuando se cumplen todas sus condiciones (evolution_conditions).
import { cumple } from './condiciones.js';
export const REQUISITOS = {
  level: { vale: v => Number.isInteger(v) && v > 0, cumple: (v, x) => x.nivel >= v },
  item: { vale: v => typeof v === 'string' && !!v, cumple: (v, x) => x.objeto === v },
  knows_move: { vale: v => typeof v === 'string' && !!v, cumple: (v, x) => !!x.criatura?.ataques.includes(v) },
  // La hora de las regiones con día y noche. Donde no pasa el tiempo (x.fase vacía) vale cualquiera
  phase: { vale: v => typeof v === 'string' && !!v || Array.isArray(v) && v.length > 0 && v.every(q => typeof q === 'string' && !!q), cumple: (v, x) => !x.fase || [].concat(v).includes(x.fase) },
  condition: { vale: v => !!v && typeof v === 'object', cumple: (v, x) => cumple(v, { self: x.criatura, objeto: x.objeto }) }
};
export const registraRequisito = (nombre, def) => { REQUISITOS[nombre] = def; };
// Primera evolución que toca, o null. salidas: [{ a, condiciones: [{ kind, value }] }]; x: { nivel, objeto, criatura }
export const evolucionQueToca = (salidas, x) => salidas?.find(s => s.condiciones.every(c => REQUISITOS[c.kind].cumple(c.value, x)))?.a ?? null;
