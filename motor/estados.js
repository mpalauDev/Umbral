// Estados alterados y efectos de campo, leídos de status_conditions. En la criatura viven en c.estados[id] = { rondas, paso }.
import { marcaEstado } from './clases.js';
const NADA = {};
// Además de durar, un estado puede: excluir a los de su mismo "group", no entrar en ciertos tipos (immune_types), curarse solo (cure_chance), con un golpe
// (cured_by_hit) o con un golpe de cierto tipo (cured_by_types), hacer que te pegues (self_hit) y pasar la vida que quita a quien lo puso (tick.heals_source).
export function crearEstados(D, valor, rnd = Math.random, rasgo = null) {
  const def = id => D.estadosAlterados[id] ?? NADA, tiene = (c, id) => (c.estados?.[id]?.rondas ?? 0) > 0;
  const activos = c => Object.keys(c.estados ?? NADA).filter(id => c.estados[id].rondas > 0);
  // ¿Puede entrar? No, si su tipo es inmune o ya tiene otro del mismo grupo
  const entra = (c, id) => { const d = def(id); return !d.immune_types?.some(t => c.tipos.includes(t)) && !(d.group && activos(c).some(s => s !== id && def(s).group === d.group)); };
  // Pone un estado. quien: criatura de la que salen las reliquias que cambian la duración. Devuelve si ha entrado.
  const pon = (c, id, quien = c, rondas) => {
    const d = D.estadosAlterados[id]; if (!d || d.scope === 'field') return false;
    if (d.reapply === 'ignore' && tiene(c, id)) return false;
    // guards: la lista de estados de los que protege a quien lo lleva, si se los pone otra criatura
    if (quien !== c && activos(c).some(s => def(s).guards?.includes(id))) return false;
    if (!entra(c, id) || rasgo?.bloqueaEstado?.(c, d)) return false;
    const n = rondas ?? d.duration;
    (c.estados ??= {})[id] = { rondas: Array.isArray(n) ? n[0] + Math.floor(rnd() * (n[1] - n[0] + 1)) : valor(quien, n), paso: 0, ...marcaEstado(c, id, quien, d), ...(rasgo?.marcaEstado?.(c, quien, id) ? { marcaRasgo: true } : {}), ...(d.tick?.heals_source ? { de: quien } : {}) };
    return true;
  };
  const quita = (c, ids) => { let n = 0; for (const id of ids ?? activos(c)) if (tiene(c, id)) { delete c.estados[id]; n++; } return n; };
  // Producto de un modificador (damage_dealt, damage_taken, speed, accuracy, evasion y los daños físico y especial por separado) por todos los estados activos, en el orden del catálogo
  const mult = (c, k) => { let m = 1; for (const id of D.ordenEstados) if (tiene(c, id)) m *= valor(c, D.estadosAlterados[id].modifiers?.[k] ?? 1); return m; };
  // Efectos de campo: cuánto cambia los movimientos de un tipo ("boosts": { "agua": 1.5 })
  const multCampo = (campo, tipo) => { let m = 1; for (const k of D.ordenCampo ?? []) if (campo?.[k] > 0) m *= def(k).boosts?.[tipo] ?? 1; return m; };
  // Daño que hace al cerrar la ronda. fraction admite una lista: una parte por ronda que pasa
  const tic = (c, id) => {
    const t = def(id).tick; if (!t) return 0;
    const f = valor(c, t.fraction), q = Array.isArray(f) ? f[Math.min(c.estados[id]?.paso ?? 0, f.length - 1)] : f;
    return Math.max(1, Math.round(q * c.vidaMax * (c.estados[id]?.fuerte?.tick ?? 1) / (c.jefe ? 2 : 1)));
  };
  // Estados que se curan al recibir un golpe de ese tipo. Devuelve los que se han ido
  const alGolpe = (c, tipo) => activos(c).filter(s => (def(s).cured_by_hit || def(s).cured_by_types?.includes(tipo)) && delete c.estados[s]);
  const ponCampo = (campo, id, quien, rondas, mas = 0) => { const d = D.estadosAlterados[id]; if (d) campo[id] = valor(quien, rondas ?? d.duration) + mas; };
  const campo = () => Object.fromEntries(D.ordenCampo.map(id => [id, 0]));
  return { multCampo, def, tiene, activos, entra, pon, quita, mult, tic, alGolpe, ponCampo, campo };
}
