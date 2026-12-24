// Das Diner als echter Raum: Außenwand mit Fensteröffnungen, dahinter Boden, Decke, Theke, Hocker, Sitznischen und Lampen.
// Das Licht der Lampen wird mitgerechnet und fällt durch die Scheiben auf den Gehweg. Hineingehen kann man nicht (Tür zu).
import * as THREE from 'three';
import { M } from './masse.js';
const G = M.grund, B = M.bord;

export function dinerBauen(bau, h) {
  const { x0, x1, z0, z1 } = h, D = 0.15, I = 0.1, YB = B + 0.02, YD = 3.3;
  const k = (mat, a0, a1, y0, y1, c0, c1) => bau.box(mat, (a0 + a1) / 2, (y0 + y1) / 2, (c0 + c1) / 2, a1 - a0, y1 - y0, c1 - c0);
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
  k('sitzrot', ta, tb, YB + 0.12, YB + 1.0, tz, tz + 0.55); k('chrom', ta, tb, YB, YB + 0.12, tz + 0.05, tz + 0.5); k('chrom', ta - 0.05, tb + 0.05, YB + 1.0, YB + 1.06, tz - 0.1, tz + 0.7); for (let x = ta; x <= tb; x += 0.6) k('chrom', x - 0.012, x + 0.012, YB + 0.12, YB + 1.0, tz + 0.55, tz + 0.56);
  for (let x = ta + 0.5; x < tb - 0.2; x += 0.85) { const z = tz + 1.05; bau.rohr('chrom', [x, YB, z], [x, YB + 0.03, z], 0.2, 0.19, 18); bau.rohr('chrom', [x, YB, z], [x, YB + 0.66, z], 0.035, 0.035, 10); bau.rohr('chrom', [x, YB + 0.66, z], [x, YB + 0.7, z], 0.19, 0.19, 20); bau.rohr('sitzrot', [x, YB + 0.7, z], [x, YB + 0.78, z], 0.2, 0.17, 20); }
  k('chrom', ta, tb, YB, YB + 0.92, z0 + 0.2, z0 + 0.8); for (const y of [1.5, 1.95]) k('holzhell', ta + 0.3, tb - 3.5, YB + y, YB + y + 0.04, z0 + 0.2, z0 + 0.5);
  let s = 11; const rz = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (const y of [1.54, 1.99]) for (let x = ta + 0.45; x < tb - 3.6; x += 0.13 + rz() * 0.06) { const r = 0.03 + rz() * 0.02, hh = 0.09 + rz() * 0.2; bau.rohr(['porzellan', 'porzellan', 'chrom', 'flasche'][Math.floor(rz() * 4)], [x, YB + y, z0 + 0.35], [x, YB + y + hh, z0 + 0.35], r, r * (0.6 + rz() * 0.5), 10); }
  for (const x of [ta + 1.2, ta + 2.1, tb - 2.4]) { k('chrom', x - 0.3, x + 0.3, YB + 0.92, YB + 1.42, z0 + 0.28, z0 + 0.72); bau.rohr('chrom', [x - 0.13, YB + 1.42, z0 + 0.5], [x - 0.13, YB + 1.62, z0 + 0.5], 0.1, 0.1, 16); bau.rohr('chrom', [x + 0.13, YB + 1.42, z0 + 0.5], [x + 0.13, YB + 1.62, z0 + 0.5], 0.1, 0.1, 16); }
  k('durchreiche', tb - 2.9, tb - 0.9, YB + 1.25, YB + 2.0, z0 + 0.19, z0 + 0.21); for (const y of [1.2, 2.0]) k('chrom', tb - 2.95, tb - 0.85, YB + y, YB + y + 0.05, z0 + 0.2, z0 + 0.42);   // Durchreiche zur Küche: hell
  for (let i = 0; i < 4; i++) { const x = ta + 0.9 + i * 1.75; k('tafel', x - 0.75, x + 0.75, YB + 2.35, YB + 2.95, z0 + 0.2, z0 + 0.24); }
  bau.rohr('chrom', [x1 - 0.21, YB + 2.3, z0 + 4.2], [x1 - 0.25, YB + 2.3, z0 + 4.2], 0.22, 0.22, 28); bau.rohr('porzellan', [x1 - 0.24, YB + 2.3, z0 + 4.2], [x1 - 0.262, YB + 2.3, z0 + 4.2], 0.195, 0.195, 28); k('tafel', x1 - 0.27, x1 - 0.262, YB + 2.3, YB + 2.45, z0 + 4.19, z0 + 4.21); k('tafel', x1 - 0.27, x1 - 0.262, YB + 2.29, YB + 2.31, z0 + 4.2, z0 + 4.3);   // Uhr
  for (const x of [ta + 0.6, ta + 3.1, ta + 5.6, ta + 8.0]) { bau.rohr('porzellan', [x, YB + 1.06, tz + 0.25], [x, YB + 1.09, tz + 0.25], 0.14, 0.17, 20); bau.rohr('flasche', [x + 0.3, YB + 1.06, tz + 0.15], [x + 0.3, YB + 1.24, tz + 0.15], 0.03, 0.02, 10); k('chrom', x + 0.42, x + 0.52, YB + 1.06, YB + 1.2, tz + 0.1, tz + 0.22); }
  // Sitznischen an der Fensterseite zur Querstraße: Bank, Tisch, Bank; über jedem Tisch eine Hängelampe
  const nische = (x, zv, zh) => {
    for (const e of [-1, 1]) { const a = x + e * 0.62; k('sitzrot', Math.min(a, a + e * 0.42), Math.max(a, a + e * 0.42), YB + 0.3, YB + 0.46, zv, zh); k('holzdunkel', Math.min(a, a + e * 0.42), Math.max(a, a + e * 0.42), YB, YB + 0.3, zv, zh); k('sitzrot', Math.min(a + e * 0.34, a + e * 0.46), Math.max(a + e * 0.34, a + e * 0.46), YB + 0.46, YB + 1.12, zv, zh); k('chrom', Math.min(a + e * 0.33, a + e * 0.47), Math.max(a + e * 0.33, a + e * 0.47), YB + 1.12, YB + 1.15, zv, zh); }
    const zm = (zv + zh) / 2; k('porzellan', x - 0.36, x + 0.36, YB + 0.72, YB + 0.76, zv, zh); k('chrom', x - 0.37, x + 0.37, YB + 0.725, YB + 0.755, zv - 0.01, zh + 0.01); bau.rohr('chrom', [x, YB, zm], [x, YB + 0.72, zm], 0.04, 0.04, 10); bau.rohr('chrom', [x, YB, zm], [x, YB + 0.03, zm], 0.24, 0.22, 18);
    k('chrom', x - 0.06, x + 0.06, YB + 0.76, YB + 0.9, zh - 0.2, zh - 0.1); bau.rohr('sitzrot', [x + 0.15, YB + 0.76, zh - 0.15], [x + 0.15, YB + 0.93, zh - 0.15], 0.03, 0.02, 10); bau.rohr('senf', [x + 0.24, YB + 0.76, zh - 0.15], [x + 0.24, YB + 0.93, zh - 0.15], 0.03, 0.02, 10); bau.rohr('porzellan', [x - 0.15, YB + 0.76, zm], [x - 0.15, YB + 0.86, zm], 0.035, 0.045, 14);
    lampe(x, zm);
  };
  const lampe = (x, z) => { bau.rohr('tafel', [x, YB + 1.98, z], [x, YD, z], 0.008, 0.008, 6); bau.rohr('lampenschirm', [x, YB + 1.72, z], [x, YB + 1.95, z], 0.21, 0.07, 22); bau.dazu('dinerbirne', new THREE.SphereGeometry(0.075, 14, 10), new THREE.Matrix4().makeTranslation(x, YB + 1.74, z)); };
  for (const x of [1.6, 3.7, 9.2, 11.3, 13.4]) nische(x0 + x, z1 - 1.55, z1 - 0.35);
  for (const x of [ta + 1, ta + 3.4, ta + 5.8, ta + 8.2, ta + 10.6]) if (x < tb) lampe(x, tz + 0.35);
  for (const x of [2.6, 6.3, 10.0, 13.4]) for (const z of [z0 + 1.35, z0 + 4.3]) { k('dinerlampe', x0 + x - 0.55, x0 + x + 0.55, YD - 0.05, YD + 0.02, z - 0.28, z + 0.28); k('chrom', x0 + x - 0.6, x0 + x + 0.6, YD - 0.03, YD + 0.01, z - 0.33, z + 0.33); }
}
