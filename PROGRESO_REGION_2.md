# Región II, Akari: cómo va

Rama `feature/region-2`. No se une a `main` sin permiso expreso de Aaron.

## Trabajo completado
- **Regiones.** Albor (la de siempre) y Akari, definidas en datos. Partidas independientes, partidas antiguas convertidas solas, dos regiones más en la niebla.
- **Exterior del Refugio.** Puerta del jardín, casa, jardín, río, puente con su escena, puerto, capitán, mapa y viaje en barco.
- **Akari.** Nueve plantas con su ambiente, criaturas 152 a 251 con contenido propio, 95 de cada 100 salvajes de la región, ocho líderes, campeona con seis criaturas, ocho rivales, encuentros y objetos clave.
- **Día y noche.** Cuatro momentos, uno cada tres salas nuevas.
- **Herencia.** Seguir viaje tras Albor, con ruleta. Una criatura por jugador.
- **Lugares legendarios.** Pagoda, remolino, torre y santuario, con tres errantes.
- **Hardcore.** Caídas para siempre, memorial, medallas negras y doradas, un entrenador y un aspecto por región, estandartes y jefe secreto.
- **Salón de la Fama** y premios por completar regiones seguidas.

## Archivos principales
Los nuevos: `roguelike/regiones.json`, `regiones.js`, `viaje.js`, `lugares.js` y `parajes.js`; `refugio/exterior.js`, `piezas-exterior.js`, `fuera.js`, `paseo.js`, `salon.js`, `vencedores.js` y `viaje.css`; `interfaz/mapamundi.js`; `escenario/oriental.js`, `parajes.js` y `estilos/akari.json`; `herramientas/base-251.json`, `gente-akari.mjs` y `pincel.mjs`; los dibujos de la gente de Akari en `entrenadores/sprites/`; las pruebas `regiones`, `dia`, `hardcore`, `lugares`, `importes` y `exterior`. La lista completa, con `git diff --stat main...feature/region-2`. Qué hace cada uno, en `MAPA.md`.

## Decisiones técnicas
- Una región es un tramo de plantas seguidas. No hay un segundo juego: las salas, los combates y los menús son los mismos.
- Lo ganado se guarda en `meta.regiones`, con versión. Lo que falta por recoger de un viaje (`meta.continua`) también, así que cerrar el juego no lo pierde.
- El juego base lleva criaturas propias. Las de otras marcas van solo en el mod de cada uno. Por eso la tercera ciudad se llama Koban: el nombre pensado al principio era de una marca.
- Las sombras y el Hardcore no se juntan (decisión de Aaron).
- El exterior es una sola escena y se crea al salir. Al volver a entrar se libera.
- Los lugares legendarios se sortean con la semilla de la partida, y todos tienen solución siempre.

## Pruebas
**Automáticas:** `npm test`, 433 de 433.

**Vistas en el juego**, en el navegador de escritorio:
- La puerta cerrada y su escena al abrirse, el exterior, entrar y salir de casa cuatro veces, el puente, el capitán, el mapa, el barco y la llegada.
- Las cuatro fases del día. Los cuatro lugares con su combate, ganando, y el santuario también perdiendo. Las errantes: huir, volver con las heridas y capturarlas.
- Hardcore: caídas, memorial, jefe secreto y final de Akari con dos regiones seguidas.
- Dos jugadores: viaje, combate en la pagoda, y herencia siguiendo a Akari en Hardcore.
- Con pantalla de móvil y toques simulados: exterior, Salón, mapa, pagoda, remolino y santuario.
- Con un mando simulado: del título a la primera sala de Akari.

**Rendimiento**, a 1280 × 720 en el PC de Aaron, ocho salas de la primera planta de cada región:

| | Dibujar un fotograma | Llamadas |
|---|---|---|
| Albor | 5,9 a 7,8 ms | 85 a 123 |
| Akari | 5,7 a 7,1 ms | 105 a 147 |
| Refugio | 4,8 a 5,2 ms | 60 |
| Exterior | 5,2 a 5,8 ms | 68 a 91 |

Entrar y salir del exterior no acumula geometría ni texturas.

## Pendiente
- Probar en un móvil y con un mando de verdad. Solo están simulados.
- Jugar Akari entera, de principio a fin y sin trucos, para ajustar la dificultad. Las plantas se han visto por separado.
- Regiones III y IV: solo aparecen en el mapa, cerradas.

## Errores conocidos
- Ninguno abierto.

## Próximo paso exacto
Que Aaron pruebe la versión de prueba y diga qué cambiar. Cuando dé permiso, unir `feature/region-2` a `main`.

## Cómo probarlo
1. Abre el juego con una partida que ya tenga Albor completada.
2. En el Refugio, «Salir al jardín», cruza el puente, habla con el capitán y elige Akari.
3. Dentro de la partida, «···» lleva a cada lugar especial y gana el combate en curso.

Para añadir otra región, `REGIONES.md`.
