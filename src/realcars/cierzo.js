// Pack «Calle» (coches realistas): cupé GT 2+2 «Cierzo», diseño propio. Motor delantero, capó largo y techo fastback.
// Se construye a escala real (metros, +Z adelante, +Y arriba, +X izquierda, suelo en y = 0) y carModel.js lo escala al tamaño del juego.
// Las ruedas las monta carModel.js (giran y dirigen); aquí solo la carrocería, el interior y las luces.
import * as THREE from 'three';
import { toCreasedNormals, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { computeBoundsTree, acceleratedRaycast } from 'three-mesh-bvh';
import { TessellateModifier } from 'three/examples/jsm/modifiers/TessellateModifier.js';

// «Cierzo»: cupé GT 2+2 de diseño propio, motor delantero, capó largo y techo fastback.
// Ejes: +Z adelante, +Y arriba, +X izquierda (conductor a la izquierda). Medidas en metros reales.
const L = { wb: 2.7, track: 1.6, R: 0.345, W: 1.9 };
const FLOOR = 0.32;
const AF = 1.42, AR = -1.28, AY = L.R, AREAD = 0.385;
const Y0 = 0.88; // línea de cintura: base del habitáculo acristalado
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const lerp = THREE.MathUtils.lerp, clamp = THREE.MathUtils.clamp;
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const mat = {
  trim: new THREE.MeshStandardMaterial({ color: '#121316', roughness: 0.55 }),
  inner: new THREE.MeshStandardMaterial({ color: '#1b1c20', roughness: 0.9 }),
  seat: new THREE.MeshStandardMaterial({ color: '#5a3424', roughness: 0.7 }), // cuero coñac
  seatDark: new THREE.MeshStandardMaterial({ color: '#241a16', roughness: 0.8 }),
  glass: new THREE.MeshPhysicalMaterial({ color: '#0d141c', roughness: 0.05, metalness: 0.1, clearcoat: 1, transparent: true, opacity: 0.5, side: THREE.DoubleSide, depthWrite: false }),
  chrome: new THREE.MeshStandardMaterial({ color: '#dfe3e7', metalness: 1, roughness: 0.16 }),
  gloss: new THREE.MeshStandardMaterial({ color: '#0b0b0c', metalness: 0.5, roughness: 0.18 }),
  matte: new THREE.MeshStandardMaterial({ color: '#17181b', metalness: 0.3, roughness: 0.6 }),
  head: new THREE.MeshStandardMaterial({ color: '#8d8e90', roughness: 0.95, side: THREE.BackSide }),
  tire: new THREE.MeshStandardMaterial({ color: '#141414', roughness: 0.95 }),
  rim: new THREE.MeshStandardMaterial({ color: '#9ea4ab', metalness: 0.9, roughness: 0.28 }),
  disc: new THREE.MeshStandardMaterial({ color: '#7d8187', metalness: 0.9, roughness: 0.4 }),
  cal: new THREE.MeshStandardMaterial({ color: '#9c7430', metalness: 0.5, roughness: 0.35 }),
};
let paint = null; // marcador que luego se cambia por la pintura de cada coche
let tailMat = null, revMat = null;

// ---------- Carrocería baja (hasta la cintura), mismo método que Viento ----------
function bodyGeo() {
  const s = new THREE.Shape();
  const B = 0.16;
  s.moveTo(2.2, B);
  const arch = (zc) => { s.lineTo(zc + AREAD, B); s.absarc(zc, AY, AREAD, Math.atan2(B - AY, AREAD), Math.PI - Math.atan2(B - AY, AREAD), false); };
  arch(AF);
  arch(AR);
  s.lineTo(-2.16, B);
  // trasera con «cola de pato» integrada, cubierta, cintura, capó largo y morro bajo
  [[-2.25, 0.3], [-2.28, 0.48], [-2.27, 0.66], [-2.22, 0.78], [-2.15, 0.85], [-2.03, 0.845], [-1.8, 0.83], [-1.2, 0.83], [0.3, 0.83], [0.62, 0.82],
    [1.0, 0.81], [1.5, 0.785], [1.9, 0.725], [2.12, 0.63], [2.26, 0.52], [2.31, 0.41], [2.3, 0.27]]
    .forEach(([z, y]) => s.lineTo(z, y));
  s.closePath();
  const bev = 0.11;
  let g = new THREE.ExtrudeGeometry(s, { depth: L.W - 2 * bev, bevelEnabled: true, bevelThickness: bev, bevelSize: 0.05, bevelSegments: 4, curveSegments: 24, steps: 20 });
  g.deleteAttribute('uv'); g.deleteAttribute('normal');
  // las tapas laterales salen como triángulos largos: se subdividen para que la deformación no deje pliegues
  g = new TessellateModifier(0.09, 12).modify(g);
  g.translate(0, 0, -(L.W - 2 * bev) / 2);
  g.rotateY(-Math.PI / 2);
  const p = g.attributes.position, half = L.W / 2;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i);
    let y = p.getY(i);
    // hueco del habitáculo (lo tapa el techo acristalado)
    if (y > 0.75 && z > -1.15 && z < 0.45 && Math.abs(x) < half - 0.16) { y = FLOOR; p.setY(i, y); }
    // abombado del capó y crestas sobre las aletas delanteras
    if (y > 0.75 && z > 0.7) {
      const zz = smooth(0.7, 1.0, z) * (1 - smooth(1.85, 2.15, z));
      const ax = Math.abs(x);
      y += zz * (0.022 * Math.pow(Math.max(0, 1 - (ax / 0.42) ** 2), 2) + 0.018 * Math.exp(-(((ax - 0.74) / 0.09) ** 2)));
      p.setY(i, y);
    }
    const endF = z > 0 ? Math.max(0, (z - 1.7) / 0.62) : Math.max(0, (-z - 1.62) / 0.67);
    const top = clamp((y - 0.52) / 0.36, 0, 1);
    let k = 1 - (z > 0 ? 0.13 : 0.17) * endF * endF - 0.07 * top * top;
    // costado esculpido en las puertas y cadera ancha sobre la rueda trasera
    k -= 0.022 * smooth(-0.55, -0.2, z) * (1 - smooth(0.5, 0.8, z)) * smooth(0.22, 0.42, y) * (1 - smooth(0.6, 0.76, y));
    const hip = Math.exp(-(((z - AR) / 0.55) ** 2)) * Math.exp(-(((y - 0.62) / 0.2) ** 2));
    k += 0.025 * hip;
    p.setX(i, x * k);
  }
  g.deleteAttribute('normal');
  return toCreasedNormals(mergeVertices(g, 1e-4), 0.75);
}

// ---------- Habitáculo acristalado (techo fastback) ----------
const YP = [[-1.87, 0.88], [-1.6, 0.97], [-1.3, 1.09], [-0.95, 1.23], [-0.65, 1.3], [-0.3, 1.295], [0, 1.22], [0.3, 1.07], [0.62, 0.88]];
const ZR = YP[0][0], ZF = YP[YP.length - 1][0];
function yTop(z) {
  z = clamp(z, ZR, ZF);
  let k = 0; while (k < YP.length - 2 && z > YP[k + 1][0]) k++;
  const tan = (j) => { const a = YP[Math.max(0, j - 1)], b = YP[Math.min(YP.length - 1, j + 1)]; return (b[1] - a[1]) / (b[0] - a[0]); };
  const [z0, y0] = YP[k], [z1, y1] = YP[k + 1], h = z1 - z0, t = (z - z0) / h;
  const m0 = k === 0 ? 0.25 : tan(k), m1 = k + 1 === YP.length - 1 ? -0.55 : tan(k + 1);
  const t2 = t * t, t3 = t2 * t;
  return (2 * t3 - 3 * t2 + 1) * y0 + (t3 - 2 * t2 + t) * h * m0 + (-2 * t3 + 3 * t2) * y1 + (t3 - t2) * h * m1;
}
const wbAt = (z) => z > 0.45 ? lerp(0.765, 0.73, (z - 0.45) / 0.17) : z < -1.0 ? lerp(0.765, 0.6, Math.pow((-1.0 - z) / 0.87, 1.2)) : 0.765;
// punto de la superficie: z a lo largo, t de -1 (cintura dcha.) a 1 (cintura izda.) pasando por el techo
function ghPt(z, t) {
  const h = Math.max(0, yTop(z) - Y0);
  const ph = t * Math.PI / 2, cs = Math.abs(Math.cos(ph)), sn = Math.sin(ph);
  const c = Math.sqrt(cs), sx = Math.sign(sn) * Math.sqrt(Math.abs(sn));
  const wb = wbAt(z), wt = wb - 0.16 * Math.min(1, h / 0.3);
  return V(sx * lerp(wb, wt, c), Y0 + h * c + 0.025 * (h / 0.38) * (1 - sx * sx) * c, z);
}
function ghN(z, t) {
  const e = 0.004, a = ghPt(z - e, t), b = ghPt(z + e, t), c = ghPt(z, t - e), d = ghPt(z, t + e);
  const n = b.sub(a).cross(d.sub(c)).normalize();
  if (n.lengthSq() < 0.5) return V(Math.sign(t) || 0, 1, 0).normalize();
  return n;
}
// ventanillas: superelipses en el espacio (z, t)
const WIN = {
  ws: { // parabrisas
    map: (u, v) => [0.245 + u * 0.315, v * 0.5], inv: (z, t) => [(z - 0.245) / 0.315, t / 0.5], p: 8,
  },
  rear: { // luneta
    map: (u, v) => [-1.36 + u * 0.36, v * 0.46], inv: (z, t) => [(z + 1.36) / 0.36, t / 0.46], p: 6,
  },
};
for (const sx of [1, -1]) { // lunas laterales: borde trasero inclinado (pilar C tipo vela)
  const zmin = (a) => lerp(-1.33, -0.98, (0.985 - a) / 0.37), zmax = 0.5;
  WIN['side' + sx] = {
    map: (u, v) => { const a = 0.8 + v * 0.185, lo = zmin(a); return [(lo + zmax) / 2 + u * (zmax - lo) / 2, sx * a]; },
    inv: (z, t) => { const a = t * sx, lo = zmin(clamp(a, 0.5, 1)); return [(z - (lo + zmax) / 2) / ((zmax - lo) / 2), (a - 0.8) / 0.185]; },
    p: 8, pv: 6,
  };
}
const inWin = (w, z, t) => { const [u, v] = w.inv(z, t); return Math.abs(u) ** w.p + Math.abs(v) ** (w.pv || w.p) < 1; };
const winEdge = (w, th) => { const c = Math.cos(th), s = Math.sin(th); return w.map(Math.sign(c) * Math.abs(c) ** (2 / w.p), Math.sign(s) * Math.abs(s) ** (2 / (w.pv || w.p))); };

function greenhouse(g) {
  const NZ = 180, NT = 150, pos = [], idx = [];
  for (let i = 0; i <= NZ; i++) for (let j = 0; j <= NT; j++) { const q = ghPt(lerp(ZR, ZF, i / NZ), -1 + 2 * j / NT); pos.push(q.x, q.y, q.z); }
  for (let i = 0; i < NZ; i++) for (let j = 0; j < NT; j++) {
    const zc = lerp(ZR, ZF, (i + 0.5) / NZ), tc = -1 + 2 * (j + 0.5) / NT;
    if (Object.values(WIN).some((w) => inWin(w, zc, tc))) continue;
    const a = i * (NT + 1) + j, b = a + NT + 1;
    idx.push(a, b, a + 1, b, b + 1, a + 1);
  }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals();
  const shell = new THREE.Mesh(geo, paint); shell.castShadow = true; shell.receiveShadow = true; g.add(shell);
  g.add(new THREE.Mesh(geo, mat.head)); // guarnecido del techo por dentro
  // cristales: abanico polar que sigue exactamente el borde de cada ventanilla
  const NR = 10, NA = 120;
  for (const w of Object.values(WIN)) {
    const gp = [], gi = [];
    const [zc, tc] = w.map(0, 0); const c0 = ghPt(zc, tc).addScaledVector(ghN(zc, tc), -0.003); gp.push(c0.x, c0.y, c0.z);
    for (let r = 1; r <= NR; r++) for (let k = 0; k < NA; k++) {
      const th = (k / NA) * Math.PI * 2, c = Math.cos(th), s = Math.sin(th), rr = r / NR;
      const [z, t] = w.map(rr * Math.sign(c) * Math.abs(c) ** (2 / w.p), rr * Math.sign(s) * Math.abs(s) ** (2 / (w.pv || w.p)));
      const q = ghPt(z, t).addScaledVector(ghN(z, t), -0.003); gp.push(q.x, q.y, q.z);
    }
    for (let k = 0; k < NA; k++) gi.push(0, 1 + k, 1 + (k + 1) % NA);
    for (let r = 1; r < NR; r++) for (let k = 0; k < NA; k++) {
      const a = 1 + (r - 1) * NA + k, b = 1 + (r - 1) * NA + (k + 1) % NA, c = a + NA, d = b + NA;
      gi.push(a, c, b, b, c, d);
    }
    const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.Float32BufferAttribute(gp, 3)); gg.setIndex(gi); gg.computeVertexNormals();
    const m = new THREE.Mesh(gg, mat.glass); m.renderOrder = 2; g.add(m);
  }
  // juntas y marcos de las lunas
  const edge = (w, r, m, lift) => {
    const pts = [];
    for (let k = 0; k < 160; k++) { const [z, t] = winEdge(w, (k / 160) * Math.PI * 2); pts.push(ghPt(z, t).addScaledVector(ghN(z, t), lift)); }
    g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 320, r, 6, true), m));
  };
  edge(WIN.ws, 0.016, mat.gloss, 0.004);
  edge(WIN.rear, 0.014, mat.gloss, 0.004);
  for (const sx of [1, -1]) {
    edge(WIN['side' + sx], 0.009, mat.chrome, 0.004);
    // separación entre la luna de la puerta y la luna fija trasera
    const pts = []; for (let k = 0; k <= 12; k++) { const t = sx * lerp(0.62, 0.98, k / 12), z = -0.6 - 0.07 * (k / 12); pts.push(ghPt(z, t).addScaledVector(ghN(z, t), 0.004)); }
    g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.011, 6), mat.gloss));
  }
  return shell;
}

function wheel() {
  // llanta de 20" de 10 radios finos y cóncavos con aro pulido; neumático de perfil bajo
  const g = new THREE.Group();
  const r = L.R, w = 0.255, RR = 0.268;
  const prof = [new THREE.Vector2(RR - 0.005, -w / 2)];
  for (let i = 0; i <= 12; i++) { const a = -Math.PI / 2 + (i / 12) * Math.PI; prof.push(new THREE.Vector2(r - 0.03 + Math.cos(a) * 0.03, Math.sin(a) * (w / 2))); }
  prof.push(new THREE.Vector2(RR - 0.005, w / 2));
  const tire = new THREE.Mesh(new THREE.LatheGeometry(prof, 56).rotateZ(Math.PI / 2), mat.tire); tire.castShadow = true; g.add(tire);
  const dark = new THREE.MeshStandardMaterial({ color: '#25282c', metalness: 0.7, roughness: 0.35, side: THREE.DoubleSide });
  const polish = new THREE.MeshStandardMaterial({ color: '#e6e9ec', metalness: 1, roughness: 0.1 });
  g.add(new THREE.Mesh(new THREE.CylinderGeometry(RR - 0.01, RR - 0.01, w - 0.02, 44, 1, true).rotateZ(Math.PI / 2), dark));
  const lip = new THREE.Mesh(new THREE.TorusGeometry(RR - 0.006, 0.011, 6, 56).rotateY(Math.PI / 2), polish); lip.position.x = w / 2 - 0.01; g.add(lip);
  const spokeGeo = new THREE.BoxGeometry(0.018, RR - 0.07, 0.026, 1, 5, 1);
  { const p = spokeGeo.attributes.position, hy = (RR - 0.07) / 2;
    for (let i = 0; i < p.count; i++) { const t = (p.getY(i) + hy) / (2 * hy); p.setZ(i, p.getZ(i) * (1.35 - 0.6 * t)); p.setX(i, p.getX(i) - 0.045 * (1 - t) * (1 - t)); }
    spokeGeo.translate(0, hy + 0.06, 0); spokeGeo.computeVertexNormals(); }
  for (let i = 0; i < 10; i++) {
    const sp = new THREE.Mesh(spokeGeo, mat.rim); sp.position.x = w / 2 - 0.025; sp.rotation.x = (i / 10) * Math.PI * 2; sp.castShadow = true; g.add(sp);
  }
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.075, 0.04, 24).rotateZ(Math.PI / 2), mat.rim); hub.position.x = w / 2 - 0.068; g.add(hub);
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.012, 20).rotateZ(Math.PI / 2), dark); cap.position.x = w / 2 - 0.046; g.add(cap);
  for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; const nut = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.02, 6).rotateZ(Math.PI / 2), polish); nut.position.set(w / 2 - 0.05, Math.cos(a) * 0.05, Math.sin(a) * 0.05); g.add(nut); }
  // freno: disco perforado y ranurado, pinza de 6 pistones color bronce
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.024, 40).rotateZ(Math.PI / 2), mat.disc); disc.position.x = -0.02; g.add(disc);
  const holeM = new THREE.MeshStandardMaterial({ color: '#2a2c30' });
  for (let i = 0; i < 20; i++) { const a = (i / 20) * Math.PI * 2; for (const rr of [0.125, 0.16]) { const h = new THREE.Mesh(new THREE.CircleGeometry(0.007, 6), holeM); h.rotation.y = Math.PI / 2; h.position.set(-0.007, Math.cos(a + rr) * rr, Math.sin(a + rr) * rr); g.add(h); } }
  const cal = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.17, 0.1), mat.cal); cal.position.set(0.006, 0.155, -0.07); cal.rotation.x = 0.4; // la pinza no gira
  return { spin: g, fixed: cal };
}

function build(exhausts) {
  const g = new THREE.Group();
  const add = (geo, m, x = 0, y = 0, z = 0, sh = true) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = sh; o.receiveShadow = true; g.add(o); return o; };
  const body = add(bodyGeo(), paint);
  const gh = greenhouse(g);
  const T = Y0, F = FLOOR;

  // ---------- Habitáculo 2+2 ----------
  add(new THREE.BoxGeometry(1.46, 0.012, 1.6), mat.inner, 0, F + 0.008, -0.35, false);
  for (const sx of [1, -1]) {
    add(new THREE.BoxGeometry(0.02, T - F, 1.6), mat.trim, sx * 0.727, (T + F) / 2, -0.35, false); // panel de puerta y lateral trasero
    add(new THREE.BoxGeometry(0.06, 0.04, 0.55), mat.seat, sx * 0.7, F + 0.32, -0.05, false); // reposabrazos
    add(new THREE.BoxGeometry(0.012, 0.015, 0.8), mat.chrome, sx * 0.716, T - 0.06, -0.1, false); // moldura
  }
  add(new THREE.BoxGeometry(1.46, T - F, 0.02), mat.trim, 0, (T + F) / 2, -1.15, false); // mamparo trasero
  add(new THREE.BoxGeometry(0.2, 0.22, 1.25), mat.trim, 0, F + 0.11, -0.25, false); // túnel / consola central
  add(new THREE.BoxGeometry(0.16, 0.012, 0.5), mat.gloss, 0, F + 0.226, -0.02, false); // tapa de la consola
  add(new THREE.BoxGeometry(0.035, 0.05, 0.07), mat.chrome, 0, F + 0.26, 0.05, false); // selector
  const seat = (x, z, rear) => {
    const s = rear ? 0.85 : 1;
    add(new THREE.BoxGeometry(0.48 * s, 0.1, 0.48 * s), mat.seat, x, F + (rear ? 0.13 : 0.07), z);
    const bk = new THREE.Group(); bk.position.set(x, F + (rear ? 0.15 : 0.08), z - 0.25 * s); bk.rotation.x = rear ? -0.35 : -0.22; g.add(bk);
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.46 * s, 0.52 * s, 0.1), mat.seat); back.position.y = 0.26 * s; back.castShadow = true; bk.add(back);
    const hr = new THREE.Mesh(new THREE.BoxGeometry(0.26 * s, 0.14 * s, 0.09), mat.seat); hr.position.y = 0.6 * s; bk.add(hr);
    for (const ex of [-0.21, 0.21]) { const w = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.42 * s, 0.14), mat.seatDark); w.position.set(ex * s, 0.24 * s, 0.025); bk.add(w); }
    for (const ex of [-0.2, 0.2]) add(new THREE.BoxGeometry(0.07, 0.06, 0.44 * s), mat.seatDark, x + ex * s, F + (rear ? 0.17 : 0.12), z);
  };
  for (const sx of [1, -1]) { seat(sx * 0.37, -0.12, false); seat(sx * 0.37, -0.83, true); }
  // salpicadero: bloque bajo el parabrisas, cuadro con visera, pantalla central y salidas de aire
  add(new THREE.BoxGeometry(1.44, 0.26, 0.4), mat.trim, 0, T - 0.13, 0.32, false);
  add(new THREE.BoxGeometry(1.4, 0.03, 0.05), mat.seat, 0, T - 0.16, 0.115, false); // franja de cuero
  const visor = add(new THREE.BoxGeometry(0.36, 0.06, 0.14), mat.trim, 0.37, T + 0.02, 0.17, false); visor.rotation.x = 0.3;
  const dialM = new THREE.MeshStandardMaterial({ color: '#0e1116', emissive: '#4fb6ff', emissiveIntensity: 0.35 });
  const cluster = add(new THREE.PlaneGeometry(0.3, 0.1), dialM, 0.37, T - 0.035, 0.118, false); cluster.rotation.y = Math.PI;
  const screen = add(new THREE.BoxGeometry(0.24, 0.13, 0.015), new THREE.MeshStandardMaterial({ color: '#05070a', emissive: '#1d3046', emissiveIntensity: 0.6, roughness: 0.1 }), 0, T - 0.08, 0.11, false); screen.rotation.x = 0.25;
  for (const vx of [-0.6, -0.12, 0.12, 0.6]) add(new THREE.BoxGeometry(0.1, 0.035, 0.01), mat.chrome, vx, T - 0.06, 0.112, false);
  // volante deportivo de 3 radios con base plana
  const st = new THREE.Group(); st.position.set(0.37, T - 0.08, 0.02); st.rotation.x = 0.35; g.add(st);
  const leather = new THREE.MeshStandardMaterial({ color: '#18191c', roughness: 0.7 });
  const rimPts = []; for (let i = 0; i < 48; i++) { const a = (i / 48) * Math.PI * 2; rimPts.push(V(Math.cos(a) * 0.18, Math.max(Math.sin(a) * 0.18, -0.15), 0)); }
  st.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rimPts, true), 96, 0.019, 10, true), leather));
  const hubM = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.065, 0.045, 20).rotateX(Math.PI / 2), leather); hubM.position.z = 0.012; st.add(hubM);
  const badge = new THREE.Mesh(new THREE.CircleGeometry(0.022, 16), mat.chrome); badge.rotation.y = Math.PI; badge.position.z = -0.011; st.add(badge);
  for (const a of [Math.PI, 0, -Math.PI / 2]) { const sp = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.032, 0.014), mat.rim); sp.position.set(Math.cos(a) * 0.115, Math.sin(a) * 0.1, 0.006); sp.rotation.z = a; st.add(sp); }
  for (const sx of [1, -1]) { const pd = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.07, 0.03), mat.chrome); pd.position.set(sx * 0.14, 0.03, 0.04); st.add(pd); } // levas
  const col = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.038, 0.24, 10).rotateX(Math.PI / 2), leather); col.position.z = 0.13; st.add(col);
  // bandeja trasera oscura bajo la luneta
  // ---------- Piezas que siguen la carrocería (rayos) ----------
  const ray = new THREE.Raycaster();
  body.updateMatrixWorld(); gh.updateMatrixWorld();
  // rayos acelerados (three-mesh-bvh) solo en estas dos mallas, mientras se construye la plantilla
  for (const o of [body, gh]) { o.geometry.computeBoundsTree = computeBoundsTree; o.geometry.computeBoundsTree(); o.raycast = acceleratedRaycast; }
  ray.firstHitOnly = true;
  const hit = (o, d, objs = [body, gh]) => { ray.set(o, d); const h = ray.intersectObjects(objs)[0]; if (!h) return null; const n = h.face.normal.clone(); if (n.dot(d) > 0) n.negate(); return { p: h.point, n }; };
  const surf = (fn, lift, m, flip, N = 12, M2 = 14) => {
    const pos = [], idx = [];
    let last = { p: V(0, 0, 0), n: V(0, 1, 0) };
    for (let j = 0; j <= M2; j++) for (let i = 0; i <= N; i++) {
      const r = fn(i / N, j / M2), h = hit(r.o, r.d) || last; last = h;
      pos.push(h.p.x + h.n.x * lift, h.p.y + h.n.y * lift, h.p.z + h.n.z * lift);
    }
    for (let j = 0; j < M2; j++) for (let i = 0; i < N; i++) {
      const a0 = j * (N + 1) + i, b0 = a0 + 1, c0 = a0 + N + 1, d0 = c0 + 1;
      if (flip) idx.push(a0, b0, c0, b0, d0, c0); else idx.push(a0, c0, b0, b0, c0, d0);
    }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals();
    m.side = THREE.DoubleSide; const o = new THREE.Mesh(geo, m); g.add(o); return o;
  };
  const line = (fn, lift, r, m, n = 40, closed = false) => {
    const pts = [];
    for (let i = 0; i <= n; i++) { const q = fn(i / n), h = hit(q.o, q.d); if (h) pts.push(h.p.clone().addScaledVector(h.n, lift)); }
    if (closed) pts.pop();
    if (pts.length > 2) g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, closed), n * 2, r, 6, closed), m));
  };
  const off = (f) => ({ polygonOffset: true, polygonOffsetFactor: f, polygonOffsetUnits: f });
  const housing = new THREE.MeshStandardMaterial({ color: '#0a0b0d', metalness: 0.7, roughness: 0.2, ...off(-2) });
  const chromeL = new THREE.MeshStandardMaterial({ color: '#d4d8dd', metalness: 1, roughness: 0.15, ...off(-4) });
  const clear = new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0, transparent: true, opacity: 0.18, clearcoat: 1, depthWrite: false, ...off(-10) });
  const led = new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#eaf4ff', emissiveIntensity: 2.2 });
  const proj = new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#fff6e0', emissiveIntensity: 1.6 });
  const down = V(0, -1, 0), toBack = V(0, 0, -1), toFront = V(0, 0, 1);

  // bandeja trasera bajo la luneta
  surf((u, v) => ({ o: V(lerp(-0.55, 0.55, u), 3, lerp(-1.78, -1.16, v)), d: down }), 0.003, new THREE.MeshStandardMaterial({ color: '#141416', roughness: 0.95, ...off(-2) }), false, 8, 8);

  // Faros: rasgados y finos, siguen la caída del morro hacia la esquina; 3 proyectores y ceja LED
  for (const sx of [1, -1]) {
    const fpt = (u, v, inset = 0) => {
      const hgt = Math.max(0.01, 0.034 + 0.03 * Math.sin(Math.PI * clamp(u * 1.15 - 0.05, 0, 1)) - inset * 2);
      const uu = lerp(0.05, 0.95, u) * (1 - inset * 4) + inset * 2;
      return { o: V(sx * lerp(0.4, 0.79, uu), lerp(0.6, 0.665, uu * uu) + (v - 0.5) * hgt, 5), d: toBack };
    };
    surf((u, v) => fpt(u, v), 0.003, housing, sx > 0, 16, 6);
    surf((u, v) => fpt(u, v, 0.012), 0.005, chromeL, sx > 0, 14, 4);
    line((t) => fpt(0.04 + t * 0.92, 0.9), 0.008, 0.006, led);
    for (const [v, r] of [[0.3, 0.022], [0.5, 0.024], [0.7, 0.026]]) {
      const h = hit(fpt(v, 0.42).o, toBack); if (!h) continue;
      const pr = new THREE.Group(); pr.position.copy(h.p).addScaledVector(h.n, 0.006); pr.lookAt(pr.position.clone().add(h.n)); g.add(pr);
      pr.add(new THREE.Mesh(new THREE.TorusGeometry(r, 0.006, 8, 24), chromeL));
      const inner = new THREE.Mesh(new THREE.CircleGeometry(r * 0.85, 24), proj); inner.position.z = -0.002; pr.add(inner);
      const dome = new THREE.Mesh(new THREE.SphereGeometry(r * 0.8, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(Math.PI / 2), clear); dome.scale.z = 0.4; pr.add(dome);
    }
    surf((u, v) => fpt(u, v), 0.011, clear, sx > 0, 16, 6);
    // intermitente: fina lente ámbar en el canto delantero bajo el faro
    surf((u, v) => ({ o: V(sx * (0.62 + u * 0.16), 0.48 + v * 0.022, 5), d: toBack }), 0.004, new THREE.MeshStandardMaterial({ color: '#7a4500', emissive: '#ff9a10', emissiveIntensity: 0.7, ...off(-3) }), sx > 0, 6, 2);
  }
  // Frontal: parrilla trapezoidal ancha con lamas horizontales, tomas laterales y labio
  {
    const gy = 0.37, gh2 = 0.17, topW = 0.5, botW = 0.42;
    const gp = (u, v) => ({ o: V(lerp(-1, 1, u) * lerp(botW, topW, v), gy - gh2 / 2 + v * gh2, 5), d: toBack });
    surf(gp, 0.003, new THREE.MeshStandardMaterial({ color: '#050506', roughness: 0.9, ...off(-2) }), false, 16, 6);
    for (let k = 1; k <= 5; k++) line((t) => gp(0.03 + t * 0.94, k / 6), 0.012, 0.006, mat.gloss, 30);
    line((t) => { const a = t * 4; const s = Math.floor(Math.min(3.999, a)), f = a - s; const c = [[0, 0], [1, 0], [1, 1], [0, 1]]; const p0 = c[s], p1 = c[(s + 1) % 4]; return gp(lerp(p0[0], p1[0], f), lerp(p0[1], p1[1], f)); }, 0.01, 0.012, mat.chrome, 80, true);
    for (const sx of [1, -1]) {
      const ip = (u, v) => ({ o: V(sx * lerp(0.56, 0.8, u), 0.24 + v * lerp(0.09, 0.05, u), 5), d: toBack });
      surf(ip, 0.003, new THREE.MeshStandardMaterial({ color: '#060607', roughness: 0.9, ...off(-2) }), sx < 0, 8, 4);
      line((t) => ip(t, 0.5), 0.01, 0.005, mat.gloss, 16);
    }
    const fz = hit(V(0, 0.22, 5), toBack).p.z;
    const lip = add(new THREE.BoxGeometry(1.5, 0.022, 0.1), mat.matte, 0, 0.165, fz - 0.03, false); lip.rotation.x = -0.06;
    add(new THREE.BoxGeometry(0.46, 0.1, 0.012), new THREE.MeshStandardMaterial({ color: '#f4f4f4' }), 0, 0.2, fz + 0.03, false);
  }
  // Costados: rejilla de aireación tras la rueda delantera, líneas de puerta, maneta enrasada y faldón
  for (const sx of [1, -1]) {
    const side = V(-sx, 0, 0);
    const vp = (u, v) => ({ o: V(sx * 3, lerp(0.47, 0.6, v), lerp(0.98, 0.72, u) - v * 0.05), d: side });
    surf(vp, 0.003, housing, sx > 0, 10, 6);
    for (const v of [0.25, 0.5, 0.75]) line((t) => vp(0.08 + t * 0.84, v), 0.007, 0.006, chromeL, 12);
    const gap = new THREE.MeshStandardMaterial({ color: '#08090a', roughness: 0.8 });
    line((t) => ({ o: V(sx * 3, lerp(0.24, 0.85, t), 0.66 - t * 0.04), d: side }), 0.001, 0.0035, gap, 24);
    line((t) => ({ o: V(sx * 3, lerp(0.24, 0.85, t), -0.66 - t * 0.06), d: side }), 0.001, 0.0035, gap, 24);
    line((t) => ({ o: V(sx * 3, 0.245, lerp(-0.66, 0.66, t)), d: side }), 0.001, 0.0035, gap, 24);
    surf((u, v) => ({ o: V(sx * 3, 0.73 + v * 0.03, lerp(-0.52, -0.34, u)), d: side }), 0.004, chromeL, sx > 0, 6, 2);
    surf((u, v) => ({ o: V(sx * 3, 0.17 + v * 0.06, lerp(-0.86, 1.0, u)), d: side }), 0.004, new THREE.MeshStandardMaterial({ color: '#141518', roughness: 0.6, ...off(-2) }), sx > 0, 20, 3);
    // tapa del depósito en la aleta trasera (solo lado derecho)
    if (sx < 0) surf((u, v) => { const a = u * Math.PI * 2, r = v * 0.06; return { o: V(-3, 0.68 + Math.sin(a) * r, -1.55 + Math.cos(a) * r), d: V(1, 0, 0) }; }, 0.002, new THREE.MeshStandardMaterial({ color: '#0a0b0c', roughness: 0.4, transparent: true, opacity: 0.35, ...off(-2) }), false, 24, 2);
  }
  // Retrovisores sobre la puerta, en la base del pilar A
  for (const sx of [1, -1]) {
    const c = ghPt(0.42, sx * 0.995); c.y += 0.005;
    const mp = c.clone().add(V(sx * 0.07, 0.07, -0.02));
    const mid = c.clone().lerp(mp, 0.5);
    const arm = add(new THREE.CapsuleGeometry(0.014, c.distanceTo(mp), 4, 8), paint, mid.x, mid.y, mid.z, false);
    arm.quaternion.setFromUnitVectors(V(0, 1, 0), mp.clone().sub(c).normalize());
    add(new THREE.BoxGeometry(0.06, 0.02, 0.12), mat.gloss, c.x - sx * 0.005, c.y, c.z, false);
    const mg = new THREE.Group(); mg.position.copy(mp).add(V(sx * 0.06, 0.01, 0)); mg.rotation.y = sx * 0.1; g.add(mg);
    const shell = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(Math.PI / 2), paint);
    shell.scale.set(0.095, 0.05, 0.075); shell.castShadow = true; mg.add(shell);
    const glass = new THREE.Mesh(new THREE.CircleGeometry(1, 28), mat.chrome); glass.scale.set(0.087, 0.044, 1); glass.rotation.y = Math.PI; glass.position.z = 0.002; mg.add(glass);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1, 0.08, 6, 28), mat.gloss); ring.scale.set(0.091, 0.047, 0.08); mg.add(ring);
    const rep = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.008, 0.01), new THREE.MeshStandardMaterial({ color: '#7a4500', emissive: '#ff9a10', emissiveIntensity: 0.8 })); rep.position.set(sx * 0.03, -0.035, 0.05); mg.add(rep);
  }
  // Antena de aleta en la trasera del techo y tercera luz de freno sobre la luneta
  {
    const z = -0.86, p = ghPt(z, 0);
    const fin = new THREE.Shape(); fin.moveTo(-0.08, 0); fin.quadraticCurveTo(0.02, 0.0, 0.09, 0.06); fin.lineTo(0.1, 0.055); fin.quadraticCurveTo(0.06, 0.0, 0.1, 0); fin.lineTo(-0.08, 0);
    const fg = new THREE.ExtrudeGeometry(fin, { depth: 0.03, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.006, bevelSegments: 2 });
    fg.translate(0, 0, -0.015); fg.rotateY(Math.PI / 2); fg.rotateY(Math.PI);
    add(fg, mat.gloss, 0, p.y - 0.004, z, false).rotation.x = -0.12;
    const pts = []; for (let k = 0; k <= 16; k++) { const t = lerp(-0.28, 0.28, k / 16); pts.push(ghPt(-0.975, t).addScaledVector(ghN(-0.975, t), 0.007)); }
    g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 32, 0.007, 6), new THREE.MeshStandardMaterial({ color: '#ff2a2a', emissive: '#ff1010', emissiveIntensity: 1.8 })));
  }
  // Pilotos: barra LED de lado a lado bajo la cola de pato y grupos más altos en las esquinas que la envuelven
  const smoke = new THREE.MeshStandardMaterial({ color: '#120203', metalness: 0.2, roughness: 0.1, ...off(-2) });
  const redLed = new THREE.MeshStandardMaterial({ color: '#ff2a2a', emissive: '#ff1010', emissiveIntensity: 2.4 });
  for (const sx of [1, -1]) {
    const rpt = (u, v, inset = 0) => {
      const hgt = Math.max(0.006, 0.045 + 0.075 * smooth(0.55, 0.85, u) - inset * 2), y = 0.735 + (v - 0.5) * hgt - 0.02 * smooth(0.55, 0.85, u);
      if (u < 0.9) return { o: V(sx * u * 0.88, y, -5), d: toFront };
      const k = (u - 0.9) / 0.1;
      return { o: V(sx * 3, y, -2.2 + k * 0.16), d: V(-sx, 0, 0) };
    };
    surf((u, v) => rpt(u, v), 0.003, smoke, sx > 0, 40, 4);
    surf((u, v) => rpt(0.01 + u * 0.97, v, 0.008), 0.005, tailMat, sx > 0, 40, 2); // se ilumina al frenar (car.js)
    line((t) => rpt(0.005 + t * 0.975, 0.82), 0.008, 0.007, redLed, 60);
    line((t) => rpt(0.6 + t * 0.38, 0.2), 0.008, 0.007, redLed, 24);
    surf((u, v) => rpt(0.42 + u * 0.1, 0.15 + v * 0.7), 0.006, revMat, sx > 0, 4, 2); // marcha atrás
    surf((u, v) => rpt(u, v), 0.01, clear, sx > 0, 40, 4);
  }
  // Trasera: matrícula, difusor con aletas y cuatro escapes (dos por lado)
  {
    const rz = hit(V(0, 0.5, -5), toFront).p.z;
    add(new THREE.BoxGeometry(0.52, 0.11, 0.012), new THREE.MeshStandardMaterial({ color: '#f4f4f4' }), 0, 0.5, rz - 0.008, false);
    add(new THREE.BoxGeometry(0.6, 0.15, 0.01), new THREE.MeshStandardMaterial({ color: '#0c0c0d', roughness: 0.5, ...off(-2) }), 0, 0.5, rz - 0.003, false);
    surf((u, v) => ({ o: V(lerp(-0.76, 0.76, u), lerp(0.17, 0.3, v), -5), d: toFront }), 0.003, new THREE.MeshStandardMaterial({ color: '#141518', roughness: 0.5, ...off(-2) }), true, 24, 3);
    line((t) => ({ o: V(lerp(-0.7, 0.7, t), 0.6, -5), d: toFront }), 0.001, 0.003, new THREE.MeshStandardMaterial({ color: '#0a0b0c' }), 30); // línea del portón
    const dz = hit(V(0, 0.22, -5), toFront).p.z;
    const dm = new THREE.MeshStandardMaterial({ color: '#141518', metalness: 0.3, roughness: 0.55 });
    add(new THREE.BoxGeometry(1.4, 0.035, 0.24), dm, 0, 0.135, dz + 0.1, false);
    add(new THREE.BoxGeometry(0.5, 0.11, 0.06), dm, 0, 0.2, dz - 0.02, false);
    for (const fx of [-0.2, -0.07, 0.07, 0.2]) add(new THREE.BoxGeometry(0.012, 0.1, 0.22), dm, fx, 0.19, dz + 0.06, false);
    add(new THREE.BoxGeometry(0.1, 0.03, 0.01), new THREE.MeshStandardMaterial({ color: '#5a0000', emissive: '#ff1a1a', emissiveIntensity: 0.6 }), 0, 0.2, dz - 0.051, false);
    for (const sx of [1, -1]) {
            for (const xo of [0.42, 0.56]) { const ez = hit(V(sx * xo, 0.22, -5), toFront).p.z - 0.05; exhaust(g, sx * xo, 0.22, ez); exhausts.push({ pos: V(sx * xo, 0.22, ez - 0.06), dir: V(0, 0, -1) }); }
    }
  }
  // pasos de rueda oscuros por dentro
  for (const z of [AF, AR]) add(new THREE.CylinderGeometry(AREAD - 0.01, AREAD - 0.01, L.W - 0.12, 28, 1, true, -0.41, Math.PI + 0.82).rotateZ(Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#0b0b0c', roughness: 1, side: THREE.DoubleSide }), 0, AY, z, false);
  // (las ruedas las pone carModel.js; vía real: delante 1,64 y detrás 1,65, a ras de la aleta)
  add(new THREE.BoxGeometry(1.6, 0.04, 4.2), mat.trim, 0, 0.16, 0, false); // bajos
  return g;
}

// escape: punta pulida de doble pared con borde enrollado, interior con hollín y fondo con degradado
function exhaust(g, x, y, z) {
  const ex = new THREE.Group(); ex.position.set(x, y, z); g.add(ex);
  const r = 0.042;
  const steel = new THREE.MeshStandardMaterial({ color: '#d9dde1', metalness: 1, roughness: 0.18 });
  const heat = new THREE.MeshStandardMaterial({ color: '#8a6a4a', metalness: 1, roughness: 0.3, side: THREE.DoubleSide });
  const soot = new THREE.MeshStandardMaterial({ color: '#1a1a1a', metalness: 0.4, roughness: 0.85, side: THREE.DoubleSide });
  const cyl = (r1, r2, l, m, zz) => { const c = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, l, 32, 1, true).rotateX(Math.PI / 2), m); c.position.z = zz; ex.add(c); return c; };
  cyl(r, r * 0.94, 0.15, steel, 0.03);
  const ig = new THREE.CylinderGeometry(r * 0.82, r * 0.72, 0.16, 32, 8, true).rotateX(Math.PI / 2);
  const pa = ig.attributes.position, col = [];
  for (let i = 0; i < pa.count; i++) { const t = clamp((pa.getZ(i) + 0.08) / 0.16, 0, 1); const c = 0.22 * Math.pow(1 - t, 2.2); col.push(c, c * 0.95, c * 0.9); }
  ig.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  const inner = new THREE.Mesh(ig, new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0, roughness: 1, envMapIntensity: 0.05, side: THREE.DoubleSide })); inner.position.z = 0.04; ex.add(inner);
  cyl(r * 0.83, r * 0.83, 0.012, heat, -0.034);
  const lip = new THREE.Mesh(new THREE.TorusGeometry(r * 0.91, 0.0045, 8, 32), steel); lip.position.z = -0.045; ex.add(lip);
  const dc = document.createElement('canvas'); dc.width = dc.height = 128;
  const dx = dc.getContext('2d'), gr = dx.createRadialGradient(64, 64, 4, 64, 64, 64);
  gr.addColorStop(0, '#000'); gr.addColorStop(0.55, '#020202'); gr.addColorStop(0.82, '#151515'); gr.addColorStop(1, '#3a3836');
  dx.fillStyle = gr; dx.fillRect(0, 0, 128, 128);
  const dt = new THREE.CanvasTexture(dc); dt.colorSpace = THREE.SRGBColorSpace;
  const deep = new THREE.Mesh(new THREE.CircleGeometry(r * 0.82, 32), new THREE.MeshBasicMaterial({ map: dt })); deep.position.z = -0.015; deep.rotation.y = Math.PI; ex.add(deep);
  const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.12, 14, 1, true).rotateX(Math.PI / 2), soot); pipe.position.z = 0.18; ex.add(pipe);
  const bez = new THREE.Mesh(new THREE.TorusGeometry(r * 1.24, 0.011, 8, 32), new THREE.MeshStandardMaterial({ color: '#0c0c0d', roughness: 0.5 })); bez.position.z = 0.035; ex.add(bez);
}


// Plantilla construida una vez (los rayos de las luces cuestan); cada coche la clona con su pintura
let tpl = null;
export function buildCierzo(carPaint) {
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
export const cierzoWheel = wheel;
export const CIERZO = { R: L.R, track: 1.645, AF, AR };
