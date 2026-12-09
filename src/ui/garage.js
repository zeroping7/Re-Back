import { TRACKS } from '../tracks/index.js';
import { DISCS, discUnlocked, carAllowed } from '../disciplines.js';
import { CARS, carById, upgradesFor, MAX_LEVEL, tractionName, carNeeds, carUnlocked } from '../cars.js';
import { carStats } from '../carstats.js';
import { profile, isOwned, upgradesOf, ownedUpgrades, installedLevel, stepUpgrade, upgradeCost, sellValue, buyCar, sellCar, buyUpgrade, selectCar, carColor, setCarColor, carRim, setCarRim, rimDefault, starsGot, useDisc } from '../profile.js';
import { cupById } from '../cups.js';
import { createColorPicker } from '../colorpicker.js';
import { tuning } from '../tuning.js';
// Garaje: lista de coches por disciplina, compra/venta, mejoras del Taller y colores (COC-25).
// Estado compartido con main.js: G.sel (coche elegido en el garaje) y G.disc (pestaña de disciplina).
export const G = { sel: null, disc: 'race' };

export function createGarage({ $, sfx, room, coins, toast, carPv, leaveGarage, garageReturn }) {
  const statVals = (def, up) => { // COC-07: igual que las tarjetas (medidas reales, 1-5 con decimales)
    const st = carStats(def, G.disc, up);
    return [['Velocidad', st.vel], ['Aceleración', st.acel], ['Manejo', st.manejo]];
  };
  // COC-25: color del coche (selector plegable; los cambios no reconstruyen el garaje para no cortar el arrastre)
  let paintOpen = false, paintPart = 'body', paintT = 0;
  function buildPaint(d, own) {
    const box = $('g-paint'); box.innerHTML = '';
    if (!own) return;
    const cur = () => (paintPart === 'rim' ? carRim(d) || rimDefault(d) : carColor(d));
    const head = document.createElement('button'); head.className = 'paint-head';
    const sw = document.createElement('i'); sw.style.background = carColor(d);
    const sw2 = document.createElement('i'); sw2.style.background = carRim(d) || rimDefault(d);
    head.append(sw, sw2, document.createTextNode(paintOpen ? '🎨 Colores ▴' : '🎨 Colores del coche ▾'));
    head.onclick = () => { sfx.play('click'); paintOpen = !paintOpen; buildPaint(d, own); };
    box.append(head);
    if (!paintOpen) return;
    const seg = document.createElement('div'); seg.className = 'seg cp-tabs';
    for (const [k, t] of [['body', 'Carrocería'], ['rim', 'Llantas']]) {
      const b = document.createElement('button'); b.textContent = t; b.classList.toggle('sel', paintPart === k);
      b.onclick = () => { sfx.play('click'); paintPart = k; buildPaint(d, own); };
      seg.append(b);
    }
    const apply = (hex) => {
      if (paintPart === 'rim') setCarRim(d.id, hex); else setCarColor(d.id, hex);
      sw.style.background = carColor(d); sw2.style.background = carRim(d) || rimDefault(d);
      clearTimeout(paintT); paintT = setTimeout(() => room.showCar(d.id, true), 90); // reconstruye el modelo sin saturar al arrastrar
    };
    box.append(seg, createColorPicker({ value: cur(), onChange: apply, onReset: () => { apply(null); buildPaint(d, own); } }));
    box.scrollIntoView({ block: 'nearest' });
  }
  function buildGarage() {
    // DIS-03: pestañas por disciplina
    const tabs = $('g-tabs'); tabs.innerHTML = '';
    for (const dd of DISCS) {
      const open = discUnlocked(dd.id, profile.cups);
      const b = document.createElement('button');
      b.textContent = `${open ? dd.icon : '🔒'} ${dd.name}`;
      b.classList.toggle('sel', G.disc === dd.id); b.classList.toggle('locked', !open);
      b.addEventListener('click', () => {
        sfx.play('click');
        if (!open) { toast(`🔒 Queda entre los 3 primeros de la ${dd.needsName}`); return; }
        G.disc = dd.id; G.sel = useDisc(G.disc) || CARS.find((x) => carAllowed(x, G.disc)).id; room.showCar(G.sel); buildGarage();
      });
      tabs.append(b);
    }
    if (!G.sel || !carAllowed(carById(G.sel), G.disc)) G.sel = profile.sel[G.disc] && carAllowed(carById(profile.sel[G.disc]), G.disc) ? profile.sel[G.disc] : CARS.find((x) => carAllowed(x, G.disc)).id;
    const inUse = (id) => profile.sel[G.disc] === id;
    const list = $('g-cars'); list.innerHTML = '';
    for (const d of CARS.filter((x) => carAllowed(x, G.disc))) {
      const own = isOwned(d.id), hidden = d.secret && !own;
      const c = document.createElement('button');
      c.className = 'card' + (G.sel === d.id ? ' sel' : '') + (own ? '' : ' locked') + (hidden ? ' secret' : '');
      c.innerHTML = hidden
        ? `${carPv(d)}<b>❓ Secreto</b><small>Consigue todas las estrellas</small><div class="price">⭐ ${starsGot()}/${TRACKS.length}</div>`
        : `${carPv(d)}<b>${own ? '' : '🔒 '}${d.name}</b><small>${d.clase}</small>` +
        (own ? `<div class="own">${inUse(d.id) ? '✔ En uso' : 'Tuyo'}</div>` : `<div class="price">🪙 ${coins(d.price)}${carUnlocked(d, profile.cups) ? '' : ' · ' + cupById(carNeeds(d)).icon}</div>`);
      c.addEventListener('click', () => { G.sel = d.id; sfx.play('click'); room.showCar(d.id); buildGarage(); });
      list.append(c);
    }
    const d = carById(G.sel), own = isOwned(G.sel), up = upgradesOf(G.sel), raw = ownedUpgrades(G.sel); // up = activas, raw = compradas
    $('g-name').textContent = d.name;
    $('g-desc').textContent = d.desc;
    $('g-spec').innerHTML = [
      ['🏷', d.clase], [d.motor === 'Nitro' ? '⛽' : '🔋', d.motor], ['⚙', tractionName(d, tuning.rearBias)],
      ['⚖', `${(d.mass * 0.2).toFixed(1).replace('.', ',')} kg`],
    ].map(([i, t]) => `<span>${i} ${t}</span>`).join('');
    const base = statVals(d, {}), now = statVals(d, up);
    $('g-stats').innerHTML = base.map(([n, v], i) => {
      const b = Math.max(2, Math.min(100, v * 20));
      const u = Math.max(0, Math.min(100 - b, (now[i][1] - v) * 20));
      const num = now[i][1].toFixed(1).replace('.', ',');
      return `<div class="bar"><span>${n}</span><i style="--b:${b}%;--u:${u}%"></i><em>${num}</em></div>`;
    }).join('');
    const act = $('g-actions'); act.innerHTML = '';
    const btn = (label, cls, ok, fn) => { const b = document.createElement('button'); b.innerHTML = label; b.className = cls; b.disabled = !ok; b.onclick = fn; act.append(b); };
    if (d.secret && !own) {
      $('g-name').textContent = '❓ Coche secreto';
      $('g-desc').textContent = `Consigue las ${TRACKS.length} estrellas ocultas en Contrarreloj (llevas ${starsGot()})`;
      btn(`⭐ ${starsGot()}/${TRACKS.length}`, 'buy', false, () => {});
    } else if (!own && !carUnlocked(d, profile.cups)) { // ECO-12
      $('g-desc').textContent = `${d.desc} · 🔒 Queda entre los 3 primeros de la ${cupById(carNeeds(d)).name} para poder comprarlo`;
      btn(`🔒 ${cupById(carNeeds(d)).name} · 🪙 ${coins(d.price)}`, 'buy', false, () => {});
    } else if (!own) {
      btn(`Comprar · 🪙 ${coins(d.price)}`, 'buy', profile.money >= d.price, () => { if (buyCar(d.id, G.disc)) { sfx.play('finish'); buildGarage(); } });
    } else {
      btn(inUse(d.id) ? '✔ En uso' : 'Usar este', 'use', !inUse(d.id), () => { selectCar(d.id, G.disc); sfx.play('click'); if (garageReturn()) leaveGarage(); else buildGarage(); });
      const many = Object.keys(profile.owned).length > 1 && !d.starter; // el regalo de un pack (starter) no se vende
      btn(`Vender · +🪙 ${coins(sellValue(d.id))}`, '', many, () => {
        if (confirm(`¿Vender ${d.name} por ${sellValue(d.id)} monedas?`) && sellCar(d.id)) { sfx.play('pass'); G.sel = useDisc(G.disc) || null; buildGarage(); room.showCar(G.sel); }
      });
    }
    buildPaint(d, own);
    const ups = $('g-ups'); ups.innerHTML = '';
    for (const u of upgradesFor(d)) {
      const lvl = raw[u.id] || 0, cost = upgradeCost(d.id, u.id), ins = installedLevel(d.id, u.id);
      const row = document.createElement('div'); row.className = 'up-row' + (lvl && !ins ? ' off' : '');
      // ● montado · ◌ comprado pero quitado · ○ sin comprar
      row.innerHTML = `<div class="nm">${u.icon} ${u.name}<small>${u.desc}</small></div><div class="pips">${'●'.repeat(ins)}${'◌'.repeat(lvl - ins)}${'○'.repeat(MAX_LEVEL - lvl)}</div>`;
      if (own && lvl) { // UX-23: quitar / poner un nivel de la mejora ya comprada
        const mk = (txt, d2, ok) => {
          const t = document.createElement('button'); t.className = 'tg'; t.textContent = txt; t.disabled = !ok;
          t.onclick = () => { if (stepUpgrade(d.id, u.id, d2)) { sfx.play('click'); buildGarage(); } };
          row.append(t);
        };
        mk('−', -1, ins > 0); mk('+', 1, ins < lvl);
      }
      const b = document.createElement('button');
      b.textContent = cost === null ? 'MÁX' : `🪙 ${coins(cost)}`;
      b.disabled = !own || cost === null || profile.money < cost;
      b.onclick = () => { if (buyUpgrade(d.id, u.id)) { sfx.play('pickup'); buildGarage(); } };
      row.append(b); ups.append(row);
    }
    room.showCar(G.sel); // COC-27: la peana refleja el nivel de suspensión montado
  }

  // ---------- Carrera ----------
  return buildGarage;
}
