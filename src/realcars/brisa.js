// Pack «Calle» (coches realistas): compacto de 3 puertas «Brisa», diseño propio. Formas redondeadas, techo con alerón.
// Se construye a escala real (metros, +Z adelante, +Y arriba, +X izquierda, suelo en y = 0) y carModel.js lo escala al tamaño del juego.
// Las ruedas las monta carModel.js (giran y dirigen); aquí solo la carrocería, el interior y las luces.
import * as THREE from 'three';
import { mergeVertices, mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { computeBoundsTree, acceleratedRaycast } from 'three-mesh-bvh';
import { TessellateModifier } from 'three/examples/jsm/modifiers/TessellateModifier.js';

// «Brisa»: compacto de 3 puertas de diseño propio (ejes: +Z adelante, +Y arriba, +X izquierda). Medidas en metros reales.
const L = { wb: 2.62, track: 1.55, R: 0.315, W: 1.8 };
const FLOOR = 0.38;
const AF = 1.31, AR = -1.31, AY = L.R, AREAD = 0.355;
const mat = {
  trim: new THREE.MeshStandardMaterial({ color: '#121316', roughness: 0.55 }),
  gloss: new THREE.MeshStandardMaterial({ color: '#08090a', metalness: 0.6, roughness: 0.12 }),
  inner: new THREE.MeshStandardMaterial({ color: '#1b1c20', roughness: 0.9 }),
  seat: new THREE.MeshStandardMaterial({ color: '#2b2c31', roughness: 0.85 }),
  fabric: new THREE.MeshStandardMaterial({ color: '#3c4048', roughness: 1 }),
  glass: new THREE.MeshPhysicalMaterial({ color: '#0c131a', roughness: 0.04, metalness: 0.1, clearcoat: 1, transparent: true, opacity: 0.5, side: THREE.DoubleSide, depthWrite: false }),
  chrome: new THREE.MeshStandardMaterial({ color: '#dfe3e7', metalness: 1, roughness: 0.16 }),
  tire: new THREE.MeshStandardMaterial({ color: '#141414', roughness: 0.95 }),
  rim: new THREE.MeshStandardMaterial({ color: '#c3c8ce', metalness: 0.9, roughness: 0.28 }),
  disc: new THREE.MeshStandardMaterial({ color: '#7d8187', metalness: 0.9, roughness: 0.4 }),
  cal: new THREE.MeshStandardMaterial({ color: '#2a2d33', metalness: 0.5, roughness: 0.35 }),
};
let paint = null; // marcador que luego se cambia por la pintura de cada coche
let tailMat = null, revMat = null;

// ---------- Línea de cintura e invernadero (habitáculo con techo) ----------
const YB = 0.945;                                   // base de las ventanillas
const yR = (z) => 1.452 - 0.034 * ((z + 0.45) / 1.0) ** 2; // borde del techo, cae un poco hacia atrás
const ZA0 = 0.92, ZA1 = 0.06, ZD0 = -1.8, ZD1 = -1.48;  // pilar A (base → techo) y pilar D
const YA = yR(ZA1), YD = yR(ZD1);
const zA = (y) => ZA0 + (ZA1 - ZA0) * (y - YB) / (YA - YB);
const zD = (y) => ZD0 + (ZD1 - ZD0) * (y - YB) / (YD - YB);
let XB = 0.78;                                      // ancho de la carrocería en la cintura (se mide con un rayo)
// costado del invernadero: plano inclinado (caída hacia dentro) que se estrecha detrás igual que la planta de la carrocería
const xs = (y, z = 0) => (XB - 0.02 - (y - YB) * 0.34) * (1 - 0.2 * Math.max(0, (Math.abs(z) - 1.25) / 0.9) ** 2);
const CROWN = 0.055;                                // bombeo del techo

// factor de anchura de la carrocería según altura y posición (planta redondeada, aletas, hombro)
function kf(y, z) {
    // planta en «pastilla»: los extremos se redondean desde lejos y más arriba que abajo
  const endF = Math.max(0, (Math.abs(z) - 1.25) / 0.9);
  const top = THREE.MathUtils.clamp((y - 0.45) / 0.5, 0, 1);
  let k = 1 - 0.2 * endF * endF * (0.7 + 0.3 * top) - 0.09 * top * top;
  const sstep = (a, b, t) => THREE.MathUtils.smoothstep(t, a, b);
  if (y < 0.32) k -= 0.05 * ((0.32 - y) / 0.13) ** 2;                                        // bajos metidos hacia dentro
  const nearWheel = Math.min(Math.abs(z - AF), Math.abs(z - AR));
  const wf = Math.cos(Math.min(1, nearWheel / 0.6) * Math.PI / 2) ** 2;
  k += 0.035 * wf * Math.sin(Math.PI * THREE.MathUtils.clamp((y - 0.22) / 0.56, 0, 1));     // aletas redondas sobre las ruedas
  // bajo de puerta esculpido y línea de hombro, con transiciones suaves (sin escalones)
  k -= 0.016 * (1 - wf) * sstep(0.28, 0.36, y) * (1 - sstep(0.5, 0.6, y)) * (1 - sstep(1.1, 1.3, Math.abs(z)));
  k += 0.008 * sstep(0.72, 0.78, y) * (1 - sstep(0.82, 0.88, y)) * (1 - sstep(1.5, 1.8, Math.abs(z)));
  return k;
}

function bodyGeo() {
  const s0 = new THREE.Shape();
  // los tramos rectos se trocean (≤ 7 cm) para que las tiras de la extrusión casen con los costados subdivididos
  let cz = 2.0, cy = 0.19;
  const s = { moveTo: (z, y) => { s0.moveTo(z, y); cz = z; cy = y; },
    lineTo: (z, y) => { const n = Math.max(1, Math.ceil(Math.hypot(z - cz, y - cy) / 0.07)); for (let i = 1; i <= n; i++) s0.lineTo(cz + (z - cz) * i / n, cy + (y - cy) * i / n); cz = z; cy = y; },
    absarc: (...a) => { s0.absarc(...a); const e = s0.currentPoint; cz = e.x; cy = e.y; },
    closePath: () => { s.lineTo(2.0, 0.19); s0.closePath(); } };
  const B = 0.19; // bajos
  s.moveTo(2.0, B);
  const arch = (zc) => { s.lineTo(zc + AREAD, B); s.absarc(zc, AY, AREAD, Math.atan2(B - AY, AREAD), Math.PI - Math.atan2(B - AY, AREAD), false); };
  arch(AF);
  arch(AR);
  s.lineTo(-1.86, B);
  // trasera vertical de compacto: paragolpes, escalón y portón; cintura plana; capó corto que cae al morro
  [[-1.94, 0.25], [-1.985, 0.38], [-1.99, 0.5], [-1.975, 0.6], [-1.95, 0.68], [-1.925, 0.77], [-1.9, 0.85], [-1.86, 0.91], [-1.81, 0.935],
    [-1.7, 0.94], [-1.5, 0.93], [-1.25, 0.93], [-1.0, 0.93], [-0.75, 0.93], [-0.5, 0.93], [-0.25, 0.93], [0.0, 0.93], [0.25, 0.93], [0.5, 0.93], [0.75, 0.93], [0.84, 0.93], [0.9, 0.93],
    [1.0, 0.922], [1.3, 0.895], [1.6, 0.85], [1.82, 0.795], [1.97, 0.735], [2.07, 0.665], [2.125, 0.585], [2.15, 0.49], [2.145, 0.38], [2.115, 0.29], [2.05, 0.215]]
    .forEach(([z, y]) => s.lineTo(z, y));
  s.closePath();
  const bev = 0.17;
  const g = new THREE.ExtrudeGeometry(s0, { depth: L.W - 2 * bev, bevelEnabled: true, bevelThickness: bev, bevelSize: 0.06, bevelSegments: 7, curveSegments: 22, steps: 18 });
  g.translate(0, 0, -(L.W - 2 * bev) / 2);
  g.rotateY(-Math.PI / 2);
  g.deleteAttribute('uv'); g.deleteAttribute('normal');
  // las tapas de la extrusión (los costados del coche) son triángulos enormes: solo esas se subdividen
  const gn = g.index ? g.toNonIndexed() : g, gp = gn.attributes.position, gr = g.groups;
  const part = (mi) => { const arr = []; for (const grp of gr) if (grp.materialIndex === mi) for (let i = grp.start; i < grp.start + grp.count; i++) arr.push(gp.getX(i), gp.getY(i), gp.getZ(i));
    const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute(arr, 3)); return b; };
  const gt = mergeGeometries([new TessellateModifier(0.035, 60).modify(part(0)), part(1)]);
  const p = gt.attributes.position, half = L.W / 2;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i);
    let y = p.getY(i);
    const k = kf(y, z);
    p.setX(i, x * k);
  }
  // normales suaves ponderadas por área (los triángulos finos de la subdivisión no meten ruido)
  const sm = mergeVertices(gt, 1e-4); sm.computeVertexNormals();
  // costados (tapas de la extrusión): normal exacta de la superficie x = ±W/2·k(y, z), sin depender de los triángulos
  { const q = sm.attributes.position, nn = sm.attributes.normal, e = 0.002;
    for (let i = 0; i < q.count; i++) {
      const x = q.getX(i), y = q.getY(i), z = q.getZ(i), k = kf(y, z);
      if (Math.abs(x) / k < half - 0.0015) continue;
      const sx = Math.sign(x), dky = (kf(y + e, z) - kf(y - e, z)) / (2 * e), dkz = (kf(y, z + e) - kf(y, z - e)) / (2 * e);
      const n = new THREE.Vector3(sx, -sx * half * dky * sx, -sx * half * dkz * sx).normalize();
      nn.setXYZ(i, n.x, n.y, n.z);
    } }
  // hueco del habitáculo: se hunde después de calcular las normales para que no ensucie el brillo de los costados
  const q = sm.attributes.position;
  for (let i = 0; i < q.count; i++) if (q.getY(i) > 0.88 && q.getZ(i) > -1.76 && q.getZ(i) < 0.86 && Math.abs(q.getX(i)) < half * 0.91 - 0.2) q.setY(i, FLOOR);
  return sm;
}

function wheel() {
  // llanta de 17" con 6 radios en Y, aro pulido y neumático 215/45
  const g = new THREE.Group();
  const r = L.R, w = 0.215, RR = 0.216;
  const prof = [new THREE.Vector2(RR - 0.005, -w / 2)];
  for (let i = 0; i <= 12; i++) { const a = -Math.PI / 2 + (i / 12) * Math.PI; prof.push(new THREE.Vector2(r - 0.04 + Math.cos(a) * 0.04, Math.sin(a) * (w / 2))); }
  prof.push(new THREE.Vector2(RR - 0.005, w / 2));
  const tire = new THREE.Mesh(new THREE.LatheGeometry(prof, 48).rotateZ(Math.PI / 2), mat.tire); tire.castShadow = true; g.add(tire);
  const dark = new THREE.MeshStandardMaterial({ color: '#2b2e33', metalness: 0.7, roughness: 0.35, side: THREE.DoubleSide });
  const polish = new THREE.MeshStandardMaterial({ color: '#e6e9ec', metalness: 1, roughness: 0.12 });
  g.add(new THREE.Mesh(new THREE.CylinderGeometry(RR - 0.01, RR - 0.01, w - 0.02, 40, 1, true).rotateZ(Math.PI / 2), dark));
  const lip = new THREE.Mesh(new THREE.TorusGeometry(RR - 0.006, 0.009, 6, 48).rotateY(Math.PI / 2), polish); lip.position.x = w / 2 - 0.01; g.add(lip);
  // radio entre dos puntos 3D: caja orientada (más hundido en el centro → cóncavo)
  const strut = (a, b, wd, dp) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(dp, a.distanceTo(b), wd), mat.rim);
    m.position.copy(a).lerp(b, 0.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize()); m.castShadow = true; g.add(m);
  };
  const P = (rad, ang, x) => new THREE.Vector3(x, Math.cos(ang) * rad, Math.sin(ang) * rad);
  const xo = w / 2 - 0.025;
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    strut(P(0.05, a, xo - 0.04), P(0.125, a, xo - 0.022), 0.028, 0.02);          // tronco
    for (const s of [-1, 1]) strut(P(0.11, a + s * 0.03, xo - 0.024), P(RR - 0.012, a + s * 0.17, xo - 0.006), 0.014, 0.018); // ramas de la Y
  }
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.066, 0.035, 24).rotateZ(Math.PI / 2), mat.rim); hub.position.x = xo - 0.05; g.add(hub);
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.012, 20).rotateZ(Math.PI / 2), polish); cap.position.x = xo - 0.03; g.add(cap);
  for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2 + 0.3; const nut = new THREE.Mesh(new THREE.CylinderGeometry(0.0085, 0.0085, 0.02, 6).rotateZ(Math.PI / 2), polish); nut.position.set(xo - 0.035, Math.cos(a) * 0.043, Math.sin(a) * 0.043); g.add(nut); }
  // freno: disco ventilado con ranuras curvas y pinza flotante gris
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.024, 36).rotateZ(Math.PI / 2), mat.disc); disc.position.x = -0.03; g.add(disc);
  const slotM = new THREE.MeshStandardMaterial({ color: '#3a3c40', metalness: 0.6, roughness: 0.5 });
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; const sl = new THREE.Mesh(new THREE.BoxGeometry(0.002, 0.05, 0.005), slotM); sl.position.set(-0.017, Math.cos(a) * 0.12, Math.sin(a) * 0.12); sl.rotation.x = -a + 0.5; g.add(sl); }
  const hat = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.04, 24).rotateZ(Math.PI / 2), mat.disc); hat.position.x = -0.02; g.add(hat);
  const cal = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.12, 0.075), mat.cal); cal.position.set(-0.012, 0.125, -0.07); cal.rotation.x = 0.5; // la pinza no gira
  return { spin: g, fixed: cal };
}

// gira la cara de una geometría para que su normal media apunte a «out»
function orient(geo, out) {
  geo.computeVertexNormals();
  const n = geo.attributes.normal; let d = 0;
  for (let i = 0; i < n.count; i++) d += n.getX(i) * out.x + n.getY(i) * out.y + n.getZ(i) * out.z;
  if (d < 0) {
    if (geo.index) { const ix = geo.index.array; for (let i = 0; i < ix.length; i += 3) { const t = ix[i + 1]; ix[i + 1] = ix[i + 2]; ix[i + 2] = t; } }
    else { const a = geo.attributes.position.array; for (let i = 0; i < a.length; i += 9) for (let c = 0; c < 3; c++) { const t = a[i + 3 + c]; a[i + 3 + c] = a[i + 6 + c]; a[i + 6 + c] = t; } }
    geo.computeVertexNormals();
  }
  return geo;
}
// rejilla paramétrica fn(u, v) → Vector3
function grid(fn, NU, NV, out) {
  const pos = [], idx = [];
  for (let j = 0; j <= NV; j++) for (let i = 0; i <= NU; i++) { const q = fn(i / NU, j / NV); pos.push(q.x, q.y, q.z); }
  for (let j = 0; j < NV; j++) for (let i = 0; i < NU; i++) { const a0 = j * (NU + 1) + i, c0 = a0 + NU + 1; idx.push(a0, a0 + 1, c0, a0 + 1, c0 + 1, c0); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx);
  return orient(geo, out);
}
const tube = (pts, r, m, seg = 6) => new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), pts.length * 3, r, seg), m);


function build(exhausts) {
  const g = new THREE.Group();
  const add = (geo, m, x = 0, y = 0, z = 0, sh = true) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = sh; o.receiveShadow = true; g.add(o); return o; };
  const body = add(bodyGeo(), paint);
  body.geometry.computeBoundsTree = computeBoundsTree; body.geometry.computeBoundsTree(); body.raycast = acceleratedRaycast; // muchos rayos para las luces
  body.updateMatrixWorld();
  const ray = new THREE.Raycaster();
  const hitOn = (obj, o, d) => { ray.set(o, d); const h = ray.intersectObject(obj)[0]; return h ? { p: h.point, n: h.face.normal.clone().transformDirection(obj.matrixWorld) } : null; };
  const hit = (o, d) => hitOn(body, o, d);
  { const h = hit(new THREE.Vector3(3, YB - 0.015, -0.4), new THREE.Vector3(-1, 0, 0)); if (h) XB = h.p.x; }
  const T = 0.975; // borde superior de las puertas (con el biselado)

  // ---------- Habitáculo ----------
  const F = FLOOR;
  add(new THREE.BoxGeometry(1.5, 0.012, 2.6), mat.inner, 0, F + 0.008, -0.47, false);
  for (const sx of [1, -1]) {
    add(new THREE.BoxGeometry(0.02, T - F - 0.02, 2.6), mat.trim, sx * 0.745, (T + F) / 2 - 0.01, -0.47, false); // paneles de puerta
    for (const [z, l] of [[-0.05, 0.6], [-0.95, 0.42]]) add(new THREE.BoxGeometry(0.06, 0.035, l), mat.seat, sx * 0.71, F + 0.33, z, false); // reposabrazos
  }
  add(new THREE.BoxGeometry(0.2, 0.18, 1.0), mat.trim, 0, F + 0.09, -0.05, false); // consola central
  add(new THREE.BoxGeometry(0.06, 0.02, 0.1), mat.chrome, 0, F + 0.19, -0.02, false); // selector
  const seat = (x, z, w, rake, rear) => {
    add(new THREE.BoxGeometry(w, 0.11, 0.48), mat.seat, x, F + 0.2, z);
    add(new THREE.BoxGeometry(w - 0.08, 0.012, 0.4), mat.fabric, x, F + 0.257, z + 0.01, false);
    const bk = new THREE.Group(); bk.position.set(x, F + 0.25, z - 0.25); bk.rotation.x = -rake; g.add(bk);
    const back = new THREE.Mesh(new THREE.BoxGeometry(w, 0.56, 0.1), mat.seat); back.position.y = 0.28; back.castShadow = true; bk.add(back);
    const ins = new THREE.Mesh(new THREE.BoxGeometry(w - 0.12, 0.42, 0.01), mat.fabric); ins.position.set(0, 0.27, 0.052); bk.add(ins);
    for (const hx of rear ? [-0.42, 0, 0.42] : [0]) { const hr = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.14, 0.09), mat.seat); hr.position.set(hx, 0.66, -0.01); bk.add(hr);
      for (const px of [-0.07, 0.07]) { const post = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.08), mat.chrome); post.position.set(hx + px, 0.57, -0.01); bk.add(post); } }
    if (!rear) for (const ex of [-w / 2 + 0.03, w / 2 - 0.03]) { const wg = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.44, 0.15), mat.seat); wg.position.set(ex, 0.25, 0.03); bk.add(wg); }
  };
  for (const sx of [1, -1]) seat(sx * 0.37, -0.18, 0.5, 0.2, false);
  seat(0, -1.05, 1.3, 0.24, true);
  add(new THREE.BoxGeometry(1.45, 0.02, 0.45), mat.inner, 0, T - 0.02, -1.6, false); // bandeja del maletero
  // salpicadero horizontal con pantalla flotante y cuadro digital
  add(new THREE.BoxGeometry(1.48, 0.22, 0.42), mat.trim, 0, T - 0.11, 0.66, false);
  add(new THREE.BoxGeometry(1.46, 0.05, 0.2), mat.inner, 0, T - 0.12, 0.44, false); // moldura
  const scrM = new THREE.MeshStandardMaterial({ color: '#05070a', emissive: '#2f6fb8', emissiveIntensity: 0.55, roughness: 0.1 });
  const scr = add(new THREE.BoxGeometry(0.3, 0.17, 0.015), scrM, 0, T + 0.07, 0.5, false); scr.rotation.x = -0.2;
  add(new THREE.BoxGeometry(0.31, 0.18, 0.012), mat.gloss, 0, T + 0.07, 0.508, false).rotation.x = -0.2;
  const clu = add(new THREE.BoxGeometry(0.28, 0.1, 0.012), scrM, 0.37, T + 0.03, 0.5, false); clu.rotation.x = -0.25;
  for (const vx of [-0.62, 0.62]) add(new THREE.BoxGeometry(0.1, 0.05, 0.02), mat.chrome, vx, T - 0.06, 0.448, false); // aireadores
  // volante: aro con base plana, 3 radios, columna hacia el salpicadero
  const st = new THREE.Group(); st.position.set(0.37, T - 0.04, 0.3); st.rotation.x = 0.42; g.add(st);
  const leather = new THREE.MeshStandardMaterial({ color: '#18191c', roughness: 0.7 });
  const ringPts = [];
  for (let i = 0; i <= 40; i++) { const a = (i / 40) * Math.PI * 2; ringPts.push(new THREE.Vector3(Math.cos(a) * 0.18, Math.max(-0.15, Math.sin(a) * 0.18), 0)); }
  st.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(ringPts, true), 80, 0.018, 8, true), leather));
  const hubM = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.06, 0.04, 20).rotateX(Math.PI / 2), leather); hubM.position.z = 0.012; st.add(hubM);
  for (const a of [Math.PI, 0, -Math.PI / 2]) { const sp = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.035, 0.014), mat.rim); sp.position.set(Math.cos(a) * 0.11, Math.sin(a) * 0.11, 0.006); sp.rotation.z = a; st.add(sp); }
  const col = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.035, 0.26, 10).rotateX(Math.PI / 2), leather); col.position.z = 0.14; st.add(col);
  // retrovisor interior
  add(new THREE.BoxGeometry(0.22, 0.06, 0.02), mat.trim, 0, YA - 0.08, 0.06, false);

  // ---------- Invernadero: costados con huecos de ventanilla, techo, parabrisas y luneta ----------
  const side = (sx, z, y, dx = 0) => new THREE.Vector3(sx * (xs(y, z) + dx), y, z);
  // contorno del costado (z, y)
  const outline = [];
  for (let i = 0; i <= 8; i++) { const y = YB + (YA - YB) * i / 8; outline.push([zA(y), y]); }
  for (let i = 1; i < 24; i++) { const z = ZA1 + (ZD1 - ZA1) * i / 24; outline.push([z, yR(z)]); }
  for (let i = 8; i >= 0; i--) { const y = YB + (YD - YB) * i / 8; outline.push([zD(y), y]); }
  // ventanillas: delantera larga (puerta de 3 puertas) y lateral trasera fija cuyo borde de abajo sube hacia atrás
  const yb = YB + 0.025, top = (z) => yR(z) - 0.06, ZB0 = -0.56, ZB1 = -0.66; // pilar B
  const winF = [], winR = [];
  for (let i = 0; i <= 6; i++) { const y = yb + (top(ZA1) - 0.01 - yb) * i / 6; winF.push([zA(y) - 0.07, y]); }
  for (let i = 1; i <= 10; i++) { const z = zA(top(ZA1)) - 0.07 + (ZB0 - zA(top(ZA1)) + 0.07) * i / 10; winF.push([z, top(z)]); }
  winF.push([ZB0, yb]);
  winR.push([ZB1, yb]);
  for (let i = 0; i <= 8; i++) { const z = ZB1 + (-1.12 - ZB1) * i / 8; winR.push([z, top(z)]); }
  { const y0 = top(-1.12), y1 = yb + 0.09;
    for (let i = 1; i <= 6; i++) { const t = i / 6, y = y0 + (y1 - y0) * t; winR.push([-1.12 + (zD(y) + 0.11 - -1.12) * Math.min(1, t * 1.6), y]); }
    for (let i = 1; i < 6; i++) { const t = i / 6, z = zD(y1) + 0.11 + (ZB1 - zD(y1) - 0.11) * t; winR.push([z, y1 + (yb - y1) * t * t]); } }
  const shapeOf = (pts) => { const s = new THREE.Shape(); pts.forEach(([z, y], i) => (i ? s.lineTo(z, y) : s.moveTo(z, y))); s.closePath(); return s; };
  const onSide = (geo0, sx, dx) => { const geo = new TessellateModifier(0.06, 30).modify(geo0.index ? geo0.toNonIndexed() : geo0); geo.deleteAttribute('uv'); const p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const z = p.getX(i), y = p.getY(i); p.setXYZ(i, sx * (xs(y, z) + dx), y, z); } return orient(geo, new THREE.Vector3(sx, 0, 0)); };
  const blackPil = new THREE.MeshStandardMaterial({ color: '#07080a', metalness: 0.6, roughness: 0.1, polygonOffset: true, polygonOffsetFactor: -2 });
  for (const sx of [1, -1]) {
    const sh = shapeOf(outline); sh.holes = [winF, winR].map((w) => shapeOf(w));
    add(onSide(new THREE.ShapeGeometry(sh, 4), sx, 0), paint);
    const inner = add(onSide(new THREE.ShapeGeometry(sh, 4), sx, -0.012), mat.inner, 0, 0, 0, false); inner.material = mat.inner.clone(); inner.material.side = THREE.BackSide;
    for (const w of [winF, winR]) {
      const gl = new THREE.Mesh(onSide(new THREE.ShapeGeometry(shapeOf(w)), sx, -0.006), mat.glass); g.add(gl);
      const loop = w.map(([z, y]) => side(sx, z, y, 0.002)); loop.push(loop[0].clone());
      g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(loop, false, 'catmullrom', 0.05), 160, 0.009, 6), mat.trim));
    }
    // pilar B en negro brillante
    for (const [z0, z1] of [[ZB0, ZB1]]) {
      const pts = [[z0, yb - 0.02], [z1, yb - 0.02], [z1, top(z1) + 0.02], [z0, top(z0) + 0.02]];
      add(onSide(new THREE.ShapeGeometry(shapeOf(pts)), sx, 0.003), blackPil, 0, 0, 0, false);
    }
    // moldura cromada de cintura y burlete negro
    g.add(tube([side(sx, zA(YB) - 0.05, YB + 0.012, 0.012), side(sx, -0.4, YB + 0.012, 0.012), side(sx, zD(YB) + 0.06, YB + 0.012, 0.012)], 0.007, mat.chrome));
    // arista del techo y pilares A / D (tubos de chapa sobre las uniones)
    const rail = []; for (let i = 0; i <= 24; i++) { const z = ZA1 + (ZD1 - ZA1) * i / 24; rail.push(side(sx, z, yR(z))); }
    const rr = add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rail), 96, 0.042, 12), paint);
    add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([side(sx, zA(YB), YB), side(sx, ZA1, YA)]), 16, 0.032, 10), paint);
    add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([side(sx, zD(YB), YB), side(sx, ZD1, YD)]), 16, 0.032, 10), paint);
  }
  // techo: rejilla entre las dos aristas con bombeo; el borde delantero sigue la curva del parabrisas
  const WT = 0.08, WB = 0.1, WR = 0.07;
  const roofPt = (u, s) => { const zf = ZA1 + WT * (1 - u * u), zr = ZD1 - WR * (1 - u * u), z = zf + (zr - zf) * s, y = yR(THREE.MathUtils.clamp(z, ZD1, ZA1)) + CROWN * (1 - u * u); return new THREE.Vector3(u * xs(y - CROWN * (1 - u * u), z), y, z); };
  const roof = add(grid((i, j) => roofPt(-1 + 2 * i, j), 24, 24, new THREE.Vector3(0, 1, 0)), paint);
  const liner = add(grid((i, j) => roofPt(-1 + 2 * i, j).add(new THREE.Vector3(0, -0.025, 0)), 16, 16, new THREE.Vector3(0, 1, 0)), mat.fabric.clone(), 0, 0, 0, false); liner.material.side = THREE.BackSide;
  // parabrisas: envolvente, base adelantada en el centro; techo y base con el mismo bombeo
  const wsPt = (u, v) => {
    const y0 = YB, y1 = YA + CROWN * (1 - u * u);
    const y = y0 + (y1 - y0) * v, zl = zA(YB + (YA - YB) * v);
    const z = zl + (WB + (WT - WB) * v) * (1 - u * u) + 0.03 * Math.sin(Math.PI * v) * (1 - u * u);
    return new THREE.Vector3(u * xs(YB + (YA - YB) * v, zl), y, z);
  };
  add(grid((i, j) => wsPt(-1 + 2 * i, j), 24, 12, new THREE.Vector3(0, 0.6, 1)), mat.glass, 0, 0, 0, false);
  { const rim = []; for (let i = 0; i <= 10; i++) rim.push(wsPt(-1, i / 10)); for (let i = 1; i < 24; i++) rim.push(wsPt(-1 + 2 * i / 24, 1)); for (let i = 10; i >= 0; i--) rim.push(wsPt(1, i / 10));
    g.add(tube(rim, 0.014, mat.trim)); g.add(tube(Array.from({ length: 25 }, (_, i) => wsPt(-1 + 2 * i / 24, 0)), 0.02, mat.trim)); }
  // cara trasera superior (chapa) y luneta encima
  const rwPt = (u, v) => { const y = YB + (YD - YB) * v, zl = zD(y); return new THREE.Vector3(u * xs(y, zl), y + CROWN * (1 - u * u) * v, zl - (0.07 + (WR - 0.07) * v) * (1 - u * u)); };
  add(grid((i, j) => rwPt(-1 + 2 * i, j), 20, 10, new THREE.Vector3(0, 0.4, -1)), paint);
  const rgPt = (u, v) => rwPt(u * 0.86, 0.12 + v * 0.8).add(new THREE.Vector3(0, 0.004, -0.006));
  const blackGlass = new THREE.MeshPhysicalMaterial({ color: '#06090c', metalness: 0.3, roughness: 0.04, clearcoat: 1, polygonOffset: true, polygonOffsetFactor: -3 });
  add(grid((i, j) => rgPt(-1 + 2 * i, j), 20, 10, new THREE.Vector3(0, 0.4, -1)), blackGlass, 0, 0, 0, false);
  { const r2 = []; for (let i = 0; i <= 8; i++) r2.push(rgPt(-1, i / 8)); for (let i = 1; i < 16; i++) r2.push(rgPt(-1 + 2 * i / 16, 1)); for (let i = 8; i >= 0; i--) r2.push(rgPt(1, i / 8)); for (let i = 15; i > 0; i--) r2.push(rgPt(-1 + 2 * i / 16, 0)); r2.push(r2[0].clone());
    g.add(tube(r2, 0.007, mat.trim)); }
  // limpiaparabrisas trasero
  { const piv = rgPt(0, 0.04); const arm = add(new THREE.BoxGeometry(0.5, 0.012, 0.012), mat.trim, 0, 0, 0, false);
    const end = rgPt(-0.55, 0.45); arm.position.copy(piv).lerp(end, 0.5).add(new THREE.Vector3(0, 0, -0.015)); arm.lookAt(arm.position.clone().add(new THREE.Vector3(0, 0.4, -1))); arm.rotateZ(Math.atan2(end.y - piv.y, end.x - piv.x) * -1);
    add(new THREE.CylinderGeometry(0.02, 0.02, 0.03, 12).rotateX(Math.PI / 2 - 0.4), mat.trim, piv.x, piv.y, piv.z - 0.02, false); }
  // alerón de techo con tercera luz de freno debajo
  { const sp = new THREE.Shape(); sp.moveTo(0, 0); sp.lineTo(-0.2, -0.015); sp.lineTo(-0.22, -0.04); sp.lineTo(-0.05, -0.035); sp.closePath();
    const sw = 2 * xs(YD, ZD1) - 0.06; const wg = new THREE.ExtrudeGeometry(sp, { depth: sw, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.012, bevelSegments: 3 }); wg.translate(0, 0, -sw / 2); wg.rotateY(-Math.PI / 2);
    const h = hitOn(roof, new THREE.Vector3(0, 3, ZD1 - WR + 0.06), new THREE.Vector3(0, -1, 0));
    const w = add(wg, paint, 0, (h ? h.p.y : YD + CROWN) - 0.006, ZD1 - WR + 0.06);
    add(new THREE.BoxGeometry(0.42, 0.012, 0.012), new THREE.MeshStandardMaterial({ color: '#ff2a2a', emissive: '#ff1010', emissiveIntensity: 1.8 }), 0, w.position.y - 0.045, w.position.z - 0.2, false); }
  // antena de aleta de tiburón
  { const fs = new THREE.Shape(); fs.moveTo(0, 0); fs.quadraticCurveTo(-0.02, 0.07, -0.13, 0.075); fs.lineTo(-0.2, 0); fs.closePath();
    const fg = new THREE.ExtrudeGeometry(fs, { depth: 0.03, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.01, bevelSegments: 4 }); fg.translate(0, 0, -0.015); fg.rotateY(-Math.PI / 2);
    const h = hitOn(roof, new THREE.Vector3(0, 3, -1.3), new THREE.Vector3(0, -1, 0)); add(fg, mat.gloss, 0, h ? h.p.y - 0.004 : 1.45, -1.3); }

  // ---------- Piezas pegadas a la carrocería (rayos) ----------
  const surf = (fn, lift, m, flip, N = 12, M2 = 14, obj = body) => {
    const pos = [], idx = [];
    let last = { p: new THREE.Vector3(), n: new THREE.Vector3(0, 1, 0) };
    for (let j = 0; j <= M2; j++) for (let i = 0; i <= N; i++) { const r = fn(i / N, j / M2), h = hitOn(obj, r.o, r.d) || last; last = h; pos.push(h.p.x + h.n.x * lift, h.p.y + h.n.y * lift, h.p.z + h.n.z * lift); }
    for (let j = 0; j < M2; j++) for (let i = 0; i < N; i++) { const a0 = j * (N + 1) + i, b0 = a0 + 1, c0 = a0 + N + 1, d0 = c0 + 1; if (flip) idx.push(a0, b0, c0, b0, d0, c0); else idx.push(a0, c0, b0, b0, c0, d0); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals();
    const o = new THREE.Mesh(geo, m); g.add(o); return o;
  };
  const line = (fn, lift, r, m, n = 40) => {
    const pts = [];
    for (let i = 0; i <= n; i++) { const q = fn(i / n), h = hit(q.o, q.d); if (h) pts.push(h.p.clone().addScaledVector(h.n, lift)); }
    if (pts.length > 2) g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), n * 2, r, 6), m));
  };
  const off = (f) => ({ polygonOffset: true, polygonOffsetFactor: f });
  const housing = new THREE.MeshStandardMaterial({ color: '#0a0b0d', metalness: 0.7, roughness: 0.2, side: THREE.DoubleSide, ...off(-2) });
  const chromeL = new THREE.MeshStandardMaterial({ color: '#d4d8dd', metalness: 1, roughness: 0.15, side: THREE.DoubleSide, ...off(-4) });
  const clear = new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0, transparent: true, opacity: 0.18, clearcoat: 1, side: THREE.DoubleSide, depthWrite: false, ...off(-10) });
  const led = new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#eaf4ff', emissiveIntensity: 2.2 });
  const proj = new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#fff6e0', emissiveIntensity: 1.6 });
  const dseam = new THREE.MeshStandardMaterial({ color: '#0a0a0b', roughness: 0.8 });
  const fdir = new THREE.Vector3(0, -0.3, -1).normalize();
  const fro = (x, y) => new THREE.Vector3(x, y, 2.05).addScaledVector(fdir, -1.2); // rayo que pasa por (x, y) en la cara delantera

  // Faros: trapecio fino que sube hacia fuera y envuelve la esquina; firma LED en «L» y dos proyectores
  for (const sx of [1, -1]) {
    const hpt = (u, v, inset = 0) => {
      const hgt = Math.max(0.01, 0.075 + 0.03 * u - 2 * inset), y = 0.66 + (v - 0.5) * hgt + u * 0.035;
      return { o: fro(sx * (0.32 + u * 0.4 + inset), y), d: fdir };
    };
    surf((u, v) => hpt(u, v), 0.003, housing, sx < 0, 16, 6);
    surf((u, v) => hpt(0.05 + u * 0.85, v, 0.012), 0.005, chromeL, sx < 0, 12, 4);
    line((t) => hpt(0.04 + t * 0.94, 0.85), 0.009, 0.0065, led);   // tira superior
    line((t) => hpt(0.04, 0.85 - t * 0.7), 0.009, 0.0065, led, 8); // bajada interior → «L»
    for (const [u, r] of [[0.32, 0.026], [0.58, 0.03]]) {
      const h = hit(hpt(u, 0.4).o, hpt(u, 0.4).d); if (!h) continue;
      const pr = new THREE.Group(); pr.position.copy(h.p).addScaledVector(h.n, 0.006); pr.lookAt(pr.position.clone().add(h.n)); g.add(pr);
      pr.add(new THREE.Mesh(new THREE.TorusGeometry(r, 0.006, 8, 24), chromeL));
      const inn = new THREE.Mesh(new THREE.CircleGeometry(r * 0.85, 24), proj); inn.position.z = -0.002; pr.add(inn);
      const dome = new THREE.Mesh(new THREE.SphereGeometry(r * 0.8, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(Math.PI / 2), clear); dome.scale.z = 0.4; pr.add(dome);
    }
    // intermitente ámbar en la punta exterior
    surf((u, v) => hpt(0.7 + u * 0.28, 0.12 + v * 0.25), 0.007, new THREE.MeshStandardMaterial({ color: '#7a4500', emissive: '#ff9a10', emissiveIntensity: 0.8, side: THREE.DoubleSide, ...off(-6) }), sx < 0, 6, 2);
    surf((u, v) => hpt(u, v), 0.012, clear, sx < 0, 16, 6);
  }
  // barra negra brillante que une los faros
  surf((u, v) => ({ o: fro(-0.36 + u * 0.72, 0.64 + v * 0.03), d: fdir }), 0.004, new THREE.MeshStandardMaterial({ color: '#07080a', metalness: 0.6, roughness: 0.1, side: THREE.DoubleSide, ...off(-3) }), false, 16, 2);
  // toma inferior trapezoidal con lamas horizontales
  const back = new THREE.Vector3(0, 0, -1);
  const fz = (y, x = 0) => { const h = hit(new THREE.Vector3(x, y, 4), back); return h ? h.p.z : 2.19; };
  {
    const gy = 0.355, gh = 0.17, gz = fz(gy) + 0.006, wTop = 0.86, wBot = 1.06;
    const tr = new THREE.Shape(); tr.moveTo(-wBot / 2, -gh / 2); tr.lineTo(wBot / 2, -gh / 2); tr.lineTo(wTop / 2, gh / 2); tr.lineTo(-wTop / 2, gh / 2); tr.closePath();
    add(new THREE.ShapeGeometry(tr), new THREE.MeshBasicMaterial({ color: '#030303' }), 0, gy, gz - 0.002, false);
    const fr = new THREE.Shape(); fr.moveTo(-wBot / 2 - 0.025, -gh / 2 - 0.02); fr.lineTo(wBot / 2 + 0.025, -gh / 2 - 0.02); fr.lineTo(wTop / 2 + 0.025, gh / 2 + 0.02); fr.lineTo(-wTop / 2 - 0.025, gh / 2 + 0.02); fr.closePath(); fr.holes = [tr];
    add(new THREE.ExtrudeGeometry(fr, { depth: 0.03, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.004, bevelSegments: 2 }), mat.gloss, 0, gy, gz - 0.02, false);
    const slat = new THREE.MeshStandardMaterial({ color: '#1c1d21', metalness: 0.6, roughness: 0.3 });
    for (let i = 0; i < 5; i++) { const t = (i + 0.5) / 5, y = -gh / 2 + t * gh, w = wBot + (wTop - wBot) * t - 0.03;
      const s = add(new THREE.BoxGeometry(w, 0.012, 0.05), slat, 0, gy + y, gz - 0.005, false); s.rotation.x = -0.35; }
    add(new THREE.BoxGeometry(0.52, 0.11, 0.01), new THREE.MeshStandardMaterial({ color: '#f4f4f4' }), 0, gy + 0.01, gz + 0.022, false); // matrícula
    // splitter
    const lipF = add(new THREE.BoxGeometry(1.4, 0.02, 0.12), new THREE.MeshStandardMaterial({ color: '#16171a', roughness: 0.6 }), 0, 0.2, fz(0.22) - 0.03, false); lipF.rotation.x = -0.06;
  }
  // esquinas: entradas de aire verticales con antiniebla
  for (const sx of [1, -1]) {
    surf((u, v) => ({ o: new THREE.Vector3(sx * (0.56 + u * 0.16), 0.27 + v * 0.17, 4), d: back }), 0.004, housing, sx > 0, 8, 6);
    const h = hit(new THREE.Vector3(sx * 0.63, 0.34, 4), back);
    if (h) { const fl = new THREE.Group(); fl.position.copy(h.p).addScaledVector(h.n, 0.008); fl.lookAt(fl.position.clone().add(h.n)); g.add(fl);
      fl.add(new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.005, 8, 20), chromeL)); const fi = new THREE.Mesh(new THREE.CircleGeometry(0.026, 20), proj); fl.add(fi); }
    line((t) => ({ o: new THREE.Vector3(sx * 0.705, 0.29 + t * 0.13, 4), d: back }), 0.008, 0.005, led, 8);
  }

  // Pilotos: banda que envuelve la esquina bajo la luneta, LED en flecha y barra roja que cruza el portón
  const smoke = new THREE.MeshStandardMaterial({ color: '#120203', metalness: 0.2, roughness: 0.1, side: THREE.DoubleSide, ...off(-2) });
  const redLed = new THREE.MeshStandardMaterial({ color: '#ff2a2a', emissive: '#ff1010', emissiveIntensity: 2.4 });
  const redGlow = new THREE.MeshStandardMaterial({ color: '#6a0000', emissive: '#d00000', emissiveIntensity: 0.9, side: THREE.DoubleSide, ...off(-4) });
  const bk = new THREE.Vector3(0, 0, 1);
  for (const sx of [1, -1]) {
    const rpt = (u, v, inset = 0) => {
      const hgt = Math.max(0.01, 0.09 + 0.04 * u - inset * 2), y = 0.84 + (v - 0.5) * hgt - u * 0.02;
      return { o: new THREE.Vector3(sx * (0.34 + u * 0.4), y, -3), d: bk };
    };
    surf((u, v) => rpt(u, v), 0.003, smoke, sx < 0, 16, 4);
    surf((u, v) => rpt(0.08 + u * 0.88, v, 0.014), 0.005, tailMat, sx < 0, 14, 2); // se ilumina al frenar (car.js)
    // LED en «⊐»: borde de arriba, de abajo y cierre en la punta exterior
    line((t) => rpt(0.1 + t * 0.86, 0.8), 0.008, 0.008, redLed);
    line((t) => rpt(0.1 + t * 0.86, 0.2), 0.008, 0.008, redLed);
    line((t) => rpt(0.96, 0.2 + t * 0.6), 0.008, 0.008, redLed, 8);
    surf((u, v) => rpt(0.01 + u * 0.07, 0.15 + v * 0.7), 0.006, revMat, sx < 0, 3, 2); // marcha atrás
    surf((u, v) => rpt(u, v), 0.01, clear, sx < 0, 16, 4);
    // catadióptricos verticales en el paragolpes
    surf((u, v) => ({ o: new THREE.Vector3(sx * (0.62 + u * 0.05), 0.4 + v * 0.1, -3), d: bk }), 0.004, redGlow, sx < 0, 3, 4);
  }
  // barra de luz que cruza el portón
  surf((u, v) => ({ o: new THREE.Vector3(-0.36 + u * 0.72, 0.855 + v * 0.02, -3), d: bk }), 0.004, smoke, true, 16, 2);
  line((t) => ({ o: new THREE.Vector3(-0.36 + t * 0.72, 0.865, -3), d: bk }), 0.007, 0.0045, redLed, 24);
  // matrícula trasera en hueco del portón
  { const rz = (y) => { const h = hit(new THREE.Vector3(0, y, -4), bk); return h ? h.p.z : -1.98; };
    add(new THREE.BoxGeometry(0.58, 0.16, 0.02), mat.trim, 0, 0.71, rz(0.71) + 0.004, false);
    add(new THREE.BoxGeometry(0.52, 0.11, 0.01), new THREE.MeshStandardMaterial({ color: '#f4f4f4' }), 0, 0.71, rz(0.71) - 0.008, false);
    add(new THREE.BoxGeometry(0.16, 0.025, 0.02), mat.chrome, 0, 0.8, rz(0.8) - 0.004, false); // tirador del portón
  }
  // difusor y dos escapes (uno por lado)
  {
    const dm = new THREE.MeshStandardMaterial({ color: '#141518', metalness: 0.3, roughness: 0.55 });
    const rz = (y, x = 0) => { const h = hit(new THREE.Vector3(x, y, -4), bk); return h ? h.p.z : -2.0; };
    const dz = rz(0.24);
    add(new THREE.BoxGeometry(1.36, 0.04, 0.22), dm, 0, 0.15, dz + 0.1, false);
    add(new THREE.BoxGeometry(0.5, 0.09, 0.05), dm, 0, 0.21, dz - 0.015, false);
    for (const fx of [-0.18, -0.06, 0.06, 0.18]) add(new THREE.BoxGeometry(0.012, 0.08, 0.18), dm, fx, 0.2, dz + 0.07, false);
    for (const sx of [1, -1]) {
      add(new THREE.BoxGeometry(0.18, 0.07, 0.05), dm, sx * 0.58, 0.2, rz(0.2, sx * 0.58) - 0.01, false);
      const ex = new THREE.Group(); ex.position.set(sx * 0.42, 0.215, dz - 0.06); g.add(ex); exhausts.push({ pos: new THREE.Vector3(sx * 0.42, 0.215, dz - 0.12), dir: new THREE.Vector3(0, 0, -1) });
      const steel = new THREE.MeshStandardMaterial({ color: '#d9dde1', metalness: 1, roughness: 0.18, side: THREE.DoubleSide });
      const heat = new THREE.MeshStandardMaterial({ color: '#8a6a4a', metalness: 1, roughness: 0.3, side: THREE.DoubleSide });
      const soot = new THREE.MeshStandardMaterial({ color: '#1a1a1a', metalness: 0.4, roughness: 0.85, side: THREE.DoubleSide });
      const cyl = (r1, r2, l, m, z) => { const c = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, l, 32, 1, true).rotateX(Math.PI / 2), m); c.position.z = z; ex.add(c); return c; };
      cyl(0.043, 0.04, 0.15, steel, 0.03);
      { const ig = new THREE.CylinderGeometry(0.035, 0.031, 0.16, 32, 8, true).rotateX(Math.PI / 2);
        const pa = ig.attributes.position, colr = [];
        for (let i = 0; i < pa.count; i++) { const t = THREE.MathUtils.clamp((pa.getZ(i) + 0.08) / 0.16, 0, 1); const c = 0.22 * Math.pow(1 - t, 2.2); colr.push(c, c * 0.95, c * 0.9); }
        ig.setAttribute('color', new THREE.Float32BufferAttribute(colr, 3));
        const inn = new THREE.Mesh(ig, new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0, roughness: 1, envMapIntensity: 0.05, side: THREE.DoubleSide })); inn.position.z = 0.04; ex.add(inn); }
      cyl(0.0355, 0.0355, 0.012, heat, -0.034);
      const lp = new THREE.Mesh(new THREE.TorusGeometry(0.039, 0.004, 8, 32), steel); lp.position.z = -0.045; ex.add(lp);
      const dc = document.createElement('canvas'); dc.width = dc.height = 128;
      const dx = dc.getContext('2d'), gr = dx.createRadialGradient(64, 64, 4, 64, 64, 64);
      gr.addColorStop(0, '#000'); gr.addColorStop(0.55, '#020202'); gr.addColorStop(0.82, '#151515'); gr.addColorStop(1, '#3a3836');
      dx.fillStyle = gr; dx.fillRect(0, 0, 128, 128);
      const dt = new THREE.CanvasTexture(dc); dt.colorSpace = THREE.SRGBColorSpace;
      const deep = new THREE.Mesh(new THREE.CircleGeometry(0.035, 32), new THREE.MeshBasicMaterial({ map: dt })); deep.position.z = -0.015; deep.rotation.y = Math.PI; ex.add(deep);
      const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.12, 14, 1, true).rotateX(Math.PI / 2), soot); pipe.position.z = 0.18; ex.add(pipe);
      const bez = new THREE.Mesh(new THREE.TorusGeometry(0.054, 0.011, 8, 32), new THREE.MeshStandardMaterial({ color: '#0c0c0d', roughness: 0.5 })); bez.position.z = 0.035; ex.add(bez);
    }
  }

  // ---------- Costados: juntas de puertas, tiradores, retrovisores, taloneras, tapa de combustible ----------
  for (const sx of [1, -1]) {
    const sd = (z, y) => ({ o: new THREE.Vector3(sx * 3, y, z), d: new THREE.Vector3(-sx, 0, 0) });
    line((t) => sd(0.87, 0.92 - t * 0.6), 0.001, 0.0035, dseam, 16);                 // delantera de la puerta
    line((t) => sd(-0.6, 0.92 - t * 0.6), 0.001, 0.0035, dseam, 16);                  // trasera de la puerta larga
    line((t) => sd(0.87 - t * 1.47, 0.32), 0.001, 0.0035, dseam, 30);                // bajo de la puerta
    // tiradores enrasados: hueco oscuro + pieza del color de la carrocería
    for (const z0 of [-0.36]) {
      surf((u, v) => sd(z0 - u * 0.17, 0.8 + v * 0.035), 0.002, new THREE.MeshStandardMaterial({ color: '#0d0d0e', side: THREE.DoubleSide, ...off(-2) }), sx > 0, 6, 2);
      surf((u, v) => sd(z0 - 0.01 - u * 0.15, 0.805 + v * 0.022), 0.006, paint, sx > 0, 6, 2);
    }
    // talonera negra entre ruedas
    surf((u, v) => sd(0.9 - u * 1.8, 0.2 + v * 0.09), 0.004, new THREE.MeshStandardMaterial({ color: '#141518', roughness: 0.6, side: THREE.DoubleSide, ...off(-2) }), sx > 0, 20, 3);
    // retrovisor en la puerta: carcasa del color, brazo negro, intermitente LED en el borde
    { const base = hit(new THREE.Vector3(sx * 3, 0.9, 0.72), new THREE.Vector3(-sx, 0, 0));
      if (base) {
        const mg = new THREE.Group(); mg.position.copy(base.p).add(new THREE.Vector3(sx * 0.13, 0.11, -0.02)); mg.rotation.y = sx * 0.1; g.add(mg);
        const arm = add(new THREE.BoxGeometry(0.12, 0.03, 0.06), mat.gloss, base.p.x + sx * 0.05, base.p.y + 0.06, base.p.z - 0.01, false); arm.rotation.z = sx * 0.5;
        const shell = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(Math.PI / 2), paint); shell.scale.set(0.115, 0.07, 0.09); shell.castShadow = true; mg.add(shell);
        const gl = new THREE.Mesh(new THREE.CircleGeometry(1, 28), mat.chrome); gl.scale.set(0.105, 0.062, 1); gl.rotation.y = Math.PI; gl.position.z = 0.002; mg.add(gl);
        const ring = new THREE.Mesh(new THREE.TorusGeometry(1, 0.07, 6, 28), mat.trim); ring.scale.set(0.11, 0.067, 0.08); mg.add(ring);
        const ind = []; for (let i = 0; i <= 10; i++) { const a = Math.PI * (0.05 + 0.45 * i / 10) * (sx > 0 ? 1 : -1) + (sx > 0 ? 0 : Math.PI); ind.push(new THREE.Vector3(Math.cos(a) * 0.112, Math.sin(a) * 0.04 - 0.01, 0.055)); }
        mg.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(ind), 20, 0.005, 6), new THREE.MeshStandardMaterial({ color: '#ffb040', emissive: '#ff9a10', emissiveIntensity: 1.2 })));
      } }
  }
  // tapa de combustible (lado derecho, aleta trasera)
  { const cp = (u, v) => ({ o: new THREE.Vector3(-3, 0.74 + v * 0.13, -1.48 - u * 0.15), d: new THREE.Vector3(1, 0, 0) });
    line((t) => { const a = t * Math.PI * 2; return cp(0.5 + Math.cos(a) * 0.5, 0.5 + Math.sin(a) * 0.5); }, 0.001, 0.003, dseam, 32); }
  // pasos de rueda oscuros por dentro
  for (const z of [AF, AR]) add(new THREE.CylinderGeometry(AREAD - 0.01, AREAD - 0.01, L.W - 0.12, 28, 1, true, -0.41, Math.PI + 0.82).rotateZ(Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#0b0b0c', roughness: 1, side: THREE.DoubleSide }), 0, AY, z, false);
  // (las ruedas las pone carModel.js)
  add(new THREE.BoxGeometry(1.5, 0.04, 3.9), mat.trim, 0, 0.19, 0, false);
  return g;
}

// Plantilla construida una vez (los rayos de las luces cuestan); cada coche la clona con su pintura
let tpl = null;
export function buildBrisa(carPaint) {
  if (!tpl) {
    paint = new THREE.MeshPhysicalMaterial({ color: '#ffffff' });
    tailMat = new THREE.MeshStandardMaterial({ color: '#6a0000', emissive: '#d00000', emissiveIntensity: 0.9, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, side: THREE.DoubleSide });
    revMat = new THREE.MeshStandardMaterial({ color: '#e8e8e8', emissive: '#ffffff', emissiveIntensity: 0, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6, side: THREE.DoubleSide });
    const exhausts = [];
    tpl = { body: build(exhausts), exhausts, paint, tailMat, revMat };
  }
  const myTail = tpl.tailMat.clone(), myRev = tpl.revMat.clone();
  const body = tpl.body.clone(true);
  body.traverse((o) => {
    if (!o.isMesh) return;
    if (o.material === tpl.paint) o.material = carPaint;
    else if (o.material === tpl.tailMat) o.material = myTail;
    else if (o.material === tpl.revMat) o.material = myRev;
  });
  return { body, tailMat: myTail, revMat: myRev, exhausts: tpl.exhausts.map((e) => ({ pos: e.pos.clone(), dir: e.dir.clone() })) };
}
export const brisaWheel = wheel;
export const BRISA = { R: L.R, track: L.track, AF, AR };
