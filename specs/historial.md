# Historial de peticiones y decisiones

**Archivado (dic 2026): ya no se actualiza.** Las peticiones nuevas van en una línea de `../CHANGELOG.md`.
Todo lo que el usuario pidió hasta entonces, en orden, y lo que se decidió. Las specs reflejan el estado actual.

| # | Petición del usuario | Decisión / resultado |
|---|---|---|
| 1 | Crear el juego y la fase 1 en una casa, sin parar | Vite + Three.js + Rapier + Capacitor; coche RC con suspensión, circuito "El salón", CI web + APK |
| 2 | La descarga del APK no termina | APK válido; se publica también en GitHub Pages para descarga directa |
| 3 | Ajuste preferido: tracción trasera 90, freno 10, giro 0,3 | Pasan a ser los valores por defecto |
| 4 | Modelo del coche más realista | Buggy 1:10 con suspensión animada, neumáticos de tacos, llantas |
| 5 | Hacer el resto del juego siguiendo la esencia | Fases 2-5: IA, vueltas, armas, 3 circuitos, 5 coches, menús, música, APK final |
| 6 | Coches más lentos; pistas el doble de anchas y largas | Velocidad 25; mundo de los circuitos escalado ×2 |
| 7 | Más curvas, algo más estrechas, menos cajas y obstáculos, detalles divertidos, mejores modelos y más coches | Trazados nuevos, ancho 7, 2 puntos de cajas, detalles animados, 4 coches nuevos (9 en total) |
| 8 | Compra/venta de coches, mejoras con dinero del juego, empezar con los peores, modelos más reales | Monedas, garaje, mejoras, 60 % al vender; carrocerías suavizadas y más detalles |
| 9 | ¿Se puede jugar en el navegador? | Sí; Pages pasa a publicarse con GitHub Actions |
| 10 | Arreglar el deslizado de tarjetas; objetos para interactuar; cuestas; zonas de derrape controlables; más velocidad y menos agarre | Tarjetas deslizables, objetos sueltos, cuestas, zonas de derrape, turbos, vel. 29 y agarre 3,0/2,6 |
| 11 | Quitar escalones en cuestas y rampas; turbos lejos de curvas; físicas lo más parecidas a Re-Volt; deformación y salud; circuitos más largos; mejores texturas | Superficies continuas sin aristas internas, turbos automáticos en rectas, motor eléctrico y suspensión blanda, abolladuras y salud, circuitos ~1,7× más largos, texturas con relieve |
| 12 | Actuar como experto UI/UX y ambientación para parecerse lo máximo a Re-Volt; quitar objetos con los que se choca; implementar SDD con todo lo hablado | Specs creadas (esta carpeta) y CLAUDE.md. Hecho: decorado despejado, flechas en curvas, cajas de energía, 3 armas nuevas (cohetes ×3, pulso, bola de acero), copas Bronce/Plata/Oro con podio 3D, estrella oculta por circuito, ficha de coche (clase, motor, tracción, peso), rivales por clase, 3 cámaras, acelerar solo, taller 3D en los menús, tipografía arcade, carga con consejos, ambiente sonoro por circuito, motores de rivales y sonido nitro |
| 13 | Preview de coche y circuito al elegir en vez de un color; soporte para mando | UX-10, CTL-04, CTL-05 |
| 14 | Mejorar efectos al pasar por agua, barro, etc. y texturas más realistas | CIR-12, CIR-13 |
| 15 | Aplicar las mejoras propuestas: fantasma, repetición, música por circuito, 3 circuitos, coches nuevos y secreto, Batalla de la Estrella, pistas al revés/espejo, Copa Platino; mirar atrás y cámara con stick. Editor y multijugador, para más adelante | UX-11..14, CTL-06/07, COC-04/05, CIR-20..23, AUD-09, ECO-09; REF-18/19 📝 |
| 16 | Barro/agua demasiado incontrolables al girar; rehacer la arena de batalla (rampas tapadas); rampas de salto con aterrizaje (al revés se bloqueaba); freno + giro parado hacía andar el coche | FIS-21..23, CIR-24, UX-15 |
| 17 | La lista de rivales y tiempos de la batalla tapa el centro | UX-16 |
| 18 | Quitar la plataforma de arriba de las rampas de la batalla; looping tipo pista de juguete y rampas para subir a mesa/silla bien comunicadas; no recolocar al chocar con esquinas; cohetes que explotan contra uno mismo | UX-17, UX-18, OBJ-20 |
| 19 | Online fluido, gratis y para 8-10 jugadores | Servidor propio en Oracle Cloud Always Free (Madrid) con WebSocket + Caddy; NET-01..08 |
| 20 | Mejorar el sonido de todos los motores y quitar los ajustes de conducción (velocidad, etc.) para evitar trampas | AUD-10, AUD-11; panel ⚙ eliminado (02-fisicas, 07-ui-ux) |
| 21 | Icono nuevo de la app (propuesta A: buggy rojo saltando sobre rayos naranjas, título amarillo), original | PLA-05 |
| 22 | Dirección demasiado sensible/brusca en todos los coches; que gire más porque en parado cuesta maniobrar | FIS-24 (giro ×1,6 en parado), FIS-25 (entrada de dirección más progresiva) |
| 23 | Dos modalidades nuevas con sus circuitos y coches: Drift (por puntos) y Obstáculos (en solitario y con rivales); se desbloquean con copas; algunos coches actuales valen en ellas; adaptar los menús | [11-disciplinas.md](11-disciplinas.md): DIS-*, DRI-*, OBS-*, DCO-*, DEC-* |
| 24 | Drift: curvas más seguidas y pista la mitad de ancha. Obstáculos: no era eso; se busca algo tipo *crawler park* (fotos de referencia) | DRI-08 rehecho; obstáculos en conversación |
| 25 | Coches de drift parecidos a los RC de drift reales (fotos), con mucha aceleración y patinando al salir; circuitos de drift con aspecto de pista RC real y detalles que den inmersión | DCO-02 rehecho, DRI-09, DRI-10 |
| 26 | Salida aún más bestia; física lo más parecida a un RC de drift real; poder hacer giros de 360º y trompos; las marcas de derrape se cortaban | DRI-04 rehecho (giroscopio y sobreviraje con gas), DRI-10, DRI-11, FIS-35 |
| 27 | Obstáculos tipo crawler park (fotos): trial con tiempo + penalizaciones; rivales a elegir (fantasmas, por turnos o chocando); escenarios interior, jardín y feria; quitar escritorio y fregadero | CRW-01..08 (pendiente) |

## Preferencias del usuario

- Trabaja **solo desde el móvil**; Claude programa, sube y publica; el usuario prueba y da feedback.
- Respuestas **breves y concisas**, en español.
- Mantener `PROGRESO.md` y estas specs al día.
- Objetivo principal: **parecerse lo máximo posible a Re-Volt**.
| 28 | En los menús de carrera rápida y garaje los paneles tapan el coche y se ve de espaldas/de lado: que se vea por delante y completo | UX-19 |
| 29 | Mostrar el número de versión en la pantalla de inicio y que se actualice solo | UX-20 |
| 30 | El prototipo de obstáculos no gusta (césped plano, pista ancha, tres piezas sueltas). Rehacerlo como crawler park de las fotos: un solo camino, obstáculos obligatorios, física de crawler realista, estructura A→B con checkpoints, una ambientación por circuito (empezando por la maqueta sobre mesa) | CRW-01, CRW-09..12 |
| 31 | La maqueta es demasiado fácil: obstáculos más seguidos, arena que frene y con montículos, rocas y troncos aleatorios mucho más densos, escalones ×4, rampa y puente más altos, puente más estrecho | CRW-13 |
| 32 | Más difícil aún: escalones ×2 (24 peldaños), +50 troncos, rampa ×2, arena ×2 montículos (alturas muy distintas), vado ×2 rocas, cuesta +32, jardín +50 (tamaños muy distintos) | CRW-14 |
| 33 | Eliminar los coches Rayo, Bólido y Grillo | ✅ |
| 34 | Que cabra, oruga, yeti y morsa tengan modelo 3D propio (CRW-06) | ✅ |
| 35 | Quitar Rally y Espejo de Obstáculos; cuesta y jardín de rocas mucho más empinados | ✅ |
| 36 | Vado mucho más profundo; puente tibetano más estrecho, largo, alto y sin barandillas | ✅ |
| 37 | Al elegir coche con «Más coches» desde la carrera, «Usar este» debe volver al menú de la carrera y «atrás» no debe ir al principal | UX-21 ✅ |
| 38 | Clips en todas las curvas de los circuitos de drift; explicar el handling de drift actual y añadir un botón para ajustarlo solo en Drift | DRI-12, DRI-13 ✅ |
| 39 | Salón: parpadeo azul de textura en el salto y aterrizaje de la rampa de salida; la segunda curva tiene un escalón y, tomada por dentro, el coche se queda clavado | CIR-25 ✅ |
| 40 | Súper: el primer salto parpadea de textura al despegar y aterrizar; a veces el juego se para un instante al usar un arma | CIR-26, OBJ-TIRON ✅ |
| 41 | Salón: la rampa seguía parpadeando y quedaba un escalón en la curva por dentro; Jardín: la primera rampa pasó a ser de madera (debe ser como antes) y una textura del borde parpadea | CIR-26, CIR-27 ✅ |
| 42 | Parque infantil: mantener la textura de rampa de antes (caucho, no la del tobogán) | CIR-26 ✅ |
| 43 | Pista de Drift algo más ancha (5,5 → 6,6) para derrapar sin chocar; sonidos de tierra y agua más realistas (sonaba como un chasquido); anotar que siempre se diga el número de versión | DRI-08, AUD-12, CLAUDE.md ✅ |
| 44 | Jardín: la puerta marrón oscuro de la fachada de la casa parpadea (solapada con una ventana): quitarla | CIR-26 ✅ |
| 45 | Valores de drift probados por el usuario pasan a ser los de fábrica (rear 0.08, front 0.12, hb 0.15, latGrip 0.01, power 0.65, gyro 0.2, spinP 1.85, spinK 0, wobHz 4) | DRI-13 ✅ |
| 46 | No consigo un buen manejo de drift: que se pueda derrapar con mucho ángulo, divertido pero con algo de dificultad. Rediseño completo por ángulo | DRI-14 ✅ |
| 47 | No gusta el manejo del drift: rehacerlo desde cero, parecido a un coche real (como Assetto Corsa) pero más fácil y divertido | DRI-15 ✅ |
| 48 | Drift: al chocar (aunque sean golpes pequeños, no el roce) la puntuación pendiente se pierde; animación de la puntuación rompiéndose en rojo | DRI-16 ✅ |
| 49 | Aplicar los sonidos de motor RC (8 sonidos: 4 nitro y 4 eléctricos, aprobados por el usuario) a cada coche según su tipo de motor, sin repetir; donde falte, cambiar un poco el tono | AUD-13 |
| 50 | Ajustar el rendimiento de los coches normales y de drift (no Obstáculos) para que cuadre con los medidores: investigar y proponer; luego «aplícalo todo» y dejar marcada la versión anterior por si hay que volver (rama `backup-v1.0.56-antes-rendimiento`) | COC-06, COC-07, DRI-17 |
| 51 | Botón en cada coche del menú previo a la carrera que lleve al garaje; en el taller poder quitar o añadir las mejoras ya compradas | UX-22, UX-23 ✅ |
| 52 | Las mejoras se deben poder quitar/poner una a una (nivel a nivel) como al comprarlas, y el coche debe comportarse según las montadas | UX-23 ✅ |
| 53 | El marcador de dinero no debe animarse al quitar/poner mejoras, solo al comprar o vender | UX-23 ✅ |
| 54 | El modo espejo tiene muchos fallos de textura: arreglarlos todos | CIR-28 ✅ |
| 55 | Retocar la Furgo en el visor 3D: quitar los guardabarros (aletas), añadir parabrisas y arreglar el parpadeo del cristal lateral; luego subirlo al juego | COC-17 ✅ |
| 56 | Retoques desde el visor 3D: Rally con aletas planas, Flecha y Bisonte sin aletas, alerón del Bisonte más alto, barra de focos del Yeti pegada al techo, y neumáticos sin hueco con la llanta ni centro hundido (afecta a casi todos los coches) | COC-18, COC-19 ✅ |
| 57 | Más retoques desde el visor 3D: Saeta, Katana, Patín y Trompo sin guardabarros; guardabarros del Yeti curvados y más bajos; alerón delantero de la Fórmula adelantado; escape solo en los coches nitro y no en los eléctricos | COC-20, COC-21 ✅ |
| 58 | Eliminar la Saeta del juego, no la queremos | COC-22 ✅ |
| 59 | Humo de escape realista en los coches nitro: a ralentí algo de humo, al subir revoluciones menos humo pero con más fuerza, desde 1/3 de revoluciones nada, y al bajar de 1/3 vuelve a empezar; por todos los escapes de cada coche | COC-23 ✅ |
| 60 | Quitar los guardabarros del Rally y subirlo | COC-24 ✅ |
| 61 | Circuito de obstáculos: quitar los nombres al llegar a cada obstáculo y los carteles, pero mantener los checkpoints internos | CRW-17 ✅ |
| 62 | La maqueta: convertirla en un tramo de A a B con pendiente de 30° de principio a fin, en zigzag por una montaña, manteniendo los obstáculos; si falla, el coche rueda cuesta abajo; solo coches de Obstáculos | CRW-18 ✅ |
| 63 | La maqueta a 20° en lugar de 30° y el par de los coches como estaba antes | CRW-19 ✅ |
| 64 | La maqueta: bajar la cuesta a 15° y mantener el resto | CRW-20 ✅ |
| 65 | La maqueta: el suelo de alrededor parpadea | CRW-21 ✅ |
| 66 | La maqueta: mejorar todo el apartado visual para que parezca una maqueta de montaña, sin cambiar nada de lo que hay | CRW-22 ✅ |
| 67 | La maqueta: mejorar la experiencia visual del trayecto desde el coche (suelo, rocas…) lo más realista posible sin cambiar nada | CRW-23 ✅ |
| 68 | Actualizar la vista del mapa de La maqueta para que se vea como es ahora | CRW-24 ✅ |
| 69 | Salón: rampa con el parqué del suelo, turbos fijos colocados con el visor y cuestas grandes en el tramo central | — ✅ |
| 70 | Batalla de la estrella: coches atascados bajo las rampas, looping automático, IA no sube a lo alto, coches que se meten en las paredes, 4 coches más. Uno a uno | UX-24 ✅, UX-25..28 📝 |
| 70 | Salón: mover un turbo y las armas con el visor de circuitos | — ✅ |
| 71 | Batalla: looping con física real (si vas lento te caes) | UX-25 ✅ |
| 72 | Batalla: la IA no sube a las zonas altas (si te quedas arriba ganas); que la estrella a veces salga arriba | UX-26 ✅ |
| 73 | Batalla: al ir contra las paredes el coche desaparece hasta la mitad | UX-27 ✅ |
| 74 | Batalla: rivales a elegir 5 o 10 (quitar 1 y 3) | UX-28 ✅ |
| 75 | Obstáculos: al llegar a meta (subiendo y bajando) el coche da marcha atrás | CRW-27 ✅ |
| 76 | Sonido de derrape en suelo duro (también caucho; no en jardín ni sobre agua, tierra o aceite) y marcas más realistas | AUD-14, FIS-36 ✅ |
| 77 | Revisar la economía: ganar dinero, comprar coches y desbloquear coches y circuitos, ni muy fácil ni muy lento. Ritmo de 4–5 h para los coches de Carrera, circuitos bloqueados, partida reiniciada, online con monedas más adelante. Nota para revisarla al añadir coches o circuitos | ECO-02, ECO-04, ECO-06, ECO-10..14 ✅, ECO-15 📝 |
| 78 | Conservar las partidas avanzadas al cambiar la economía (no borrar coches ni progreso) | ECO-14 ✅ |
| 79 | Parado, marcha atrás con la dirección girada no responde; a baja velocidad, freno + zigzag acelera. Chirrido de neumáticos con un sonido real | FIS-37, FIS-38, AUD-15 ✅ |
| 80 | Carrera: el coche va muy estable pero en curvas cerradas al derrapar es imposible de controlar y siempre hace trompo. Primero derrape suave, anti-trompo y gas que endereza; luego deslizamiento progresivo y ruedas más pequeñas | FIS-39..43 ✅ |
| 81 | Obstáculos: que los coches no se frenen tanto al soltar el acelerador y subir la altura de los bajos | CRW-28, CRW-29 ✅ |
| 82 | Ajuste en Opciones para la sensibilidad de la dirección | UX-29 ✅ |
| 83 | El selector de sensibilidad no marca el valor elegido | UX-29 ✅ (también Música) |
| 84 | Con botones táctiles (sí/no) el giro es muy brusco: investigar la mejor opción y añadir una ayuda que adapte el giro de forma progresiva. Solo coches de circuito | FIS-44, UX-30: publicado en v1.0.97 y retirado (ver #85) |
| 85 | No gusta cómo responde la v1.0.97: volver a la v1.0.96 y sustituir los pulsadores de giro por un slider | Vuelta a v1.0.96 ✅ · slider UX-31 ✅ |
| 86 | Implementar los dos sliders (barra fija y flotante) y conservar las flechas, a elegir en Opciones | UX-31 ✅ |
| 87 | Otro tramo de obstáculos con los objetos que ya tenemos: cuesta bastante empinada, curvas entre objetos, muy divertido. Elegido: volcán, mezcla de eses + horquillas + caracol, 18-20°, 12-13 obstáculos | CRW-30, CRW-31, ECO-16 ✅ |
| 88 | Revisar los circuitos (menos Drift y Obstáculos): charcos que no se ven y posibles fallos en tierra u otras superficies | CIR-29 ✅ |
| 89 | Cambiar la UI: la Batalla de la Estrella dentro de Jugar, y el botón Jugar pasa a llamarse «Carrera» | UX-32 ✅ |
| 90 | Botón «Online» debajo de Carrera, deshabilitado por ahora | UX-33 ✅ |
| 91 | Poder cambiar el color del coche con un selector de toda la gama, guardado y para todos los coches | COC-25 ✅ |
| 92 | Poder cambiar también el color de las llantas | COC-25 ✅ |
| 93 | Mejorar las tarjetas de UI: poner la foto de La maqueta (Obstáculos) en las tarjetas de selección de circuito | UX-34 ✅ |
| 94 | Subir la altura de los coches de Drift salvo la Flecha (opción 3 de la preview) | COC-26 ✅ |
| 95 | Quitar el botón de ajustar derrape y poner la nueva altura de Drift en la peana y en las tarjetas | UX-35, COC-26 ✅ |
| 96 | Mejora de suspensión (niveles 1-3): comprable, baja el coche y endurece la suspensión; afecta a pista y peana; todos los coches menos los de Obstáculos; precio medio-caro | COC-27, ECO-17 ✅ |
| 97 | Enlace web con dinero infinito para probar todo; darlo siempre junto a la web normal y el APK en cada versión | PLA-10 ✅ |
| 98 | Sensibilidad de la dirección relativa a la velocidad: estable a alta velocidad y ágil en lento, en circuito, batalla y drift, teniendo en cuenta la Sensibilidad elegida | FIS-45 ✅ |
| 99 | Más grados de giro de las ruedas en parado en coches de circuito | FIS-46 ✅ |
| 100 | Comportamiento coherente con ids de circuito desconocidos y quitar restos de El escritorio y El fregadero | PLA-11, CRW-07 ✅ |
| 101 | En el salón el aceite no se veía (quedaba enterrado bajo la cuesta) aunque sí afectaba | OBJ-21 ✅ |
| 102 | Revisar que no pase lo del aceite con otros efectos en los circuitos de Carrera: la bola de agua atravesaba las cuestas; manchas de suelo, marcas y salpicaduras ya iban bien | OBJ-22 ✅ |
| 103 | Botón en el menú de pausa para cambiar el agarre y la rigidez lateral de los coches de circuito | FIS-47 ✅ |
| 104 | Curva de neumático tipo simulador (agarre máximo y caída al pasarse), con barras en el panel de agarre | FIS-48 ✅ |
| 105 | Valores de fábrica del agarre: 1.15/1.2, rigidez 0.9/0.9, curva 5.5° / 0.4 / 5° | FIS-48 ✅ |
| 106 | El salón al revés: una mesa impide pasar | CIR-30 ✅ |
| 106 | Agarre delantero de fábrica a 1.2 | FIS-48 ✅ |
| 107 | Rediseñar el circuito del supermercado (como diseñador de circuitos) | CIR-31 ✅ |
| 108 | Rediseñar el resto de circuitos (menos salón y Obstáculos) y turbos siempre a la entrada de recta, lejos de curvas en los dos sentidos | CIR-32 ✅ |
| 109 | Los dos circuitos de drift se parecen: El garaje con trazado tipo óvalo con carrusel | DRI-10 ✅ |
| 110 | Como experto en coches RC: que los coches de Carrera se sientan más reales, cada uno con su personalidad (rama `coches`, fusionada en main) | FIS-49, COC-29 ✅ |
| 111 | Pack de coches realistas: primer coche (descapotable de diseño propio, preview «Viento») subido al juego; precio y desbloqueo se deciden cuando estén todos | COC-30 ✅ |
| 112 | Pack «Calle»: segundo coche, hot hatch de 3 puertas (preview «Chispa») subido al juego; precio y desbloqueo después | COC-31 ✅ |
| 113 | El hot hatch tapaba al buggy Chispa (mismo id): renombrarlo y conservar los dos | COC-31 ✅ (ahora «Brío») |
| 114 | Pack «Calle»: tercer coche, cupé GT 2+2 (preview «Cierzo», ruedas a ras de la aleta) subido al juego; precio y desbloqueo después | COC-32 ✅ |
| 115 | Música sin derechos estilo Dover / Tony Hawk y una radio arriba en el centro para cambiar de canción o pausar | AUD-16, UX-36 ✅ |
| 116 | Pack «Calle»: cuarto coche, compacto de 3 puertas (preview «Brisa», redondeado) subido al juego; desbloqueo después | COC-33 ✅ |
| 116 | Quitar la música del juego y dejar solo la radio (se añadirán más canciones) | AUD-16 ✅, AUD-07/09 retiradas |
| 117 | Añadir a la radio 5 canciones punk/grunge de Pixabay | AUD-16 |
| 118 | Pack «Calle»: quinto coche, berlina de rally 4x4 (preview «Siroco», ruedas más hacia fuera) subida al juego | COC-34 ✅ |
| 118 | Meter 2 canciones de Pixabay (Pop Punk Rock, Grunge Punk) y bajar la música durante la carrera | AUD-16 ✅ |
| 119 | Pack «Calle»: desbloqueo con la Copa Plata y Brisa de regalo, precios, Copa Calle, cuenta propia, coches más grandes, sonido de gasolina, previews nuevas; arreglar el tirón al elegir la Brisa | PAK-01..03, COC-35, AUD-17 ✅ |
| 119 | Bajar más la música en carrera | AUD-16 ✅ |
| 120 | Revisar el agarre de todos los coches de Carrera con referencia 1,55/1,75 (Cierzo al tope), cada uno con su carácter; la IA igual que el jugador en Difícil y menos en los otros niveles | FIS-50 ✅ |
| 121 | Referencia final: Cierzo al tope probado con 1,55/1,85 en la pausa; adaptar al resto y que la pausa muestre el agarre real | FIS-50, FIS-51 ✅ |
