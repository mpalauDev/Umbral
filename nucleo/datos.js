// Carga el catálogo activo, los mods y los ajustes de las demás partes, y arma D, el objeto de datos que lee el resto del juego (game.D).
// Las criaturas, movimientos, tipos y habilidades salen de paquetes/<catálogo>/ y de mods/; aquí no hay ningún nombre propio.
import { Catalogos, POR_DEFECTO } from '../contenido/cargador.js';
import { proyecta, monta } from '../contenido/proyeccion.js';
import { aplicaMods } from '../contenido/mods.js';
import { leeMods } from '../contenido/mods-origen.js';
import { SISTEMAS, DE_CODIGO, aplicaSistemas, ponDeCodigo, iconosDe } from '../contenido/sistemas.js';
import { registraEstilos, estilosDe } from '../escenario/estilos.js';
const J = async f => (await fetch(f)).json();

export async function cargarDatos() {
  const lee = L => Promise.all(L.map(f => J(f + '.json'))), nombres = Object.keys(SISTEMAS), [[ajustes, fichas, progreso], leidos] = await Promise.all([lee(['combate/ajustes', 'entrenadores/fichas', 'criaturas/progreso']), lee(Object.values(SISTEMAS))]);
  let S = { ...Object.fromEntries(nombres.map((k, i) => [k, leidos[i]])), ...DE_CODIGO }, p = await new Catalogos({ reglas: ajustes }).activo(), reglas = { ...ajustes, progreso }, mods = [], antiguos = {}, iconos = {}, glosario = {}, textos = { trainers: {}, relics: {} }, dibujos = {};
  // Los mods van sobre el juego de siempre; un catálogo completo elegido aparte se juega tal cual. Pase lo que pase con ellos, el juego arranca
  if (p.id === POR_DEFECTO) try {
    const r = aplicaMods(p, (await leeMods()).mods, reglas); S = aplicaSistemas(S, r.sistemas); p = r.p; ({ reglas, mods, antiguos, iconos, glosario, textos } = r); dibujos = r.entrenadores; ponDeCodigo(S);
  } catch (e) { console.error(e); mods = [{ nombre: 'Mods', vale: false, errores: [`No se han podido leer: ${e.message}`], avisos: [] }]; }
  const { partida, equipos, mejoras, plantas, dones, poderes, mundos, marcas, lazos, riesgos, encuentros, gimnasios, entrenador, talentos, linaje, discos, misiones, claves, bazar, trueques, regiones, torre } = S, propios = iconosDe(S, iconos);
  for (const [id, q] of Object.entries({ ...misiones.gente, ...trueques.gente })) fichas[id] = { id, ...q }; // los vecinos y los que cambian criaturas hablan y se dibujan como los entrenadores
  for (const [id, t] of Object.entries(textos.trainers)) if (fichas[id]) Object.assign(fichas[id], t); for (const q of [...mejoras.reliquias.lista, ...talentos.lista]) Object.assign(q, textos.relics[q.id]);
  for (const [id, t] of Object.entries(dibujos)) if (fichas[id]) fichas[id].dibujo = t;
  const estilos = Object.fromEntries(await Promise.all(estilosDe(plantas.lista).map(async e => [e, await J(`escenario/estilos/${e}.json`)]))); registraEstilos(estilos);
  const [islas, costa] = await lee(['roguelike/islas', 'roguelike/costa']);
  const { progreso: K, ...A } = reglas, D = monta(proyecta(p, p.version), p.juego, { ajustes: A, partida, equipos, progreso: K, plantas: plantas.lista, mundos: mundos.lista, marcas, lazos, riesgos, encuentros, gimnasios, estilos, dones: dones.lista, poderes, entrenador, talentos, linaje, discos, misiones, claves, bazar, trueques, regiones, torre, islas, costa, reglasObjetos: S.objetos });
  return { D, fichas, mejoras, mods, antiguos, iconos, propios, glosario, catalogo: { id: p.id, nombre: p.manifest.name.replace(/[&<>"]/g, ''), version: p.version, recursos: p.tablas.assets, aviso: p.aviso, nota: p.nota, cuantos: p.cuantos } };
}
