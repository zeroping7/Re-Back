# 04 · Circuitos

## Reglas de diseño

| ID | Regla | Estado |
|---|---|---|
| CIR-01 | Ancho de pista 7 u pequeñas (≈14 u de mundo); radio mínimo de curva ≈4 u; separación entre tramos ≥14 u (`tests/layout.mjs`) | ✅ |
| CIR-02 | Vuelta de 40-60 s: circuitos largos y con muchas curvas | ✅ |
| CIR-03 | Elevación solo con **cuestas** (perfil coseno, simples o dobles suaves) y **rampas** de salto; sin escalones (FIS-20) | ✅ |
| CIR-04 | Las cuestas llevan el mismo suelo que el circuito (UV del suelo); las rampas, su material (libro, cartón, tablones) | ✅ |
| CIR-05 | Placas de turbo colocadas solas en las rectas más largas, lejos de curvas, rampas y salida (`autoBoosts`) | ✅ |
| CIR-06 | 2-3 zonas de derrape en curvas (encerado / fregado / barro) | ✅ |
| CIR-07 | **Decorado despejado** (estilo Re-Volt): como mucho un grupo de objetos sueltos por circuito; decorado lejos de la pista; bordes bajos y sobrios con muro invisible alto | ✅ |
| CIR-08 | **Carteles de flechas** automáticos en el exterior de las curvas cerradas (radio < 9), con los colores de cada circuito | ✅ |
| CIR-09 | Detalles animados de ambiente que no estorban (tren, gato, globos, mariposas…) | ✅ |
| CIR-10 | Una **estrella oculta** por circuito para el modo Contrarreloj, en un sitio que requiera saltar o salirse de la trazada: flota en el vuelo del salto de la rampa (2 muestras tras la cima, 1,6 u por encima) y se coge pasando a menos de 2,4 u, así que hay que saltar a fondo y por el centro. Si ya es tuya se ve transparente | ✅ |
| CIR-11 | Texturas con relieve (mapas de normales): parqué, baldosas, césped, tierra, barro, agua animada | ✅ |
| CIR-12 | **Superficies realistas** (`surfaceTex`): barro con charcos brillantes, roderas y piedras; suelo fregado con película de agua, pasadas de fregona y espuma; cera con remolinos de abrillantadora; bordes irregulares y extremos difuminados; agua con doble capa de ondas y orilla de barro húmedo | ✅ |
| CIR-13 | **Efectos al pisar superficies**: barro → grumos lanzados por las ruedas, vaho, huellas marrones al salir y la carrocería se mancha de barro (desde abajo); charco → corona de salpicadura al entrar, abanicos de agua por rueda, ondas en el agua, huellas mojadas y gotas al salir; el agua lava el barro; fregado → estela pulverizada y huellas húmedas; cera → destellos y marcas claras al patinar. Prueba: `node tests/surfaces.mjs` | ✅ |
| CIR-12 | Los decorados se colocan solos fuera de la pista (`circuit.spot`) | ✅ |

## Circuitos

| ID | Circuito | Longitud (mundo) | Elementos | Objetos sueltos | Estado |
|---|---|---|---|---|---|
| salon | **El salón** | ≈930 u | rampa-libro, túnel bajo la mesa, 3 cuestas, suelo encerado, tren de juguete, gato, robot, globos | bolos | ✅ |
| super | **Supermercado** | ≈1255 u | serpentina por 4 pasillos (cajas, eslalon, salto de cartón, neveras) con 4 horquillas y vuelta por el lateral con cuesta y túnel de cereales; charco en la horquilla este y agua de las neveras | latas | ✅ |
| jardin | **Jardín** | ≈1360 u | recta de meta larga con badén doble, curvón rápido por la valla, zona técnica entre parterres con cambio de rasante ciego, recta trasera con salto, eses de vuelta por el oeste | balón de playa | ✅ |

## Circuitos nuevos (petición 15)

| ID | Requisito | Estado |
|---|---|---|
| CIR-20 | **Museo de noche**: suelo de mármol pulido muy brillante, vitrinas, columnas, esqueleto de dinosaurio low-poly, luces de vitrina y foco de vigilante | ✅ |
| CIR-21 | **El muelle**: tablones de madera sobre el agua al atardecer, cajas, barcas, cuerdas, gaviotas y charcos | ✅ |
| CIR-22 | **Parque infantil**: arena (derrapa), suelo de caucho, tobogán-rampa, columpios, balancín y arenero | ✅ |
| CIR-23 | **Pistas al revés y en espejo**: se generan solas desde cada circuito (mismo decorado; rampas y cuestas giradas para el nuevo sentido; espejo invierte mundo y físicas) | ✅ |
| CIR-28 | **Espejo sin fallos de textura**: al fusionar las mallas estáticas (`mergeStatic`) se gira el sentido de las caras cuando la matriz tiene determinante negativo (antes desaparecían suelo, paredes y carteles); el texto de carteles, latas, cajas y libros se dibuja ya invertido en espejo para que se lea bien (`fillTextM`). Prueba: `node tests/mirror.mjs <circuito> mirror 4` | ✅ |
| CIR-24 | **Rampa de salto con rampa de aterrizaje**: subida que lanza, plataforma corta y bajada simétrica, sin caras verticales; sirve en los dos sentidos. La estrella oculta queda en el aire sobre la plataforma | ✅ |
| CIR-25 | **El salón sin curvas cerradas ni parpadeos**: la S de la derecha tiene radio ≥ 7 (con pista de 7 no se cierra el borde interior); la cuesta va en una recta, no sobre una curva; los bordes siguen la pendiente (sin escalones entre bloques); rampas y cuestas ganan al suelo en profundidad (sin parpadeo de textura al despegar y aterrizar). Criterio: por el carril interior (−0,7…0,6) el coche no baja de 20 km/h en la S | ✅ |
| CIR-26 | **Rampas y cuestas sin parpadeo**: la malla sube hasta 1,5 cm solo donde casi toca el suelo (extremos), sin `polygonOffset` fuerte (tapaba marcas, manchas y la cinta de tierra del jardín); la malla no proyecta sombra (sin acné); el sol sigue al coche ajustado a la rejilla del mapa de sombras (sin hormigueo); plano cercano de cámara 0,25. Jardín: la rampa vuelve a verse de tierra | ✅ |
| CIR-27 | **Bordes sin escalones en curvas cerradas**: cada tramo del borde se parte en trozos de ≤ ~5° (mismo color); así por el interior de una curva no hay bloques girados 30° entre sí | ✅ |
| CIR-29 | **Superficies que se ven desde la cámara de juego** (circuitos de Carrera): los charcos del jardín y del muelle van a lo largo de la pista y dentro de los bordes (antes iban atravesados y se salían), con orilla mojada; agua, fregado y cera usan reflejo rasante reducido (`specularIntensity`) para que el entorno no los blanquee; fregado con charcos azules de borde marcado; cera más opaca y en el museo con tono ámbar. Prueba: `node tests/zoneview.mjs` (también `VARIANTS=mirror,rev`) | ✅ |
| CIR-31 | **Supermercado rediseñado**: tres estanterías forman cuatro pasillos que se recorren en serpentina (pasillo de cajas con badén doble y latas, horquilla con charco, eslalon, horquilla en la cabecera de ofertas, salto de cartón, horquilla, pasillo de neveras con agua) y vuelta por el lateral con cuesta. Prueba: `node tests/racesim.mjs super 3 2` (también `:rev` y `:mirror`) y `node tests/overlap.mjs super` | ✅ |
| CIR-32 | **Rediseño del resto de circuitos y turbos en la entrada de recta**: Jardín, Museo, Muelle y Parque (Carrera) y La cocina encerada y El garaje (Drift) con trazado nuevo. Turbos (`autoBoosts`) en todos los de Carrera (también el salón): se colocan unas muestras después del final de una curva, con recta larga por delante y nunca en rampas, lomas cortas, charcos ni sobre la salida; al revés se recalculan en su propia entrada de recta. Prueba: `node tests/racesim.mjs <circuito> 3 2` (y `:rev`), `node tests/overlap.mjs <circuito>` | ✅ |
| CIR-30 | **Decorado en el mismo sitio al revés**: si `straightest` no encuentra tramo válido (todo cae en cuestas o rampas) usa la fracción inicial en los dos sentidos. Antes, en El salón al revés la mesa-túnel caía a media cuesta y el coche no cabía debajo. Prueba: `node tests/samespot.mjs salon salon:rev` (misma posición) y `node tests/racesim.mjs salon:rev 3 2` | ✅ |

## Ideas futuras

- Más escenarios a escala de juguete: museo, juguetería, garaje, barco (📝).
- Variantes de circuito en sentido inverso (📝).
