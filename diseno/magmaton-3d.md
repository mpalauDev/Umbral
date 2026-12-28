# Magmatón · prototipo 3D

Prueba de una criatura enemiga: el coloso de magma del catálogo original de ejemplo (sprite 36). Se conserva la silueta de dragón bípedo, cuernos negros, armadura de obsidiana, grietas de magma, puños, garras y llamas. El modelo se crea con el escultor nativo de Umbral; no requiere dependencias ni texturas externas.

- `criaturas/magmaton-3d.js`: modelo tridimensional con 17 huesos, 21.287 vértices y 35.208 triángulos. Incluye una pose de reposo y gesto de ataque, con movimiento de mandíbula, cola, brazos y llamas.
- `diseno/magmaton-3d.png`: tres vistas, renderizado de la malla en CPU con una aproximación al pixelado del juego. No es una captura de una partida.
- `pruebas/magmaton-3d.test.js`: geometría, escala, pesos y animación independiente.

Por ahora no sustituye al sprite ni modifica el combate; falta probar el aspecto dentro del motor y decidir si se usa este estilo en los demás enemigos.
