# Portadores del Umbral — 8 nuevos personajes jugables

Bocetos originales para ampliar la selección, sin sustituir las skins actuales. El mundo es isométrico y el farol es parte de la identidad de todos los personajes. Los modelos finales deben conservar el esqueleto, las animaciones, el alcance de interacción y los choques del protagonista (véase `refugio/skins.js`).

| Personaje | Silueta y paleta | Habilidad exclusiva |
| --- | --- | --- |
| Vésper del Eclipse | Armadura de obsidiana, capa granate rasgada, cabello plata, máscara y farol violeta | **Marca del verdugo**: una vez por combate, el primer impacto dañino de tu equipo contra un rival con menos del 30% de PS inflige un 25% más de daño. |
| Aurelia, Custodia del Sol | Yelmo coronado por un sol, placas marfil y oro, capa azul, farol dorado | **Último amanecer**: una vez por planta, la primera criatura de tu equipo que fuera a caer por un ataque directo queda a 1 PS. |
| Nerea, Señora del Abismo | Abrigo verde petróleo, placas de concha, respirador de latón y farol turquesa | **Purga de sal**: una vez por combate, evita el primer estado alterado negativo aplicado a una criatura de tu equipo. |
| Kairos, Relojero del Vacío | Gabardina azul oscura, engranajes de bronce, farol de reloj de arena | **Segunda oportunidad**: una vez por planta, permite renovar las opciones de mejora de entrenador antes de confirmar la elección, cuando haya alternativas disponibles. |
| Vulkan, Maestro de la Forja | Armadura de basalto y cobre, delantal pesado, grietas de magma y farol-horno | **Temple de hierro**: el primer consumible curativo individual de hasta 10 de ceniza usado en combate en cada planta no se gasta. No aplica a bolas, llaves ni objetos equipables. |
| Sylva, Guardiana del Bosque Antiguo | Corona de astas, armadura de corteza, manto de musgo, farol-semilla verde | **Raíces vivas**: en el primer cambio voluntario del equipo de cada combate, la criatura que entra recupera hasta un 12% de sus PS máximos. No revive criaturas. |
| Astra, Cartógrafa Estelar | Capa de constelaciones, plata y azul noche, sombrero y farol con anillo orbital | **Lectura del laberinto**: una vez por planta, revela el tipo de una sala adyacente accesible todavía inexplorada, sin abrirla ni dar recompensas. |
| Morvan, Médico de las Sombras | Capucha esmeralda, máscara marfil, bufanda espectral y farol verde pálido | **Toxina espectral**: el primer tic de daño residual de veneno o quemadura causado por el equipo en cada combate hace un 50% más de daño. No altera el daño directo. |

## Criterios de implementación

- Elegir portador en el refugio, antes de comenzar la expedición; mantener las siete skins anteriores.
- Se trata de una clase/rasgo pasivo único, no de una lección de entrenador ni de un don de medalla. Las habilidades actuales no cambian.
- Registrar cargas por combate/planta, con reinicio explícito en el límite correspondiente; persistir el portador y las cargas relevantes en las partidas.
- Separar datos de personaje y lógica de efectos; no vincular las reglas a nombres propios.
- Mostrar nombre, descripción, habilidad, condición y usos restantes en español. Los efectos de batalla deben producir una señal visible.
- Conservar la silueta chibi del personaje y los colores de su farol y no añadir dependencias.
- Antes de activar estas clases, crear pruebas de cada regla, comprobar partida guardada, cambios de planta y posible modo de dos jugadores. Los porcentajes son provisionales y deben ajustarse tras pruebas de juego.

## Integración

Los ocho portadores se consiguen en Entrenadores del Refugio por misión o compra permanente con ceniza. El nuevo Vésper del Eclipse tiene un identificador distinto del Vesper original. Los modelos usan el mismo esqueleto y shader del juego (`refugio/portadores.js`); los rasgos se registran en `roguelike/rasgos.js`. Los usos se vinculan al portador elegido al iniciar la expedición y se guardan por planta o combate. El catálogo no tiene una categoría de rareza para consumibles, por lo que Temple de hierro usa un límite de precio.

![Vista previa de las esculturas de los ocho portadores](portadores-modelos.png)

*Vista isométrica hecha a partir de las mallas reales en pose de reposo; la iluminación de esta lámina es de previsualización, no una captura del juego.*
