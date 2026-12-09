import * as THREE from 'three';
import { M } from './styles.js';
import { extrudeProfile, shape, planarUV } from './geo.js';
import { decalMat, pizzaMat } from './paint.js';
// Piezas propias de cada tipo de coche (EXTRAS[estilo]) y kits comunes.
// Kit de drift común: faldón delantero, taloneras, gancho de remolque y escape grande
function driftKit({ add, exh, paint, P, S, def }, { lipZ = 1.04, skirt = 0.9, exhaust = -1.04 } = {}) {
  const lip = add(new THREE.BoxGeometry(S.width + 0.06, 0.035, 0.22), M.carbon, 0, P + 0.03, lipZ, undefined, false);
  lip.castShadow = true;
  for (const sx of [1, -1]) add(new THREE.BoxGeometry(0.06, 0.06, skirt * 2 - 0.5), M.carbon, sx * (S.width / 2 + 0.05), P + 0.05, -0.02, undefined, false);
  add(new THREE.BoxGeometry(0.06, 0.06, 0.1), M.caliper, -0.32, P + 0.08, lipZ + 0.08, undefined, false); // gancho
  if (def?.motor === 'Nitro') rearExhaust(add, exh, -0.36, P + 0.06, exhaust); // los eléctricos no llevan escape
}
// Tubo de escape trasero cromado con boca oscura (solo coches de motor nitro)
function rearExhaust(add, exh, x, y, z) {
  add(new THREE.CylinderGeometry(0.06, 0.06, 0.16, 10).rotateX(Math.PI / 2), M.chrome, x, y, z, undefined, false);
  add(new THREE.CylinderGeometry(0.042, 0.042, 0.02, 10).rotateX(Math.PI / 2), M.carbon, x, y, z - 0.08, undefined, false);
  exh(x, y, z - 0.09);
}
function roundLights({ add, P, S }, n = 2, r = 0.075) {
  const red = new THREE.MeshStandardMaterial({ color: '#7a0000', emissive: '#ff2020', emissiveIntensity: 0.9 });
  for (const sx of [1, -1]) for (let i = 0; i < n; i++) {
    add(new THREE.CylinderGeometry(r, r, 0.03, 14).rotateX(Math.PI / 2), red, sx * (S.tailX - 0.06 + i * 0.17), P + S.tailY, S.tailZ - 0.01, undefined, false);
  }
}

// Piezas propias de cada tipo de coche
export const EXTRAS = {
  coupe(c) {
    driftKit(c);
    roundLights(c, 2);
    // capó con tomas de aire
    for (const sx of [1, -1]) c.add(new THREE.BoxGeometry(0.16, 0.025, 0.2), M.carbon, sx * 0.2, c.P + c.S.y + 0.2, 0.72, undefined, false);
  },
  roadster(c) {
    driftKit(c, { lipZ: 0.95, skirt: 0.8, exhaust: -0.95 });
    // arco de seguridad y faros escamoteables (cerrados)
    for (const sx of [1, -1]) c.add(new THREE.BoxGeometry(0.2, 0.03, 0.14), c.paint, sx * 0.36, c.P + c.S.y + 0.18, 0.78, undefined, false);
  },
  sedan(c) {
    driftKit(c);
    const { add, paint, P, S, W, R } = c;
    // aletas anchas atornilladas (kit ancho)
    for (const w of W) {
      const sx = Math.sign(w.x);
      const fl = add(new THREE.BoxGeometry(0.16, 0.2, R * 2 + 0.24), paint, sx * (S.width / 2 + 0.07), P + S.y + 0.02, w.z);
      fl.castShadow = true;
      for (const dz of [-1, 0, 1]) add(new THREE.SphereGeometry(0.018, 6, 4), M.chrome, sx * (S.width / 2 + 0.15), P + S.y + 0.09, w.z + dz * (R + 0.08), undefined, false);
    }
    // cuatro faros redondos y rejilla
    for (const sx of [1, -1]) for (const dx of [0, 0.17]) add(new THREE.CylinderGeometry(0.065, 0.065, 0.03, 12).rotateX(Math.PI / 2), M.head, sx * (0.22 + dx), P + S.headY, S.headZ + 0.02, undefined, false);
    add(new THREE.BoxGeometry(0.22, 0.1, 0.03), M.carbon, 0, P + S.headY, S.headZ + 0.01, undefined, false);
  },
  hatch(c) {
    driftKit(c, { lipZ: 1.03, exhaust: -1.0 });
    // franja inferior oscura (bicolor) y faros escamoteables
    for (const sx of [1, -1]) c.add(new THREE.BoxGeometry(0.02, 0.12, 1.7), M.carbon, sx * (c.S.width / 2 + 0.052), c.P + c.S.y - 0.02, 0.02, undefined, false);
    for (const sx of [1, -1]) c.add(new THREE.BoxGeometry(0.2, 0.03, 0.15), M.carbon, sx * 0.36, c.P + c.S.y + 0.15, 0.85, undefined, false);
  },
  muscle(c) {
    driftKit(c, { lipZ: 1.06 });
    const { add, P, S } = c;
    // compresor que asoma del capó
    const base = add(new THREE.BoxGeometry(0.34, 0.12, 0.42), M.chrome, 0, P + S.y + 0.26, 0.45);
    base.castShadow = true;
    add(new THREE.BoxGeometry(0.3, 0.1, 0.34), M.carbon, 0, P + S.y + 0.36, 0.45, undefined, false);
    for (const dz of [-0.09, 0.09]) add(new THREE.CylinderGeometry(0.07, 0.07, 0.1, 12), M.chrome, 0, P + S.y + 0.46, 0.45 + dz, undefined, false);
    // franjas de capó
    for (const sx of [1, -1]) add(new THREE.BoxGeometry(0.1, 0.012, 0.5), M.carbon, sx * 0.3, P + S.y + 0.205, 0.75, undefined, false);
  },
  buggy({ add, paint, P }) {
    add(new THREE.BoxGeometry(0.22, 0.08, 0.3), paint, 0, P + 0.46, -0.5);
    add(new THREE.BoxGeometry(0.18, 0.06, 0.02), M.carbon, 0, P + 0.46, -0.35, undefined, false);
  },
  truck({ add, exh, P, S, def }) {
    const bar = add(new THREE.BoxGeometry(1.0, 0.06, 0.06), M.carbon, 0, P + S.y + 0.62, -0.12);
    for (const s2 of [1, -1]) add(new THREE.BoxGeometry(0.06, 0.32, 0.06), M.carbon, s2 * 0.47, P + S.y + 0.46, -0.12, undefined, false);
    for (let k = -2; k <= 2; k++) add(new THREE.CylinderGeometry(0.05, 0.05, 0.05, 8).rotateX(Math.PI / 2), M.head, k * 0.17, P + S.y + 0.69, -0.09, undefined, false);
    bar.castShadow = true;
    add(new THREE.BoxGeometry(0.9, 0.02, 0.6), M.carbon, 0, P + S.y + 0.21, -0.65, undefined, false);
    // tubos de escape cromados
    for (const s2 of [1, -1]) {
      add(new THREE.CylinderGeometry(0.045, 0.045, 0.5, 8), M.chrome, s2 * 0.52, P + S.y + 0.5, -0.38, undefined, false);
      if (def.motor === 'Nitro') exh(s2 * 0.52, P + S.y + 0.76, -0.38, 0, 1, -0.2); // boca arriba del tubo
    }
    // parrilla
    add(new THREE.BoxGeometry(0.7, 0.14, 0.03), M.chrome, 0, P + S.y + 0.08, 1.06, undefined, false);
  },
  jeep({ add, paint, P, S }) {
    const y0 = P + S.y;
    // barra antivuelco
    for (const sx of [1, -1]) {
      add(new THREE.CylinderGeometry(0.035, 0.035, 0.5, 6), M.carbon, sx * 0.42, y0 + 0.62, -0.36, undefined, false);
      add(new THREE.CylinderGeometry(0.035, 0.035, 0.5, 6).rotateX(Math.PI / 2), M.carbon, sx * 0.42, y0 + 0.88, -0.1, undefined, false);
      add(new THREE.CylinderGeometry(0.035, 0.035, 0.34, 6), M.carbon, sx * 0.42, y0 + 0.72, 0.14, undefined, false);
    }
    add(new THREE.CylinderGeometry(0.035, 0.035, 0.84, 6).rotateZ(Math.PI / 2), M.carbon, 0, y0 + 0.88, -0.36, undefined, false);
    // baca con bidones
    add(new THREE.BoxGeometry(0.7, 0.03, 0.4), M.carbon, 0, y0 + 0.9, -0.1, undefined, false);
    add(new THREE.BoxGeometry(0.2, 0.18, 0.12), M.shock, 0.18, y0 + 1.0, -0.1, undefined, false);
    // rueda de repuesto trasera
    const sp = add(new THREE.CylinderGeometry(0.3, 0.3, 0.2, 14).rotateZ(Math.PI / 2).rotateY(Math.PI / 2), M.tire, 0, y0 + 0.4, -1.2, undefined, false);
    sp.castShadow = true;
    add(new THREE.CylinderGeometry(0.15, 0.15, 0.22, 10).rotateX(Math.PI / 2), M.rim, 0, y0 + 0.4, -1.2, undefined, false);
    // faros redondos y parachoques
    for (const sx of [1, -1]) add(new THREE.CylinderGeometry(0.085, 0.085, 0.06, 10).rotateX(Math.PI / 2), M.head, sx * 0.34, y0 + 0.14, 1.07, undefined, false);
    add(new THREE.BoxGeometry(0.96, 0.07, 0.1), M.chrome, 0, y0 - 0.02, 1.1, undefined, false);
  },
  crawler({ add, paint, P, S }) {
    const y0 = P + S.y;
    // cabrestante y parachoques reforzado
    add(new THREE.BoxGeometry(1.12, 0.1, 0.14), M.carbon, 0, y0 - 0.02, 1.14, undefined, false);
    add(new THREE.CylinderGeometry(0.07, 0.07, 0.4, 10).rotateZ(Math.PI / 2), M.chrome, 0, y0 + 0.07, 1.14, undefined, false);
    for (const sx of [1, -1]) add(new THREE.BoxGeometry(0.08, 0.14, 0.1), M.shock, sx * 0.38, y0 + 0.07, 1.16, undefined, false);
    // protectores laterales (rock sliders)
    for (const sx of [1, -1]) add(new THREE.CylinderGeometry(0.05, 0.05, 1.2, 8).rotateX(Math.PI / 2), M.alu, sx * 0.6, y0 - 0.06, 0.0, undefined, false);
    // barra de focos en el techo
    add(new THREE.BoxGeometry(0.7, 0.07, 0.07), M.carbon, 0, y0 + 0.39, 0.12, undefined, false);
    for (const k of [-2, -1, 0, 1, 2]) add(new THREE.CylinderGeometry(0.04, 0.04, 0.04, 8).rotateX(Math.PI / 2), M.head, k * 0.14, y0 + 0.39, 0.16, undefined, false);
    // cajón de carga con bidón
    add(new THREE.BoxGeometry(0.8, 0.14, 0.5), paint, 0, y0 + 0.2, -0.78);
    add(new THREE.BoxGeometry(0.22, 0.26, 0.14), M.shock, -0.22, y0 + 0.4, -0.78, undefined, false);
    for (const sx of [1, -1]) add(new THREE.CylinderGeometry(0.075, 0.075, 0.06, 10).rotateX(Math.PI / 2), M.head, sx * 0.4, y0 + 0.12, 1.12, undefined, false);
  },
  bigfoot({ add, exh, paint, P, S, W, CONN_Y, def }) {
    const y0 = P + S.y;
    // chimeneas de escape verticales detrás de la cabina (motor nitro)
    if (def.motor === 'Nitro') for (const sx of [1, -1]) {
      add(new THREE.CylinderGeometry(0.04, 0.04, 0.5, 8), M.chrome, sx * 0.38, y0 + 0.58, -0.74, undefined, false);
      add(new THREE.CylinderGeometry(0.03, 0.03, 0.02, 8), M.carbon, sx * 0.38, y0 + 0.84, -0.74, undefined, false);
      exh(sx * 0.38, y0 + 0.86, -0.74, 0, 1, -0.2);
    }
    // barra de focos pegada al techo de la cabina (antes quedaba en el aire sobre el parabrisas y más ancha que el techo)
    add(new THREE.BoxGeometry(0.74, 0.08, 0.08), M.carbon, 0, y0 + 0.705, 0.0, undefined, false);
    for (let k = -3; k <= 3; k++) add(new THREE.CylinderGeometry(0.045, 0.045, 0.05, 8).rotateX(Math.PI / 2), M.head, k * 0.11, y0 + 0.705, 0.05, undefined, false);
    // cuernos de hielo
    for (const sx of [1, -1]) {
      const h = add(new THREE.ConeGeometry(0.07, 0.4, 6), M.lens, sx * 0.36, y0 + 0.62, -0.3, undefined, false);
      h.rotation.z = -sx * 0.35;
    }
    // aletines anchos sobre las ruedas: mismo tamaño que antes (0,16 de ancho, 0,62 de largo) pero curvados siguiendo la rueda y 5 cm más bajos
    {
      const hubY = CONN_Y - 0.26;
      const Ri = y0 + 0.045 - hubY, Ro = Ri + 0.05;            // radios (desde el eje) de la cara interior y exterior
      const half = Math.asin(0.31 / ((Ri + Ro) / 2));          // medio largo 0,31 → ángulo
      const a0 = Math.PI / 2 - half, a1 = Math.PI / 2 + half;
      const sh = new THREE.Shape();
      sh.absarc(0, 0, Ro, a0, a1, false);
      sh.absarc(0, 0, Ri, a1, a0, true);
      sh.closePath();
      const fg = new THREE.ExtrudeGeometry(sh, { depth: 0.16, bevelEnabled: false, curveSegments: 12 }).translate(0, 0, -0.08);
      for (const w of W) {
        const sx = Math.sign(w.x);
        const f = add(fg.clone().toNonIndexed(), paint, sx * 0.62, hubY, w.z, undefined, false);
        f.rotation.y = sx > 0 ? Math.PI / 2 : -Math.PI / 2;
      }
    }
    // parrilla y defensa
    add(new THREE.BoxGeometry(0.76, 0.18, 0.03), M.chrome, 0, y0 + 0.1, 1.06, undefined, false);
    add(new THREE.BoxGeometry(1.0, 0.08, 0.1), M.carbon, 0, y0 - 0.03, 1.1, undefined, false);
    add(new THREE.BoxGeometry(0.9, 0.02, 0.6), M.carbon, 0, y0 + 0.33, -0.65, undefined, false);
  },
  hauler({ add, exh, paint, P, S, def }) {
    const y0 = P + S.y;
    // colmillos de morsa
    for (const sx of [1, -1]) {
      const t = add(new THREE.CylinderGeometry(0.035, 0.07, 0.62, 8).rotateX(Math.PI / 2), M.chrome, sx * 0.3, y0 - 0.02, 1.32, undefined, false);
      t.rotation.y = sx * 0.1;
      add(new THREE.SphereGeometry(0.1, 8, 6), M.plastic, sx * 0.3, y0 + 0.0, 1.08, undefined, false);
    }
    // caja volquete: suelo y cuatro paredes pintadas
    const bedZ = -0.55;
    add(new THREE.BoxGeometry(0.96, 0.04, 0.9), M.carbon, 0, y0 + 0.27, bedZ, undefined, false);
    for (const sx of [1, -1]) add(new THREE.BoxGeometry(0.05, 0.22, 0.9), paint, sx * 0.5, y0 + 0.38, bedZ);
    add(new THREE.BoxGeometry(1.0, 0.22, 0.05), paint, 0, y0 + 0.38, bedZ - 0.45);
    add(new THREE.BoxGeometry(1.0, 0.22, 0.05), paint, 0, y0 + 0.38, bedZ + 0.45);
    // chimeneas de escape
    if (def.motor === 'Nitro') for (const sx of [1, -1]) {
      add(new THREE.CylinderGeometry(0.04, 0.04, 0.55, 8), M.chrome, sx * 0.55, y0 + 0.6, 0.0, undefined, false);
      exh(sx * 0.55, y0 + 0.89, 0.0, 0, 1, -0.2);
    }
    // faros y parrilla
    for (const sx of [1, -1]) add(new THREE.CylinderGeometry(0.075, 0.075, 0.05, 10).rotateX(Math.PI / 2), M.head, sx * 0.38, y0 + 0.16, 1.09, undefined, false);
  },
  touring({ add, exh, paint, P, S, def }) {
    if (def.motor === 'Nitro') rearExhaust(add, exh, -0.36, P + S.y - 0.06, -1.0);
    add(new THREE.BoxGeometry(1.35, 0.03, 0.2), M.carbon, 0, P + 0.02, 1.0, undefined, false);
    for (const s2 of [1, -1]) add(new THREE.BoxGeometry(0.1, 0.06, 0.06), paint, s2 * 0.62, P + S.y + 0.24, 0.32, undefined, false);
    add(new THREE.BoxGeometry(0.5, 0.08, 0.03), M.carbon, 0, P + S.y + 0.0, 1.06, undefined, false);
  },
  rally({ add, exh, paint, P, S, def }) {
    if (def.motor === 'Nitro') rearExhaust(add, exh, -0.36, P + S.y - 0.06, -0.98);
    // techo pintado, toma de aire, faros auxiliares y faldillas
    add(new THREE.BoxGeometry(0.86, 0.04, 0.82), paint, 0, P + S.cabY + 0.34, -0.25);
    add(new THREE.BoxGeometry(0.22, 0.08, 0.26), M.carbon, 0, P + S.cabY + 0.39, -0.05, undefined, false);
    for (const x of [-0.33, -0.11, 0.11, 0.33]) {
      add(new THREE.CylinderGeometry(0.075, 0.075, 0.06, 10).rotateX(Math.PI / 2), M.head, x, P + S.y + 0.12, 1.08, undefined, false);
    }
    for (const sx of [1, -1]) for (const z of [0.5, -1.0]) add(new THREE.BoxGeometry(0.2, 0.2, 0.02), M.plastic, sx * 0.6, P + 0.05, z, undefined, false);
    add(new THREE.BoxGeometry(1.0, 0.03, 0.18), paint, 0, P + S.cabY + 0.32, -0.75);
  },
  van({ add, paint, P, S }) {
    // ventanas laterales y parabrisas
    // cristal lateral con su propio material y polygonOffset: gana siempre a la carrocería, juntas y calcomanías (sin parpadeo)
    const sideGlass = M.glass.clone();
    sideGlass.polygonOffset = true; sideGlass.polygonOffsetFactor = -3; sideGlass.polygonOffsetUnits = -3;
    for (const sx of [1, -1]) add(new THREE.BoxGeometry(0.02, 0.22, 1.05), sideGlass, sx * 0.62, P + S.y + 0.48, -0.25, undefined, false);
    // parabrisas: panel pegado a la pendiente del capó (z 0.45→0.78, y 0.7→0.36), sobresale 1,2 cm
    const ws = add(new THREE.BoxGeometry(0.84, 0.36, 0.02), M.glass, 0, P + S.y + 0.565, 0.675, undefined, false);
    ws.rotation.x = -0.77;
    // cartel de pizza en el techo
    const sign = add(new THREE.BoxGeometry(0.7, 0.3, 0.12), [M.plastic, M.plastic, M.plastic, M.plastic, pizzaMat(), pizzaMat()], 0, P + S.y + 0.9, 0.0);
    sign.castShadow = true;
    add(new THREE.BoxGeometry(1.15, 0.08, 0.1), M.chrome, 0, P + S.y - 0.05, 1.08, undefined, false);
    add(new THREE.BoxGeometry(1.15, 0.08, 0.1), M.chrome, 0, P + S.y - 0.05, -1.07, undefined, false);
  },
  f1({ add, exh, paint, P, def }) {
    // monocasco
    const nose = extrudeProfile([[-0.85, -0.08], [-0.88, 0.1], [-0.5, 0.14], [-0.2, 0.16], [0.1, 0.12], [0.7, 0.06], [1.15, 0.0], [1.15, -0.05], [0.6, -0.09]], 0.3, 0.05, 0.04);
    shape(nose, (v) => { const k = THREE.MathUtils.clamp((v.z - 0.3) / 0.85, 0, 1); v.x *= 1 - 0.55 * k; });
    planarUV(nose, 1.05, 0.25);
    add(nose, paint, 0, P + 0.2, 0);
    // pontones laterales
    for (const sx of [1, -1]) {
      const pod = add(new THREE.BoxGeometry(0.26, 0.17, 0.7), paint, sx * 0.3, P + 0.16, -0.2);
      pod.rotation.y = sx * 0.06;
      add(new THREE.CylinderGeometry(0.03, 0.03, 0.3, 6).rotateX(Math.PI / 2), M.chrome, sx * 0.09, P + 0.33, -0.95, undefined, false);
      if (def.motor === 'Nitro') exh(sx * 0.09, P + 0.33, -1.11);
    }
    // caja de aire y piloto con casco
    add(new THREE.BoxGeometry(0.14, 0.22, 0.45), paint, 0, P + 0.48, -0.45);
    const helmet = add(new THREE.SphereGeometry(0.13, 12, 10), M.helmet, 0, P + 0.47, -0.05);
    helmet.scale.z = 1.15;
    add(new THREE.BoxGeometry(0.2, 0.06, 0.06), M.glass, 0, P + 0.49, 0.06, undefined, false);
    add(new THREE.BoxGeometry(0.04, 0.03, 0.2), paint, 0, P + 0.6, -0.05, undefined, false);
    // alerón delantero
    // adelantado 0,30 para que las placas laterales no queden dentro de los neumáticos delanteros, con dos soportes al morro
    add(new THREE.BoxGeometry(1.35, 0.025, 0.24), paint, 0, P + 0.03, 1.4);
    add(new THREE.BoxGeometry(1.25, 0.02, 0.12), M.carbon, 0, P + 0.07, 1.34, undefined, false);
    for (const sx of [1, -1]) add(new THREE.BoxGeometry(0.02, 0.14, 0.28), M.carbon, sx * 0.67, P + 0.08, 1.4, undefined, false);
    for (const sx of [1, -1]) add(new THREE.BoxGeometry(0.04, 0.025, 0.34), M.carbon, sx * 0.1, P + 0.1, 1.25, undefined, false);
    // número en el morro
    add(new THREE.PlaneGeometry(0.2, 0.2).rotateX(-Math.PI / 2), decalMat(def.number || '1'), 0, P + 0.29, 0.55, undefined, false);
  },
  bubble({ add, paint, P, def }) {
    // carrocería redonda y burbuja de cristal
    const shell = new THREE.SphereGeometry(0.8, 18, 12);
    shell.scale(0.82, 0.55, 1.15);
    planarUV(shell, 1.05, 0.7);
    add(shell, paint, 0, P + 0.42, 0);
    const dome = new THREE.SphereGeometry(0.5, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2);
    dome.scale(1, 0.9, 1.1);
    add(dome, M.glass, 0, P + 0.68, -0.1);
    // ojos-faro de dibujo animado
    for (const sx of [1, -1]) {
      add(new THREE.SphereGeometry(0.15, 12, 8), M.helmet, sx * 0.24, P + 0.55, 0.78);
      add(new THREE.SphereGeometry(0.07, 8, 6), M.carbon, sx * 0.24, P + 0.56, 0.9, undefined, false);
    }
    add(new THREE.TorusGeometry(0.22, 0.03, 6, 16, Math.PI).rotateZ(Math.PI), M.carbon, 0, P + 0.38, 0.88, undefined, false);
    add(new THREE.BoxGeometry(0.9, 0.08, 0.1), M.chrome, 0, P + 0.18, 0.93, undefined, false);
    add(new THREE.BoxGeometry(0.9, 0.08, 0.1), M.chrome, 0, P + 0.18, -0.93, undefined, false);
    add(new THREE.PlaneGeometry(0.26, 0.26).rotateX(-Math.PI / 2).rotateY(Math.PI), decalMat(def.number || '2'), 0, P + 0.86, -0.1, undefined, false);
  },
  // Cometa (coche secreto): cohete de juguete con aletas, cabina de burbuja y tobera encendida
  rocket({ add, exh, paint, P, def }) {
    const body = new THREE.CylinderGeometry(0.3, 0.34, 1.45, 18, 1).rotateX(Math.PI / 2);
    planarUV(body, 1.05, 0.4);
    add(body, paint, 0, P + 0.38, -0.12);
    const nose = new THREE.ConeGeometry(0.3, 0.62, 18).rotateX(Math.PI / 2);
    planarUV(nose, 1.05, 0.4);
    add(nose, paint, 0, P + 0.38, 0.91);
    add(new THREE.SphereGeometry(0.06, 10, 8), M.chrome, 0, P + 0.38, 1.22, undefined, false);
    // anillos cromados
    for (const z of [0.6, -0.55]) add(new THREE.TorusGeometry(0.315, 0.025, 6, 24), M.chrome, 0, P + 0.38, z, undefined, false);
    // cabina
    const dome = new THREE.SphereGeometry(0.24, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2);
    dome.scale(1, 0.85, 1.6);
    add(dome, M.glass, 0, P + 0.6, 0.22);
    // aletas
    const fin = new THREE.BufferGeometry();
    fin.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 0, 0, -0.55, 0, 0.42, -0.62, 0, 0, 0, 0, 0.42, -0.62, 0, 0, -0.55], 3));
    fin.computeVertexNormals();
    const finMat = new THREE.MeshStandardMaterial({ color: '#ffd400', metalness: 0.3, roughness: 0.35, side: THREE.DoubleSide });
    for (const a of [Math.PI / 2, -Math.PI / 2, 0]) {
      const f = add(fin, finMat, 0, P + 0.38, -0.25);
      f.rotation.z = a; f.translateY(0.26);
    }
    // tobera con llama azul
    add(new THREE.CylinderGeometry(0.2, 0.27, 0.22, 16).rotateX(Math.PI / 2), M.chrome, 0, P + 0.38, -0.92, undefined, false);
    if (def.motor === 'Nitro') exh(0, P + 0.38, -1.05);
    const glow = new THREE.MeshStandardMaterial({ color: '#7fd6ff', emissive: '#4fc3ff', emissiveIntensity: 2.2 });
    add(new THREE.CircleGeometry(0.17, 16).rotateY(Math.PI), glow, 0, P + 0.38, -1.035, undefined, false);
    add(new THREE.PlaneGeometry(0.24, 0.24).rotateY(Math.PI / 2), decalMat(def.number || '0'), 0.33, P + 0.4, -0.2, undefined, false);
    add(new THREE.PlaneGeometry(0.24, 0.24).rotateY(-Math.PI / 2), decalMat(def.number || '0'), -0.33, P + 0.4, -0.2, undefined, false);
  },
};
