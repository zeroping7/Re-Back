import { CARS, carById, UPGRADES, upgradesFor, MAX_LEVEL, carUnlocked, PACKS } from './cars.js';
import { raceReward, upgradeLevelCost, STAR_PRIZE, FIRST_WIN, FIRST_WIN_MIN_CARS, diffTier } from './economy.js';
import { TRACKS } from './tracks/index.js';
import { DISCS, discUnlocked, carAllowed, carDiscs, MEDALS, MEDAL_REPEAT } from './disciplines.js';

// Partida guardada: dinero, coches comprados y sus mejoras
// PLA-10: enlace de pruebas secreto «?rico=<clave>»: dinero infinito, todo desbloqueado y partida aparte (no toca la real)
// Solo se activa con la clave secreta (?rico=<clave>): en el código solo está su huella, no la clave. Es discreción, no seguridad.
const hash = (s) => { let a = 0xdeadbeef, b = 0x41c6ce57; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); } a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909); b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909); return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36); };
export const DEV = (typeof __PREVIEW_RICO__ !== 'undefined' && __PREVIEW_RICO__) || typeof location !== 'undefined' && hash(new URLSearchParams(location.search).get('rico') || '') === '1r3yqn3yy0h';
const DEV_MONEY = 9999999;
const KEY = DEV ? 'reback.profile.dev' : 'reback.profile.v2'; // ECO-14: v2 = economía nueva; si hay partida v1 se conserva (coches, mejoras, copas, dinero)
const OLD_KEY = DEV ? 'reback.profile.dev.none' : 'reback.profile.v1';
const START = { money: 500, owned: { furgo: {}, pulga: {} }, selected: 'pulga', earned: 0, cups: {}, stars: {} };

function load() {
  try {
    const p = JSON.parse(localStorage.getItem(KEY) || localStorage.getItem(OLD_KEY) || 'null');
    if (p && p.owned && Object.keys(p.owned).length) return p;
  } catch { /* nada */ }
  return JSON.parse(JSON.stringify(START));
}
export const profile = load();
for (const id of ['rayo', 'bolido', 'grillo', 'saeta']) delete profile.owned[id]; // coches retirados
if (!Object.keys(profile.owned).length) profile.owned.pulga = {};
if (!profile.owned[profile.selected]) profile.selected = Object.keys(profile.owned)[0];
profile.cups ??= {}; // mejor puesto final en cada copa
profile.stars ??= {}; // estrellas ocultas cogidas por circuito
profile.sel ??= { race: profile.selected };
for (const k in profile.sel) if (!profile.owned[profile.sel[k]]) profile.sel[k] = profile.selected; // último coche usado en cada disciplina (DIS-03)
profile.medals ??= {}; // mejor medalla por circuito en los modos en solitario (DEC-01)
profile.wins ??= {}; // primeras victorias cobradas por circuito y dificultad (ECO-13)
profile.granted ??= {}; // disciplinas cuyo coche básico ya se regaló (DIS-04)

profile.rims ??= {}; // COC-25: color de llantas por coche
profile.paint ??= {}; // COC-25: color elegido por coche (#rrggbb); si falta, el de fábrica
profile.inst ??= {}; // niveles montados por coche y mejora (si falta, todos los comprados)
if (profile.off) { // migración de la versión anterior (mejora entera quitada)
  for (const id in profile.off) for (const u in profile.off[id]) (profile.inst[id] ??= {})[u] = 0;
  delete profile.off;
}

// PAK-01: packs abiertos según las copas
function refreshPacks() { for (const p of Object.values(PACKS)) p.open = DEV || (profile.cups[p.needs] ?? 99) <= 3; }
refreshPacks();

const listeners = new Set();
export function onProfileChange(fn) { listeners.add(fn); }
export function saveProfile() {
  if (DEV) profile.money = DEV_MONEY; // dinero infinito: comprar o vender no lo gasta
  refreshPacks();
  try { localStorage.setItem(KEY, JSON.stringify(profile)); } catch { /* nada */ }
  for (const f of listeners) f(profile);
}

export const carColor = (def) => profile.paint?.[def.id] || def.color;
export function setCarColor(id, hex) {
  if (hex && /^#[0-9a-f]{6}$/i.test(hex)) profile.paint[id] = hex.toLowerCase(); else delete profile.paint[id];
  saveProfile();
}

export const carRim = (def) => profile.rims?.[def.id]; // undefined = las de fábrica
export const rimDefault = (def) => def.rimColor || '#eeeeee';
export function setCarRim(id, hex) {
  if (hex && /^#[0-9a-f]{6}$/i.test(hex)) profile.rims[id] = hex.toLowerCase(); else delete profile.rims[id];
  saveProfile();
}

export const isOwned = (id) => !!profile.owned[id];
// Mejoras compradas (niveles) y montadas (niveles puestos en el coche, 0..comprados)
export const ownedUpgrades = (id) => profile.owned[id] || {};
export function installedLevel(id, upId) {
  const own = ownedUpgrades(id)[upId] || 0, v = profile.inst?.[id]?.[upId];
  return v === undefined ? own : Math.max(0, Math.min(own, v));
}
export function upgradesOf(id) {
  const out = {};
  for (const k of Object.keys(ownedUpgrades(id))) { const l = installedLevel(id, k); if (l) out[k] = l; }
  return out;
}
function setInstalled(id, upId, lvl) {
  const own = ownedUpgrades(id)[upId] || 0;
  lvl = Math.max(0, Math.min(own, lvl));
  profile.inst ??= {};
  const o = (profile.inst[id] ??= {});
  if (lvl >= own) delete o[upId]; else o[upId] = lvl;
  if (!Object.keys(o).length) delete profile.inst[id];
}
// Quita (-1) o pone (+1) un nivel de una mejora ya comprada, sin perder lo pagado
export function stepUpgrade(id, upId, d) {
  const cur = installedLevel(id, upId), next = cur + d;
  if (next < 0 || next > (ownedUpgrades(id)[upId] || 0)) return false;
  setInstalled(id, upId, next);
  saveProfile();
  return true;
}

export function upgradeCost(id, upId) {
  const lvl = ownedUpgrades(id)[upId] || 0;
  if (lvl >= MAX_LEVEL || !upgradesFor(carById(id)).some((u) => u.id === upId)) return null;
  return upgradeLevelCost(carById(id).price, lvl, upId);
}

function spentOn(id) {
  let total = carById(id).price;
  const up = ownedUpgrades(id);
  for (const u of UPGRADES) {
    for (let l = 0; l < (up[u.id] || 0); l++) total += upgradeLevelCost(carById(id).price, l, u.id);
  }
  return total;
}
export const sellValue = (id) => Math.round((spentOn(id) * 0.6) / 50) * 50;

export function buyCar(id, disc) {
  const c = carById(id);
  if (c.secret || isOwned(id) || profile.money < c.price || !carUnlocked(c, profile.cups)) return false;
  profile.money -= c.price;
  profile.owned[id] = {};
  profile.selected = id;
  profile.sel[disc || carDiscs(c)[0]] = id;
  saveProfile();
  return true;
}

export function sellCar(id) {
  if (!isOwned(id) || Object.keys(profile.owned).length <= 1 || carById(id).starter) return false;
  profile.money += sellValue(id);
  delete profile.owned[id];
  if (profile.inst) delete profile.inst[id];
  if (profile.selected === id) profile.selected = Object.keys(profile.owned)[0];
  saveProfile();
  return true;
}

export function buyUpgrade(id, upId) {
  const cost = upgradeCost(id, upId);
  if (cost === null || !isOwned(id) || profile.money < cost) return false;
  profile.money -= cost;
  const inst = installedLevel(id, upId);
  profile.owned[id][upId] = (profile.owned[id][upId] || 0) + 1;
  setInstalled(id, upId, inst + 1); // el nivel nuevo se monta
  saveProfile();
  return true;
}

export function selectCar(id, disc) {
  if (!isOwned(id)) return;
  profile.selected = id;
  profile.sel[disc || carDiscs(carById(id))[0]] = id;
  saveProfile();
}

// DIS-03: al entrar en una disciplina se usa su último coche (o el primero que valga)
export function useDisc(disc) {
  let id = profile.sel[disc];
  if (!id || !isOwned(id) || !carAllowed(carById(id), disc)) id = CARS.find((c) => isOwned(c.id) && carAllowed(c, disc))?.id;
  if (!id) return null;
  if (profile.selected !== id || profile.sel[disc] !== id) { profile.sel[disc] = id; profile.selected = id; saveProfile(); }
  return id;
}

// DIS-04: regala el coche básico de cada disciplina recién abierta. Devuelve las disciplinas nuevas.
export function grantStarters() {
  const out = [];
  for (const d of DISCS) {
    if (!d.starter || profile.granted[d.id] || !discUnlocked(d.id, profile.cups)) continue;
    profile.granted[d.id] = true;
    profile.owned[d.starter] ??= {};
    out.push(d);
  }
  if (out.length) saveProfile();
  return out;
}

// PAK-01: regala el coche de cada pack recién abierto. Devuelve los packs nuevos.
export function grantPacks() {
  refreshPacks();
  const out = [];
  for (const p of Object.values(PACKS)) {
    if (!p.open || profile.granted['pack:' + p.id]) continue;
    profile.granted['pack:' + p.id] = true;
    profile.owned[p.gift] ??= {};
    out.push(p);
  }
  if (out.length) saveProfile();
  return out;
}

// DEC-01: medalla en solitario. Paga cada medalla nueva; repetir sin mejorar da un premio pequeño.
export function awardMedal(key, level) {
  const prev = profile.medals[key] || 0;
  let reward = 0;
  for (let l = prev; l < level; l++) reward += MEDALS[l].prize;
  if (!reward && level > 0) reward = MEDAL_REPEAT[level - 1];
  if (level > prev) profile.medals[key] = level;
  if (reward) addMoney(reward); else saveProfile();
  return { reward, isNew: level > prev };
}

// ECO-13: primera victoria en un circuito y dificultad. Devuelve el premio (0 si ya estaba cobrada)
export function firstWin(trackId, diff, total) {
  if (total < FIRST_WIN_MIN_CARS) return 0;
  const tier = diffTier(diff), key = `${String(trackId).split(':')[0]}:${tier}`;
  if (profile.wins[key]) return 0;
  profile.wins[key] = 1;
  addMoney(FIRST_WIN[tier]);
  return FIRST_WIN[tier];
}

// Guarda el mejor puesto conseguido en una copa
export function setCupResult(id, place) {
  if (!(profile.cups[id] <= place)) { profile.cups[id] = place; saveProfile(); }
}

// Estrella oculta: premio solo la primera vez
export function takeStar(trackId) {
  if (profile.stars[trackId]) return false;
  profile.stars[trackId] = true;
  addMoney(STAR_PRIZE);
  return true;
}
// COC-05: todas las estrellas → coche secreto (devuelve true si se acaba de ganar)
export const starsGot = () => TRACKS.filter((t) => profile.stars[t.id]).length;
export function checkSecret() {
  if (profile.owned.cometa || starsGot() < TRACKS.length) return false;
  profile.owned.cometa = {};
  saveProfile();
  return true;
}

export function addMoney(n) { profile.money += n; profile.earned = (profile.earned || 0) + n; saveProfile(); }

export { CARS, raceReward, STAR_PRIZE };

if (DEV) { // todas las copas abiertas, coches iniciales y el coche secreto
  for (const id of ['bronce', 'plata', 'oro', 'platino', 'derrape', 'trepa']) profile.cups[id] = 1;
  grantStarters();
  for (const c of CARS) if (c.secret) profile.owned[c.id] ??= {};
  saveProfile();
  if (typeof document !== 'undefined') document.title = '🧪 Re-Back · dinero infinito';
}
