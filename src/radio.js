// AUD-16 / UX-36: radio con canciones libres (OpenGameArt CC0 / CC-BY y Pixabay License). Es la única música del juego:
// suena en menús y en carrera; el mando solo se ve en carrera. Archivos en public/music/<id>.ogg.

export const TRACKS = [
  { id: 'sin-alma', title: 'Sin Alma', author: 'Nix William Wilson', lic: 'CC-BY 3.0' },
  { id: 'alt-rock', title: 'Alt Rock Song', author: 'Joe Reynolds (Professorlamp)', lic: 'CC-BY 3.0' },
  { id: 'nightshade', title: 'Nightshade', author: 'Sygil', lic: 'CC-BY 4.0' },
  { id: 'not-trash', title: 'I am not Trash, or am I?', author: 'Centurion_of_war', lic: 'CC0' },
  { id: 'punk-sound', title: 'Punk Sound', author: 'bariq18', lic: 'CC-BY 4.0' },
  { id: 'purge', title: 'Purge', author: 'Sygil', lic: 'CC-BY 4.0' },
  { id: 'fuzz-rock', title: 'Classic Fuzz Rock', author: 'Bogart VGM', lic: 'CC-BY 4.0' },
  { id: 'park-dreams', title: 'Park Dreams', author: 'SoundUniverseStudio', lic: 'Pixabay', src: 'Pixabay.com' },
  { id: 'pop-punk', title: 'Pop Punk Rock', author: 'MagpieMusic', lic: 'Pixabay', src: 'Pixabay.com' },
  { id: 'punk-rock', title: 'Punk Rock', author: 'The_Mountain', lic: 'Pixabay', src: 'Pixabay.com' },
  { id: 'grunge-rock', title: 'Grunge Rock', author: 'SigmaMusicArt', lic: 'Pixabay', src: 'Pixabay.com' },
  { id: 'grunge-punk', title: 'Grunge Punk', author: '331music', lic: 'Pixabay', src: 'Pixabay.com' },
];

const VOL = 0.55;
const base = (import.meta.env?.BASE_URL || './') + 'music/';

export class Radio {
  constructor() {
    this.enabled = localStorage.getItem('reback.music') !== '0';
    this.userPaused = false; // no se guarda: al volver a abrir el juego, suena
    this.idx = Number(localStorage.getItem('reback.radioIdx')) || 0;
    this.bad = new Set(); // canciones que no cargan
    this.active = false; // debe sonar (menús o carrera)
    this.inRace = false; // mostrar el mando
    this.menuPaused = false; // pausa del juego
    this.el = null;
    this.ui = null;
  }

  get available() { return this.bad.size < TRACKS.length; }

  mount(parent) {
    const box = document.createElement('div');
    box.id = 'radio';
    box.className = 'hidden';
    box.innerHTML = '<button class="r-btn" data-a="prev" title="Anterior">⏮</button>' +
      '<button class="r-btn" data-a="play" title="Pausar / seguir">⏸</button>' +
      '<div class="r-info"><b></b><small></small></div>' +
      '<button class="r-btn" data-a="next" title="Siguiente">⏭</button>';
    parent.appendChild(box);
    box.addEventListener('click', (e) => {
      const a = e.target.closest('[data-a]')?.dataset.a;
      if (a === 'prev') this.step(-1);
      else if (a === 'next') this.step(1);
      else if (a === 'play') this.toggle();
    });
    this.ui = box;
    // el navegador no deja sonar audio hasta el primer toque: reintenta en cada toque
    addEventListener('pointerdown', () => this._sync(), true);
    // con la app en segundo plano, callada (también en menús)
    document.addEventListener('visibilitychange', () => this._sync());
    // comprobar de antemano qué canciones existen (si no hay ninguna, se usa la música procedimental)
    this.ready = Promise.all(TRACKS.map((t) => fetch(base + t.id + '.ogg', { method: 'HEAD' })
      .then((r) => { if (!r.ok || /html/.test(r.headers.get('content-type') || '')) this.bad.add(t.id); })
      .catch(() => { /* sin red: ya fallará al reproducir */ })));
  }

  _audio() {
    if (this.el) return this.el;
    const el = (this.el = new Audio());
    el.preload = 'auto';
    el.volume = VOL;
    el.addEventListener('ended', () => this.step(1));
    el.addEventListener('error', () => {
      this.bad.add(TRACKS[this.idx].id);
      if (!this.available) { this.stop(); return; }
      this.step(1);
    });
    return el;
  }

  _load() {
    const t = TRACKS[this.idx];
    localStorage.setItem('reback.radioIdx', String(this.idx));
    const el = this._audio();
    el.src = base + t.id + '.ogg';
    this._paint();
  }

  _sync() {
    const el = this.el;
    if (!el) return;
    const want = this.active && this.enabled && !this.userPaused && !this.menuPaused && !document.hidden;
    if (want && el.paused) el.play().catch(() => { /* el navegador lo bloqueó: espera a otro toque */ });
    if (!want && !el.paused) el.pause();
    this._paint();
  }

  _paint() {
    if (!this.ui) return;
    const t = TRACKS[this.idx];
    this.ui.querySelector('b').textContent = t.title;
    this.ui.querySelector('small').textContent = t.author;
    this.ui.querySelector('[data-a="play"]').textContent = this.userPaused ? '▶' : '⏸';
    this.ui.classList.toggle('hidden', !(this.active && this.inRace && this.enabled && this.available));
  }

  _go(inRace) {
    if (!this.available) return;
    this.active = true; this.inRace = inRace; this.menuPaused = false;
    if (this.bad.has(TRACKS[this.idx].id)) { this.step(1); return; }
    if (!this.el || !this.el.src) this._load();
    this._sync();
  }

  // en carrera (con mando) y en menús (sin mando); la canción sigue sin cortarse al pasar de uno a otro
  start() { this._go(true); }

  menu() { this._go(false); }

  stop() { this.active = false; this._sync(); }

  setPaused(on) { this.menuPaused = on; this._sync(); }

  setEnabled(on) { this.enabled = on; this._sync(); }

  toggle() {
    this.userPaused = !this.userPaused;
    this._sync();
  }

  step(d) {
    if (!this.available) return;
    let i = this.idx;
    do { i = (i + d + TRACKS.length) % TRACKS.length; } while (this.bad.has(TRACKS[i].id));
    this.idx = i;
    this._load();
    this._sync();
  }
}
