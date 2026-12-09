import * as THREE from 'three';
import { buildViento, vientoWheel, VIENTO } from './realcars/viento.js';
import { buildBrio, brioWheel, BRIO } from './realcars/brio.js';
import { buildCierzo, cierzoWheel, CIERZO } from './realcars/cierzo.js';
import { buildBrisa, brisaWheel, BRISA } from './realcars/brisa.js';
import { buildSiroco, sirocoWheel, SIROCO } from './realcars/siroco.js';
import { M, STYLES } from './model/styles.js';
import { smooth, extrudeProfile, shape, planarUV, mergeStatic } from './model/geo.js';
import { mats, decalMat, plateMat } from './model/paint.js';
import { wheelGeometry, makeShockUnit } from './model/wheels.js';
import { makeDamage } from './model/damage.js';
import { EXTRAS } from './model/extras.js';

// Modelo de buggy RC 1:10 hecho por código.
// Ejes: +Z adelante, +Y arriba, +X izquierda. Se anima la suspensión (trapecios, amortiguadores, palieres).

export function buildCarModel(def, color, WHEELS, CONN_Y, rim) {
  if (def.real) return buildRealModel(def, color, WHEELS, CONN_Y, rim); // COC-30: pack «Calle» (coches realistas)
  const WHEEL_R = def.wheelR;
  const g = new THREE.Group();
  const paint = mats(color, def.number || '7', def.pattern || 'stripes');
  const add = (geo, m, x = 0, y = 0, z = 0, parent = g, shadow = true) => {
    const mesh = new THREE.Mesh(geo, m);
    mesh.position.set(x, y, z);
    mesh.castShadow = shadow; mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };
  // bocas de escape (COC-23): posición y dirección de salida del humo en coordenadas del modelo
  const exhausts = [];
  const exh = (x, y, z, dx = 0, dy = 0, dz = -1) => exhausts.push({ pos: new THREE.Vector3(x, y, z), dir: new THREE.Vector3(dx, dy, dz).normalize() });

  const PLATE_Y = -0.2;

  const style = def.style || 'buggy';
  const S = STYLES[style];
  // ---------- Chasis ----------
  add(new THREE.BoxGeometry(0.46, 0.035, 1.62), M.alu, 0, PLATE_Y, -0.05);
  if (!S.drift) {
    const kick = add(new THREE.BoxGeometry(0.36, 0.035, 0.4), M.alu, 0, PLATE_Y + 0.07, 0.9);
    kick.rotation.x = -0.4;
  }
  // cajas de diferencial
  if (!S.drift) {
    add(new THREE.BoxGeometry(0.3, 0.18, 0.2), M.plastic, 0, PLATE_Y + 0.1, 0.74, g, false);
    add(new THREE.BoxGeometry(0.32, 0.2, 0.24), M.plastic, 0, PLATE_Y + 0.11, -0.72, g, false);
  }
  // motor y batería (se intuyen bajo la carrocería)
  const motor = add(new THREE.CylinderGeometry(0.09, 0.09, 0.22, 12), M.chrome, -0.14, PLATE_Y + 0.11, -0.45, g, false);
  motor.rotation.z = Math.PI / 2;
  add(new THREE.BoxGeometry(0.2, 0.1, 0.62), new THREE.MeshStandardMaterial({ color: '#1a3d8f', roughness: 0.5 }), 0.1, PLATE_Y + 0.07, 0.05, g, false);
  if (!S.drift) {
    // torretas de amortiguadores (carbono)
    for (const z of [0.69, -0.67]) {
      const tw = add(new THREE.BoxGeometry(0.82, 0.3, 0.03), M.carbon, 0, 0.0, z, g, false);
      tw.rotation.x = z > 0 ? -0.15 : 0.15;
    }
    // parachoques delantero
    const bump = add(new THREE.BoxGeometry(0.62, 0.07, 0.12), M.plastic, 0, PLATE_Y + 0.12, 1.1);
    bump.rotation.x = -0.3;
    for (const s of [1, -1]) {
      const b2 = add(new THREE.BoxGeometry(0.2, 0.07, 0.1), M.plastic, s * 0.36, PLATE_Y + 0.12, 1.05);
      b2.rotation.set(-0.3, s * 0.5, 0);
    }
  }
  // ---------- Carrocería (policarbonato pintado) por estilo ----------
  const PB = PLATE_Y - (S.drop || 0); // carrocerías bajas (drift): las ruedas quedan dentro de los pasos
  if (S.profile) {
    const body = extrudeProfile(S.profile, S.width, 0.07, 0.05);
    shape(body, (v) => {
      const nose = THREE.MathUtils.clamp((v.z - S.noseStart) / 0.6, 0, 1);
      const top = THREE.MathUtils.clamp((v.y - S.topStart) / 0.2, 0, 1);
      v.x *= 1 - S.noseTaper * nose - (S.topTaper ?? 0.12) * top;
    });
    const sb = smooth(body);
    planarUV(sb, 1.05, S.width / 2 + 0.1);
    add(sb, paint, 0, PB + S.y, 0);
  }
  if (S.cab) {
    const cabGeo = extrudeProfile(S.cab, S.cabWidth, 0.06, 0.04);
    shape(cabGeo, (v) => { if (v.y > S.cab[1][1] * 0.5) v.x *= S.cabTaper ?? 0.84; });
    add(smooth(cabGeo), M.glass, 0, PB + S.cabY, S.cabZ);
  }
  EXTRAS[style]?.({ add, exh, paint, P: PB, S, g, def, color, W: WHEELS, R: WHEEL_R, CONN_Y });
  // techo pintado sobre el cristal (drift)
  if (S.drift && S.cab) {
    const c0 = S.cab[1], c1 = S.cab[2], tw = S.cabWidth * (S.cabTaper ?? 0.84);
    const roof = add(new THREE.BoxGeometry(tw + 0.05, 0.035, c1[0] - c0[0] + 0.02), paint, 0, PB + S.cabY + Math.min(c0[1], c1[1]) + 0.045, S.cabZ + (c0[0] + c1[0]) / 2);
    roof.castShadow = true;
  }
  // pasos de rueda (aletas) en carrocerías cerradas
  if (S.flatArches && !def.noArches) {
    // aletas planas de rally: banda de sección rectangular (no tubo) desde el costado de la carrocería hasta cubrir todo el ancho del neumático, con labio exterior
    const hubY = CONN_Y - 0.26;
    const Ro = WHEEL_R + 0.075, Ri = WHEEL_R + 0.045, Rl = WHEEL_R + 0.115;
    const body0 = S.width / 2 - 0.03, tireOut = Math.abs(WHEELS[0].x) + 0.16 + 0.015;
    const L = tireOut - body0, xc = (body0 + tireOut) / 2;
    const arc = (r1, r0) => {
      const sh = new THREE.Shape();
      sh.absarc(0, 0, r1, 0, Math.PI, false);
      sh.absarc(0, 0, r0, Math.PI, 0, true);
      sh.closePath();
      return sh;
    };
    const band = new THREE.ExtrudeGeometry(arc(Ro, Ri), { depth: L, bevelEnabled: false, curveSegments: 20 }).translate(0, 0, -L / 2);
    const lip = new THREE.ExtrudeGeometry(arc(Rl, Ri), { depth: 0.014, bevelEnabled: false, curveSegments: 20 }).translate(0, 0, L / 2 - 0.014);
    for (const w of WHEELS) {
      const sx = Math.sign(w.x);
      for (const [geo, mat] of [[band, paint], [lip, paint]]) {
        const a = add(geo.clone().toNonIndexed(), mat, sx * xc, hubY, w.z, g, false);
        a.rotation.y = sx > 0 ? Math.PI / 2 : -Math.PI / 2;
      }
    }
  } else if (S.arches && !def.noArches) {
    const hubY = CONN_Y - 0.26;
    for (const w of WHEELS) {
      const sx = Math.sign(w.x);
      const a = add(new THREE.TorusGeometry(WHEEL_R + 0.07, S.drift ? 0.07 : 0.05, 6, 18, Math.PI), S.drift ? paint : M.arch, sx * (S.width / 2 + S.archX), hubY, w.z, g, false);
      a.rotation.y = Math.PI / 2;
    }
  }
  // matrícula
  if (S.plate) {
    for (const z of [S.plate.zf, S.plate.zr]) {
      if (z === undefined) continue;
      const pl = add(new THREE.PlaneGeometry(0.34, 0.1), plateMat(def.number || '7'), 0, PB + S.plate.y, z, g, false);
      if (z < 0) pl.rotation.y = Math.PI;
    }
  }
  // retrovisores
  if (S.mirrors) {
    for (const sx of [1, -1]) {
      const m = add(new THREE.BoxGeometry(0.1, 0.07, 0.05), paint, sx * S.mirrors.x, PB + S.mirrors.y, S.mirrors.z, g, false);
      add(new THREE.PlaneGeometry(0.08, 0.05), M.chrome, sx * S.mirrors.x, PB + S.mirrors.y, S.mirrors.z - 0.026, g, false).rotation.y = Math.PI;
      m.castShadow = true;
    }
  }
  // líneas de puertas
  if (S.doors) {
    for (const sx of [1, -1]) for (const z of S.doors.z) {
      add(new THREE.BoxGeometry(0.005, S.doors.h, 0.012), M.carbon, sx * (S.width / 2 + 0.052), PB + S.doors.y, z, g, false);
    }
  }

  // calcomanías laterales con el dorsal
  if (S.decal) {
    const dm = decalMat(def.number || '7');
    for (const sd of [1, -1]) {
      const d = add(new THREE.PlaneGeometry(S.decal.size, S.decal.size), dm, sd * S.decal.x, PB + S.decal.y, S.decal.z, g, false);
      d.rotation.y = sd * Math.PI / 2;
    }
  }

  // pilotos traseros
  const tailMat = new THREE.MeshStandardMaterial({ color: '#550000', emissive: '#ff1a1a', emissiveIntensity: 0.6 });
  const revMat = new THREE.MeshStandardMaterial({ color: '#777', emissive: '#ffffff', emissiveIntensity: 0 });
  for (const s2 of [1, -1]) {
    add(new THREE.BoxGeometry(0.14, 0.06, 0.03), tailMat, s2 * S.tailX, PB + S.tailY, S.tailZ, g, false);
    add(new THREE.BoxGeometry(0.16, 0.08, 0.02), M.lens, s2 * S.tailX, PB + S.tailY, S.tailZ - 0.02, g, false);
  }
  add(new THREE.BoxGeometry(0.08, 0.04, 0.03), revMat, 0, PB + S.tailY, S.tailZ, g, false);
  if (S.headY !== undefined) {
    for (const s2 of [1, -1]) {
      add(new THREE.BoxGeometry(0.17, 0.08, 0.03), M.head, s2 * S.headX, PB + S.headY, S.headZ, g, false);
      add(new THREE.BoxGeometry(0.19, 0.1, 0.02), M.lens, s2 * S.headX, PB + S.headY, S.headZ + 0.02, g, false);
    }
  }

  // ---------- Alerón ----------
  if (S.wing) {
    const wing = new THREE.Group();
    wing.position.set(0, PB + S.wing.y, S.wing.z);
    wing.rotation.x = S.wing.tilt ?? 0.12;
    g.add(wing);
    const ww = S.wing.w;
    const wingGeo = new THREE.BoxGeometry(ww, 0.025, S.wing.d ?? 0.34, 1, 1, 3);
    shape(wingGeo, (v) => { v.y += Math.sin((v.z / 0.34 + 0.5) * Math.PI) * 0.03; });
    add(wingGeo, paint, 0, 0, 0, wing);
    for (const s2 of [1, -1]) {
      add(new THREE.BoxGeometry(0.02, 0.14, 0.38), M.carbon, s2 * ww / 2, 0.03, 0, wing, false);
      const strut = add(new THREE.BoxGeometry(0.03, S.wing.strut, 0.06), M.carbon, s2 * 0.16, -S.wing.strut / 2, 0.04, wing, false);
      strut.rotation.x = -0.15;
    }
  }

  // ---------- Antena (tubo con muelle) ----------
  const antenna = new THREE.Group();
  antenna.position.set(-0.17, PLATE_Y + 0.1, -0.28);
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.016, 1.15, 5), M.plastic);
  rod.position.y = 0.58;
  const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.06, 6), new THREE.MeshStandardMaterial({ color: '#ff3b30', emissive: '#ff3b30', emissiveIntensity: 0.3 }));
  tip.position.y = 1.16;
  antenna.add(rod, tip);
  g.add(antenna);
  if (S.drift) antenna.scale.setScalar(0.001); // los de drift no llevan antena

  // ---------- Ruedas (una sola malla por rueda con colores por vértice) ----------
  const wheels = [];
  for (const w of WHEELS) {
    const pivot = new THREE.Group();
    const spin = new THREE.Group();
    const wheel = new THREE.Mesh(wheelGeometry(WHEEL_R, w.x > 0 ? 1 : -1, !!(def.slickWheels ?? S.slick), rim || def.rimColor, def.spokes), M.wheel);
    wheel.castShadow = true; wheel.receiveShadow = true;
    spin.add(wheel);
    pivot.add(spin);
    // disco y pinza de freno (no giran)
    const sx = Math.sign(w.x), k = WHEEL_R / 0.37;
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.15 * k, 0.15 * k, 0.025, 16).rotateZ(Math.PI / 2), M.disc);
    disc.position.x = -sx * 0.02; pivot.add(disc);
    const cal = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.1 * k, 0.12 * k), M.caliper);
    cal.position.set(sx * 0.0, 0.1 * k, -0.06 * k); pivot.add(cal);
    pivot.position.set(w.x, CONN_Y - 0.3, w.z);
    if (def.camber) pivot.rotation.z = sx * def.camber; // caída negativa de los coches de drift
    g.add(pivot);
    wheels.push(pivot);
  }

  // ---------- Suspensión animada ----------
  const unitBox = new THREE.BoxGeometry(1, 1, 1);
  const unitCyl = new THREE.CylinderGeometry(1, 1, 1, 8).translate(0, -0.5, 0); // de 0 a -1 en Y
  const shockGeo = makeShockUnit();
  const susp = WHEELS.map((w) => {
    const s = Math.sign(w.x);
    const lower = add(unitBox, M.plastic, 0, 0, 0, g, false);
    lower.scale.set(1, 0.035, 0.16);
    const upper = add(unitBox, M.carbon, 0, 0, 0, g, false);
    upper.scale.set(1, 0.02, 0.04);
    const hub = add(new THREE.BoxGeometry(0.05, 0.16, 0.08), M.plastic, 0, 0, 0, g, false);
    const shock = new THREE.Mesh(shockGeo, [M.shock, M.spring]);
    g.add(shock);
    const shaft = add(unitCyl, M.chrome, 0, 0, 0, g, false);
    return { w, s, lower, upper, hub, shock, shaft, top: new THREE.Vector3(s * 0.3, 0.12, w.z + (w.front ? -0.06 : 0.06)) };
  });

  const a = new THREE.Vector3(), b = new THREE.Vector3(), d = new THREE.Vector3();
  const DOWN = new THREE.Vector3(0, -1, 0);
  function link(mesh, p1, p2) {
    mesh.position.addVectors(p1, p2).multiplyScalar(0.5);
    d.subVectors(p2, p1);
    mesh.scale.x = d.length();
    mesh.rotation.set(0, 0, Math.atan2(d.y, d.x));
  }
  function along(mesh, p1, p2, radius) {
    mesh.position.copy(p1);
    d.subVectors(p2, p1);
    const len = d.length();
    mesh.quaternion.setFromUnitVectors(DOWN, d.divideScalar(len));
    mesh.scale.set(radius, len, radius);
  }

  // hubY[i]: altura del centro de cada rueda (local)
  function updateSuspension(hubY) {
    for (let i = 0; i < susp.length; i++) {
      const p = susp[i], ax = Math.abs(p.w.x), s = p.s, z = p.w.z, y = hubY[i];
      // trapecio inferior
      a.set(s * 0.16, PLATE_Y + 0.02, z); b.set(s * (ax - 0.13), y - 0.04, z);
      link(p.lower, a, b);
      const arm = b.clone().lerp(a, 0.28);
      // tirante superior
      a.set(s * 0.12, PLATE_Y + 0.2, z); b.set(s * (ax - 0.15), y + 0.08, z);
      link(p.upper, a, b);
      // mangueta
      p.hub.position.set(s * (ax - 0.14), y, z);
      // amortiguador (de la torreta al trapecio)
      along(p.shock, p.top, arm, 1);
      along(p.shaft, p.top, arm, 0.012);
    }
  }
  updateSuspension(WHEELS.map(() => CONN_Y - 0.25));

  // fusionar piezas fijas por material (menos llamadas de dibujo)
  const dynamic = new Set([antenna, ...wheels]);
  for (const p of susp) { dynamic.add(p.lower); dynamic.add(p.upper); dynamic.add(p.hub); dynamic.add(p.shock); dynamic.add(p.shaft); }
  const shell = mergeStatic(g, dynamic);
  const dmg = makeDamage(shell, paint);
  // carrocería cerrada y baja (drift): los amortiguadores no se ven y asomarían por el capó
  if (S.drift) for (const p of susp) for (const m of [p.upper, p.shock, p.shaft]) m.scale.set(0, 0, 0), (m.userData.hide = true);
  const detail = susp.flatMap((p) => [p.lower, p.upper, p.hub, p.shock, p.shaft]).filter((m) => !m.userData.hide);
  if (S.drift) for (const p of susp) { p.upper.visible = p.shock.visible = p.shaft.visible = false; }

  g.userData = { ...dmg, exhausts, detail, wheels, antenna, antennaBase: new THREE.Vector3(-0.1, 0, 0), tailMat, revMat, updateSuspension, paint };
  return g;
}

// ---------- COC-30: coches realistas (pack «Calle») ----------
// La carrocería se construye a escala real y se reduce con def.realScale; las ruedas son las del modelo real,
// montadas en los anclajes de la física (pivote: dirección; hijo 0: giro), como las de los coches RC.
const REAL = { viento: { build: buildViento, wheel: vientoWheel, dims: VIENTO }, brio: { build: buildBrio, wheel: brioWheel, dims: BRIO }, cierzo: { build: buildCierzo, wheel: cierzoWheel, dims: CIERZO }, brisa: { build: buildBrisa, wheel: brisaWheel, dims: BRISA }, siroco: { build: buildSiroco, wheel: sirocoWheel, dims: SIROCO } };
// PAK-03: las plantillas de los coches realistas tardan en construirse (rayos de las luces); se preparan en ratos libres
// del menú, una a una, para que elegir uno por primera vez no congele el juego
export function prewarmReal(ids) {
  const todo = [...new Set(ids)].filter((id) => REAL[id]), m = new THREE.MeshStandardMaterial();
  const idle = (f) => (globalThis.requestIdleCallback ? requestIdleCallback(f, { timeout: 3000 }) : setTimeout(f, 60));
  const step = () => { const id = todo.shift(); if (!id) return; try { REAL[id].build(m); } catch { /* se construirá al usarlo */ } setTimeout(() => idle(step), 500); };
  setTimeout(() => idle(step), 2500);
}
function buildRealModel(def, color, WHEELS, CONN_Y, rim) {
  const R = REAL[def.real], k = def.realScale;
  const g = new THREE.Group();
  const paint = mats(color, '', 'street');
  paint.metalness = 0.45; paint.roughness = 0.3;
  const parts = R.build(paint);
  // altura de la carrocería: el buje en reposo (def.realHub, local) coincide con el de la rueda del modelo real
  parts.body.scale.setScalar(k);
  parts.body.position.y = def.realHub - R.dims.R * k;
  g.add(parts.body);
  const exhausts = parts.exhausts.map((e) => ({ pos: e.pos.multiplyScalar(k).add(parts.body.position), dir: e.dir }));
  const rimMat = rim ? new THREE.MeshStandardMaterial({ color: rim, metalness: 0.9, roughness: 0.3 }) : null;
  const wheels = WHEELS.map((w) => {
    const pivot = new THREE.Group(), spin = new THREE.Group();
    const { spin: wh, fixed } = R.wheel();
    if (rimMat) wh.traverse((o) => { if (o.isMesh && o.material.color?.getHexString() === 'c3c8ce') o.material = rimMat; });
    for (const o of [wh, fixed]) { o.scale.setScalar(k); if (w.x < 0) o.rotation.y = Math.PI; }
    spin.add(wh); pivot.add(spin, fixed);
    pivot.position.set(w.x, def.realHub, w.z);
    g.add(pivot);
    return pivot;
  });
  const antenna = new THREE.Object3D(); g.add(antenna); // no lleva antena; car.js la mueve igualmente
  const dynamic = new Set([antenna, ...wheels]);
  const shell = mergeStatic(g, dynamic);
  const dmg = makeDamage(shell, paint);
  g.userData = { ...dmg, exhausts, detail: [], wheels, antenna, antennaBase: new THREE.Vector3(), tailMat: parts.tailMat, revMat: parts.revMat, updateSuspension() {}, paint };
  return g;
}
