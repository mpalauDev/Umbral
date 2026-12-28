# Doctor Vaho en 3D

Prototipo basado en el sprite y ficha originales de `peste`. Se mantienen la máscara de hueso, sombrero de ala ancha, tres plumas violetas, abrigo oscuro y matraz de niebla. El volumen y la altura siguen las proporciones chibi de Umbral. No se ha cambiado el sprite ni la lógica de rivales.

- `entrenadores/vaho-3d.js`: geometría nativa del escultor de Umbral, sin texturas externas; esqueleto de 14 huesos, 9.857 vértices y 17.228 triángulos. Animación de reposo y gesto con el matraz.
- `diseno/vaho-3d.png`: representación de esa misma geometría rasterizada en CPU con cámara isométrica y pixelado aproximados (no una captura del juego).
- `diseno/vaho-3d.html`: visor de prueba con el render del juego y tres vistas del personaje. Desde la raíz, iniciar el servidor HTTP del proyecto y abrir `/diseno/vaho-3d.html`. El visor no está conectado a la partida.
- `pruebas/vaho-3d.test.js`: verifica geometría, índices, pesos del esqueleto y pose independiente.

Pendiente de validación visual en navegador y aprobación antes de sustituir el sprite durante las partidas.
