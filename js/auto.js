// Auto mit runder Karosserie: Querschnitte von vorn nach hinten, dazwischen glatte Haut. Lichter, Kühlergrill und Türfugen malt das Grafikprogramm des Lacks
// (uv = [längs, hoch] in Metern, teil.y = Abstand von der Mitte).
import * as THREE from 'three';
import { AUTO } from './masse.js';
const L = AUTO.laenge, W = AUTO.breite, H = L / 2;
const kurve = p => x => { if (x <= p[0][0]) return p[0][1]; for (let i = 1; i < p.length; i++) if (x <= p[i][0]) { const t = (x - p[i - 1][0]) / (p[i][0] - p[i - 1][0]), s = t * t * (3 - 2 * t); return p[i - 1][1] + (p[i][1] - p[i - 1][1]) * (s * 0.6 + t * 0.4); } return p[p.length - 1][1]; };

// Haut aus Querschnitten: schnitt(x) gibt die Punkte [z, y] einer Hälfte von unten außen bis zur Mitte
function haut(xs, schnitt) {
  const pos = [], uv = [], ab = [], idx = []; let m = 0;
  for (const x of xs) { const s = schnitt(x), voll = [...s.map(([z, y]) => [z, y]), ...s.slice(0, -1).reverse().map(([z, y]) => [-z, y])]; m = voll.length; for (const [z, y] of voll) { pos.push(x, y, z); uv.push(x, y); ab.push(Math.abs(z)); } }
  for (let i = 0; i < xs.length - 1; i++) for (let j = 0; j < m - 1; j++) { const a = i * m + j, b = a + 1, c = a + m, d = c + 1; idx.push(a, c, b, b, c, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); g.userData.flansch = ab; return g;
}
export function autoBauen(bau, a, nr) {
  const hoch = nr % 4 === 3, w = (a.l === 'x' ? 0 : Math.PI / 2) + (nr % 2 ? Math.PI : 0), c = Math.cos(w), s = Math.sin(w), lack = 'lack' + a.lack;
  const P = (lx, y, lz) => [a.x + lx * c + lz * s, y, a.z - lx * s + lz * c], dreh = new THREE.Matrix4().makeRotationY(w).setPosition(a.x, 0, a.z), an = (x, y, z) => dreh.clone().multiply(new THREE.Matrix4().makeTranslation(x, y, z));
  const kiste = (mat, lx, y, lz, bl, bh, bb) => bau.box(mat, ...P(lx, y, lz), bl, bh, bb, 0, w, 0);
  const xr = 1.42, r = 0.375, g = hoch ? 1.04 : 0.9;
  const oben = kurve(hoch ? [[-H, 0.86], [-1.9, 0.95], [-1.1, 1.04], [2, 1.06], [H, 1.02]] : [[-H, 0.7], [-1.9, 0.79], [-0.95, 0.9], [0.5, 0.92], [1.6, 0.95], [H, 0.9]]);
  const xs = []; for (let x = -H; x <= H + 1e-6; x += L / 78) xs.push(Math.max(-H, Math.min(H, x))); for (const e of [-1, 1]) for (const q of [2.31, 2.34, 2.345]) xs.push(e * q); xs.sort((p, q) => p - q);
  bau.dazu(lack, haut(xs, x => {
    const ax = Math.abs(x), e = Math.max(0, (ax - (H - 0.28)) / 0.28), rund = Math.sqrt(Math.max(0, 1 - e * e)), b = W / 2 * (1 - 0.1 * (ax / H) ** 4) * (0.8 + 0.2 * rund), yt = 0.62 + (oben(x) - 0.62) * (0.35 + 0.65 * rund); let yb = 0.24 + 0.16 * (1 - rund);
    const dx = Math.abs(ax - xr); if (dx < r) yb = Math.max(yb, 0.31 + Math.sqrt(r * r - dx * dx)); const y = (v, d) => Math.max(v, yb + d), wulst = dx < r + 0.07 ? 0.018 : 0;   // ausgestellter Radlauf
    return [[b * 0.955 + wulst, yb], [b * 0.985 + wulst, y(0.34, 0.015)], [b + wulst, y(0.5, 0.03)], [b * 1.0, y(yt - 0.24, 0.045)], [b * 0.99, y(yt - 0.14, 0.055)], [b * 0.965, y(yt - 0.075, 0.06)], [b * 0.915, yt - 0.03], [b * 0.8, yt], [b * 0.45, yt + 0.022], [0, yt + 0.03]];
  }), dreh.clone());
  // Fahrgastraum aus Glas, darüber das Dach
  const p = hoch ? { a: -1.2, b: 2.28, dach: kurve([[-1.2, g], [-0.55, 1.68], [0.2, 1.79], [1.5, 1.78], [2.02, 1.68], [2.28, g]]), v: -0.62, h: 2.0 } : { a: -1.12, b: 1.82, dach: kurve([[-1.12, g], [-0.35, 1.33], [0.15, 1.43], [0.75, 1.41], [1.1, 1.32], [1.82, g + 0.03]]), v: -0.38, h: 1.12 };
  const kab = auf => x => { const y = p.dach(x) + auf, hh = Math.max(0.001, y - g), wb = W / 2 - 0.1, wr = wb - hh * 0.34 + auf; return [[wb, g - 0.05], [wb - hh * 0.1, g + hh * 0.35], [wr + 0.03, y - Math.min(0.1, hh * 0.3)], [wr - 0.02, y - Math.min(0.045, hh * 0.12)], [wr - 0.1, y - 0.012], [wr * 0.5, y + 0.012], [0, y + 0.018]]; };
  const kx = Array.from({ length: 31 }, (_, i) => p.a + (p.b - p.a) * i / 30); bau.dazu('autoglas', haut(kx, kab(0)), dreh.clone());
  const dx = Array.from({ length: 17 }, (_, i) => p.v + (p.h - p.v) * i / 16); bau.dazu(lack, haut(dx, x => kab(0.012)(x).slice(2)), dreh.clone());
  const saeule = (xu, xo, br) => { for (const e of [-1, 1]) { const u = kab(0.006)(xu), o = kab(0.006)(xo), n = 4; let vor = null; for (let i = 0; i <= n; i++) { const t = i / n, x = xu + (xo - xu) * t, q = kab(0.006)(x), y = g - 0.04 + (p.dach(xo) - 0.08 - g + 0.04) * t, hh = Math.max(0.001, p.dach(xo) - g), z = (W / 2 - 0.095 - (y - g + 0.04) * 0.31); const pt = P(x, y, e * z); if (vor) bau.stab(lack, vor, pt, br, 0.035); vor = pt; } } };
  saeule(p.a + 0.1, p.v + 0.02, 0.06); saeule(0.36, 0.36, 0.08); saeule(p.b - 0.12, p.h - 0.02, 0.12);
  // Räder: Reifen mit runder Flanke, Felge mit zehn Speichen
  for (const e of [-1, 1]) for (const v of [-1, 1]) { const z = e * (W / 2 - 0.115), x = v * xr;
    bau.dazu('reifen', new THREE.TorusGeometry(0.262, 0.07, 10, 30), an(x, 0.325, z - e * 0.02)); bau.rohr('reifen', P(x, 0.325, z - e * 0.13), P(x, 0.325, z + e * 0.02), 0.327, 0.327, 30); bau.rohr('stoss', P(x, 0.325, z), P(x, 0.325, z + e * 0.03), 0.2, 0.2, 22);
    bau.dazu('felge', new THREE.TorusGeometry(0.205, 0.016, 8, 30), an(x, 0.325, z + e * 0.045)); bau.rohr('felge', P(x, 0.325, z), P(x, 0.325, z + e * 0.055), 0.06, 0.045, 14);
    for (let i = 0; i < 10; i++) { const q = i / 10 * 2 * Math.PI + 0.2; bau.stab('felge', P(x + Math.cos(q) * 0.04, 0.325 + Math.sin(q) * 0.04, z + e * 0.045), P(x + Math.cos(q) * 0.2, 0.325 + Math.sin(q) * 0.2, z + e * 0.045), 0.02, 0.022, new THREE.Vector3(s * e, 0, c * e)); } }
  if (a.taxi) { const y = p.dach(0.3) + 0.03; kiste('stoss', 0.3, y + 0.015, 0, 0.2, 0.03, 0.62); kiste('taxilicht', 0.3, y + 0.1, 0, 0.13, 0.14, 0.54); }   // leuchtendes Dachzeichen ohne Schrift
  kiste('stoss', 0, 0.42, 0, 3.9, 0.34, 1.3); for (const v of [-1, 1]) { kiste('stoss', v * (H - 0.06), 0.52, 0, 0.1, 0.22, 1.36); kiste('kennzeichen', v * (H + 0.008), 0.5, 0, 0.012, 0.15, 0.32); }
  for (const e of [-1, 1]) { for (const x of [-0.12, 0.98]) kiste('griff', x, g - 0.13, e * (W / 2 + 0.002), 0.16, 0.028, 0.025); const sp = new THREE.SphereGeometry(1, 20, 14), sq = sp.attributes.position, eck = v => Math.sign(v) * Math.abs(v) ** 0.55; for (let i = 0; i < sq.count; i++) sq.setXYZ(i, eck(sq.getX(i)), eck(sq.getY(i)), eck(sq.getZ(i))); sp.computeVertexNormals(); sp.scale(0.055, 0.062, 0.1); bau.dazu(lack, sp, an(p.a + 0.42, g + 0.08, e * (W / 2 + 0.06))); kiste('stoss', p.a + 0.42, g + 0.02, e * (W / 2 - 0.05), 0.05, 0.03, 0.16);
  }
  // Kleinteile: Zierleiste unter den Scheiben, Scheibenwischer, Lufteinlass und Grillstreben, Auspuff, Spiegelglas, Bremsscheiben, Schweller
  for (const e of [-1, 1]) { const zl = e * (W / 2 - 0.083); let vor = null; for (let i = 0; i <= 8; i++) { const x = p.a + 0.32 + (p.b - p.a - 0.6) * i / 8, q = P(x, g - 0.012, zl); if (vor) bau.stab('felge', vor, q, 0.012, 0.014); vor = q; }
    kiste('stoss', 0, 0.3, e * (W / 2 - 0.05), 2.02, 0.07, 0.06); bau.dazu('lichtaus', new THREE.CircleGeometry(0.045, 14), an(p.a + 0.482, g + 0.08, e * (W / 2 + 0.06)).multiply(new THREE.Matrix4().makeRotationY(Math.PI / 2)));
    for (const v of [-1, 1]) { const z = e * (W / 2 - 0.115); bau.rohr('griff', P(v * xr, 0.325, z + e * 0.028), P(v * xr, 0.325, z + e * 0.036), 0.15, 0.15, 24); kiste('stoss', v * xr + 0.1, 0.38, z + e * 0.036, 0.06, 0.12, 0.02); } }
  for (const lz of [-0.42, 0.18]) { const xa = p.a + 0.1, q = [P(xa, g + 0.012, lz), P(xa + 0.17, g + 0.012 + 0.17 * (p.dach(p.a + 0.3) - g) / 0.3, lz + 0.5)]; bau.stab('stoss', q[0], q[1], 0.014, 0.02); }
  for (let i = 0; i < 4; i++) kiste('felge', -H + 0.012, 0.572 + i * 0.034, 0, 0.02, 0.008, 0.7); kiste('stoss', -H + 0.01, 0.37, 0, 0.03, 0.08, 1.0); for (const e of [-1, 1]) { bau.rohr('lichtaus', P(-H + 0.05, 0.4, e * 0.62), P(-H + 0.012, 0.4, e * 0.62), 0.045, 0.045, 14); }
  bau.rohr('griff', P(H - 0.12, 0.27, 0.52), P(H + 0.015, 0.27, 0.52), 0.032, 0.032, 14); bau.rohr('stoss', P(H + 0.012, 0.27, 0.52), P(H + 0.017, 0.27, 0.52), 0.026, 0.026, 14); kiste('stoss', H - 0.02, 0.36, 0, 0.05, 0.1, 1.2);
  for (const v of [-1, 1]) { const x = v * (H + 0.006); for (const e of [-1, 1]) { kiste('griff', x, 0.5 + e * 0.078, 0, 0.018, 0.008, 0.335); kiste('griff', x, 0.5, e * 0.164, 0.018, 0.16, 0.008); } }
}
