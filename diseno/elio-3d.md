# Elio · astrónomo errante

Modelo 3D de prueba del entrenador rival `orbita`, basado en su sprite original `entrenadores/sprites/orbita.png`. Tercera versión con bordados, broche y flequillo en capas, más fiel al boceto de 64 píxeles: tocado bajo y ladeado con luna y estrella, flequillo violeta abundante, postura abierta, manga clara, cinturón y capa asimétrica de puntas. Esfera armilar más prominente, núcleo azul/violeta y armazón dorado. Conserva una escala de rival normal, no de jefe ni portador jugable.

- `entrenadores/elio-3d.js`: modelo tridimensional con el escultor nativo de Umbral (14.795 vértices, 20.934 triángulos, 15 huesos). Incluye respiración, capa y sombrero móviles, y esfera que gira y se eleva al gesticular.
- `diseno/elio-3d.png`: tres vistas rasterizadas en CPU con una aproximación al pixelado del juego, no una captura de partida.
- `pruebas/elio-3d.test.js`: comprueba malla, pesos, escala y poses independientes.

La ficha, el sprite y el comportamiento del rival no se han cambiado; pendiente de aprobación y validación visual en el juego.
