// Evolución. Cada salida (evolutions) se cumple cuando se cumplen todas sus condiciones (evolution_conditions).
import { cumple } from './condiciones.js';
export const REQUISITOS = {
  level: { vale: v => Number.isInteger(v) && v > 0, cumple: (v, x) => x.nivel >= v },
  item: { vale: v => typeof v === 'string' && !!v, cumple: (v, x) => x.objeto === v },
  knows_move: { vale: v => typeof v === 'string' && !!v, cumple: (v, x) => !!x.criatura?.ataques.includes(v) },
  condition: { vale: v => !!v && typeof v === 'object', cumple: (v, x) => cumple(v, { self: x.criatura, objeto: x.objeto }) }
};
export const registraRequisito = (nombre, def) => { REQUISITOS[nombre] = def; };
// Primera evolución que toca, o null. salidas: [{ a, condiciones: [{ kind, value }] }]; x: { nivel, objeto, criatura }
export const evolucionQueToca = (salidas, x) => salidas?.find(s => s.condiciones.every(c => REQUISITOS[c.kind].cumple(c.value, x)))?.a ?? null;
