// Das Diner als echter Raum: Außenwand mit Fensteröffnungen, dahinter Boden, Decke, Theke, Hocker, Sitznischen und Lampen.
// Das Licht der Lampen wird mitgerechnet und fällt durch die Scheiben auf den Gehweg. Hineingehen kann man nicht (Tür zu).
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { M } from './masse.js';
const G = M.grund, B = M.bord;

export function dinerBauen(bau, h) {
  const { x0, x1, z0, z1 } = h, D = 0.15, I = 0.1, YB = B + 0.02, YD = 3.3;
  const k = (mat, a0, a1, y0, y1, c0, c1) => bau.box(mat, (a0 + a1) / 2, (y0 + y1) / 2, (c0 + c1) / 2, a1 - a0, y1 - y0, c1 - c0);
  // Weiche Kanten, Geschirr und Flaschen als gedrehte Körper
  const rund = (mat, a0, a1, y0, y1, c0, c1, r = 0.03) => bau.dazu(mat, new RoundedBoxGeometry(a1 - a0, y1 - y0, c1 - c0, 3, r), new THREE.Matrix4().makeTranslation((a0 + a1) / 2, (y0 + y1) / 2, (c0 + c1) / 2));
  const dreh = (mat, x, y, z, p, n = 18) => bau.drehkoerper(mat, p, x, y, z, n);
  const becher = (x, y, z, w = 0) => { dreh('porzellan', x, y, z, [[0, 0], [0.031, 0], [0.036, 0.008], [0.04, 0.09], [0.042, 0.095], [0.037, 0.093], [0.034, 0.02], [0, 0.015]]); bau.dazu('porzellan', new THREE.TorusGeometry(0.026, 0.0065, 7, 14), new THREE.Matrix4().makeRotationY(w).setPosition(x + Math.cos(w) * 0.05, y + 0.05, z - Math.sin(w) * 0.05)); };
  const teller = (x, y, z, r = 0.12) => dreh('porzellan', x, y, z, [[0, 0], [r * 0.55, 0], [r * 0.7, 0.006], [r, 0.02], [r * 1.02, 0.024], [r * 0.97, 0.025], [r * 0.65, 0.011], [0, 0.008]], 26);
  const quetsch = (mat, x, y, z) => { dreh(mat, x, y, z, [[0, 0], [0.029, 0], [0.032, 0.006], [0.032, 0.12], [0.027, 0.135], [0.012, 0.142], [0.009, 0.165], [0.003, 0.19], [0, 0.19]], 16); };
  const zucker = (x, y, z) => { dreh('porzellan', x, y, z, [[0, 0], [0.032, 0], [0.036, 0.05], [0.034, 0.1], [0, 0.1]], 14); dreh('chrom', x, y + 0.1, z, [[0.036, 0], [0.036, 0.018], [0.022, 0.04], [0.008, 0.045], [0.006, 0.06], [0, 0.06]], 14); };
  const serviette = (x, y, z) => { rund('chrom', x - 0.055, x + 0.055, y, y + 0.14, z - 0.05, z + 0.05, 0.014); for (const e of [-1, 1]) rund('porzellan', x - 0.036, x + 0.036, y + 0.025, y + 0.115, z + e * 0.05 - 0.004, z + e * 0.05 + 0.004, 0.003); };
  const flasche = (mat, x, y, z, h) => dreh(mat, x, y, z, [[0, 0], [0.034, 0], [0.036, 0.008], [0.036, h * 0.58], [0.028, h * 0.68], [0.013, h * 0.78], [0.012, h * 0.95], [0.015, h * 0.96], [0.015, h], [0, h]], 14);
  // Straßenwände: außen Backstein, innen Putz und Fliesen. Öffnungen: [von, bis] entlang der Wand; Tür bis zum Boden
  const wand = (len, offen, aussen, innen) => {
    let t = 0; for (const [a, b, tuer] of [...offen, [len, len]]) { if (a > t) { aussen(t, a, 0, M.eg); innen(t, a, YB, YD); } if (b > a) { aussen(a, b, B + 3.1, M.eg); innen(a, b, B + 3.1, YD); if (!tuer) { aussen(a, b, 0, B + 0.6); innen(a, b, YB, B + 0.6); } } t = b; }
  };
  const offenW = [[0.5, 5.52], [5.82, 6.82, 1]], offenS = [[0.5, 5.52], [5.82, 6.82, 1], [8.12, 14.6]];
  wand(z1 - z0, offenW, (a, b, y0, y1) => k('ziegel' + h.stein, x0, x0 + D, y0, y1, z0 + a, z0 + b), (a, b, y0, y1) => k('dinerwand', x0 + D, x0 + D + I, y0, y1, z0 + a, z0 + b));
  wand(x1 - x0, offenS, (a, b, y0, y1) => k('ziegel' + h.stein, x0 + a, x0 + b, y0, y1, z1 - D, z1), (a, b, y0, y1) => k('dinerwand', x0 + a, x0 + b, y0, y1, z1 - D - I, z1 - D));
  k('dinerwand', x0, x1, 0, M.eg, z0, z0 + 0.2); k('dinerwand', x1 - 0.2, x1, 0, M.eg, z0, z1); k('dinerboden', x0 + D, x1, 0, YB, z0, z1 - D); k('dinerdecke', x0 + D, x1, YD, M.eg, z0, z1 - D);
  // Scheiben, Sprossen, Türen
  const west = (m, a, b, y0, y1, tief, aus) => k(m, x0 + aus - tief / 2, x0 + aus + tief / 2, y0, y1, z0 + a, z0 + b), sued = (m, a, b, y0, y1, tief, aus) => k(m, x0 + a, x0 + b, y0, y1, z1 - aus - tief / 2, z1 - aus + tief / 2);
  for (const [f, offen] of [[west, offenW], [sued, offenS]]) for (const [a, b, tuer] of offen) {
    const y0 = tuer ? B : B + 0.6, y1 = B + 3.1; f('dinerglas', a, b, y0, y1, 0.012, 0.11);
    for (const [c, d] of [[a, a + 0.07], [b - 0.07, b]]) f('alurahmen', c, d, y0, y1, 0.1, 0.09); f('alurahmen', a, b, y1 - 0.07, y1, 0.1, 0.09); f('alurahmen', a, b, y0, y0 + 0.07, 0.1, 0.09);
    if (tuer) { f('alurahmen', a, b, B + 2.2, B + 2.28, 0.1, 0.09); f('alurahmen', a + 0.07, b - 0.07, B + 0.07, B + 0.32, 0.05, 0.1); f('alurahmen', a + 0.07, b - 0.07, B + 1.02, B + 1.08, 0.06, 0.07); for (const c of [a + 0.07, b - 0.12]) f('alurahmen', c, c + 0.05, B, B + 2.2, 0.05, 0.1); }
    else { const n = Math.round((b - a) / 1.65); for (let i = 1; i < n; i++) f('alurahmen', a + (b - a) * i / n - 0.025, a + (b - a) * i / n + 0.025, y0, y1, 0.07, 0.1); f('stein', a - 0.05, b + 0.05, B + 0.55, B + 0.61, 0.32, 0.06); }
  }
  // Theke mit Edelstahlplatte und Hockern, dahinter die Rückwand mit Borden, Kaffeemaschinen und Tafeln
  const tz = z0 + 2.0, ta = x0 + 2.2, tb = x1 - 1.4;
  k('sitzrot', ta, tb, YB + 0.12, YB + 1.0, tz, tz + 0.55); k('chrom', ta, tb, YB, YB + 0.12, tz + 0.05, tz + 0.5); rund('chrom', ta - 0.05, tb + 0.05, YB + 1.0, YB + 1.06, tz - 0.1, tz + 0.7, 0.022); bau.rohr('chrom', [ta, YB + 0.2, tz + 0.72], [tb, YB + 0.2, tz + 0.72], 0.022, 0.022, 10); for (let x = ta + 0.2; x < tb; x += 1.7) bau.rohr('chrom', [x, YB + 0.2, tz + 0.55], [x, YB + 0.2, tz + 0.72], 0.012, 0.012, 8); for (let x = ta; x <= tb; x += 0.6) k('chrom', x - 0.012, x + 0.012, YB + 0.12, YB + 1.0, tz + 0.55, tz + 0.56);
  for (let x = ta + 0.5; x < tb - 0.2; x += 0.85) { const z = tz + 1.05; dreh('chrom', x, YB, z, [[0, 0], [0.2, 0], [0.2, 0.012], [0.12, 0.035], [0.05, 0.06], [0.034, 0.12], [0.032, 0.62], [0.06, 0.66], [0.17, 0.685], [0.186, 0.69], [0.19, 0.7], [0.19, 0.735], [0, 0.735]], 24); for (const y of [0.705, 0.725]) bau.dazu('chrom', new THREE.TorusGeometry(0.189, 0.006, 6, 26), new THREE.Matrix4().makeRotationX(Math.PI / 2).setPosition(x, YB + y, z)); dreh('sitzrot', x, YB + 0.735, z, [[0.18, 0], [0.196, 0.014], [0.198, 0.032], [0.186, 0.052], [0.15, 0.066], [0.08, 0.074], [0, 0.076]], 26); }
  k('chrom', ta, tb, YB, YB + 0.92, z0 + 0.2, z0 + 0.8); for (const y of [1.5, 1.95]) k('holzhell', ta + 0.3, tb - 3.5, YB + y, YB + y + 0.04, z0 + 0.2, z0 + 0.5);
  let s = 11; const rz = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let x = ta + 0.42; x < tb - 3.6;) {   // Borde: unten Becher und Tellerstapel, oben Flaschen und Gläserreihen
    const a = rz(); if (a < 0.55) { for (let i = 0; i < 4 && x < tb - 3.6; i++, x += 0.115) { becher(x, YB + 1.54, z0 + 0.36, -1.2 + rz() * 0.6); if (a < 0.3) becher(x, YB + 1.64, z0 + 0.36, -1.2 + rz() * 0.6); } x += 0.05; }
    else if (a < 0.8) { x += 0.08; const n = 4 + Math.floor(rz() * 6); for (let i = 0; i < n; i++) teller(x, YB + 1.54 + i * 0.013, z0 + 0.35, 0.11); x += 0.21; } else { zucker(x, YB + 1.54, z0 + 0.36); zucker(x + 0.1, YB + 1.54, z0 + 0.36); x += 0.24; }
  }
  for (let x = ta + 0.42; x < tb - 3.6; x += 0.1 + rz() * 0.05) { const h2 = 0.2 + rz() * 0.09, a = rz(); if (a < 0.72) flasche(['flasche', 'flaschegruen', 'flasche', 'senf', 'sitzrot'][Math.floor(rz() * 5)], x, YB + 1.99, z0 + 0.35, h2); else becher(x, YB + 1.99, z0 + 0.35, 2 + rz()); }
  for (const y of [1.5, 1.95]) { for (let x = ta + 0.5; x < tb - 3.5; x += 1.5) k('eisen', x - 0.012, x + 0.012, YB + y - 0.14, YB + y, z0 + 0.2, z0 + 0.44); }
  // Kaffeemaschinen: Gehäuse, dunkle Blende, Brühköpfe, Glaskannen auf der Warmhalteplatte, oben zwei Kannen
  const kanne = (x, y, z) => { dreh('kaffee', x, y, z, [[0, 0], [0.06, 0], [0.074, 0.02], [0.078, 0.05], [0.066, 0.09], [0.045, 0.12], [0.046, 0.14], [0, 0.14]], 20); dreh('griffschwarz', x, y + 0.14, z, [[0.05, 0], [0.05, 0.014], [0.02, 0.022], [0, 0.022]], 16); bau.dazu('griffschwarz', new THREE.TorusGeometry(0.045, 0.009, 7, 14, Math.PI), new THREE.Matrix4().makeRotationZ(-Math.PI / 2).premultiply(new THREE.Matrix4().makeRotationY(-0.9)).setPosition(x + 0.045, y + 0.08, z + 0.055)); };
  for (const x of [ta + 1.2, ta + 2.1, tb - 2.4]) {
    const y = YB + 0.92; rund('chrom', x - 0.3, x + 0.3, y, y + 0.06, z0 + 0.28, z0 + 0.74, 0.015); rund('chrom', x - 0.3, x + 0.3, y + 0.06, y + 0.5, z0 + 0.28, z0 + 0.5, 0.02); rund('chrom', x - 0.3, x + 0.3, y + 0.32, y + 0.5, z0 + 0.3, z0 + 0.72, 0.025); k('griffschwarz', x - 0.26, x + 0.26, y + 0.35, y + 0.46, z0 + 0.715, z0 + 0.728);
    for (const e of [-0.14, 0.14]) { bau.rohr('griffschwarz', [x + e, y + 0.25, z0 + 0.6], [x + e, y + 0.32, z0 + 0.6], 0.06, 0.075, 18); kanne(x + e, y + 0.06, z0 + 0.6); kanne(x + e, y + 0.5, z0 + 0.52); k('fernrot', x + e - 0.008, x + e + 0.008, y + 0.4, y + 0.416, z0 + 0.728, z0 + 0.732); }
  }
  k('durchreiche', tb - 2.9, tb - 0.9, YB + 1.25, YB + 2.0, z0 + 0.19, z0 + 0.21); for (const y of [1.2, 2.0]) k('chrom', tb - 2.95, tb - 0.85, YB + y, YB + y + 0.05, z0 + 0.2, z0 + 0.42);   // Durchreiche zur Küche: hell
  for (let i = 0; i < 4; i++) { const x = ta + 0.9 + i * 1.75; k('tafel', x - 0.75, x + 0.75, YB + 2.35, YB + 2.95, z0 + 0.2, z0 + 0.24); for (const e of [-1, 1]) { k('holzhell', x - 0.79, x + 0.79, YB + 2.65 + e * 0.32 - 0.022, YB + 2.65 + e * 0.32 + 0.022, z0 + 0.2, z0 + 0.265); k('holzhell', x + e * 0.77 - 0.022, x + e * 0.77 + 0.022, YB + 2.33, YB + 2.97, z0 + 0.2, z0 + 0.264); } }
  bau.rohr('chrom', [x1 - 0.21, YB + 2.3, z0 + 4.2], [x1 - 0.25, YB + 2.3, z0 + 4.2], 0.22, 0.22, 28); bau.rohr('porzellan', [x1 - 0.24, YB + 2.3, z0 + 4.2], [x1 - 0.262, YB + 2.3, z0 + 4.2], 0.195, 0.195, 28); k('tafel', x1 - 0.27, x1 - 0.262, YB + 2.3, YB + 2.45, z0 + 4.19, z0 + 4.21); k('tafel', x1 - 0.27, x1 - 0.262, YB + 2.29, YB + 2.31, z0 + 4.2, z0 + 4.3);   // Uhr
  for (const x of [ta + 0.6, ta + 3.1, ta + 5.6, ta + 8.0]) { const y = YB + 1.06; teller(x, y, tz + 0.3, 0.13); becher(x + 0.2, y, tz + 0.34, 0.6); serviette(x + 0.47, y, tz + 0.16); quetsch('sitzrot', x + 0.6, y, tz + 0.14); quetsch('senf', x + 0.68, y, tz + 0.16); zucker(x + 0.36, y, tz + 0.13); }
  for (const x of [ta + 1.9, ta + 6.9]) { const y = YB + 1.06; dreh('chrom', x, y, tz + 0.25, [[0, 0], [0.09, 0], [0.09, 0.008], [0.018, 0.025], [0.015, 0.1], [0.05, 0.115], [0.17, 0.12], [0.17, 0.13], [0, 0.13]], 26); dreh('holzhell', x, y + 0.13, tz + 0.25, [[0.13, 0], [0.145, 0.012], [0.14, 0.05], [0.12, 0.065], [0.06, 0.072], [0, 0.074]], 26); }   // Kuchen auf dem Ständer
  // Sitznischen an der Fensterseite zur Querstraße: Bank, Tisch, Bank; über jedem Tisch eine Hängelampe
  const nische = (x, zv, zh) => {
    for (const e of [-1, 1]) { const a = x + e * 0.62, von = (p, q) => [Math.min(a + e * p, a + e * q), Math.max(a + e * p, a + e * q)], n = 8, br = (zh - zv) / n;
      rund('sitzrot', ...von(-0.02, 0.4), YB + 0.31, YB + 0.47, zv + 0.01, zh - 0.01, 0.05); k('holzdunkel', ...von(0.03, 0.42), YB, YB + 0.31, zv + 0.02, zh - 0.02); k('chrom', ...von(0.02, 0.03), YB + 0.02, YB + 0.1, zv + 0.02, zh - 0.02);
      for (let i = 0; i < n; i++) rund('sitzrot', ...von(0.33, 0.44), YB + 0.45, YB + 1.12, zv + i * br + 0.002, zv + (i + 1) * br - 0.002, 0.045);   // Lehne aus einzelnen Polsterwülsten
      k('holzdunkel', ...von(0.42, 0.47), YB, YB + 1.13, zv, zh); rund('chrom', ...von(0.32, 0.485), YB + 1.12, YB + 1.15, zv - 0.01, zh + 0.01, 0.012); for (const z of [zv, zh]) k('chrom', ...von(0.4, 0.48), YB, YB + 1.12, z - 0.008, z + 0.008); }
    const zm = (zv + zh) / 2, y = YB + 0.76; rund('tischplatte', x - 0.36, x + 0.36, YB + 0.715, y, zv, zh, 0.02); rund('chrom', x - 0.372, x + 0.372, YB + 0.72, YB + 0.752, zv - 0.012, zh + 0.012, 0.014); dreh('chrom', x, YB, zm, [[0, 0], [0.25, 0], [0.25, 0.012], [0.1, 0.04], [0.042, 0.07], [0.038, 0.68], [0.12, 0.715], [0, 0.715]], 22);
    serviette(x - 0.02, y, zh - 0.13); quetsch('sitzrot', x + 0.11, y, zh - 0.12); quetsch('senf', x + 0.19, y, zh - 0.13); zucker(x - 0.13, y, zh - 0.12); becher(x - 0.2, y, zm + 0.05, 1); if (Math.round(x * 10) % 2) { teller(x + 0.17, y, zm - 0.1, 0.12); becher(x + 0.24, y, zm + 0.16, 3.6); }
    lampe(x, zm);
  };
  const lampe = (x, z) => { bau.rohr('tafel', [x, YB + 1.98, z], [x, YD, z], 0.008, 0.008, 6); dreh('lampenschirm', x, YB + 1.72, z, [[0.205, 0.006], [0.215, 0], [0.216, 0.008], [0.2, 0.05], [0.15, 0.12], [0.085, 0.165], [0.045, 0.185], [0.04, 0.23], [0.012, 0.25], [0, 0.25]], 28); dreh('chrom', x, YB + 1.95, z, [[0.03, 0], [0.03, 0.03], [0.01, 0.05], [0, 0.05]], 12); bau.dazu('dinerbirne', new THREE.SphereGeometry(0.075, 14, 10), new THREE.Matrix4().makeTranslation(x, YB + 1.74, z)); };
  for (const x of [1.6, 3.7, 9.2, 11.3, 13.4]) nische(x0 + x, z1 - 1.55, z1 - 0.35);
  for (const x of [ta + 1, ta + 3.4, ta + 5.8, ta + 8.2, ta + 10.6]) if (x < tb) lampe(x, tz + 0.35);
  for (const x of [2.6, 6.3, 10.0, 13.4]) for (const z of [z0 + 1.35, z0 + 4.3]) { k('dinerlampe', x0 + x - 0.55, x0 + x + 0.55, YD - 0.05, YD + 0.02, z - 0.28, z + 0.28); k('chrom', x0 + x - 0.6, x0 + x + 0.6, YD - 0.03, YD + 0.01, z - 0.33, z + 0.33); }
}
