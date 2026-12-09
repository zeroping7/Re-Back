import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { flipWinding } from './geo.js';
// Ruedas, neumáticos, llantas y amortiguadores de los coches RC.
const wheelCache = new Map();
export function wheelGeometry(R, side, slick = false, rimColor = '#eeeeee', spokes) {
  const k = R + ':' + side + ':' + slick + ':' + rimColor + ':' + spokes;
  if (wheelCache.has(k)) return wheelCache.get(k);
  const paint = (geo, hex) => {
    const c = new THREE.Color(hex), n = geo.attributes.position.count, a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
    geo.setAttribute('color', new THREE.BufferAttribute(a, 3));
    return geo;
  };
  const tire = paint(makeTire(R, slick), '#161616');
  const rimG = makeRim(R, spokes || (slick ? 10 : 6));
  if (side < 0) { rimG.scale(-1, 1, 1); flipWinding(rimG); }
  const rim = paint(rimG, rimColor);
  const nut = new THREE.CylinderGeometry(0.04, 0.04, 0.05, 6).rotateZ(Math.PI / 2).translate(side * 0.14, 0, 0).toNonIndexed();
  nut.deleteAttribute('uv');
  paint(nut, '#9e9e9e');
  const geo = mergeGeometries([tire, rim, nut]);
  wheelCache.set(k, geo);
  return geo;
}

// Neumático de tacos: perfil torneado + tacos en dos filas alternas
function makeTire(R, slick = false) {
  const r0 = R - 0.025;
  const k = R / 0.37; // el talón y el flanco se escalan con la rueda (antes eran fijos y sobresalían del taco en ruedas pequeñas)
  const prof = [[0.2 * k, -0.15], [0.29 * k, -0.155], [r0 - 0.015, -0.135], [r0, -0.1], [r0, 0.1], [r0 - 0.015, 0.135], [0.29 * k, 0.155], [0.2 * k, 0.15]]
    .map(([x, y]) => new THREE.Vector2(x, y));
  const base = new THREE.LatheGeometry(prof, 28);
  base.rotateZ(Math.PI / 2);
  const parts = [base.toNonIndexed()];
  const n = 16;
  for (let row = 0; row < (slick ? 0 : 2); row++) {
    for (let i = 0; i < n; i++) {
      const ang = ((i + row * 0.5) / n) * Math.PI * 2;
      const k = new THREE.BoxGeometry(0.1, 0.035, 0.075);
      k.translate(row ? -0.06 : 0.06, r0 + 0.012, 0);
      k.rotateX(ang);
      parts.push(k.toNonIndexed());
    }
  }
  for (const p of parts) { p.deleteAttribute('uv'); }
  return mergeGeometries(parts);
}

// Llanta de plato con 6 radios (cara exterior hacia +X)
function makeRim(R = 0.37, spokes = 6) {
  const k = R / 0.37;
  const parts = [];
  const dish = new THREE.CylinderGeometry(0.21, 0.21, 0.26, 16, 1, true); dish.rotateZ(Math.PI / 2);
  parts.push(dish);
  const face = new THREE.CylinderGeometry(0.16, 0.16, 0.02, 16); face.rotateZ(Math.PI / 2); face.translate(0.06, 0, 0);
  parts.push(face);
  for (let i = 0; i < spokes; i++) {
    const sp = new THREE.BoxGeometry(0.04, 0.17, spokes > 6 ? 0.026 : 0.045);
    sp.translate(0.11, 0.1, 0);
    sp.rotateX((i / spokes) * Math.PI * 2);
    parts.push(sp);
  }
  const hub = new THREE.CylinderGeometry(0.06, 0.06, 0.05, 8); hub.rotateZ(Math.PI / 2); hub.translate(0.11, 0, 0);
  parts.push(hub);
  const lip = new THREE.TorusGeometry(0.205, 0.014, 6, 18); lip.rotateY(Math.PI / 2); lip.translate(0.12, 0, 0);
  parts.push(lip);
  return mergeGeometries(parts.map((p) => { const q = p.index ? p.toNonIndexed() : p; q.deleteAttribute('uv'); return q; })).scale(1, k, k);
}

// Amortiguador de longitud 1 a lo largo de -Y: cuerpo + muelle helicoidal
export function makeShockUnit() {
  const body = new THREE.CylinderGeometry(0.032, 0.032, 0.5, 10).translate(0, -0.25, 0);
  const cap = new THREE.CylinderGeometry(0.04, 0.04, 0.06, 10).translate(0, -0.03, 0);
  const pts = [];
  const turns = 7;
  for (let i = 0; i <= turns * 12; i++) {
    const t = i / (turns * 12), ang = t * turns * Math.PI * 2;
    pts.push(new THREE.Vector3(Math.cos(ang) * 0.048, -0.12 - t * 0.82, Math.sin(ang) * 0.048));
  }
  const spring = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), turns * 12, 0.009, 4, false);
  const geos = [body, cap].map((p) => p.toNonIndexed());
  const sp = spring.toNonIndexed();
  // grupos de material: 0 = cuerpo (rojo), 1 = muelle (amarillo)
  const merged = mergeGeometries([...geos, sp], false);
  merged.clearGroups();
  const nBody = geos.reduce((s, q) => s + q.attributes.position.count, 0);
  merged.addGroup(0, nBody, 0);
  merged.addGroup(nBody, sp.attributes.position.count, 1);
  merged.userData.multi = true;
  return merged;
}
