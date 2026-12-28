// Entrenadores jugables: datos propios, independientes de las skins clásicas.
// Una pasiva por partida; no se acumulan pasivas de otros personajes.
export const PERSONAJES = [
  { id: 'nexo', nombre: 'Nexo', titulo: 'Domador de ecos', pasiva: 'Lazo de luz', texto: '+15 puntos base de captura, antes del multiplicador de la bola y respetando el tope.', efecto: 'captura', valor: 15, color: '#67e7c6' },
  { id: 'iris', nombre: 'Iris', titulo: 'Corredora del viento', pasiva: 'Paso fugaz', texto: '+20% de velocidad al moverte por la mazmorra.', efecto: 'velocidad', valor: 20, color: '#e2bbff', pide: { tipo: 'combates', n: 5, texto: 'Supera 5 combates' } },
  { id: 'darek', nombre: 'Darek', titulo: 'Chatarrero de las ruinas', pasiva: 'Instinto de botín', texto: '+15% de ceniza obtenida durante la partida.', efecto: 'ceniza', valor: 15, color: '#ffb565', pide: { tipo: 'especies', n: 5, texto: 'Consigue 5 especies distintas' } },
  { id: 'selene', nombre: 'Selene', titulo: 'Custodia del musgo', pasiva: 'Bálsamo del bosque', texto: 'Recupera 5 puntos porcentuales extra de vida máxima tras cada combate superado. No afecta a criaturas caídas.', efecto: 'cura', valor: 5, color: '#9ade87', pide: { tipo: 'combates', n: 15, texto: 'Supera 15 combates' } },
  { id: 'orion', nombre: 'Orión', titulo: 'Astrónomo errante', pasiva: 'Memoria estelar', texto: '+20% de experiencia obtenida en combate.', efecto: 'experiencia', valor: 20, color: '#76c9ff', pide: { tipo: 'planta', n: 3, texto: 'Llega a la planta 3' } },
  { id: 'vesper', nombre: 'Vesper', titulo: 'Vigía del abismo', pasiva: 'Llaves del ocaso', texto: 'Empieza cada partida con 2 llaves adicionales.', efecto: 'llaves', valor: 2, color: '#f185ac', pide: { tipo: 'jefe', n: 1, texto: 'Vence a un jefe final' } },
];
export const INICIAL = PERSONAJES[0].id;
export const personajeDe = id => PERSONAJES.find(p => p.id === id);
export function progresoPersonaje(meta, tipo) {
  switch (tipo) {
    case 'combates': return Math.max(meta.hitos?.combates || 0, meta.marca?.wins || 0);
    case 'especies': return Object.keys(meta.veces || {}).length;
    case 'planta': return Math.max(meta.marca?.planta || 0, meta.partida?.run ? meta.partida.run.planta + 1 : 0);
    case 'jefe': return meta.jefe ? 1 : 0;
    default: return 0;
  }
}
export function disponible(meta, id) {
  const p = personajeDe(id);
  return !!p && (!p.pide || (meta.entrenadores || []).includes(id) || progresoPersonaje(meta, p.pide.tipo) >= p.pide.n);
}
export function actualizaEntrenadores(meta) {
  const antes = new Set([INICIAL, ...(meta.entrenadores || [])]);
  const nuevos = PERSONAJES.filter(p => !antes.has(p.id) && disponible(meta, p.id));
  meta.entrenadores = PERSONAJES.filter(p => antes.has(p.id) || nuevos.includes(p)).map(p => p.id);
  if (!disponible(meta, meta.entrenador)) meta.entrenador = INICIAL;
  return nuevos;
}
export function seleccionaEntrenador(meta, id) {
  if (!disponible(meta, id)) return false;
  actualizaEntrenadores(meta);
  meta.entrenador = id;
  meta.skin = id;
  return true;
}
export const pasiva = (id, efecto) => {
  const p = personajeDe(id);
  return p && p.efecto === efecto ? p.valor : 0;
};
