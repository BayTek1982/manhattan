// Schrift und Zeichen: Jede Tafel ist ein gemaltes Bild auf einer flachen Platte. Die Wörter stehen in woerter.js (freigegeben),
// gezeichnet wird mit den Schriften des Rechners, darum stimmt jeder Buchstabe. Keine echten Marken oder Logos.
import * as THREE from 'three';
import { texture, uv, time, float, vec3, sin, step, fract, uniform, mix } from 'three/tsl';
import { WOERTER } from './woerter.js';
import { gitterLicht } from './licht.js';

const RUND = '"Arial Rounded MT Bold", "Trebuchet MS", Verdana, Arial, sans-serif', GERADE = '"Arial Narrow", "Franklin Gothic Medium", Arial, sans-serif', FEIN = 'Georgia, "Times New Roman", serif', FETT = 'Impact, "Arial Black", Arial, sans-serif';
function leinwand(b, h, punkte = 256) { const c = document.createElement('canvas'); c.height = Math.round(punkte); c.width = Math.round(punkte * b / h); return [c, c.getContext('2d')]; }
function bild(c) { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
// Text so groß, dass er in die Breite passt; gibt die Schriftgröße zurück
function passend(g, text, schrift, hoehe, breite, abstand = 0) { let gr = hoehe; g.letterSpacing = abstand * gr + 'px'; g.font = `${schrift.gewicht || 700} ${gr}px ${schrift.art}`; const w = g.measureText(text).width; if (w > breite) { gr *= breite / w; g.letterSpacing = abstand * gr + 'px'; g.font = `${schrift.gewicht || 700} ${gr}px ${schrift.art}`; } g.textAlign = 'center'; g.textBaseline = 'middle'; return gr; }

// Leuchtröhren: Umriss der Buchstaben als Röhre, heller Kern, farbiger Schein
function neon(text, b, h, farbe, kern, tafel = false) {
  const [c, g] = leinwand(b, h, 256); if (tafel) { g.fillStyle = 'rgba(4,4,7,0.86)'; g.beginPath(); g.roundRect(2, 2, c.width - 4, c.height - 4, c.height * 0.12); g.fill(); }
  const gr = passend(g, text, { art: RUND }, c.height * 0.62, c.width * 0.86, 0.08), x = c.width / 2, y = c.height * 0.52; g.lineJoin = g.lineCap = 'round';
  for (const [dicke, blur, a] of [[0.14, 0.5, 0.35], [0.1, 0.22, 0.7], [0.075, 0.06, 1]]) { g.shadowColor = farbe; g.shadowBlur = gr * blur; g.strokeStyle = farbe; g.globalAlpha = a; g.lineWidth = gr * dicke; g.strokeText(text, x, y); }
  g.shadowBlur = 0; g.globalAlpha = 1; g.strokeStyle = kern; g.lineWidth = gr * 0.03; g.strokeText(text, x, y); return c;
}
// Gemaltes Ladenschild: Grund, Rand, Schrift, etwas Schmutz
const LADEN = [['#12324a', '#e8e2cf', RUND], ['#5a1414', '#f0d9a0', FEIN], ['#1d1d1b', '#d9a441', FETT], ['#e3dccb', '#7a1616', FEIN], ['#262626', '#e6e6e0', GERADE], ['#3a2a1a', '#e9d8b0', FEIN], ['#1f4031', '#f1ead6', RUND], ['#111111', '#d43a2a', FETT]];
function laden(text, b, h, nr) {
  const [grund, schrift, art] = LADEN[nr % LADEN.length], [c, g] = leinwand(b, h, 160); g.fillStyle = grund; g.fillRect(0, 0, c.width, c.height);
  g.strokeStyle = schrift; g.globalAlpha = 0.7; g.lineWidth = 3; g.strokeRect(9, 9, c.width - 18, c.height - 18); g.globalAlpha = 1; g.fillStyle = schrift; if (text) passend(g, text, { art, gewicht: art === FETT ? 400 : 700 }, c.height * 0.56, c.width * 0.8, 0.1); if (text) g.fillText(text, c.width / 2, c.height * 0.53);
  let s = 77 + nr * 13; const zuf = () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;   // Regenläufer und Flecken
  for (let i = 0; i < 60; i++) { g.globalAlpha = 0.05 + zuf() * 0.1; g.fillStyle = zuf() < 0.7 ? '#000' : '#6b5a44'; const x = zuf() * c.width, w = 2 + zuf() * 14; g.fillRect(x, 0, w, c.height * (0.3 + zuf() * 0.7)); }
  g.globalAlpha = 1; return c;
}
// Blechschilder: Straßenname (grün mit weißer Schrift), Einbahnstraße (schwarz mit weißem Pfeil), Parkverbot (weiß mit roter Schrift)
function blech(text, b, h, grund, schrift, rand = true) { const [c, g] = leinwand(b, h, 128); g.fillStyle = grund; g.fillRect(0, 0, c.width, c.height); if (rand) { g.strokeStyle = schrift; g.lineWidth = 5; g.strokeRect(5, 5, c.width - 10, c.height - 10); } g.fillStyle = schrift; passend(g, text, { art: GERADE }, c.height * 0.58, c.width * 0.86, 0.04); g.fillText(text, c.width / 2, c.height * 0.54); return c; }
function einbahn(text, b, h, rechts) {
  const [c, g] = leinwand(b, h, 160), W = c.width, H = c.height; g.fillStyle = '#0c0c0c'; g.fillRect(0, 0, W, H); g.fillStyle = '#eeeeea'; g.save(); if (!rechts) { g.translate(W, 0); g.scale(-1, 1); }
  g.beginPath(); g.moveTo(W * 0.05, H * 0.3); g.lineTo(W * 0.74, H * 0.3); g.lineTo(W * 0.74, H * 0.1); g.lineTo(W * 0.96, H * 0.5); g.lineTo(W * 0.74, H * 0.9); g.lineTo(W * 0.74, H * 0.7); g.lineTo(W * 0.05, H * 0.7); g.closePath(); g.fill(); g.restore();
  g.fillStyle = '#0c0c0c'; passend(g, text, { art: GERADE }, H * 0.3, W * 0.55, 0.06); g.fillText(text, W * (rechts ? 0.4 : 0.6), H * 0.52); return c;
}
function parken(text, b, h) {
  const [c, g] = leinwand(b, h, 384), W = c.width, H = c.height, [a, z] = text.split(' '); g.fillStyle = '#e9e7df'; g.fillRect(0, 0, W, H); g.strokeStyle = '#a3161a'; g.lineWidth = 8; g.strokeRect(8, 8, W - 16, H - 16); g.fillStyle = '#a3161a';
  passend(g, a, { art: GERADE }, H * 0.26, W * 0.78); g.fillText(a, W / 2, H * 0.27); passend(g, z, { art: GERADE }, H * 0.2, W * 0.8); g.fillText(z, W / 2, H * 0.52);
  g.lineWidth = 7; g.beginPath(); g.moveTo(W * 0.22, H * 0.78); g.lineTo(W * 0.78, H * 0.78); g.stroke(); for (const e of [-1, 1]) { g.beginPath(); g.moveTo(W * (0.5 + e * 0.28), H * 0.78); g.lineTo(W * (0.5 + e * 0.2), H * 0.73); g.lineTo(W * (0.5 + e * 0.2), H * 0.83); g.closePath(); g.fill(); } return c;   // Doppelpfeil: gilt in beide Richtungen
}
// Fußgängerampel: erhobene Hand (halt), selbst gezeichnet
function hand_() {
  const [c, g] = leinwand(1, 1, 128), S = 128; g.fillStyle = '#060606'; g.fillRect(0, 0, S, S); g.fillStyle = '#ff6a1a'; g.shadowColor = '#ff5a10'; g.shadowBlur = 8;
  const rund = (x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
  rund(42, 62, 46, 46, 12); [[43, 34, 34], [54, 26, 42], [65, 28, 40], [76, 36, 32]].forEach(([x, y, l]) => rund(x, y, 10, l + 6, 5)); g.save(); g.translate(40, 78); g.rotate(-0.75); rund(-5, -26, 11, 30, 5); g.restore(); return c;
}

// Fußgängerampel: gehende Figur (gehen), weiß, selbst gezeichnet
function figur() {
  const [c, g] = leinwand(1, 1, 128); g.fillStyle = '#060606'; g.fillRect(0, 0, 128, 128); g.strokeStyle = g.fillStyle = '#e6f0ff'; g.shadowColor = '#cfe0ff'; g.shadowBlur = 8; g.lineCap = g.lineJoin = 'round';
  g.beginPath(); g.arc(70, 30, 9, 0, 7); g.fill(); g.lineWidth = 11; g.beginPath(); g.moveTo(66, 46); g.lineTo(60, 76); g.stroke();
  g.lineWidth = 8; for (const w of [[[60, 76], [74, 92], [72, 110]], [[60, 76], [50, 94], [38, 108]], [[65, 50], [80, 62], [88, 74]], [[65, 50], [50, 60], [44, 74]]]) { g.beginPath(); g.moveTo(...w[0]); g.lineTo(...w[1]); g.lineTo(...w[2]); g.stroke(); } return c;
}
// geh[0]: über die Avenue darf man gehen (0 oder 1), geh[1]: über die Querstraße; hand[i]: die Hand ist an (blinkt vor dem Wechsel). main.js stellt sie im Takt der Ampeln.
export const geh = [uniform(0), uniform(0)], hand = [uniform(1), uniform(1)];

export function schilderAnlegen(szene, SCHILDER, licht) {
  const gruppe = new THREE.Group(), fertig = new Map(), platte = new THREE.PlaneGeometry(1, 1); let ladenNr = 0; gruppe.name = 'schilder'; const benutzt = new Map(), handBild = hand_(), figurBild = figur(), dunkel = new THREE.MeshBasicNodeMaterial({ color: 0x050506 }), hellStoff = new THREE.MeshBasicNodeMaterial(); hellStoff.colorNode = vec3(1.5, 1.0, 0.5);
  const leuchtend = (c, kraft, flackern = false) => { const t = bild(c), m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false }), probe = texture(t, uv());
    const an = flackern ? step(0.035, fract(sin(time.mul(0.37).floor().mul(91.7)).mul(437.5))).mul(0.25).add(0.75).mul(sin(time.mul(377)).mul(0.03).add(0.97)) : sin(time.mul(377)).mul(0.02).add(0.98);
    m.colorNode = probe.rgb.mul(float(kraft)).mul(an); m.opacityNode = probe.a; return m; };
  const gemalt = (c, selbst = 0) => { const t = bild(c), m = new THREE.MeshStandardNodeMaterial({ map: t, roughness: 0.6, metalness: 0 }); m.lightMapNode = gitterLicht(licht); if (selbst) m.emissiveNode = texture(t, uv()).rgb.mul(selbst); return m; };
  const fuss = i => { const h = texture(bild(handBild), uv()).rgb.mul(3.2).mul(hand[i]), f = texture(bild(figurBild), uv()).rgb.mul(2.6), m = new THREE.MeshBasicNodeMaterial(); m.colorNode = mix(h, f, geh[i]); return m; };
  // Lampe über einem Ladenschild: dunkles Gehäuse an zwei Armen, darunter ein heller Streifen; das Schild selbst wird von oben her heller
  const lampe = (q, m, t) => { const gr = new THREE.Group(), kasten = new THREE.Mesh(new THREE.BoxGeometry(q.b * 0.82, 0.05, 0.09), dunkel), licht = new THREE.Mesh(new THREE.BoxGeometry(q.b * 0.8, 0.012, 0.05), hellStoff);
    kasten.position.set(0, q.h / 2 + 0.2, 0.3); licht.position.set(0, q.h / 2 + 0.17, 0.3); gr.add(kasten, licht); for (const e of [-1, 1]) { const arm = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.025, 0.3), dunkel); arm.position.set(e * q.b * 0.36, q.h / 2 + 0.2, 0.15); gr.add(arm); }
    gr.position.set(...q.p); gr.rotation.y = Math.atan2(q.n[0], q.n[1]); gruppe.add(gr); m.emissiveNode = texture(t, uv()).rgb.mul(uv().y.mul(uv().y).mul(0.3).add(0.03)).mul(vec3(1, 0.85, 0.6)); };
  const stoff = q => {
    if (q.art === 'laden') {   // jeder Name höchstens einmal je Straßenviertel und höchstens zweimal im Ganzen; die übrigen Tafeln bleiben leer (Laden aufgegeben)
      const nr = ladenNr++, viertel = (q.p[0] > 0 ? 1 : 0) + (q.p[2] > 0 ? 2 : 0); let text = WOERTER.laeden[(nr * 3) % WOERTER.laeden.length]; const schon = benutzt.get(text) || [];
      if (schon.length >= 2 || schon.includes(viertel)) text = ''; else benutzt.set(text, [...schon, viertel]); const m = gemalt(laden(text, q.b, q.h, nr)); if (text && nr % 3 !== 2) lampe(q, m, m.map); return m; }
    if (q.art === 'hand') { const i = q.n[0] ? 0 : 1; if (!fertig.has('hand' + i)) fertig.set('hand' + i, fuss(i)); return fertig.get('hand' + i); }
    if (fertig.has(q.art)) return fertig.get(q.art);
    const m = q.art === 'neonDiner' ? leuchtend(neon(WOERTER.neonDiner, q.b, q.h, '#ff2a1c', '#ffd6c8'), 4.2) : q.art === 'neonOpen' ? leuchtend(neon(WOERTER.neonOpen, q.b, q.h, '#2f5cff', '#d6e2ff'), 4.2, true) : q.art === 'neonStunden' ? leuchtend(neon(WOERTER.neonStunden, q.b, q.h, '#ff7a1a', '#fff0d0', true), 6)
      : q.art === 'strasseAve' ? gemalt(blech(WOERTER.strasseAve, q.b, q.h, '#0c5a36', '#f0f0ea', false), 0.012) : q.art === 'strasseQuer' ? gemalt(blech(WOERTER.strasseQuer, q.b, q.h, '#0c5a36', '#f0f0ea', false), 0.012)
      : q.art === 'einbahnR' ? gemalt(einbahn(WOERTER.einbahn, q.b, q.h, true), 0.012) : q.art === 'einbahnL' ? gemalt(einbahn(WOERTER.einbahn, q.b, q.h, false), 0.012) : q.art === 'parken' ? gemalt(parken(WOERTER.parken, q.b, q.h), 0.008) : null;
    if (!m) throw new Error('Unbekanntes Schild: ' + q.art); fertig.set(q.art, m); return m;
  };
  for (const q of SCHILDER) { const n = new THREE.Mesh(platte, stoff(q)); n.position.set(...q.p); n.rotation.y = Math.atan2(q.n[0], q.n[1]); n.scale.set(q.b, q.h, 1); n.renderOrder = 2; gruppe.add(n); }
  szene.add(gruppe); return gruppe;
}
