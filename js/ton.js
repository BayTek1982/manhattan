// Ton, ganz im Browser erzeugt (keine Tondateien): Regen, fernes Stadtrauschen, Summen der Leuchtschrift, Zischen des Dampfes,
// Schritte auf nassem Boden, Klacken der Ampelschaltung, ab und zu ein Auto in der Ferne. Lautstärke und Richtung folgen dem Besucher.
import { oertlich } from './masse.js';
export class Ton {
  // quellen: { neon: [[x, z], …], dampf: [[x, z], …] }
  constructor(quellen) { Object.assign(this, { quellen, an: true, ctx: null, schrittNr: 0, auto: 12, zustand: null, zeit: 0 }); }
  rauschen(braun) { const c = this.ctx, n = c.sampleRate * 4, b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0); let l = 0; for (let i = 0; i < n; i++) { const w = Math.random() * 2 - 1; if (braun) { l = (l + 0.02 * w) / 1.02; d[i] = l * 3.5; } else d[i] = w; } return b; }
  quelle(puffer) { const q = this.ctx.createBufferSource(); q.buffer = puffer; q.loop = true; q.loopStart = Math.random() * 2; q.start(0, Math.random() * 3); return q; }
  filter(art, f, guete = 0.7) { const n = this.ctx.createBiquadFilter(); n.type = art; n.frequency.value = f; n.Q.value = guete; return n; }
  kette(...k) { for (let i = 0; i < k.length - 1; i++) k[i].connect(k[i + 1]); return k[k.length - 2]; }
  laut(w = 0) { const g = this.ctx.createGain(); g.gain.value = w; return g; }
  // Erst nach einem Klick oder Tippen erlaubt der Browser Ton
  start() {
    if (this.ctx) { if (this.an) this.ctx.resume(); return; }
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return; const c = this.ctx = new C(); this.weiss = this.rauschen(false); this.braun = this.rauschen(true);
    this.haupt = this.laut(0); this.messer = c.createAnalyser(); this.messer.fftSize = 2048; this.haupt.connect(this.messer); this.messer.connect(c.destination); this.haupt.gain.linearRampToValueAtTime(0.9, c.currentTime + 2);
    // Regen: helles Rauschen (Tropfen auf Asphalt) und ein dumpferes darunter (Prasseln auf Blech und Markisen)
    this.regenHell = this.kette(this.quelle(this.weiss), this.filter('highpass', 2200), this.filter('lowpass', 9500), this.laut(0.085), this.haupt);
    this.regenTief = this.kette(this.quelle(this.weiss), this.filter('bandpass', 650, 0.5), this.laut(0.06), this.haupt);
    // Stadt: tiefes Brummen von weit her
    this.stadt = this.kette(this.quelle(this.braun), this.filter('lowpass', 150), this.laut(0.5), this.haupt);
    // Leuchtschrift: Netzbrummen mit Obertönen
    const s1 = c.createOscillator(), s2 = c.createOscillator(); s1.type = 'sawtooth'; s1.frequency.value = 120; s2.type = 'square'; s2.frequency.value = 240.7; s1.start(); s2.start();
    const sf = this.filter('bandpass', 1400, 0.8), s2g = this.laut(0.3); s1.connect(sf); s2.connect(s2g); s2g.connect(sf); this.neonPan = c.createStereoPanner(); this.neonLaut = this.laut(0); this.kette(sf, this.neonLaut, this.neonPan, this.haupt);
    // Dampf: Zischen
    this.dampfPan = c.createStereoPanner(); this.dampfLaut = this.laut(0); this.kette(this.quelle(this.weiss), this.filter('bandpass', 3800, 0.9), this.dampfLaut, this.dampfPan, this.haupt);
    // fernes Auto auf nasser Straße
    this.autoPan = c.createStereoPanner(); this.autoLaut = this.laut(0); this.autoFilter = this.filter('bandpass', 900, 0.6); this.kette(this.quelle(this.weiss), this.autoFilter, this.autoLaut, this.autoPan, this.haupt);
  }
  schalten() { this.an = !this.an; if (this.ctx) this.an ? this.ctx.resume() : this.ctx.suspend(); return this.an; }
  pause(p) { if (this.ctx && this.an) p ? this.ctx.suspend() : this.ctx.resume(); }
  // kurzer Laut aus Rauschen: Schritt oder Klacken
  stoss(f, dauer, laut, art = 'lowpass', pan = 0) { const c = this.ctx, t = c.currentTime, q = c.createBufferSource(); q.buffer = this.weiss; const g = this.laut(0), sp = c.createStereoPanner(); sp.pan.value = pan; g.gain.setValueAtTime(laut, t); g.gain.exponentialRampToValueAtTime(0.0008, t + dauer); this.kette(q, this.filter(art, f, 1.2), g, sp, this.haupt); q.start(t, Math.random() * 3, dauer + 0.05); }
  // Stärke und Seite einer Quelle für den Besucher: [Lautstärke 0..1, links/rechts -1..1]
  ort(l, liste, halb) { let best = [0, 0]; for (const [x, z] of liste) { const dx = x - l.x, dz = z - l.z, d = Math.hypot(dx, dz), v = 1 / (1 + (d / halb) ** 2); if (v > best[0]) best = [v, d < 0.5 ? 0 : (Math.cos(l.gier) * dx - Math.sin(l.gier) * dz) / d * 0.8]; } return best; }
  // jedes Bild: l = Läufer, zustandA = Ampelzustand (1 = Avenue rot)
  bild(dt, l, zustandA) {
    const c = this.ctx; if (!c || !this.an || c.state !== 'running') return; const t = c.currentTime, z = (n, w) => n.setTargetAtTime(w, t, 0.12); this.zeit += dt;
    const boe = 1 + 0.22 * Math.sin(this.zeit * 0.23) + 0.12 * Math.sin(this.zeit * 0.61 + 1); z(this.regenHell.gain, 0.085 * boe); z(this.regenTief.gain, 0.06 * (2 - boe));   // Regen kommt in Schüben
    const [nv, np] = this.ort(l, this.quellen.neon, 5); z(this.neonLaut.gain, 0.05 * nv); z(this.neonPan.pan, np);
    const [dv, dp] = this.ort(l, this.quellen.dampf, 4); z(this.dampfLaut.gain, 0.16 * dv); z(this.dampfPan.pan, dp);
    const nr = Math.floor(l.weg / 0.75); if (nr !== this.schrittNr) { this.schrittNr = nr; if (l.amBoden) { const s = nr % 2 ? 0.12 : -0.12; this.stoss(500 + Math.random() * 250, 0.09, 0.2, 'lowpass', s); this.stoss(3500 + Math.random() * 1500, 0.13, 0.035, 'highpass', s); } }   // Sohle, dann Spritzer
    const zu = zustandA > 0.5; if (this.zustand !== null && zu !== this.zustand) { const d = Math.hypot(...oertlich(l.x, l.z)); this.stoss(1800, 0.03, 0.25 / (1 + d * d / 60), 'bandpass'); } this.zustand = zu;
    this.auto -= dt; if (this.auto < 0) { this.auto = 18 + Math.random() * 30; const seite = Math.random() < 0.5 ? -1 : 1, dauer = 5 + Math.random() * 3, g = this.autoLaut.gain, p = this.autoPan.pan, f = this.autoFilter.frequency;
      g.cancelScheduledValues(t); g.setValueAtTime(0.0001, t); g.linearRampToValueAtTime(0.05, t + dauer * 0.5); g.linearRampToValueAtTime(0.0001, t + dauer); p.setValueAtTime(-0.7 * seite, t); p.linearRampToValueAtTime(0.7 * seite, t + dauer); f.setValueAtTime(700, t); f.linearRampToValueAtTime(1300, t + dauer * 0.5); f.linearRampToValueAtTime(600, t + dauer); }
  }
  // zum Prüfen: mittlere Lautstärke am Ausgang (0 = still)
  pegel() { if (!this.messer) return 0; const d = new Float32Array(this.messer.fftSize); this.messer.getFloatTimeDomainData(d); return Math.sqrt(d.reduce((a, b) => a + b * b, 0) / d.length); }
}
