// Puestos: salas de entrenador pensadas alrededor de su mirada. Se abren al vencer a todos los de la sala o al llegar a la palanca sin que te vean.
// Las letras y las alturas, las de zonas-mapas.js. Además, k y l son entrenadores que vigilan desde un sitio fijo; hacia dónde miran, en miradas (el idioma, en miradas.js).
// paso dice cómo se llega a la palanca sin pelear, y pruebas/puestos.test.js comprueba que es verdad:
//   ''        no se puede: hay que combatir
//   'libre'   con maña: por otro camino, esperando a que se gire o tapándole la vista
//   'rocas', 'surf', 'gancho', 'zarzas', 'trepa', 'cascada', 'buceo'   solo con esa habilidad
// Los fosos que separan llevan tres losetas de hondo, para que no se puedan saltar. Las puertas no pueden caer dentro de una mirada.
import { Z } from './zonas-mapas.js';
const P = (nombre, paso, pista, miradas, mapa, alturas) => ({ ...Z(nombre, mapa, alturas), paso, pista, miradas });
export const PUESTOS = [
  P('El puente vigilado', '', 'Solo hay un paso, y hay alguien en medio', { k: 'S' }, `
    .___,,,,,___.
    .___,,V,,___.
    .___,,,,,___.
    .___,,,,,___.
    ._____,_____.
    ._____k_____.
    .###########.
    #############
    #############
    #############
    #############
    .###,,,,,###.`),
  P('Mirada que va y viene', 'libre', 'Se gira cada poco. Cruza cuando no mire hacia el puente, o ve a por él', { k: 'EN' }, `
    .,,,,,,,,,,,.
    .,,,,,V,,,,,.
    .,,,,,,,,,,,.
    ._______,___.
    ._______,___.
    ._______,___.
    .,k,,,,,,___.
    .###########.
    #############
    #############
    #############
    .###########.`),
  P('El camino largo', 'libre', 'De frente te espera un combate. Por la izquierda no te ve, pero el suelo se cae', { k: 'S:3' }, `
    .,,,_,,,,,,,.
    .,^,,^,V,,,,.
    .,,,_,,,,,,,.
    ._%_____,___.
    ._%_____k___.
    ._%_____,___.
    .###########.
    #############
    #############
    #############
    #############
    .###########.`),
  P('Paso de cantera', 'rocas', 'Las rocas cierran un paso que no vigila nadie', { k: 'S:3' }, `
    .,,,,,,,,,,,.
    .,$,,,,V,,,,.
    .,,,,,,,,,,,.
    ._,_____,___.
    ._R_____k___.
    ._,_____,___.
    .###########.
    #############
    #############
    #############
    #############
    .###########.`),
  P('El embarcadero', 'surf', 'Por el agua se llega sin pasar por delante de nadie', { k: 'S:3' }, `
    .~~~,,,,,,,,.
    .~~~,,,V,,,,.
    .~~~,,,,,,,,.
    .~~~____,___.
    .~~~____k___.
    .~~~____,___.
    .~~~########.
    .~~~#########
    #############
    #############
    #############
    .###########.`),
  P('El poste', 'gancho', 'Al otro lado hay un poste', { k: 'S:3' }, `
    .,,,,,,,,,,,.
    .,,G,,,V,,$,.
    .,,,,,,,,,,,.
    .________,__.
    .________k__.
    .________,__.
    .###########.
    #############
    #############
    #############
    #############
    .###########.`),
  P('Zarzal', 'zarzas', 'Las zarzas esconden un paso', { k: 'S:3', l: 'NO:3' }, `
    .,,,,,,,,,,,.
    .,$,,,,V,,,,.
    .,,,,,,,,,,,.
    ._,_____,___.
    ._B_____k___.
    ._,_____,___.
    .###########.
    #############
    #######l#####
    #############
    #############
    .###########.`),
  P('A cubierto', 'libre', 'No deja de mirar. Empuja el bloque hasta ponértelo delante, o ve a por él', { k: 'E:9' }, `
    .,,,,,,,,,,,.
    .,,,,,V,,,,,.
    .,,,,,,,,,,,.
    .________,__.
    .________,__.
    .________,__.
    .k,,,,,,,,__.
    .,,,,,,,,,,,.
    #,,,Q,,,,,,,#
    #############
    #############
    #############
    .###########.`),
  P('Relevo', 'libre', 'Va y viene por delante del puente. Cruza a su espalda', {}, `
    .,,,,,,,,,,,.
    .,,,,,V,,,,,.
    .,,,,,,,,,,,.
    .______,____.
    .______,____.
    .______,____.
    .;;;g;;;;;;;.
    .###########.
    #############
    #############
    #############
    .###########.`),
  P('Dos centinelas', 'libre', 'Son dos y no miran a la vez. Fíjate en cuándo se giran', { k: 'EN', l: 'SSO' }, `
    .,,,,,,,,,,,.
    .,V,,,,,,l,,.
    .,,,,,,,,,,,.
    .,,,,,,,,,,,.
    .,,,,,,,,,,,.
    .______,____.
    .______,____.
    .______,____.
    .k,,,,,,,,,,.
    .###########.
    #############
    #############
    #############
    .###########.`)
];
