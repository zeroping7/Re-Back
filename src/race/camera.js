import * as THREE from 'three';
import { CAMERA_RAY_GROUPS } from '../tracks/common.js';
import { poseLerp, Director, GHOST_HZ } from '../replay.js';
// Race: cámaras (normal, lejos, parachoques) y repetición con cámaras de TV. Se mezclan en Race.prototype (src/race.js).
const _Y = new THREE.Vector3(0, 1, 0);
const _qb = new THREE.Quaternion(), _qFlip = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI);
function noise(x) { return Math.sin(x) * 0.6 + Math.sin(x * 2.3 + 1.7) * 0.3 + Math.sin(x * 5.1 + 0.3) * 0.1; }

export const cameraMethods = {
  updateCamera(dt) {
    const cam = this.camera, car = this.player, T = this.baseTuning;
    const p = car.model.position;
    if (this.debugCam === 'top') {
      const b = this.bounds;
      cam.position.set(0, Math.max(b.x, b.z) * 2.3, 0.01); cam.lookAt(0, 0, 0); cam.fov = 50; cam.updateProjectionMatrix();
      return;
    }
    if (this.debugCam && typeof this.debugCam === 'object') { // cámara fija para pruebas
      cam.position.set(...this.debugCam.pos); cam.lookAt(...this.debugCam.look); cam.fov = 55; cam.updateProjectionMatrix();
      return;
    }
    if (this.debugCam === 'preview') { // foto de la tarjeta del circuito (tests/previews.mjs)
      const b = this.bounds, m = Math.max(b.x, b.z), o = this.previewCam || {};
      cam.position.set(b.x * (o.x ?? 0.15), m * (o.y ?? 0.95), b.z * (o.z ?? 1.25));
      cam.lookAt(0, 0, b.z * (o.lz ?? 0.1)); cam.fov = o.fov ?? 48; cam.updateProjectionMatrix();
      return;
    }
    if (this.debugCam === 'close') {
      cam.position.copy(p).add(new THREE.Vector3(2.4, 1.0, 2.0).applyAxisAngle(new THREE.Vector3(0, 1, 0), Math.atan2(car.forward.x, car.forward.z)));
      cam.lookAt(p); cam.fov = 50; cam.updateProjectionMatrix();
      return;
    }
    // mirar atrás (CTL-06) y stick derecho (CTL-07)
    const back = this.started && this.controls.lookBack, stick = this.controls.camStick || { x: 0, y: 0 };
    this.hud.lookBack?.(back);
    if (this.camMode === 'bumper' && this.phase !== 'countdown') return this.bumperCamera(dt, back);
    const tmp = new THREE.Vector3().copy(car.forward).setY(0);
    if (tmp.lengthSq() < 0.01) tmp.copy(this.camDir);
    tmp.normalize();
    const vflat = new THREE.Vector3().copy(car.velocity).setY(0);
    if (vflat.length() > 6 && car.fwdSpeed > 0) tmp.lerp(vflat.normalize(), 0.35).normalize();
    if (car.fwdSpeed < -3) tmp.negate().lerp(this.camDir, 0.5);
    if (!car.loopZone) this.camDir.lerp(tmp, 1 - Math.exp(-dt * 4.5)).normalize(); // en el looping la cámara no da la vuelta

    const intro = this.phase === 'countdown' ? THREE.MathUtils.smoothstep(this.countdown, 0, 3.2) : 0;
    const far = this.camMode === 'far';
    // giro alrededor del coche: suave con el stick, de golpe al mirar atrás
    const orbitWant = back ? Math.PI : stick.x * 2.4;
    if (back !== this.wasBack) { this.orbit = orbitWant; this.camDist = Math.min(this.camDist, T.camDist); }
    this.wasBack = back;
    this.orbit = (this.orbit || 0) + (orbitWant - (this.orbit || 0)) * (1 - Math.exp(-dt * 5));
    this.camPitch = (this.camPitch || 0) + (-stick.y - (this.camPitch || 0)) * (1 - Math.exp(-dt * 5));
    const cdir = this.orbit ? this.camDir.clone().applyAxisAngle(_Y, this.orbit) : this.camDir;
    const wantDist0 = T.camDist * (far ? 1.55 : 1) * (1 - Math.max(0, this.camPitch) * 0.15) + intro * 9;
    const height = T.camHeight * (far ? 1.5 : 1) * (1 + this.camPitch * 0.9) + intro * 5;
    let want = wantDist0;
    const from = p.clone(); from.y += 1.6;
    const target = p.clone().addScaledVector(cdir, -want); target.y = p.y + height;
    const dir = target.sub(from);
    const dl = dir.length(); dir.divideScalar(dl);
    this.camRay.origin = { x: from.x, y: from.y, z: from.z };
    this.camRay.dir = { x: dir.x, y: dir.y, z: dir.z };
    const hit = this.world.castRay(this.camRay, dl, true, undefined, CAMERA_RAY_GROUPS, car.collider, car.body);
    if (hit) want = Math.max(1.5, want * (hit.timeOfImpact / dl) - 0.4);
    this.camDist += (want - this.camDist) * (1 - Math.exp(-dt * (want < this.camDist ? 20 : 3)));
    this.camY += (p.y + height - this.camY) * (1 - Math.exp(-dt * 5));

    cam.position.copy(p).addScaledVector(cdir, -this.camDist);
    cam.position.y = Math.max(this.camY, p.y + 0.8, 0.6);
    const b = this.bounds;
    cam.position.x = THREE.MathUtils.clamp(cam.position.x, -b.x, b.x);
    cam.position.z = THREE.MathUtils.clamp(cam.position.z, -b.z, b.z);
    cam.position.y = Math.min(cam.position.y, b.h);
    const look = p.clone().addScaledVector(cdir, 2.2); look.y += 0.7;

    this.trauma = Math.max(0, this.trauma - dt * 1.6);
    const sh = this.trauma * this.trauma, t = this.clock;
    if (sh > 0) {
      cam.position.x += sh * 0.6 * noise(t * 31.1);
      cam.position.y += sh * 0.45 * noise(t * 27.3 + 7);
      cam.position.z += sh * 0.6 * noise(t * 29.7 + 3);
    }
    cam.lookAt(look);
    cam.rotateZ(sh * 0.06 * noise(t * 21 + 11));
    const fov = 60 + Math.min(Math.max(car.fwdSpeed, 0), 45) * 0.32 + (car.fx.boost > 0 ? 8 : 0);
    cam.fov += (fov - cam.fov) * (1 - Math.exp(-dt * 3));
    cam.updateProjectionMatrix();
  },
  // Cámara en el parachoques: baja, pegada al coche, se inclina con él
  bumperCamera(dt, back = false) {
    const cam = this.camera, car = this.player, m = car.model;
    const fw = new THREE.Vector3(0, 0, 1).applyQuaternion(m.quaternion);
    const up = new THREE.Vector3(0, 1, 0).applyQuaternion(m.quaternion);
    cam.position.copy(m.position).addScaledVector(fw, back ? -1.05 : 1.05).addScaledVector(up, 0.32 + car.def.wheelR * 0.5);
    if (back) _qb.copy(m.quaternion); else _qb.copy(m.quaternion).multiply(_qFlip);
    if (back !== this.wasBack) cam.quaternion.copy(_qb); else cam.quaternion.slerp(_qb, 1 - Math.exp(-dt * 18));
    this.wasBack = back;
    cam.rotateX(-0.05);
    // mantener la cámara normal al día para que el cambio de vuelta sea suave
    if (fw.x * fw.x + fw.z * fw.z > 0.05) this.camDir.set(fw.x, 0, fw.z).normalize();
    this.camY = m.position.y + this.baseTuning.camHeight; this.camDist = this.baseTuning.camDist;
    this.trauma = Math.max(0, this.trauma - dt * 1.6);
    const sh = this.trauma * this.trauma;
    if (sh > 0) { cam.rotateX(sh * 0.05 * noise(this.clock * 27)); cam.rotateY(sh * 0.05 * noise(this.clock * 31 + 3)); }
    const fov = 72 + Math.min(Math.max(car.fwdSpeed, 0), 45) * 0.35 + (car.fx.boost > 0 ? 8 : 0);
    cam.fov += (fov - cam.fov) * (1 - Math.exp(-dt * 3));
    cam.updateProjectionMatrix();
  },
  startReplay(onEnd) {
    if (!this.canReplay) return false;
    this.replayRec.on = false;
    this.replay = { t: 0, dur: this.replayRec.frames.length / GHOST_HZ - 0.05, onEnd, ev: 0, idx: this.circuit.gridSlot(0).idx, last: this.cars.map((c) => c.model.position.clone()) };
    this.director = new Director(this);
    if (this.ghostMesh) this.ghostMesh.visible = false;
    this.hud.lookBack(false);
    for (const k of ['smoke', 'exhaust', 'sparks', 'fire', 'chunks']) this.effects[k].p.forEach((p) => { p.life = 0; });
    return true;
  },
  endReplay() {
    const r = this.replay;
    if (!r) return;
    this.replay = null;
    this.sfx.stopEngine();
    r.onEnd?.();
  },
  updateReplay(dt) {
    const r = this.replay, F = this.replayRec.frames;
    r.t += dt;
    if (r.t >= r.dur) { this.endReplay(); return; }
    this.clock += dt;
    const x = r.t * GHOST_HZ, i = Math.floor(x), k = x - i, fa = F[i], fb = F[Math.min(i + 1, F.length - 1)];
    let o = 0;
    this.cars.forEach((car, ci) => {
      const m = car.model;
      poseLerp(m, fa, fb, k, o); o += 7;
      const prev = r.last[ci], d = prev.distanceTo(m.position);
      car.speed = d / Math.max(dt, 1e-3);
      for (const w of car.wheelMeshes) w.children[0].rotation.x += d / car.def.wheelR;
      prev.copy(m.position);
      car.currPos.copy(m.position);
    });
    const S = this.S, mx = this.mirror ? -1 : 1;
    for (const d of this.dynamics) {
      poseLerp(d.mesh, fa, fb, k, o); o += 7;
      d.mesh.position.set(mx * d.mesh.position.x / S, d.mesh.position.y / S, d.mesh.position.z / S);
      const q = d.mesh.quaternion; q.set(q.x, mx * q.y, mx * q.z, q.w);
    }
    const ev = this.replayRec.events;
    while (r.ev < ev.length && ev[r.ev].t <= r.t) { this.items.explosionFx(ev[r.ev].pos); r.ev++; }
    this.T.update?.(this.clock, this);
    for (const k2 of ['smoke', 'exhaust', 'sparks', 'fire', 'chunks', 'ripples']) this.effects[k2].update(dt);
    this.flashLight.intensity = Math.max(0, this.flashLight.intensity - dt * 1500);
    const P = this.player;
    r.idx = this.circuit.nearestFrom(r.idx, P.model.position.x, P.model.position.z, 10, 30);
    this.sfx.update(Math.min(P.speed, 40), 0.7, 0, { max: P.t.maxSpeed });
    this.sfx.setSurface?.(null);
  },
  renderReplay(dt) {
    const P = this.player.model.position;
    this.followSun(P);
    this.director.update(dt, this.player, this.replay.idx);
    this.renderer.render(this.scene, this.camera);
  },
};
