import { TUNING_DEFS, GRIP_KEYS } from './tuning.js';
import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
import { createBuilder, clearMatCache, mergeStatic, scaleTrack, WHEEL_RAY_GROUPS } from './tracks/common.js';
import { Car } from './car.js';
import { CARS, carById, carTuning, rivalPool, aiTireLevel } from './cars.js';
import { AIDriver } from './ai.js';
import { Items } from './items.js';
import { Particles, SkidMarks, Ripples } from './effects.js';
import { setupBattle, battleStep, battlePlaces, battleRender, dropStar, BattleDriver } from './battle.js';
import { discTuning, carAllowed, fmtPts } from './disciplines.js';
import { loadGhost, saveGhost, ghostModel, poseAt, ReplayRecorder, GHOST_HZ } from './replay.js';
import { carColor, carRim } from './profile.js';
import { setMirrorText } from './textures.js';
import { modeMethods } from './race/modes.js';
import { surfaceMethods } from './race/surfaces.js';
import { cameraMethods } from './race/camera.js';

export const FIXED = 1 / 60;
const RIVAL_COLORS = ['#ff7a00', '#00b8a9', '#ff4f9a', '#7cb342', '#5c6bc0', '#fdd835', '#8d6e63', '#e53935', '#26c6da', '#ab47bc'];
const RIVAL_NAMES = ['Turbo', 'Pila', 'Zumbi', 'Trasto', 'Muelle', 'Chapa', 'Tuerca', 'Rayo', 'Petardo', 'Clavo'];

// Una carrera completa: escena, física, coches, IA, objetos, vueltas y cámara.
export class Race {
  constructor({ renderer, envMap, sfx, controls, hud, trackDef, carDef, carUpgrades = {}, laps = 3, rivals = 3, difficulty = 1, baseTuning, onFinish, practice = false, star = null, onStar = null, camMode = 'normal', battle = false, rivalPack = null }) {
    this.carUpgrades = carUpgrades;
    this.renderer = renderer; this.sfx = sfx; this.controls = controls; this.hud = hud;
    this.trackDef = trackDef; this.laps = laps; this.baseTuning = baseTuning; this.onFinish = onFinish;
    this.practice = practice;
    this.battle = battle;
    if (battle) this.laps = laps = 999;
    if (trackDef.oneWay) this.laps = laps = 1; // CRW-18: tramo A→B, una sola pasada
    this.disc = battle ? 'race' : (trackDef.disc || 'race'); // DIS-02
    baseTuning = gripFor(baseTuning, this.disc); this.baseTuning = baseTuning; // FIS-47
    if (this.disc === 'obst' && this.carUpgrades.susp) this.carUpgrades = { ...this.carUpgrades, susp: 0 }; // COC-27: en Obstáculos no actúa
    this.simT = 0;
    this.camMode = camMode;
    this.time = 0; this.phase = 'countdown'; this.countdown = 3.2; this.started = false; this.paused = false;
    this.acc = 0; this.trauma = 0; this.clock = 0;

    // ---------- Escena ----------
    const scene = (this.scene = new THREE.Scene());
    scene.environment = envMap;
    this.world = new RAPIER.World({ x: 0, y: -baseTuning.gravity, z: 0 });
    this.world.timestep = FIXED;
    const S = (this.S = trackDef.scale ?? 2);
    const root = new THREE.Group();
    const mirror = (this.mirror = !!trackDef.mirror);
    root.scale.set(mirror ? -S : S, S, S);
    scene.add(root);
    const B = createBuilder(root, this.world, RAPIER, S, { mirror, reverse: !!trackDef.reverse });
    setMirrorText(mirror);
    const T = (this.T = trackDef.build(B));
    setMirrorText(false);
    this.dynamics = B.dynamics;
    scaleTrack(T, S, mirror);
    this.trackKey = trackDef.key || trackDef.id;
    this.circuit = T.circuit;
    this.bounds = T.bounds;
    this.setupLights(T.lights);
    mergeStatic(scene);

    this.camera = new THREE.PerspectiveCamera(62, 1, 0.25, 1400);

    // ---------- Efectos ----------
    this.effects = {
      smoke: new Particles(scene, 700),
      exhaust: new Particles(scene, 420), // humo de escape de los nitro (COC-23), aparte para no pisar el humo de las ruedas
      sparks: new Particles(scene, 400, { additive: true, soft: 0.6 }),
      fire: new Particles(scene, 300, { additive: true, soft: 1 }),
      skids: new SkidMarks(scene, this.disc === 'drift' ? 7000 : 2400), // en drift hay muchas más marcas
      chunks: new Particles(scene, 600, { soft: 0.12 }), // barro y gotas (bordes duros)
      ripples: new Ripples(scene),
    };
    this.flashLight = new THREE.PointLight('#ffb050', 0, 30, 1.5);
    scene.add(this.flashLight);

    // ---------- Coches ----------
    this.cars = [];
    this.states = new Map();
    this.ai = new Map();
    const total = practice ? 1 : rivals + 1;
    // rivales de la clase que toca según la dificultad (como las copas por categorías)
    const disc = this.disc;
    const pool = (rivalPack ? CARS.filter((c) => c.pack === rivalPack) : disc === 'race' ? rivalPool(difficulty) : CARS.filter((c) => carAllowed(c, disc) && !c.secret && !c.pack)).filter((c) => c.id !== carDef.id); // DCO-05 · PAK-02: Copa Calle contra coches del pack
    const rivalDefs = pool.length ? pool : CARS.filter((c) => c.id !== carDef.id && !c.pack);
    for (let i = 0; i < total; i++) {
      const isPlayer = i === total - 1; // el jugador sale el último
      const def = isPlayer ? carDef : rivalDefs[i % rivalDefs.length];
      const skill = isPlayer ? 1 : difficulty * (0.95 + 0.05 * (i / Math.max(1, total - 1)));
      const tuning = discTuning(isPlayer ? carTuning(baseTuning, def, 1, carUpgrades) : carTuning(baseTuningDefaults(baseTuning), def, skill, disc === 'race' ? { ruedas: aiTireLevel(difficulty) } : {}), disc);
      const rim = isPlayer ? carRim(def) : undefined;
      const color = isPlayer ? carColor(def) : RIVAL_COLORS[i % RIVAL_COLORS.length];
      const car = new Car(scene, this.world, RAPIER, def, tuning, { color, rim, index: i, name: isPlayer ? 'Tú' : RIVAL_NAMES[i % RIVAL_NAMES.length] });
      const slot = this.circuit.gridSlot(i);
      car.reset(slot.pos, slot.yaw);
      car.isPlayer = isPlayer;
      car.driftMode = disc === 'drift';
      car.crawl = disc === 'obst';
      if (car.crawl) car.collider.setCollisionGroups((0x0004 << 16) | 0xfffb); // CRW-04: sin choques entre coches
      if (disc !== 'race') car.damageK = disc === 'obst' ? 0.3 : 0.5;
      this.cars.push(car);
      this.states.set(car, { idx: slot.idx, progress: slot.idx - this.circuit.N, laps: 0, finished: false, finishTime: 0, lapStart: 0, lastLap: 0, bestLap: 0, wrongT: 0, place: 0, score: 0, combo: 0, mult: 1, driftT: 0, grace: 0 });
      if (isPlayer) this.player = car;
      else this.ai.set(car, new AIDriver(car, this.circuit, { skill, seed: i + 1, drift: disc === 'drift' }));
    }
    this.playerAI = new AIDriver(this.player, this.circuit, { skill: 1, seed: 99, drift: disc === 'drift' }); // para después de la meta
    if (battle) {
      for (const car of this.cars) if (!car.isPlayer) this.ai.set(car, new BattleDriver(car, this, { skill: difficulty, seed: car.index + 1 }));
      this.playerAI = new BattleDriver(this.player, this, { skill: 1, seed: 99 });
      setupBattle(this);
    }
    this.sfx.setEngine?.(carDef.motor === 'Eléctrico' ? 'electric' : 'nitro', carDef); // AUD-17: la gasolina va como el nitro

    // ---------- Objetos ----------
    this.items = new Items(this);
    if (!practice && disc === 'race') this.items.createPickups(T.itemSpots);
    if (T.itemPoints) this.items.createPickupsAt(T.itemPoints);

    // ---------- Estrella oculta (solo Contrarreloj) ----------
    this.onStar = onStar;
    this.star = practice && star ? this.createStar(star.taken) : null;

    // ---------- Cámara inicial ----------
    this.camDir = new THREE.Vector3().copy(this.player.forward).setY(0).normalize();
    this.camY = this.player.currPos.y + 7;
    this.camDist = 16;
    this.camRay = new RAPIER.Ray({ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 1 });
    this.best = loadBest(this.trackKey);

    // ---------- Fantasma (Contrarreloj) y grabación para la repetición ----------
    this.stepN = 0;
    this.ghostOn = practice || (disc === 'obst' && total === 1); // OBS-03: fantasma también en la contrarreloj de obstáculos
    if (this.ghostOn) {
      this.ghostRec = [];
      this.setGhost(loadGhost(this.trackKey));
    } else this.replayRec = new ReplayRecorder(this);
    this.updatePlaces();
    this.hud.setupMinimap(this.circuit);
  }

  setGhost(g) {
    if (this.ghostMesh) { this.scene.remove(this.ghostMesh); this.ghostMesh = null; }
    this.ghost = g;
    if (!g) return;
    this.ghostMesh = ghostModel(carById(g.car), g.color);
    this.ghostMesh.visible = false;
    this.scene.add(this.ghostMesh);
  }

  // vuelta del jugador en Contrarreloj: si es la mejor, pasa a ser el fantasma
  playerLap(lapTime) {
    const rec = this.ghostRec;
    this.ghostRec = [];
    if (!rec || rec.length < 7 * GHOST_HZ * 3) return;
    if (this.ghost && this.ghost.time <= lapTime) return;
    const frames = Float32Array.from(rec);
    const g = { time: lapTime, car: this.player.def.id, color: this.player.color, frames, n: frames.length / 7 };
    saveGhost(this.trackKey, g);
    this.setGhost(g);
    setTimeout(() => this.hud.message('👻 Nuevo fantasma: tu mejor vuelta', 1.6), 1700);
  }

  setupLights(L) {
    const s = this.scene;
    s.background = new THREE.Color(L.background || '#1b1d2a');
    s.environmentIntensity = L.env ?? 0.35;
    if (L.fog) s.fog = new THREE.Fog(L.fog[0], L.fog[1], L.fog[2]);
    s.add(new THREE.HemisphereLight(...L.hemi));
    const sun = (this.sun = new THREE.DirectionalLight(L.sun.color, L.sun.intensity));
    this.sunOffset = new THREE.Vector3(...L.sun.offset);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    const sc = sun.shadow.camera;
    sc.left = -28; sc.right = 28; sc.top = 28; sc.bottom = -28; sc.near = 1; sc.far = 140;
    sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03;
    s.add(sun, sun.target);
    for (const p of L.points || []) {
      const l = new THREE.PointLight(p.color, p.intensity, p.distance, p.decay);
      l.position.set(...p.pos);
      s.add(l);
    }
  }

  // El sol sigue al coche, pero ajustado a la rejilla de texels del mapa de sombras: si se mueve de forma continua,
  // los bordes y el moteado de las sombras "hormiguean" (parpadeo) al conducir.
  followSun(p) {
    const sc = this.sun.shadow.camera, texel = (sc.right - sc.left) / this.sun.shadow.mapSize.x;
    if (!this._sunAxes) {
      const d = this.sunOffset.clone().normalize();
      const right = new THREE.Vector3(0, 1, 0).cross(d).normalize();
      this._sunAxes = [right, d.clone().cross(right).normalize(), new THREE.Vector3()];
    }
    const [r, u, t] = this._sunAxes;
    t.copy(p);
    t.addScaledVector(r, -(((p.dot(r) % texel) + texel) % texel));
    t.addScaledVector(u, -(((p.dot(u) % texel) + texel) % texel));
    this.sun.target.position.copy(t);
    this.sun.position.copy(t).add(this.sunOffset);
  }

  state(car) { return this.states.get(car); }

  // ---------- Bucle ----------
  update(dt) {
    if (this.paused) return;
    if (this.replay) return this.updateReplay(dt);
    this.clock += dt;
    if (this.phase === 'countdown') {
      const prev = Math.ceil(this.countdown);
      this.countdown -= dt;
      const now = Math.ceil(this.countdown);
      if (now !== prev && now > 0) { this.hud.message(String(now), 0.9, 'big'); this.sfx.play('count'); }
      if (this.countdown <= 0) {
        this.phase = 'race'; this.started = true;
        this.hud.message('¡YA!', 0.9, 'big go');
        this.sfx.play('go');
      }
    }

    const playerInput = this.controls.read(dt);
    if (this.started && this.controls.consumeFire() && this.player.item && this.phase === 'race') this.items.fire(this.player);

    this.acc += dt;
    let steps = 0;
    while (this.acc >= FIXED && steps < 5) {
      this.fixedStep(FIXED, playerInput);
      this.acc -= FIXED; steps++;
    }
    if (steps === 5) this.acc = 0;
    if (this.started) this.time += dt;

    this.T.update?.(this.clock, this);
    this.items.update(dt);
    if (this.star) this.updateStar(dt);
    this.effects.smoke.update(dt); this.effects.exhaust.update(dt); this.effects.sparks.update(dt); this.effects.fire.update(dt); this.effects.chunks.update(dt); this.effects.ripples.update(dt);
    this.flashLight.intensity = Math.max(0, this.flashLight.intensity - dt * 1500);
  }

  fixedStep(dt, playerInput) {
    const hold = { steer: 0, throttle: 0, brake: 0, hold: true };
    for (const car of this.cars) {
      const st = this.state(car);
      let input;
      if (!this.started) input = car.isPlayer ? { ...playerInput, throttle: 0, brake: 0, hold: true } : hold;
      else if (car.isPlayer) input = st.finished || this.autoPlayer ? this.playerAI.update(dt, this, st) : playerInput;
      else input = this.ai.get(car).update(dt, this, st);
      if (st.finished && this.T.finishIdx !== undefined) input = { steer: 0, throttle: 0, brake: 0, hold: true }; // hold: freno sin meter marcha atrás (CRW-27) // CRW-18: tras la meta de un tramo A→B, frenar
      if (!car.isPlayer && this.started && !this.practice && !this.battle && this.disc !== 'drift') {
        const ps = this.state(this.player);
        const diff = (st.progress - ps.progress) / this.circuit.N;
        car.rubber = THREE.MathUtils.clamp(1 - diff * 0.45, 0.9, 1.1);
      }
      car.step(dt, input);
    }
    if (this.started) this.simT += dt;
    this.T.step?.(this.simT, dt); // obstáculos móviles (OBS-05)
    this.world.step();
    for (const car of this.cars) {
      car.afterStep(dt);
      this.trackProgress(car, dt);
      this.zoneEffects(car);
      if (this.disc === 'drift') this.driftStep(car, this.state(car), dt);
      this.carEffects(car);
    }
    if (this.battle) battleStep(this, dt);
    this.updatePlaces();
    // 30 Hz: fantasma y repetición
    if (this.started && (this.stepN++ & 1) === 0) {
      if (this.ghostRec) { const p = this.player.currPos, q = this.player.currQuat; this.ghostRec.push(p.x, p.y, p.z, q.x, q.y, q.z, q.w); }
      this.replayRec?.capture();
    }
  }

  trackProgress(car, dt) {
    const st = this.state(car), c = this.circuit;
    const p = car.currPos;
    if (this.battle) { // arena: sin vueltas ni sentido; solo recolocar si vuelca o se sale del cuarto
      st.idx = c.sampleNear(p.x, p.z).i;
      const b = this.bounds;
      if ((car.upsideTime > 1.4 && !car.fx.stick) || p.y < -4 || Math.abs(p.x) > b.x + 6 || Math.abs(p.z) > b.z + 6) this.respawn(car);
      return;
    }
    const ni = c.nearestFrom(st.idx, p.x, p.z, 8, 20);
    let d = ni - st.idx;
    if (d < -c.N / 2) d += c.N;
    if (d > c.N / 2) d -= c.N;
    st.progress += d; st.idx = ni;

    // CRW-11/17: checkpoints de los obstáculos (solo el jugador, sin aviso)
    const gates = this.T.gates;
    if (gates && car.isPlayer && this.started && !st.finished) {
      while ((st.gateN ?? 0) < gates.length && st.progress >= gates[st.gateN ?? 0].i) {
        st.gateN = (st.gateN ?? 0) + 1; // CRW-17: checkpoint interno, sin aviso
      }
    }

    // vueltas
    if (this.started && !st.finished) {
      const laps = Math.floor((st.progress + (this.T.finishIdx !== undefined ? c.N - this.T.finishIdx : 0)) / c.N); // CRW-18: meta en B
      if (laps > st.laps) {
        st.laps = laps;
        const lapTime = this.time - st.lapStart;
        st.lastLap = lapTime; st.lapStart = this.time;
        if (!st.bestLap || lapTime < st.bestLap) st.bestLap = lapTime;
        if (car.isPlayer && this.ghostOn) this.playerLap(lapTime);
        st.donuts = 0;
        if (car.isPlayer) {
          if (!this.best.lap || lapTime < this.best.lap) { this.best.lap = lapTime; saveBest(this.trackKey, this.best); this.hud.message(`¡Récord de vuelta! ${fmtTime(lapTime)}`, 2); }
        }
        if (!this.practice && st.laps >= this.laps) {
          st.finished = true; st.finishTime = this.time;
          if (car.isPlayer) this.playerFinished();
        } else if (car.isPlayer) {
          if (st.laps === this.laps - 1 && !this.practice) { this.hud.message('¡ÚLTIMA VUELTA!', 1.8, 'big'); this.sfx.play('lap'); }
          else { this.hud.message(`Vuelta ${st.laps + 1}${this.practice ? '' : '/' + this.laps}  ·  ${fmtTime(lapTime)}`, 1.6); this.sfx.play('lap'); }
        }
      }
    }

    // sentido contrario
    if (car.isPlayer && this.started && !st.finished) {
      const s = c.samples[st.idx];
      if (car.forward.x * s.t.x + car.forward.z * s.t.z < -0.4 && car.speed > 4) st.wrongT += dt; else st.wrongT = 0;
      if (st.wrongT > 1.2) { this.hud.message('¡SENTIDO CONTRARIO!', 0.3, 'warn'); if (st.wrongT < 1.22) this.sfx.play('wrong'); }
    }

    // IA atascada sin avanzar
    if (this.started && (!st.finished || (car.isPlayer && this.T.finishIdx === undefined))) { // CRW-31: tras la meta de un tramo A→B el coche se queda sujeto, no se recoloca
      if (st.progress > (st.bestProg ?? -1e9)) { st.bestProg = st.progress; st.noProgT = 0; } else st.noProgT = (st.noProgT || 0) + dt;
      const limit = car.isPlayer && !st.finished && !this.autoPlayer ? 10 : 5;
      if (st.noProgT > limit) { st.noProgT = 0; this.respawn(car); st.bestProg = -1e9; } // CRW-31: tras reaparecer, la cuenta empieza desde la puerta (antes exigía volver al punto del atasco en `limit` s)
    }
    // fuera de la pista (por ejemplo tras una explosión)
    const sc = c.samples[st.idx];
    const lat = Math.abs((p.x - sc.p.x) * sc.n.x + (p.z - sc.p.z) * sc.n.z);
    // (también si está en el suelo por debajo de un puente o una cuesta: se ha caído)
    // CRW-11: foso bajo los puentes y pasarelas: si el coche está por debajo de la plataforma, se ha caído
    const pit = (this.T.pits || []).find((q) => st.idx >= q.i0 && st.idx <= q.i1);
    if ((lat > c.width / 2 + 2 || p.y < sc.p.y - 1.4 || (pit && p.y < (pit.y ?? sc.p.y + pit.top))) && car.contacts > 0) st.offT = (st.offT || 0) + dt; else st.offT = 0;
    // recolocar si vuelca o se sale
    const b = this.bounds;
    if (car.upsideTime > 1.4 || p.y < -4 || Math.abs(p.x) > b.x + 6 || Math.abs(p.z) > b.z + 6 || st.offT > (this.disc === 'obst' ? 0.9 : car.isPlayer ? 2.5 : 1.5)) {
      st.offT = 0;
      this.respawn(car);
    }
  }

  respawn(car) {
    const st = this.state(car), c = this.circuit;
    if (this.disc === 'drift') this.loseCombo(car, st);
    if (this.battle && this.battleState?.holder === car) dropStar(this, car.currPos);
    if (this.battle && this.T.spawns) { // arena: al punto libre más cercano
      const p = car.currPos;
      const sp = this.T.spawns.reduce((a, q) => (q.distanceToSquared(p) < a.distanceToSquared(p) ? q : a));
      car.reset(sp.clone().setY(0.6), Math.atan2(-sp.x, -sp.z));
      if (car.isPlayer) this.trauma = 0;
      return;
    }
    // no recolocar encima de un obstáculo (OBS-02): se retrocede hasta un punto libre
    let ri = st.idx;
    if (this.T.safe && st.progress >= 0) { // CRW-11: se reaparece en la puerta del obstáculo en el que estabas (o tras el último superado)
      let best = null;
      for (const i of this.T.safe) if (i <= ri) best = i;
      if (best !== null) {
        // un rival que falla 3 veces seguidas el mismo obstáculo se salta al siguiente punto seguro (el jugador nunca)
        if (!car.isPlayer) {
          car.rsN = car.rsIdx === best ? (car.rsN || 0) + 1 : 1; car.rsIdx = best;
          if (car.rsN >= 3) { const nx = this.T.safe.find((i) => i > best); if (nx !== undefined) { best = nx; car.rsN = 0; car.rsIdx = null; } }
        }
        ri = best;
      }
    }
    for (let k = 0; k < 14 && (this.T.hazards || []).some((hz) => hz.r > 0 && Math.hypot(hz.pos.x - c.samples[ri].p.x, hz.pos.z - c.samples[ri].p.z) < hz.r + 5); k++) ri = (ri - 1 + c.N) % c.N;
    const s = c.samples[ri];
    // altura real del suelo en ese punto (rampas, cuestas…)
    const ray = new RAPIER.Ray({ x: s.p.x, y: s.p.y + 20, z: s.p.z }, { x: 0, y: -1, z: 0 });
    const hit = this.world.castRay(ray, 40, true, undefined, WHEEL_RAY_GROUPS);
    const pos = s.p.clone();
    if (hit) pos.y = s.p.y + 20 - hit.timeOfImpact + 0.3;
    car.reset(pos, c.yawOf(s.t));
    if (car.isPlayer) this.trauma = 0;
  }

  updatePlaces() {
    if (this.battle && this.battleState) return battlePlaces(this);
    const list = [...this.cars].sort((a, b) => {
      const A = this.state(a), Bs = this.state(b);
      if (this.disc === 'drift') return (Bs.final ?? Bs.score + Bs.combo * Bs.mult) - (A.final ?? A.score + A.combo * A.mult); // DRI-05: por puntos
      if (A.finished && Bs.finished) return A.finishTime - Bs.finishTime;
      if (A.finished) return -1;
      if (Bs.finished) return 1;
      return Bs.progress - A.progress;
    });
    list.forEach((c, i) => { this.state(c).place = i + 1; });
    this.order = list;
  }

  positionRatio(car) { return this.cars.length < 2 ? 0 : (this.state(car).place - 1) / (this.cars.length - 1); }
  carAhead(car) { const p = this.state(car).place; return p > 1 ? this.order[p - 2] : null; }

  playerFinished() {
    const st = this.state(this.player);
    this.phase = 'done';
    this.sfx.play('finish');
    if (this.disc === 'drift') { // DRI-05: se cobra el combo y se proyecta la puntuación de los que no han acabado
      const goal = this.laps * this.circuit.N;
      for (const car of this.cars) {
        const s = this.state(car);
        s.score += s.combo * s.mult; s.combo = 0;
        s.final = s.finished ? s.score : s.score * Math.min(2.5, goal / Math.max(goal * 0.4, s.progress));
      }
      this.updatePlaces();
      if (this.laps === 2 && (!this.best.score || st.final > this.best.score)) this.best.score = st.final; // récord: siempre a 2 vueltas
    }
    const solo = this.cars.length === 1;
    this.hud.message(this.disc === 'drift' ? `¡META! ${fmtPts(st.final)} pts` : solo ? `¡META! ${fmtTime(st.finishTime)}` : `¡META! ${st.place}º`, 3, 'big go');
    if (!this.best.race || st.finishTime < this.best.race) { this.best.race = st.finishTime; }
    this.best.wins = (this.best.wins || 0) + (st.place === 1 && this.cars.length > 1 ? 1 : 0);
    saveBest(this.trackKey, this.best);
    setTimeout(() => { if (this.replayRec) this.replayRec.on = false; this.onFinish?.(this.results()); }, 2500);
  }

  results() {
    return this.order.map((car) => {
      const st = this.state(car);
      return { name: car.name, color: car.color, rim: car.rim, def: car.def.id, player: car.isPlayer, place: st.place, finished: st.finished, time: st.finishTime, best: st.bestLap, laps: st.laps, score: st.final ?? st.score };
    });
  }

  // ---------- Utilidades para objetos ----------
  volAt(pos) { return THREE.MathUtils.clamp(1 - this.player.currPos.distanceTo(pos) / 60, 0, 1); }
  sound(name, pos) { this.sfx.play(name, pos ? this.volAt(pos) : 1); }
  shake(a) { this.trauma = Math.min(1, this.trauma + a); }
  flash(pos) { this.flashLight.position.copy(pos).setY(pos.y + 1.5); this.flashLight.intensity = 400; }

  // ---------- Render ----------
  render(alpha, dt) {
    if (this.replay) return this.renderReplay(dt);
    const S = this.S;
    const mx = this.mirror ? -1 : 1;
    for (const d of this.dynamics) {
      const p = d.body.translation(), r = d.body.rotation();
      d.mesh.position.set(mx * p.x / S, p.y / S, p.z / S);
      d.mesh.quaternion.set(r.x, mx * r.y, mx * r.z, r.w);
    }
    for (const car of this.cars) {
      car.render(this.paused ? 1 : alpha);
      // menos detalle en coches lejanos
      const far = car !== this.player && car.model.position.distanceToSquared(this.camera.position) > 30 * 30;
      for (const m of car.model.userData.detail) m.visible = !far;
    }
    if (this.battle) battleRender(this);
    if (this.ghostMesh) {
      const st0 = this.state(this.player), gt = this.time - st0.lapStart;
      const show = this.started && gt <= this.ghost.time;
      this.ghostMesh.visible = show;
      if (show) poseAt(this.ghostMesh, this.ghost.frames, this.ghost.n, gt);
    }
    this.updateCamera(dt);
    const pp = this.player.model.position;
    this.followSun(pp);
    this.renderer.render(this.scene, this.camera);

    // HUD
    const st = this.state(this.player);
    this.hud.update({
      speed: Math.abs(this.player.fwdSpeed || 0) * 3,
      place: st.place, total: this.cars.length,
      lap: Math.min(this.laps, Math.max(1, st.laps + 1)), laps: this.laps, practice: this.practice,
      lapTime: this.started ? (st.finished ? st.lastLap : this.time - st.lapStart) : 0,
      best: this.best.lap || 0,
      lastLap: st.lastLap || 0,
      item: this.player.item,
      ammo: this.player.ammo || 0,
      health: this.player.health,
      bomb: this.items.bombs.get(this.player)?.t,
      cars: this.cars, player: this.player,
      battle: this.battleState,
      drift: this.disc === 'drift' ? st : null, solo: this.cars.length === 1 && !this.practice, noItems: this.disc !== 'race',
    });
  }

  // ---------- Repetición (UX-12) ----------
  get canReplay() { return !!this.replayRec && this.replayRec.frames.length > GHOST_HZ * 3; }

  resize(w, h, pr) {
    this.camera.aspect = w / h; this.camera.updateProjectionMatrix();
    for (const k of ['smoke', 'exhaust', 'sparks', 'fire', 'chunks']) this.effects[k].setViewport(h * pr);
  }

  applyTuning(base) {
    base = gripFor(base, this.disc);
    this.baseTuning = base;
    this.player.t = discTuning(carTuning(base, this.player.def, 1, this.carUpgrades), this.disc);
    this.player.applyTuning();
    this.world.gravity = { x: 0, y: -base.gravity, z: 0 };
  }

  restartRequestDispose() { this.dispose(); }

  dispose() {
    this.items.dispose();
    const env = this.scene.environment;
    this.scene.traverse((o) => {
      if (o.geometry) o.geometry.dispose();
      const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : [];
      for (const m of ms) {
        for (const k of ['map']) if (m[k] && m[k] !== env) m[k].dispose();
        m.dispose();
      }
    });
    clearMatCache();
    this.world.free();
    this.sfx.stopEngine();
  }
}
Object.assign(Race.prototype, cameraMethods, surfaceMethods, modeMethods); // métodos repartidos en camera.js, surfaces.js, modes.js

// FIS-47: el agarre cambiado en la pausa solo vale en Carrera (y Batalla)
function gripFor(base, disc) {
  if (disc === 'race') return base;
  const b = { ...base };
  for (const d of TUNING_DEFS) if (GRIP_KEYS.includes(d.key)) b[d.key] = d.def;
  return b;
}

// La IA usa el ajuste por defecto (no el del jugador) para no heredar trucos raros
function baseTuningDefaults(base) {
  return { ...base, camDist: base.camDist, camHeight: base.camHeight };
}

export function fmtTime(t) {
  if (!t) return '--:--.--';
  const m = Math.floor(t / 60), s = t - m * 60;
  return `${m}:${s.toFixed(2).padStart(5, '0')}`;
}

function loadBest(id) { try { return JSON.parse(localStorage.getItem('reback.best.' + id) || '{}'); } catch { return {}; } }
function saveBest(id, b) { try { localStorage.setItem('reback.best.' + id, JSON.stringify(b)); } catch { /* nada */ } }
export function getBest(id) { return loadBest(id); }

