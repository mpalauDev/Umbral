# Mapa del juego: qué tocar para cada cosa
Lee esto antes de abrir código. Cada parte es una carpeta con su código, sus datos y su CSS. Abre solo la carpeta que toque.
Los archivos tienen líneas muy largas: busca con `grep -n` y recorta con `cut -c1-300` antes de leer uno entero.

| Si Marc pide cambiar... | Toca | No hace falta abrir |
|---|---|---|
| Cualquier cosa de una especie concreta: nombre, tipos, características, movimientos, habilidades, evolución, dibujo | Un mod, en `mods/`. Se edita dentro del juego con «Editar fichas». Formato: `MODS.md` | código |
| Las criaturas del juego base | Las 251 primeras (nombre, cifras, tipos, qué aprenden), en `herramientas/base-151.json` y, desde la 152, `herramientas/base-251.json`; las genéricas, en `herramientas/generar-base.mjs`; los huecos de las formas alternativas, en `herramientas/formas-base.json`. Después, `node herramientas/generar-base.mjs`, que escribe `paquetes/umbral/` | |
| Qué salvajes salen antes y cuáles después | Se calcula solo con el total de estadísticas de los que haya, base o mod, y con la posición de la planta en su mundo: `roguelike/zonas.js` (`PRIMERA` y `ULTIMA`). Una planta lo fija a mano con `"fuerza": [desde, hasta]` en `plantas.json`. También se aplica al equipo de los entrenadores. Cuánto se modera un jefe: `jefes.tope` en `partida.json` | |
| Leer, juntar o validar mods / escribirlos desde el editor | `contenido/mods.js`, `mods-origen.js`, `zip.js` / `contenido/mods-escribe.js`, `editor/guardar.js` | |
| Qué sistemas puede cambiar un mod (talentos, misiones, medallas, tienda…) y cómo se funden | `contenido/sistemas.js` | |
| Palabras del juego que un mod cambia por las suyas | `contenido/glosario.js`; en pantalla, `interfaz/glosario.js` | |
| La plantilla de mod | `herramientas/plantilla-mod.mjs`, que escribe `mods-ejemplo/plantilla/` | |
| La criatura que espera junto a un líder | `companera` en `roguelike/gimnasios.json` o `ace` en `gyms` de un mod; `ponCompanera` en `roguelike/gimnasios.js` | |
| Pantalla «Mods» y avisos del título | `interfaz/mods-ui.js` | |
| Formas alternativas: de quién es cada una y si sale salvaje, solo con entrenadores o nunca | `variant_of` y `appears` en `creatures.json`; reglas, `dentro` y `pesoComun` en `roguelike/zonas.js` | |
| Cuánto cuesta capturar cada especie, dónde sale y con qué peso | La ficha (`creatures.json`). Reglas: `motor/captura.js`, `roguelike/zonas.js`, `criaturas/progreso.js` | |
| Quién sale de inicial, jefe, primer rival o en el equipo de un entrenador | `paquetes/umbral/game.json` | código |
| Catálogo nuevo, o importar uno | Lee `contenido/LEEME.md`. Pantalla: `CATALOGOS.bat` (`catalogos/`) | motor |
| Cuánta experiencia hace falta dentro de la run; caramelos que se ganan fuera; IV máximo | `criaturas/progreso.json` | |
| Cuánta ventaja de nivel puedes sacar a los rivales | `partida.margen` en `criaturas/progreso.json` | |
| Reglas de niveles, caramelos, IV, desbloqueos y naturalezas / subir de nivel y evolucionar en la partida | `criaturas/progreso.js` / `roguelike/crecer.js` | |
| Linaje: desafíos por familia, dones que dan, tope de IV y huecos | `criaturas/linaje.json`. Reglas: `criaturas/progreso.js` (`avanza`, `rango`, `dones`); qué se cuenta en la partida y los avisos, `roguelike/linaje.js`; pantalla, `interfaz/linaje-ui.js`. Un don de combate lo lee el motor con `de(c, efecto)`; los demás, en `roguelike/crecer.js` | |
| Bolas de captura: nombre, probabilidad, precio, dónde salen, colores / dibujo | Filas con `capture_power` en `paquetes/umbral/items.json` (un mod las cambia: `MODS.md`) / `iconos/<id>.png` del mod, o `bola_*` en `interfaz/menu-arte.js` | |
| Reglas de las bolas: cuándo se puede capturar, sorteo, con cuántas se empieza | `roguelike/bolas.js`; números, `captura` en `combate/ajustes.json` | |
| Una mejora que ayude a capturar (bolas de más, más probabilidad) | `punteria()` en `roguelike/farol.js`: es el único sitio donde se suman | |
| Salas de captura: qué sitios hay donde elegir (hierbas, charcas, pesca), cuántos, qué tipos salen en cada uno y qué habilidad piden | `piso.captura.sitios` en `roguelike/partida.json`. Reglas: `roguelike/sitios.js`; en la partida, `roguelike/capturas.js`. En las zonas, una hierba por cada letra `h` del mapa. Solo se pelea en un sitio por sala y siempre salen dos salvajes (`encuentro`, en `roguelike/equilibrio.js`) | |
| Dibujo de la hierba alta / de las charcas y el embarcadero / qué pasa al entrar en un sitio | `escenario/mata.js` / `escenario/charca.js` / `asalta` en `roguelike/mazmorra.js` | |
| Habilidades | `paquetes/umbral/abilities.json`; un gancho nuevo, en `motor/habilidades.js` | |
| Dibujo de un bicho / silueta de los que no tienen | `sprites/<número>.gif` del mod / `criaturas/sprites/0.gif` | código |
| Shiny: con qué suerte salen / qué dibujo toca y el sorteo / la escena de encontrarse una y elegir color / los botones de elegir | `piso.shiny` en `roguelike/partida.json` / `criaturas/trajes.js` / `roguelike/shiny.js` / `trajes` y `conTrajes` en `interfaz/ui.js`. Lo desbloqueado, `shiny` y `traje` en `criaturas/progreso.js`. Para pintar a una criatura concreta se pide el dibujo con `traje(c)`, no con `c.id` | |
| Cómo se mueve o brilla un bicho en pantalla | `criaturas/actor.js` | combate |
| Potencia, PP, efecto o texto de un ataque; estados alterados | `paquetes/umbral/moves.json`; una clase de efecto nueva, en `motor/efectos.js` | `battle.js` |
| Tabla de 18 tipos, su color y su icono | `paquetes/umbral/types.json` | |
| Cuánto pega todo (`multDano`), ventaja por tipo propio, críticos, pausa y zoom antes de cada ataque, quemadura, IVs, naturalezas, timer | `combate/ajustes.json` | |
| Reglas del combate y daño / IA rival | `motor/motor.js` / `motor/ia.js` (sin gráficos y sin nombres propios) | `battle.js` |
| Leer, validar o activar catálogos | `contenido/cargador.js`, `contenido/validador.js`; tablas y columnas, en `contenido/esquema.js` | |
| Desarrollo del combate en pantalla, cámara, captura | `combate/battle.js` | |
| Animación de un ataque | Cuál usa: `paquetes/umbral/assets.json` (`move_animation`). La animación: `combate/animaciones.js` | |
| Colores, luz y ambiente del escenario; estilo nuevo | `escenario/estilos/<estilo>.json` | código |
| Piezas de las salas: muros, suelo, vegetación, cofres | `escenario/world.js` (piezas), `escenario/salas.js` (salas y pasillos) | roguelike |
| Plantas: cuántas, en qué orden, a qué mundo van, estilo, dificultad, barreras, qué números salen (`numeros`), jefe fijo (`jefes`) y cómo aparece (`entrada`) | `roguelike/plantas.json` | |
| **Regiones**: cuáles hay, de qué planta a qué planta van, qué criaturas son las suyas, cuál abre cuál; qué proporción de salvajes llega de fuera; Hardcore; herencia; premios por completar varias seguidas | `roguelike/regiones.json` (su `nota` explica cada campo). Reglas, sin gráficos: `roguelike/regiones.js`. Durante la partida (completar, seguir viaje, heredar, Hardcore): `roguelike/viaje.js`. Cómo se añade una: `REGIONES.md` |  |
| Paso del día: cada cuántas salas, luz, criaturas y ventaja de cada momento | `ciclo` en `roguelike/regiones.json`; `faseDe` y `cuentaSala` en `roguelike/regiones.js` | render |
| El exterior del Refugio: decorado, choques, puente / casa, templete, barco y árboles | `refugio/exterior.js` / `refugio/piezas-exterior.js`. Después, `node --test pruebas/exterior.test.js` | roguelike |
| Lo que se hace fuera: puerta del jardín, capitán, zarpar, escena del puente y del barco | `refugio/fuera.js`; caminar, etiquetas y cámara de los sitios tranquilos, `refugio/paseo.js`; estilos, `refugio/viaje.css` |  |
| El mapa del capitán | `interfaz/mapamundi.js` (la isla de cada región se dibuja sola, con su `color` y su sitio, `mapa`) |  |
| Salón de la Fama y memorial: cuántos equipos se guardan / la sala | `salon` en `roguelike/regiones.json` y `alSalon` en `roguelike/regiones.js` / `refugio/salon.js` |  |
| Entrenadores y aspectos que solo se consiguen completando una región en Hardcore | `duro:<región>` en `roguelike/personajes.js` y `dura` en `refugio/vencedores.js` |  |
| Lugares legendarios de la segunda región, errantes y jefe secreto de Hardcore. **Destripa el juego** | Reglas: `roguelike/lugares.js`. Números: `piso.lugares` en `roguelike/partida.json`. Qué se hace en cada uno: `roguelike/parajes.js`. Dibujo: `escenario/parajes.js` |  |
| Piezas orientales: arcos, faroles, tejados | `escenario/oriental.js`; los ambientes, `escenario/estilos/akari.json` |  |
| Dibujos de la gente de Akari | `herramientas/gente-akari.mjs`, que escribe en `entrenadores/sprites/` | código |
| Tocar con el dedo algo que se usa: qué hay debajo y hasta dónde se camina | `tocado` y `haciaDestino` en `nucleo/game.js` |  |
| Dónde termina una partida | `"fin": true` en una planta de `roguelike/plantas.json` (hoy, el laboratorio); `cierre`, la frase del final. Las que van detrás son otro mapa, que se abre con el montacargas. La cuenta, `recorridoDe` en `roguelike/lideres.js`; en el juego, `recorrido` de `roguelike/gimnasios.js` | |
| Gimnasios: qué líder guarda cada planta, tipo, cuántas criaturas, cuánta vida y ataque de más (`fuerza`), medalla, qué desbloquea, ceniza al repetirla | `roguelike/gimnasios.json` (`lideres`, `medallas`). Nombre y frases: `lider_*` en `entrenadores/fichas.json`. Reglas: `roguelike/lideres.js`. En pantalla: `roguelike/gimnasios.js` | `battle.js` |
| Qué rival toca en cada sala. El rango de élite lo da la sala (`tipo` `capitan`), no el dibujo | `roguelike/rivales.js`; se llama desde `ponEntrenadores` en `roguelike/gimnasios.js`. Equipos del juego base: `TEMAS` en `herramientas/generar-base.mjs` | |
| Qué salvajes salen según la fuerza de tu pareja: fases, topes y daño máximo | `roguelike/equilibrio.js` (`fase`, `fuerza`, `amenaza`, `encuentro`); se usa en `salvajes` de `roguelike/mazmorra.js`. Ensayo: `node pruebas/balance.mjs [mods/mi_mod]` | |
| Poder salir de una sala de hierba sin combatir | `piso.captura.opcional` en `roguelike/partida.json`. Con `true`, las criaturas cambian al salir (`renueva` en `roguelike/mazmorra.js`) | |
| Mejoras de cofre, las que se eligen entre tres | `roguelike/cofres.js`. Lo que dura toda la partida va en `run.bonus` | |
| Evoluciones de las 251 primeras del juego base: en qué y a qué nivel / qué pasa al evolucionar | `evoluciona` y `evoluciones` en `herramientas/base-151.json` y `base-251.json`, y después `node herramientas/generar-base.mjs` / `evoluciona` y `alcanza` en `roguelike/crecer.js` | |
| Elegir entre varias evoluciones | `ramas` en `criaturas/progreso.js`; pantalla, `rama` en `interfaz/ui.js` | |
| Dibujo de un entrenador o de un líder | `entrenadores/sprites/<id>.png` y `<id>_accion.png`; un mod, `entrenadores/<id>.png` | código |
| Cómo ilumina el juego a las personas (sin trama, con menos tinte y sin resplandor encima) | `per` y `halo` en `LIGHT`, en `render/gfx.js`; sus identificadores, 251 a 254, en `criaturas/actor.js` | |
| Salas con varios entrenadores: cuántas, cuántos, cuánto lleva cada uno | `grupos` en `roguelike/gimnasios.json`; `rivales_grupo` y `eligeRival` en `roguelike/gimnasios.js` | |
| Con qué suerte sale algo raro en la hierba | `salvajes` en `roguelike/gimnasios.json` | |
| Escenas de premio: ceniza que se gana al vencer, experiencia, subida de nivel y captura / sus sonidos | `interfaz/festejos.js` y `.css`; de dónde sale cada cantidad, `cobra` en `nucleo/game.js`; el brillo en la sala, `brillaNivel` en `roguelike/crecer.js` / `audio/premios.js` | |
| Final de la partida: animación de muerte y recuento de lo ganado / qué barras salen | `interfaz/caida.js` (`escenaMuerte`, `escenaBotin`) y `.css`; se llaman desde `over` en `nucleo/game.js`; la caída del personaje, `cae` en `render/models.js`; sonidos, `audio/premios.js` / `roguelike/metas.js` | |
| Escena de abrir un cofre: colores por clase, luces, rayos y ruleta / cartas que giran al elegir reliquia, mecha o mejora de cofre | `interfaz/cofre.js` (`escenaCofre`, `repartoCartas`) y `.css`; se reparte y se llama en `openChest` de `nucleo/game.js`; sonidos, `audio/premios.js` | |
| Cartas de elegir una entre varias: inclinación con el ratón, reflejos, marco en píxeles, qué pasa al elegir | `interfaz/cartas.js` (`GRADOS`, cuánto se inclinan; `ilumina`, los reflejos) y `.css`. Se ponen solas en toda ventana de `ui.modal` con botones `.card` dentro de `.cards`; el color sale de `--c` | |
| Escena de la medalla y ruleta de la hierba alta | `interfaz/escenas.js`, `interfaz/escenas.css` | |
| Mundos: nombre, historia, desenlace, nombres de las salas y de las plantas, inscripciones | `roguelike/mundos.json`. Un mod los cambia con `worlds` en `game.json`. Se cuentan en `cuentaMundo`, `cuentaFinal` y `monta_voz` (`roguelike/encuentros.js`); se releen en el Diario del Umbrario (`diario` en `interfaz/menu.js`) | código |
| Casas, muebles y objetos de decoración: dibujo / cuáles salen en cada ambiente | `escenario/muebles.js` (los demás y las figuras de los encuentros, en `adornos.js`): `PARED`, apoyados en un muro; `SUELO`, sueltos, con `n` (cuántos) y `choca` (si estorba) / `adornos` en su estilo. Cada sala saca unos cuantos al azar (`adorna` en `adornos.js`); `escenario/paso.js` impide que corten el camino | |
| Vida fuera del mapa: criaturas que vuelan por el fondo, islotes habitados. Cada cuánto, cuántos y lo más que puede medir quien vuela (`TALLA`) | Los ajustes del principio de `escenario/fauna.js` | |
| Profesor que te recibe en la primera sala: qué dice, cuándo y cómo se llama su sala / nombre y dibujo / reglas | `guia` en `roguelike/mundos.json` / `profesor` en `entrenadores/fichas.json` y `entrenadores/sprites/profesor*.png` / `roguelike/guia.js`; la caja de diálogo, `interfaz/dialogo.js` | |
| Ambiente de la primera sala de una planta; que sus dos ambientes salgan en orden | `temaInicio` y `enOrden` en `roguelike/plantas.json` | código |
| Objetivo de la planta (la medalla que te falta), arriba a la izquierda | `objetivo` en `roguelike/guia.js`; se pinta en `hud` de `interfaz/ui.js` | |
| Encuentros: textos, precios y premios | `roguelike/encuentros.json`; qué hace cada premio, `recibe` en `roguelike/encuentros.js` | |
| Criaturas marcadas, lazos del equipo | `roguelike/marcas.json`, `roguelike/lazos.json`. Reglas: `roguelike/lances.js` | |
| Augurios entre plantas y sombras (dificultad tras terminar) | `roguelike/riesgos.json`. Un efecto nuevo se consulta con `riesgo(clave)` | |
| Hoguera: descansar, entrenar, aprender | `hoguera` en `roguelike/encuentros.js` | |
| Presentación del jefe y salida del tanque | `presentaJefe` en `roguelike/encuentros.js` | |
| Noveno, el jefe del laboratorio (número 150) | Ficha: `herramientas/base-151.json`. Dibujo: `criaturas/sprites/150.gif` y `150_accion.gif` | |
| Cuántas criaturas de más lleva un entrenador según la cercanía al jefe | `enemigos`, en `roguelike/partida.json`; la cuenta, `refuerzo` en `roguelike/mazmorra.js` | |
| Cuánto se endurecen los rivales en cada planta, el alivio de la primera, lo que se crecen con el árbol de talentos y desde cuál va completo el de élite | `enemigos.crece`, `enemigos.primera`, `enemigos.veterania` y `enemigos.eliteDesde`, en `roguelike/partida.json`; la cuenta, `durezaEn` en `roguelike/equilibrio.js`, y se usa con `dureza()` (vida) y `brio()` (ataque) de `roguelike/mazmorra.js`. La base lleva los suyos en `rival_growth` de `paquetes/umbral/game.json` | |
| Objetos clave, los que llevas siempre: moverte por el mapa y abrir mecánicas de combate. Los dan los líderes la primera vez, y algunas misiones | `roguelike/dones.json`; cuál da cada líder, `don` en `gimnasios.json`; cuál da una misión, `premio.don` en `misiones.json`; se consultan con `don(efecto)` de `nucleo/game.js`. Los tuyos, en `meta.dones`. En el menú, `interfaz/claves-ui.js` | |
| Mecánicas de combate de los objetos clave (cénit, fulgor y coloso): cuánto suben, cuánto duran, qué se lee | `roguelike/claves.json`. Reglas: `motor/despertar.js` (qué cambia en la criatura y cómo vuelve) y `roguelike/claves.js` (cuáles puedes usar). Animación, `despierta` en `combate/battle.js`; botones, `openCommands` en `interfaz/ui.js` | |
| Bazar del Refugio: discos, piedras y cristales que se compran para siempre con la ceniza guardada | `roguelike/bazar.json`. Reglas: `roguelike/bazar.js`; pantalla, `refugio/bazar.js` y `.css`. Lo comprado, en `meta.piezas` y `meta.discos` | |
| Movimientos de serie, los que una familia lleva puestos al entrar en el equipo / cambiar movimientos, naturaleza y habilidad dentro de la partida | `serie`, `deSerie`, `sabe` y `cambiaAtaque` en `criaturas/progreso.js`; se eligen en el Umbrario del Refugio (`interfaz/umbrario.js`) / `ajustaCriatura` en `roguelike/crecer.js`, páginas Movimientos y Rasgos de `interfaz/equipo-ui.js` | |
| Barreras de los atajos: rocas, zarzas, sello, cerradura, reja | Dónde salen: `roguelike/pisos.js` y `barreras` de cada planta. Qué las abre y qué cuesta: `puedeAbrir` en `roguelike/farol.js`; las zarzas, solo una criatura de tipo fuego del equipo (`quienQuema`). Las de dentro de una sala no se saltan: `Q.cerrado` en `escenario/zona.js`. Dibujo: `tapon` en `escenario/salas.js`. Golpearlas: `golpear` en `escenario/piso-vivo.js` | |
| Mechas (poderes de la partida): cuáles, cuánto hacen | `roguelike/poderes.json`. Reglas: `roguelike/mechas.js`. Un efecto nuevo se consulta con `mecha(efecto)`, de `roguelike/farol.js` | |
| Salas secretas, las de detrás de un muro hueco: qué esconden (enfermera, cofre, objeto, revivir, objeto de equipar, provisiones, altar o trato), con qué peso y qué dice la enfermera | `piso.secreta` en `roguelike/partida.json`. Nombre y dibujo de la enfermera: `enfermera` en `entrenadores/fichas.json` y `herramientas/vecinos.py`. Cómo se pone y se recoge cada cosa: `roguelike/secretas.js` | |
| Cofres, secretos, llaves, precios | `piso`, en `roguelike/partida.json`. `cofres.*.pieza`, probabilidad de que guarde una piedra o un cristal del Bazar (`piezasUtiles` y `hallaPieza` en `roguelike/bazar.js`); `tienda.revivirSube`, lo que se encarece cada objeto de revivir. Qué pasa al usarlos: `cofre`, `ara` y `monta_*` en `roguelike/mazmorra.js` | |
| Misiones secundarias: gente que las da, qué dice, qué pide y qué desbloquea / añadir una | `roguelike/misiones.json` (la `nota` explica los campos). Una misión nueva solo necesita su fila, si usa sucesos y premios que ya existen | |
| Cómo se cuentan y cuándo se ofrecen / las escenas (secuestro, ataque, dar de comer, persecución, duelo) y dónde salen / sus piezas (jaula, olla, charca) | `roguelike/misiones.js` (pruebas en `pruebas/misiones.test.js`) / `ESCENAS` y `ponVecinos` en `roguelike/vecinos.js` / `escenario/utileria.js` | |
| Que algo nuevo cuente para las misiones / que haga algo un premio nuevo | `this.suceso('nombre', { datos })` donde pase / `this.favor('efecto')` donde se use. Los que empiezan por `mecha:` o `entrena:` se suman solos | |
| Gente que cambia una de tus criaturas por otra al azar de fuerza parecida: en qué gimnasios sale, cuánto se puede apartar la fuerza, qué dice | `roguelike/trueques.json` (la `nota` explica los campos). Cómo se elige la que toca: `roguelike/trueques.js` (pruebas en `pruebas/trueques.test.js`); dónde espera y la escena, `roguelike/cambistas.js`; pantallas, `interfaz/trueque-ui.js` y `trueque.css` | |
| Botón de misiones debajo del minimapa y su lista | `BotonMisiones` en `interfaz/misiones-ui.js`; `#mismi` en `misiones.css` | |
| Diario de misiones, hoja del encargo, avisos y premio | `interfaz/misiones-ui.js` y `misiones.css`; sección `misiones` de `interfaz/menu.js` | |
| Dibujo de los vecinos y del profesor | `herramientas/vecinos.py`, con una función por persona, que escribe `entrenadores/sprites/vecino_*.png` y `profesor*.png`. Para rehacer solo a uno: `python3 herramientas/vecinos.py entrenadores/sprites pescador`. Cómo se pinta (curvas, sombras, contorno y paleta): `herramientas/pincel.py` | |
| Lo que da un entrenador al vencerle: subidas de nivel, bolas, llaves o el mapa. Cuáles, con qué peso (normal y élite) y cuántas cartas salen | `piso.premios` en `roguelike/partida.json`. Reglas: `roguelike/premios.js`; cartas, `premios` en `interfaz/ui.js`. Las reliquias y las mechas no salen de entrenadores | |
| Vasijas, cajas y barriles que se rompen: cuántos hay por sala y qué sueltan / dónde se ponen / dibujo | `piso.vasijas` en `roguelike/partida.json` / `llenaVasijas` y `sitios` en `roguelike/vasijas.js` (una sala que no los quiera pone `room.sinVasijas = true`) / `escenario/rompibles.js` | |
| Guardar la partida y continuar | `guardaPartida`, `aMedias` y `continuar` en `roguelike/farol.js`. Se guarda al llegar a cada planta, con el `id` de la planta. Si cambia la lista de plantas, `reubica` en `roguelike/lideres.js` recoloca lo guardado | |
| Empezar en otro mundo desde el Refugio | los talentos con `mundo` en `roguelike/talentos.json`, `bajada` en `partida.json` y `leave` en `refugio/hub.js` | |
| «Buscar actualizaciones» y el marco aislado de la web pública | `herramientas/web/` (léelo en su `LEEME.md`). Se instala a mano en el servidor: cambiarlo aquí no cambia la web. El botón del título, `act` en `nucleo/game.js`, sale siempre y abre `panelActualizaciones` de `interfaz/historial.js`; el de buscar una versión nueva, dentro, solo sale en la web | |
| **Historial de actualizaciones: cada cambio que suba a `main` lleva aquí su entrada** | `interfaz/historial/entradas.json` (su `nota` explica cada campo y cada tipo de bloque) y las fotos, en `interfaz/historial/fotos/`. Cómo se añade: `COLABORAR.md`, «Contarlo en el historial». Pantalla: `interfaz/historial.js` y `.css`. Prueba: `pruebas/historial.test.js` | código |
| Título, historia de la primera vez, entrada animada | `title`, `historia` y `adentro` en `nucleo/game.js`; `interfaz/partida.css` | |
| Ajustes: sacudidas, salir y abandonar. En el Refugio los abre el botón «Menú» | `ajustes` en `interfaz/ui.js` y en `nucleo/game.js`; salir desde el Refugio, `alTitulo` en `refugio/hub.js` | |
| Volumen: las barras y el panel del botón «Sonido» | `interfaz/volumen.js`; estilos en `interfaz/partida.css` | `audio/umbral-audio.js` |
| Escena de primera vez vista; pantalla de bajada entre plantas | `primera` y `bajada` en `interfaz/ui.js`, `interfaz/partida.css` | |
| Puertas y paso de una sala a otra | `escenario/piso-vivo.js` | |
| Cuántos combates de entrenador y cuántas zonas con salvajes hay por planta | `piso.ritmo` en `roguelike/partida.json`: `entrenadores` (0 a 3 salas obligatorias) y `zonasConHierba`. Dónde se colocan: `conPeleas` en `roguelike/pisos.js` | |
| Cómo se generan los pisos | `roguelike/pisos.js` | escenario |
| Formas de sala dibujadas a mano | `roguelike/plantillas.js` | |
| Zonas (las salas grandes con trampas, alturas y puzles): los mapas, letra a letra | `roguelike/zonas-mapas.js`; la leyenda está al principio. Después, `node --test pruebas/zonas.test.js`, que comprueba que se pueden resolver | código |
| Reglas del terreno de una zona: alturas, qué se alcanza con cada habilidad | `roguelike/terreno.js` | escenario |
| Cómo se dibuja y se mueve cada pieza de una zona: plataformas, fuego, pinchos, bloques, agua | `escenario/zona.js` | `salas.js` |
| Qué hace cada pieza: palanca, pebeteros, bloques, escaleras, gancho, pesca. Rivales dormidos: qué oyen | `roguelike/zona.js`; números, `piso.zona` en `partida.json` | |
| Puestos (salas de entrenador que se cruzan peleando, dando un rodeo o con un atajo): los mapas, hacia dónde mira cada uno y qué habilidad las salta (`paso`) | `roguelike/puestos-mapas.js`; la leyenda está al principio. Cuántas salen, `piso.ritmo.puestos` en `partida.json`. Después, `node --test pruebas/puestos.test.js`, que comprueba que cada sala cumple su `paso` | código |
| Entrenadores que te ven en línea recta: alcance, cada cuánto se giran, qué les tapa la vista, cómo se te acercan | Números: `piso.zona.vista` en `partida.json`. Idioma de las miradas y qué las corta: `roguelike/miradas.js`. En la partida: `roguelike/vigias.js`. La franja del suelo: `franjaVista` en `escenario/zona.js` | |
| Corazones del personaje, esquiva, caídas, ir despacio | `roguelike/heroe.js`; números, `piso.heroe` en `partida.json` | |
| Guardián que pelea el personaje solo | `roguelike/guardian.js`; números, `piso.guardian` en `partida.json` | |
| Guarida de los bandidos y la criatura enjaulada | `roguelike/guarida.js`; números, `piso.guarida` en `partida.json` | |
| Qué pasa en cada sala: tienda, hoguera, tesoro, jefe | `roguelike/mazmorra.js` | |
| Dificultad y precios de la tienda | `roguelike/partida.json` | |
| Discos de movimiento, los que se compran en el Bazar y se quedan para siempre: precio, nivel que piden y cuántos salen además en las tiendas de la partida (`enTienda`) | `roguelike/discos.json`. Reglas: `roguelike/discos.js` (cuáles hay se calcula del catálogo o del mod; los comprados, en `meta.discos`). Puesto en la tienda, `monta_tienda` en `roguelike/mazmorra.js`; pantallas, `interfaz/discos-ui.js` | |
| Reliquias; ceniza que da cada cosa; reliquias que abre el talento Vitrina | `roguelike/mejoras.json` | |
| Árbol de habilidades de la Fragua (talentos): cuáles, dónde se dibujan, qué abre cada una, cuánto dan y cuánto cuestan | `roguelike/talentos.json` (su `nota` explica cada campo). Reglas: `roguelike/talentos.js`; pantalla, `refugio/talentos.js` y `refugio/arbol.css`; el dibujo, dónde cae cada una (`sitios`) y las luces de aprender una, `refugio/arbol.js`. Un efecto se consulta con `talento(efecto)`; si ya lo tiene una mejora de entrenador, se suma solo en `entrena(efecto)`. Las que actúan en combate son `pasivas`, con los mismos ganchos que las habilidades: `motor/habilidades.js` | |
| Criaturas iniciales: cuáles y en qué mundo se abren | `starters` y `later_starters` en `game.json` (base, desde `herramientas/generar-base.mjs`). Reglas: `roguelike/iniciales.js`; se eligen en el laboratorio al empezar cada partida: `roguelike/eleccion.js`, con las cartas de `inicial` en `interfaz/ui.js`; aviso al abrirse, `estrenaIniciales` en `roguelike/encuentros.js` | |
| Lo que se elige al empezar, dentro de la primera sala | `eligeSalida` en `roguelike/mazmorra.js`; cuánto toca, `salida` en `newRun` de `nucleo/game.js` | |
| Conseguir a la segunda criatura en la primera sala | `segunda` en `roguelike/mazmorra.js` (cuándo), `interfaz/ui.js` (pantalla) y `fight` en `nucleo/game.js` (siempre acaba contigo) | |
| Qué pasa con una criatura debilitada: ninguna cura la levanta, solo los objetos con `revive` | `roguelike/caidas.js` (`caidas`, `levanta`, `objetoRevivir`; quién vuelve si cae todo el equipo, `reponVivas`). Los objetos, `revive` en `paquetes/umbral/items.json`; en la tienda siempre hay uno (`monta_tienda` en `roguelike/mazmorra.js`) | |
| Objetos de la mochila y equipables: qué hacen, precio, dónde salen | `paquetes/umbral/items.json`; un efecto nuevo, en `roguelike/objetos.js` (usar) o `motor/habilidades.js` (llevar puesto) | |
| Rareza de los objetos para equipar: con qué probabilidad sale cada una, cuántas veces toca equipable en cofres, tiendas, entrenadores y vasijas, su color | `roguelike/objetos.json` (`rarezas`, `equipables`). La rareza de cada uno, `rarity` en `items.json`; el sorteo, `sorteaObjeto` en `roguelike/objetos.js` | |
| Objetos que hacen cambiar de criatura en combate | `switch` en `held` (`items.json`); quién puede salir, `hayBanca` y `relevo` en `combate/battle.js` | |
| Naturalezas | `paquetes/umbral/natures.json` | |
| Entrenadores: frases y nombre / dificultad | `entrenadores/fichas.json` / `entrenadores/equipos.json` | |
| Placas, órdenes de combate, avisos | `interfaz/ui.js` (`refresh`, `openCommands`, `verEquipo`), `interfaz/combate.css` | |
| Cómo baja la barra de vida al recibir un golpe, y cómo se vacía en rojo al caer | `vida` y `barra` en `interfaz/ui.js`; `.plate.cae` y `.seco` en `interfaz/combate.css`; cuánto se espera antes de que desaparezca, `baja` y `ko` en `combate/battle.js` | motor |
| Ficha de una criatura en combate: estados, subidas, datos ocultos con «?», tu versión mejorada | `interfaz/combate-ui.js` | motor |
| Pausa con zoom y rótulo antes de cada ataque | `presenta` en `combate/battle.js`; duración y zoom, en `combate/ajustes.json` | |
| PP: gastar, devolver, descansar | `daPP`, `quitaPP` y `descansa` en `motor/motor.js`. Se recuperan al llegar a una planta y al descansar en la hoguera | |
| Clases de entrenador: cuáles, qué da cada nivel, cuántas se combinan (`maxClases`) y cuántas se ofrecen | `roguelike/entrenador.json` (su `nota` explica cada campo). Reglas: `roguelike/lecciones.js` (`revisaClases` dice qué está mal escrito); en la partida, `roguelike/entrenador.js`. Pruebas: `pruebas/clases.test.js` | |
| Qué hace un nivel de clase en combate | Un efecto lleva `hook` (los mismos ganchos que las habilidades, `motor/habilidades.js`) o `rule` (reglas solo de clases, `REGLAS` en `motor/clases.js`). Una regla nueva se añade ahí y se usa en `motor/motor.js` | |
| Qué salas se saben y cuáles salen con «?»; puerta que se cierra al entrar | `sabe` y `planoEntero` en `nucleo/game.js`; `escenario/piso-vivo.js`; `cierraPaso` en `roguelike/mazmorra.js` | |
| Récords del Refugio: las diez mejores partidas | `roguelike/records.js` (reglas), `refugio/records.js` (pantalla) | |
| Rarezas (los secretos escondidos): cuáles hay, pistas y textos / cuándo saltan y qué enseñan. **Destripan el juego: no se lo cuentes a quien quiera descubrirlos** | `roguelike/rarezas.js` / `interfaz/rarezas.js` y `.css` (`pasaRarezas`, al final de cada `step` de `nucleo/game.js`); la lista de encontradas sale en `refugio/records.js` | |
| Misión secreta de los ocho gimnasios. **Destripa el juego: no la cuentes a quien quiera descubrirla** | Reglas, textos y pasivas: `roguelike/origen.js`. Números (plantas, salas, combate, premio): `piso.origen` en `roguelike/partida.json`. Rangos de la máquina: `piso.origen.premio.rangos`. Cuáles son legendarias: `piso.legendarios`; cuándo están desbloqueadas: `legendarioAbierto` en `roguelike/camara.js`. En la partida: `roguelike/camara.js` (la llama `fight` en `nucleo/game.js` al ganar o perder). Muro agrietado y sus cuatro salas: `escenario/camara.js`. Máquina de cápsulas: `interfaz/capsulas.js` y `.css`. Para verla sin buscarla: el truco «Ir a la sala sin nombre» (`roguelike/trucos.js`) | roguelike |
| Las tres salas secretas de las aves (hielo, interruptores, cráter). **También destripa el juego** | Reglas, planos, textos y pasivas: `roguelike/aves.js`. Números (desde qué planta, qué criatura, tipos que prefiere la máquina, premio en orden): `piso.aves` en `roguelike/partida.json`. Los planos (tres por sala: `HIELO`, `RAYO.planos` y `FUEGO.planos`) los comprueba la prueba: si cambias uno, tiene que seguir teniendo salida. El combate: cuánto se mide el ave contra tu equipo, `piso.aves.combate` (`ganas`: qué parte de las veces se gana, y cuánto sube con las mejoras). `mide` de `aves.js` da el punto de partida y `roguelike/ensayo.js` lo afina jugando el combate muchas veces antes de empezar; el ave, `equipoAve` de `santuarios.js`; si pierdes, `caeOrigen` de `camara.js`. Lo que pasa en cada sala y al resolverla: `roguelike/santuarios.js`. Las salas y sus piezas: `escenario/santuarios.js`; sus colores, `escarcha`, `sotano` y `crater` en `escenario/estilos/ruinas.json`. Las grietas (`piso.grietas`) y la máquina (`maquina`): `roguelike/camara.js` | `pruebas/aves.test.js` |
| Legendarias en la hierba | Probabilidad: `piso.legendarios.salvaje` en `roguelike/partida.json`. Cuáles pueden salir: `legendariasAbiertas` en `roguelike/camara.js`. Hueco que ocupan: `legendaria` en `roguelike/equilibrio.js` | `pruebas/aves.test.js` |
| Nombre del personaje y de lo que capturas: qué letras valen y cuántas / cuándo se piden / pantalla | `roguelike/nombres.js` / `pideNombres` (la llama `leave` en `refugio/hub.js`) y `bautiza` en `nucleo/game.js` / `nombra` en `interfaz/ui.js` | |
| Modo trucos: cuáles hay y qué hacen / panel y botón «···», siempre visible mientras se desarrolla | `roguelike/trucos.js`; en el motor, `truco(c, id)`; ganar de golpe, `remata` en `combate/battle.js` / `interfaz/trucos-ui.js`, `interfaz/partida.css` | |
| Editor de fichas | `editor/editor.js` y `fichas.css`; cómo se abre en el juego, `editor/en-juego.js`; dónde guarda, `editor/guardar.js` (lo del juego base va a un mod); lo que puede escribir, `servidor.ps1` | |
| Menú: el cuaderno, sus secciones, teclas, mapa y mejoras | `interfaz/menu.js`, `interfaz/menu.css`; dibujos y fondos en `interfaz/menu-arte.js` | |
| Umbrario: lista, buscador, filtros y ficha de especie con sus caramelos | `interfaz/umbrario.js`, `interfaz/ficha-ui.css` | |
| Arrastrar en Equipo para cambiar el orden | `interfaz/arrastre.js`; el cambio, `cambia` en `interfaz/menu.js` | |
| Pantallas de equipo y mochila | `interfaz/equipo-ui.js`, `interfaz/ficha-ui.css`; qué hace usar o equipar, `usar` y `equipa` en `interfaz/menu.js` | |
| Piezas que comparten las fichas: cabecera, pestañas, hexágono, fila y detalle de un movimiento, qué hace dicho con palabras (`efectos`) | `interfaz/ficha-ui.js`, `interfaz/ficha-ui.css` | |
| Globo que explica los iconos de arriba (mejoras, lazos, bolas, ceniza) con el ratón o al tocarlos | `glo`, `globo` y `hud` en `interfaz/ui.js`; `.glb` en `interfaz/style.css` | |
| Lo que se lee de la eficacia al elegir a quién se ataca (el daño no se adelanta en ningún sitio) | `eficacia` en `interfaz/ficha-ui.js`; `pideBlanco` en `interfaz/ui.js` | motor |
| Detalle de un movimiento al pasar el ratón en combate; elegir cuál olvida | `masDetalle` y `aprender` en `interfaz/combate-ui.js`; `despliega` en `interfaz/ui.js` | motor |
| Minimapa; iconos | `interfaz/minimapa.js` y `.css`; `interfaz/icons.js` | |
| Entrenadores jugables: pasivas y desbloqueos permanentes | `roguelike/personajes.js`; selección `refugio/hub.js`, modelos `refugio/skins.js` y `refugio/portadores.js`, rasgos especiales `roguelike/rasgos.js`. El personaje y el aspecto se guardan en la run. | |
| Presala: uno o dos jugadores, espejo, fragua | `refugio/hub.js`, `refugio/hub.css` | |
| Decorado de la presala; skins del personaje | `refugio/sala.js`; `refugio/skins.js` | |
| Enciclopedia: la lista de todo lo que hay (mejoras, objetos, misiones, movimientos, criaturas…), lo tengas o no. Se abre en el Refugio (tecla L), en el título y en Ajustes | Qué secciones hay y qué se cuenta de cada cosa, `contenido/enciclopedia.js`; pantalla, `interfaz/enciclopedia.js` y `.css`. Una fila nueva en un JSON sale sola; un sistema nuevo necesita su sección (lo avisa `pruebas/enciclopedia.test.js`) | |
| Expositores de la presala: medallas, objetos clave y puesto del Bazar | `refugio/vitrinas.js` (muebles) y `refugio/vitrina.js` (pantalla) | |
| Modo de dos jugadores | Se activa en `refugio/hub.js` (`ponDos`). De quién es cada bicho: `c.j` (0 o 1), con `suyas`, `cupo` y `ordena` en `nucleo/game.js`. Colores y etiqueta: `deQuien` en `interfaz/ui.js`. Cuántos bichos: `equipoMax` y `equipoPorJugador` en `combate/ajustes.json` | motor |
| Qué sonido suena con cada cosa | `audio/audio.js` | `audio/umbral-audio.js` (6 MB, no abrir) |
| Movimiento, controles, arranque, partida nueva | `nucleo/game.js` | |
| Luz, píxeles, bloom / partículas / la protagonista | `render/gfx.js` / `render/fx.js` / `render/models.js` | |

Otros: `nucleo/datos.js` carga el catálogo activo y lo junta con los demás JSON en `game.D`; `nucleo/util.js` son utilidades; `render/sculpt.js` esculpe las mallas; `vendor/` es Three.js (no abrir).

## Base, mods y quién lleva qué
**El juego base solo lleva contenido genérico o propio.** Ningún archivo del repositorio contiene nombres, textos o imágenes de otras marcas.
- `paquetes/umbral/`: 1025 criaturas `bicho_001`… y 326 formas alternativas `bicho_10001`… escritas por `herramientas/generar-base.mjs` (las 151 primeras, desde `herramientas/base-151.json`), con movimientos, habilidades, objetos y naturalezas propios. No se editan a mano. Los `id` no se cambian: las partidas guardadas dependen de ellos.
- `mods/`: los de cada uno. Git la ignora. **Al actualizar la carpeta de alguien, `mods/` no se toca nunca.** Marc lleva sus criaturas en su mod; Claude lleva la lógica. Si un cambio pide otro formato, se convierte su mod tal como está allí, con copia antes, y se le dice.
- `mods-ejemplo/`: las 38 criaturas originales de Umbral, una plantilla vacía y `plantilla/`, con todo lo que se puede cambiar. Esta última la escribe `node herramientas/plantilla-mod.mjs`: **pásalo cada vez que cambies un JSON del juego** (una prueba avisa si se queda atrás).
- Todo dato nuevo tiene que poder cambiarlo un mod: ponlo en un JSON con `lista` de filas con `id`, y añádelo a `SISTEMAS` en `contenido/sistemas.js`. El código no lleva listas ni textos de contenido, y no decide nada leyendo `textContent`: un glosario cambia lo que se ve.
- Antes de subir nada, comprueba que no va contenido ajeno.

Reglas de los datos (el detalle, en `MODS.md`):
- `learnsets.json`: `level_up` se aprende dentro de la partida; `species_unlock` se compra fuera con caramelos (`points`); `learnable` solo se aprende con su disco (`roguelike/discos.js`). Cada criatura aprende sola cuatro movimientos, dos a nivel 1.
- Toda la familia comparte caramelos, IV, desafíos y dones, guardados en la primera forma. Los movimientos y habilidades que se compran son los de todas sus formas: los que solo trae una evolución se abren al alcanzarla una vez. Las evoluciones no salen salvajes.
- Si cambias un archivo de `paquetes/` desde un programa, escríbelo con `escribeArchivo` de `contenido/esquema.js`. Después, `npm test`.
- `herramientas/revisa-mod.mjs` revisa un mod sin abrir el juego. `herramientas/paquete-a-mod.mjs` convierte un catálogo entero en mod.
- `herramientas/portatil.py` junta el juego y los mods de `mods/` en un solo HTML que se abre con doble clic (Python 3 y esbuild). Con `--sin-mods`, solo el juego base. Si lleva mods, no se sube a ningún sitio.

## Sprites
Van en el mod, en `sprites/17.gif` para el número 17, sin ceros delante: un GIF con fondo transparente, mirando a la izquierda, recortado al cuerpo. Los nuevos, de unos 40 píxeles de lado y 16 colores. Vale cualquier número de fotogramas y se respeta la duración de cada uno.
- Las medidas salen del GIF. `sprites/17.json` las corrige con `pies` (línea del suelo), `alto`, `ancho`, `cara` (centro del retrato), `escala`, y `aura` es el color de su luz.
- Sin archivo, o roto: sale la silueta de `criaturas/sprites/0.gif`.
- `17_accion.gif` (fotogramas 0-1 cargan, 2-3 reciben daño) es opcional.

## Estilos y plantas
Un estilo nuevo es una copia de `escenario/estilos/ruinas.json` con otro nombre (`ruinas` no se quita: lo usa el Refugio): `salas` son los ambientes que se reparten por la planta y `jefe` el de la sala final. Se pone en una planta con `"estilo"` en `roguelike/plantas.json`. Al vencer al jefe se baja a la siguiente; la última termina la partida.

## Probar
En Windows, doble clic en `JUGAR.bat`; el editor de fichas se abre desde el título o el Umbrario del Refugio, y también con `EDITOR.bat`. Los catálogos, con `CATALOGOS.bat`. En otro sistema, `python3 -m http.server` en esta carpeta. Abrir `index.html` directamente no funciona. Con `python3` no se leen las carpetas de `mods/`, solo los `.zip` importados desde el título. Marc prueba el juego: sin partidas automáticas ni simulaciones, basta con ver que carga. Al tocar `motor/`, `contenido/` o `paquetes/`, pasa `npm test` (Node 20 o más, unos segundos). `pruebas/legado/` es el motor y los datos de antes: sirve para comprobar que el combate da lo mismo y no se toca.
