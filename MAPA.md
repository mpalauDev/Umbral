# Mapa del juego: qué tocar para cada cosa
Lee esto antes de abrir código. Cada parte es una carpeta con su código, sus datos y su CSS. Abre solo la carpeta que toque.
Los archivos tienen líneas muy largas: busca con `grep -n` y recorta con `cut -c1-300` antes de leer uno entero.

| Si Marc pide cambiar... | Toca | No hace falta abrir |
|---|---|---|
| Vida, tipos, ataques o texto de un bicho; añadir un bicho | `criaturas/bestiario.json` (una línea por bicho) | código |
| Dibujo de un bicho | `criaturas/sprites/<ID>.png` | código |
| Cómo se mueve o brilla un bicho en pantalla | `criaturas/actor.js` | combate |
| Potencia, coste, efecto o texto de un ataque | `combate/ataques.json` | `battle.js` |
| Tabla de 18 tipos | `combate/tipos.json` | |
| Carga, quemadura, IVs, naturalezas, % de captura, timer | `combate/ajustes.json` | |
| Reglas del combate, daño, IA rival | `combate/reglas.js` (sin gráficos) | `battle.js` |
| Desarrollo del combate en pantalla, cámara, captura | `combate/battle.js` | |
| Animación de un ataque | `combate/animaciones.js` | |
| Aspecto de las salas: muros, suelo, vegetación, cofres | `escenario/world.js` (temas y piezas), `escenario/salas.js` (salas y pasillos) | roguelike |
| Puertas y paso de una sala a otra | `escenario/piso-vivo.js` | |
| Cómo se generan los pisos | `roguelike/pisos.js` | escenario |
| Formas de sala dibujadas a mano | `roguelike/plantillas.js` | |
| Qué pasa en cada sala: tienda, hoguera, tesoro, jefe | `roguelike/mazmorra.js` | |
| Dificultad, precios de la tienda, jefes, primeros rivales | `roguelike/partida.json` | |
| Reliquias y mejoras permanentes | `roguelike/mejoras.json` | |
| Objetos de la mochila | `roguelike/objetos.json` | |
| Entrenadores: frases y nombre / equipos y dificultad | `entrenadores/fichas.json` / `entrenadores/equipos.json` | |
| Placas, órdenes de combate, avisos | `interfaz/ui.js`, `interfaz/style.css` | |
| Menú: mochila, mapa, equipo, mejoras, Umbrario | `interfaz/menu.js`, `interfaz/menu.css`; dibujos en `interfaz/menu-arte.js` | |
| Minimapa; iconos y colores de tipo | `interfaz/minimapa.js` y `.css`; `interfaz/icons.js` | |
| Presala: elegir starter, espejo, fragua | `refugio/hub.js`, `refugio/hub.css` | |
| Decorado de la presala; skins de la farolera | `refugio/sala.js`; `refugio/skins.js` | |
| Qué sonido suena con cada cosa | `audio/audio.js` | `audio/umbral-audio.js` (6 MB, no abrir) |
| Movimiento, controles, arranque, partida nueva | `nucleo/game.js` | |
| Luz, píxeles, bloom / partículas / la protagonista | `render/gfx.js` / `render/fx.js` / `render/models.js` | |

Otros: `nucleo/datos.js` junta los JSON en `game.D`; `nucleo/util.js` son utilidades; `render/sculpt.js` esculpe las mallas; `vendor/` es Three.js (no abrir).

## Bestiario
`criaturas/bestiario.json` es la única lista de bichos. `id` es el número; `clave` es el nombre que usa el código y las partidas guardadas, no lo cambies.
- Sprite: `criaturas/sprites/017.png` para el ID 17. Tira de 4 fotogramas en fila, mirando a la izquierda. `017_accion.png` (0-1 cargan, 2-3 reciben daño) se usa si en `sprite` pone `"accion": true`.
- `criaturas/sprites/gif/017.gif` es la misma animación para verla con doble clic. El juego no la usa.
- `sprite`: `celda` es el lado del fotograma, `pies` la línea del suelo, `alto` y `ancho` el cuerpo, `cara` el centro del retrato, `aura` el color de su luz (`luz` en los nueve primeros).
- Bicho nuevo: línea con el siguiente ID, su PNG, y sus ataques en `combate/ataques.json`. Si es jefe, también en `roguelike/partida.json`. Los IDs no se reutilizan ni se reordenan.

| ID | Nombre | Clave | Tipos | Rareza |
|---|---|---|---|---|
| 001 | Brasilla | `brasilla` | fuego | inicial |
| 002 | Candilo | `candilo` | siniestro, hada | rara |
| 003 | Torrecol | `torrecol` | roca, planta | comun |
| 004 | Cofrejo | `cofrejo` | agua, roca | comun |
| 005 | Calderana | `calderana` | veneno, fuego | comun |
| 006 | Gelmo | `gelmo` | agua, fantasma | rara |
| 007 | Borrasco | `borrasco` | electrico, agua | comun |
| 008 | Geodillo | `geodillo` | roca, hada | rara |
| 009 | Polibro | `polibro` | bicho, psiquico | rara |
| 010 | Ginkito | `ginkito` | planta | comun |
| 011 | Jabrasa | `jabrasa` | fuego, lucha | comun |
| 012 | Mantarola | `mantarola` | agua, volador | comun |
| 013 | Voltavispa | `voltavispa` | bicho, electrico | rara |
| 014 | Teterror | `teterror` | fantasma, veneno | rara |
| 015 | Rubidón | `rubidon` | roca, dragon | rara |
| 016 | Florimán | `floriman` | planta, agua | comun |
| 017 | Pandascua | `pandascua` | fuego | comun |
| 018 | Coralina | `coralina` | agua, hada | comun |
| 019 | Voltílope | `voltilope` | electrico | comun |
| 020 | Murciluna | `murciluna` | psiquico, volador | rara |
| 021 | Volcangrejo | `volcangrejo` | fuego, roca | comun |
| 022 | Nivúho | `nivuho` | hielo, volador | rara |
| 023 | Bambulín | `bambulin` | planta, lucha | comun |
| 024 | Petalis | `petalis` | bicho, hada | rara |
| 025 | Rinoro | `rinoro` | acero, tierra | rara |
| 026 | Fauceluz | `fauceluz` | agua, siniestro | rara |
| 027 | Campánima | `campanima` | fantasma, acero | rara |
| 028 | Raptrino | `raptrino` | dragon, volador | rara |
| 029 | Algodalpa | `algodalpa` | hada, normal | comun |
| 030 | Relojión | `relojion` | tierra, veneno | rara |
| 031 | Otociervo | `otociervo` | planta, normal | comun |
| 032 | Panterrayo | `panterrayo` | electrico, siniestro | rara |
| 033 | Mesatuga | `mesatuga` | tierra, roca | comun |
| 034 | Solalcón | `solalcon` | fuego, volador | rara |
| 035 | Jadragón | `jadragon` | agua, dragon | rara |
| 036 | Magmatón | `magmaton` | fuego, lucha | jefe |
| 037 | Eclipsar | `eclipsar` | hada, volador | jefe |
| 038 | Abismar | `abismar` | agua, dragon | jefe |

## Probar
En Windows, doble clic en `JUGAR.bat`. En otro sistema, `python3 -m http.server` en esta carpeta. Abrir `index.html` directamente no funciona. Marc prueba el juego: sin partidas automáticas ni simulaciones, basta con ver que carga.
