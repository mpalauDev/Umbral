# Guía para colaborar en Umbral

Umbral es un roguelite de criaturas en pixel art isométrico que se juega en el navegador. Está hecho en JavaScript, con Three.js, sin instalar dependencias y sin compilar. Esta guía te lleva desde cero hasta tu primer pull request.

## 1. Preparar tu ordenador
Necesitas:
- **Git**, o [GitHub Desktop](https://desktop.github.com) si prefieres botones a comandos.
- Un navegador: Chrome, Edge o Firefox.
- **Node.js 20 o más nuevo**, solo para pasar las pruebas. Está en [nodejs.org](https://nodejs.org).

Marc tiene que añadirte como colaborador del repositorio. Te llegará una invitación por correo: acéptala antes de seguir.

```
git clone https://github.com/mpalauDev/Umbral.git
cd Umbral
```
En GitHub Desktop: «File», «Clone repository» y elige `mpalauDev/Umbral`.

## 2. Abrir el juego
- **Windows:** doble clic en `JUGAR.bat`. Se abre el navegador; la ventana negra es el servidor y al cerrarla se apaga.
- **Mac y Linux:** `python3 -m http.server` en la carpeta y abre `http://localhost:8000`. Así no se lee la carpeta `mods` ni se escribe en ella: importa los mods en `.zip` desde «Mods». Con PowerShell 7 instalado, `pwsh servidor.ps1` hace lo mismo que en Windows.

Abrir `index.html` con doble clic no funciona.

Al empezar verás las criaturas con una silueta. Es lo normal: el juego base no trae dibujos y los ponen los mods.

## 3. Poner un mod
Copia `mods-ejemplo/criaturas-de-umbral` dentro de `mods`, y vuelve a abrir el juego: verás las 38 criaturas originales con sus dibujos.

Si Marc te pasa su mod en un `.zip`, cópialo en `mods` sin descomprimir. **Ese mod no se sube nunca al repositorio.** Git ya ignora todo lo que pongas en `mods`, así que no hace falta que hagas nada, pero no lo copies a otra carpeta del proyecto.

Cómo se hace un mod: [MODS.md](MODS.md).

## 4. Trabajar en tu rama
`main` es la versión que se juega en la web: Marc publica desde ahí (apartado 5). Por eso el trabajo se hace en una rama y pasa a `main` cuando está probado. Para cada cosa que hagas:

1. **Ponte al día y crea tu rama.** Usa un nombre que diga qué haces, con el tuyo delante.
   ```
   git switch main
   git pull
   git switch -c tunombre/sala-de-puzles
   ```
   En GitHub Desktop: «Fetch origin», «Pull» y «Branch», «New branch».
2. **Haz el cambio y pruébalo** en el navegador. Los archivos se recargan con F5.
3. **Pasa las pruebas.** Tardan unos segundos.
   ```
   npm test
   ```
4. **Guarda y sube tu rama.**
   ```
   git status
   git add -A
   git commit -m "Añade salas de puzles"
   git push -u origin tunombre/sala-de-puzles
   ```
   Mira lo que dice `git status` antes de `git add`: no debe salir nada que no hayas tocado tú.
5. **Abre un pull request** en GitHub, con el botón «Compare & pull request». Explica qué cambia, cómo se prueba y pon una captura si se ve en pantalla. Lo une Marc, o tú mismo si las pruebas pasan y el cambio no toca lo que está haciendo otro.

Mejor varios pull requests pequeños que uno enorme.

### Contarlo en el historial
Todo lo que se note al jugar se cuenta en dos sitios, en el mismo pull request:

1. **`NOVEDADES.txt`**, arriba del todo: `UMBRAL · Título` y unos párrafos cortos.
2. **El historial**, lo que se abre en el título con «Buscar actualizaciones». Añade una entrada al principio de `entradas`, en `interfaz/historial/entradas.json`:
   ```json
   {
    "id": "puentes",
    "fecha": "2027-01-15",
    "titulo": "Puentes que se levantan",
    "novedad": "Puentes levadizos",
    "fuerte": true,
    "foto": "puentes",
    "resumen": "Una o dos frases: qué cambia para quien juega.",
    "bloques": [
     "Un párrafo suelto. Con **esto** resaltas algo.",
     {"h": "Un título"},
     {"foto": "puentes", "pie": "Qué se ve en la foto."},
     {"tabla": [["Puente", "Palancas"], ["De madera", "1"], ["De hierro", "2"]]}
    ]
   }
   ```
   `novedad` es el título tal cual está en `NOVEDADES.txt`. La `nota` del archivo explica los demás bloques: listas, tarjetas, secretos tapados y pases de diapositivas.

**Las básicas van sin fotos.** Quita `foto` y los bloques de fotos, pon `"fuerte": false` y explica bien, con detalle, qué has hecho. Las fotos son para las grandes: cambios en el mapa, mecánicas nuevas y cosas así.

Cuéntalo como se lo contarías a un amigo: qué pasaba antes, qué pasa ahora, los números y para qué sirve. Si es una actualización grande, pon `"fuerte": true`: pide la foto de portada y al menos tres distintas dentro, y le va bien un pase de diapositivas. Si descubre un secreto, escribe el aviso en `destripa` y mete las soluciones en un bloque `secreto`.

**Las fotos** se sacan con el juego base o con `mods-ejemplo/criaturas-de-umbral`, nunca con el mod de otro. Son `.webp` de 960 × 540 y menos de 95 KB, en `interfaz/historial/fotos/`. Si vuelves a sacar una pantalla que ha cambiado, usa el mismo nombre. En los textos, `{bicho:144}` pone el nombre que tenga esa criatura en la partida de quien lo lee.

`npm test` avisa si falta una entrada, si una foto no existe o si sobra.

### Si `main` ha cambiado mientras trabajabas
```
git switch main
git pull
git switch tunombre/sala-de-puzles
git merge main
```
Si hay un conflicto, Git marca el archivo con `<<<<<<<` y `>>>>>>>`. Deja la versión buena, borra las marcas, y luego `git add` y `git commit`. Muchos archivos tienen líneas muy largas y ahí los conflictos son incómodos: avisad de en qué carpeta está cada uno.

## 5. De `main` a la web
La web pública es <https://punkrecords.taila61afe.ts.net/umbral/>. No se actualiza sola: Marc pulsa «Buscar actualizaciones» en el título, ve qué ha entrado en `main` y lo instala con su clave. Si quieres que salga algo tuyo, avísale cuando esté en `main`. Antes de unir algo:

- `npm test` tiene que pasar, y tienes que haber abierto el juego y jugado con el cambio.
- Comprueba que no se cuela nada de otras marcas ni de otra persona sin permiso: quedaría a la vista de cualquiera.
- Cuando Marc lo publique, abre la web y comprueba que arranca.

Las ramas no se publican: sube la tuya cuando quieras.

Si `main` se rompe, deshaz el cambio con otro commit y no con `push --force`: botón «Revert» del pull request, o `git revert`. Si el servidor rechaza una versión (falta `index.html`, un JSON está roto o hay un enlace simbólico), deja puesta la anterior y Marc ve el motivo.

En la web, el juego corre en un marco aislado (`herramientas/web/LEEME.md`): `localStorage` funciona, pero no los catálogos importados ni las llamadas a otras webs sin CORS.

Los mods de la web están en el servidor, no en el repositorio: para publicar uno, pásaselo a Marc.

## 6. Dónde está cada cosa
[MAPA.md](MAPA.md) dice qué archivo tocar para cada cambio. Es lo primero que hay que leer. En resumen:

| Carpeta | Qué es |
|---|---|
| `motor/` | Reglas del combate, sin gráficos |
| `combate/` | El combate en pantalla |
| `roguelike/` | Plantas, salas, tienda, objetos, dificultad |
| `escenario/`, `render/` | Salas en 3D, luz y partículas |
| `interfaz/` | Menús, placas, mapa, pantalla de mods |
| `refugio/` | La sala inicial |
| `contenido/`, `paquetes/` | Carga de datos y mods, y las 1025 criaturas genéricas |
| `editor/` | «Editar fichas» |
| `pruebas/` | Lo que comprueba `npm test` |

## 7. Normas del proyecto
- **Nada de otras marcas en el repositorio:** ni nombres, ni textos, ni dibujos, ni sonidos. Eso va en un mod aparte.
- **El motor no conoce nombres propios.** Ningún archivo de código nombra una criatura, un movimiento o una habilidad concretos. Hay una prueba que lo comprueba.
- **Los mods son datos e imágenes.** Nunca ejecutan código.
- **Las partidas guardadas no se rompen.** No cambies los `id` de `paquetes/`. Si hace falta, se convierte la partida.
- **Las criaturas base se generan** con `node herramientas/generar-base.mjs`. No las edites a mano: el siguiente que lo pase borraría tus cambios.
- **Textos en español**, claros y cortos.
- **Si añades una regla, añade una prueba** en `pruebas/`. Si cambias dónde está algo, actualiza `MAPA.md`.

## 8. Trabajar con un agente de IA
Si usas Claude Code u otro agente, ábrelo en la carpeta del proyecto. `CLAUDE.md` le dice cómo trabajar aquí. Para empezar puedes pedirle:

> Lee MAPA.md y COLABORAR.md. Crea una rama con mi nombre y explícame cómo está montado el sistema de salas antes de cambiar nada.

Dile también que de `main` sale la web pública: que trabaje en tu rama, pase `npm test` y no una nada a `main` sin que tú lo hayas probado.

## 9. Qué se puede hacer ahora
- Jugar partidas enteras y apuntar qué salas son demasiado fáciles o difíciles. La dificultad de las salas con varios enemigos aún está sin ajustar: está en `roguelike/partida.json`.
- Más formas de sala, en `roguelike/plantillas.js`, y estilos nuevos en `escenario/estilos/`.
- Animaciones de movimientos, en `combate/animaciones.js`.
- Pantallas de crianza y de enseñar movimientos: los datos están, falta dónde usarlos.

Antes de empezar algo grande, habladlo o abrid una «issue» en GitHub para no hacer los dos lo mismo.

## Problemas frecuentes
| Pasa esto | Prueba esto |
|---|---|
| «No se pudo arrancar» en la ventana negra | El juego ya está abierto en otra ventana. Ciérrala |
| Pantalla en negro o un cambio que no se ve | Ctrl + F5. Si sigue, abre la consola con F12 y mira el error |
| `npm test` falla y no sabes por qué | Lee la línea `not ok`: el nombre de la prueba dice qué ha dejado de cumplirse |
| Git no te deja subir | ¿Has aceptado la invitación? ¿Estás en tu rama y no en `main`? |
