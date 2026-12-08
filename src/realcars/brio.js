// Pack «Calle» (coches realistas): hot hatch de 3 puertas «Brío», diseño propio.
// Se construye a escala real (metros, +Z adelante, +Y arriba, +X izquierda, suelo en y = 0) y carModel.js lo escala al tamaño del juego.
// Las ruedas las monta carModel.js (giran y dirigen); aquí solo la carrocería, el interior y las luces.
import * as THREE from 'three';
import { computeBoundsTree, acceleratedRaycast } from 'three-mesh-bvh';
import { toCreasedNormals, mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

// Hot hatch de 3 puertas de diseño propio (ejes: +Z adelante, +Y arriba, +X izquierda). Medidas en metros reales.
const L = { wb: 2.55, track: 1.58, R: 0.338, W: 1.8 };
const FLOOR = 0.3;
const AF = 1.27, AR = -1.28, AY = L.R, AREAD = 0.382;
const mat = {
  trim: new THREE.MeshStandardMaterial({ color: '#121316', roughness: 0.55 }),
  gloss: new THREE.MeshStandardMaterial({ color: '#08090a', metalness: 0.6, roughness: 0.15 }),
  inner: new THREE.MeshStandardMaterial({ color: '#1b1c20', roughness: 0.9 }),
  seat: new THREE.MeshStandardMaterial({ color: '#2a2a2e', roughness: 0.85 }),
  alc: new THREE.MeshStandardMaterial({ color: '#3a3b40', roughness: 1 }),
  chrome: new THREE.MeshStandardMaterial({ color: '#dfe3e7', metalness: 1, roughness: 0.18 }),
  tire: new THREE.MeshStandardMaterial({ color: '#141414', roughness: 0.95 }),
  rim: new THREE.MeshStandardMaterial({ color: '#3b3f45', metalness: 0.8, roughness: 0.3 }),
  disc: new THREE.MeshStandardMaterial({ color: '#7d8187', metalness: 0.9, roughness: 0.4 }),
  cal: new THREE.MeshStandardMaterial({ color: '#1e4fa8', roughness: 0.35, metalness: 0.3 }),
};
let paint = null; // marcador que luego se cambia por la pintura de cada coche
let tailMat = null, revMat = null;
const roofMat = new THREE.MeshPhysicalMaterial({ color: '#0b0c0e', metalness: 0.4, roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.05 });

function bodyGeo() {
  const s = new THREE.Shape();
  const B = 0.16; // bajos
  s.moveTo(1.98, B);
  const arch = (zc) => { s.lineTo(zc + AREAD, B); s.absarc(zc, AY, AREAD, Math.atan2(B - AY, AREAD), Math.PI - Math.atan2(B - AY, AREAD), false); };
  arch(AF);
  arch(AR);
  s.lineTo(-1.84, B);
  [[-1.92, 0.26], [-1.95, 0.45], [-1.955, 0.7], [-1.935, 0.86], [-1.89, 0.95], [-1.81, 0.985], [-1.3, 0.97], [-0.6, 0.95], [0.2, 0.935], [0.84, 0.93],
   [1.2, 0.905], [1.55, 0.86], [1.82, 0.79], [1.98, 0.71], [2.06, 0.6], [2.09, 0.45], [2.07, 0.28], [2.02, 0.2]]
    .forEach(([z, y]) => s.lineTo(z, y));
  s.lineTo(1.98, B);
  // tramos rectos subdivididos para que la deformación por vértice no deje facetas
  const src = s.getPoints(24), d0 = [];
  src.forEach((p0, i) => { const p1 = src[(i + 1) % src.length], n = Math.max(1, Math.ceil(p0.distanceTo(p1) / 0.05)); for (let k = 0; k < n; k++) d0.push(p0.clone().lerp(p1, k / n)); });
  // x en rejilla de 5 mm y cada x insertada en todos los tramos que la cruzan: así las tapas (malla por columnas) comparten vértices con los laterales
  const snap = (v) => Math.round(v * 200) / 200;
  d0.forEach((p) => { p.x = snap(p.x); });
  const xsAll = [...new Set(d0.map((p) => p.x))].sort((p, q) => p - q), dense = [];
  d0.forEach((p0, i) => {
    const p1 = d0[(i + 1) % d0.length]; dense.push(p0);
    const lo = Math.min(p0.x, p1.x), hi = Math.max(p0.x, p1.x), mid = xsAll.filter((x) => x > lo && x < hi);
    if (p1.x < p0.x) mid.reverse();
    mid.forEach((x) => dense.push(new THREE.Vector2(x, p0.y + (p1.y - p0.y) * (x - p0.x) / (p1.x - p0.x))));
  });
  const s2 = new THREE.Shape(dense);
  const bev = 0.11;
  const ex = new THREE.ExtrudeGeometry(s2, { depth: L.W - 2 * bev, bevelEnabled: true, bevelThickness: bev, bevelSize: 0.05, bevelSegments: 4, curveSegments: 22, steps: 18 });
  // las tapas del extruido (los costados del coche) vienen en triángulos largos que se facetan al deformarlos:
  // se rehacen con una malla regular de puntos interiores (puntos de Steiner)
  const sg = ex.groups.find((gr) => gr.materialIndex === 1), ea = ex.attributes.position.array;
  const out = Array.from(ea.slice(sg.start * 3, (sg.start + sg.count) * 3));
  const cont = dense.slice(); if (cont[0].distanceTo(cont[cont.length - 1]) < 1e-4) cont.pop();
  // columnas en cada x de vértice del contorno (y relleno cada 4 cm); en cada columna, filas entre el borde de abajo y el de arriba
  const cols = xsAll;
  const span = (x) => { let lo = 9, hi = -9; for (let i = 0; i < cont.length; i++) { const p0 = cont[i], p1 = cont[(i + 1) % cont.length]; if ((p0.x - x) * (p1.x - x) > 0 || p0.x === p1.x) { if (Math.abs(p0.x - x) < 1e-6) { lo = Math.min(lo, p0.y); hi = Math.max(hi, p0.y); } continue; } const y = p0.y + (p1.y - p0.y) * (x - p0.x) / (p1.x - p0.x); lo = Math.min(lo, y); hi = Math.max(hi, y); } return [lo, hi]; };
  const NY = 22, grid = cols.map((x) => { const [lo, hi] = span(x); return Array.from({ length: NY + 1 }, (_, j) => [x, lo + (hi - lo) * j / NY]); });
  for (const zc of [-bev, L.W - bev]) for (let i = 0; i < grid.length - 1; i++) for (let j = 0; j < NY; j++) {
    const A = grid[i][j], Bq = grid[i + 1][j], C = grid[i + 1][j + 1], D = grid[i][j + 1];
    for (let [p0, p1, p2] of [[A, Bq, C], [A, C, D]]) {
      if (zc < 0) [p1, p2] = [p2, p1];
      out.push(p0[0], p0[1], zc, p1[0], p1[1], zc, p2[0], p2[1], zc);
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(out, 3));
  g.translate(0, 0, -(L.W - 2 * bev) / 2);
  g.rotateY(-Math.PI / 2); // forma: x→z
  const p = g.attributes.position, half = L.W / 2;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i);
    let y = p.getY(i);
    // hueco del habitáculo: se hunde la parte de arriba entre el salpicadero y el portón
    if (y > 0.8 && z > -1.8 && z < 0.8 && Math.abs(x) < half - 0.17) { y = FLOOR; p.setY(i, y); }
    const endF = z > 0 ? Math.max(0, (z - 1.55) / 0.55) : Math.max(0, (-z - 1.55) / 0.42);
    const top = THREE.MathUtils.clamp((y - 0.6) / 0.35, 0, 1);
    let k = 1 - (z > 0 ? 0.12 : 0.07) * endF * endF - 0.06 * top * top;
    // aletas ensanchadas sobre las ruedas y costado con cintura entre ellas
    const nearWheel = Math.min(Math.abs(z - AF), Math.abs(z - AR));
    const flare = Math.max(0, 1 - nearWheel / 0.62);
    if (y > 0.2 && y < 0.78) k += 0.028 * flare * flare * Math.sin(Math.PI * (y - 0.2) / 0.58);
    k -= 0.012 * THREE.MathUtils.smoothstep(nearWheel, 0.55, 0.85) * Math.sin(Math.PI * THREE.MathUtils.clamp((y - 0.28) / 0.4, 0, 1));
    p.setX(i, x * k);
  }
  return toCreasedNormals(g, 0.75);
}

function wheel() {
  // llanta de 19" con 5 radios en Y, acabado grafito con canto pulido, neumático 245/35
  const g = new THREE.Group();
  const r = L.R, w = 0.248, RR = 0.252;
  const prof = [new THREE.Vector2(RR - 0.005, -w / 2)];
  for (let i = 0; i <= 12; i++) { const a = -Math.PI / 2 + (i / 12) * Math.PI; prof.push(new THREE.Vector2(r - 0.035 + Math.cos(a) * 0.035, Math.sin(a) * (w / 2))); }
  prof.push(new THREE.Vector2(RR - 0.005, w / 2));
  const tire = new THREE.Mesh(new THREE.LatheGeometry(prof, 48).rotateZ(Math.PI / 2), mat.tire); tire.castShadow = true; g.add(tire);
  const dark = new THREE.MeshStandardMaterial({ color: '#202226', metalness: 0.7, roughness: 0.35, side: THREE.DoubleSide });
  const polish = new THREE.MeshStandardMaterial({ color: '#e6e9ec', metalness: 1, roughness: 0.12 });
  g.add(new THREE.Mesh(new THREE.CylinderGeometry(RR - 0.01, RR - 0.01, w - 0.02, 40, 1, true).rotateZ(Math.PI / 2), dark));
  const lip = new THREE.Mesh(new THREE.TorusGeometry(RR - 0.006, 0.01, 6, 48).rotateY(Math.PI / 2), polish); lip.position.x = w / 2 - 0.01; g.add(lip);
  // radio con forma: más ancho en la base, cóncavo hacia el centro; la cara exterior lleva un filo pulido
  const spoke = (len, w0, w1, depth, cut) => {
    const geo = new THREE.BoxGeometry(depth, len, w0, 1, 4, 1), p = geo.attributes.position, hy = len / 2;
    for (let i = 0; i < p.count; i++) { const t = (p.getY(i) + hy) / (2 * hy); p.setZ(i, p.getZ(i) * (1 + (w1 / w0 - 1) * t)); p.setX(i, p.getX(i) - cut * (1 - t) * (1 - t)); }
    geo.translate(0, hy, 0); geo.computeVertexNormals(); return geo;
  };
  const trunk = spoke(0.1, 0.055, 0.036, 0.034, 0.02), branch = spoke(RR - 0.145, 0.03, 0.022, 0.028, 0.0);
  const edge = new THREE.BoxGeometry(0.004, RR - 0.15, 0.008).translate(0, (RR - 0.15) / 2, 0);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const t = new THREE.Mesh(trunk, mat.rim); t.position.x = w / 2 - 0.045; t.rotation.x = a; t.position.y = 0; t.castShadow = true;
    t.translateY(0.05); g.add(t);
    for (const off of [-0.2, 0.2]) {
      const b = new THREE.Group(); b.position.x = w / 2 - 0.03; b.rotation.x = a; g.add(b);
      const piv = new THREE.Group(); piv.position.y = 0.135; piv.rotation.x = off * 1.5; b.add(piv);
      const m = new THREE.Mesh(branch, mat.rim); m.castShadow = true; piv.add(m);
      const e = new THREE.Mesh(edge, polish); e.position.x = 0.014; piv.add(e);
    }
  }
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.035, 20).rotateZ(Math.PI / 2), mat.rim); hub.position.x = w / 2 - 0.06; g.add(hub);
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.012, 16).rotateZ(Math.PI / 2), polish); cap.position.x = w / 2 - 0.04; g.add(cap);
  for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2 + Math.PI / 5; const nut = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.02, 6).rotateZ(Math.PI / 2), polish); nut.position.set(w / 2 - 0.045, Math.cos(a) * 0.046, Math.sin(a) * 0.046); g.add(nut); }
  // freno: disco ranurado y pinza azul de 4 pistones
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.185, 0.185, 0.026, 36).rotateZ(Math.PI / 2), mat.disc); disc.position.x = -0.02; g.add(disc);
  const slotM = new THREE.MeshStandardMaterial({ color: '#33363a' });
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; const sl = new THREE.Mesh(new THREE.PlaneGeometry(0.06, 0.004), slotM); sl.rotation.set(a + 0.5, Math.PI / 2, 0, 'YXZ'); sl.position.set(-0.007, Math.cos(a) * 0.14, Math.sin(a) * 0.14); g.add(sl); }
  const cal = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.14, 0.085), mat.cal); cal.position.set(0.005, 0.15, -0.065); cal.rotation.x = 0.35; cal.castShadow = true;
  return { spin: g, fixed: cal };
}

// curva interpolada y(z) a partir de puntos ordenados (z decreciente)
function curveY(pts) {
  const c = new THREE.CatmullRomCurve3(pts.map(([z, y]) => new THREE.Vector3(z, y, 0)), false, 'centripetal');
  const s = c.getPoints(600);
  return (z) => {
    if (z >= s[0].x) return s[0].y;
    for (let i = 1; i < s.length; i++) if (z >= s[i].x) { const t = (z - s[i].x) / (s[i - 1].x - s[i].x || 1); return s[i].y + (s[i - 1].y - s[i].y) * t; }
    return s[s.length - 1].y;
  };
}

function build(exhausts) {
  const g = new THREE.Group();
  const add = (geo, m, x = 0, y = 0, z = 0, sh = true) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = sh; o.receiveShadow = true; g.add(o); return o; };
  const body = add(bodyGeo(), paint);
  body.updateMatrixWorld();
  body.geometry.computeBoundsTree = computeBoundsTree; body.geometry.computeBoundsTree(); body.raycast = acceleratedRaycast; // muchos rayos para las luces (sin esto Brío tardaba segundos)
  const ray = new THREE.Raycaster();
  const hit = (o, d) => { ray.set(o, d); const h = ray.intersectObject(body)[0]; return h ? { p: h.point, n: h.face.normal.clone() } : null; };
  const down = new THREE.Vector3(0, -1, 0), back = new THREE.Vector3(0, 0, -1), fwdV = new THREE.Vector3(0, 0, 1);
  const side = (sx) => new THREE.Vector3(-sx, 0, 0);

  // ---------- Habitáculo superior (techo, pilares y cristales) ----------
  const zA = 0.85, zB = -0.1, zC = -1.5, zD = -1.84;
  const Wb0 = (z) => 0.775 - 0.05 * Math.max(0, (-z - 1.35) / 0.5) - 0.03 * Math.max(0, (z - 0.4) / 0.45);
  // línea de cintura: donde el cristal lateral se apoya en la puerta (se mide con rayos sobre la carrocería)
  const ybS = [];
  for (let i = 0; i <= 60; i++) { const z = zA + (zD - zA) * i / 60, h = hit(new THREE.Vector3(Wb0(z), 3, z), down); ybS.push([z, h ? h.p.y : 0.95]); }
  const Yb = curveY(ybS);
  const Ytop = curveY([[zA, Yb(zA)], [0.57, 1.13], [0.27, 1.31], [-0.05, 1.41], [-0.4, 1.44], [-0.6, 1.447], [-0.95, 1.445], [-1.3, 1.425], [-1.52, 1.38], [-1.66, 1.27], [-1.78, 1.1], [zD, Yb(zD) + 0.002]]);
  const a = 0.4;
  const ghPt = (c, z) => {
    const yb = Yb(z), yt = Math.max(yb + 0.002, Ytop(z)), h = yt - yb, wb = Wb0(z);
    const hn = Math.min(1, h / 0.3), wr = 0.6 - 0.04 * Math.max(0, (-z - 1.3) / 0.5);
    const wt = wb - (wb - wr) * Math.pow(hn, 0.6), rc = Math.min(0.07, h * 0.4);
    const sg = Math.sign(c) || 1, ac = Math.abs(c);
    if (ac <= a) { const tc = c / a; return new THREE.Vector3(tc * wt, yt + 0.025 * hn * (1 - tc * tc) - rc * Math.pow(Math.abs(tc), 8), z); }
    const s = (ac - a) / (1 - a);
    return new THREE.Vector3(sg * (wt + (wb - wt) * s + 0.02 * Math.sin(Math.PI * s) * hn), yt - rc + (yb - (yt - rc)) * s, z);
  };
  // material de cada zona: 0 pintura, 1 negro brillo, 2 cristal, 3 techo
  const sQ = (z) => 0.94 - 0.45 * Math.pow(THREE.MathUtils.clamp((-0.58 - z) / 0.75, 0, 1), 1.7);
  const cls = (c, z) => {
    const ac = Math.abs(c);
    if (ac <= a) {
      const tc = ac / a;
      if (z > zA - 0.05) return 1;
      if (z > zB) return tc < 0.9 ? 2 : 1;
      if (z > zB - 0.05) return 1;
      if (z > zC) return 3;
      if (z > -1.585) return 0;
      if (z > zD + 0.05) return tc < 0.86 ? 2 : 0;
      return 0;
    }
    const s = (ac - a) / (1 - a);
    if (z > zB - 0.05 && s < 0.14) return 1;              // pilar A
    if (s > 0.94) return z > -1.36 ? 1 : 0;                // goma de la cintura
    if (z > 0.56) return 1;                               // triángulo del retrovisor
    if (z > -0.5) return s < 0.05 ? 1 : 2;               // ventanilla de la puerta
    if (z > -0.58) return 1;                              // pilar B
    if (z > -1.36) {                                      // ventanilla trasera fija con la cintura que sube
      const sb = sQ(z);
      if (s < 0.05 || z < -1.33 || (s > sb && s < sb + 0.035)) return s < sb + 0.035 ? 1 : 0;
      return s < sb ? 2 : 0;
    }
    return 0;                                             // pilar C
  };
  {
    const NC = 80, NZ = 150, pos = [];
    const cs = (i) => -1 + 2 * i / NC, zs = (j) => zA + (zD - zA) * j / NZ;
    for (let j = 0; j <= NZ; j++) for (let i = 0; i <= NC; i++) { const q = ghPt(cs(i), zs(j)); pos.push(q.x, q.y, q.z); }
    const idx = [[], [], [], []], all = [];
    for (let j = 0; j < NZ; j++) for (let i = 0; i < NC; i++) {
      const a0 = j * (NC + 1) + i, b0 = a0 + 1, c0 = a0 + NC + 1, d0 = c0 + 1;
      const k = cls((cs(i) + cs(i + 1)) / 2, (zs(j) + zs(j + 1)) / 2);
      idx[k].push(a0, c0, b0, b0, c0, d0); all.push(a0, c0, b0, b0, c0, d0);
    }
    const base = new THREE.BufferGeometry(); base.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); base.setIndex(all); base.computeVertexNormals();
    const part = (ix) => { const gg = new THREE.BufferGeometry(); gg.setAttribute('position', base.attributes.position); gg.setAttribute('normal', base.attributes.normal); gg.setIndex(ix); return gg; };
    const glassM = new THREE.MeshPhysicalMaterial({ color: '#0d141c', roughness: 0.04, metalness: 0.2, clearcoat: 1, transparent: true, opacity: 0.5, side: THREE.DoubleSide, depthWrite: false });
    [paint, mat.gloss, glassM, roofMat].forEach((m, k) => { const o = add(part(idx[k]), m, 0, 0, 0, k !== 2); if (k === 2) o.renderOrder = 2; });
    // forro interior (techo y pilares vistos desde dentro)
    add(part([...idx[0], ...idx[1], ...idx[3]]), new THREE.MeshStandardMaterial({ color: '#2b2c30', roughness: 1, side: THREE.BackSide }), 0, 0, 0, false);
    // gomas de los marcos de ventanilla: siguen los bordes de las zonas de cristal
    const seal = new THREE.MeshStandardMaterial({ color: '#050505', roughness: 0.6 });
    const tube = (pts, r = 0.007) => add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), pts.length * 3, r, 6), seal, 0, 0, 0, false);
    const cS = (s, sx) => sx * (a + s * (1 - a));
    for (const sx of [1, -1]) {
      // ventanilla de la puerta: arriba, delante (pilar A) y detrás (pilar B)
      tube(Array.from({ length: 30 }, (_, i) => ghPt(cS(0.05, sx), -0.5 + (zB + 0.5) * i / 29)).concat(Array.from({ length: 16 }, (_, i) => ghPt(cS(0.06 + 0.08 * i / 15, sx), zB - 0.05 + (zA - zB) * 0.4 * i / 15))));
      tube(Array.from({ length: 10 }, (_, i) => ghPt(cS(0.05 + 0.89 * i / 9, sx), -0.5)));
      tube(Array.from({ length: 10 }, (_, i) => ghPt(cS(0.05 + 0.89 * i / 9, sx), -0.58)));
      // ventanilla trasera: borde de arriba, borde de abajo que sube y cierre trasero
      tube(Array.from({ length: 16 }, (_, i) => ghPt(cS(0.05, sx), -0.58 - 0.75 * i / 15)));
      tube(Array.from({ length: 16 }, (_, i) => { const z = -0.58 - 0.75 * i / 15; return ghPt(cS(sQ(z), sx), z); }));
      tube(Array.from({ length: 8 }, (_, i) => ghPt(cS(0.05 + (sQ(-1.33) - 0.05) * i / 7, sx), -1.33)));
      // pilar A: borde del parabrisas
      tube(Array.from({ length: 24 }, (_, i) => ghPt(sx * a * 0.9, zA - 0.05 + (zB - zA + 0.05) * i / 23)), 0.006);
    }
    tube(Array.from({ length: 30 }, (_, i) => ghPt(-a * 0.9 + 1.8 * a * i / 29, zB)), 0.006);
    // luneta del portón: marco
    const hpt = (u, v) => ghPt(u * a * 0.86, -1.585 + (zD + 0.05 + 1.585) * v);
    tube([...Array.from({ length: 20 }, (_, i) => hpt(-1 + 2 * i / 19, 0)), ...Array.from({ length: 10 }, (_, i) => hpt(1, (i + 1) / 10)), ...Array.from({ length: 19 }, (_, i) => hpt(1 - 2 * (i + 1) / 19, 1)), ...Array.from({ length: 10 }, (_, i) => hpt(-1, 1 - (i + 1) / 10))], 0.008);
    // limpiaparabrisas trasero
    { const p0 = ghPt(0, zD + 0.08); const arm = add(new THREE.BoxGeometry(0.42, 0.012, 0.018), mat.trim, p0.x + 0.18, p0.y + 0.012, p0.z, false); arm.rotation.z = -0.12; arm.rotation.x = 0.9; }
    // antena de aleta en el techo
    { const p0 = ghPt(0, -1.32); const fin = add(new THREE.CylinderGeometry(0.004, 0.03, 0.06, 4, 1).scale(1, 1, 2.6), roofMat, p0.x, p0.y + 0.022, p0.z, false); fin.rotation.x = -0.25; }
  }

  // ---------- Interior ----------
  const F = FLOOR, T = 0.95;
  add(new THREE.BoxGeometry(1.44, 0.012, 2.55), mat.alc, 0, F + 0.008, -0.48, false);
  for (const sx of [1, -1]) {
    add(new THREE.BoxGeometry(0.02, T - F, 2.55), mat.trim, sx * 0.715, (T + F) / 2, -0.48, false); // paneles laterales
    add(new THREE.BoxGeometry(0.07, 0.04, 0.55), mat.seat, sx * 0.68, F + 0.42, 0.0, false);    // reposabrazos de puerta
  }
  add(new THREE.BoxGeometry(1.42, 0.24, 0.36), mat.trim, 0, 0.9, 0.62, false); // salpicadero
  add(new THREE.BoxGeometry(1.42, 0.08, 0.12), mat.inner, 0, 0.8, 0.42, false); // moldura
  add(new THREE.BoxGeometry(0.32, 0.06, 0.16), mat.trim, 0.38, 1.04, 0.52, false).rotation.x = 0.3; // visera del cuadro
  { const scr = add(new THREE.BoxGeometry(0.26, 0.15, 0.015), new THREE.MeshStandardMaterial({ color: '#0a1220', emissive: '#2a5a9a', emissiveIntensity: 0.35, roughness: 0.2 }), 0, 1.09, 0.47, false); scr.rotation.x = -0.25; }
  for (const dx of [-0.07, 0.07]) { const dial = add(new THREE.CircleGeometry(0.045, 18), new THREE.MeshStandardMaterial({ color: '#e8e8e8', emissive: '#9fd0ff', emissiveIntensity: 0.25 }), 0.38 + dx, 0.99, 0.439, false); dial.rotation.y = Math.PI; }
  add(new THREE.BoxGeometry(0.2, 0.26, 0.85), mat.trim, 0, F + 0.13, 0.1, false); // consola central
  { const lv = add(new THREE.CylinderGeometry(0.008, 0.008, 0.14, 6), mat.chrome, 0, F + 0.33, 0.28, false); lv.rotation.x = 0.2; add(new THREE.SphereGeometry(0.026, 10, 8), mat.chrome, 0, F + 0.4, 0.293, false); }
  {
    const st = new THREE.Group(); st.position.set(0.38, 0.94, 0.3); st.rotation.x = 0.38; g.add(st);
    const leather = new THREE.MeshStandardMaterial({ color: '#18191c', roughness: 0.7 });
    st.add(new THREE.Mesh(new THREE.TorusGeometry(0.175, 0.019, 10, 36), leather));
    const flat = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.03, 0.04), leather); flat.position.y = -0.165; st.add(flat); // base plana
    const hubM = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.065, 0.045, 20).rotateX(Math.PI / 2), leather); hubM.position.z = 0.012; st.add(hubM);
    const mark = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.03, 0.006), new THREE.MeshStandardMaterial({ color: '#e8e8e8' })); mark.position.set(0, 0.177, -0.01); st.add(mark); // marca de centrado
    for (const an of [Math.PI, 0, -Math.PI / 2]) { const sp = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.03, 0.014), mat.rim); sp.position.set(Math.cos(an) * 0.11, Math.sin(an) * 0.11, 0.006); sp.rotation.z = an; st.add(sp); }
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.036, 0.24, 10).rotateX(Math.PI / 2), leather); col.position.z = 0.13; st.add(col);
  }
  for (const sx of [1, -1]) {
    // baquet delantero: base, banqueta con laterales y respaldo de una pieza con hueco para el arnés
    add(new THREE.BoxGeometry(0.36, 0.14, 0.4), mat.trim, sx * 0.38, F + 0.08, -0.12);
    add(new THREE.BoxGeometry(0.5, 0.09, 0.5), mat.seat, sx * 0.38, F + 0.19, -0.14);
    for (const ex of [-0.21, 0.21]) add(new THREE.BoxGeometry(0.08, 0.07, 0.46), mat.seat, sx * 0.38 + ex, F + 0.26, -0.14, false);
    const bk = new THREE.Group(); bk.position.set(sx * 0.38, F + 0.2, -0.4); bk.rotation.x = -0.22; g.add(bk);
    const bb = (w, h, d, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat.seat); m.position.set(x, y, z); m.castShadow = true; bk.add(m); };
    bb(0.46, 0.6, 0.1, 0, 0.3, 0);
    bb(0.26, 0.2, 0.09, 0, 0.71, 0);
    for (const ex of [-0.21, 0.21]) bb(0.08, 0.5, 0.16, ex, 0.3, 0.03);
    for (const ex of [-0.07, 0.07]) { const slot = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.08, 0.11), mat.trim); slot.position.set(ex, 0.58, 0); bk.add(slot); }
  }
  // asiento trasero, reposacabezas y bandeja
  add(new THREE.BoxGeometry(1.18, 0.12, 0.45), mat.seat, 0, F + 0.2, -0.98);
  { const rb = new THREE.Group(); rb.position.set(0, F + 0.24, -1.22); rb.rotation.x = -0.3; g.add(rb);
    const m = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.5, 0.1), mat.seat); m.position.y = 0.25; m.castShadow = true; rb.add(m);
    for (const ex of [-0.36, 0.36]) { const hr = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.13, 0.08), mat.seat); hr.position.set(ex, 0.58, 0); rb.add(hr); } }
  add(new THREE.BoxGeometry(1.3, 0.02, 0.32), mat.inner, 0, 1.0, -1.62, false);

  // ---------- Retrovisores en la puerta, con intermitente LED ----------
  const amberLed = new THREE.MeshStandardMaterial({ color: '#ffb040', emissive: '#ff9a10', emissiveIntensity: 1.6 });
  for (const sx of [1, -1]) {
    const c = ghPt(sx, 0.68);
    const mp = new THREE.Vector3(c.x + sx * 0.06, c.y + 0.07, c.z - 0.03);
    const arm = add(new THREE.CapsuleGeometry(0.018, c.distanceTo(mp), 4, 8), mat.gloss, (c.x + mp.x) / 2, (c.y + mp.y) / 2, (c.z + mp.z) / 2, false);
    arm.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), mp.clone().sub(c).normalize());
    add(new THREE.BoxGeometry(0.035, 0.03, 0.1), mat.gloss, c.x + sx * 0.004, c.y + 0.01, c.z, false); // pie
    const mg = new THREE.Group(); mg.position.copy(mp).add(new THREE.Vector3(sx * 0.1, 0.01, 0)); mg.rotation.y = sx * 0.1; g.add(mg);
    const shell = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 16, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(Math.PI / 2), roofMat);
    shell.scale.set(0.12, 0.07, 0.09); shell.castShadow = true; mg.add(shell);
    const glass = new THREE.Mesh(new THREE.CircleGeometry(1, 28), mat.chrome); glass.scale.set(0.112, 0.063, 1); glass.rotation.y = Math.PI; glass.position.z = 0.002; mg.add(glass);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1, 0.07, 6, 28), mat.trim); ring.scale.set(0.117, 0.067, 0.08); mg.add(ring);
    const led = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.007, 0.012), amberLed); led.position.set(sx * 0.055, -0.052, 0.035); led.rotation.z = sx * 0.35; mg.add(led);
  }

  // ---------- Piezas pegadas a la carrocería (rayos) ----------
  const surf = (fn, lift, m, flip, N = 12, M2 = 14) => {
    const pos = [], idx = [];
    let last = { p: new THREE.Vector3(), n: new THREE.Vector3(0, 1, 0) };
    for (let j = 0; j <= M2; j++) for (let i = 0; i <= N; i++) {
      const r = fn(i / N, j / M2), h = hit(r.o, r.d) || last; last = h;
      pos.push(h.p.x + h.n.x * lift, h.p.y + h.n.y * lift, h.p.z + h.n.z * lift);
    }
    for (let j = 0; j < M2; j++) for (let i = 0; i < N; i++) {
      const a0 = j * (N + 1) + i, b0 = a0 + 1, c0 = a0 + N + 1, d0 = c0 + 1;
      if (flip) idx.push(a0, b0, c0, b0, d0, c0); else idx.push(a0, c0, b0, b0, c0, d0);
    }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals();
    const o = new THREE.Mesh(geo, m); g.add(o); return o;
  };
  const line = (fn, lift, r, m, n = 40) => {
    const pts = [];
    for (let i = 0; i <= n; i++) { const q = fn(i / n), h = hit(q.o, q.d); if (h) pts.push(h.p.clone().addScaledVector(h.n, lift)); }
    if (pts.length > 2) g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), n * 2, r, 6), m));
  };
  const off = (f) => ({ polygonOffset: true, polygonOffsetFactor: f, polygonOffsetUnits: f, side: THREE.DoubleSide });
  const housing = new THREE.MeshStandardMaterial({ color: '#0a0b0d', metalness: 0.7, roughness: 0.2, ...off(-2) });
  const chromeL = new THREE.MeshStandardMaterial({ color: '#c9ced4', metalness: 1, roughness: 0.15, ...off(-4) });
  const clear = new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0, transparent: true, opacity: 0.18, clearcoat: 1, ...off(-10) });
  const led = new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#eaf4ff', emissiveIntensity: 2.4 });
  const proj = new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#fff6e0', emissiveIntensity: 1.6 });
  const gap = new THREE.MeshStandardMaterial({ color: '#050506', roughness: 0.9 });

  // Juntas de puerta, capó y portón (rendijas oscuras sobre la chapa)
  for (const sx of [1, -1]) {
    const sd = side(sx);
    line((t) => ({ o: new THREE.Vector3(sx * 3, 0.27 + t * 0.68, 0.89 - t * 0.04), d: sd }), 0, 0.0035, gap, 24);   // delantera de la puerta
    line((t) => ({ o: new THREE.Vector3(sx * 3, 0.27 + t * 0.66, -0.52 + t * 0.03), d: sd }), 0, 0.0035, gap, 24); // trasera de la puerta
    line((t) => ({ o: new THREE.Vector3(sx * 3, 0.27, 0.89 - t * 1.41), d: sd }), 0, 0.0035, gap, 30);             // bajo de la puerta
    line((t) => ({ o: new THREE.Vector3(sx * 0.74, 3, 1.84 - t * 0.98), d: down }), 0, 0.0035, gap, 30);          // lateral del capó
    // maneta enrasada
    const h = hit(new THREE.Vector3(sx * 3, 0.85, -0.36), sd);
    if (h) { const hd = add(new THREE.BoxGeometry(0.02, 0.028, 0.16), mat.gloss, h.p.x + sx * 0.004, h.p.y, h.p.z, false); hd.lookAt(hd.position.clone().add(h.n)); hd.rotateY(Math.PI / 2); }
    // faldón lateral negro
    surf((u, v) => ({ o: new THREE.Vector3(sx * 3, 0.17 + v * 0.1, 0.86 - u * 1.72), d: sd }), 0.004, new THREE.MeshStandardMaterial({ color: '#111214', roughness: 0.6, ...off(-2) }), sx > 0, 24, 3);
  }
  line((t) => ({ o: new THREE.Vector3(-0.74 + t * 1.48, 3, 1.84 + 0.06 * Math.sin(Math.PI * t)), d: down }), 0, 0.0035, gap, 30); // frontal del capó
  // tapa del depósito (lado derecho)
  { const h0 = hit(new THREE.Vector3(-3, 0.78, -1.5), side(-1)); if (h0) { const ring = add(new THREE.TorusGeometry(0.075, 0.003, 6, 32), gap, h0.p.x - 0.001, h0.p.y, h0.p.z, false); ring.lookAt(ring.position.clone().add(h0.n)); } }

  // Faros: forma de cuña afilada hacia fuera, carcasa negra, dos módulos LED, ceja de luz diurna en L e intermitente ámbar
  for (const sx of [1, -1]) {
    const fpt = (u, v, inset = 0) => {
      const yb = 0.7 + 0.04 * u * u + inset, yt = 0.783 + 0.03 * u - inset;
      const x = 0.36 + u * 0.44;
      return { o: new THREE.Vector3(sx * x, yb + (yt - yb) * v, 3), d: back };
    };
    surf((u, v) => fpt(u, v), 0.003, housing, sx < 0, 16, 6);
    surf((u, v) => fpt(0.04 + u * 0.92, v, 0.01), 0.005, chromeL, sx < 0, 14, 4);
    // ceja LED: borde de arriba y bajada por el lado interior
    line((t) => fpt(0.04 + t * 0.92, 0.85, 0.0), 0.009, 0.0065, led);
    line((t) => fpt(0.05, 0.85 - t * 0.7), 0.009, 0.0065, led, 8);
    for (const [u, r] of [[0.3, 0.026], [0.55, 0.026]]) {
      const h = hit(fpt(u, 0.4).o, back); if (!h) continue;
      const pr = new THREE.Group(); pr.position.copy(h.p).addScaledVector(h.n, 0.007); pr.lookAt(pr.position.clone().add(h.n)); g.add(pr);
      const box = new THREE.Mesh(new THREE.BoxGeometry(r * 2.4, r * 1.6, 0.01), chromeL); pr.add(box);
      const inner = new THREE.Mesh(new THREE.PlaneGeometry(r * 2, r * 1.2), proj); inner.position.z = 0.006; pr.add(inner);
    }
    surf((u, v) => fpt(0.78 + u * 0.18, 0.12 + v * 0.35, 0.005), 0.007, new THREE.MeshStandardMaterial({ color: '#7a4500', emissive: '#ff9a10', emissiveIntensity: 0.8, ...off(-6) }), sx < 0, 4, 2);
    surf((u, v) => fpt(u, v), 0.012, clear, sx < 0, 16, 6);
  }
  // rejilla superior fina entre los faros
  surf((u, v) => ({ o: new THREE.Vector3(-0.36 + u * 0.72, 0.71 + v * 0.055, 3), d: back }), 0.004, mat.gloss, false, 16, 4);

  // Paragolpes delantero: boca grande trapezoidal con panal, tomas laterales con antiniebla y labio
  const frontZ = (x, y) => { const h = hit(new THREE.Vector3(x, y, 3), back); return h ? h.p.z : 2.1; };
  {
    const gy0 = 0.23, gy1 = 0.5, wT = 0.5, wB = 0.6, gz = frontZ(0, 0.36) + 0.01;
    const gp = (u, v) => { const y = gy0 + (gy1 - gy0) * v, ww = wB + (wT - wB) * v; return { o: new THREE.Vector3((u * 2 - 1) * ww, y, 3), d: back }; };
    surf(gp, 0.004, new THREE.MeshBasicMaterial({ color: '#030303', ...off(-3) }), false, 20, 6); // fondo negro de la boca
    const fr = [[0, 0], [0.5, 0], [1, 0], [1, 1], [0.5, 1], [0, 1], [0, 0]].map(([u, v]) => { const r = gp(u, v), h = hit(r.o, back); return h.p.clone().addScaledVector(h.n, 0.012); });
    add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(fr, false, 'catmullrom', 0), 80, 0.014, 6), mat.gloss, 0, 0, 0, false);
    const hr = 0.022, cell = new THREE.CylinderGeometry(hr, hr, 0.025, 6, 1, true).rotateX(Math.PI / 2), cells = [];
    for (let row = 0; row < 8; row++) {
      const y = gy0 + 0.02 + row * hr * 1.5, ww = wB + (wT - wB) * (y - gy0) / (gy1 - gy0) - 0.025, offx = row % 2 ? hr * 0.87 : 0;
      if (y > gy1 - 0.015) break;
      for (let x = -ww + offx; x < ww; x += hr * 1.74) cells.push([x, y]);
    }
    const m4 = new THREE.Matrix4();
    add(mergeGeometries(cells.map(([x, y]) => cell.clone().applyMatrix4(m4.makeRotationZ(Math.PI / 6).setPosition(x, y, frontZ(x, y) + 0.01)))), new THREE.MeshStandardMaterial({ color: '#1e1f23', metalness: 0.6, roughness: 0.35, side: THREE.DoubleSide }), 0, 0, 0, false);
    // matrícula sobre la boca
    for (const sx of [1, -1]) {
      // toma lateral: hueco negro inclinado con faro antiniebla redondo
      const ip = (u, v) => ({ o: new THREE.Vector3(sx * (0.64 + u * 0.16 - v * 0.05), 0.24 + v * 0.2, 3), d: back });
      surf(ip, 0.004, new THREE.MeshStandardMaterial({ color: '#060607', roughness: 0.8, ...off(-3) }), sx < 0, 6, 6);
      line((t) => ip(t < 0.5 ? 0 : 1, t < 0.5 ? t * 2 : 2 - t * 2), 0.006, 0.008, mat.gloss, 12);
      const h = hit(ip(0.5, 0.35).o, back);
      if (h) { const fog = new THREE.Group(); fog.position.copy(h.p).addScaledVector(h.n, 0.008); fog.lookAt(fog.position.clone().add(h.n)); g.add(fog);
        fog.add(new THREE.Mesh(new THREE.TorusGeometry(0.032, 0.006, 6, 20), chromeL));
        const fl = new THREE.Mesh(new THREE.CircleGeometry(0.03, 20), proj); fl.position.z = -0.002; fog.add(fl); }
    }
    // labio delantero con alas
    const lip = add(new THREE.BoxGeometry(1.5, 0.022, 0.14), new THREE.MeshStandardMaterial({ color: '#0d0e10', metalness: 0.3, roughness: 0.4 }), 0, 0.17, frontZ(0, 0.2) - 0.02, false); lip.rotation.x = -0.06;
  }
  add(new THREE.BoxGeometry(0.52, 0.11, 0.01), new THREE.MeshStandardMaterial({ color: '#f4f4f4' }), 0, 0.58, frontZ(0, 0.58) + 0.006, false).rotation.x = -0.05;

  // ---------- Trasera ----------
  // pilotos en boomerang: brazo vertical en el borde exterior de la trasera y brazo horizontal hacia dentro,
  // unidos por una banda negra brillante que cruza el portón (sin envolver la esquina)
  const smoke = new THREE.MeshStandardMaterial({ color: '#140203', metalness: 0.2, roughness: 0.1, ...off(-2) });
  const redLed = new THREE.MeshStandardMaterial({ color: '#ff2a2a', emissive: '#ff1010', emissiveIntensity: 2.4 });
  const backD = new THREE.Vector3(0, 0, 1);
  const rr = (x, y) => ({ o: new THREE.Vector3(x, y, -3), d: backD });
  for (const sx of [1, -1]) {
    // brazo vertical (x 0.7–0.81, y 0.6–0.92) y brazo horizontal (x 0.44–0.81, y 0.84–0.92)
    const vArm = (u, v, i = 0) => rr(sx * (0.7 + i + u * (0.11 - 2 * i)), 0.6 + i + v * (0.32 - 2 * i));
    const hArm = (u, v, i = 0) => rr(sx * (0.44 + i + u * (0.3 - i)), 0.84 + i + v * (0.08 - 2 * i));
    for (const fn of [vArm, hArm]) {
      surf((u, v) => fn(u, v), 0.003, smoke, sx > 0, 10, 8);
      surf((u, v) => fn(u, v, 0.012), 0.005, tailMat, sx > 0, 8, 6); // se ilumina al frenar (car.js)
      surf((u, v) => fn(u, v), 0.01, clear, sx > 0, 10, 8);
    }
    // filete LED que recorre el boomerang por dentro
    line((t) => t < 0.45 ? rr(sx * 0.745, 0.63 + (t / 0.45) * 0.25) : rr(sx * (0.745 - ((t - 0.45) / 0.55) * 0.285), 0.88), 0.009, 0.0065, redLed, 40);
    // tres puntos LED verticales en el brazo bajo (intermitente secuencial)
    for (const y of [0.64, 0.68, 0.72]) surf((u, v) => rr(sx * (0.775 + u * 0.02), y + v * 0.022), 0.008, new THREE.MeshStandardMaterial({ color: '#ffb040', emissive: '#ff9a10', emissiveIntensity: 0.9, ...off(-6) }), sx > 0, 2, 2);
  }
  // banda negra que une los pilotos por encima de la matrícula
  surf((u, v) => rr(-0.44 + u * 0.88, 0.855 + v * 0.05), 0.003, new THREE.MeshStandardMaterial({ color: '#08090a', metalness: 0.6, roughness: 0.12, ...off(-2) }), false, 20, 3);
  // junta del portón: baja por los lados junto a los pilotos y cierra por encima del paragolpes
  line((t) => rr(-0.66 + t * 1.32, 0.52), 0, 0.0035, gap, 30);
  for (const sx of [1, -1]) line((t) => rr(sx * (0.66 + 0.02 * t), 0.52 + t * 0.06), 0, 0.0035, gap, 6);
  const rearZ = (x, y) => { const h = hit(new THREE.Vector3(x, y, -3), backD); return h ? h.p.z : -2.0; };
  // hueco de matrícula en el portón, con marco negro
  surf((u, v) => rr(-0.3 + u * 0.6, 0.6 + v * 0.17), 0.004, new THREE.MeshStandardMaterial({ color: '#101113', roughness: 0.6, ...off(-2) }), false, 8, 4);
  add(new THREE.BoxGeometry(0.52, 0.11, 0.01), new THREE.MeshStandardMaterial({ color: '#f4f4f4' }), 0, 0.685, rearZ(0, 0.685) - 0.008, false);
  // alerón de techo con derivas laterales y tercera luz de freno
  {
    const spoM = new THREE.MeshStandardMaterial({ color: '#0d0e10', metalness: 0.3, roughness: 0.45, envMapIntensity: 0.25 });
    const p0 = ghPt(0, -1.53), sp = new THREE.Group(); sp.position.set(0, p0.y + 0.01, -1.53); g.add(sp);
    const blade = new THREE.Shape(); blade.moveTo(0, 0); blade.lineTo(-0.2, 0.045); blade.lineTo(-0.24, 0.062); blade.lineTo(-0.23, 0.035); blade.lineTo(0, -0.035); blade.closePath();
    const bg = new THREE.ExtrudeGeometry(blade, { depth: 1.08, bevelEnabled: true, bevelThickness: 0.01, bevelSize: 0.008, bevelSegments: 2 }); bg.translate(0, 0, -0.54); bg.rotateY(-Math.PI / 2);
    const bl = new THREE.Mesh(bg, spoM); bl.castShadow = true; sp.add(bl);
    for (const sx of [1, -1]) {
      const fin = new THREE.Shape(); fin.moveTo(0, -0.01); fin.lineTo(-0.24, 0.075); fin.lineTo(-0.25, -0.03); fin.lineTo(-0.12, -0.07); fin.closePath();
      const fg = new THREE.ExtrudeGeometry(fin, { depth: 0.025, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.006, bevelSegments: 1 }); fg.rotateY(-Math.PI / 2);
      const f = new THREE.Mesh(fg, spoM); f.position.x = sx * 0.53 + 0.0125; f.castShadow = true; sp.add(f);
    }
    const bl3 = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.012, 0.012), new THREE.MeshStandardMaterial({ color: '#ff2a2a', emissive: '#ff1010', emissiveIntensity: 1.8 })); bl3.position.set(0, 0.048, -0.243); sp.add(bl3);
  }
  // paragolpes trasero: inserto negro, rejilla a la derecha, antiniebla y marcha atrás verticales y un solo escape a la izquierda
  {
    const dm = new THREE.MeshStandardMaterial({ color: '#141518', metalness: 0.3, roughness: 0.55 });
    const zr = rearZ(0, 0.3);
    surf((u, v) => rr(-0.8 + u * 1.6, 0.17 + v * 0.17), 0.004, new THREE.MeshStandardMaterial({ color: '#111214', roughness: 0.5, ...off(-3) }), false, 24, 4);
    // labio inferior liso con un borde fino en color plata
    add(new THREE.BoxGeometry(1.5, 0.03, 0.2), dm, 0, 0.14, zr + 0.09, false);
    add(new THREE.BoxGeometry(1.1, 0.008, 0.012), new THREE.MeshStandardMaterial({ color: '#b9bec4', metalness: 1, roughness: 0.25 }), 0, 0.157, zr - 0.006, false);
    // rejilla de panal en el lado derecho, donde no hay escape
    {
      const hr = 0.016, cell = new THREE.CylinderGeometry(hr, hr, 0.02, 6, 1, true).rotateX(Math.PI / 2), cells = [];
      for (let row = 0; row < 4; row++) for (let x = -0.62 + (row % 2) * hr * 0.87; x < -0.36; x += hr * 1.74) cells.push([x, 0.2 + row * hr * 1.5]);
      surf((u, v) => rr(-0.64 + u * 0.3, 0.185 + v * 0.11), 0.006, new THREE.MeshBasicMaterial({ color: '#030303', ...off(-5) }), false, 8, 3);
      const m4 = new THREE.Matrix4();
      add(mergeGeometries(cells.map(([x, y]) => cell.clone().applyMatrix4(m4.makeRotationZ(Math.PI / 6).setPosition(x, y, rearZ(x, y) - 0.01)))), new THREE.MeshStandardMaterial({ color: '#2a2c30', metalness: 0.6, roughness: 0.35, side: THREE.DoubleSide }), 0, 0, 0, false);
    }
    // antiniebla (izquierda) y marcha atrás (derecha): barras verticales en las esquinas del paragolpes
    for (const [sx, m] of [[1, new THREE.MeshStandardMaterial({ color: '#5a0000', emissive: '#ff1a1a', emissiveIntensity: 0.7, ...off(-6) })], [-1, revMat]])
      surf((u, v) => rr(sx * (0.73 + u * 0.025), 0.2 + v * 0.11), 0.008, m, sx > 0, 2, 4);
    {
      const sx = 1;
      const ex = new THREE.Group(); ex.position.set(sx * 0.5, 0.245, zr + 0.012); g.add(ex);
      exhausts.push({ pos: new THREE.Vector3(sx * 0.5, 0.245, zr - 0.05), dir: new THREE.Vector3(0, 0, -1) });
      const steel = new THREE.MeshStandardMaterial({ color: '#d9dde1', metalness: 1, roughness: 0.18 });
      const heat = new THREE.MeshStandardMaterial({ color: '#8a6a4a', metalness: 1, roughness: 0.3, side: THREE.DoubleSide });
      const soot = new THREE.MeshStandardMaterial({ color: '#1a1a1a', metalness: 0.4, roughness: 0.85, side: THREE.DoubleSide });
      const cyl = (r1, r2, l, m, z) => { const c = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, l, 32, 1, true).rotateX(Math.PI / 2), m); c.position.z = z; ex.add(c); return c; };
      cyl(0.047, 0.05, 0.15, steel, 0.03);
      {
        const ig = new THREE.CylinderGeometry(0.036, 0.041, 0.16, 32, 8, true).rotateX(Math.PI / 2);
        const pa = ig.attributes.position, col = [];
        for (let i = 0; i < pa.count; i++) { const t = THREE.MathUtils.clamp((0.08 - pa.getZ(i)) / 0.16, 0, 1); const c = 0.22 * Math.pow(1 - t, 2.2); col.push(c, c * 0.95, c * 0.9); }
        ig.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
        const inner = new THREE.Mesh(ig, new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0, roughness: 1, envMapIntensity: 0.05, side: THREE.DoubleSide }));
        inner.position.z = 0.02; ex.add(inner);
      }
      cyl(0.0415, 0.0415, 0.012, heat, -0.034);
      const lip = new THREE.Mesh(new THREE.TorusGeometry(0.0455, 0.0045, 8, 32), steel); lip.position.z = -0.045; ex.add(lip);
      const dc = document.createElement('canvas'); dc.width = dc.height = 128;
      const dx = dc.getContext('2d'), gr = dx.createRadialGradient(64, 64, 4, 64, 64, 64);
      gr.addColorStop(0, '#000'); gr.addColorStop(0.55, '#020202'); gr.addColorStop(0.82, '#151515'); gr.addColorStop(1, '#3a3836');
      dx.fillStyle = gr; dx.fillRect(0, 0, 128, 128);
      const dt = new THREE.CanvasTexture(dc); dt.colorSpace = THREE.SRGBColorSpace;
      const deep = new THREE.Mesh(new THREE.CircleGeometry(0.041, 32), new THREE.MeshBasicMaterial({ map: dt })); deep.position.z = -0.015; deep.rotation.y = Math.PI; ex.add(deep);
      const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.12, 14, 1, true).rotateX(Math.PI / 2), soot); pipe.position.z = 0.18; ex.add(pipe);
      const bez = new THREE.Mesh(new THREE.TorusGeometry(0.062, 0.012, 8, 32), new THREE.MeshStandardMaterial({ color: '#0c0c0d', roughness: 0.5 })); bez.position.z = 0.035; ex.add(bez);
    }
  }

  // pasos de rueda oscuros por dentro
  for (const z of [AF, AR]) add(new THREE.CylinderGeometry(AREAD - 0.01, AREAD - 0.01, L.W - 0.12, 28, 1, true, -0.41, Math.PI + 0.82).rotateZ(Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#0b0b0c', roughness: 1, side: THREE.DoubleSide }), 0, AY, z, false);
  return g;
}


// Plantilla construida una vez (los rayos de las luces cuestan); cada coche la clona con su pintura
let tpl = null;
export function buildBrio(carPaint) {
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
export const brioWheel = wheel;
export const BRIO = { R: L.R, track: L.track, AF, AR };
