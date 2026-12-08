// FIS-49/COC-29: cabeceo al arrancar y al frenar por coche (Carrera).  node tests/feelprobe.mjs [coche,...]
const fakeCtx = new Proxy({ getImageData: (x, y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }), createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }) }, { get: (t, k) => (k in t ? t[k] : () => ({ addColorStop() {} })), set: (t, k, v) => ((t[k] = v), true) });
globalThis.document = { createElement: () => ({ width: 0, height: 0, getContext: () => fakeCtx }), getElementById: () => null };
globalThis.localStorage = { getItem: () => null, setItem() {} };

const RAPIER = (await import('@dimforge/rapier3d-compat')).default; await RAPIER.init();
const THREE = await import('three');
const { Car } = await import('../src/car.js');
const { carById, carTuning } = await import('../src/cars.js');
const { tuning } = await import('../src/tuning.js');
for (const id of (process.argv[2]||'pulga,tanque,formula').split(',')) {
  const world = new RAPIER.World({ x: 0, y: -tuning.gravity, z: 0 });
  world.createCollider(RAPIER.ColliderDesc.cuboid(2000, 0.5, 2000).setTranslation(0, -0.5, 0).setFriction(1));
  const car = new Car(new THREE.Scene(), world, RAPIER, carById(id), carTuning(tuning, carById(id), 1, {}));
  car.reset(new THREE.Vector3(0, 0, -1500), 0);
  let input = { steer: 0, throttle: 0, brake: 0 };
  const st = () => { car.step(1/60, input); world.step(); car.afterStep(1/60); };
  for (let i = 0; i < 90; i++) st();
  let maxUp=-9, minUp=9, t=0, out=[];
  input.throttle=1; for (let i=0;i<120;i++){st(); maxUp=Math.max(maxUp,car.forward.y);}
  input.throttle=0; input.brake=1; for (let i=0;i<60;i++){st(); minUp=Math.min(minUp,car.forward.y);}
  console.log(id, 'arranque morro', (Math.asin(maxUp)*57.3).toFixed(1)+'°', 'frenada morro', (Math.asin(minUp)*57.3).toFixed(1)+'°', 'up', car.up.y.toFixed(2));
}
