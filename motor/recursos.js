// Recursos gráficos: qué archivo se pinta para cada criatura, uso y variante. El combate no sabe que existen.
// Si falta uno, se prueba con el siguiente de su cadena y al final queda la silueta del paquete (role "placeholder").
export const PAPELES = ['main', 'front', 'back', 'idle', 'attack', 'hurt', 'victory'];
const CADENA = { idle: ['idle', 'front', 'main'], main: ['main', 'front', 'idle'], front: ['front', 'idle', 'main'], back: ['back'], attack: ['attack'], hurt: ['hurt'], victory: ['victory'] };
export function crearRecursos(filas) {
  const porId = new Map(filas.map(a => [a.id, a])), ix = new Map(), k = (c, p, v) => `${c}|${p}|${v ?? ''}`;
  for (const a of filas) if (a.creature_id) ix.set(k(a.form_id ?? a.creature_id, a.role, a.variant), a);
  const silueta = filas.find(a => a.role === 'placeholder') ?? null;
  // Candidatos en orden. especie: a la que se recurre si la forma no trae dibujo propio
  const candidatos = (id, papel, { variante = null, especie = null } = {}) => {
    const L = []; for (const c of especie && especie !== id ? [id, especie] : [id]) for (const v of variante ? [variante, null] : [null]) for (const p of CADENA[papel]) for (let a = ix.get(k(c, p, v)); a && !L.includes(a); a = porId.get(a.fallback_asset_id)) L.push(a);
    return L;
  };
  return { porId, silueta, candidatos, resuelve: (id, papel, o) => candidatos(id, papel, o)[0] ?? (['idle', 'main', 'front'].includes(papel) ? silueta : null), variantes: id => [...new Set(filas.filter(a => a.creature_id === id && a.variant).map(a => a.variant))] };
}
