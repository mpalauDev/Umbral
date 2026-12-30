# Añadir una región

Guía para la tercera región y las que vengan. Todo lo que dice cuál es cada una está en datos: el mapa del capitán, el Hardcore, la herencia, el Salón de la Fama, los estandartes y los premios por completarlas seguidas la tienen en cuenta solos.

Una región es **un tramo de plantas seguidas** de `roguelike/plantas.json`. Se juega como una partida aparte.

## Los pasos
1. **Criaturas.** Los datos de la 152 a la 251 están en `herramientas/base-251.json`; para otra tanda, añade otro archivo igual y léelo desde `herramientas/generar-base.mjs`. Después, `node herramientas/generar-base.mjs`. No cambies los `id`: hasta la 1025 ya existen como genéricas. Nombres y movimientos, siempre propios.
2. **Ambientes.** Un archivo en `escenario/estilos/`, con un ambiente por planta. El modelo es `akari.json`. Los muebles nuevos, en `escenario/adornos.js` o en uno aparte, como `oriental.js`.
3. **Historia.** Un mundo más en `roguelike/mundos.json`: quién recibe, qué dice, nombres de salas y desenlace.
4. **Plantas.** En `roguelike/plantas.json`, detrás de las que hay. Cada una con su `mundo`, `estilo`, `temas` y `numeros` (de qué criatura a cuál). La primera lleva `guia`, y la última, `fin` y `cierre`.
5. **Gente.** Ficha en `entrenadores/fichas.json`, equipo en `entrenadores/equipos.json` con `"region": "region_3"`, y dibujo 2D en `entrenadores/sprites/`. `herramientas/gente-akari.mjs` enseña cómo se dibujan. Los rivales son siempre dibujos en 2D.
6. **Líderes.** En `roguelike/gimnasios.json`, con `region`, `planta`, `tipo`, `medalla` y `don` (el objeto clave, en `dones.json`). El de la última planta es el jefe final. Los iconos se reparten solos.
7. **Encuentros.** En `roguelike/encuentros.json`, con `region`. Con `fase` solo salen en ese momento del día.
8. **La región.** En `roguelike/regiones.json`, a la que ya está con `misterio`: quita `misterio` y pon `nombre`, `texto`, `color`, `desde`, `hasta` e `iniciales`. Si allí pasa el tiempo, `"ciclo": true`. `tras` dice cuál la abre y ya está puesto. No cambies el `id`.
9. **Premios de Hardcore.** Un entrenador en `roguelike/personajes.js` (`duro:region_3`) y un aspecto en `refugio/vencedores.js` (`dura: 'region_3'`), con su modelo.
10. **Lugares especiales**, si los hay. Las reglas, en un archivo sin gráficos con su prueba, como `roguelike/lugares.js`; lo que se hace, como `roguelike/parajes.js`; el dibujo, como `escenario/parajes.js`; los números, en `piso` de `partida.json`.
11. **Lo de siempre.** `node herramientas/plantilla-mod.mjs`, `npm test`, `MAPA.md`, `NOVEDADES.txt` y el historial.

## Lo que hay que respetar
- Los `id` de regiones, plantas, líderes y criaturas no se cambian: las partidas guardadas dependen de ellos.
- Lo que solo es de una región lleva `region`. Sin ese campo se entiende que es de la primera.
- No escribas en el código qué región es. Pregúntalo: `regionEn`, `siguiente`, `abierta`, `hardcoreAbierto`, en `roguelike/regiones.js`.
- Lo que se guarda está en `meta.regiones`, con su versión en `v`. Si cambia de forma, sube `VERSION` en `regiones.js` y conviértelo en `migra`. Hay pruebas con partidas antiguas en `pruebas/regiones.test.js`.
- Un lugar con puzle tiene que poder resolverse siempre. Pruébalo con muchas semillas, como en `pruebas/lugares.test.js`.
- Nada solo con ratón: teclado, dedo y mando llegan a todo.

## Cómo probarla sin jugar veinte horas
Dentro de una partida, el botón «···» abre los trucos: ver el mapa entero, ganar el combate en curso e ir a los lugares especiales. Un truco nuevo se añade en `roguelike/trucos.js`. Con trucos no se entra en el Salón de la Fama.
