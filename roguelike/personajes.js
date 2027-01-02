// Entrenadores: datos propios, independientes de las skins clásicas.
// Se eligen los ocho que llevan "oficio" (JUGABLES), cada uno con una habilidad (rasgos.js y oficios.js). Los demás ya no se eligen: lo que queda de ellos es su aspecto, que se consigue igual que antes,
// y su pasiva, para las partidas que ya estaban empezadas. No se borran: las partidas guardadas y los mods cuentan con sus id.
import { rasgoDe } from './rasgos.js';

function portador(id, nombre, titulo, color, coste, tipo, n, objetivo, oficio) {
  const r = rasgoDe(id);
  return { id, nombre, titulo, color, ...(coste === undefined ? {} : { coste }), ...(tipo ? { pide: { tipo, n, texto: objetivo } } : {}), ...(oficio ? { oficio } : {}),
    pasiva: r.nombre, texto: r.duro ? `${r.texto} ${r.duro.texto}` : r.texto, efecto: r.efecto, valor: r.valor ?? 1 };
}
export const PERSONAJES = [
  portador('nexo', 'Nexo', 'Domador de ecos', '#67e7c6', undefined, '', 0, '', 'Cazador'),
  portador('iris', 'Iris', 'Corredora del viento', '#e2bbff', undefined, 'combates', 5, 'Supera 5 combates', 'Tricker'),
  { id: 'darek', nombre: 'Darek', titulo: 'Chatarrero de las ruinas', pasiva: 'Instinto de botín', texto: '+15% de ceniza obtenida durante la partida.', efecto: 'ceniza', valor: 15, color: '#ffb565', pide: { tipo: 'especies', n: 5, texto: 'Consigue 5 especies distintas' } },
  { id: 'selene', nombre: 'Selene', titulo: 'Custodia del musgo', pasiva: 'Bálsamo del bosque', texto: 'Recupera 5 puntos porcentuales extra de vida máxima tras cada combate superado. No afecta a criaturas caídas.', efecto: 'cura', valor: 5, color: '#9ade87', pide: { tipo: 'combates', n: 15, texto: 'Supera 15 combates' } },
  { id: 'orion', nombre: 'Orión', titulo: 'Astrónomo errante', pasiva: 'Memoria estelar', texto: '+20% de experiencia obtenida en combate.', efecto: 'experiencia', valor: 20, color: '#76c9ff', pide: { tipo: 'planta', n: 3, texto: 'Llega a la planta 3' } },
  { id: 'vesper', nombre: 'Vesper', titulo: 'Vigía del abismo', pasiva: 'Llaves del ocaso', texto: 'Empieza cada partida con 2 llaves adicionales.', efecto: 'llaves', valor: 2, color: '#f185ac', pide: { tipo: 'jefe', n: 1, texto: 'Vence a un jefe final' } },
  portador('vesper_eclipse', 'Vésper del Eclipse', 'Verdugo del Eclipse', '#d78cff', 140, 'criticos', 20, 'Da 20 golpes críticos'),
  portador('aurelia', 'Aurelia', 'Custodia del Sol', '#f4d078', 180, 'planta', 6, 'Llega a la planta 6'),
  portador('nerea', 'Nerea', 'Señora del Abismo', '#63ffe5', 90, 'especies', 10, 'Consigue 10 especies distintas'),
  portador('kairos', 'Kairos', 'Relojero del Vacío', '#67dcff', 120, 'partidas', 5, 'Termina 5 partidas', 'Viajero del tiempo'),
  portador('vulkan', 'Vulkan', 'Maestro de la Forja', '#ff7934', 100, 'combates', 25, 'Supera 25 combates'),
  portador('sylva', 'Sylva', 'Guardiana Ancestral', '#aafd69', 150, 'especies', 20, 'Consigue 20 especies distintas', 'Criadora'),
  portador('astra', 'Astra', 'Cartógrafa Estelar', '#c17bff', 80, 'planta', 4, 'Llega a la planta 4', 'Exploradora'),
  portador('morvan', 'Morvan', 'Médico de las Sombras', '#99ec92', 160, 'combates', 50, 'Supera 50 combates', 'Curandero'),
  portador('rix', 'Rix', 'Ladrón del velo', '#61ff9a', 350, 'hurtos', 40, 'Vence a 25 entrenadores y consigue 15 especies', 'Ladrón'),
  portador('bruna', 'Bruna', 'Herrera errante', '#ff9f28', 120, 'cofres', 20, 'Abre 20 cofres'),
  portador('naia', 'Naia', 'Guía de almas', '#49ffed', 300, 'solitario', 3, 'Gana 3 combates con una sola criatura en pie'),
  portador('taro', 'Taro', 'Tambor de guerra', '#ff7546', 180, 'invicto', 5, 'Gana 5 combates seguidos sin bajas en una partida'),
  portador('luma', 'Luma', 'Alquimista', '#c7ff77', 100, 'curativos', 25, 'Usa 25 objetos curativos'),
  portador('basal', 'Basal', 'Guardián de piedra', '#ff9517', 200, 'elites', 10, 'Vence a 10 entrenadores de élite'),
  portador('sira', 'Sira', 'Tejedora del destino', '#ffd66a', 220, 'cambios', 30, 'Haz 30 sustituciones voluntarias', 'Suertuda'),
  portador('duna', 'Duna', 'Mercader del desierto', '#ffc356', 150, 'compras', 15, 'Compra 15 artículos en tiendas'),
  portador('nilo', 'Nilo', 'Pescador de charcas', '#29f8fb', 120, 'pescadas', 10, 'Captura 10 criaturas pescando'),
  portador('iria', 'Iria', 'Erudita del velo', '#c078ff', 250, 'especies', 40, 'Consigue 40 especies distintas'),
  portador('kael', 'Kael', 'Heraldo de sangre', '#ff6677', 500, 'historia', 1, 'Derrota al último jefe de la historia principal'),
  // Solo se consiguen completando una región en Hardcore: ni se compran ni se adelantan
  portador('onix', 'Ónix', 'Corona negra', '#ffc94a', 0, 'duro:region_1', 1, 'Completa Albor en Hardcore'),
  portador('hanae', 'Hanae', 'Última farolera', '#ff7a6a', 0, 'duro:region_2', 1, 'Completa Akari en Hardcore'),
  portador('galerna', 'Galerna', 'Voz de la marea', '#58c0c8', 0, 'duro:region_3', 1, 'Completa Bajamar en Hardcore')
];
export const INICIAL = PERSONAJES[0].id;
// Los que se pueden elegir. Es una función porque un mod puede cambiar la lista al arrancar
export const jugables = () => PERSONAJES.filter(p => p.oficio);
export const elegible = (meta, id) => !!personajeDe(id)?.oficio && disponible(meta, id);
export const personajeDe = id => PERSONAJES.find(p => p.id === id);
export function progresoPersonaje(meta, tipo) {
  switch (tipo) {
    case 'criticos': case 'partidas': return meta.hitos?.[tipo] || 0;
    case 'combates': return Math.max(meta.hitos?.combates || 0, meta.marca?.wins || 0);
    case 'especies': return Object.keys(meta.veces || {}).length;
    case 'planta': return Math.max(meta.marca?.planta || 0, meta.partida?.run ? (meta.partida.run.puesto ?? meta.partida.run.planta) + 1 : 0);
    case 'jefe': return meta.jefe ? 1 : 0;
    case 'hurtos': return Math.min(25, meta.hitos?.rivales || 0) + Math.min(15, progresoPersonaje(meta, 'especies'));
    default: return tipo.startsWith('duro:') ? meta.regiones?.hechas?.[tipo.slice(5)]?.hardcore || 0 : meta.hitos?.[tipo] || 0;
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
  if (!elegible(meta, meta.entrenador)) meta.entrenador = INICIAL; // quien llevaba a uno de los que ya no se eligen conserva su aspecto
  return nuevos;
}
export function seleccionaEntrenador(meta, id) {
  if (!elegible(meta, id)) return false;
  actualizaEntrenadores(meta);
  meta.entrenador = id;
  meta.skin = id;
  return true;
}
export const pasiva = (id, efecto) => {
  const p = personajeDe(id);
  return p && p.efecto === efecto ? p.valor : 0;
};

// Cómo se anuncia lo que se acaba de conseguir: [[título, nombres]]
export const anuncia = nuevos => [[nuevos.filter(p => p.oficio), 'Nuevo entrenador'], [nuevos.filter(p => !p.oficio), 'Nuevo aspecto']].filter(([L]) => L.length).map(([L, t]) => [t, L.map(p => p.nombre).join(', ')]);

export function compraEntrenador(meta, id) {
  const p = personajeDe(id);
  if (!p?.coste || disponible(meta, id) || !Number.isFinite(meta.ceniza) || meta.ceniza < p.coste) return false;
  meta.ceniza -= p.coste;
  (meta.entrenadores ||= []).push(id);
  return true;
}
