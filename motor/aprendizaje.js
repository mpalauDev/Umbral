// Aprendizaje de movimientos. Cada fila de learnsets dice quién, qué y cómo; aquí está qué exige cada forma de aprender.
// Una forma nueva se registra con registraMetodo y los paquetes ya pueden usarla.
import { cumple } from './condiciones.js';
const nada = () => [], cuadra = (k, x, f) => !f.additional_conditions?.[k] || [].concat(f.additional_conditions[k]).includes(x[k]);
export const METODOS = {
  level_up: { nivel: true, puede: (f, x) => x.nivel >= f.acquisition_level },
  species_unlock: { nivel: true, revisa: c => c.points === undefined ? ['"species_unlock" necesita "points" (su precio en caramelos) en additional_conditions'] : [], puede: (f, x) => !!x.desbloqueados?.includes(f.move_id) && x.nivel >= f.acquisition_level },
  learnable: { puede: () => false }, // puede aprenderlo, pero todavía no se ha decidido cómo
  training_item: { puede: (f, x) => cuadra('item', x, f) },
  breeding: { puede: (f, x) => !!x.padres?.some(p => p.ataques?.includes(f.move_id)) },
  tutor: { puede: (f, x) => cuadra('tutor', x, f) },
  evolution: { puede: () => true },
  special_event: { puede: (f, x) => cuadra('event', x, f) }
};
export const registraMetodo = (nombre, def) => { METODOS[nombre] = { revisa: nada, ...def }; };
// ¿Puede aprenderlo ahora? x: { nivel, criatura, item, tutor, event, padres, desbloqueados }
export function puedeAprender(f, x) { const m = METODOS[f.acquisition_method]; return !!m && (!f.acquisition_level || x.nivel >= f.acquisition_level) && m.puede(f, x) && cumple(f.additional_conditions?.when, { self: x.criatura, metodo: f.acquisition_method, objeto: x.item }); }
// Filas que valen en una versión del contenido: las que no dicen versión valen en todas
export const deVersion = (filas, version) => filas.filter(f => !f.content_version || f.content_version === version);
