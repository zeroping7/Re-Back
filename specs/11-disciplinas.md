# 11 · Disciplinas: Carrera, Drift y Obstáculos

El juego se organiza en **3 disciplinas**. Cada una tiene sus circuitos, sus coches, sus modos y su copa.
Las monedas y el garaje son comunes. Código: `src/disciplines.js`.

| Disciplina | Se abre con | Cómo se gana | Armas |
|---|---|---|---|
| 🏁 Carrera | Desde el principio | Llegar primero | Sí |
| 💨 Drift | Copa Bronce (entre los 3 primeros) | Más **puntos** de derrape | No |
| 🧗 Obstáculos | Copa Plata (entre los 3 primeros) | Mejor tiempo / llegar primero | No |

## Menús

| ID | Requisito | Estado |
|---|---|---|
| DIS-01 | Menú principal: **Carrera**, Garaje, Opciones (UX-32). "Carrera" abre el selector de disciplina: 3 columnas, cada una con sus modos. Las bloqueadas enseñan el candado y qué copa las abre | ✅ |
| DIS-02 | Dentro de una disciplina el flujo es el de siempre (circuito → coche → opciones). Las listas de circuitos, coches y copas salen **filtradas** por disciplina | ✅ |
| DIS-03 | **Garaje con pestañas** por disciplina. Cada disciplina recuerda su último coche usado | ✅ |
| DIS-04 | Al abrirse una disciplina se **regala su coche básico** (Drift: Patín · Obstáculos: Cabra) y se avisa en el podio | ✅ |
| DIS-05 | Pantalla de carga, pausa y resultados adaptados (puntos en Drift, medallas en los modos en solitario) | ✅ |

## Drift

| ID | Requisito | Estado |
|---|---|---|
| DRI-01 | **Puntos**: mientras el coche va de lado (ángulo > 12º, a más de 7 u/s, con ruedas en el suelo) suma `velocidad · ángulo · 6` por segundo en un **combo** | ✅ |
| DRI-02 | **Multiplicador** ×1 → ×5: sube uno cada 1,6 s de derrape seguido; se mantiene si se enlaza otro derrape antes de 1 s | ✅ |
| DRI-03 | El combo **se cobra** al acabar el derrape (1 s sin ir de lado). **Se pierde** con un golpe fuerte o al recolocar el coche. Solo suma puntos **avanzando por la pista** (no vale dar vueltas en un sitio). Girar de culo o en trompo no corta el combo | ✅ |
| DRI-04 | **Física de RC de drift con giroscopio** (`DRIFT` en `src/car.js`): tracción trasera y ruedas duras (agarre trasero ×0,13, delantero ×0,2); el volante gira el coche; **el gas lo cruza más** (sobreviraje, más cuanto más cruzado y con más volante): con gas y volante a tope sin contravolante se va a ~55º y bailando; **contravolante + gas** lo sujeta (~30º); soltar volante lo endereza (giroscopio 0,55 en el jugador, 1 en la IA); el gas sostiene la velocidad aunque patine. Anti-trompo suave a partir de 66º salvo que se busque el trompo. Medido con `tests/driftprobe.mjs` (scripts gas, counter, half, straight, spin, donut, launch)  (sustituida por DRI-14: el giroscopio ya no existe) | ✅ |
| DRI-05 | Modos: **Puntuación** (solo, 2 vueltas, medallas 🥉🥈🥇 por puntos) y **Duelo** (1-3 rivales, gana quien más puntos tenga al acabar las vueltas el jugador; a los rivales que no han acabado se les proyecta la puntuación) | ✅ |
| DRI-06 | Marcador: puntos totales, combo en curso con su multiplicador (parpadea al cobrarse o perderse) y, en Duelo, puesto por puntos | ✅ |
| DRI-07 | La IA derrapa: no levanta el gas en las curvas (el gas sostiene el derrape) y entra más rápido; no usa objetos. En simulación hace 2.400–8.700 puntos en 2 vueltas según el coche | ✅ |
| DRI-08 | Circuitos de drift **compactos y estrechos** (ancho 6,6 u desde la petición #43 (antes 5,5, que era la mitad del original); trazado encogido ×0,7 para que las curvas vayan seguidas), sin rampas, armas ni turbos: **La cocina encerada** y **El garaje** | ✅ |
| DRI-09 | **Pista de drift RC real**: suelo de losetas de plástico, pista pintada con líneas blancas y goma, bordes bajos blancos, **zonas de clip** numeradas en el exterior de las curvas (derrapar pegado al exterior da +150 + 50×multiplicador, una vez por paso), conos que se pueden tirar en el vértice, pilas de neumáticos, **tarima con pilotos gigantes** que siguen tu coche con la mirada, boxes con coches y cargadores, calle en miniatura (farolas, tiendas, máquinas) y pancartas/LED. Circuitos: **El club de drift** (de día) y **El garaje nocturno** (neones) | ✅ |
| DRI-10 | **El garaje distinto de La cocina**: óvalo con un carrusel enorme a la derecha (≈200° a radio casi constante, para derrapes largos), quiebro rápido en la recta de meta, chicane en la diagonal de vuelta y curva más cerrada al oeste. Prueba: `node tests/racesim.mjs garaje 3 2 patin` | ✅ |
| DRI-12 | **Clip en todas las curvas** de los circuitos de drift (antes solo las 6 más cerradas): misma zona rayada en el exterior, cartel numerado, conos y neumáticos; se puntúa igual (+150 + 50×multiplicador, una vez por paso) | ✅ |
| DRI-13 | **Ajuste del derrape** (solo en Drift): botón «🎛 Ajustar derrape» en la pausa y en la preparación de la carrera con deslizadores (agarre, dirección, gas y ángulo, giroscopio, salida, donut), efecto inmediato, guardado en el dispositivo, «Valores de fábrica» y «Copiar valores» (los cambiados van con `*`) para pasárselos a Claude. Código: `src/driftTune.js` → `globalThis.__DP` | ✅ |
| DRI-14 | Derrape por ángulo (modelo de la v1.0.53). **Sustituido por DRI-15**: no gustó el manejo | ❌ |
| DRI-15 | **Física de coche de drift realista pero fácil** (`src/driftPhysics.js`, a lo Assetto Corsa): neumático por rueda con curva de agarre (pico a ~13º y caída suave), reparto y transferencia de peso (frenar carga el eje delantero, acelerar el trasero), tracción trasera con elipse de fricción (el gas le quita agarre lateral a las traseras: sobreviraje de potencia), ruedas delanteras con **contravolante automático**, freno de mano (freno + giro: las traseras pierden agarre, se recupera solo al pasar de ~45º) y donut (gas + volante a tope parado). Ayudas para que sea divertido: el coche se endereza solo pasados ~57º (sin trompos ni espirales) y tiene más agarre en las salidas. Resultado: volante < 0,4 = curva con agarre (~18º); ≥ 0,45 con gas = derrape de 50-60º a ~15 u/s, radio ≈ 10; 0→20 u/s en 1,3 s. Rapier solo pone la suspensión. Panel «Ajustar derrape» con los parámetros nuevos. Medallas Cocina/Garaje 2500/5500/9000. Pruebas: `tests/driftprobe.mjs cocina patin s0.7\|hb\|donut\|launch` | ✅ |
| DRI-16 | **Golpes anulan el combo**: en Drift cualquier golpe (cambio brusco de velocidad ≥ 2,4 u/s en un paso, antes ≥ 6) pone la puntuación pendiente a 0; el roce con paredes no cuenta. La puntuación pendiente **se rompe en rojo** en el marcador: tiembla, aparece una grieta, el texto se parte en dos mitades que caen y salen fragmentos (`src/hud.js`, `.brk` en `style.css`). Medallas Cocina/Garaje 2000/4000/6500 | ✅ |
| DRI-17 | **Cada coche de drift rinde distinto**: `dk: {p, s}` en `src/cars.js` multiplica la potencia (`D.power`) y el giro del volante (`lock0`, `lockMin`, `steerRate`) en `driftPhysics.js`; el agarre base no cambia (se conserva el tacto de DRI-13/15); las mejoras Motor/Dirección/Ruedas ahora también actúan en drift (potencia, giro, agarre). Antes los 7 coches aceleraban y giraban igual (solo cambiaba la punta). Criterio: la sonda muestra diferencias ≥ 8 % en 0→15 y en giro entre el coche de menos y más acel./manejo, y el orden coincide con los medidores (COC-07) | ✅ |
| DRI-10 | **Salida de RC de drift**: mucho par (0→20 u/s en 0,67-1,0 s), las traseras patinan con humo y marcas, y la cola sale ~40-45º hacia un lado al azar y vuelve (sin dar la vuelta si no giras) | ✅ |
| DRI-11 | **Donuts y trompos**: parado (o despacio), gas + volante a tope = **donut** girando en el sitio (~3 vueltas en 6 s); en marcha, gas + freno + volante = **trompo** de 360º. Un 360º en marcha da +300 × multiplicador; un donut parado, +40 (máx. 3 por vuelta) | ✅ |

## Obstáculos

| ID | Requisito | Estado |
|---|---|---|
| OBS-01 | ~~Recorridos con barreras móviles~~ — sustituido por el crawler park (CRW) | ❌ Retirado |
| OBS-02 | Si te caes o te sales, el coche vuelve a la pista en el último punto (más rápido que en Carrera: 0,9 s fuera) | ✅ |
| OBS-03 | Modos: **Contrarreloj** (solo, 1 vuelta = recorrido completo, medallas por tiempo, fantasma de tu mejor vuelta) y **Carrera** (rivales a la vez, 2 vueltas) | ✅ |
| OBS-04 | La IA esquiva los obstáculos (fijos y móviles) cambiando de carril y frena antes de los estrechos | ✅ |
| OBS-05 | ~~Obstáculos móviles deterministas~~ — ya no hay obstáculos móviles | ❌ Retirado |
| OBS-06 | ~~Circuitos antiguos de Obstáculos~~ — sustituidos por La maqueta y El volcán | ❌ Retirado |

Nota de diseño: los recorridos son **circuitos cerrados** (salida y meta en el mismo sitio), no de A a B,
para reutilizar vueltas, minimapa, IA, recolocación y variantes al revés/espejo.

## Obstáculos 2.0: crawler park (aprobado, 📝 pendiente)

Lo de arriba (OBS-01, 05 y 06, retirados) **se sustituye** por un *crawler park*
como en las fotos de referencia del usuario: todoterrenos lentos y precisos superando obstáculos de madera,
troncos y roca. Decidido el 10-11-2026.

| ID | Requisito | Estado |
|---|---|---|
| CRW-01 | **Física de crawler** (`discTuning` y `Car.crawl`, solo en Obstáculos): velocidad máx. ~50 %, mucho par a baja velocidad, mucho agarre, suspensión de más recorrido y blanda, dirección lenta y precisa, **freno motor fuerte** (no se desliza hacia atrás en las cuestas), antivuelco más suave (puede volcar de lado) | ✅ |
| CRW-02 | **Obstáculos** (piezas reutilizables): puente tibetano de tablillas que se balancea, puente de troncos/rampa de dos raíles, escalones de madera, pila de troncos sueltos, cuesta de roca con escalones, obstáculo lateral (coche muy inclinado), pasarela elevada estrecha sin barandilla, banco de arena, túnel | 📝 |
| CRW-03 | **Trial**: recorrido por tramos con **puertas** (pares de postes) en orden. Resultado = tiempo + penalizaciones: puerta fallada, caerse de un obstáculo, salirse del recorrido, tocar un poste. Al caerse se vuelve al inicio del obstáculo | 📝 |
| CRW-04 | **Rivales a elegir** antes de empezar: fantasmas a la vez (no chocan), por turnos (cada uno su recorrido, se comparan resultados) o todos juntos chocando | 🚧 Por ahora: fantasmas (los coches no chocan entre sí en Obstáculos; falta el selector) |
| CRW-05 | **Escenarios**: tapete de tierra y césped en interior (piezas de madera), jardín exterior (tierra, arena, troncos, rocas, musgo) y montaje de feria en centro comercial (montaña de roca, puentes, pista alrededor) | 📝 |
| CRW-06 | Coches de Obstáculos rehechos como **crawlers** estrechos y altos (todoterrenos de escala con baca, faros, rueda de repuesto) | ✅ Modelos propios: Cabra (jeep abierto con barra y repuesto), Oruga (crawler ancho con cabrestante), Yeti (cabina alta, focos y cuernos), Morsa (colmillos y caja volquete); Tanque conserva el monster truck |
| CRW-07 | Se quitan los circuitos antiguos de Obstáculos y su código (piezas móviles de `kit.js` y `kin()` de `common.js`; `mulberry` pasa a `src/tracks/rng.js`) | ✅ |
| CRW-09 | **Circuito 1 · La maqueta** (`senda`): diorama sobre mesa (cortinas azules con luna al fondo, tapete de césped, montaña de roca en el centro, pinos y cinta de balizar). **Un solo camino estrecho** (2,6 u, ~4 coches de ancho) con muros de roca a los dos lados: no hay forma de esquivar los obstáculos, todos ocupan el ancho completo | ✅ |
| CRW-10 | **Obstáculos de La maqueta**, en este orden: 1 escalones de madera · 2 pila de troncos sueltos · 3 rampa doble de troncos · 4 puente de troncos cubierto (dos raíles) · 5 banco de arena · 6 vado de agua con rocas · 7 cuesta de roca · 8 jardín de rocas · 9 puente tibetano de tablillas sin barandilla. Orden y números vigentes tras CRW-13 (vuelta de IA ≈ 145 s; medallas 220/180/150 s) | ✅ |
| CRW-11 | **Puertas numeradas**: cada obstáculo empieza con una puerta (dos postes con bandera y número). Al cruzarla el marcador avisa «Obstáculo n/N». Si vuelcas, te caes o te sales **reapareces en la puerta del obstáculo en el que estabas** (no donde caíste) | ✅ |
| CRW-12 | Es un recorrido de **A a B con checkpoints**: 1 vuelta = el recorrido entero y la meta está donde la salida (el circuito se cierra para reutilizar IA, fantasma y minimapa) | ✅ |
| CRW-13 | **Retoques de dificultad de La maqueta** (petición #31): circuito más corto con obstáculos casi seguidos (1,3-4,5 u entre ellos) · 1 escalones ×4 de alto (12 peldaños, más empinados) · 2 troncos ×5+ aleatorios · 3 rampa de troncos más alta con troncos sueltos aleatorios · 5 arena blanda que frena (`fx.sand`) con montículos aleatorios de distinta altura · 6 vado lleno de rocas de formas y tamaños aleatorios · 7 cuesta de roca densa · 8 jardín de rocas mucho más denso y aleatorio · 9 puente más alto, rampas más largas y empinadas y calzada casi justa para el coche. Criterio: la IA sigue terminando sin atascos (`racesim senda`), vuelta de la IA ≈ 140-150 s sin reapariciones (coches de Obstáculos); medallas 220/180/150 s. Detalles: arena `fx.sand` (frena y resta agarre), raíles del puente con viga de colisión plana, puente tibetano 1,2 u de ancho con barranco bajo los lados | ✅ |
| CRW-14 | **Segunda subida de dificultad** (petición #32): 1 escalones al doble de alto con 24 peldaños · 2 +50 troncos · 3 rampa de troncos al doble de alta y más troncos encima · 5 arena con el doble de montículos y alturas muy dispares · 6 vado con el doble de rocas · 7 cuesta de roca +32 rocas · 8 jardín de rocas +50 rocas, unas mucho más grandes que otras. Criterio: la IA sigue terminando (`racesim senda` y `senda:rev` con cabra/oruga/yeti/tanque/rally); medallas recalibradas (270/220/180 s). Ajustes: suspensión mínima 0,48 en crawler (coches bajos como el Rally), troncos y rocas planas algo más bajos | ✅ |
| CRW-15 | Obstáculos sin Rally ni modo Espejo; cuesta de roca (altura 3,0, antes 1,2) y jardín de rocas (2,2, antes llano) mucho más empinados; rocas apoyadas con altura interpolada y menos salientes en pendiente. Todos los trepadores terminan en ambos sentidos | ✅ |
| CRW-16 | Vado hundido entre orillas altas: agua a 0,44 sobre el fondo (cubre casi las ruedas). Puente tibetano: 0,95 de ancho (antes 1,2), 12 de tablero (antes 8), altura 2,2 (doble), rampas de 6,5 y sin barandillas. Todos los trepadores terminan en ambos sentidos | ✅ |
| CRW-17 | **Sin nombres ni carteles en los obstáculos** (petición #61): al llegar a un obstáculo ya no sale «Obstáculo n/N · nombre» ni se ven postes/carteles «OBSTÁCULO n». Las puertas siguen como checkpoints internos (reaparición en el obstáculo en el que estabas, ambos sentidos) | ✅ |
| CRW-18 | **La maqueta pasa a ser un tramo de A a B en cuesta de 30°** (petición #62): camino en zigzag (recta, horquilla con el banco de arena, recta) subiendo a 30° de la salida (abajo) a la meta (arriba, ≈250 m de desnivel), sobre una montaña al aire libre. Obstáculos en el mismo orden y forma: los rígidos (escalones, troncos, rampa, puentes) se inclinan enteros con la pendiente; las rocas y la arena siguen el suelo; el vado es una poza horizontal. Una sola pasada (sin vueltas ni variantes al revés/espejo); al cruzar la meta se frena. Si el coche cae, rueda cuesta abajo; si se queda parado o volcado reaparece en el último obstáculo. Física crawler con más par (motor ×2,6). Criterio: los 5 coches de Obstáculos terminan (`racesim senda 3 1 cabra`, yeti), medallas 300/240/200 s | ✅ |
| CRW-19 | La maqueta: pendiente de **20°** (antes 30°) y par de los crawlers como antes de CRW-18 (motor ×1,15) (petición #63) | ✅ |
| CRW-20 | La maqueta: pendiente de **15°** (antes 20°), resto igual (petición #64) | ✅ |
| CRW-21 | La maqueta: el suelo de alrededor no parpadea (el prado se dibujaba en el mismo plano que la base de la montaña; ahora queda 0,6 por debajo) (petición #65) | ✅ |
| CRW-22 | **La maqueta parece una maqueta** (petición #66), solo visual y sin tocar camino, obstáculos ni física: la montaña pintada como escayola (vetas, flocado de hierba, pincel seco, nieve en la cumbre), ~400 árboles de espuma, cabañas y lago de resina al pie, base con marco de madera y placa de latón, fondo pintado curvado detrás, mesa de taller con botes de pintura, pinceles, taza, regla, cola y cúter gigantes, habitación con ventana y estantería, luz cálida | ✅ |
| CRW-23 | **La maqueta más realista vista desde el coche** (petición #67), solo visual: camino con textura de tierra compactada (roderas con taco, guijarros, grietas, bordes con hierba seca), rocas con relieve, grietas, líquenes y textura de granito (muros y obstáculos), guijarros sueltos y matas de hierba en el borde, ladera con grano y relieve fino, bruma suave para dar profundidad | ✅ |
| CRW-24 | Minimapa de los tramos A→B: solo dibuja de la salida (cuadro negro) a la meta (cuadro verde), sin la vuelta oculta (petición #68) | ✅ |
| CRW-27 | Tras cruzar la meta de un tramo A→B (subida y bajada) el coche se queda parado: se sujeta con freno (`hold`) en vez de pisar el freno, que con el coche parado metía marcha atrás (petición #75) (`tests/finishhold.mjs`) | ✅ |
| CRW-28 | Al soltar el gas, en llano el coche de Obstáculos rueda y se para en ~1,5 s (deceleración suave de 6 u/s²); en cuesta (> 3-7°) o casi parado se sujeta con el freno motor fuerte de antes (petición #81) (`tests/crawlprobe.mjs`) | ✅ |
| CRW-29 | Bajos más altos en Obstáculos: recorrido de suspensión ×1,5 (antes ×1,3, mínimo 0,55); altura libre +0,06-0,09 (Cabra 0,72, Oruga 0,76, Yeti 0,79) (petición #81) | ✅ |
| CRW-30 | **Circuito 2 · El volcán** (`volcan`, petición #87): maqueta de un volcán en el mismo taller (base con placa «MONTE BRASA», fondo de atardecer, basalto oscuro con grietas de lava que brillan, cráter con lago de lava y humo, árboles quemados, charcos de lava al pie). Tramo de A (abajo) a B (junto al cráter) con **cuesta de 18°** y **12 obstáculos con una curva entre cada dos**, usando solo las piezas de La maqueta: *eses al pie* 1 troncos · 2 escalones · 3 jardín de rocas; *horquillas en la ladera* 4 rampa de troncos · 5 banco de arena (en la horquilla) · 6 puente de troncos cubierto · 7 vado · 8 cuesta de roca; *caracol alrededor de la cima* 9 puente tibetano largo (tablero de 16) sobre un río de lava, sin rocas a los lados · 10 troncos (más y más largo) · 11 rampa de troncos larga y alta · 12 escalera al cráter. Como la cuesta es 3° más empinada que en La maqueta, las piezas rígidas son ~3° más tendidas y las jorobas algo más bajas (cuesta lo mismo subirlas). Las piezas del kit toman el largo de sus opciones (`crawlkit.js`), por defecto igual que antes. La vuelta oculta que cierra el circuito cruza el caracol: las piezas y la cuesta se localizan solo en el tramo recorrido. También **bajada** (`volcan:rev`, del cráter a la base). Medallas: subida 520/420/350 s, bajada 330/280/240 s (`revMedals`). Criterio: los 5 coches de Obstáculos terminan solos y en carrera, subiendo y bajando (`racesim volcan 0 1 <coche>` con `TMAX=1200`: Yeti ≈ 290 s, Oruga ≈ 300 s, Tanque ≈ 330 s, Cabra ≈ 460 s, Morsa ≈ 550 s; bajada ≈ 240-270 s); `node tests/trackinfo.mjs volcan` (radio mínimo 5, separación entre tramos ≥ 11,9). No entra en la Copa Obstáculos (pendiente de decidir con el usuario) | ✅ |
| CRW-31 | **Reaparecer por atasco sin bucle**: tras reaparecer por no avanzar, la cuenta empieza desde la puerta (antes había que volver al punto del atasco en 5 s —10 s el jugador— o se reaparecía otra vez aunque el coche fuera avanzando; pasaba en piezas largas). Tras la meta de un tramo A→B el coche del jugador ya no se recoloca cada 5 s mientras llegan los demás. Efecto en la simulación de La maqueta: Cabra 451 → 279 s y 47 → 9 reapariciones | ✅ |
| CRW-08 | Orden: primero el circuito 1 hasta dejarlo fino con el usuario; después los escenarios 2 (naturaleza volcánica con arroyo) y 3 (jardín/garaje gigante). Cada circuito tiene una sola ambientación coherente | 🚧 |

## Coches

| ID | Requisito | Estado |
|---|---|---|
| DCO-01 | Cada coche indica en qué disciplinas corre (`disc`). Los de siempre son de Carrera | ✅ |
| DCO-02 | Coches de **Drift** con aspecto de turismo RC de drift real (carrocerías bajas, kit ancho, caída negativa, llantas de radios, sin antena, sin marcas reales): **Patín** (descapotable, gratis al abrir), **Humo** (berlina cuadrada de los 80 con aletas anchas), **Trompo** (compacto bicolor de portón), **Bisonte** (deportivo americano con compresor) y **Katana** (cupé de los 90 con alerón) | ✅ |
| DCO-03 | Coches de **Obstáculos**: Cabra (gratis al abrir), Oruga, Yeti. Camiones lentos con ruedas grandes, suspensión larga y mucho agarre | ✅ |
| DCO-04 | Coches de Carrera que también valen: **Bólido y Flecha** en Drift (la Saeta se retiró, COC-22); **Tanque, Morsa y Rally** en Obstáculos | ✅ |
| DCO-05 | Los rivales de Drift y Obstáculos salen de los coches de esa disciplina | ✅ |

## Economía

| ID | Requisito | Estado |
|---|---|---|
| DEC-01 | **Medallas** en los modos en solitario: bronce 300 🪙, plata 600, oro 1.000 la primera vez que se consigue cada una; repetir sin mejorar da 60 / 150 / 250 según la medalla lograda en ese intento | ✅ |
| DEC-02 | Duelo de Drift y Carrera de Obstáculos pagan como una carrera normal (ECO-02) | ✅ |
| DEC-03 | **Copa Derrape** (cocina → garaje → cocina al revés) y **Copa Obstáculos** (La maqueta → La maqueta bajada): pruebas con puntos, premio 2.500 (Copa Derrape también 2.500) | ✅ |

## Medallas (valores actuales)

| Circuito | 🥉 | 🥈 | 🥇 | Referencia (IA con el coche básico, en solitario) |
|---|---|---|---|---|
| El club de drift | 2.000 pts | 4.500 | 8.000 | ~3.000 pts |
| El garaje nocturno | 2.000 pts | 4.500 | 8.000 | ~3.600 pts |
| La maqueta | 5:00 | 4:00 | 3:20 | — |
| El volcán | 8:40 | 7:00 | 5:50 | — |

**Calibración pendiente**: estos umbrales y el tacto del derrape salen de simulaciones con la IA
(`node tests/racesim.mjs`, `tests/driftprobe.mjs`), no de partidas reales: hay que ajustarlos con lo que
cuente el usuario al probar en el móvil.

## Pruebas

- `node tests/racesim.mjs <cocina|garaje> 3 2 patin` y `<senda|volcan> 3 1 cabra` (también `:rev`; El volcán con `TMAX=1200`): todos terminan.
- `node tests/overlap.mjs <circuito>`: el trazado no se pisa y lista las curvas más cerradas.
- `node tests/driftprobe.mjs cocina patin <gas|half|straight>`: ángulo, velocidad y radio del derrape.
- `node tests/disc.mjs` (Chrome headless): selector, preparación, garaje por pestañas, carreras y resultados. `?fast=N` acelera la carrera en modo prueba.
