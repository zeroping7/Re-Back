# Re-Back — instrucciones para Claude

Juego de carreras de coches RC para Android. **Objetivo principal: parecerse lo máximo posible a Re-Volt**
(sensación, ambientación, modos, armas, presentación) con **contenido 100 % original**: no usar nombres,
logotipos, música, sonidos, texturas ni modelos de Re-Volt, y no mencionarlo dentro del juego.

## Spec Driven Development (obligatorio)

Al empezar un chat lee solo `PROGRESO.md` (corto) y `specs/README.md`. **No leas `CHANGELOG.md` ni `specs/historial.md`**
(búscalos con `grep` si hace falta). En archivos grandes, busca con `grep -n` y lee solo el trozo que vas a tocar.

1. Lee la spec del área que vayas a tocar.
2. Antes de programar: añade/actualiza el requisito (ID, descripción, criterio de aceptación, estado 🚧).
3. Implementa cambios pequeños que cumplan la spec.
4. Verifica: `npm run check` (una línea por prueba; `-- --full` añade El volcán y sentidos al revés) y capturas con `tests/*.mjs` si cambia algo visual.
5. Marca ✅ en la spec, añade **una línea** arriba en `CHANGELOG.md`, toca `PROGRESO.md` solo si cambia el estado o lo pendiente,
   haz commit y push a `main` (CI publica web + APK). Agrupa varios cambios en un push; commits solo de documentos con `[skip ci]`.

## Sobre el usuario

- Trabaja **solo desde el móvil**: Claude escribe todo el código, lo sube y le dice qué probar.
- Respuestas **breves y en español**.
- **Cada vez que publiques una versión nueva, dile siempre el número de versión** (`v1.0.N`, el mismo que sale en la pantalla de inicio y en el APK)
  junto con los links de la web, del APK **y el enlace secreto de pruebas con dinero infinito (PLA-10; la clave está en el doc `claude/enlace-pruebas.md` del Proyecto, nunca la escribas en el repo)**. Tras el push ejecuta `sh tools/version.sh`: espera al *Build* de tu commit (~2 min) y saca la versión y los enlaces
  (cambia `<clave…>` por la clave del doc). Si falla, te da el comando para ver el error.

## ⚠ Economía: revísala al añadir coches, circuitos, copas o modos

Siempre que añadas o quites un coche, circuito, copa o modo, sigue la lista **«Revisión al añadir contenido»** de
`specs/09-economia.md` (precio en la escalera, con qué copa se abre, premios únicos) y pasa `node tests/economy.mjs`
(tiene que acabar en ✓). Ritmo decidido por el usuario: coche nuevo cada 6–8 carreras al principio y 15–20 al final;
todos los de Carrera en 4–5 h. Las carreras online darán monedas (ECO-15) cuando exista NET-08.

## Notas técnicas rápidas

- `npm run build`; servir `dist/` con `npx vite preview --port 4173` para las pruebas en Chrome headless (URL `http://localhost:4173/`, sin `/Re-Back/`).
- Código repartido para leer menos: modelos de coche en `src/carModel.js` (montaje) + `src/model/` (estilos, geometría, pintura, ruedas, daños,
  piezas por tipo en `extras.js`); `Race` en `src/race.js` + métodos en `src/race/` (`camera.js`, `surfaces.js`, `modes.js`, mezclados con
  `Object.assign(Race.prototype, …)`); garaje del menú en `src/ui/garage.js` (estado `G.sel`/`G.disc`).
- Los circuitos se diseñan en unidades pequeñas y se amplían ×2 (ver `specs/02-fisicas.md`).
- Si cambian los valores por defecto del panel ⚙ (`src/tuning.js`), sube la clave de guardado.
- Disciplinas (Carrera / Drift / Obstáculos): `specs/11-disciplinas.md`, `src/disciplines.js`, obstáculos en `src/tracks/crawlkit.js`.
  Pruebas: `node tests/racesim.mjs cocina 3 2 patin`, `... senda 3 1 cabra` (Obstáculos = La maqueta: `senda` y `senda:rev`, y El volcán: `volcan` y `volcan:rev`, con `TMAX=1200` porque es largo). Un id de circuito desconocido carga el primero de su disciplina (PLA-11), `tests/overlap.mjs`, `tests/driftprobe.mjs`, `tests/disc.mjs`.
  En el navegador, `?test&unlock` abre todas las disciplinas y `&fast=6` acelera la carrera.
- Web: https://zeroping7.github.io/Re-Back/ · APK: https://zeroping7.github.io/Re-Back/re-back.apk
