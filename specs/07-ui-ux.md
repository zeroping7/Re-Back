# 07 · Interfaz, experiencia y estilo

## Principios

1. **Ambiente de taller de juguetes** en los menús (como el frente de Re-Volt): el coche gira en una peana dentro
   de un taller 3D con banco de trabajo, panel de herramientas, estanterías y una lámpara cálida.
2. **Arcade y legible**: tipografía gruesa en cursiva, números grandes, contraste alto (blanco con sombra sobre
   paneles azul noche), acentos amarillo/naranja.
3. **Pulgares primero**: horizontal; controles grandes abajo (≥ 80 px), nada importante en las esquinas
   superiores salvo botones pequeños; todo se toca, nada requiere precisión.
4. **Pocas pantallas, siempre con vuelta atrás** y sonido al pulsar.

## Paleta y tipografía

| Uso | Valor |
|---|---|
| Fondo de paneles | azul noche `#101533` con transparencia |
| Acento principal | amarillo `#ffd23f` |
| Botón principal | degradado naranja `#ffb347 → #ff6a00` |
| Éxito / peligro | verde `#7dff8a` / rojo `#ff5252` |
| Tipografía de títulos y números | **Russo One** (OFL, incluida en el paquete) en cursiva |
| Texto | system-ui |

## Pantallas y flujo

```
Inicio (toca para empezar)
 └─ Menú principal: Carrera (disciplinas; en la columna Carrera: Carrera rápida · Campeonato · Contrarreloj · Batalla) · Garaje · Opciones
     ├─ Carrera rápida → circuito, coche (solo los tuyos), vueltas, rivales, dificultad → Carga → Carrera → Resultados (+🪙)
     ├─ Campeonato → copa (Bronce/Plata/Oro) → coche → 3 carreras con clasificación entre medias → Podio final (+🪙)
     ├─ Contrarreloj → circuito, coche → Carga → Vueltas libres con récord y estrella oculta
     ├─ Garaje → comprar/vender, usar, mejoras, ficha del coche (clase, motor, tracción, peso)
     └─ Opciones → sonido, música, dirección (botones/inclinación), acelerar solo, cámara, calidad (sin ajustes de conducción: se quitaron para evitar trampas, UI-ANTITRAMPAS)
```

| ID | Requisito | Estado |
|---|---|---|
| UX-01 | Menú principal, preparar carrera, garaje, opciones, pausa, resultados | ✅ |
| UX-02 | Listas de tarjetas deslizables con el dedo | ✅ |
| UX-03 | **Taller 3D** detrás de los menús con cámara que se mueve despacio y vistas por pantalla (general en el menú, cerca del coche al elegir, podio) | ✅ |
| UX-04 | **Pantalla de carga** con modo, nombre del circuito, descripción, barra animada y un consejo; compila los shaders antes de empezar | ✅ |
| UX-05 | Tipografía arcade (Russo One), botones en cursiva con brillo, animación de entrada de los menús | ✅ |
| UX-06 | **Campeonato**: selección de copa con candados/trofeos, clasificación entre carreras (dos columnas: carrera y copa) y **podio 3D** con los 3 primeros y confeti | ✅ |
| UX-07 | Opción **acelerar solo** (gas automático; el freno sigue funcionando) | ✅ |
| UX-08 | Botón de **cámara** en carrera: Normal → Lejos → Parachoques (también en Opciones; se guarda) | ✅ |
| UX-09 | Monedas visibles en los menús y premio animado en resultados | ✅ |
| UX-10 | **Previews** en las tarjetas de coche (render 3D del modelo) y de circuito (vista aérea del trazado con los coches en la salida) en vez de un color; imágenes en `public/previews/`, generadas con `node tests/previews.mjs`; si falta una, se usa el color | ✅ |
| UX-11 | **Fantasma** en Contrarreloj: coche translúcido que repite tu mejor vuelta en ese circuito y variante (se guarda en el móvil) | ✅ |
| UX-12 | **Repetición** al acabar la carrera: botón en resultados; cámaras de TV a ras de suelo junto a la pista que cambian con cortes, alguna toma aérea y de persecución; explosiones repetidas; se sale tocando o con B | ✅ |
| UX-13 | **Variantes de circuito**: Normal, Al revés (se abre con la Copa Plata) y Espejo (con la Copa Oro); récords y fantasmas por variante | ✅ |
| UX-14 | **Batalla de la Estrella**: arena cerrada; la estrella aparece en el centro, quien la lleva gasta su reloj (60 s); se roba tocando al que la lleva; gana quien vacía su reloj; rivales con IA de persecución/huida | ✅ |
| UX-15 | **Arena de batalla rehecha**: rampas de mesa (subida, plataforma, bajada) con pasillo libre delante y detrás; bloques solo en las islas entre pasillos | ✅ |
| UX-16 | Lista de relojes de la batalla arriba a la derecha, bajo los botones, compacta: no tapa el centro de la pantalla | ✅ |
| UX-17 | **Arena con looping y subida a la mesa**: rampas sin plataformas sueltas encima; looping de juguete (con velocidad ≥12 entra "en el carril" y lo recorre entero, turbo en la entrada); suelo → silla → mesa → bajada al suelo, todo enlazado; cajas de energía también en la silla y la mesa (`tests/loop.mjs`, `tests/arena.mjs`) | ✅ |
| UX-18 | Chocar con las esquinas o paredes ya no recoloca el coche: solo si se sale de verdad del escenario (+6 u) o vuelca | ✅ |
| UX-24 | **Batalla: rampas macizas**: las rampas de la arena son cuñas cerradas hasta el suelo (sin hueco debajo donde atascarse) (`tests/arena.mjs`, fotos `tests/arenashot.mjs`) | ✅ |
| UX-25 | **Batalla: looping con física**: se entra a cualquier velocidad; al subir se pierde velocidad por la gravedad y al bajar se gana; gas y freno cuentan; si arriba no hay velocidad para que la fuerza centrífuga sostenga el coche (v²/r + g·cosθ < 0) se despega y cae. Rizo de radio 4,5; turbo de entrada 1,4 s (justo para darlo a fondo) (`tests/loop.mjs`: con turbo lo dan los 4 coches; sin carrerilla se caen) | ✅ |
| UX-26 | **Batalla: la IA sube a lo alto**: rutas de subida (`nav` de la arena) a la caja, la silla y la mesa (por la silla o por la rampa de la mesa); alineada con la rampa no esquiva; la estrella sale la mitad de las veces arriba (caja, silla o mesa) (`tests/climb.mjs`: quieto arriba con la estrella, la IA te la roba en < 45 s en las 3 zonas) | ✅ |
| UX-27 | **Paredes de la habitación**: la cara física está delante del zócalo (antes el coche se metía en el zócalo y se veía medio cortado); vale para todos los circuitos con habitación (`tests/walls.mjs`: de frente, en diagonal y con turbo, 0 u dentro) | ✅ |
| UX-28 | **Batalla con 5 o 10 rivales** (se quitan 1 y 3; ajuste propio `bRivals`, aparte del de carrera). 11 salidas en la arena, nombres y colores para 10 rivales. Con 11 coches el reloj es de 30 s y la protección tras coger la estrella crece con los coches (1 + 0,15·(n−4) s) para que no se eternice (`node tests/racesim.mjs arena 10 1`) | ✅ |
| UX-29 | Opción «Sensibilidad» de la dirección (60 %, 80 %, 100 %, 125 %, 150 %) en Opciones y en la pausa; se guarda. Escala el giro máximo y la rapidez del volante (botones, mando e inclinación: menos grados para giro completo) en Carrera, Drift y Obstáculos; solo el jugador (petición #82). Al pulsar, queda marcada la opción elegida en Opciones y en la pausa (`tests/segclick.mjs`) | ✅ |
| UX-31 | Dirección con slider (petición #85-86). Opciones › Dirección: Flechas, Barra, Flotante, Inclinar (el botón 🎮 del HUD las recorre). **Barra fija**: abajo a la izquierda, la posición del dedo respecto al centro es el giro (−100 %…100 %). **Flotante**: zona invisible en la mitad izquierda; donde se apoya el pulgar es el centro y 80 px a cada lado = giro completo. En los dos, al soltar vuelve a recto; funciona a la vez que los pedales (multitáctil); la Sensibilidad se aplica igual. Vale para las tres disciplinas (`tests/sliderui.mjs`, `tests/slidertouch.mjs`) | ✅ |
| UX-32 | Menú (petición #89): el botón **Jugar** pasa a llamarse **Carrera**; la **Batalla de la Estrella** se quita del menú principal y va como 4.º modo en la columna Carrera del selector de disciplina (← vuelve al selector). Garaje y Opciones en una fila | ✅ |
| UX-33 | Menú principal: botón **Online** bajo Carrera, deshabilitado («Pronto») hasta que exista el online (NET-08) | ✅ |
| UX-34 | **Foto en las tarjetas de La maqueta** (petición #93): las dos tarjetas de La maqueta (subida y bajada) muestran su foto del circuito, como el resto (`public/previews/track-senda.webp`, generada con `tests/previews.mjs`). Criterio: en Obstáculos las tarjetas de La maqueta ya no salen con el color liso | ✅ (pendiente de ver en móvil) |
| UX-35 | **Quitado el botón «🎛 Ajustar derrape»** (petición #95) de preparar carrera y de la pausa; la pantalla de ajuste ya no es accesible | ✅ |
| UX-36 | **Mando de la radio** arriba en el centro del marcador: ⏮ anterior · ⏸/▶ pausar/seguir · título y autor · ⏭ siguiente (AUD-16). Se oculta si la música está apagada o no hay canciones | ✅ |
| UX-19 | **Coche libre en preparar carrera, campeonato y garaje**: paneles en el 58 % izquierdo de la pantalla; la cámara del taller desplaza la imagen para centrar el coche en el 42 % derecho, sin que lo tape ninguna lista. Cada coche nuevo arranca la peana mostrando el frente en 3/4 | ✅ (falta probar en el móvil) |
| UX-20 | **Versión en la pantalla de inicio y en el menú principal** (abajo a la derecha, p. ej. `v1.0.123`): la pone el CI (`1.0.<nº de ejecución>`, la misma que el APK); en local sale `dev` | ✅ |
| UX-21 | **«Más coches» vuelve a su sitio**: si el garaje se abre desde «Más coches» (preparar carrera o campeonato), «Usar este» devuelve al menú de origen con el coche elegido y «←» también vuelve ahí (no al menú principal) | ✅ |
| UX-22 | **Botón 🔧 Garaje en cada coche** de preparar carrera y campeonato: abre el garaje directamente en ese coche (lo deja seleccionado); «←» y «Usar este» vuelven al menú de origen | ✅ |
| UX-23 | **Quitar / poner mejoras compradas nivel a nivel** en el Taller: botones «−» y «+» por mejora; ● montado, ◌ comprado pero quitado, ○ sin comprar. Solo cuentan los niveles montados (medidores de garaje y tarjetas, y la carrera). No se pierde lo pagado; comprar un nivel nuevo lo monta; vender el coche borra el estado. Guardado en `profile.inst` (migra el `off` anterior). Los medidores topan en 5 (p. ej. aceleración de la Pulga con 1 nivel de Motor) | ✅. El marcador de monedas solo se anima si el dinero cambia |

## Marcador en carrera

| ID | Requisito | Estado |
|---|---|---|
| HUD-01 | Arriba izquierda: posición grande, vuelta, tiempo actual, mejor vuelta, salud 🔧, minimapa | ✅ |
| HUD-02 | Tiempo de la **última vuelta** | ✅ |
| HUD-03 | Caja del arma sobre los pedales con icono y **munición**; se toca para disparar | ✅ |
| HUD-04 | Velocímetro abajo en el centro | ✅ |
| HUD-05 | Mensajes centrales: 3-2-1-¡YA!, última vuelta, sentido contrario, récord, estrella encontrada | ✅ |

## Controles

| ID | Requisito | Estado |
|---|---|---|
| CTL-01 | Botones ◀ ▶ ▲ ▼ grandes con vibración | ✅ |
| CTL-02 | Inclinación del móvil (calibra al activar) | ✅ (sentido sin verificar en móvil) |
| CTL-03 | Teclado: flechas/WASD, E/Intro arma, R recolocar, P/Esc pausa, C cámara | ✅ |
| CTL-04 | **Mando** (Gamepad API, Bluetooth/USB): stick izq. o cruceta = volante analógico, RT/A acelerar, LT/B frenar, X/RB disparar, LB mirar atrás, Y cámara, Select recolocar, Start pausa. Al usar el mando se ocultan los botones táctiles (vuelven al tocar la pantalla) | ✅ |
| CTL-05 | **Menús con mando**: cruceta/stick mueve un foco visible entre botones, A pulsa, B atrás (o reanudar en pausa), Start empieza; en el APK el botón B no cierra la app; Start pulsa el botón principal (¡A correr!) | ✅ (B en APK sin verificar con mando real) |
| CTL-06 | **Mirar atrás** mientras se mantiene: botón 👀 táctil, tecla Q, LB o pulsar el stick derecho | ✅ |
| CTL-07 | **Stick derecho** mueve la cámara: izquierda/derecha gira alrededor del coche, arriba/abajo sube o baja; al soltar vuelve sola | ✅ |
