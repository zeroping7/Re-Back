# 02 · Físicas y conducción

Objetivo: que conducir se sienta como un coche RC de Re-Volt: ligero, rápido al salir, saltarín, que derrapa
de forma controlable y que se recoloca fácil. Motor: **Rapier** (`DynamicRayCastVehicleController`) a 60 Hz fijos.

## Escala

| ID | Requisito | Estado |
|---|---|---|
| FIS-01 | 1 unidad ≈ 22 cm. Coche ≈ 2 u de largo. Los circuitos se diseñan en unidades "pequeñas" y se amplían ×2 (`trackDef.scale`); los coches no se escalan | ✅ |
| FIS-02 | Paso de física fijo 1/60 s con interpolación de la posición al dibujar; máximo 5 pasos por fotograma | ✅ |

## Coche

| ID | Requisito | Estado |
|---|---|---|
| FIS-10 | Chasis `roundCuboid` con centro de masas muy bajo (no vuelca en curva normal) | ✅ |
| FIS-11 | **Motor eléctrico tipo RC**: mucho par al salir que cae con la velocidad: `F = potencia · 1,25 · (1 − (v/vmax)^1,6)` | ✅ |
| FIS-12 | Suspensión blanda y saltarina por rueda (rayos); las ruedas ignoran bordes, coches y objetos sueltos | ✅ |
| FIS-13 | **Derrape**: freno + giro a más de 8 u/s reduce el agarre trasero y limita el giro sobre sí mismo para que sea controlable | ✅ |
| FIS-14 | Control en el aire (cabeceo con gas/freno, giro con dirección) y autonivelado suave | ✅ |
| FIS-15 | Se **endereza solo** si queda apoyado de lado a menos de 4 u/s; recolocación automática si vuelca 1,4 s | ✅ |
| FIS-16 | Rebotes contra muros y bordes (restitución 0,5, fricción 0,05) y entre coches (0,35) | ✅ |
| FIS-17 | **Peso por coche** (masa 6,5–11): potencia, freno, inercia, fuerza máx. de suspensión y control en el aire se escalan con la masa para que todos aceleren parecido, pero los pesados empujan más y las explosiones los mueven menos | ✅ |
| FIS-18 | **Tracción por coche**: reparto propio (`rearBias` del coche) relativo al ajuste base: `base + (coche − 90)` | ✅ |

### Parámetros base fijos (`src/tuning.js`; el panel ⚙ se quitó el 2026-11-09 para evitar trampas)

| Parámetro | Valor | Nota |
|---|---|---|
| Potencia | 145 | |
| Velocidad máx. | 29 u/s | |
| Tracción trasera | 90 % | elegido por el usuario |
| Freno | 10 | elegido por el usuario |
| Giro máx. | 0,30 rad | elegido por el usuario |
| Agarre del./tras. | 3,0 / 2,6 | "un poco menos de agarre" |
| Suspensión | dureza 30, compresión 2,2, extensión 2,8, recorrido 0,36 | blanda |
| Gravedad | 22 | saltos largos |
| Carga aerodinámica | 0,06 | |
| Control en el aire | 14 | |

Si cambian los valores por defecto se sube la clave de guardado para que se apliquen.

## Superficies y zonas

| ID | Requisito | Estado |
|---|---|---|
| FIS-20 | Cuestas y rampas **sin escalones**: malla continua subdividida con colisión `trimesh` + `FIX_INTERNAL_EDGES`; ocupan todo el ancho | ✅ |
| FIS-21 | Zonas de derrape (encerado, fregado, barro, arena): agarre delantero ×0,88 y trasero ×0,74 y giro sobre sí mismo limitado (2 rad/s): resbala pero se controla | ✅ |
| FIS-22 | Charco: frena con resistencia del agua (empuje contra la marcha), no con freno de ruedas (evita trompos) | ✅ |
| FIS-23 | Parado, **freno + giro no arranca** el coche (solo frena); la marcha atrás se mete con el freno solo y, ya yendo hacia atrás, se puede girar. La IA puede salir de atascos igual que antes | ✅ |
| FIS-24 | **Giro extra a baja velocidad**: en parado el ángulo de giro es ×1,6 y baja de forma lineal hasta ×1 a 6 u/s, para maniobrar mejor. Criterio: el radio de giro en parado es claramente menor y a velocidad de carrera no cambia | ✅ |
| FIS-25 | **Dirección menos brusca** (todos los coches): los botones tardan ~0,24 s en llegar al giro completo (antes 0,14 s); inclinación con ±32º y curva suave en el centro; mando con curva más suave. Criterio: toques cortos corrigen poco, mantener pulsado sigue dando el giro completo | ✅ |
| FIS-35 | **Marcas de derrape continuas**: tiras por rueda que no se cortan (aguantan parpadeos de 0,1 s, empiezan y acaban difuminadas, intensidad suavizada), van por encima de las cintas de pista y las más viejas se desvanecen poco a poco en vez de desaparecer de golpe. En drift marcan las cuatro ruedas al ir de lado y caben 7.000 tramos | ✅ |
| FIS-36 | **Marcas de neumático realistas**: huella más ancha con bordes suaves, surcos del dibujo a lo largo, grano de goma y vetas irregulares (coordenadas de huella en la tira); en el Jardín y La maqueta son surcos marrones de tierra en vez de goma (`tests/skidshot.mjs`) | ✅ |
| FIS-22 | Placas de turbo: empujón de 0,8 s | ✅ |
| FIS-23 | Charco: frena (velocidad máx. ×0,7) y salpica | ✅ |

## Daños (desviación DES-01)

| ID | Requisito | Estado |
|---|---|---|
| FIS-30 | Golpe fuerte (Δv horizontal > 5): daño `(fuerza − 0,22) · 22`; aterrizajes muy duros y explosiones también dañan | ✅ |
| FIS-31 | La carrocería se **abolla en el punto de contacto real** (punto de contacto de Rapier en coordenadas del coche) | ✅ |
| FIS-32 | Con menos salud: velocidad máx. ×(0,72 + 0,28·salud), potencia ×(0,85 + 0,15·salud), tira hacia un lado | ✅ |
| FIS-33 | Aspecto: pintura sucia y mate, antena doblada, humo gris → negro, fuego por debajo del 18 % | ✅ |
| FIS-34 | La reparación (objeto 🔧) devuelve salud y endereza parte de la chapa | ✅ |

## Criterios de aceptación

- `node tests/racesim.mjs <circuito> 3 2`: todos los coches terminan en los tres circuitos.
- Ningún coche se queda parado contra un escalón de rampa o cuesta.
- Recolocar nunca deja el coche dentro de una rampa (rayo hacia abajo).

## Marcha atrás y freno (12 nov 2026)

| ID | Requisito | Estado |
|---|---|---|
| FIS-37 | Parado, el freno mete la marcha atrás también con el volante girado (antes solo frenaba) | ✅ |
| FIS-38 | Freno + giro (derrape) nunca hace ganar velocidad: el motor solo mantiene las traseras girando mientras el coche pierde velocidad. Prueba: `node tests/reverseprobe.mjs` | ✅ |

## Derrape de Carrera sin trompos (13 nov 2026)

| ID | Requisito | Estado |
|---|---|---|
| FIS-39 | Freno + giro: el agarre trasero baja y sube en ~0,3 s (antes, de golpe). Una vez derrapando, sigue derrapando hasta soltar el freno o casi parar; antes, al bajar de 8 u/s frenaba las 4 ruedas con el coche cruzado y hacía trompo | ✅ |
| FIS-40 | Anti-trompo: con más de 40° entre el morro y la dirección real, la trasera recupera agarre y un par gira el morro hacia donde va el coche | ✅ |
| FIS-41 | Al dar gas tras el derrape, el coche se endereza solo (par suave hacia la dirección de avance) | ✅ |

Criterio: `node tests/spinprobe.mjs` (suelo plano, 7 coches de Carrera, 16-28 u/s, freno + giro corto, largo y gas + giro) sin trompos. Antes: 7 de 48; ahora: 0, con la misma cruzada al derrapar (20-45° a 22-28 u/s).
| FIS-42 | Menos «raíles» en Carrera: girando fuerte a velocidad, la trasera pierde hasta un 50 % de rigidez lateral y un 8 % de agarre (culea), sin actuar si ya hay anti-trompo; dirección más viva a velocidad (`steerFalloff` 0,03 → 0,022); estabilizador anti-vuelco 7 → 4,5 (Drift y Obstáculos sin cambios) | ✅ |
| FIS-43 | Ruedas en proporción más real (diámetro/batalla de ~0,5 a ~0,35-0,4): Pulga −30 %, Furgo, Rally, Flecha, Fórmula y Cometa −25 %, Chispa −20 %. Tanque y Morsa sin cambios (Obstáculos). Altura libre mínima 0,31, como los coches de Drift | ✅ |
| FIS-45 | **Dirección relativa a la velocidad** (petición #98), en Carrera, Batalla y Drift, jugador e IA (`src/steercurve.js`). Según el % de velocidad punta del coche: lento (≤25 %) giro ×1,3, media (50 %) ×1 (= el de antes a media velocidad), a tope ×0,5; la rapidez del volante baja a la mitad a tope y volver a recto sigue siendo rápido. Drift: más suave (×1 en lento, ×0,75 a tope) sobre su propio bloqueo. La Sensibilidad (UX-29) multiplica toda la curva; en lento el total se limita a ×1,6. Sustituye a «Giro extra en parado» y al antiguo recorte por velocidad. Criterio: `racesim` termina en salon, super, cocina (Drift) y arena | ✅ (pendiente de probar en móvil) |
| FIS-46 | **Más giro en parado** (petición #99): en Carrera y Batalla el multiplicador en lento pasa de ×1,3 a ×1,7 (≈20–25° en vez de 15–19°) y el tope en lento de ×1,6 a ×2,0. Media y alta velocidad sin cambios. Criterio: `racesim` termina en salon y arena | ✅ |
| FIS-47 | **Ajuste de agarre en la pausa** (petición #103): en Carrera, botón «🛞 Agarre» en la pausa con deslizadores de agarre y rigidez lateral delantera/trasera (0,1–máx.), aplicados al instante al coche del jugador y guardados (`reback.grip.v1`); no afectan a Drift ni Obstáculos. Fallaba porque `tuning` estaba congelado. Criterio: el botón no sale en Drift ni Obstáculos | ✅ |
| FIS-48 | **Curva del neumático** (petición #104): en Carrera y Batalla cada rueda agarra normal hasta su ángulo de deslizamiento de máximo agarre (`tirePeak`, 8°) y al pasarlo pierde hasta `tireDrop` (35 %) del agarre y la rigidez lateral, con caída de anchura `tireFall` (8°). Ajustable en la pausa (🛞). No actúa en Drift ni Obstáculos. Criterio: `racesim` termina en salon y cocina | ✅ |
| FIS-49 | **Física de coche RC más real** (petición #110), solo Carrera y Batalla (no Drift ni Obstáculos), jugador e IA: (a) **reparto de peso**: frenando carga el eje delantero (más agarre delante, menos detrás) y acelerando el trasero; soltar gas en curva aligera la trasera; (b) **curva de motor**: eléctrico con todo el par desde parado, nitro con menos par abajo y más a medio régimen; (c) **tracción**: con gas en curva, la trasera de los de tracción trasera desliza un poco (sobreviraje de potencia) y los de 4x4 salen tirando; (d) **gestos RC**: el chasis cabecea con el reparto de peso (los altos levantan el morro al arrancar); (e) **freno motor** al soltar el gas (≈2,2 u/s²). Con gas la trasera nunca se descarga por el reparto de peso (evitaba un bucle de cruzada en curvas largas). Ajustes en `src/car.js` (`WT_*`, `PO_*`, `PITCH_K`, `WHEELIE_K`, `DRAG_DECEL`). Prueba: `node tests/feelprobe.mjs` (cabeceo). Criterio: `spinprobe` sin trompos ni vuelcos; `racesim` termina en los circuitos de Carrera y en arena | ✅ |
| FIS-50 | **Agarre de referencia** (petición #120): base de agarre de Carrera 1,55 delante / 1,85 detrás (petición #121) (probada con el Cierzo con todo al tope); clave de guardado `reback.grip.v3`. Se mantiene el carácter de cada coche y se suelta algo la trasera de los nerviosos (Chispa, Pulga, Cometa, Viento, Brío) y de los subviradores (Furgo, Morsa). Rivales de Carrera con Neumáticos nivel 3 en Difícil/Experto, 2 en Normal y 1 en Fácil. Drift y Obstáculos sin cambios. Criterio: racesim termina en todos | ✅ |
| FIS-51 | **La pausa enseña el agarre real** (petición #121): los deslizadores de agarre siguen moviendo la base común, pero el número mostrado es el agarre real del coche del jugador (base × agarre del coche × reparto × Neumáticos). Criterio: con el Cierzo al tope y base 1,55/1,85 muestra ≈1,78/2,13 | ✅ |

Criterio FIS-42/43: `node tests/spinprobe.mjs` sin trompos ni vuelcos (64 pruebas, incluido eslalon a fondo); cruzada al girar a fondo con gas 20-50°. `racesim` en los 6 circuitos de Carrera con 4 coches: todos terminan.

