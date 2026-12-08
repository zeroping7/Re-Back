// Pack «Calle» (coches realistas): roadster «Viento», diseño propio.
// Se construye a escala real (metros, +Z adelante, +Y arriba, suelo en y = 0) y carModel.js lo escala al tamaño del juego.
// Las ruedas las monta carModel.js (giran y dirigen); aquí solo la carrocería, el interior y las luces.
import * as THREE from 'three';
import { computeBoundsTree, acceleratedRaycast } from 'three-mesh-bvh';
import { toCreasedNormals, mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const L = { wb: 2.4, track: 1.5, R: 0.33, W: 1.74 };
const FLOOR = 0.46;
const AF = 1.2, AR = -1.2, AY = L.R, AREAD = 0.37;
const mat = {
  trim: new THREE.MeshStandardMaterial({ color: '#121316', roughness: 0.55 }),
  inner: new THREE.MeshStandardMaterial({ color: '#1b1c20', roughness: 0.9 }),
  seat: new THREE.MeshStandardMaterial({ color: '#2a2a2e', roughness: 0.85 }),
  glass: new THREE.MeshPhysicalMaterial({ color: '#0d141c', roughness: 0.05, metalness: 0.1, clearcoat: 1, transparent: true, opacity: 0.55 }),
  chrome: new THREE.MeshStandardMaterial({ color: '#dfe3e7', metalness: 1, roughness: 0.18 }),
  head: new THREE.MeshStandardMaterial({ color: '#f4f6f8', emissive: '#fff6d8', emissiveIntensity: 0.9, metalness: 0.4, roughness: 0.15 }),
  lens: new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0, transparent: true, opacity: 0.25, clearcoat: 1 }),
  tail: new THREE.MeshStandardMaterial({ color: '#5a0000', emissive: '#e01010', emissiveIntensity: 0.8, roughness: 0.2 }),
  amber: new THREE.MeshStandardMaterial({ color: '#7a4a00', emissive: '#ff9a10', emissiveIntensity: 0.5 }),
  tire: new THREE.MeshStandardMaterial({ color: '#141414', roughness: 0.95 }),
  rim: new THREE.MeshStandardMaterial({ color: '#c3c8ce', metalness: 0.9, roughness: 0.3 }),
  disc: new THREE.MeshStandardMaterial({ color: '#7d8187', metalness: 0.9, roughness: 0.4 }),
  cal: new THREE.MeshStandardMaterial({ color: '#b71c1c', roughness: 0.4 }),
};
let paint = null; // se pone al construir la plantilla (marcador que luego se cambia por la pintura de cada coche)
let tailMat = null, revMat = null;

function bodyGeo() {
  const s = new THREE.Shape();
  const B = 0.17; // bajos
  s.moveTo(2.0, B);
  const arch = (zc) => { s.lineTo(zc + AREAD, B); s.absarc(zc, AY, AREAD, Math.atan2(B - AY, AREAD), Math.PI - Math.atan2(B - AY, AREAD), false); };
  arch(AF);
  arch(AR);
  s.lineTo(-1.98, B);
  [[-2.04, 0.34], [-2.05, 0.6], [-2.0, 0.76], [-1.85, 0.83], [-1.4, 0.86], [-0.99, 0.87], [-0.95, 0.87], [-0.3, 0.86], [0.28, 0.85], [0.32, 0.85], [0.9, 0.81], [1.45, 0.72], [1.8, 0.6], [2.0, 0.48], [2.07, 0.37], [2.06, 0.25]]
    .forEach(([z, y]) => s.lineTo(z, y));
  s.closePath();
  const bev = 0.11;
  const g = new THREE.ExtrudeGeometry(s, { depth: L.W - 2 * bev, bevelEnabled: true, bevelThickness: bev, bevelSize: 0.05, bevelSegments: 4, curveSegments: 22, steps: 16 });
  g.translate(0, 0, -(L.W - 2 * bev) / 2);
  g.rotateY(-Math.PI / 2); // forma: x→z
  // planta redondeada en los extremos y caída de los costados arriba
  const p = g.attributes.position, half = L.W / 2;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i);
    let y = p.getY(i);
    // hueco del habitáculo: se hunde la parte de arriba entre el salpicadero y el mamparo trasero
    if (y > 0.8 && z > -0.96 && z < 0.29 && Math.abs(x) < half - 0.16) { y = FLOOR; p.setY(i, y); }
    const endF = Math.max(0, (Math.abs(z) - 1.45) / 0.62); // 0..1 hacia las puntas
    const top = THREE.MathUtils.clamp((y - 0.55) / 0.32, 0, 1);
    let k = 1 - 0.13 * endF * endF - 0.07 * top * top;
    // cintura a la altura de las puertas, aletas marcadas sobre las ruedas
    const nearWheel = Math.min(Math.abs(z - AF), Math.abs(z - AR));
    if (nearWheel > 0.55 && Math.abs(z) < 1.3 && y > 0.3 && y < 0.7) k -= 0.025;
    p.setX(i, x * k);
  }
  g.deleteAttribute('uv');
  return toCreasedNormals(g, 0.75);
}

function wheel() {
  // llanta deportiva de 18" con 5 radios dobles finos y cóncavos, aro pulido y neumático de perfil bajo
  const g = new THREE.Group();
  const r = L.R, w = 0.235, RR = 0.245; // radio exterior, ancho, radio de la llanta
  const prof = [new THREE.Vector2(RR - 0.005, -w / 2)];
  for (let i = 0; i <= 12; i++) { const a = -Math.PI / 2 + (i / 12) * Math.PI; prof.push(new THREE.Vector2(r - 0.035 + Math.cos(a) * 0.035, Math.sin(a) * (w / 2))); }
  prof.push(new THREE.Vector2(RR - 0.005, w / 2));
  const tire = new THREE.Mesh(new THREE.LatheGeometry(prof, 48).rotateZ(Math.PI / 2), mat.tire); tire.castShadow = true; g.add(tire);
  const dark = new THREE.MeshStandardMaterial({ color: '#2b2e33', metalness: 0.7, roughness: 0.35 });
  const polish = new THREE.MeshStandardMaterial({ color: '#e6e9ec', metalness: 1, roughness: 0.12 });
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(RR - 0.01, RR - 0.01, w - 0.02, 40, 1, true).rotateZ(Math.PI / 2), dark);
  barrel.material = dark.clone(); barrel.material.side = THREE.DoubleSide; g.add(barrel);
  const lip = new THREE.Mesh(new THREE.TorusGeometry(RR - 0.006, 0.01, 6, 48).rotateY(Math.PI / 2), polish); lip.position.x = w / 2 - 0.01; g.add(lip);
  // radios: más finos hacia fuera y hundidos hacia el centro (cóncavos)
  const spokeGeo = new THREE.BoxGeometry(0.02, RR - 0.06, 0.03, 1, 4, 1);
  { const p = spokeGeo.attributes.position, hy = (RR - 0.06) / 2;
    for (let i = 0; i < p.count; i++) { const t = (p.getY(i) + hy) / (2 * hy); p.setZ(i, p.getZ(i) * (1.25 - 0.55 * t)); p.setX(i, p.getX(i) - 0.035 * (1 - t) * (1 - t)); }
    spokeGeo.translate(0, hy + 0.05, 0); spokeGeo.computeVertexNormals(); }
  for (let i = 0; i < 5; i++) for (const off of [-0.11, 0.11]) {
    const sp = new THREE.Mesh(spokeGeo, mat.rim); sp.position.x = w / 2 - 0.03; sp.rotation.x = (i / 5) * Math.PI * 2 + off; sp.castShadow = true; g.add(sp);
  }
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.068, 0.035, 20).rotateZ(Math.PI / 2), mat.rim); hub.position.x = w / 2 - 0.06; g.add(hub);
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.012, 16).rotateZ(Math.PI / 2), dark); cap.position.x = w / 2 - 0.04; g.add(cap);
  for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2 + Math.PI / 5; const nut = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.02, 6).rotateZ(Math.PI / 2), polish); nut.position.set(w / 2 - 0.045, Math.cos(a) * 0.045, Math.sin(a) * 0.045); g.add(nut); }
  // freno grande: disco perforado y pinza roja de 4 pistones
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.022, 36).rotateZ(Math.PI / 2), mat.disc); disc.position.x = -0.02; g.add(disc);
  const holeM = new THREE.MeshStandardMaterial({ color: '#2a2c30' });
  for (let i = 0; i < 18; i++) { const a = (i / 18) * Math.PI * 2; for (const rr of [0.12, 0.155]) { const h = new THREE.Mesh(new THREE.CircleGeometry(0.007, 6), holeM); h.rotation.y = Math.PI / 2; h.position.set(-0.008, Math.cos(a + rr) * rr, Math.sin(a + rr) * rr); g.add(h); } }
  const cal = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.15, 0.09), mat.cal); cal.position.set(0.005, 0.15, -0.06); cal.rotation.x = 0.35; cal.castShadow = true;
  return { spin: g, fixed: cal };
}

function build(exhausts) {
  const g = new THREE.Group();
  const add = (geo, m, x = 0, y = 0, z = 0, sh = true) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = sh; o.receiveShadow = true; g.add(o); return o; };
  const body = add(bodyGeo(), paint);
  const T = 0.922; // borde superior de las puertas (con el biselado)
  // habitáculo hundido: suelo, paneles de puerta, mamparo trasero y salpicadero
  const F = FLOOR;
  add(new THREE.BoxGeometry(1.3, 0.012, 1.22), mat.inner, 0, F + 0.008, -0.33, false);
  for (const sx of [1, -1]) {
    add(new THREE.BoxGeometry(0.02, T - F - 0.02, 1.22), mat.trim, sx * 0.665, (T + F) / 2 - 0.01, -0.33, false); // panel de puerta
    add(new THREE.BoxGeometry(0.06, 0.04, 0.5), mat.seat, sx * 0.64, F + 0.3, -0.25, false); // reposabrazos
  }
  add(new THREE.BoxGeometry(1.32, T - F - 0.02, 0.02), mat.trim, 0, (T + F) / 2 - 0.01, -0.945, false); // mamparo
  add(new THREE.BoxGeometry(0.16, 0.2, 0.9), mat.trim, 0, F + 0.1, -0.2, false); // túnel central
  const lever = add(new THREE.CylinderGeometry(0.008, 0.008, 0.14, 6), mat.chrome, 0, F + 0.27, -0.12, false); lever.rotation.x = 0.2;
  add(new THREE.SphereGeometry(0.025, 10, 8), mat.trim, 0, F + 0.34, -0.11, false);
  for (const sx of [1, -1]) {
    // asiento: banqueta sobre el suelo y respaldo; asoman respaldo y reposacabezas por encima de la puerta
    add(new THREE.BoxGeometry(0.46, 0.08, 0.46), mat.seat, sx * 0.34, F + 0.05, -0.5);
    const bk = new THREE.Group(); bk.position.set(sx * 0.34, F + 0.04, -0.76); bk.rotation.x = -0.2; g.add(bk);
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.5, 0.1), mat.seat); back.position.y = 0.25; back.castShadow = true; bk.add(back);
    const hr = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.15, 0.09), mat.seat); hr.position.y = 0.6; hr.castShadow = true; bk.add(hr);
    for (const ex of [-0.2, 0.2]) { const w = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.4, 0.14), mat.seat); w.position.set(ex, 0.22, 0.02); bk.add(w); } // laterales
  }
  // salpicadero contra el parabrisas
  const dashB = add(new THREE.BoxGeometry(1.3, 0.24, 0.26), mat.trim, 0, T - 0.12, 0.16, false);
  add(new THREE.BoxGeometry(0.38, 0.07, 0.14), mat.trim, 0.34, T + 0.02, 0.1, false).rotation.x = 0.35; // visera del cuadro
  for (const dx of [-0.08, 0.08]) { const dial = add(new THREE.CircleGeometry(0.05, 18), new THREE.MeshStandardMaterial({ color: '#e8e8e8', emissive: '#9fd0ff', emissiveIntensity: 0.25 }), 0.34 + dx, T - 0.04, 0.025, false); dial.rotation.y = Math.PI; }
  // volante delante del asiento del conductor: el aro se inclina hacia el salpicadero y la columna baja hacia él
  const st = new THREE.Group(); st.position.set(0.34, T - 0.07, -0.16); st.rotation.x = 0.42; g.add(st);
  const leather = new THREE.MeshStandardMaterial({ color: '#18191c', roughness: 0.7 });
  st.add(new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.018, 10, 36), leather));
  const hubM = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.06, 0.04, 20).rotateX(Math.PI / 2), leather); hubM.position.z = 0.012; st.add(hubM);
  const badge = new THREE.Mesh(new THREE.CircleGeometry(0.022, 16), mat.chrome); badge.rotation.y = Math.PI; badge.position.z = -0.009; st.add(badge);
  for (const a of [Math.PI, 0, -Math.PI / 2]) {
    const sp = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.03, 0.014), mat.rim);
    sp.position.set(Math.cos(a) * 0.11, Math.sin(a) * 0.11, 0.006); sp.rotation.z = a; st.add(sp);
  }
  const col = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.035, 0.24, 10).rotateX(Math.PI / 2), leather); col.position.z = 0.13; st.add(col);
  // parabrisas curvo envolvente: se curva hacia atrás en los lados y redondea las esquinas de arriba
  const ws = new THREE.Group(); ws.position.set(0, T + 0.01, 0.3); ws.rotation.x = -1.0; g.add(ws);
  const WH = 0.6, edge = (v) => { const c = Math.max(0, (v - 0.78) / 0.22); return 0.69 - 0.07 * v - 0.13 * c * c; };
  const wsPt = (u, v) => new THREE.Vector3(u * edge(v), v * WH, -0.16 * u * u * (1 - 0.3 * v) + 0.04 * Math.sin(Math.PI * v));
  {
    const NU = 24, NV = 10, pos = [], idx = [];
    for (let j = 0; j <= NV; j++) for (let i = 0; i <= NU; i++) { const q = wsPt(-1 + 2 * i / NU, j / NV); pos.push(q.x, q.y, q.z); }
    for (let j = 0; j < NV; j++) for (let i = 0; i < NU; i++) { const a0 = j * (NU + 1) + i, c0 = a0 + NU + 1; idx.push(a0, a0 + 1, c0, a0 + 1, c0 + 1, c0); }
    const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); gg.setIndex(idx); gg.computeVertexNormals();
    const glassC = mat.glass.clone(); glassC.side = THREE.DoubleSide;
    ws.add(new THREE.Mesh(gg, glassC));
    // marco: tubo por los lados y el borde superior, siguiendo la curva
    const rim = [];
    for (let i = 0; i <= 12; i++) rim.push(wsPt(-1, i / 12));
    for (let i = 1; i < 24; i++) rim.push(wsPt(-1 + 2 * i / 24, 1));
    for (let i = 12; i >= 0; i--) rim.push(wsPt(1, i / 12));
    ws.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rim), 120, 0.016, 6), mat.trim));
    ws.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 25 }, (_, i) => wsPt(-1 + 2 * i / 24, 0))), 48, 0.022, 6), mat.trim));
  }
  // capota de lona plegada con cubierta
  add(new THREE.BoxGeometry(1.3, 0.07, 0.26), mat.trim, 0, T + 0.02, -1.2);
  // arcos de seguridad pegados detrás de cada reposacabezas, con la misma inclinación que el respaldo
  const hoopPts = [[-0.15, -0.02], [-0.15, 0.14], [-0.12, 0.23], [-0.06, 0.28], [0, 0.29], [0.06, 0.28], [0.12, 0.23], [0.15, 0.14], [0.15, -0.02]].map(([x, y]) => new THREE.Vector3(x, y, 0));
  const hoopGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(hoopPts), 40, 0.022, 8);
  for (const sx of [1, -1]) {
    const h = new THREE.Mesh(hoopGeo, mat.chrome); h.position.set(sx * 0.34, T - 0.01, -0.97); h.rotation.x = -0.2; h.castShadow = true; g.add(h);
    for (const lx of [-0.15, 0.15]) add(new THREE.CylinderGeometry(0.035, 0.04, 0.02, 12), mat.trim, sx * 0.34 + lx, T + 0.005, -0.97, false); // anclajes
  }
  // retrovisores redondeados tipo gota, anclados en la esquina inferior del parabrisas
  ws.updateMatrixWorld(true);
  for (const sx of [1, -1]) {
    // punto donde el marco del parabrisas toca la línea de la puerta
    let c = ws.localToWorld(wsPt(sx, 0));
    for (let v = 0; v < 0.4 && c.y < T + 0.01; v += 0.005) c = ws.localToWorld(wsPt(sx, v));
    const mp = c.clone().add(new THREE.Vector3(sx * 0.035, 0.035, -0.015));
    const mid = c.clone().lerp(mp, 0.5);
    const arm = add(new THREE.CapsuleGeometry(0.016, c.distanceTo(mp), 4, 8), mat.trim, mid.x, mid.y, mid.z, false);
    arm.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), mp.clone().sub(c).normalize());
    const foot = add(new THREE.BoxGeometry(0.07, 0.02, 0.09), mat.trim, c.x, T + 0.005, c.z, false); foot.rotation.y = sx * 0.1; // pie sobre la puerta
    const mg = new THREE.Group(); mg.position.copy(mp).add(new THREE.Vector3(sx * 0.085, 0.01, 0)); mg.rotation.y = sx * 0.12; g.add(mg);
    const shell = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(Math.PI / 2), paint);
    shell.scale.set(0.095, 0.06, 0.075); shell.castShadow = true; mg.add(shell);
    const glass = new THREE.Mesh(new THREE.CircleGeometry(1, 28), mat.chrome); glass.scale.set(0.088, 0.054, 1); glass.rotation.y = Math.PI; glass.position.z = 0.002; mg.add(glass);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1, 0.08, 6, 28), mat.trim); ring.scale.set(0.093, 0.058, 0.08); mg.add(ring);
  }
  // ---------- Luces: piezas que siguen la superficie de la carrocería (se proyectan con rayos) ----------
  const ray = new THREE.Raycaster();
  body.updateMatrixWorld();
  body.geometry.computeBoundsTree = computeBoundsTree; body.geometry.computeBoundsTree(); body.raycast = acceleratedRaycast; // muchos rayos para las luces (sin esto Brío tardaba segundos)
  const hit = (o, d) => { ray.set(o, d); const h = ray.intersectObject(body)[0]; return h ? { p: h.point, n: h.face.normal.clone() } : null; };
  // superficie de N×M puntos: fn(u, v) → { o, d } (origen y dirección del rayo)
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
  const line = (fn, lift, r, m, n = 40) => { // tubo que sigue la superficie (tiras LED)
    const pts = [];
    for (let i = 0; i <= n; i++) { const q = fn(i / n), h = hit(q.o, q.d); if (h) pts.push(h.p.clone().addScaledVector(h.n, lift)); }
    if (pts.length > 2) g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), n * 2, r, 6), m));
  };
  const off = (f) => ({ polygonOffset: true, polygonOffsetFactor: f });
  const housing = new THREE.MeshStandardMaterial({ color: '#0a0b0d', metalness: 0.7, roughness: 0.2, ...off(-2) });
  const chromeL = new THREE.MeshStandardMaterial({ color: '#d4d8dd', metalness: 1, roughness: 0.15, ...off(-4) });
  const clear = new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0, transparent: true, opacity: 0.18, clearcoat: 1, ...off(-10) });
  const led = new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#eaf4ff', emissiveIntensity: 2.2 });
  const proj = new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#fff6e0', emissiveIntensity: 1.6 });
  const down = new THREE.Vector3(0, -1, 0), fwd = new THREE.Vector3(0, 0, 1);

  // Faros delanteros: almendra en la caída del capó, carcasa negra, dos proyectores con aro cromado y tira LED en el borde exterior
  for (const sx of [1, -1]) {
    const fpt = (u, v, inset = 0) => {
      const half = 0.07 + 0.06 * Math.sin(Math.PI * Math.min(1, v * 1.15)) - inset;
      const z = 1.6 + v * 0.42 - inset * 0.3, xc = 0.6 - v * 0.08;
      return { o: new THREE.Vector3(sx * (xc + (u - 0.5) * 2 * Math.max(0.01, half) + v * 0.05 * (u - 0.5)), 3, z), d: down };
    };
    surf((u, v) => fpt(u, v), 0.003, housing, sx < 0);
    surf((u, v) => fpt(u, v, 0.03), 0.005, chromeL, sx < 0, 8, 10);
    // tira LED de luz diurna: bordea el lado exterior y la punta delantera
    line((t) => fpt(0.94, 0.08 + t * 0.86), 0.008, 0.007, led);
    for (const [v, r] of [[0.32, 0.04], [0.68, 0.047]]) {
      const h = hit(fpt(0.42, v).o, down); if (!h) continue;
      const pr = new THREE.Group(); pr.position.copy(h.p).addScaledVector(h.n, 0.006); pr.lookAt(pr.position.clone().add(h.n)); g.add(pr);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(r, 0.008, 8, 24), chromeL); pr.add(ring);
      const inner = new THREE.Mesh(new THREE.CircleGeometry(r * 0.85, 24), proj); inner.position.z = -0.002; pr.add(inner);
      const dome = new THREE.Mesh(new THREE.SphereGeometry(r * 0.8, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(Math.PI / 2), clear); dome.scale.z = 0.4; pr.add(dome);
    }
    surf((u, v) => fpt(u, v), 0.011, clear, sx < 0);
    // intermitente: lente ámbar fina bajo el faro, en el paragolpes
    surf((u, v) => ({ o: new THREE.Vector3(sx * (0.5 + u * 0.18), 0.37 + v * 0.035, 3), d: new THREE.Vector3(0, 0, -1) }), 0.004, new THREE.MeshStandardMaterial({ color: '#7a4500', emissive: '#ff9a10', emissiveIntensity: 0.7, ...off(-3) }), sx > 0, 6, 2);
  }
  // morro: boca inferior y matrícula
  // toma de aire delantera: marco negro brillante, fondo oscuro y rejilla de panal; labio inferior
  {
    const gw = 0.9, gh = 0.14, gy = 0.26, gz = 2.13;
    const gloss = new THREE.MeshStandardMaterial({ color: '#0b0b0c', metalness: 0.5, roughness: 0.2 });
    const matte = new THREE.MeshStandardMaterial({ color: '#16171a', metalness: 0.3, roughness: 0.6 });
    add(new THREE.BoxGeometry(gw, gh, 0.04), new THREE.MeshBasicMaterial({ color: '#030303' }), 0, gy, gz - 0.01, false); // fondo
    for (const [w, h, x, y] of [[gw + 0.04, 0.02, 0, gy + gh / 2 + 0.01], [gw + 0.04, 0.02, 0, gy - gh / 2 - 0.01], [0.02, gh + 0.04, gw / 2 + 0.01, gy], [0.02, gh + 0.04, -gw / 2 - 0.01, gy]])
      add(new THREE.BoxGeometry(w, h, 0.05), gloss, x, y, gz + 0.005, false);
    // panal: celdas hexagonales huecas en filas alternas
    const hr = 0.019, cell = new THREE.CylinderGeometry(hr, hr, 0.03, 6, 1, true).rotateX(Math.PI / 2);
    const cells = [];
    for (let row = 0; row < 4; row++) {
      const y = gy - gh / 2 + 0.022 + row * 0.032, offx = row % 2 ? hr * 0.87 : 0;
      for (let x = -gw / 2 + 0.025 + offx; x < gw / 2 - 0.02; x += hr * 1.74) cells.push([x, y]);
    }
    const m4 = new THREE.Matrix4();
    const hex = mergeGeometries(cells.map(([x, y]) => cell.clone().applyMatrix4(m4.makeRotationZ(Math.PI / 6).setPosition(x, y, gz + 0.008))));
    add(hex, new THREE.MeshStandardMaterial({ color: '#1e1f23', metalness: 0.6, roughness: 0.35, side: THREE.DoubleSide }), 0, 0, 0, false);
    // separador central fino y labio delantero
    add(new THREE.BoxGeometry(0.02, gh, 0.04), gloss, 0, gy, gz + 0.012, false);
    const lipF = add(new THREE.BoxGeometry(1.3, 0.02, 0.12), matte, 0, 0.18, 2.06, false); lipF.rotation.x = -0.08;
  }
  add(new THREE.BoxGeometry(0.52, 0.11, 0.01), new THREE.MeshStandardMaterial({ color: '#f4f4f4' }), 0, 0.43, 2.13, false);
  // Pilotos traseros: banda horizontal que envuelve la esquina, cristal ahumado, tira LED en forma de C y luz de marcha atrás
  const smoke = new THREE.MeshStandardMaterial({ color: '#120203', metalness: 0.2, roughness: 0.1, ...off(-2) });
  const redLed = new THREE.MeshStandardMaterial({ color: '#ff2a2a', emissive: '#ff1010', emissiveIntensity: 2.4 });
  const redGlow = tailMat; // se ilumina al frenar (car.js anima emissiveIntensity)
  const back = new THREE.Vector3(0, 0, 1);
  for (const sx of [1, -1]) {
    // u: de dentro (0) a la esquina (1); en la esquina el rayo viene de lado para envolverla
    const rpt = (u, v, inset = 0) => {
      const hgt = 0.1 - 0.035 * u - inset * 2, y = 0.67 + (v - 0.5) * Math.max(0.01, hgt) + u * 0.015;
      if (u < 0.8) return { o: new THREE.Vector3(sx * (0.2 + u * 0.6), y, -3), d: back };
      const k = (u - 0.8) / 0.2;
      return { o: new THREE.Vector3(sx * 3, y, -1.98 + k * 0.14), d: new THREE.Vector3(-sx, 0, 0) };
    };
    surf((u, v) => rpt(u, v), 0.003, smoke, sx < 0, 16, 4);
    surf((u, v) => rpt(0.1 + u * 0.85, v, 0.015), 0.005, redGlow, sx < 0, 14, 2);
    // tira LED en C: borde de arriba, vuelta por la esquina exterior y borde de abajo
    line((t) => rpt(0.12 + t * 0.86, 0.86), 0.008, 0.009, redLed);
    line((t) => rpt(0.12 + t * 0.86, 0.14), 0.008, 0.009, redLed);
    line((t) => rpt(0.12, 0.14 + t * 0.72), 0.008, 0.009, redLed, 8);
    // marcha atrás: hueco blanco en el extremo interior
    surf((u, v) => rpt(0.02 + u * 0.08, 0.2 + v * 0.6), 0.006, revMat, sx < 0, 3, 2);
    surf((u, v) => rpt(u, v), 0.01, clear, sx < 0, 16, 4);
    // escape: punta de acero pulido de doble pared con borde enrollado, tubo interior oscuro con hollín y marco negro en el difusor
    {
      const ex = new THREE.Group(); ex.position.set(sx * 0.4, 0.22, -2.1); g.add(ex);
      exhausts.push({ pos: new THREE.Vector3(sx * 0.4, 0.22, -2.16), dir: new THREE.Vector3(0, 0, -1) });
      const steel = new THREE.MeshStandardMaterial({ color: '#d9dde1', metalness: 1, roughness: 0.18 });
      const heat = new THREE.MeshStandardMaterial({ color: '#8a6a4a', metalness: 1, roughness: 0.3, side: THREE.DoubleSide });
      const soot = new THREE.MeshStandardMaterial({ color: '#1a1a1a', metalness: 0.4, roughness: 0.85, side: THREE.DoubleSide });
      const cyl = (r1, r2, l, m, z) => { const c = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, l, 32, 1, true).rotateX(Math.PI / 2), m); c.position.z = z; ex.add(c); return c; };
      cyl(0.05, 0.047, 0.15, steel, 0.03);                 // pared exterior (se ensancha un poco hacia la salida)
      // pared interior hueca: se oscurece hacia dentro (de gris hollín en la boca a negro al fondo)
      {
        const ig = new THREE.CylinderGeometry(0.041, 0.036, 0.16, 32, 8, true).rotateX(Math.PI / 2);
        const pa = ig.attributes.position, col = [];
        for (let i = 0; i < pa.count; i++) { const t = THREE.MathUtils.clamp((pa.getZ(i) + 0.08) / 0.16, 0, 1); const c = 0.22 * Math.pow(1 - t, 2.2); col.push(c, c * 0.95, c * 0.9); }
        ig.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
        const inner = new THREE.Mesh(ig, new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0, roughness: 1, envMapIntensity: 0.05, side: THREE.DoubleSide }));
        inner.position.z = 0.04; ex.add(inner);
      }
      cyl(0.0415, 0.0415, 0.012, heat, -0.034);              // tono de calor cerca de la boca
      const lip = new THREE.Mesh(new THREE.TorusGeometry(0.0455, 0.0045, 8, 32), steel); lip.position.z = -0.045; ex.add(lip); // borde enrollado
      // fondo del tubo: disco con degradado radial (hollín en el borde, negro en el centro) justo dentro de la boca, por delante de la carrocería
      const dc = document.createElement('canvas'); dc.width = dc.height = 128;
      const dx = dc.getContext('2d'), gr = dx.createRadialGradient(64, 64, 4, 64, 64, 64);
      gr.addColorStop(0, '#000'); gr.addColorStop(0.55, '#020202'); gr.addColorStop(0.82, '#151515'); gr.addColorStop(1, '#3a3836');
      dx.fillStyle = gr; dx.fillRect(0, 0, 128, 128);
      const dt = new THREE.CanvasTexture(dc); dt.colorSpace = THREE.SRGBColorSpace;
      const deep = new THREE.Mesh(new THREE.CircleGeometry(0.041, 32), new THREE.MeshBasicMaterial({ map: dt })); deep.position.z = -0.015; deep.rotation.y = Math.PI; ex.add(deep);
      const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.12, 14, 1, true).rotateX(Math.PI / 2), soot); pipe.position.z = 0.18; ex.add(pipe); // tubo que entra
      const bez = new THREE.Mesh(new THREE.TorusGeometry(0.062, 0.012, 8, 32), new THREE.MeshStandardMaterial({ color: '#0c0c0d', roughness: 0.5 })); bez.position.z = 0.035; ex.add(bez); // marco en el difusor
    }
  }
  add(new THREE.BoxGeometry(0.52, 0.11, 0.01), new THREE.MeshStandardMaterial({ color: '#f4f4f4' }), 0, 0.44, -2.13, false);
  // difusor trasero: banda baja con aletas y panel central entre los escapes (deja libres las bocas)
  {
    const dm = new THREE.MeshStandardMaterial({ color: '#141518', metalness: 0.3, roughness: 0.55 });
    add(new THREE.BoxGeometry(1.3, 0.035, 0.22), dm, 0, 0.135, -1.98, false);           // bandeja inferior
    add(new THREE.BoxGeometry(0.62, 0.1, 0.06), dm, 0, 0.2, -2.07, false);              // panel central
    for (const sx of [1, -1]) add(new THREE.BoxGeometry(0.22, 0.07, 0.06), dm, sx * 0.62, 0.185, -2.06, false); // laterales
    for (const fx of [-0.24, -0.08, 0.08, 0.24]) add(new THREE.BoxGeometry(0.012, 0.09, 0.2), dm, fx, 0.19, -2.0, false); // aletas
    const red = new THREE.MeshStandardMaterial({ color: '#5a0000', emissive: '#ff1a1a', emissiveIntensity: 0.6 });
    add(new THREE.BoxGeometry(0.1, 0.03, 0.01), red, 0, 0.2, -2.101, false);            // luz antiniebla central
  }
  // tercera luz de freno: carcasa baja apoyada en la cubierta trasera, justo detrás de la capota
  {
    const h = hit(new THREE.Vector3(0, 3, -1.42), new THREE.Vector3(0, -1, 0));
    const by = h ? h.p.y : T;
    const base = add(new THREE.BoxGeometry(0.34, 0.035, 0.07), mat.trim, 0, by + 0.012, -1.42, false); base.rotation.x = 0.12;
    const lens = add(new THREE.BoxGeometry(0.3, 0.018, 0.012), new THREE.MeshStandardMaterial({ color: '#ff2a2a', emissive: '#ff1010', emissiveIntensity: 1.8 }), 0, by + 0.02, -1.457, false);
    lens.rotation.x = 0.12;
  }
  // pasos de rueda oscuros por dentro
  for (const z of [AF, AR]) {
    const lin = add(new THREE.CylinderGeometry(AREAD - 0.01, AREAD - 0.01, L.W - 0.12, 28, 1, true, -0.41, Math.PI + 0.82).rotateZ(Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#0b0b0c', roughness: 1, side: THREE.DoubleSide }), 0, AY, z, false);
  }
  return g;
}


// Plantilla construida una vez (los rayos de las luces cuestan); cada coche la clona con su pintura
let tpl = null;
export function buildViento(carPaint) {
  if (!tpl) {
    paint = new THREE.MeshPhysicalMaterial({ color: '#ffffff' });
    tailMat = new THREE.MeshStandardMaterial({ color: '#6a0000', emissive: '#d00000', emissiveIntensity: 0.9, polygonOffset: true, polygonOffsetFactor: -4 });
    revMat = new THREE.MeshStandardMaterial({ color: '#e8e8e8', emissive: '#ffffff', emissiveIntensity: 0, polygonOffset: true, polygonOffsetFactor: -5 });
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
export const vientoWheel = wheel;
export const VIENTO = { R: L.R, track: L.track, AF, AR };
