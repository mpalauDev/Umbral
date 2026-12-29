# Umbral

Roguelite de criaturas en pixel art isométrico. Combates por turnos de dos contra dos, pisos generados y captura con bolas. El juego base trae 1025 criaturas genéricas y huecos para 326 formas alternativas; los nombres, los datos y los dibujos se ponen con mods.

## Jugar
- **Windows:** doble clic en `JUGAR.bat`. Se abre en el navegador; cierra la ventana negra para apagarlo.
- **Mods:** copia la carpeta o el `.zip` en `mods`, o impórtalo desde «Mods» en el título. Para ver las 38 criaturas originales, copia ahí `mods-ejemplo/criaturas-de-umbral`. Cómo se hacen: [MODS.md](MODS.md).
- **Editar las fichas de las criaturas:** «Editar fichas» en el título o en el Umbrario del Refugio (o `EDITOR.bat`). Guarda en tu mod, nunca en el juego base.
- **Elegir o importar un catálogo de criaturas:** doble clic en `CATALOGOS.bat`, o el enlace «Catálogo» del título.
- **Otros sistemas:** `python3 -m http.server` en esta carpeta y abre `http://localhost:8000`. Así los mods se importan en `.zip` desde el título.

Abrir `index.html` directamente no funciona.

## Dónde está cada cosa
[MAPA.md](MAPA.md) dice qué archivo tocar para cada tipo de cambio. Cómo funcionan los catálogos: [contenido/LEEME.md](contenido/LEEME.md).

## Colaborar
Cada persona trabaja en su propia rama y abre un pull request. La guía completa, desde cero: [COLABORAR.md](COLABORAR.md).
