// Coches disponibles. Los multiplicadores se aplican sobre el ajuste base (panel ⚙).
export const CARS = [
  {
    id: 'chispa', price: 1500, name: 'Chispa', desc: 'Ligero y nervioso', color: '#1e88e5', style: 'buggy', number: '3',
    clase: 'Aficionado', motor: 'Eléctrico', sound: ['e2', 1.12], mass: 7,
    wheelR: 0.28, wheelX: 0.58, wheelZf: 0.72, wheelZr: -0.7,
    mods: { engine: 1.22, maxSpeed: 0.94, grip: 0.97, steer: 1.12, susp: 1 },
    feel: { gf: 0.98, gr: 0.92, steerRate: 1.1, wt: 1.0, po: 0.7, air: 1.3, wheelie: 0.25, roll: 0.85, pitch: 1.1 }, // buggy saltarín, nervioso en asfalto // COC-29
    stats: { vel: 2, acel: 5, manejo: 4 },
  },
  {
    id: 'flecha', noArches: true, disc: ['race', 'drift'], price: 12000, name: 'Flecha', desc: 'Turismo bajo y rapidísimo', color: '#f5c518', style: 'touring', number: '1',
    clase: 'Semi-pro', motor: 'Eléctrico', sound: ['e1', 1.00], mass: 8, rearBias: 70,
    wheelR: 0.24, wheelX: 0.62, wheelZf: 0.78, wheelZr: -0.76,
    mods: { engine: 1.14, maxSpeed: 1.17, grip: 1.1, steer: 0.95, susp: 1.35 },
    feel: { gf: 1.02, steerRate: 1.1, wt: 1.4, po: 0.6, drag: 1.4, aero: 1.8, pitch: 0.7 }, // precisa y estable; soltar gas en curva castiga // COC-29
    stats: { vel: 5, acel: 3, manejo: 3 },
    dk: { p: 0.94, s: 0.96 }, // DRI-17: potencia y giro en Drift (1 = el de siempre)
  },
  {
    id: 'tanque', disc: ['race', 'obst'], price: 3000, name: 'Tanque', desc: 'Monster truck: salta y aguanta', color: '#2e9e44', style: 'truck', number: '9', pattern: 'flames',
    clase: 'Avanzado', motor: 'Nitro', sound: ['n3', 1.05], mass: 11, rearBias: 50,
    wheelR: 0.46, wheelX: 0.66, wheelZf: 0.74, wheelZr: -0.74,
    mods: { engine: 1.1, maxSpeed: 0.92, grip: 1.05, steer: 0.95, susp: 0.75 },
    feel: { gf: 0.97, steerRate: 0.9, wt: 1.3, po: 0.6, roll: 0.5, wheelie: 1, air: 1.3, pitch: 0.7 }, // se inclina, caballitos, salta lejos // COC-29
    stats: { vel: 2, acel: 4, manejo: 3 },
  },
  {
    id: 'formula', price: 18000, name: 'Fórmula', desc: 'Monoplaza: se pega en curva', color: '#d50000', style: 'f1', number: '1', rimColor: '#ffd400',
    clase: 'Pro', motor: 'Nitro', sound: ['n4', 1.00], mass: 7.5, rearBias: 100,
    wheelR: 0.26, wheelX: 0.64, wheelZf: 0.9, wheelZr: -0.68,
    mods: { engine: 1.08, maxSpeed: 1.16, grip: 1.22, steer: 1.0, susp: 1.5 },
    feel: { steerRate: 1.05, wt: 1.0, po: 0.5, aero: 3, lowSteer: 0.8, air: 0.6, pitch: 0.6 }, // se pega cuanto más corre; torpe en lento y en el aire // COC-29
    stats: { vel: 5, acel: 3, manejo: 5 },
  },
  {
    id: 'rally', noArches: true, disc: ['race'], price: 4000, name: 'Rally', desc: 'Compacto, ágil en tierra', color: '#0d47a1', style: 'rally', number: '4', pattern: 'rally', rimColor: '#ffffff',
    clase: 'Avanzado', motor: 'Nitro', sound: ['n1', 1.10], mass: 8.5, rearBias: 60,
    wheelR: 0.26, wheelX: 0.6, wheelZf: 0.74, wheelZr: -0.72,
    mods: { engine: 1.1, maxSpeed: 1.0, grip: 1.0, steer: 1.1, susp: 0.9 },
    feel: { gf: 1.02, gr: 0.98, steerRate: 1.1, wt: 1.1, po: 0.6, air: 1.1, dirt: true }, // 4x4: entra cruzado y sale tirando // COC-29
    stats: { vel: 3, acel: 4, manejo: 4 },
  },
  {
    id: 'furgo', price: 600, name: 'Furgo', desc: 'Furgoneta de pizzas: tranquila pero dura', color: '#fafafa', style: 'van', number: '8', pattern: 'pizza', rimColor: '#9e9e9e',
    clase: 'Novato', motor: 'Eléctrico', sound: ['e3', 0.95], mass: 10,
    wheelR: 0.26, wheelX: 0.6, wheelZf: 0.7, wheelZr: -0.72,
    mods: { engine: 0.95, maxSpeed: 0.92, grip: 1.0, steer: 0.92, susp: 0.85 },
    feel: { gf: 0.93, gr: 1.03, steerRate: 0.9, wt: 0.7, po: 0.3, air: 0.85 }, // noble: subvira y lo perdona todo // COC-29
    stats: { vel: 2, acel: 2, manejo: 2 },
  },
  {
    id: 'pulga', price: 600, name: 'Pulga', desc: 'Bichito redondo, acelera como un rayo', color: '#ff4081', style: 'bubble', number: '2', pattern: 'dots', rimColor: '#ffffff',
    clase: 'Novato', motor: 'Eléctrico', sound: ['e3', 1.20], mass: 6.5,
    wheelR: 0.21, wheelX: 0.52, wheelZf: 0.56, wheelZr: -0.56,
    mods: { engine: 1.32, maxSpeed: 0.88, grip: 1.0, steer: 1.1, susp: 1 },
    feel: { gf: 1.04, gr: 0.97, steerRate: 1.25, wt: 1.0, po: 0.5, pitch: 1.2 }, // gira cerrado, nerviosa a tope // COC-29
    stats: { vel: 1, acel: 4, manejo: 4 },
  },
  // COC-04: coches nuevos
  {
    id: 'morsa', disc: ['race', 'obst'], price: 3500, name: 'Morsa', desc: 'Camión pesado: empuja a todos', color: '#6d4c41', style: 'hauler', number: '12', pattern: 'stripes', rimColor: '#ffcc80',
    clase: 'Avanzado', motor: 'Eléctrico', sound: ['e4', 0.80], mass: 12.5, rearBias: 50,
    wheelR: 0.45, wheelX: 0.66, wheelZf: 0.76, wheelZr: -0.76,
    mods: { engine: 1.04, maxSpeed: 0.96, grip: 1.08, steer: 0.9, susp: 0.72 },
    feel: { gf: 0.95, gr: 1.0, steerRate: 0.75, wt: 0.8, po: 0.4, roll: 0.75, air: 0.7 }, // pesada: cambia de dirección despacio // COC-29
    stats: { vel: 2, acel: 3, manejo: 3 },
  },
  // COC-05: coche secreto, se regala al conseguir todas las estrellas ocultas
  {
    id: 'cometa', price: 20000, secret: true, name: 'Cometa', desc: 'Cohete secreto: se gana con todas las estrellas', color: '#3d5afe', style: 'rocket', number: '0', pattern: 'flames', rimColor: '#ffd400',
    clase: 'Pro', motor: 'Nitro', sound: ['n4', 1.14], mass: 7.5, rearBias: 85,
    wheelR: 0.26, wheelX: 0.6, wheelZf: 0.76, wheelZr: -0.72,
    mods: { engine: 1.18, maxSpeed: 1.18, grip: 1.15, steer: 1.08, susp: 1.2 },
    feel: { gf: 1.02, gr: 0.95, steerRate: 1.2, wt: 1.1, po: 0.6, aero: 1.6 }, // muy rápida, trasera viva // COC-29
    stats: { vel: 5, acel: 5, manejo: 5 },
  },
  // DCO-02: coches de Drift: turismos RC 1:10 de tracción trasera, kit ancho, caída negativa y ruedas duras
  {
    id: 'patin', noArches: true, disc: ['drift'], starter: true, price: 1200, name: 'Patín', desc: 'Descapotable ligero: tu primer coche de drift', color: '#9aa4ae', style: 'roadster', number: '13', pattern: 'carbon', rimColor: '#1b1b1b', spokes: 12, camber: 0.07,
    clase: 'Drift', motor: 'Eléctrico', sound: ['e1', 0.90], mass: 7, rearBias: 100,
    wheelR: 0.26, wheelX: 0.6, wheelZf: 0.66, wheelZr: -0.64,
    mods: { engine: 1.18, maxSpeed: 0.92, grip: 1.0, steer: 1.12, susp: 1.3, rest: 1.3 },
    stats: { vel: 2, acel: 4, manejo: 3 },
    dk: { p: 1.00, s: 0.95 }, // DRI-17: potencia y giro en Drift (1 = el de siempre)
  },
  {
    id: 'humo', disc: ['drift'], price: 3500, name: 'Humo', desc: 'Berlina cuadrada de los 80 con aletas anchas', color: '#1f3b73', style: 'sedan', number: '21', pattern: 'livery', rimColor: '#d7dde2', spokes: 14, camber: 0.08,
    clase: 'Drift', motor: 'Eléctrico', sound: ['e2', 0.95], mass: 8, rearBias: 100,
    wheelR: 0.27, wheelX: 0.66, wheelZf: 0.76, wheelZr: -0.74,
    mods: { engine: 1.28, maxSpeed: 0.98, grip: 1.0, steer: 1.2, susp: 1.3, rest: 1.3 },
    stats: { vel: 3, acel: 4, manejo: 4 },
    dk: { p: 1.00, s: 1.00 }, // DRI-17: potencia y giro en Drift (1 = el de siempre)
  },
  {
    id: 'trompo', noArches: true, disc: ['drift'], price: 6000, name: 'Trompo', desc: 'Compacto de portón bicolor: cambia de lado en un parpadeo', color: '#f2f2f2', style: 'hatch', number: '86', pattern: 'twotone', rimColor: '#2b2b2b', spokes: 6, camber: 0.07,
    clase: 'Drift', motor: 'Eléctrico', sound: ['e1', 1.10], mass: 7.5, rearBias: 100,
    wheelR: 0.26, wheelX: 0.61, wheelZf: 0.72, wheelZr: -0.7,
    mods: { engine: 1.34, maxSpeed: 1.0, grip: 0.96, steer: 1.32, susp: 1.1, rest: 1.3 },
    stats: { vel: 3, acel: 5, manejo: 5 },
    dk: { p: 1.05, s: 1.10 }, // DRI-17: potencia y giro en Drift (1 = el de siempre)
  },
  {
    id: 'bisonte', noArches: true, disc: ['drift'], price: 8500, name: 'Bisonte', desc: 'Deportivo americano con compresor: potencia bruta', color: '#26282c', style: 'muscle', number: '8', pattern: 'yellow', rimColor: '#141414', spokes: 10, camber: 0.06,
    clase: 'Drift', motor: 'Nitro', sound: ['n1', 0.88], mass: 8.5, rearBias: 100,
    wheelR: 0.28, wheelX: 0.65, wheelZf: 0.78, wheelZr: -0.76,
    mods: { engine: 1.45, maxSpeed: 1.06, grip: 1.0, steer: 1.18, susp: 1.3, rest: 1.3 },
    stats: { vel: 4, acel: 5, manejo: 3 },
    dk: { p: 1.14, s: 0.96 }, // DRI-17: potencia y giro en Drift (1 = el de siempre)
  },
  {
    id: 'katana', noArches: true, disc: ['drift'], price: 11000, name: 'Katana', desc: 'Cupé de los 90 con alerón: el rey del derrape', color: '#1e4fd8', style: 'coupe', number: '34', pattern: 'carbon', rimColor: '#e6e6e6', spokes: 5, camber: 0.08,
    clase: 'Drift', motor: 'Nitro', sound: ['n2', 0.90], mass: 8, rearBias: 100,
    wheelR: 0.28, wheelX: 0.65, wheelZf: 0.8, wheelZr: -0.77,
    mods: { engine: 1.42, maxSpeed: 1.08, grip: 1.05, steer: 1.36, susp: 1.35, rest: 1.3 },
    stats: { vel: 5, acel: 5, manejo: 5 },
    dk: { p: 1.10, s: 1.12 }, // DRI-17: potencia y giro en Drift (1 = el de siempre)
  },
  // COC-30: pack «Calle» (coches realistas, diseño propio). PAK-01: se abre con la Copa Plata y regala la Brisa;
  // el resto se compra (el Cierzo pide además la Copa Oro). Corren su propia copa (Copa Calle) contra coches del pack.
  {
    id: 'viento', pack: 'calle', real: 'viento', realScale: 0.65, realHub: -0.236, disc: ['race'], price: 7500,
    name: 'Viento', desc: 'Descapotable deportivo de dos plazas', color: '#b5121b', pattern: 'street', number: '',
    clase: 'Calle', motor: 'Gasolina', sound: ['g1', 1.2], mass: 8.5, rearBias: 100,
    wheelR: 0.214, wheelX: 0.487, wheelZf: 0.78, wheelZr: -0.78,
    mods: { engine: 1.12, maxSpeed: 1.05, grip: 1.04, steer: 1.0, susp: 1.2 },
    feel: { gf: 1.0, gr: 0.94, steerRate: 1.05, wt: 1.1, po: 0.7, pitch: 0.8 }, // tracción trasera viva pero noble
    stats: { vel: 4, acel: 3, manejo: 4 },
  },
  {
    id: 'brio', pack: 'calle', real: 'brio', realScale: 0.65, realHub: -0.236, disc: ['race'], price: 5500,
    name: 'Brío', desc: 'Hot hatch de tres puertas, ágil y nervioso', color: '#1d4fb8', pattern: 'street', number: '',
    clase: 'Calle', motor: 'Gasolina', sound: ['g1', 1.05], mass: 8.2, rearBias: 0,
    wheelR: 0.22, wheelX: 0.513, wheelZf: 0.825, wheelZr: -0.832,
    mods: { engine: 1.1, maxSpeed: 1.0, grip: 1.07, steer: 1.08, susp: 1.15 },
    feel: { gf: 1.04, gr: 1.0, steerRate: 1.12, lowSteer: 1.08, wt: 1.15, po: 0.35, pitch: 0.9 }, // tracción delantera: entra rápido y suelta la trasera al levantar
    stats: { vel: 3, acel: 4, manejo: 5 },
  },
  {
    id: 'cierzo', pack: 'calle', real: 'cierzo', realScale: 0.65, realHub: -0.236, disc: ['race'], price: 11000, needs: 'oro',
    name: 'Cierzo', desc: 'Cupé GT 2+2 de motor delantero: rápido y aplomado', color: '#1d3557', pattern: 'street', number: '',
    clase: 'Calle', motor: 'Gasolina', sound: ['g2', 0.95], mass: 9.2, rearBias: 100,
    wheelR: 0.224, wheelX: 0.535, wheelZf: 0.923, wheelZr: -0.832,
    mods: { engine: 1.14, maxSpeed: 1.1, grip: 1.02, steer: 0.94, susp: 1.25 },
    feel: { gf: 0.98, gr: 1.0, steerRate: 0.95, wt: 1.0, po: 0.6, pitch: 0.75, aero: 1.1 }, // gran turismo: estable a alta velocidad, trasera que se deja llevar con gas
    stats: { vel: 5, acel: 3, manejo: 3 },
  },
  {
    id: 'brisa', pack: 'calle', real: 'brisa', realScale: 0.65, realHub: -0.236, disc: ['race'], price: 5000, starter: true,
    name: 'Brisa', desc: 'Compacto de tres puertas, redondo y fácil', color: '#2a6fb0', pattern: 'street', number: '',
    clase: 'Calle', motor: 'Gasolina', sound: ['g1', 0.92], mass: 8.0, rearBias: 0,
    wheelR: 0.205, wheelX: 0.504, wheelZf: 0.851, wheelZr: -0.851,
    mods: { engine: 1.04, maxSpeed: 0.98, grip: 1.06, steer: 1.05, susp: 1.1 },
    feel: { gf: 1.03, gr: 1.05, steerRate: 1.06, lowSteer: 1.05, wt: 1.05, po: 0.25, pitch: 0.95 }, // tracción delantera tranquila: noble y fácil de llevar
    stats: { vel: 3, acel: 3, manejo: 4 },
  },
  {
    id: 'siroco', pack: 'calle', real: 'siroco', realScale: 0.65, realHub: -0.236, disc: ['race'], price: 9000,
    name: 'Siroco', desc: 'Berlina de rally 4x4: aletas anchas y alerón', color: '#c8102e', pattern: 'street', number: '',
    clase: 'Calle', motor: 'Gasolina', sound: ['g1', 0.8], mass: 9.0, rearBias: 55,
    wheelR: 0.218, wheelX: 0.559, wheelZf: 0.858, wheelZr: -0.864,
    mods: { engine: 1.12, maxSpeed: 1.03, grip: 1.06, steer: 1.04, susp: 0.95 },
    feel: { gf: 1.02, gr: 1.0, steerRate: 1.05, wt: 1.15, po: 0.55, air: 1.15, pitch: 0.9, dirt: true }, // 4x4: entra cruzado, tira al salir y no se descompone en tierra ni charcos
    stats: { vel: 4, acel: 4, manejo: 4 },
  },
  // DCO-03: coches de Obstáculos (camiones lentos, ruedas grandes, mucha suspensión y agarre)
  {
    id: 'cabra', disc: ['obst'], starter: true, price: 1500, name: 'Cabra', desc: 'Tu primer trepador: sube por donde sea', color: '#c9a45c', style: 'jeep', number: '14', pattern: 'stripes', rimColor: '#3e2723',
    clase: 'Trepador', motor: 'Eléctrico', sound: ['e4', 1.12], mass: 10, rearBias: 50,
    wheelR: 0.48, wheelX: 0.67, wheelZf: 0.76, wheelZr: -0.76,
    mods: { engine: 1.05, maxSpeed: 0.8, grip: 1.25, steer: 1.12, susp: 0.72, rest: 1.15 },
    stats: { vel: 1, acel: 3, manejo: 4 },
  },
  {
    id: 'oruga', disc: ['obst'], price: 4500, name: 'Oruga', desc: 'Pesado y pegado al suelo: nada lo mueve', color: '#7cb342', style: 'crawler', number: '40', pattern: 'dots', rimColor: '#fdd835',
    clase: 'Trepador', motor: 'Eléctrico', sound: ['e4', 0.95], mass: 12.5, rearBias: 50,
    wheelR: 0.51, wheelX: 0.68, wheelZf: 0.78, wheelZr: -0.78,
    mods: { engine: 1.2, maxSpeed: 0.84, grip: 1.36, steer: 1.08, susp: 0.68, rest: 1.2 },
    stats: { vel: 2, acel: 4, manejo: 4 },
  },
  {
    id: 'yeti', disc: ['obst'], price: 9000, name: 'Yeti', desc: 'Monstruo blanco: salta, aterriza y sigue', color: '#e1f5fe', style: 'bigfoot', number: '88', pattern: 'flames', rimColor: '#0288d1',
    clase: 'Trepador', motor: 'Nitro', sound: ['n3', 0.85], mass: 11, rearBias: 50,
    wheelR: 0.54, wheelX: 0.69, wheelZf: 0.78, wheelZr: -0.78,
    mods: { engine: 1.36, maxSpeed: 0.9, grip: 1.45, steer: 1.18, susp: 0.64, rest: 1.25 },
    stats: { vel: 3, acel: 5, manejo: 5 },
  },
];

// ordenados de más barato a más caro
CARS.sort((a, b) => a.price - b.price);

export const carById = (id) => CARS.find((c) => c.id === id) || CARS[0];

// PAK-01: packs de coches que se abren con una copa (entre los 3 primeros) y regalan un coche. `open` lo pone profile.js
export const PACKS = { calle: { id: 'calle', name: 'pack «Calle»', icon: '🚦', needs: 'plata', gift: 'brisa', open: false } };
export const packOpen = (def) => !def.pack || PACKS[def.pack].open;

// ECO-12: las clases altas piden copa además del precio (entre los 3 primeros); `needs` en el coche manda
export const CLASS_NEEDS = { 'Semi-pro': 'plata', Pro: 'oro' };
export const carNeeds = (def) => (def.secret ? null : def.needs || CLASS_NEEDS[def.clase] || null);
export const carUnlocked = (def, cups = {}) => { const n = carNeeds(def); return !n || (cups[n] ?? 99) <= 3; };

// Clases (como en las ligas de coches RC) y rivales según la dificultad
export const CLASSES = ['Novato', 'Aficionado', 'Avanzado', 'Semi-pro', 'Pro'];
export function rivalPool(diff) {
  const lo = diff < 0.9 ? 0 : diff < 1 ? 1 : 2, hi = lo === 2 ? 4 : lo + 1;
  return CARS.filter((c) => { if (!(c.disc || ['race']).includes('race')) return false; const k = CLASSES.indexOf(c.clase); return !c.secret && !c.pack && k >= lo && k <= hi; });
}
// Texto de la tracción para la ficha
export function tractionName(def, base = 90) {
  const r = def.rearBias ?? base;
  return r >= 100 ? 'Trasera' : r <= 0 ? 'Delantera' : `4x4 · ${Math.round(r)} % detrás`;
}

// Ajuste final de un coche: base × multiplicadores (× habilidad para la IA)
// Mejoras compradas en el garaje: niveles 0..3 por categoría
export const UPGRADES = [
  { id: 'motor', name: 'Motor', icon: '⚙️', desc: '+7 % aceleración por nivel' },
  { id: 'punta', name: 'Velocidad punta', icon: '💨', desc: '+4,5 % velocidad máx. por nivel' },
  { id: 'ruedas', name: 'Neumáticos', icon: '🛞', desc: '+5 % agarre por nivel' },
  { id: 'direccion', name: 'Dirección', icon: '🎯', desc: '+5 % giro y respuesta por nivel' },
  { id: 'susp', name: 'Suspensión', icon: '🔩', desc: '−8 % altura y +12 % dureza por nivel' }, // COC-27
];
// COC-27: mejoras que admite cada coche (la Suspensión no va en los que solo corren en Obstáculos)
export const upgradesFor = (def) => UPGRADES.filter((u) => u.id !== 'susp' || (def.disc || ['race']).some((d) => d !== 'obst'));
export const SUSP_REST_PER_LVL = 0.08, SUSP_STIFF_PER_LVL = 0.12, SUSP_DAMP_PER_LVL = 0.06;
export const MAX_LEVEL = 3;

// FIS-50: rivales de Carrera con neumáticos mejorados según la dificultad (Difícil y Experto = todo al tope, como el jugador)
export const aiTireLevel = (diff) => (diff >= 1 ? 3 : diff >= 0.9 ? 2 : 1);

// FIS-51: cuánto multiplica cada coche la base de agarre (con mejoras y su carácter); la pausa enseña base × esto
export function gripFactor(def, up = {}) {
  const k = def.mods.grip * (1 + 0.05 * (up.ruedas || 0)), f = def.feel || {};
  return { gripFront: k * (f.gf ?? 1), gripRear: k * (f.gr ?? 1) };
}

export function carTuning(base, def, skill = 1, up = {}) {
  const m = def.mods, L = (k) => up[k] || 0;
  return {
    ...base,
    engine: base.engine * m.engine * skill * (1 + 0.07 * L('motor')),
    maxSpeed: base.maxSpeed * m.maxSpeed * (0.92 + 0.08 * skill) * (1 + 0.045 * L('punta')),
    gripFront: base.gripFront * m.grip * (1 + 0.05 * L('ruedas')),
    gripRear: base.gripRear * m.grip * (1 + 0.05 * L('ruedas')),
    steerMax: base.steerMax * m.steer * (1 + 0.05 * L('direccion')),
    steerSpeed: base.steerSpeed * (1 + 0.05 * L('direccion')),
    suspStiff: base.suspStiff * m.susp * (1 + SUSP_STIFF_PER_LVL * L('susp')),
    suspRest: base.suspRest * (m.rest || 1) * (1 - SUSP_REST_PER_LVL * L('susp')),
    suspComp: base.suspComp * (1 + SUSP_DAMP_PER_LVL * L('susp')),
    suspRelax: base.suspRelax * (1 + SUSP_DAMP_PER_LVL * L('susp')),
    // tracción propia del modelo, relativa al ajuste base (90 % por defecto)
    rearBias: def.rearBias === undefined ? base.rearBias : Math.max(0, Math.min(100, base.rearBias + def.rearBias - 90)),
    // DRI-17: en Drift mandan estos (los lee driftPhysics.js): potencia/empuje, giro del volante y agarre, con las mejoras
    drift: { p: (def.dk?.p ?? 1) * (1 + 0.07 * L('motor')), s: (def.dk?.s ?? 1) * (1 + 0.05 * L('direccion')), g: 1 + 0.05 * L('ruedas') },
  };
}
