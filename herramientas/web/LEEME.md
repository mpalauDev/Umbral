# La web pública
Lo que hay aquí envuelve el juego en el servidor de Marc. **No se publica desde `main`**: se instala a mano. Así, un cambio en el repositorio no puede quitar el aislamiento ni tocar el actualizador.

| Archivo | Qué hace |
|---|---|
| `portada/portada.*` | La página que se abre. Mete el juego en un marco aislado, le guarda las partidas y enseña el historial de `main` y las actualizaciones |
| `portada/puente.js` | Va dentro del marco, antes que el juego. Imita `localStorage`, `sessionStorage` y la base de los mods importados |
| `actualizador.py`, `Dockerfile` | Servicio que compara la versión puesta con `main` y, con la clave, llama a `actualizar.sh` (que solo está en el servidor) |

## Por qué un marco aislado
La web comparte dirección con otros servicios de Marc. Sin aislar, cualquier código de `main` podría usar las sesiones que tuviera abiertas ahí. El marco va con `sandbox` y sin `allow-same-origin`, y el servidor manda la misma orden en cada archivo del juego por si se abre directamente.

## Qué tiene que hacer nginx
- `/umbral/` sirve `portada.html`, salvo si `Sec-Fetch-Dest` es `iframe`: entonces, el `index.html` del juego.
- Todo lo del juego y de `mods/`: `Content-Security-Policy: sandbox allow-scripts allow-downloads allow-modals allow-forms allow-pointer-lock` y `Access-Control-Allow-Origin: *`, también en los errores.
- En cada HTML del juego, `<script src="_web/puente.js"></script>` justo después de `<head>`.
- `/umbral/_web/` sirve `portada/`, sin el `sandbox`; `puente.js`, con `Access-Control-Allow-Origin: *`.
- `/umbral/_web/api/` va al actualizador. Es lo único que acepta `POST`. Sin cabeceras CORS.

## Límites
- En la web no se guardan los catálogos importados desde `catalogos.html`. Los mods sí.
- Si el juego no arranca, `/umbral/?actualizar` abre las actualizaciones igualmente.
