# Umbral: cómo trabajar en este repositorio
- Lee `MAPA.md` antes de abrir código: dice qué archivo tocar para cada cambio. Las líneas son muy largas: busca con `grep -n` y recorta con `cut -c1-300`.
- Trabaja en una rama, nunca en `main`. El flujo está en `COLABORAR.md`.
- Es una web estática: módulos ES, sin compilar y sin dependencias. No añadas ninguna.
- Al tocar `motor/`, `contenido/`, `paquetes/` o `roguelike/`, pasa `npm test`.
- El juego base solo lleva contenido propio o genérico. No metas nombres, textos ni imágenes de otras marcas. Eso va en `mods/`, que Git ignora: no lo subas ni lo copies fuera de ahí.
- El código no nombra criaturas, movimientos ni habilidades concretos. Los `id` de `paquetes/` no se cambian: las partidas guardadas dependen de ellos.
- Un mod es solo datos e imágenes. Nunca ejecutes nada que venga de uno, y escapa sus textos antes de ponerlos en HTML.
- Textos y comentarios, en español.
