import * as THREE from 'three';
import { haloTexture } from '../items.js';
import { fmtPts } from '../disciplines.js';
// Race: puntos de Drift (combo) y estrella oculta. Se mezclan en Race.prototype (src/race.js).
export const modeMethods = {
  // ---------- Drift: puntos por ir de lado (DRI-01..03) ----------
  driftStep(car, st, dt) {
    if (!this.started || st.finished) return;
    const fwd = car.fwdSpeed, beta = Math.atan2(Math.abs(car.localVel.x), fwd); // 0..π (de lado, cruzado o de culo)
    const yr = car.body.angvel().y;
    for (const e of car.events) if (e.type === 'hit') return this.loseCombo(car, st, 'golpe');
    // derrape: va de lado (o girando sobre sí mismo), no marcha atrás recto
    const sliding = (car.speed > 5 || (car.speed > 1 && Math.abs(yr) > 2)) && car.contacts >= 2 && beta > 0.21 && !car.reversing && !(fwd < -2 && Math.abs(yr) < 1);
    if (sliding) {
      // DRI-11: trompo de 360º derrapando sin parar
      st.rot = (st.rot || 0) + yr * dt; st.rotV = (st.rotV || 0) + car.speed * dt; st.rotT = (st.rotT || 0) + dt;
      if (Math.abs(st.rot) >= Math.PI * 2) {
        // en marcha vale mucho; un donut parado, poco (para que no se pueda ganar sin moverse)
        const moving = st.rotV / st.rotT > 7;
        st.rot -= Math.sign(st.rot) * Math.PI * 2; st.rotV = 0; st.rotT = 0;
        if (!moving) st.donuts = (st.donuts || 0) + 1; // máx. 3 donuts con premio por vuelta
        const got = !moving && st.donuts > 3 ? 0 : (moving ? 300 * st.mult : 40);
        if (got) {
          st.combo += moving ? got / st.mult : got;
          if (car.isPlayer) { st.flash = { t: this.clock, text: moving ? `¡TROMPO 360°! +${got}` : `¡DONUT! +${got}`, ok: true }; this.sfx.play(moving ? 'star' : 'pickup'); }
        }
      }
      // solo puntúa avanzando por la pista (no vale quedarse dando vueltas en un sitio)
      const tg = this.circuit.samples[st.idx].t, along = car.velocity.x * tg.x + car.velocity.z * tg.z;
      st.grace = 1;
      if (along > 2) {
        st.driftT += dt;
        st.mult = Math.min(5, 1 + Math.floor(st.driftT / 1.6));
        st.combo += car.speed * Math.min(beta, 1.1) * 6 * dt;
      }
      // DRI-09: zona de clip: derrapar pegado al exterior de la curva da un bonus (una vez por paso)
      for (const cl of this.T.clips || []) {
        const inside = cl.from <= cl.to ? st.idx >= cl.from && st.idx <= cl.to : st.idx >= cl.from || st.idx <= cl.to;
        if (!inside || st.lastClip === cl) continue;
        const s = this.circuit.samples[st.idx];
        const lat = ((car.currPos.x - s.p.x) * s.n.x + (car.currPos.z - s.p.z) * s.n.z) * cl.side;
        if (lat < this.circuit.width * 0.18) continue;
        st.lastClip = cl;
        const bonus = 150 + 50 * st.mult;
        st.combo += bonus / st.mult;
        st.clips = (st.clips || 0) + 1;
        if (car.isPlayer) { st.flash = { t: this.clock, text: `¡CLIP ${cl.n}! +${bonus}`, ok: true }; this.sfx.play('pickup'); }
      }
    } else if (st.combo > 0 && (st.grace -= dt) <= 0) {
      const got = st.combo * st.mult;
      st.score += got; st.combo = 0; st.driftT = 0; st.mult = 1; st.rot = 0; st.rotV = 0; st.rotT = 0;
      if (car.isPlayer) { st.flash = { t: this.clock, text: `+${fmtPts(got)}`, ok: true }; if (got > 400) this.sfx.play('pickup'); }
    }
  },
  loseCombo(car, st, why) {
    if (car.isPlayer && st.combo * st.mult > 20) st.lost = { pts: st.combo * st.mult, mult: st.mult, why }; // DRI-16: animación del marcador rompiéndose
    if (st.combo > 30 && car.isPlayer) { st.flash = { t: this.clock, text: why === 'trompo' ? '¡Trompo!' : why === 'golpe' ? '¡Golpe!' : 'Combo perdido', ok: false }; this.sfx.play('wrong'); }
    st.combo = 0; st.driftT = 0; st.mult = 1; st.grace = 0; st.rot = 0;
  },
  // Estrella flotando en el vuelo del salto: hay que coger la rampa a fondo y por el centro
  createStar(taken) {
    const c = this.circuit, N = c.N;
    const ramp = c.elev.find((e) => e.kind === 'ramp');
    if (!ramp) return null;
    const top = ramp.top;
    const s = c.samples[(top + Math.max(1, (ramp.def.deck ?? 3) - 1)) % N];
    const pos = new THREE.Vector3(s.p.x, c.samples[top].p.y + 3.2, s.p.z); // en el aire sobre la plataforma: hay que saltar
    const shape = new THREE.Shape();
    for (let k = 0; k < 10; k++) {
      const a = (k / 10) * Math.PI * 2 + Math.PI / 2, r = k % 2 ? 0.42 : 1.0;
      if (k) shape.lineTo(Math.cos(a) * r, Math.sin(a) * r); else shape.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.2, bevelEnabled: true, bevelThickness: 0.12, bevelSize: 0.1, bevelSegments: 1 });
    geo.center();
    const mat = new THREE.MeshStandardMaterial(taken
      ? { color: '#cfd8dc', emissive: '#78909c', emissiveIntensity: 0.4, transparent: true, opacity: 0.35, depthWrite: false, flatShading: true }
      : { color: '#ffd23f', emissive: '#ff9f1a', emissiveIntensity: 0.9, metalness: 0.5, roughness: 0.3, flatShading: true });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.copy(pos); mesh.castShadow = !taken;
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTexture(), transparent: true, opacity: taken ? 0.15 : 0.7, depthWrite: false, blending: THREE.AdditiveBlending }));
    halo.scale.setScalar(5); halo.position.copy(pos);
    this.scene.add(mesh, halo);
    return { mesh, halo, pos, taken, got: false };
  },
  updateStar(dt) {
    const st = this.star;
    if (st.got) {
      st.mesh.scale.multiplyScalar(1 + dt * 4); st.mesh.position.y += dt * 6;
      st.halo.material.opacity = Math.max(0, st.halo.material.opacity - dt * 1.5);
      if (st.mesh.scale.x > 4) { st.mesh.visible = st.halo.visible = false; }
      return;
    }
    st.mesh.rotation.y += dt * 2.4;
    st.mesh.position.y = st.pos.y + Math.sin(this.clock * 2.5) * 0.2;
    st.halo.position.y = st.mesh.position.y;
    if (this.player.currPos.distanceTo(st.mesh.position) > 2.4) return;
    st.got = true;
    if (st.taken) { this.hud.message('⭐ Esta estrella ya era tuya', 1.6); return; }
    this.sfx.play('star');
    this.burst(st.mesh.position, [1, 0.85, 0.3], 60);
    this.flash(st.mesh.position);
    const paid = this.onStar?.();
    this.hud.message(paid ? `⭐ ¡Estrella encontrada! +${paid} 🪙` : '⭐ ¡Estrella encontrada!', 2.6, 'go');
  },
};
