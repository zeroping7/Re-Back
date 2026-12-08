import { buildCircuit, startArch } from './common.js';
import { driftHall, driftVenue } from './driftkit.js';

// Drift: "El club de drift" (DRI-08, DRI-09). Pista de drift RC de verdad: losetas, líneas pintadas, goma, zonas de clip,
// conos, neumáticos, tarima de pilotos, boxes y calle en miniatura.
const R = { x: 60, z: 48, h: 34 };
// DRI-08: trazado compacto (curvas más seguidas) y pista estrecha
const K = 0.7;
const k2 = ([x, z]) => [x * K, z * K];

export default {
  id: 'cocina', disc: 'drift',
  name: 'El club de drift', short: 'Club',
  desc: 'Nave con losetas, clips y pilotos en la tarima',
  color: '#ff3d00',
  medals: [2000, 4000, 6500],
  music: 'super', ambient: 'salon',
  build,
};

function build(B) {
  const { floorMat, groundUV } = driftHall(B, R, { night: false });
  const circuit = buildCircuit(B, {
    points: [[-56, 40], [-30, 42], [0, 38], [30, 42], [52, 38], [66, 26], [70, 0], [66, -26], [52, -40], [30, -42], [8, -36], [-14, -42], [-38, -40], [-56, -36], [-68, -26], [-66, -14], [-54, -10], [-34, -14], [-14, -8], [6, -14], [26, -12], [38, -8], [50, -4], [52, 4], [46, 12], [34, 14], [14, 12], [-6, 18], [-26, 13], [-46, 16], [-62, 22], [-68, 32]].map(k2),
    start: k2([-44, 41]),
    width: 6.6,
    limits: [R.x - 2, R.z - 2],
    hillMaterial: floorMat, groundUV,
    barrier: { colors: ['#fafafa', '#fafafa', '#fafafa', '#e53935'], height: 0.45, thick: 0.35, roughness: 0.5 },
    chevrons: { bg: '#ff3d00', fg: '#ffffff', max: 6 },
  });
  startArch(B, circuit, { color: '#ff3d00', text: 'CLUB DE DRIFT RC' });
  const V = driftVenue(B, circuit, R, { theme: 'club', seed: 7 });

  return {
    circuit,
    bounds: { x: R.x - 1.5, z: R.z - 1.5, h: R.h - 1 },
    zones: [],
    clips: V.clips,
    update: V.update,
    dust: [0.86, 0.88, 0.9],
    lights: {
      background: '#20242a',
      hemi: ['#f2f6ff', '#6d7377', 0.75],
      sun: { color: '#ffffff', intensity: 2.6, offset: [10, 36, -24] },
      env: 0.5,
      points: [{ color: '#ffffff', intensity: 200, distance: 80, decay: 1.4, pos: [0, 28, 0] }],
    },
  };
}
