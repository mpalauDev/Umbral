// Carga el catálogo activo, los mods y los ajustes de las demás partes, y arma D, el objeto de datos que lee el resto del juego (game.D).
// Las criaturas, movimientos, tipos y habilidades salen de paquetes/<catálogo>/ y de mods/; aquí no hay ningún nombre propio.
import { Catalogos, POR_DEFECTO } from '../contenido/cargador.js';
import { proyecta, monta } from '../contenido/proyeccion.js';
import { aplicaMods } from '../contenido/mods.js';
import { leeMods } from '../contenido/mods-origen.js';
import { registraEstilos, estilosDe } from '../escenario/estilos.js';
const J = async f => (await fetch(f)).json();

export async function cargarDatos() {
  const [ajustes, partida, equipos, fichas, mejoras, progreso, plantas, dones, poderes, mundos, marcas, lazos, riesgos, encuentros, gimnasios, entrenador, talentos, linaje, discos, misiones, claves, bazar] = await Promise.all(['combate/ajustes', 'roguelike/partida', 'entrenadores/equipos', 'entrenadores/fichas', 'roguelike/mejoras', 'criaturas/progreso', 'roguelike/plantas', 'roguelike/dones', 'roguelike/poderes', 'roguelike/mundos', 'roguelike/marcas', 'roguelike/lazos', 'roguelike/riesgos', 'roguelike/encuentros', 'roguelike/gimnasios', 'roguelike/entrenador', 'roguelike/talentos', 'criaturas/linaje', 'roguelike/discos', 'roguelike/misiones', 'roguelike/claves', 'roguelike/bazar'].map(f => J(f + '.json')));
  for (const [id, q] of Object.entries(misiones.gente)) fichas[id] = { id, ...q }; // los vecinos hablan y se dibujan como los entrenadores
  let p = await new Catalogos({ reglas: ajustes }).activo(), reglas = { ...ajustes, progreso }, mods = [], antiguos = {}, iconos = {};
  // Los mods van sobre el juego de siempre; un catálogo completo elegido aparte se juega tal cual. Pase lo que pase con ellos, el juego arranca
  if (p.id === POR_DEFECTO) try {
    const r = aplicaMods(p, (await leeMods()).mods, reglas); p = r.p; reglas = r.reglas; mods = r.mods; antiguos = r.antiguos; iconos = r.iconos;
    for (const [id, t] of Object.entries(r.textos.trainers)) if (fichas[id]) Object.assign(fichas[id], t); for (const q of [...mejoras.reliquias.lista, ...talentos.lista]) Object.assign(q, r.textos.relics[q.id]);
    for (const [id, t] of Object.entries(r.entrenadores)) if (fichas[id]) fichas[id].dibujo = t;
  } catch (e) { console.error(e); mods = [{ nombre: 'Mods', vale: false, errores: [`No se han podido leer: ${e.message}`], avisos: [] }]; }
  const estilos = Object.fromEntries(await Promise.all(estilosDe(plantas.lista).map(async e => [e, await J(`escenario/estilos/${e}.json`)]))); registraEstilos(estilos);
  const { progreso: K, ...A } = reglas, D = monta(proyecta(p, p.version), p.juego, { ajustes: A, partida, equipos, progreso: K, plantas: plantas.lista, mundos: mundos.lista, marcas, lazos, riesgos, encuentros, gimnasios, estilos, dones: dones.lista, poderes, entrenador, talentos, linaje, discos, misiones, claves, bazar });
  return { D, fichas, mejoras, mods, antiguos, iconos, catalogo: { id: p.id, nombre: p.manifest.name.replace(/[&<>"]/g, ''), version: p.version, recursos: p.tablas.assets, aviso: p.aviso, nota: p.nota, cuantos: p.cuantos } };
}
