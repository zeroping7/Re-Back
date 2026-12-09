import * as THREE from 'three';
import { mergeGeometries, toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
// Utilidades de geometría para los modelos de coche.
// suaviza un perfil poligonal (Chaikin): esquinas redondeadas como una carrocería real
function chaikin(pts, it = 2) {
  for (let k = 0; k < it; k++) {
    const out = [];
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i], b = pts[(i + 1) % pts.length];
      out.push([a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25], [a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]);
    }
    pts = out;
  }
  return pts;
}
export const smooth = (geo, ang = 0.7) => toCreasedNormals(geo, ang);

export function extrudeProfile(points, width, bt, bs) {
  points = chaikin(points);
  const sh = new THREE.Shape();
  sh.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i++) sh.lineTo(points[i][0], points[i][1]);
  sh.closePath();
  const geo = new THREE.ExtrudeGeometry(sh, { depth: width, bevelEnabled: true, bevelThickness: bt, bevelSize: bs, bevelSegments: 4, curveSegments: 4 });
  geo.translate(0, 0, -width / 2);
  geo.rotateY(-Math.PI / 2);
  return geo;
}

export function shape(geo, fn) {
  const p = geo.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); fn(v); p.setXYZ(i, v.x, v.y, v.z); }
  geo.computeVertexNormals();
}

export function planarUV(geo, halfLen, halfW) {
  const p = geo.attributes.position;
  const uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    uv[i * 2] = (p.getZ(i) + halfLen) / (halfLen * 2);
    uv[i * 2 + 1] = (p.getX(i) + halfW) / (halfW * 2);
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
}

export function mergeStatic(g, dynamic) {
  g.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(g.matrixWorld).invert();
  const byMat = new Map();
  const victims = [];
  g.traverse((o) => {
    if (!o.isMesh || Array.isArray(o.material)) return;
    let p = o;
    while (p && p !== g) { if (dynamic.has(p)) return; p = p.parent; }
    const geo = (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone());
    geo.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld));
    const keepUV = !!o.material.map;
    for (const k of Object.keys(geo.attributes)) if (!['position', 'normal', 'uv'].includes(k)) geo.deleteAttribute(k);
    if (!keepUV) geo.deleteAttribute('uv');
    else if (!geo.attributes.uv) geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(geo.attributes.position.count * 2), 2));
    if (!byMat.has(o.material)) byMat.set(o.material, { geos: [], shadow: false });
    const e = byMat.get(o.material);
    e.geos.push(geo); e.shadow ||= o.castShadow;
    victims.push(o);
  });
  for (const o of victims) o.parent.remove(o);
  const out = [];
  for (const [m, e] of byMat) {
    const merged = mergeGeometries(e.geos);
    if (!merged) continue;
    const mesh = new THREE.Mesh(merged, m);
    mesh.castShadow = e.shadow; mesh.receiveShadow = true;
    g.add(mesh);
    out.push(mesh);
  }
  return out;
}

export function flipWinding(geo) {
  for (const name of Object.keys(geo.attributes)) {
    const a = geo.attributes[name], n = a.itemSize;
    for (let i = 0; i < a.count; i += 3) {
      for (let k = 0; k < n; k++) {
        const t = a.array[(i + 1) * n + k];
        a.array[(i + 1) * n + k] = a.array[(i + 2) * n + k];
        a.array[(i + 2) * n + k] = t;
      }
    }
  }
  geo.computeVertexNormals();
}
