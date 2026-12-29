// Zonas: las salas grandes con recorrido. Cada letra es una loseta de 2x2; arriba y a la izquierda está el fondo de la pantalla.
// Las puertas solo se abren al resolver el mecanismo de la zona (una palanca, las losas o las antorchas). Ningún combate es obligatorio.
//   # suelo   , suelo sin puerta delante   . fuera   _ foso   ~ agua   b agua honda (hay dos: se bucea de una a otra)   C cascada (sube al agua de arriba)
//   / rampa   H escalera de mano   T pared para trepar   Z y z principio y final de una tirolina   G poste para el gancho
//   X fuego que da vueltas   ^ pinchos   % suelo que se cae   P plataforma, que va y vuelve por los : que la siguen
//   V palanca   * losa y Q bloque que se empuja   1 2 3 4 antorchas   $ cofre   y orilla para pescar   R rocas   B zarzas
//   h hierba alta (varias por zona: solo se pelea en una)   d rival dormido   g rival de guardia, que recorre los ;   k y l rivales que vigilan sin moverse: hacia dónde, en miradas (miradas.js)   O o f j a r s, lo mismo que en plantillas.js
// alturas: un número por loseta (0 si falta); cada piso son 1,5 unidades. La rampa y las escaleras llevan la altura de abajo.
// Lo alto va siempre al fondo, y donde hay un enemigo hace falta sitio para el combate: 5x5 losetas despejadas a su alrededor.
// pruebas/zonas.test.js comprueba que cada una se puede resolver desde cualquier puerta sin ninguna habilidad.
export const Z = (nombre, mapa, alturas = '', miradas = undefined) => { const L = t => t.trim().split('\n').map(l => l.trim()); return { nombre, filas: L(mapa), alturas: alturas ? L(alturas) : [], ...(miradas ? { miradas } : {}) }; };
export const ZONAS = [
  Z('Ronda de fuego', `
    .###############.
    #################
    ##h##_______##k##
    #####_#####_#####
    #####_^###^_#####
    ##X##_##V##_#####
    #####_^###^_#####
    #####_#####_##X##
    #####_______#####
    ###h#########h###
    ########^########
    #################
    .###############.`, '', { k: 'SO:4' }),
  Z('Muelle partido', `
    .###############.
    #################
    ##O###########O##
    #o##;;;;g;;;;##o#
    #################
    #################
    #################
    ______P_____P____
    ______:_____:____
    ______:_____:____
    .,,~~,,,,,,,,,,,.
    .,$~~y,^^X,^,V,,.
    .,,~~,,,,,,,,,,,.`),
  Z('Cuatro fuegos', `
    .,,,,,,,,,,,,,,,.
    ,,,1,,,,_,,,,2,,,
    ,,,,,,^,_,^,,,,,,
    ###/####O####/###
    #################
    ##d##############
    ##############h##
    #################
    #################
    ###h####X########
    #################
    ###3#########4###
    .###############.`, `
    .1111111.1111111.
    11111111.11111111
    11111111.11111111
    00000000000000000`),
  Z('Losas hundidas', `
    .###############.
    #################
    ##h##############
    #################
    ########k########
    #################
    ####,,,,,,,,,####
    ####,Q,,*,,Q,####
    ####,,,,,,,,,####
    ####,,,*,X,,,####
    ###h#########h###
    ########^########
    .###############.`, '', { k: 'OSES:5' }),
  Z('Acantilado', `
    .,,,,,,,_,,,,,,,.
    ,,V,,Z,,_,^,,,,,,
    ,,,H,,,,_,^,,,,,,
    ,,,,,,,,_,^,,,,,,
    ###T##########H##
    #################
    ##h#########;####
    ############;####
    ######z#####g####
    ############;####
    ###h########;####
    ######X#####o####
    .###############.`, `
    .2222211.1111111.
    22222211.11111111
    11111111.11111111
    11111111.11111111
    00000000000000000`),
  Z('El estanque', `
    .###############.
    #################
    ###~~~~~#####d###
    ###~~$~~#########
    ###~~~~~#########
    ####y####h##h####
    #################
    ##______%______##
    ##______%______##
    ##__,,,,,^,,,__##
    ##__,X,,,^,V,__##
    ##__,,,,,^,,,__##
    .##___________##.`),
  Z('Pasarelas', `
    .###############.
    #################
    #o;;;;;;g;;;;;;o#
    #################
    ####h#######h####
    #################
    ##_____________##
    ##___,,V,,,,___##
    ##P::,,,,,,,::P##
    ##___,,,,X,,___##
    ##_____________##
    #################
    .######^#^######.`),
  Z('Salto de agua', `
    .,,,~~~~,,,,,,,,.
    ,$,,~~~~,V,,X,,,,
    ,,,,~~~~,,,,,,,,,
    ,,,,~~~~,,,,^^^,,
    ####CCCC#####/###
    ####~~~~#########
    ####~~~~y########
    #o########;;g;;o#
    #################
    #################
    B#######h#####h##
    $B##d############
    .B##############.`, `
    .111111111111111.
    11111111111111111
    11111111111111111
    11111111111111111
    00000000000000000`),
  Z('Paso de puntillas', `
    .###############.
    #################
    ##d#####r#####d##
    #################
    #################
    #o###;;;g;;;###o#
    #################
    #################
    #################
    _________________
    .,,,,,,,,,,,,,,,.
    .,,^,X,,V,,X,^,,.
    .,,,,,,,,,,,,,,,.`),
  Z('Poza honda', `
    .###########,,,,.
    ############,b$,,
    ############,,,,,
    ##~~~########h###
    ##~b~############
    ##~~~############
    #o#y######;g;;;o#
    ####h############
    #################
    ___P______%%_____
    ___:______%%_____
    ___:______%%_____
    .,,,,,,,,,,,,,,,.
    .,1,,,2,X,3,,,4,.
    .,,,,,,,,,,,,,,,.`, `
    .000000000002222.
    00000000000022222
    00000000000022222`),
  Z('Paso colgante', `
    .,,,,,,_______,,.
    ,V,,,,,G_____G,$,
    ,,,,,,,_______,,,
    ##/#######^######
    #################
    ##h##########k###
    #################
    #################
    ###h###X####h####
    #################
    .###############.`, `
    .111111.......11.
    11111111.....1111
    1111111.......111
    00000000000000000`, { k: 'OS:3' })
];
