# PROGRESO — Re-Back

Solo el **estado actual y lo pendiente** (corto: < 3 KB). El registro de cambios está en `CHANGELOG.md`
(no hace falta leerlo; búscalo con `grep`). Al terminar un cambio: añade una línea arriba en `CHANGELOG.md`
y aquí solo actualiza lo que cambie del estado o de lo pendiente.

- Web: https://zeroping7.github.io/Re-Back/ · APK: https://zeroping7.github.io/Re-Back/re-back.apk

## Estado
Fases 1-5 hechas ✅. Disciplinas Carrera, Drift y Obstáculos; pack «Calle» de coches realistas completo;
radio en carrera como única música. Ahora puliendo (ver `specs/`).

## Próxima sesión (pedido el 13-nov-2026)
1. Ruedas más pequeñas en Drift: pendiente de decidir.
2. Mejorar la IA de Drift.
3. Más velocidad punta en Drift (comprobar antes si los neumáticos nuevos ya ganan algo).
4. Cajas sueltas de una en una en lugar de grupos.
5. Batalla de la Estrella: IA más potente.
6. Saltos individuales o caminos alternativos para coger una caja o un nitro.
7. Saltos divertidos · mejorar el circuito de batallas · inicio de sesión con Google (Firebase Auth).

## En curso 🚧
- **Online hasta 10 jugadores**: servidor `server/` y cliente `src/net.js` hechos; falta la máquina en Oracle
  (secrets `ORACLE_HOST` / `ORACLE_SSH_KEY`), menú Online (NET-07) y carrera online (NET-08, con monedas ECO-15).
- **Obstáculos 2.0**: selector de rivales (CRW-04), circuito 3 (jardín/garaje gigante); decidir si El volcán
  entra en la Copa Obstáculos.

## Pendiente de probar en el móvil
- Medallas de Drift y de Obstáculos (salen de simulaciones con la IA).
- Ritmo de la economía y pack «Calle».
- Rendimiento: Batalla con 11 coches, La maqueta y El volcán.
- Nivel de humo de escape (`src/exhaust.js`) y del motor.
- Reconstruir y republicar el visor de circuitos tras CIR-32.

## Ideas
Editor de circuitos, contrarreloj contra fantasma de vuelta (REF-17), más circuitos y coches, logros.
