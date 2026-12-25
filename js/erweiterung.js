// Eigene Stücke der neuen Straßen: Abgang zur U-Bahn und Baugerüst über dem Gehweg. Alles ohne Schrift.
import * as THREE from 'three';
import { M, ABGANG, GERUESTE, geruestPfosten } from './masse.js';
const B = M.bord, T = ABGANG;

// Loch im Gehweg für die Treppe; Form in (x, -z), Nullpunkt bei ox, oz
export const ABGANG_LOCH = (ox, oz) => new THREE.Path([[T.x0, T.z0], [T.x0, T.z1], [T.x1, T.z1], [T.x1, T.z0]].map(([x, z]) => new THREE.Vector2(x - ox, -(z - oz))));

// Treppe nach unten zwischen gefliesten Wänden, unten ein geschlossenes Gittertor vor dem erleuchteten Gang; oben Geländer und zwei grüne Kugellampen
export function abgang(bau) {
  const mx = (T.x0 + T.x1) / 2, b = T.x1 - T.x0, n = 16, h = (T.tief + B) / n, t = 0.285, k = (m, x0, x1, y0, y1, z0, z1) => bau.box(m, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, x1 - x0, y1 - y0, z1 - z0), zt = T.z0 + n * t;
  for (let i = 1; i <= n; i++) { const y = B - i * h, z = T.z0 + (i - 1) * t; k('stein', T.x0, T.x1, y - 0.3, y, z, z + t + 0.02); k('griff', T.x0 + 0.05, T.x1 - 0.05, y, y + 0.006, z + t - 0.06, z + t - 0.01); }   // Stufen mit Metallkante
  k('stein', T.x0, T.x1, -T.tief - 0.2, -T.tief, zt, T.z1 + 3);
  for (const e of [-1, 1]) { const x = e < 0 ? T.x0 : T.x1; k('fliese', Math.min(x, x + e * 0.15), Math.max(x, x + e * 0.15), -T.tief, B - 0.01, T.z0, T.z1); k('fliese', Math.min(x, x + e * 0.15), Math.max(x, x + e * 0.15), -T.tief, -0.55, T.z1, T.z1 + 3); bau.rohr('griff', [x - e * 0.07, B + 0.75, T.z0 + 0.1], [x - e * 0.07, -T.tief + 0.9, zt], 0.02, 0.02, 10); }
  k('fliese', T.x0, T.x1, -0.55, B - 0.01, T.z1, T.z1 + 0.15); k('fliese', T.x0, T.x1, -0.6, -0.5, T.z1 + 0.15, T.z1 + 3); k('fliese', T.x0, T.x1, -T.tief, -0.55, T.z1 + 2.9, T.z1 + 3); k('abganglicht', mx - 0.12, mx + 0.12, -0.64, -0.6, T.z1 + 0.6, T.z1 + 1.9);
  for (let i = 0; i <= 14; i++) bau.rohr('eisen', [T.x0 + 0.04 + i * (b - 0.08) / 14, -T.tief, T.z1 + 0.05], [T.x0 + 0.04 + i * (b - 0.08) / 14, -0.55, T.z1 + 0.05], 0.011, 0.011, 8); for (const y of [-T.tief + 0.12, -T.tief + 1.1, -0.65]) k('eisen', T.x0, T.x1, y - 0.025, y + 0.025, T.z1 + 0.03, T.z1 + 0.07);
  // Geländer auf drei Seiten auf niedrigem Steinsockel
  const zaun = (x0, z0, x1, z1) => { const l = Math.hypot(x1 - x0, z1 - z0), m = Math.round(l / 0.13), q = (f, y) => [x0 + (x1 - x0) * f, y, z0 + (z1 - z0) * f]; for (const [y, r] of [[1.12, 0.028], [0.98, 0.014], [0.38, 0.014]]) bau.rohr('gitter', q(0, y), q(1, y), r, r, 8); for (let i = 0; i <= m; i++) { const dick = i % 12 === 0 || i === m; bau.rohr('gitter', q(i / m, B + 0.12), q(i / m, dick ? 1.2 : 0.98), dick ? 0.03 : 0.009, dick ? 0.03 : 0.009, 8); if (dick) bau.dazu('gitter', new THREE.SphereGeometry(0.045, 12, 8), new THREE.Matrix4().makeTranslation(...q(i / m, 1.23))); } };
  const a0 = T.x0 - 0.07, a1 = T.x1 + 0.07, c1 = T.z1 + 0.07; k('stein', a0 - 0.07, a0 + 0.05, B, B + 0.13, T.z0, c1 + 0.07); k('stein', a1 - 0.05, a1 + 0.07, B, B + 0.13, T.z0, c1 + 0.07); k('stein', a0, a1, B, B + 0.13, c1 - 0.05, c1 + 0.07);
  zaun(a0, T.z0, a0, c1); zaun(a1, T.z0, a1, c1); zaun(a0, c1, a1, c1);
  for (const x of [a0, a1]) { bau.rohr('gitter', [x, B, T.z0], [x, B + 0.35, T.z0], 0.09, 0.07, 14); bau.rohr('gitter', [x, B + 0.35, T.z0], [x, 2.35, T.z0], 0.045, 0.038, 14); bau.rohr('gitter', [x, 2.35, T.z0], [x, 2.42, T.z0], 0.1, 0.12, 16); bau.dazu('kugelgruen', new THREE.SphereGeometry(0.17, 28, 18), new THREE.Matrix4().makeTranslation(x, 2.57, T.z0)); bau.rohr('gitter', [x, 2.73, T.z0], [x, 2.8, T.z0], 0.06, 0.01, 12); }
}

// Baugerüst über dem Gehweg: Stahlrohr-Rahmen, Bohlen und Träger als Dach, grün gestrichene Holzbrüstung, darunter eine Lampenreihe
export function geruest(bau) {
  for (const g of GERUESTE) {
    const H = g.hoehe, xa = Math.min(g.wand, g.aussen), xb = Math.max(g.wand, g.aussen), xm = (xa + xb) / 2, zm = (g.z0 + g.z1) / 2, l = g.z1 - g.z0, pf = geruestPfosten(g), v = g.vx;
    for (const [x, z] of pf) { bau.rohr('gestell', [x, B + 0.05, z], [x, H - 0.24, z], 0.034, 0.034, 12); bau.box('bohle', x, B + 0.025, z, 0.26, 0.05, 0.26); bau.rohr('gestell', [x, B + 0.05, z], [x, B + 0.16, z], 0.055, 0.045, 12); bau.rohr('gestell', [x, 1.55, z], [x, 1.63, z], 0.048, 0.048, 12); }
    for (let i = 0; i < pf.length; i += 2) { const z = pf[i][1]; bau.box('gestell', xm, H - 0.17, z, xb - xa, 0.15, 0.07); for (const p of [pf[i], pf[i + 1]]) { const e = p === pf[i] ? v : -v; bau.rohr('gestell', [p[0], H - 0.85, z], [p[0] + e * 0.6, H - 0.24, z], 0.018, 0.018, 8); }
      if (pf[i + 2]) for (const q of [0, 1]) { const x = pf[i + q][0], z2 = pf[i + 2][1]; bau.rohr('gestell', [x, H - 0.45, z], [x, H - 0.45, z2], 0.022, 0.022, 8); if (q === 1 || i % 4 === 0) { bau.rohr('gestell', [x, H - 0.5, z], [x, q ? 0.5 : 2.1, z2], 0.017, 0.017, 8); if (q) bau.rohr('gestell', [x, 0.5, z], [x, H - 0.5, z2], 0.017, 0.017, 8); } } }
    const brett = 0.24; for (let x = xa + brett / 2, i = 0; x < xb; x += brett, i++) bau.box('bohle', x, H - 0.065 + (i % 3) * 0.004, zm, brett - 0.012, 0.05, l);   // Bohlenbelag, von unten sichtbar
    const xr = g.aussen - v * 0.03; for (let i = 0, n = Math.round(l / 1.22); i < n; i++) bau.box('sperrholz', xr, H + 0.47, g.z0 + (i + 0.5) * l / n, 0.03, 1.08, l / n - 0.008); for (const e of [0, 1]) bau.box('sperrholz', xm, H + 0.47, e ? g.z1 : g.z0, xb - xa, 1.08, 0.03);
    bau.box('bohle', xr, H + 1.03, zm, 0.07, 0.04, l); bau.box('sperrholz', xr, H - 0.12, zm, 0.035, 0.12, l);
    for (let i = 0; i + 2 < pf.length; i += 2) { const z = (pf[i][1] + pf[i + 2][1]) / 2; bau.box('stoss', xm, H - 0.12, z, 0.16, 0.05, 1.26); bau.box('geruestlicht', xm, H - 0.155, z, 0.09, 0.03, 1.18); } bau.rohr('stoss', [xm + 0.1, H - 0.1, g.z0], [xm + 0.1, H - 0.1, g.z1], 0.012, 0.012, 6);
  }
}
