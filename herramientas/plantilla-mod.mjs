// Escribe mods-ejemplo/plantilla: un mod con todo lo que se puede cambiar, tal como viene en el juego. Se copia, se edita y se comprime.
// Se vuelve a pasar cada vez que cambian los datos del juego; una prueba (pruebas/plantilla.test.js) avisa si se ha quedado atrás.
// Uso: node herramientas/plantilla-mod.mjs
import { readFileSync, writeFileSync, mkdirSync, rmSync } from 'node:fs';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ARCHIVOS } from '../contenido/esquema.js';
import { SISTEMAS, DE_CODIGO } from '../contenido/sistemas.js';
import { PALABRAS } from '../contenido/glosario.js';
const R = new URL('../', import.meta.url), texto = f => readFileSync(new URL(f, R), 'utf8'), J = f => JSON.parse(texto(f)), objeto = v => !!v && typeof v === 'object' && !Array.isArray(v);
export const DONDE = 'mods-ejemplo/plantilla/';
// Un JSON que se lee bien: una fila por línea en las listas de filas
const fila = v => JSON.stringify(v).replace(/^\{/, '{ ').replace(/\}$/, ' }'), escribe = (v, s = '') => {
  if (Array.isArray(v) && v.length && v.every(objeto)) return `[\n${v.map(q => `${s}  ${fila(q)}`).join(',\n')}\n${s}]`;
  if (objeto(v) && Object.keys(v).length) return `{\n${Object.entries(v).map(([k, q]) => `${s}  ${JSON.stringify(k)}: ${escribe(q, s + '  ')}`).join(',\n')}\n${s}}`; return JSON.stringify(v);
}, archivo = v => escribe(v) + '\n';
// Números de settings.json: los que un mod puede cambiar
const numeros = o => Object.fromEntries(Object.entries(o).filter(([k, v]) => !/^nota/.test(k) && k !== 'naturalezas' && v !== null && typeof v !== 'string').map(([k, v]) => [k, objeto(v) ? numeros(v) : v]));

// { ruta: texto } de los datos, que van dos veces: para editar y, en original/, para saber qué has cambiado
export function datos() {
  const O = {}; for (const a of [...ARCHIVOS, 'game']) O[a + '.json'] = texto(`paquetes/umbral/${a}.json`);
  O['evolutions.json'] = O['evolutions.json'].replace(/("schema_version":\s*\d+,)/, '$1\n  "own_levels": true,');
  O['settings.json'] = archivo({ ...numeros(J('combate/ajustes.json')), progreso: numeros(J('criaturas/progreso.json')) });
  const F = { ...J('entrenadores/fichas.json'), ...J('roguelike/misiones.json').gente, ...J('roguelike/trueques.json').gente }; O['trainers.json'] = `{\n${Object.entries(F).map(([id, t]) => `  ${JSON.stringify(id)}: ${fila(Object.fromEntries(['nombre', 'oficio', 'descripcion', 'entrada', 'derrota'].filter(k => typeof t[k] === 'string').map(k => [k, t[k]])))}`).join(',\n')}\n}\n`;
  O['glosario.json'] = archivo({ note: 'Las palabras del juego. Cambia lo de la derecha. Puedes añadir las que quieras, también frases enteras, escritas como salen en pantalla.', palabras: PALABRAS });
  for (const [n, r] of Object.entries(SISTEMAS)) O[`sistemas/${n}.json`] = texto(r + '.json'); for (const [n, v] of Object.entries(DE_CODIGO)) O[`sistemas/${n}.json`] = archivo(v); return O;
}
// Los nombres que tiene que llevar cada dibujo
function dibujos() {
  const T = ['DIBUJOS: con qué nombre se guarda cada uno', '', 'Pon el archivo en la carpeta que dice y con ese nombre. Los que no pongas se quedan como en el juego.', '', 'CRIATURAS, en sprites/', '  <número>.gif, sin ceros delante: 1.gif, 25.gif, 150.gif. Mirando a la izquierda y con el fondo transparente.', '', 'PERSONAS, en entrenadores/', '  PNG de 256 x 64: cuatro dibujos de 64 x 64 en fila.'];
  const F = { ...J('entrenadores/fichas.json'), ...J('roguelike/misiones.json').gente, ...J('roguelike/trueques.json').gente }; for (const [id, t] of Object.entries(F)) T.push(`  ${id}.png  ${t.nombre}, ${t.oficio}`);
  T.push('', 'OBJETOS Y BOLAS, en iconos/', '  PNG o GIF de unos 24 x 24.'); for (const o of J('paquetes/umbral/items.json').items) T.push(`  ${o.id}.png  ${o.name}`);
  T.push('', 'MEDALLAS, en iconos/'); for (const l of J('roguelike/gimnasios.json').lideres.lista) T.push(`  ${l.id}.png  ${l.medalla.nombre}`);
  T.push('', 'LO DEMÁS, en iconos/', '  Con ese nombre, el dibujo sale solo en ese sitio. Para cambiar un dibujo suelto de la pantalla, como el de la ceniza: ui_ceniza.png, ui_llave.png, ui_hoguera.png.');
  const mira = (n, v) => { if (Array.isArray(v)) v.forEach(q => mira(n, q)); else if (objeto(v)) { if (typeof v.id === 'string' && (typeof v.icono === 'string' || n === 'mejoras')) T.push(`  ${n}_${v.id}.png  ${v.nombre ?? v.texto ?? ''}`.trimEnd()); Object.values(v).forEach(q => mira(n, q)); } };
  for (const [n, r] of Object.entries(SISTEMAS)) mira(n, J(r + '.json')); for (const [n, v] of Object.entries(DE_CODIGO)) mira(n, v); return T.join('\n') + '\n';
}
const LEEME = `PLANTILLA DE MOD DE UMBRAL

Aquí está todo lo que un mod puede cambiar, tal como viene en el juego.

CÓMO SE USA
1. Copia esta carpeta y ponle el nombre de tu mod, por ejemplo mi_mod. Sin espacios.
2. Abre manifest.json y cambia "id" y "name".
3. Abre el archivo de lo que quieras cambiar, cambia lo que hay a la derecha de los dos puntos y guarda.
4. Comprime la carpeta en un .zip y déjalo en la carpeta mods del juego. También vale la carpeta sin comprimir.
5. Vuelve a abrir el juego. En el título, "Mods" dice si algo no está bien y dónde.

Solo cuenta lo que cambies. Lo demás sigue siendo lo del juego, también cuando el juego se actualice.
La carpeta original es la copia con la que se compara: no la toques ni la borres.
Los "id" no se cambian nunca: son el nombre interno de cada cosa.

QUÉ HAY EN CADA ARCHIVO
  glosario.json             Las palabras del juego: Umbrario, Refugio, bola, ceniza, medalla...
  creatures.json            Criaturas: nombre, descripción, tipos, características, dónde salen
  learnsets.json            Qué movimientos aprende cada una y cuándo
  evolutions.json           Evoluciones
  moves.json                Movimientos y estados
  abilities.json            Habilidades y quién las tiene
  items.json                Objetos, objetos para equipar y bolas de captura
  natures.json, types.json  Naturalezas; tipos y su tabla
  assets.json               Qué animación lleva cada movimiento
  game.json                 Iniciales, jefes, equipos de los rivales y líderes de gimnasio
  settings.json             Números del combate, la captura y la experiencia
  trainers.json             Nombre y frases de rivales, líderes, profesor y vecinos
  sistemas/entrenador.json  Mejoras de entrenador que se eligen en la partida
  sistemas/personajes.json  Personajes que se pueden llevar y su pasiva
  sistemas/talentos.json    Árbol de habilidades permanente
  sistemas/dones.json       Objetos clave: los que te mueven por el mapa y los que abren mecánicas de combate
  sistemas/claves.json      Mecánicas de combate de los objetos clave: nombres, fuerza y duración
  sistemas/bazar.json       El Bazar del Refugio: piedras, cristales, precios y textos
  sistemas/gimnasios.json   Líderes, medallas, salas con varios entrenadores, suerte de la hierba
  sistemas/mejoras.json     Reliquias
  sistemas/cofres.json      Mejoras de los cofres
  sistemas/poderes.json     Mechas
  sistemas/misiones.json    Misiones secundarias y quién las da
  sistemas/encuentros.json  Encuentros con tratos
  sistemas/trueques.json    Quién cambia criaturas, dónde y cuánto se parecen en fuerza
  sistemas/mundos.json      Mundos: nombres, historia, carteles y lo que dice el profesor
  sistemas/plantas.json     Plantas: nombre, ambiente, qué números salen
  sistemas/partida.json     Tienda, precios, cofres, vasijas, cuántas salas de cada clase, dificultad
  sistemas/equipos.json     Cuántas criaturas lleva cada rival
  sistemas/discos.json      Discos de movimiento
  sistemas/objetos.json     Rarezas y con qué probabilidad sale cada una
  sistemas/linaje.json      Desafíos de cada familia
  sistemas/marcas.json, sistemas/lazos.json, sistemas/riesgos.json
                            Criaturas marcadas; ventajas de equipo; augurios y dificultad
DIBUJOS.txt dice cómo se llama cada dibujo que puedes poner.

AÑADIR Y QUITAR
  Una fila nueva: copia una entera, cámbiale el "id" y ponla en la lista. Entre fila y fila va una coma.
  Quitar una fila de sistemas: añádele "quita": true. Borrarla del archivo no la quita.
  Vaciar un campo: ponle null.

Si algo falla, casi siempre es una coma o unas comillas. La guía entera es MODS.md, en la carpeta del juego.
`;
export function plantilla() {
  const D = datos(), O = { 'LEEME.txt': LEEME, 'DIBUJOS.txt': dibujos(), 'manifest.json': archivo({ id: 'mi_mod', name: 'Mi mod', version: '1.0.0', schema_version: 1, game: false }) };
  for (const [r, t] of Object.entries(D)) { O[r] = t; O['original/' + r] = t; } for (const c of ['sprites', 'iconos', 'entrenadores']) O[c + '/LEEME.txt'] = 'Tus dibujos van aquí. DIBUJOS.txt, en la carpeta de fuera, dice qué nombre lleva cada uno.\n'; return O;
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  rmSync(new URL(DONDE, R), { recursive: true, force: true }); const P = plantilla(); for (const [r, t] of Object.entries(P)) { const f = fileURLToPath(new URL(DONDE + r, R)); mkdirSync(dirname(f), { recursive: true }); writeFileSync(f, t); } console.log(`${DONDE}: ${Object.keys(P).length} archivos`);
}
