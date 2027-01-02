# Mods de Umbral

El juego trae 1025 criaturas sin dibujo propio: las 151 primeras con nombre, características y movimientos, y el resto genéricas («Bicho 152», «Bicho 153»…). Trae también 326 huecos para formas alternativas. Un **mod** les pone nombre, datos y dibujo, y puede cambiar también movimientos, objetos, entrenadores y reglas. No hace falta programar ni tocar los archivos del juego.

- [Instalar un mod](#instalar-un-mod)
- [Hacer tu primer mod](#hacer-tu-primer-mod)
- [Cambiar cualquier cosa: la plantilla](#cambiar-cualquier-cosa-la-plantilla)
- [Dibujos](#dibujos)
- [Compartir un mod](#compartir-un-mod)
- [Si algo no funciona](#si-algo-no-funciona)
- [Referencia completa](#referencia-completa), también para otro agente de IA que te ayude

## Instalar un mod
**Copiándolo:** pon la carpeta del mod, o su `.zip` sin descomprimir, dentro de la carpeta `mods` del juego. Cierra el juego y vuelve a abrir `JUGAR.bat`.

**Desde el juego:** en la pantalla de título, «Mods» e «Importar .zip». Ahí también se activan, se desactivan, se ordenan y se quitan. Los cambios se ven al pulsar «Aplicar y recargar».

Si dos mods cambian lo mismo, manda el que está **más abajo** en la lista. Quitar un mod no lo borra: lo mueve a `mods/_quitados`.

Tu partida guardada va por número de criatura. Si desactivas un mod, conservas los caramelos y las mejoras de cada número. Al actualizar el juego, la carpeta `mods` no se toca.

## Hacer tu primer mod
1. Copia `mods-ejemplo/plantilla-vacia` dentro de `mods` y cámbiale el nombre a la carpeta, por ejemplo `mods/mi_mod`. Usa minúsculas, números y guiones, sin espacios.
2. Abre `manifest.json` con el Bloc de notas y cambia `id` y `name`.
3. Pon tus GIF en `sprites`, con el número de la criatura: `sprites/1.gif`, `sprites/2.gif`…
4. Abre el juego y entra en «Editar fichas». Ahí pones nombres, tipos, características y movimientos, y se guardan en tu mod.

«Editar fichas» guarda en el último mod de la lista si es una carpeta. Si no hay ninguno, crea `mods/mis_fichas`. Arriba te dice en cuál está guardando.

Hay un mod completo para mirar en `mods-ejemplo/criaturas-de-umbral`.

## Cambiar cualquier cosa: la plantilla
`mods-ejemplo/plantilla` es un mod con **todo** lo que se puede cambiar, tal como viene en el juego: criaturas, movimientos, objetos, líderes, talentos, mejoras, misiones, tienda, textos y hasta las palabras del juego.

1. Copia la carpeta y ponle el nombre de tu mod.
2. En `manifest.json`, cambia `id` y `name`.
3. Abre el archivo de lo que quieras cambiar, cámbialo y guarda. `LEEME.txt` dice qué hay en cada uno, y `DIBUJOS.txt`, qué nombre lleva cada dibujo.
4. Comprime la carpeta en un `.zip`, déjalo en `mods` y vuelve a abrir el juego.

Solo cuenta lo que cambies: el juego compara tus archivos con la copia que hay en `original/`. Por eso, cuando el juego se actualiza, lo que no has tocado se actualiza también. No borres esa carpeta.

## Dibujos
| Archivo | Qué es |
|---|---|
| `sprites/25.gif` | El dibujo de la criatura número 25. Sin ceros delante |
| `sprites/25_accion.gif` | Opcional. Cuatro fotogramas: los dos primeros al atacar, los otros dos al recibir daño |
| `sprites/25.json` | Opcional. Ajustes de ese dibujo |
| `sprites/shiny/25.gif` | Opcional. La misma criatura con sus colores shiny. Con él, una salvaje de cada cien sale shiny; sin él, sale siempre normal. También vale `sprites/shiny/25_accion.gif` |
| `sprites/0.gif` | La silueta que sale cuando una criatura no tiene dibujo |
| `iconos/<id>.png` | También el de un talento, una mejora, una mecha, una misión, una habilidad del mapa… Si dos cosas comparten `id`, `iconos/<sistema>_<id>.png` es solo para una: `iconos/talentos_zancada.png` |
| `iconos/ui_<nombre>.png` | Un dibujo suelto de la pantalla: `ui_ceniza.png`, `ui_llave.png`… |
| `iconos/<objeto>.png` | El icono de un objeto o una reliquia, de unos 24 × 24 píxeles. Con el nombre de un líder (`iconos/lider_1.png`), su medalla |
| `entrenadores/<id>.png` | El dibujo de un entrenador o de un líder (`lider_1` a `lider_8`): 256 × 64 píxeles, cuatro fotogramas de 64 en fila, mirando como los de la base |
| `entrenadores/<id>_accion.png` | Opcional. El mismo, señalando al empezar el combate |

El GIF lleva el fondo transparente y la criatura mirando a la **izquierda**, recortada al cuerpo. Puede tener cualquier número de fotogramas. Pesa como mucho 8 MB.

Si falta un GIF o está roto, sale la silueta y el juego sigue.

## Compartir un mod
Comprime la carpeta del mod en un `.zip` y envíalo. En Windows: botón derecho en la carpeta, «Comprimir en archivo ZIP». Quien lo reciba lo copia en su carpeta `mods` o lo importa desde el juego.

Comparte solo dibujos y nombres que puedas compartir.

## Si algo no funciona
Un mod con errores no se carga, y el juego sigue sin él. La pantalla de título lo avisa y «Mods» dice qué falla.

| Aviso | Qué hacer |
|---|---|
| «no se puede leer: hay un error en la línea 12» | Falta o sobra una coma o unas comillas cerca de esa línea |
| «Falta manifest.json» | El `.zip` o la carpeta no lleva ese archivo |
| «no existe en types» (o `moves`, `abilities`…) | Has escrito un `id` que no hay. Mira la lista en `paquetes/umbral/` |
| «lleva el número 5, que es de "bicho_005"» | Para cambiar esa criatura usa `"id": "bicho_005"`. Para añadir otra, usa un número libre, desde 1001 |
| La criatura sale como silueta | El GIF tiene que llamarse con su número, sin ceros: `7.gif` |
| El mod no aparece | La carpeta no puede empezar por `_`. Con otro servidor que no sea `JUGAR.bat`, usa «Importar .zip» |

---

# Referencia completa
Todo es opcional menos `manifest.json`. Escribe solo lo que cambias.

```
mi_mod/
  manifest.json
  creatures.json  learnsets.json  abilities.json  evolutions.json
  moves.json  types.json  natures.json  items.json  assets.json
  game.json  settings.json  trainers.json  relics.json  glosario.json
  sistemas/NOMBRE.json
  original/                 (solo si partes de la plantilla)
  sprites/N.gif  sprites/N_accion.gif  sprites/N.json  sprites/shiny/N.gif
  iconos/ID.png
  entrenadores/ID.png  entrenadores/ID_accion.png
```

Los datos del juego base están en `paquetes/umbral/`, con los mismos nombres de archivo y de tabla. Las columnas y los valores permitidos de cada tabla están en `contenido/esquema.js`.

## Reglas de seguridad
Un mod solo lleva JSON, GIF y PNG. Cualquier otro archivo se ignora y nunca se ejecuta nada. Se rechaza un `.zip` con rutas que salgan de su carpeta, enlaces, contraseña o más de: 6000 archivos, 300 MB comprimido, 400 MB descomprimido, 25 MB por JSON o 8 MB por GIF.

## manifest.json
```json manifest.json
{ "id": "mi_mod", "name": "Mi mod", "version": "1.0.0", "schema_version": 1, "game": false }
```
- `id`: minúsculas, números, `-` y `_`. No puede haber dos mods con el mismo: si los hay, vale el de `version` más alta y el otro no se usa.
- `former_ids`: opcional. `{ "id_antiguo": "bicho_001" }` pasa el progreso guardado de un nombre a otro.

## Cómo se junta con la base
- **Por fila.** `creatures`, `moves`, `abilities`, `types`, `natures`, `items`, `status_conditions`: se busca la fila con el mismo `id` y se cambian solo los campos que escribas. Un campo a `null` se borra. Un `id` nuevo añade una fila.
- **Por dueño.** `creature_stats`, `creature_types`, `creature_abilities`, `creature_encounters` y `learnsets` (por criatura), `move_effects` (por movimiento) y `evolutions` (por la criatura que evoluciona): si nombras a un dueño, **todas** sus filas de esa tabla se cambian por las tuyas.
- Para dejar a un dueño sin filas: `"empty": { "evolutions": ["bicho_004"] }` en el archivo de esa tabla.
- En las tablas por dueño puedes omitir el `id` de la fila.

Las criaturas de la base son `bicho_001` a `bicho_1025`, y las formas alternativas, `bicho_10001` a `bicho_10326`. **Conserva esos `id`** y cambia `name`: así la partida guardada sirve con cualquier mod. Las que añadas tú, con números a partir del 20001.

**Formas alternativas.** Son criaturas como las demás, con su ficha, su dibujo (`sprites/10091.gif`) y sus evoluciones, y dos campos más en `creatures`:
- `variant_of`: el `id` de su especie. La forma cuenta con el número de ella: sale en las mismas plantas y va detrás en el Umbrario.
- `appears`: `wild` sale salvaje como cualquiera (lo normal si no pones nada); `rival` solo la llevan los entrenadores, y sale salvaje solo en las zonas donde le pongas peso (`creature_encounters`); `never` no sale por sí sola ni está en el Umbrario, pero vale como `aspecto` de una pieza del Bazar.

Las 326 de la base son copias de su especie con `never`. Para que una salga basta con darle `name` y `"appears": "wild"`. De qué especie es cada una se ve en `paquetes/umbral/creatures.json`.

## creatures.json
```json creatures.json
{
  "schema_version": 1,
  "creatures": [
    { "id": "bicho_004", "name": "Lumino", "description": "Vive en las lámparas viejas.", "rarity": "rara", "basic_type_id": "fuego", "floats": true }
  ],
  "creature_stats": [
    { "creature_id": "bicho_004", "hp": 84, "attack": 18, "defense": 15, "sp_attack": 24, "sp_defense": 17, "speed": 21 }
  ],
  "creature_types": [
    { "creature_id": "bicho_004", "type_id": "fuego", "slot": 1 },
    { "creature_id": "bicho_004", "type_id": "hada", "slot": 2 }
  ],
  "creature_encounters": [
    { "creature_id": "bicho_004", "zone_id": "planta_1", "weight": 12 }
  ]
}
```
- `rarity`: `comun`, `rara`, `inicial`, `jefe`. Los jefes no salen salvajes. El juego ordena las demás por su total de estadísticas y reparte las más flojas en las primeras plantas y las más fuertes en las últimas: no tienes que hacer nada. Con `creature_encounters` decides tú dónde sale una.
- `basic_type_id`: el tipo de su Golpe. `floats`: flota.
- `capture_rate`, `capture_rate_low`: probabilidad de captura de 0 a 100 con toda la vida y con casi nada, usando la bola más sencilla. Vacío, la de su rareza; en las comunes, la de con casi nada depende del total de sus estadísticas: 95 con 100 o menos y 23 con 200 o más (`captura.porFuerza` en `settings.json`). `last_light_rate` ya no se usa: a quien cae no se le captura.
- `flees_at_round`: huye en esa ronda.
- Escala de las características de la base: vida entre 14 y 330 (lo normal, de 50 a 130), ataques y defensas entre 8 y 36, velocidad entre 3 y 27. Si traes cifras de otro juego, redúcelas a esa escala.
- Una criatura nueva necesita fila en `creatures` (con `number`), `creature_stats`, `creature_types`, y al menos una habilidad y un movimiento a nivel 1.

Tipos: `normal` `lucha` `volador` `veneno` `tierra` `roca` `bicho` `fantasma` `acero` `fuego` `agua` `planta` `electrico` `psiquico` `hielo` `dragon` `siniestro` `hada`.

## learnsets.json
```json learnsets.json
{
  "schema_version": 1,
  "learnsets": [
    { "creature_id": "bicho_004", "move_id": "llamarada", "acquisition_method": "level_up", "acquisition_level": 1 },
    { "creature_id": "bicho_004", "move_id": "destello", "acquisition_method": "level_up", "acquisition_level": 1 },
    { "creature_id": "bicho_004", "move_id": "savia", "acquisition_method": "level_up", "acquisition_level": 2 },
    { "creature_id": "bicho_004", "move_id": "chispa_guia", "acquisition_method": "level_up", "acquisition_level": 3 },
    { "creature_id": "bicho_004", "move_id": "cometa", "acquisition_method": "species_unlock", "acquisition_level": 5, "additional_conditions": { "points": 5 } }
  ]
}
```
- `level_up`: lo aprende sola al llegar a ese nivel de la partida. En combate lleva cuatro como mucho, además de Golpe. Dale al menos cuatro, dos de ellos a nivel 1.
- `species_unlock`: se compra en el Umbrario con `points` caramelos, y luego lo aprende a ese nivel.
- `learnable`: no lo aprende sola. Puede aprenderlo con un disco, si ese movimiento tiene uno. Los discos los elige el juego: de cada tipo, los movimientos que más familias aprenden.
- El rival está hacia el nivel 10 en la primera planta, 20 en la segunda, 38 en la cuarta y 80 o más en la última, y tu equipo va parecido: lo que pongas por encima del 80 casi no se verá.

## moves.json
```json moves.json
{
  "schema_version": 1,
  "moves": [
    { "id": "chispa_guia", "name": "Chispa guía", "description": "A veces paraliza", "type_id": "electrico", "category": "special", "power": 14, "accuracy": 95, "target": "opponent", "charge_cost": 1 }
  ],
  "move_effects": [
    { "move_id": "chispa_guia", "effect": "damage" },
    { "move_id": "chispa_guia", "effect": "apply_status", "phase": "hit", "chance": 0.3, "params": { "status": "paralisis" } }
  ]
}
```
- `category`: `physical`, `special`, `status`. `target`: `opponent`, `all_opponents`, `random_opponent`, `self`, `all_allies`.
- `power`: en la base va de 9 a 38. Si las tuyas van en otra escala, por ejemplo de 40 a 150, escríbelas tal cual y pon en `settings.json` `{ "combate": { "escalaPotencia": 0.27 } }`: cambia el daño de todos los movimientos, también el de `golpe`, así que dale a ese otra `power`. `pp`: cuántas veces se puede usar antes de descansar; vacío, sale de su potencia. `accuracy` vacío: no falla. `priority`: mayor va antes.
- PP: `gain_charge` con `amount` devuelve ese número de PP a cada movimiento; `steal_charge` se los quita al último que haya usado el rival. `charge_cost` y `"source": "charge"` son del sistema anterior: el juego lee `charge_cost` y no lo usa, y `"charge"` vale siempre 3.
- Un movimiento que pega necesita su efecto `damage`. Los efectos, las fases y las condiciones están explicados en [contenido/LEEME.md](contenido/LEEME.md#movimientos-efectos-que-se-combinan).
- Estados: `quema` `veneno` `veneno_grave` `paralisis` `sueno` `congelado` `confusion` `aturdido` `parasito` `provoca` `animo` `debil` `freno`. Climas, con `set_field`: `aguacero` `canicula` `polvareda` `granizo` `oscuras`.

## abilities.json
```json abilities.json
{
  "schema_version": 1,
  "abilities": [
    { "id": "luz_calida", "name": "Luz cálida", "description": "Sus ataques de fuego pegan un 20% más", "effects": [{ "hook": "damage_dealt", "when": { "move.type": "fuego" }, "multiply": 1.2 }] }
  ],
  "creature_abilities": [
    { "creature_id": "bicho_004", "ability_id": "luz_calida", "slot": "natural" }
  ]
}
```
- `slot`: `natural` (nace con una de ellas al azar) o `unlock` (se compra; `points` es su precio).
- Los ganchos (`hook`) y sus campos están en `GANCHOS`, en `motor/habilidades.js`. Copia de `paquetes/umbral/abilities.json` uno que se parezca.

## evolutions.json
```json evolutions.json
{
  "schema_version": 1,
  "own_levels": true,
  "evolutions": [{ "id": "lumino_evo", "from_creature_id": "bicho_004", "to_creature_id": "bicho_005" }],
  "evolution_conditions": [{ "evolution_id": "lumino_evo", "kind": "level", "value": 5 }]
}
```
`own_levels`: los niveles de este archivo son los que quieres. Sin él, un nivel más bajo que el del juego base para la misma evolución, o un objeto donde el juego pide un nivel, se da por antiguo: se usa el nivel del juego y el panel «Mods» avisa. El editor de fichas lo pone solo.

`kind`: `level`, `item` (el `id` del objeto), `knows_move`, `condition`, `phase` (el momento del día, uno o varios: `["amanecer","dia"]`; solo se cumple en las regiones donde pasa el tiempo). Para `item` hace falta un objeto con `"evolves": true` en `items.json`: la tienda lo ofrece cuando alguien del equipo lo necesita, y los rivales cambian a partir del nivel `progreso.partida.nivelObjeto` de los ajustes. Al evolucionar se le ofrecen los dos últimos movimientos que la forma nueva ya sabría. Toda la familia comparte caramelos, IV y desafíos. Lo que una evolución trae en `species_unlock` o con `slot: unlock` se puede comprar después de alcanzarla una vez. Las evoluciones no salen salvajes. Las 151 primeras de la base ya traen las suyas: un mod que no las nombre las conserva.

## items.json, natures.json y types.json
```json items.json
{
  "schema_version": 1,
  "items": [
    { "id": "musgo_tibio", "name": "Musgo de cueva" },
    { "id": "anillo_guia", "name": "Anillo guía", "description": "Quien lo lleva es un 10% más rápido", "price": 9, "icon": "pluma_serena", "held": [{ "hook": "speed", "multiply": 1.1 }], "weights": { "treasure": 1, "shop": 1 } }
  ]
}
```
- Un objeto con `"reveals_map": true` enseña el mapa entero de la planta, con sus secretos. `whole_team: true` hace que cure o levante a todo el equipo.
- Para cambiar solo el nombre o el icono de un objeto de la base, usa su `id` (lista en `paquetes/umbral/items.json`) y pon el dibujo en `iconos/<id>.png`.
- `held`: lo que hace al llevarlo equipado, con los mismos ganchos que las habilidades (la lista, al principio de `motor/habilidades.js`). `uses`: cuántas veces por combate.
- `rarity`, en los que se equipan: `comun`, `poco_comun`, `raro`, `epico` o `legendario`. Manda en lo que cuesta que salga; sin ella, `raro`. `weights` reparte entre los de la misma rareza.
- `needs`: condición que tiene que cumplir alguien de tu equipo para que salga, como `{ "self.creature": "bicho_025" }`. Es para los que solo sirven a unas pocas.
- `weights`: dónde sale (`treasure`, `trainer`, `pots`, `shop`; para las bolas, `found` y `shop`) y con cuánto peso.
- `natures`: `{ "id", "name", "raises", "lowers" }`. `types`: `{ "id", "name", "color" }`, y `type_effectiveness`: `{ "attacking_type_id", "defending_type_id", "multiplier" }`.

### Bolas de captura
Son filas de `items.json` con `capture_power`. La base trae cuatro: `bola_1` (barro), `bola_2` (cobre), `bola_3` (plata) y `bola_4` (alba, no falla). Para ponerles otro nombre, cambia `name`; para otro dibujo, pon `iconos/bola_1.png`, `iconos/bola_2.png`… Lo demás se queda como estaba.
```json items.json
{
  "schema_version": 1,
  "items": [
    { "id": "bola_1", "name": "Bola sencilla", "description": "La de toda la vida", "colors": ["#58a8f8", "#ffffff", "#284a78"] },
    { "id": "bola_2", "name": "Bola buena" },
    { "id": "bola_lunar", "name": "Bola lunar", "description": "Captura casi el triple de bien", "price": 20, "capture_power": 2.8, "from_floor": 4, "colors": ["#b48ce4", "#fffaf0", "#38225c"], "weights": { "found": 1, "shop": 2 } }
  ]
}
```
- `colors`: los tres colores de la bola que se ve volar en el combate: arriba, franja y abajo. El icono no los cambia, así que pon los que peguen con tu dibujo.
- `capture_power`: por cuánto multiplica la probabilidad. La de `capture_power` más bajo es la sencilla: con ella se empieza, y su icono es el que sale junto a las criaturas que ya has capturado.
- `capture_always: true`: no falla nunca. `from_floor`: desde qué planta aparece, contando desde la primera.
- Una bola con un `id` nuevo es otra clase más. Necesita `capture_power` y algún peso en `found` o `shop`.
- Con cuántas se empieza: `{ "captura": { "bolasIniciales": { "bola_1": 8 } } }` en `settings.json`.

## game.json
Quién sale en la partida. Escribe solo las claves que cambies; cada una sustituye a la de la base entera.
```json game.json
{
  "starters": ["bicho_001", "bicho_002", "bicho_004"],
  "zone_numbers": { "planta_1": [1, 40], "planta_2": [1, 80], "planta_3": [1, 151] }
}
```
- `later_starters`: las iniciales que se abren al llegar por primera vez a otro mundo: `{ "mundo_2": ["bicho_152", "bicho_155", "bicho_158"] }`, que es lo que trae la base. Con `{}` no se abre ninguna.
- `starters`, `default_starters`, `title_creature`, `first_encounters`, `bosses`, `trainers`, `starting_items`. Mira su forma en `paquetes/umbral/game.json`. En `trainers` van los 16 rivales (los `id`, en `entrenadores/fichas.json`); al que falte le tocan criaturas de toda la lista. `first_encounters` limita quién puede salir en el primer combate; con listas vacías, cualquiera de la zona que no sea demasiado fuerte.
- `zone_numbers`: qué números salen en cada planta. En la base, del 1 al 151 en todas. Las plantas se llaman, por orden: `planta_1` y `gimnasio_2` a `gimnasio_8` (los ocho gimnasios), `planta_2` (el laboratorio), y `planta_3` a `planta_6` (los otros dos mapas). Un gimnasio que no nombres lleva los números de `planta_1`.
- `rival_growth`: cuánto suben la vida y el ataque de los rivales por cada planta ya superada: `{ "life": 0.3, "attack": 0.15 }` es un 30% y un 15% más de los de la primera. Los dos van de 0 a 2. La base usa 0.2 y 0.08, a la medida de sus criaturas. Si tu mod cambia la mitad de las criaturas o más y no lo escribe, vale 0.2 y 0.1.
- `zone_bosses`: quién es el jefe fijo de una planta: `{ "planta_2": "bicho_150" }`. Vale el `id` de una criatura, una lista para sortear, o `null` para que toque cualquiera. En la base solo lo tiene `planta_2`, el laboratorio, y es el número 150: si tu mod cambia esa criatura, sale la tuya sin tocar nada más.
- `worlds`: nombres e historia de cada mundo, de `mundo_1` a `mundo_3`. Escribe solo lo que cambies; lo demás se queda como en la base (`roguelike/mundos.json`).
```json game.json
{
  "zone_bosses": { "planta_2": "bicho_150" },
  "worlds": {
    "mundo_1": {
      "name": "Mi región", "tagline": "La frase que se lee al bajar", "color": "#ffd46a",
      "floors": { "planta_1": "El primer gimnasio", "gimnasio_2": "El segundo", "planta_2": "El laboratorio" },
      "boss_line": "Algo se mueve en el tanque",
      "story": ["Se cuenta la primera vez que entras.", "Una frase por pantalla."],
      "ending": ["Se cuenta al vencer a {jefe}, sea quien sea."],
      "rooms": { "start": "La salida del pueblo", "capture": "Hierba alta", "shop": "La tienda" },
      "inscriptions": [{ "floor": 1, "title": "Un cartel", "text": "Lo que se lee al acercarse." }]
    }
  }
}
```
  - `floors`: los nombres de sus plantas, por su `id`. También vale una lista en orden; si es más corta, el último nombre es el de la última planta. `rooms`: `start`, `capture`, `shop`, `campfire`, `altar`, `treasure`, `event` y `boss`.
  - `inscriptions`: sustituye a todas las de ese mundo. `floor` es 1 (la primera planta), 2 (la última) o el `id` de una. Se leen en las estelas y quedan en el Diario.
  - `{jefe}` se cambia por el nombre del jefe vencido, así que no hace falta escribirlo.

### El profesor del laboratorio
Quien te recibe al empezar es la ficha `profesor`: un mod le cambia el nombre en `trainers.json` y el dibujo en `entrenadores/profesor.png`, como a cualquier entrenador. Lo que dice nombra solo a tu líder y tu medalla si los cambias.

### Líderes de gimnasio
```json game.json
{
  "gyms": {
    "lider_1": { "type": "roca", "size": 3, "medal": "Medalla Peñasco", "color": "#c8a878" },
    "lider_3": { "ace": "bicho_025" },
    "lider_2": { "team": ["bicho_007", "bicho_054", "bicho_120"] }
  }
}
```
Son ocho, de `lider_1` a `lider_8`, en el orden en que salen. Escribe solo lo que cambies:
- `type`: el tipo de su equipo. El juego lo monta con las criaturas de ese tipo que salen en la planta, sean de la base o de tu mod.
- `size`: cuántas criaturas lleva, de 1 a 6. `team`: su equipo exacto; la última es la más fuerte y sale al final.
- `ace`: su criatura de siempre. Espera a su lado en la sala, sale la última y es la más fuerte; las demás se sortean en cada partida. Con `team` no hace falta.
- `medal`: el nombre de la medalla. `color`: el de su borde. Su dibujo, `iconos/lider_1.png`.
- El nombre y las frases del líder van en `trainers.json`; su dibujo, en `entrenadores/lider_1.png`.

## settings.json, trainers.json y relics.json
```json settings.json
{ "genes": { "ivMax": 31 } }
```
`settings.json` cambia números de `combate/ajustes.json`, más `progreso` para los de `criaturas/progreso.json`. Solo claves que ya existen y con la misma forma.
```json trainers.json
{
  "ascuas": { "nombre": "Mecha", "entrada": "¡Quieto ahí!" },
  "lider_1": { "nombre": "Peña", "entrada": "Aquí mando yo.", "derrota": "Te la has ganado." }
}
```
```json relics.json
{ "ascua_viva": { "nombre": "Brasa eterna" } }
```
`trainers.json` cambia `nombre`, `oficio`, `descripcion`, `entrada` y `derrota` (los `id`, en `entrenadores/fichas.json`). `relics.json`, `nombre` y `texto` (en `roguelike/mejoras.json`).

## sistemas/
Cada archivo cambia un sistema de la partida. Lleva el mismo nombre y la misma forma que el del juego:

`partida` `plantas` `mundos` `gimnasios` `dones` `entrenador` `talentos` `mejoras` `poderes` `objetos` `discos` `claves` `bazar` `misiones` `encuentros` `trueques` `marcas` `lazos` `riesgos` `linaje` `equipos` `cofres` `personajes` `regiones` `torre`

**Objetos clave, mecánicas y Bazar.** `dones` son los objetos clave: nombre, texto, icono y quién los da. Los que tienen por `efecto` el `id` de una fila de `claves` abren esa mecánica en combate. `claves` dice cómo se llama cada una, qué se grita al usarla, cuánto pega y cuánto dura. `bazar` lleva las piezas: una fila con `criatura` es la piedra de esa criatura y una con `tipo`, el cristal de ese tipo. Una piedra puede llevar `mejora` (por cuánto multiplica cada estadística), `tipos`, `habilidad`, `nombre`, `texto` y `aspecto`: el `id` de otra criatura del catálogo con cuyo dibujo se ve mientras dura.

**La torre.** `torre` es la última planta de la segunda región: cinco combates seguidos. Cada fila de `pisos` (`piso_1` a `piso_5`) lleva `entrenador`, `tipo`, `tema`, `dibujo` (`cristales`, `bambu`, `dojo`, `noche` o `azotea`), `fuerza` y `equipo`: de una a seis criaturas con su `nivel` y, si quieres, sus `ataques` (hasta cuatro) o unos `ademas` que se suman a los suyos. La última del equipo es la fuerte y espera al lado. `equipo` se cambia entero. Los maestros son `maestro_1` a `maestro_4` en `trainers.json`; arriba espera `lider_17`.

**Equipos de líder a mano.** En `gimnasios`, cada líder admite `criaturas`: hasta seis `id`, de la más floja a la más fuerte. Sale entero y tal cual. En las islas de la tercera región, que se visitan en cualquier orden, salen las últimas de la lista, de tres a seis según tus medallas, y evolucionadas a su nivel: escribe ahí la primera forma de cada una. Quien espera al final de la región lleva siempre las seis.

```json sistemas/talentos.json
{ "lista": [{ "id": "colmillo", "nombre": "Garra", "valores": [2, 4, 6, 8, 10] }] }
```
- Escribe solo lo que cambias. Un grupo `{ … }` se cambia clave a clave, y una lista de filas con `id`, fila a fila. Cualquier otra lista se cambia entera.
- Un `id` nuevo añade una fila, que tiene que llevar los campos que llevan todas las demás. `"quita": true` quita una. En `plantas`, `mundos`, `personajes`, `regiones`, los líderes y los pisos de `torre` no se añaden ni se quitan.
- Con `region` se dice en qué región sale un entrenador (`equipos`) o un encuentro (`encuentros`); sin él, es de la primera. Un encuentro puede llevar además `fase`, los momentos del día en que aparece.
- Un campo opcional a `null` se borra.
- Lo que no encaja se queda como estaba, y «Mods» dice qué es. En los textos, `<`, `>` y `"` salen como ‹, › y ”.
- Si `game.json` o `trainers.json` cambian lo mismo, mandan ellos.
- La `nota` de cada archivo del juego explica sus campos. Los efectos son los que el juego conoce: un nombre inventado no hace nada.

## glosario.json
```json glosario.json
{ "palabras": { "el Umbrario": "la libreta", "Umbrario": "libreta", "bola": "canica", "bolas": "canicas" } }
```
Cambia palabras en toda la pantalla, estén donde estén. Gana la expresión más larga, así que pon aparte las que lleven artículo si cambia el género. En minúsculas vale también con mayúscula inicial. Los plurales van aparte. Sirve también para una frase entera, escrita como sale en el juego. Para que un nombre no cambie, ponlo igual a los dos lados: `"Bola de fuego": "Bola de fuego"`. «Umbral» es el nombre del juego y no se cambia: si lo pones, se ignora y «Mods» lo avisa.

## sprites/shiny/N.gif
Pon en `sprites/shiny` el dibujo de cada criatura con sus otros colores, con el mismo número que el normal. No hace falta tenerlos todos ni tocar ningún JSON: la que no lo tenga no saldrá shiny. Usa los ajustes de `sprites/N.json`, menos `glow`. Si otro mod cambia el dibujo normal, el shiny del mod de debajo deja de usarse, para que no se mezclen dos estilos. Sin `_accion` propio, una shiny ataca con el dibujo de reposo. Los shiny pueden ir en un mod aparte, solo con `manifest.json` y `sprites/shiny`: tiene que ir debajo, en la lista de Mods, del que trae los dibujos normales.

## sprites/N.json
`pies` (línea del suelo, en píxeles desde arriba), `alto`, `ancho`, `cara` `[x, y]` (centro del retrato), `escala` (de 0.2 a 4), `aura` (color de su luz, `#rrggbb`), `none: true` (quitar el dibujo de un mod de debajo). `pies`, `alto` y `ancho` se miden siempre en el GIF, para que el bicho pise el suelo tenga el tamaño que tenga. `cara` solo se usa si `pies` cuadra con el dibujo (dos píxeles de margen); si no, también sale del GIF. Recorta el GIF al cuerpo o deja el margen que quieras: da igual.

## Para un agente de IA
1. Trabaja solo dentro de `mods/<tu mod>/`. No cambies `paquetes/`, `criaturas/` ni el código para meter contenido.
2. Lee antes `paquetes/umbral/*.json`: los `id` de movimientos, habilidades, objetos y tipos tienen que existir ahí o en el propio mod.
3. Genera los archivos con un programa si son muchas criaturas, y escribe UTF-8 sin BOM.
4. Comprueba el mod antes de entregarlo: `node herramientas/revisa-mod.mjs mods/<tu mod>`. Dice los mismos errores que el juego.
5. Para pasar un catálogo entero (`creatures.json`, `learnsets.json`…) a mod: `node herramientas/paquete-a-mod.mjs`, que explica su uso al principio.
6. Los nombres o dibujos de otras marcas no van en el repositorio del juego. `mods/` está fuera de Git a propósito.
