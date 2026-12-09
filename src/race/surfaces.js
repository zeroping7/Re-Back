import * as THREE from 'three';
import { rumble } from '../gamepad.js';
import { updateExhaust } from '../exhaust.js';
import { FIXED } from '../race.js';
// Race: zonas y superficies (agua, barro, arena, cera…) y efectos visuales del coche. Se mezclan en Race.prototype (src/race.js).
const WATER_DROP = [[0.78, 0.9, 1], [0.6, 0.8, 0.95], [0.9, 0.96, 1]];
const MUD = [[0.22, 0.14, 0.08], [0.3, 0.2, 0.12], [0.17, 0.11, 0.06]];
const WAX_MARK = [0.75, 0.72, 0.62];
const DIRT_MARK = [0.2, 0.13, 0.07];
const SAND = [[0.86, 0.74, 0.52], [0.78, 0.66, 0.45], [0.92, 0.82, 0.62]];
const TRAILS = {
  mud: { color: [0.2, 0.13, 0.07], a: 0.6, time: 2.6 },
  water: { color: [0.05, 0.07, 0.09], a: 0.34, time: 2.2 },
  wet: { color: [0.06, 0.08, 0.1], a: 0.22, time: 1.6 },
  sand: { color: [0.72, 0.6, 0.4], a: 0.4, time: 1.4 },
};
function rnd(a) { return (Math.random() * 2 - 1) * a; }
function vibrate(ms) { try { navigator.vibrate?.(ms); } catch { /* nada */ } rumble(ms * 2, Math.min(1, ms / 60)); }

export const surfaceMethods = {
  zoneEffects(car) {
    const idx = this.state(car).idx, c = this.circuit;
    let surf = null;
    if (car.contacts === 0) return; // en el aire se conserva la superficie (no repite salpicaduras en baches)
    for (const z of this.T.zones || []) {
      if (z.from !== undefined) {
        const inside = z.from <= z.to ? idx >= z.from && idx <= z.to : idx >= z.from || idx <= z.to;
        if (!inside) continue;
        const s = c.samples[idx];
        const lat = Math.abs((car.currPos.x - s.p.x) * s.n.x + (car.currPos.z - s.p.z) * s.n.z);
        if (lat > c.width / 2) continue;
        if (z.effect === 'boost') {
          if (car.fx.boost < 0.3 && car === this.player) this.sound('turbo', car.currPos);
          car.fx.boost = Math.max(car.fx.boost, 0.8);
        } else if (z.effect === 'slide') {
          car.fx.slide = 0.2;
          if (z.surface) surf = z.surface;
        } else if (z.effect === 'sand') {
          car.fx.sand = 0.2;
          if (z.surface) surf = z.surface;
        }
        continue;
      }
      if (Math.hypot(car.currPos.x - z.pos.x, car.currPos.z - z.pos.z) > z.r) continue;
      if (z.effect === 'push') { // ventilador / cascada (OBS-01): empuja de lado
        const k = (z.on ? z.on(this.simT) : 1) * z.force * car.mass * FIXED;
        if (k) car.body.applyImpulse({ x: z.dir.x * k, y: 0, z: z.dir.z * k }, true);
        if (z.surface) { surf = z.surface; car.waterY = z.pos.y + 0.05; car.fx.wet = Math.max(car.fx.wet, 0.3); }
        continue;
      }
      if (z.effect === 'wet') {
        surf = z.surface || 'water';
        car.waterY = z.pos.y + 0.07 * this.S;
        car.fx.wet = Math.max(car.fx.wet, 0.8);
      }
    }
    if (surf !== car.surface) this.enterSurface(car, surf, car.surface);
    car.surface = surf;
  },
  // ---------- Superficies: barro, agua, suelo mojado, cera ----------
  enterSurface(car, surf, prev) {
    if (surf === 'water' && car.speed > 4) {
      // corona de salpicadura al entrar en el charco
      const E = this.effects, p = car.currPos, y = car.waterY ?? p.y, sp = Math.min(1.6, car.speed / 14);
      this.sound('splash', p);
      if (car.isPlayer) this.trauma = Math.min(1, this.trauma + 0.18 * sp);
      for (let k = 0; k < 46; k++) {
        const a = Math.random() * 6.283, v = (3 + Math.random() * 5) * sp;
        E.chunks.emit(p.x + Math.cos(a) * 0.6, y + 0.1, p.z + Math.sin(a) * 0.6, Math.cos(a) * v + car.velocity.x * 0.3, (5 + Math.random() * 7) * sp, Math.sin(a) * v + car.velocity.z * 0.3,
          { life: 0.7 + Math.random() * 0.5, size: 0.1 + Math.random() * 0.14, size1: 0.06, alpha: 0.85, color: WATER_DROP[k % 3], grav: 26, drag: 0.6 });
      }
      for (let k = 0; k < 10; k++) {
        E.smoke.emit(p.x + rnd(1), y + 0.3, p.z + rnd(1), rnd(3) * sp, 2 + Math.random() * 3, rnd(3) * sp,
          { life: 0.8, size: 0.6, size1: 2.6, alpha: 0.32, color: [0.85, 0.93, 1], drag: 2.5, grav: 2 });
      }
      E.ripples.emit(p.x, y, p.z, { r0: 0.6, r1: 5.5, life: 1.4, alpha: 0.6 });
      E.ripples.emit(p.x, y, p.z, { r0: 0.3, r1: 3.5, life: 1.1, alpha: 0.5 });
    }
    if ((surf === 'mud' || surf === 'sand') && car.speed > 6) {
      this.sound(surf, car.currPos);
      if (car.isPlayer) this.trauma = Math.min(1, this.trauma + 0.08);
    }
  },
  surfaceEffects(car, near) {
    const s = car.surface, E = this.effects, dt = FIXED;
    // rastro de las ruedas al salir (barro o agua) — se usa en carEffects
    const TR = TRAILS[s];
    if (TR) car.trail = { ...TR, t: TR.time, max: TR.time };
    else if (car.trail && (car.trail.t -= dt) <= 0) car.trail = null;
    if (s === 'mud') car.dirt = Math.min(1, car.dirt + dt * (0.15 + car.speed / 60));
    else if (s === 'water') car.dirt = Math.max(0, car.dirt - dt * 0.9);
    else if (s === 'wet') car.dirt = Math.max(0, car.dirt - dt * 0.12);
    else if (car.dirt > 0.25) car.dirt = Math.max(0.25, car.dirt - dt * 0.004); // el barro seco se queda un poco
    if (!s || !near) return;
    const many = car.isPlayer ? 1 : 0.45, v = car.velocity, f = car.forward, sp = car.speed;
    const side = new THREE.Vector3(1, 0, 0).applyQuaternion(car.currQuat);
    for (let i = 0; i < 4; i++) {
      const w = car.wheelState[i], rear = i >= 2, sgn = i % 2 ? -1 : 1;
      if (!w.contact) continue;
      const P = w.point;
      if (s === 'mud' || s === 'sand') {
        // grumos lanzados por las ruedas (más si patinan) y algo de vaho marrón (o polvo de arena)
        const COL = s === 'sand' ? SAND : MUD;
        const rate = (rear ? 0.55 : 0.2) * Math.min(1, sp / 14 + Math.max(0, w.slip - 2) / 6) * many;
        if (Math.random() < rate) {
          const k = Math.random();
          E.chunks.emit(P.x, P.y + 0.15, P.z, -f.x * sp * 0.35 + side.x * sgn * rnd(3) + rnd(1.5), 2.5 + Math.random() * 4.5, -f.z * sp * 0.35 + side.z * sgn * rnd(3) + rnd(1.5),
            { life: 0.6 + Math.random() * 0.5, size: (0.12 + k * 0.2) * (s === 'sand' ? 0.6 : 1), size1: 0.1 + k * 0.15, alpha: 1, color: COL[Math.floor(Math.random() * 3)], grav: 28, drag: 0.4 });
        }
        if (rear && sp > 8 && Math.random() < 0.15 * many) {
          E.smoke.emit(P.x, P.y + 0.2, P.z, -f.x * 2 + rnd(1), 0.6, -f.z * 2 + rnd(1), { life: 0.7, size: 0.5, size1: s === 'sand' ? 2.6 : 1.8, alpha: s === 'sand' ? 0.3 : 0.22, color: s === 'sand' ? [0.85, 0.75, 0.55] : [0.38, 0.28, 0.18], drag: 2 });
        }
      } else if (s === 'water') {
        // abanico de agua a los lados de cada rueda, gotas y ondas
        const a = Math.min(1, sp / 12);
        if (sp > 2 && Math.random() < 0.9 * a * many) {
          for (let k = 0; k < 2; k++) {
            E.chunks.emit(P.x, (car.waterY ?? P.y) + 0.05, P.z, side.x * sgn * (2 + Math.random() * 4) * a + v.x * 0.35 + rnd(1), (3 + Math.random() * 4) * a, side.z * sgn * (2 + Math.random() * 4) * a + v.z * 0.35 + rnd(1),
              { life: 0.5 + Math.random() * 0.4, size: 0.07 + Math.random() * 0.1, size1: 0.04, alpha: 0.8, color: WATER_DROP[k], grav: 24, drag: 0.8 });
          }
        }
        if (rear && sp > 4 && Math.random() < 0.35 * many) {
          E.smoke.emit(P.x, (car.waterY ?? P.y) + 0.2, P.z, -f.x * 2 + side.x * sgn * 2, 1.2, -f.z * 2 + side.z * sgn * 2, { life: 0.6, size: 0.4, size1: 1.8, alpha: 0.25, color: [0.85, 0.94, 1], drag: 2.5 });
        }
        if (Math.random() < (sp > 1 ? 0.12 : 0.02)) E.ripples.emit(P.x, car.waterY ?? P.y, P.z, { r0: 0.25, r1: 1.6 + sp * 0.08, life: 0.9, alpha: 0.45 });
      } else if (s === 'wet') {
        // estela de agua pulverizada detrás de las ruedas traseras
        if (rear && sp > 6 && Math.random() < 0.6 * many) {
          E.smoke.emit(P.x, P.y + 0.15, P.z, -f.x * sp * 0.15 + side.x * sgn * 0.8, 0.8 + Math.random(), -f.z * sp * 0.15 + side.z * sgn * 0.8,
            { life: 0.55, size: 0.3, size1: 1.4 + sp * 0.03, alpha: 0.28, color: [0.82, 0.92, 1], drag: 3 });
          if (Math.random() < 0.5) E.chunks.emit(P.x, P.y + 0.12, P.z, -f.x * sp * 0.25 + rnd(1.5), 1.5 + Math.random() * 2.5, -f.z * sp * 0.25 + rnd(1.5),
            { life: 0.4, size: 0.06 + Math.random() * 0.06, size1: 0.03, alpha: 0.75, color: WATER_DROP[2], grav: 22, drag: 0.8 });
        }
      } else if (s === 'wax') {
        // brillo del suelo encerado al patinar
        if (Math.random() < Math.max(0, w.slip - 1.5) * 0.08 * many) {
          E.sparks.emit(P.x + rnd(0.3), P.y + 0.12, P.z + rnd(0.3), rnd(1), 0.6 + Math.random(), rnd(1), { life: 0.35, size: 0.22, size1: 0.02, alpha: 0.7, color: [1, 0.97, 0.85], grav: 0 });
        }
      }
    }
  },
  // ---------- Efectos por coche ----------
  carEffects(car) {
    const E = this.effects;
    const side = new THREE.Vector3(1, 0, 0).applyQuaternion(car.currQuat);
    const near = car.currPos.distanceToSquared(this.player.currPos) < 70 * 70;
    let maxSlip = 0;
    for (let i = 0; i < 4; i++) {
      const w = car.wheelState[i];
      const rear = i >= 2;
      const launching = rear && car.throttle > 0 && car.fwdSpeed < (car.driftMode ? 13 : 6) && car.fwdSpeed > -1 && w.contact;
      const braking = car.braking && car.speed > 10 && w.contact;
      if (w.contact) maxSlip = Math.max(maxSlip, w.slip);
      let mark = 0;
      if (w.contact && w.slip > 3.5) mark = (w.slip - 3) / 6;
      if (braking) mark = Math.max(mark, 0.35);
      // drift: al ir de lado marcan las cuatro (más las traseras), sin huecos
      if (car.driftMode && w.contact && car.speed > 3) {
        const ang = Math.atan2(Math.abs(car.localVel.x), Math.abs(car.fwdSpeed) + 0.5);
        if (ang > 0.15) mark = Math.max(mark, Math.min(0.55, (rear ? 0.2 : 0.08) + ang * (rear ? 0.45 : 0.2)));
      }
      if (launching) mark = Math.max(mark, car.driftMode ? 0.5 * car.launch + 0.15 : 0.25);
      if (car.fx.oil > 0 && w.contact) mark = Math.max(mark, 0.4);
      const tr = car.trail;
      let color = this.trackDef.screech === false ? DIRT_MARK : undefined, lift = car.surface && car.surface !== 'water' ? 0.11 : 0.01; // FIS-36: en tierra, surco marrón
      if (tr && w.contact) {
        const k = tr.t / tr.max, m = tr.a * (0.25 + 0.75 * k) * (car.speed > 1.5 ? 1 : 0);
        if (m > mark * 0.6) { mark = Math.max(mark, m); color = tr.color; }
      }
      if (car.surface === 'wax' && w.contact && w.slip > 2) { mark = Math.max(mark, 0.12); color = WAX_MARK; }
      E.skids.add(car.index * 4 + i, w.point, side, near ? mark : 0, 0.34, color, lift);
      if (!near) continue;
      const amt = (w.contact ? Math.max(0, (w.slip - 4.5) / 8) : 0) + (launching ? (car.driftMode ? 0.9 * car.launch + 0.3 : 0.35) : 0) + (car.drifting && rear && w.contact ? 0.4 : 0);
      if (amt > 0 && Math.random() < amt * (car.isPlayer ? 1 : 0.5)) {
        const v = car.velocity;
        E.smoke.emit(w.point.x, w.point.y + 0.25, w.point.z, v.x * 0.15 + rnd(1), 0.8 + Math.random() * 0.8, v.z * 0.15 + rnd(1), {
          life: 0.9 + Math.random() * 0.7, size: 0.7, size1: 3 + Math.random() * 1.5, alpha: 0.35, color: [0.9, 0.9, 0.92], drag: 2,
        });
      }
      // gotas que caen del coche después de mojarse
      if (car.fx.wet > 0 && car.surface !== 'water' && Math.random() < 0.08) {
        E.chunks.emit(w.point.x, w.point.y + 0.3, w.point.z, car.velocity.x * 0.6, 0, car.velocity.z * 0.6, { life: 0.4, size: 0.06, size1: 0.04, alpha: 0.7, color: WATER_DROP[1], grav: 20 });
      }
    }
    this.surfaceEffects(car, near);
    // humo de escape de los nitro según las vueltas (COC-23); con la cámara del parachoques mirando atrás no se emite
    updateExhaust(car, E.exhaust, FIXED, {
      near, slip: Math.max(0, maxSlip - 3) + (car.braking && car.speed > 8 ? 4 : 0) + (car.launch || 0) * 5,
      hidden: car === this.player && this.camMode === 'bumper' && !!this.controls.lookBack,
    });
    // humo (y algo de fuego) si el coche está muy tocado
    if (near && car.health < 55 && Math.random() < (55 - car.health) / 80) {
      const top = car.currPos.clone().addScaledVector(car.forward, -0.3); top.y += 0.5;
      const dark = car.health < 30;
      E.smoke.emit(top.x + rnd(0.2), top.y, top.z + rnd(0.2), car.velocity.x * 0.2 + rnd(0.5), 1.5 + Math.random(), car.velocity.z * 0.2 + rnd(0.5),
        { life: 1 + Math.random() * 0.6, size: 0.4, size1: 2.2, alpha: dark ? 0.55 : 0.35, color: dark ? [0.15, 0.15, 0.16] : [0.55, 0.55, 0.57], drag: 1.5 });
      if (car.health < 18 && Math.random() < 0.3) E.fire.emit(top.x, top.y, top.z, rnd(0.5), 2, rnd(0.5), { life: 0.3, size: 0.5, size1: 0.1, alpha: 0.9, color: [1, 0.5, 0.15], drag: 2 });
    }
    // chispas eléctricas si un pulso le ha dejado sin motor
    if (car.fx.zap > 0 && near && Math.random() < 0.7) {
      E.sparks.emit(car.currPos.x + rnd(0.8), car.currPos.y + 0.4 + Math.random() * 0.6, car.currPos.z + rnd(0.8), rnd(3), 2 + Math.random() * 3, rnd(3),
        { life: 0.25, size: 0.35, size1: 0.05, alpha: 1, color: [0.45, 0.85, 1], grav: 8 });
    }
    // llamas del turbo
    if (car.fx.boost > 0 && near) {
      const back = car.currPos.clone().addScaledVector(car.forward, -1.2); back.y += 0.15;
      for (let k = 0; k < 2; k++) {
        E.fire.emit(back.x + rnd(0.15), back.y, back.z + rnd(0.15), -car.forward.x * 6 + rnd(1), 0.5, -car.forward.z * 6 + rnd(1),
          { life: 0.22, size: 0.7, size1: 0.15, alpha: 0.9, color: [0.4, 0.7, 1], drag: 2 });
      }
    }
    if (car.isPlayer) {
      // AUD-14: chirrido solo en suelo duro (no en el jardín ni la maqueta, ni sobre agua, barro, arena, cera o aceite)
      const screech = this.trackDef.screech !== false && !car.surface && !(car.fx.oil > 0) && !(car.fx.wet > 0) && !(car.fx.sand > 0);
      this.sfx.update(car.speed || 0, car.throttle, Math.max(0, maxSlip - 3) + (car.braking && car.speed > 8 ? 4 : 0) + (car.launch || 0) * 5 + (car.drifting ? 4 : 0), { max: car.t.maxSpeed, air: car.contacts === 0, screech });
      this.sfx.setSurface?.(car.surface, car.speed || 0, car.contacts === 0);
      if (car.fx.boost > 0) this.trauma = Math.max(this.trauma, 0.12);
    }

    for (const e of car.events) {
      const vol = this.volAt(e.pos);
      if (e.type === 'land') {
        if (car.isPlayer) this.trauma = Math.min(1, this.trauma + e.strength * 0.7);
        this.sfx.hit(e.strength * 0.7 * vol);
        if (!near) continue;
        const n = 10 + Math.round(e.strength * 16);
        for (let k = 0; k < n; k++) {
          const a = (k / n) * Math.PI * 2, sp = 3 + Math.random() * 4 * e.strength;
          E.smoke.emit(e.pos.x + Math.cos(a) * 0.8, 0.2, e.pos.z + Math.sin(a) * 0.8, Math.cos(a) * sp, 0.4 + Math.random(), Math.sin(a) * sp, {
            life: 0.7 + Math.random() * 0.5, size: 0.6, size1: 2.4, alpha: 0.4, color: this.T.dust || [0.82, 0.76, 0.66], drag: 3.5,
          });
        }
      } else if (e.type === 'hit') {
        if (car.isPlayer) { this.trauma = Math.min(1, this.trauma + e.strength * 0.9); vibrate(20 + e.strength * 40); }
        this.sfx.hit(e.strength * vol);
        if (!near) continue;
        const n = 8 + Math.round(e.strength * 24);
        for (let k = 0; k < n; k++) {
          const sp = 6 + Math.random() * 10;
          E.sparks.emit(e.pos.x, e.pos.y, e.pos.z, e.dir.x * sp * 0.3 + rnd(sp * 0.7), 3 + Math.random() * 7, e.dir.z * sp * 0.3 + rnd(sp * 0.7),
            { life: 0.35 + Math.random() * 0.35, size: 0.3, size1: 0.05, alpha: 1, color: [1, 0.65 + Math.random() * 0.3, 0.25], grav: 30, drag: 1 });
        }
      }
    }
    car.events.length = 0;
  },
  burst(pos, color, n) {
    for (let k = 0; k < n; k++) {
      this.effects.sparks.emit(pos.x, pos.y, pos.z, rnd(6), 2 + Math.random() * 6, rnd(6), { life: 0.5, size: 0.35, size1: 0.05, alpha: 1, color, grav: 15 });
    }
  },
};
