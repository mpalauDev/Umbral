# Catálogos de criaturas: arquitectura y plan de migración

El motor no sabe qué criaturas existen. Todas salen de un **paquete de contenido**, y el jugador elige cuál está activo. El de siempre es `paquetes/umbral`, con 1025 criaturas genéricas y 326 formas alternativas, y sigue siendo el que se usa si nadie elige otro. Encima de él, y solo de él, se ponen los mods (`mods.js`): ver [MODS.md](../MODS.md).

```
paquetes/<id>/*.json ─┐
                      ├─> cargador ─> validador ─> proyección ─> game.D ─> motor, menús y dibujos
IndexedDB (importados)┘
```

| Carpeta | Qué hace | Sabe de |
|---|---|---|
| `motor/` | Combate, estadísticas, tipos, estados, habilidades, efectos, IA, aprendizaje, evolución, recursos | Reglas. Ningún nombre propio |
| `contenido/` | Tablas del modelo, validador, cargador, CSV, base de datos, puente con el editor | Tablas. Ningún nombre propio |
| `paquetes/` | Un catálogo por carpeta | Las criaturas |
| `catalogos.html` | Ver, revisar, elegir, importar y descargar catálogos | |

## El modelo
Las tablas, columnas, claves foráneas y valores permitidos están en un solo sitio: `esquema.js`. Cada fila tiene un `id` único en su tabla.

| Archivo | Tablas |
|---|---|
| `manifest.json` | `id`, `name`, `version`, `schema_version` (1), `basic_move`, `content_versions`, `default_content_version`; `"game": true` si trae `game.json` |
| `creatures.json` | `creatures`, `creature_stats`, `creature_types`, `creature_forms`, `creature_encounters` |
| `moves.json` | `moves`, `move_effects`, `status_conditions` |
| `types.json` | `types`, `type_effectiveness` (lo que no está vale 1) |
| `abilities.json` | `abilities`, `creature_abilities` |
| `learnsets.json` | `learnsets` |
| `evolutions.json` | `evolutions`, `evolution_conditions` |
| `natures.json`, `items.json` | `natures`, `items`. Si faltan, se usan los del juego |
| `assets.json` | `assets` |
| `game.json` (opcional) | Iniciales, portada, primeros encuentros, jefes y equipos. Sin él, el juego los reparte solo |

## Hacer un catálogo nuevo
1. Copia `paquetes/ejemplo` con otro nombre y pon ese mismo nombre en el `id` del manifest. Hacen falta al menos dos criaturas que no sean jefes.
2. Cambia los datos. También puedes trabajar con hojas de cálculo: en `catalogos.html`, «Descargar CSV» da un archivo por tabla y se vuelven a importar igual. Vale el CSV de Excel en español.
3. Ábrelo en `catalogos.html`: dice cada error con su tabla y su fila. Con errores no se puede activar; con avisos, sí.
4. Con `JUGAR.bat` la carpeta se detecta sola. En otro servidor, añádela a `paquetes/indice.json`.

Las fichas de cualquier paquete se editan con `editor.html?paquete=<id>`. Cada catálogo tiene su propia partida guardada.

## Movimientos: efectos que se combinan
Un movimiento es una fila de `moves` y una o varias de `move_effects`, en orden. No hay funciones por movimiento.
```json
{ "id": "nota_grave.2", "move_id": "nota_grave", "order": 2, "effect": "apply_status", "phase": "hit", "chance": 0.3, "params": { "status": "sueno" } }
```
- `phase`: `use` al lanzarlo, `hit` en cada rival al que acierta, `after` después de pegar.
- `target`: `target`, `self`, `all_allies`, `other_ally`.
- Efectos: `damage`, `heal`, `apply_status`, `remove_status`, `modify_stat` (también `accuracy` y `evasion`), `shield`, `dodge`, `counter`, `gain_charge`, `steal_charge`, `set_field`, `clear_field`, `drain`, `recoil`, `disable_move`, `copy_move`, `change_form`, `switch_out` (se retira y sale otra; con `passes`, quien sale hereda sus etapas de características), `force_out` (echa al rival y sale otra de su equipo, a suertes), `rampage` (`rounds`, `status`), `hp_cost`, `remove_item`, `set_trap` (`trap`, `fraction`, `type`: hiere a quien salga en el lado rival) y `clear_traps` (`both`).
- `damage` admite además `needs` (condición sin la que falla), `crash` (vida que pierde si falla), `fixed` (vida exacta), `always_crit`, `attack_from` (`defense`, `target` o `best`), `defend_with` (`defense`), `ignores_ability`, `ignores_immunity`, `pierce_shield`, `pierce_dodge`, `thaws`, y las condiciones `sure_when` (no falla), `instant_when` (no espera) y `priority_when` (va antes). `terms` suma potencia según `source`: también `hits_taken` y `weight_ratio`, que usa la columna `weight` de `creatures`.
- `dodge` para el próximo golpe; con `whole_round`, todos los de la ronda. `fades`: por cuánto se multiplica la probabilidad de que salga al repetirlo. `contact_fraction`, o `stat` y `stages`: lo que pierde quien le pegue de cerca. `heal` con `delay` tarda esas rondas en llegar.
- Un estado puede llevar `blocks_category` (`physical`, `special` o `status`: esos movimientos no se pueden usar) `no_switch` (no puede retirarse) y `guards` (lista de estados que los rivales no le pueden poner).
- `conditions` usa el lenguaje de `motor/condiciones.js`: `{ "target.status": "quema", "self.hp": { "lt": 0.5 } }`, con `any` y `not`.
- `accuracy` vacío es que no falla nunca. `pp` vacío es sin límite de usos. Los de Umbral los llevan vacíos: así se jugaba y así sigue.
- Un número puede ser `{ "rule": "combate.quemaduraTurnos" }`, que sale de `combate/ajustes.json` y que las reliquias pueden cambiar.

## Aprendizaje, versiones y evolución
- `acquisition_method`: `level_up`, `species_unlock` (se compra en el Umbrario; `points` en `additional_conditions` es su precio en caramelos), `learnable` (solo con su disco), `training_item`, `breeding`, `tutor`, `evolution`, `special_event`.
- `content_version` vacío vale en todas las versiones. Con valor, solo en esa. La versión se elige en `catalogos.html`.
- Condiciones de evolución: `level`, `item`, `knows_move`, `condition`. Tienen que cumplirse todas las de una misma evolución.

## Dibujos
Cada fila de `assets` une un uso con un archivo: `main`, `front`, `back`, `idle`, `attack`, `hurt`, `victory`, y `variant` para otra versión visual. Vale GIF, o PNG en tira con `meta.columns` y `meta.ms`. Una ruta que empieza por `/` sale de la carpeta del juego; las demás, de la del paquete. Un catálogo importado puede llevar sus imágenes dentro, como `data:image/png;base64,...`.

Si falta una imagen se prueba con `fallback_asset_id`, luego con otro uso parecido y al final sale la silueta (`placeholder`). El juego sigue.

## Ampliar el motor
Cada cosa tiene un registro, y el validador la acepta en cuanto está en él.
| Añadir | Dónde |
|---|---|
| Una clase de efecto | `registraEfecto` en `motor/efectos.js` |
| Una forma de aprender | `registraMetodo` en `motor/aprendizaje.js` |
| Una condición de evolución | `registraRequisito` en `motor/evolucion.js` |
| Un gancho de habilidad | `GANCHOS` en `motor/habilidades.js`, y llamarlo desde `motor.js` |
| Una tabla o columna | `esquema.js` (y sube `V` en `base.js` si la tabla es nueva) |

## Plan de migración
| Fase | Qué | Cómo se comprueba | Estado |
|---|---|---|---|
| 0 | Congelar el motor y los datos de antes en `pruebas/legado` | | Hecha |
| 1 | Sacar del motor todo nombre propio | 3.000 combates con las mismas tiradas, motor de antes contra el nuevo: cada golpe, estado y elección de la IA iguales | Hecha |
| 2 | Tablas, validador y cargador | 19 paquetes rotos a propósito, filas basura, catálogo borrado o ilegible | Hecha |
| 3 | Convertir el catálogo antiguo, que ahora está en `pruebas/legado/catalogo` | Las 151 fichas, los tipos y el reparto dicen lo mismo | Hecha |
| 4 | Movimientos como efectos combinados | Fase 1, y precisión, usos, probabilidad, etapas, campo y formas con el ejemplo | Hecha |
| 5 | Dibujos por ID, con alternativa | Imagen que falta, variantes y formas | Hecha |
| 6 | CSV, JSON y base de datos | Ida y vuelta sin perder un dato; 3.000 criaturas y 5.000 movimientos validados en menos de un segundo | Hecha |
| 7 | Pantallas de crianza, tutor y eventos | | Pendiente: los datos y las reglas están, el juego no tiene dónde usarlos |
| 8 | Elegir la variante visual de una criatura | | Pendiente: el motor ya la pinta si `meta.variantes` la nombra |
| 9 | Quitar `pruebas/legado` | Cuando las fichas cambien tanto que comparar ya no sirva | Más adelante |

`herramientas/migrar.mjs` hizo la conversión de los archivos antiguos. No hace falta volver a pasarlo.

Los datos están en JSON e IndexedDB porque el juego es estático y no tiene servidor. Las tablas ya son relacionales: el día que haya uno, pasan a SQL una a una.
