// Baut die Straßenecke als Rohbau: Fahrbahn, Gehwege, Häuser als Kästen mit Fensterraster, Masten, Autos, Absperrungen, Kulisse.
import * as THREE from 'three';
import { M, HAEUSER, TREPPE, LATERNEN, AMPELN, FUSSAMPELN, HYDRANTEN, EIMER, BAEUME, SAECKE, KAESTEN, RAEDER, KEGEL, GULLYS, AUTOS, FELDER, STADT, RAND, GERUESTE, HELLELAEDEN, aussen, zufall } from './masse.js';
import { dinerBauen } from './diner.js';
import { autoBauen } from './auto.js';
import { ABGANG_LOCH, abgang, geruest } from './erweiterung.js';
import { ladenPlan } from './woerter.js';
const A = M.av, Q = M.qu, G = M.grund, R = M.eckradius, W = M.welt, E = M.ende, B = M.bord;

const liegend = (x, y, z) => new THREE.Matrix4().makeRotationX(-Math.PI / 2).setPosition(x, y, z);   // Form in (x, -z) wird zur Platte, Dicke nach oben
const cx = A.fahrbahn + R, cz = Q.fahrbahn + R;   // Mittelpunkt der Eckrundung

// Der Boden ist in Stücke geteilt, damit die Lichtkarte nur den begehbaren Teil bekommt. Die weiße Farbe malt das Grafikprogramm des Asphalts.
function boden(bau) {
  const flach = (mat, x0, x1, z0, z1, y = 0) => bau.dazu(mat, new THREE.PlaneGeometry(x1 - x0, z1 - z0), liegend((x0 + x1) / 2, y, (z0 + z1) / 2));
  const kiste = (mat, x0, x1, z0, z1, h) => bau.box(mat, (x0 + x1) / 2, h / 2, (z0 + z1) / 2, Math.abs(x1 - x0), h, Math.abs(z1 - z0));
  { const g = RAND, f = new THREE.Shape([[g.x0 - W, g.z0 - W], [g.x1 + W, g.z0 - W], [g.x1 + W, g.z1 + W], [g.x0 - W, g.z1 + W]].map(([x, z]) => new THREE.Vector2(x, -z))); f.holes.push(ABGANG_LOCH(0, 0)); bau.dazu('asphaltfern', new THREE.ShapeGeometry(f), liegend(0, -0.03, 0)); }
  const d = M.bordbreite, bogen = (r, n) => Array.from({ length: n + 1 }, (_, i) => { const w = Math.PI + i / n * Math.PI / 2; return [cx + r * Math.cos(w), cz + r * Math.sin(w)]; });   // von der Avenue-Kante zur Querstraßen-Kante
  for (const F of FELDER) { const { ox, oz } = F; flach('asphalt', ox - A.fahrbahn, ox + A.fahrbahn, oz - E.z, oz + E.z); flach('asphalt', ox + A.fahrbahn, ox + E.x, oz - Q.fahrbahn, oz + Q.fahrbahn); flach('asphalt', ox - E.x, ox - A.fahrbahn, oz - Q.fahrbahn, oz + Q.fahrbahn);
  for (const vx of [1, -1]) for (const vz of [1, -1]) {
    const o = (a, b) => [ox + Math.min(vx * a, vx * b), ox + Math.max(vx * a, vx * b)], u = (a, b) => [oz + Math.min(vz * a, vz * b), oz + Math.max(vz * a, vz * b)], rand = aussen(F, vx, vz);
    flach('asphalt', ...o(A.fahrbahn, cx), ...u(Q.fahrbahn, cz));   // Fahrbahn in der runden Ecke
    // Gehweg: Stück an der Avenue mit der runden Ecke, Stück an der Querstraße
    const umriss = [...bogen(R - d, 12), [A.halb, Q.fahrbahn + d], [A.halb, E.z], [A.fahrbahn + d, E.z]];
    { const f = new THREE.Shape(umriss.map(([a, b]) => new THREE.Vector2(vx * a, -vz * b))); if (F.nr === 1 && vx > 0 && vz > 0) f.holes.push(ABGANG_LOCH(ox, oz)); bau.extrudiert('gehweg', f, B, liegend(ox, 0, oz)); }
    kiste('gehweg', ...o(A.halb, E.x), ...u(Q.fahrbahn + d, Q.halb), B);
    // Bordstein: zwei gerade Stücke und der Bogen aus acht kurzen Stücken
    kiste('bordstein', ...o(A.fahrbahn, A.fahrbahn + d), ...u(cz, E.z), B); kiste('bordstein', ...o(cx, E.x), ...u(Q.fahrbahn, Q.fahrbahn + d), B);
    const mitte = bogen(R - d / 2, 8); for (let i = 0; i < 8; i++) bau.stab('bordstein', [ox + vx * mitte[i][0], B / 2, oz + vz * mitte[i][1]], [ox + vx * mitte[i + 1][0], B / 2, oz + vz * mitte[i + 1][1]], d + 0.02, B);
    if (rand.z) kiste('gehwegfern', ...o(A.fahrbahn, A.halb), ...u(E.z, W), B); if (rand.x) kiste('gehwegfern', ...o(E.x, W), ...u(Q.fahrbahn, Q.halb), B);   // hinter den Absperrungen
  } }
  for (const g of GULLYS) bau.dazu('gully', new THREE.CylinderGeometry(0.4, 0.4, 0.016, 24), new THREE.Matrix4().makeTranslation(g.x, 0.008, g.z));
}

// Plätze für Schrift und Zeichen (js/schrift.js hängt dort bemalte Tafeln hin): art, Mitte p, Blickrichtung n = [x, z], Breite b, Höhe h
export const SCHILDER = [];

function haeuser(bau) {
  let rz; SCHILDER.length = 0;
  HAEUSER.forEach((h, nr) => {
    if (h.feld !== HAEUSER[nr - 1]?.feld) rz = zufall(62 + h.feld * 31);   // jedes Feld würfelt für sich
    const hell = HELLELAEDEN.some(([f, vx, vz, i]) => h.art !== 'quer' && f === h.feld && vx === h.vx && vz === h.vz && Math.abs(h.b0 - Q.halb - i * G) < 0.1), unterGeruest = GERUESTE.some(g => h.art !== 'quer' && g.feld === h.feld && g.vx === h.vx && h.z0 > g.z0 - 0.1 && h.z1 < g.z1 + 0.1);
    const mat = 'ziegel' + h.stein, T0 = 0.22;   // der Hauskörper steht 22 cm hinter der Straßenwand, damit Fenster und Türen in der Wand sitzen
    { const av = h.art !== 'quer', qu = h.art !== 'avenue', x0 = h.x0 + (av && h.vx > 0 ? T0 : 0), x1 = h.x1 - (av && h.vx < 0 ? T0 : 0), z0 = h.z0 + (qu && h.vz > 0 ? T0 : 0), z1 = h.z1 - (qu && h.vz < 0 ? T0 : 0), y0 = h.diner ? M.eg : 0; bau.box(mat, (x0 + x1) / 2, (y0 + h.hoehe) / 2, (z0 + z1) / 2, x1 - x0, h.hoehe - y0, z1 - z0); }
    if (h.diner) dinerBauen(bau, h);
    const seiten = [];   // Straßenseiten: Ursprung, Richtung entlang der Wand, Länge, Richtung nach außen
    if (h.art !== 'quer') seiten.push({ ox: h.ox + h.vx * A.halb, oz: h.z0, ux: 0, uz: 1, len: h.z1 - h.z0, nx: -h.vx, nz: 0, laden: true });
    if (h.art !== 'avenue') seiten.push({ ox: h.x0, oz: h.oz + h.vz * Q.halb, ux: 1, uz: 0, len: h.x1 - h.x0, nx: 0, nz: -h.vz, laden: h.art === 'ecke' });
    for (const s of seiten) {
      const ort = (t, aus) => [s.ox + s.ux * t + s.nx * aus, s.oz + s.uz * t + s.nz * aus], ort3 = (t, y, aus) => { const [x, z] = ort(t, aus); return [x, y, z]; };
      const teil = (m, t, y, b, hh, tief, aus) => { const [x, z] = ort(t, aus); return s.ux ? bau.box(m, x, y, z, b, hh, tief) : bau.box(m, x, y, z, tief, hh, b); };
      // Öffnungen sammeln, am Ende entsteht daraus die Straßenwand mit Löchern und Laibungen
      const loecher = [], loch = (a, b, y0, y1) => loecher.push([a, b, y0, y1]);
      // Fenster: Scheibe, Holzrahmen ringsum, Querholz in der Mitte (Schiebefenster), Fensterbank und Sturz aus Stein
      const fenster = (m, t, y, b, hh) => { loch(t - b / 2, t + b / 2, y - hh / 2, y + hh / 2); teil(m, t, y, b, hh, 0.03, -0.165); const r = 0.065; for (const e of [-1, 1]) { teil('rahmen', t, y + e * (hh - r) / 2, b, r, 0.09, -0.13); teil('rahmen', t + e * (b - r) / 2, y, r, hh, 0.09, -0.13); } teil('rahmen', t, y + 0.02, b, 0.05, 0.09, -0.125); for (const e of [-1, 1]) teil('rahmen', t + e * (b / 2 - 0.085), y + hh / 4, 0.04, hh / 2, 0.05, -0.115);
        teil('stein', t, y - hh / 2 - 0.055, b + 0.25, 0.12, 0.3, 0.0); teil('stein', t, y + hh / 2 + 0.1, b + 0.25, 0.2, 0.1, 0.05); };
      // Dachgesims: Platte, Fries darunter und Konsolen
      teil('stein', s.len / 2, h.hoehe - 0.14, s.len, 0.28, 0.6, 0.3); teil('stein', s.len / 2, h.hoehe - 0.5, s.len, 0.44, 0.24, 0.12); teil('stein', s.len / 2, h.hoehe - 1.0, s.len, 0.12, 0.12, 0.06);
      for (let t = 0.3; t < s.len - 0.1; t += 0.76) teil('stein', t, h.hoehe - 0.52, 0.16, 0.44, 0.44, 0.24);
      const lose = Math.round(s.len / G);
      for (let n = 0; n < lose; n++) {
        const t0 = n * G;
        for (let k = 1; k < h.geschosse; k++) {   // Obergeschosse: drei Fenster je Grundstück
          const y0 = M.eg + (k - 1) * M.geschoss;
          for (const f of [0.2, 0.5, 0.8]) { const w = rz(); fenster(w < 0.02 ? 'fernseher' : w < 0.12 ? 'fensterlicht' : 'fenster', t0 + G * f, y0 + 1.75, 1.0, 1.7); if (rz() < 0.09) teil('klima', t0 + G * f, y0 + 1.13, 0.62, 0.4, 0.5, 0.27); }
        }
        if (s.laden) {   // Erdgeschoss mit Laden: Schaufenster links, Tür rechts, darüber das Schildband
          const teil0 = teil, zurueck = 0.17; if (!h.diner) { loch(t0 + 0.36, t0 + G - 0.36, B, B + 3.24); teil('stein', t0 + G / 2, B + 0.004, G - 0.72, 0.02, 0.22, -0.108); }
          const zu = !h.diner && rz() < 0.4 && !hell, dach = !h.diner && !zu && rz() < 0.55 && !hell && !unterGeruest, tg = t0 + 0.5 + (G - 2.6) / 2, tt = t0 + G - 1.3;
          teil(h.diner ? 'dinerband' : 'schildband', t0 + G / 2, 3.55, G - 0.5, 0.7, 0.12, 0.06); if (!h.diner) SCHILDER.push({ art: 'laden', p: ort3(t0 + G / 2, 3.55, 0.125), n: [s.nx, s.nz], b: G - 0.7, h: 0.56, feld: h.feld, viertel: (h.vx > 0 ? 1 : 0) + (h.vz > 0 ? 2 : 0), hell }); if (hell && n === lose - 1) SCHILDER.push({ art: 'neonOpen', p: ort3(tg - 1.3, B + 2.5, -0.09), n: [s.nx, s.nz], b: 0.9, h: 0.42 }); teil('stein', t0 + G / 2, M.eg - 0.02, G, 0.16, 0.18, 0.07);
          const tief = (m, t, y, b, hh, d, aus) => teil0(m, t, y, b, hh, d, aus - zurueck);
          if (h.diner) { /* gebaut in diner.js */ } else if (zu) { tief('rolltor', t0 + G / 2, B + 1.52, G - 0.9, 3.05, 0.06, 0.07); tief('eisen', t0 + G / 2, B + 3.12, G - 0.8, 0.22, 0.2, 0.1); for (const e of [-1, 1]) tief('eisen', t0 + G / 2 + e * (G - 0.86) / 2, B + 1.55, 0.07, 3.1, 0.1, 0.07); }
          else {
            tief('stein', tg, B + 0.3, G - 2.5, 0.6, 0.12, 0.05); tief(hell ? 'ladenhell' : 'ladenglas', tg, B + 1.9, G - 2.6, 2.5, 0.08, 0.03);
            for (const e of [-1, 1]) tief('rahmen', tg + e * (G - 2.6) / 2, B + 1.9, 0.08, 2.6, 0.12, 0.05); tief('rahmen', tg, B + 3.17, G - 2.5, 0.08, 0.12, 0.05); tief('rahmen', tg, B + 0.63, G - 2.5, 0.07, 0.12, 0.05);
            for (const e of [-1, 1]) tief('rahmen', tt + e * 0.5, B + 1.3, 0.08, 2.6, 0.12, 0.05); tief('rahmen', tt, B + 2.56, 1.08, 0.08, 0.12, 0.05); tief('rahmen', tt, B + 0.25, 0.92, 0.3, 0.07, 0.03); tief('rahmen', tt, B + 1.1, 0.92, 0.07, 0.07, 0.03);   // Ladentür mit Glas
            tief('tuerglas', tt, B + 1.4, 0.92, 2.25, 0.05, 0.02); tief('tuerglas', tt, B + 2.88, 0.92, 0.52, 0.05, 0.02); tief('griff', tt - 0.34, B + 1.25, 0.03, 0.4, 0.05, 0.08);
          }
          if (dach) {   // Markise: schräges Tuch mit Blende
            const a0 = t0 + 0.35, a1 = t0 + G - 0.35, m = 'markise' + (1 + Math.floor(rz() * 2)), o = [ort3(a0, 3.2, 0.1), ort3(a1, 3.2, 0.1)], v = [ort3(a0, 2.72, 1.35), ort3(a1, 2.72, 1.35)], w = [ort3(a0, 2.5, 1.35), ort3(a1, 2.5, 1.35)];
            bau.viereck(m, [o[0], v[0], v[1], o[1]]); bau.viereck(m, [v[0], w[0], w[1], v[1]]); bau.viereck(m, [o[0], [o[0][0], 2.72, o[0][2]], v[0]].concat([v[0]])); bau.viereck(m, [o[1], v[1], v[1], [o[1][0], 2.72, o[1][2]]]);
            for (const a of [a0 + 0.05, a1 - 0.05]) bau.stab('eisen', ort3(a, 2.72, 0.05), ort3(a, 2.72, 1.33), 0.025, 0.025);
          }
        } else {   // Wohnhaus an der Querstraße: Tür mit Steinrahmen und Oberlicht, Eingangstreppe mit Geländer, zwei Fenster
          const tm = t0 + G / 2, T = TREPPE, yo = B + T.hoehe;
          loch(tm - 0.6, tm + 0.6, yo, yo + 2.7); teil('tuer', tm, yo + 1.1, 1.2, 2.2, 0.06, -0.16); for (const e of [-1, 1]) { teil('tuer', tm + e * 0.27, yo + 1.55, 0.36, 0.9, 0.03, -0.12); teil('tuer', tm + e * 0.27, yo + 0.5, 0.36, 0.7, 0.03, -0.12); teil('stein', tm + e * 0.72, yo + 1.42, 0.24, 2.85, 0.16, 0.08); }
          teil(rz() < 0.45 ? 'tuerlicht' : 'tuerglas', tm, yo + 2.45, 1.2, 0.5, 0.04, -0.16); teil('rahmen', tm, yo + 2.21, 1.2, 0.07, 0.1, -0.13); teil('stein', tm, yo + 2.95, 1.9, 0.26, 0.3, 0.15); teil('griff', tm + 0.42, yo + 1.05, 0.03, 0.18, 0.05, -0.1);
          for (const f of [0.18, 0.82]) fenster(rz() < 0.15 ? 'fensterlicht' : 'fenster', t0 + G * f, B + 2.5, 1.0, 1.7);
          for (let i = 0; i < 5; i++) { const hh = T.hoehe * (5 - i) / 5; teil('stein', tm, B + hh / 2, T.breite, hh, T.tiefe / 5, T.tiefe / 5 * (i + 0.5)); }
          for (const e of [-1, 1]) { const tq = tm + e * (T.breite / 2 - 0.05); teil('stein', tq, B + 0.25, 0.22, 0.5, 0.26, T.tiefe + 0.05);
            bau.stab('eisen', ort3(tq, B + 1.35, T.tiefe), ort3(tq, yo + 0.95, 0.12), 0.035, 0.035); bau.stab('eisen', ort3(tq, B + 0.9, T.tiefe), ort3(tq, yo + 0.5, 0.12), 0.02, 0.02);
            for (let i = 0; i <= 4; i++) { const f = i / 4, aus = T.tiefe - f * (T.tiefe - 0.12), yy = B + f * T.hoehe; bau.stab('eisen', ort3(tq, yy - (i ? 0.1 : -0.5), aus), ort3(tq, yy + 1.35, aus), i % 4 ? 0.018 : 0.04, i % 4 ? 0.018 : 0.04); } }
        }
        if (h.art === 'ecke' || rz() < 0.6) feuertreppe(bau, h, t0 + G * 0.65, teil, ort3);
      }
      if (h.diner) {   // Leuchtschrift: dunkle Tafeln, die Röhren-Schrift hängt js/schrift.js davor. Das Licht der Tafeln steckt in der Lichtrechnung.
        const vorn = s.ux ? h.vx > 0 : h.vz > 0, nah = vorn ? 2.4 : s.len - 2.4, fern = vorn ? 3.0 : s.len - 3.0, weit = vorn ? G + 3.0 : s.len - G - 3.0, n = [s.nx, s.nz];
        teil('neonrot', nah, 3.55, 3.0, 0.7, 0.1, 0.17); SCHILDER.push({ art: 'neonDiner', p: ort3(nah, 3.55, 0.235), n, b: 3.0, h: 0.7 });
        teil('neonblau', fern, B + 2.1, 0.9, 0.42, 0.03, -0.2); SCHILDER.push({ art: 'neonOpen', p: ort3(fern, B + 2.1, -0.18), n, b: 0.9, h: 0.42 });
        if (s.len > 1.5 * G) SCHILDER.push({ art: 'neonStunden', p: ort3(weit, B + 2.45, -0.18), n, b: 1.5, h: 0.34 });   // nur wo das Diner ein zweites Fenster hat
      }
      strassenwand(bau, mat, s, h.diner ? M.eg : 0, h.hoehe, loecher, T0, ort3, teil);
    }
    if (nr % 5 === 2) wassertank(bau, (h.x0 + h.x1) / 2 + h.vx * 2, h.hoehe, (h.z0 + h.z1) / 2 + h.vz * 2);
  });
}

// Straßenwand als eine Fläche mit Löchern, dazu die Laibungen (Mauerdicke) rund um jede Öffnung
function strassenwand(bau, mat, s, y0, y1, loecher, tief, ort3, teil) {
  const form = new THREE.Shape([[0, y0], [s.len, y0], [s.len, y1], [0, y1]].map(p => new THREE.Vector2(...p)));
  for (const [a, b, c, d] of loecher) form.holes.push(new THREE.Path([[a, c], [a, d], [b, d], [b, c]].map(p => new THREE.Vector2(...p))));
  const g = new THREE.ShapeGeometry(form), p = g.attributes.position, n = g.attributes.normal, I = g.index.array, dreht = (s.ux * s.nz - s.uz * s.nx) < 0;   // zeigt die Fläche zur Straße?
  for (let i = 0; i < p.count; i++) { p.setXYZ(i, ...ort3(p.getX(i), p.getY(i), 0)); n.setXYZ(i, s.nx, 0, s.nz); } if (dreht) for (let i = 0; i < I.length; i += 3) [I[i + 1], I[i + 2]] = [I[i + 2], I[i + 1]];
  bau.dazu(mat, g); const laib = 'laibung' + mat.slice(-1), q = (a, b, c, d) => { const v = [a, b, c, d]; bau.viereck(laib, dreht ? v.reverse() : v); };
  for (const [a, b, c, d] of loecher) { q(ort3(a, c, 0), ort3(a, c, -tief), ort3(a, d, -tief), ort3(a, d, 0)); q(ort3(b, c, -tief), ort3(b, c, 0), ort3(b, d, 0), ort3(b, d, -tief)); q(ort3(a, d, -tief), ort3(b, d, -tief), ort3(b, d, 0), ort3(a, d, 0)); q(ort3(a, c, 0), ort3(b, c, 0), ort3(b, c, -tief), ort3(a, c, -tief)); }
  for (const t of [0.03, s.len - 0.03]) teil(laib, t, (y0 + y1) / 2, 0.05, y1 - y0 - 0.02, tief - 0.01, -tief / 2 - 0.004);   // Stirn der Wand, wo das Nachbarhaus niedriger ist
}

// Feuertreppe: je Geschoss ein Balkon aus Flacheisen mit Geländer und Stützen, dazwischen Treppen mit Stufen, unten die Fall-Leiter
function feuertreppe(bau, h, tm, teil, ort3) {
  const lang = 3.4, tief = 0.95;
  for (let k = 1; k < h.geschosse; k++) {
    const y = M.eg + (k - 1) * M.geschoss + 0.75;
    teil('eisen', tm, y, lang, 0.06, 0.04, tief); teil('eisen', tm, y, lang, 0.06, 0.04, 0.04); for (const e of [-1, 1]) teil('eisen', tm + e * lang / 2, y, 0.04, 0.06, tief, tief / 2);
    for (let i = 1; i < 8; i++) teil('eisen', tm, y + 0.01, lang, 0.015, 0.06, tief * i / 8);   // Rost aus Flacheisen
    for (const yy of [y + 1.0, y + 0.5]) { teil('eisen', tm, yy, lang, 0.03, 0.03, tief); for (const e of [-1, 1]) teil('eisen', tm + e * lang / 2, yy, 0.03, 0.03, tief, tief / 2); }
    for (let i = 0; i <= 12; i++) teil('eisen', tm - lang / 2 + i * lang / 12, y + 0.5, 0.018, 1.0, 0.018, tief);
    for (const e of [-1, 1]) for (const a of [0.3, 0.62]) teil('eisen', tm + e * lang / 2, y + 0.5, 0.018, 1.0, 0.018, a);
    for (const e of [-1, 1]) bau.stab('eisen', ort3(tm + e * 1.25, y - 0.7, 0.03), ort3(tm + e * 1.25, y - 0.03, tief - 0.05), 0.035, 0.035);   // Stützen
    if (k < h.geschosse - 1) {   // Treppe zum nächsten Balkon
      const a = tm - 1.3, b = tm + 0.55, n = 11;
      for (const aus of [0.32, 0.8]) { bau.stab('eisen', ort3(a, y + 0.02, aus), ort3(b, y + M.geschoss, aus), 0.025, 0.13); bau.stab('eisen', ort3(a, y + 0.92, aus), ort3(b, y + M.geschoss + 0.9, aus), 0.022, 0.022); }
      for (let i = 1; i <= n; i++) teil('eisen', a + (b - a) * i / (n + 1), y + M.geschoss * i / (n + 1) + 0.03, 0.2, 0.02, 0.46, 0.56);
    }
    if (k === 1) { const tl = tm + 1.25; for (const e of [-1, 1]) bau.stab('eisen', ort3(tl + e * 0.2, y - 1.75, 0.82), ort3(tl + e * 0.2, y + 1.0, 0.82), 0.03, 0.03); for (let yy = y - 1.6; yy < y; yy += 0.3) teil('eisen', tl, yy, 0.4, 0.022, 0.022, 0.82); }
  }
}

// Wassertank auf dem Dach: Holzbottich mit Eisenreifen und Kegeldach auf einem Stahlgestell
function wassertank(bau, x, y, z) {
  for (const [dx, dz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { bau.stab('eisen', [x + dx * 1.2, y, z + dz * 1.2], [x + dx * 1.2, y + 3.0, z + dz * 1.2], 0.12, 0.12); bau.stab('eisen', [x + dx * 1.2, y + 0.3, z + dz * 1.2], [x - dx * 1.2, y + 2.7, z + dz * 1.2], 0.05, 0.05); }
  bau.box('eisen', x, y + 3.08, z, 3.0, 0.16, 3.0); bau.rohr('tank', [x, y + 3.16, z], [x, y + 6.4, z], 1.55, 1.6, 20); bau.rohr('tank', [x, y + 6.4, z], [x, y + 7.5, z], 1.72, 0.08, 20);
  for (const yy of [3.5, 4.3, 5.1, 5.9]) bau.rohr('eisen', [x, y + yy, z], [x, y + yy + 0.05, z], 1.6, 1.6, 20);
}

function strassenmoebel(bau) {
  const L = M.laterne;
  for (const p of LATERNEN) {   // Laterne: Fuß, schlanker Mast, geschwungener Arm, flacher Leuchtenkopf mit Lichtscheibe nach unten
    bau.box('mast', p.x, B + 0.02, p.z, 0.42, 0.04, 0.42); bau.rohr('mast', [p.x, B, p.z], [p.x, B + 0.9, p.z], 0.17, 0.125); bau.rohr('mast', [p.x, B + 0.9, p.z], [p.x, B + 0.97, p.z], 0.14, 0.11); bau.rohr('mast', [p.x, B + 0.9, p.z], [p.x, L.hoehe - 0.4, p.z], 0.105, 0.07);
    const ex = p.x + p.ax * L.arm, ez = p.z + p.az * L.arm, mx = p.x + p.ax * L.arm * 0.45, mz = p.z + p.az * L.arm * 0.45;
    bau.rohr('mast', [p.x, L.hoehe - 0.45, p.z], [mx, L.hoehe + 0.12, mz], 0.06, 0.05, 10); bau.rohr('mast', [mx, L.hoehe + 0.12, mz], [ex - p.ax * 0.3, L.hoehe + 0.02, ez - p.az * 0.3], 0.05, 0.045, 10); bau.rohr('mast', [p.x, L.hoehe - 1.2, p.z], [mx, L.hoehe + 0.1, mz], 0.025, 0.025, 8);
    bau.box('mast', ex - p.ax * 0.05, L.hoehe - 0.01, ez - p.az * 0.05, p.ax ? 0.85 : 0.34, 0.13, p.ax ? 0.34 : 0.85); bau.box('mast', ex - p.ax * 0.1, L.hoehe + 0.07, ez - p.az * 0.1, p.ax ? 0.55 : 0.24, 0.06, p.ax ? 0.24 : 0.55);
    bau.box('leuchte', ex, L.hoehe - 0.095, ez, p.ax ? 0.56 : 0.25, 0.05, p.ax ? 0.25 : 0.56);
  }
  // Fußgängerampel: kleiner Kasten, das Leuchtfeld schaut nach allen vier Seiten
  const fuss = (x, z, y) => { bau.box('ampel', x, y, z, 0.34, 0.36, 0.34); bau.box('ampel', x, y + 0.2, z, 0.42, 0.03, 0.42); bau.box('fussrot', x, y, z, 0.36, 0.22, 0.22); bau.box('fussrot', x, y, z, 0.22, 0.22, 0.36); for (const n of [[1, 0], [-1, 0], [0, 1], [0, -1]]) SCHILDER.push({ art: 'hand', p: [x + n[0] * 0.183, y, z + n[1] * 0.183], n, b: 0.22, h: 0.22 }); };
  const tafel = (art, x, y, z, n, b, h, beide = true) => { bau.box('mast', x, y, z, n[0] ? 0.012 : b, h, n[0] ? b : 0.012); for (const e of beide ? [1, -1] : [1]) SCHILDER.push({ art: Array.isArray(art) ? art[e > 0 ? 0 : 1] : art, p: [x + n[0] * e * 0.008, y, z + n[1] * e * 0.008], n: [n[0] * e, n[1] * e], b, h }); };
  for (const p of AMPELN) {
    const H = M.ampel.hoehe, ex = p.x + p.ax * p.arm, ez = p.z + p.az * p.arm, y = M.ampel.kopf, av = p.strasse === 'avenue';
    bau.box('mast', p.x, B + 0.02, p.z, 0.5, 0.04, 0.5); bau.rohr('mast', [p.x, B, p.z], [p.x, B + 1.0, p.z], 0.2, 0.15); bau.rohr('mast', [p.x, B + 1.0, p.z], [p.x, H, p.z], 0.13, 0.09); bau.rohr('mast', [p.x, H, p.z], [p.x, H + 0.12, p.z], 0.1, 0.02);
    bau.rohr('mast', [p.x, H - 0.3, p.z], [ex + p.ax * 0.3, H - 0.45, ez + p.az * 0.3], 0.075, 0.05, 10); bau.rohr('mast', [p.x, H - 1.3, p.z], [p.x + p.ax * p.arm * 0.4, H - 0.36, p.z + p.az * p.arm * 0.4], 0.03, 0.03, 8);
    bau.rohr('mast', [ex, H - 0.5, ez], [ex, y + 0.5, ez], 0.03, 0.03, 8); bau.box('ampel', ex, y, ez, av ? 0.34 : 0.26, 1.06, av ? 0.26 : 0.34);
    ['Rot', 'gelb', 'Gruen'].forEach((f, i) => {   // runde Lichter mit Blende darüber
      const m = f === 'gelb' ? 'ampelaus' : (av ? 'ampAv' : 'ampQu') + f, yy = y + 0.34 - i * 0.34;
      if (av) { bau.rohr(m, [ex, yy, ez + 0.125], [ex, yy, ez + 0.14], 0.105, 0.105, 18); bau.box('ampel', ex, yy + 0.12, ez + 0.22, 0.26, 0.015, 0.18); for (const e of [-1, 1]) bau.box('ampel', ex + e * 0.125, yy + 0.06, ez + 0.2, 0.015, 0.12, 0.14); }
      else { bau.rohr(m, [ex - 0.125, yy, ez], [ex - 0.14, yy, ez], 0.105, 0.105, 18); bau.box('ampel', ex - 0.22, yy + 0.12, ez, 0.18, 0.015, 0.26); for (const e of [-1, 1]) bau.box('ampel', ex - 0.2, yy + 0.06, ez + e * 0.125, 0.14, 0.12, 0.015); }
    });
    fuss(p.x, p.z + (p.lz > 0 ? -0.3 : 0.3), 2.8);
    if (!FELDER[p.feld].ix) tafel('strasseAve', p.x, 3.72, p.z + 0.6, [1, 0], 1.0, 0.2); if (!FELDER[p.feld].iz) tafel('strasseQuer', p.x + 0.6, 3.48, p.z, [0, 1], 1.0, 0.2);   // die zweite Avenue und die zweite Querstraße haben noch keinen freigegebenen Namen
      // Straßenschilder über Kreuz
    tafel(['einbahnR', 'einbahnL'], p.x, 2.25, p.z + (p.lz > 0 ? 0.24 : -0.24), [0, 1], 0.9, 0.3);   // Einbahnstraße: die Querstraße fährt nach Osten
  }
  for (const p of LATERNEN) tafel('parken', p.x + p.ax * 0.13, 2.3, p.z + p.az * 0.13, [p.ax, p.az], 0.3, 0.45, false);
  for (const p of FUSSAMPELN) { bau.rohr('mast', [p.x, B, p.z], [p.x, B + 0.5, p.z], 0.1, 0.07); bau.rohr('mast', [p.x, B + 0.5, p.z], [p.x, 2.62, p.z], 0.06); fuss(p.x, p.z, 2.8); }
  for (const p of HYDRANTEN) {   // Hydrant: Fußflansch, Rumpf, Haube mit Mutter, zwei Seitenstutzen, ein großer Stutzen zur Straße
    const r = (a, b, r0, r1 = r0, n = 14) => bau.rohr('hydrant', [p.x + a[0], a[1], p.z + a[2]], [p.x + b[0], b[1], p.z + b[2]], r0, r1, n), zur = Math.abs(p.lx) < A.halb && Math.abs(p.lz) > Q.halb ? [-Math.sign(p.lx), 0] : [0, -Math.sign(p.lz)];
    r([0, B, 0], [0, B + 0.05, 0], 0.16); r([0, B + 0.05, 0], [0, 0.66, 0], 0.105, 0.1); r([0, 0.66, 0], [0, 0.7, 0], 0.135); r([0, 0.7, 0], [0, 0.8, 0], 0.125, 0.1); r([0, 0.8, 0], [0, 0.88, 0], 0.1, 0.04); r([0, 0.88, 0], [0, 0.94, 0], 0.03, 0.03, 5);
    r([-zur[1] * 0.19, 0.55, -zur[0] * 0.19], [zur[1] * 0.19, 0.55, zur[0] * 0.19], 0.05); r([-zur[1] * 0.21, 0.55, -zur[0] * 0.21], [-zur[1] * 0.17, 0.55, -zur[0] * 0.17], 0.065, 0.065, 8); r([zur[1] * 0.17, 0.55, zur[0] * 0.17], [zur[1] * 0.21, 0.55, zur[0] * 0.21], 0.065, 0.065, 8);
    r([0, 0.5, 0], [zur[0] * 0.2, 0.5, zur[1] * 0.2], 0.07); r([zur[0] * 0.18, 0.5, zur[1] * 0.18], [zur[0] * 0.23, 0.5, zur[1] * 0.23], 0.085, 0.085, 8);
  }
  for (const p of EIMER) {   // Papierkorb aus Drahtgitter: dunkler Einsatz, 18 Stäbe, drei Ringe
    bau.rohr('eimer', [p.x, B, p.z], [p.x, 0.86, p.z], 0.2, 0.255, 16);
    { const rz = zufall(Math.round(p.x * 91 + p.z * 7 + 900)), n = 72, pos = [], idx = [], prof = [[0.225, 0.8], [0.262, 0.97], [0.285, 1.055], [0.312, 1.06], [0.322, 1.02], [0.318, 0.93]];   // Tüte, über den Rand geschlagen und in Falten gelegt
      prof.forEach(([r, y], k) => { for (let j = 0; j <= n; j++) { const w = j / n * 2 * Math.PI, f = Math.sin(w * 13 + k * 0.5) * 0.006 + Math.sin(w * 5 + k) * 0.007; pos.push(p.x + Math.cos(w) * (r + f * (k > 1 ? 1.4 : 0.6)), y + (k === 5 ? Math.sin(w * 4 + 1) * 0.045 + Math.sin(w * 9) * 0.02 : f * 0.6), p.z + Math.sin(w) * (r + f * (k > 1 ? 1.4 : 0.6))); } });
      for (let k = 0; k < prof.length - 1; k++) for (let j = 0; j < n; j++) { const a = k * (n + 1) + j, b = a + n + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); bau.dazu('sack', g);
      for (let i = 0; i < 11; i++) { const w = rz() * 6.28, r = rz() * 0.16, q = new THREE.IcosahedronGeometry(0.05 + rz() * 0.03, 3), v = q.attributes.position; for (let k = 0; k < v.count; k++) { const h = Math.abs(Math.sin(v.getX(k) * 151 + v.getY(k) * 97 + v.getZ(k) * 61)), s = 0.72 + h * 0.45; v.setXYZ(k, v.getX(k) * s, v.getY(k) * s, v.getZ(k) * s); } q.computeVertexNormals(); bau.dazu(['karton', 'kegelweiss', 'sack', 'karton'][i % 4], q, new THREE.Matrix4().makeTranslation(p.x + Math.cos(w) * r, 0.9 + rz() * 0.07, p.z + Math.sin(w) * r)); }
      bau.drehkoerper('kegelweiss', [[0.028, 0], [0.04, 0.11], [0.042, 0.112], [0.038, 0.105], [0, 0.02]], p.x + 0.07, 0.95, p.z - 0.05, 18); } bau.rohr('eimer', [p.x, B, p.z], [p.x, B + 0.04, p.z], 0.23, 0.23, 16);
    for (let i = 0; i < 18; i++) { const w = i / 18 * 2 * Math.PI; bau.stab('gitter', [p.x + Math.cos(w) * 0.225, B, p.z + Math.sin(w) * 0.225], [p.x + Math.cos(w) * 0.295, 1.04, p.z + Math.sin(w) * 0.295], 0.022, 0.012); }
    for (const [yy, rr] of [[0.45, 0.252], [0.75, 0.275], [1.03, 0.3]]) bau.dazu('gitter', new THREE.TorusGeometry(rr, 0.012, 6, 40), new THREE.Matrix4().makeRotationX(Math.PI / 2).setPosition(p.x, yy + 0.017, p.z));
  }
  AUTOS.forEach((a, nr) => autoBauen(bau, a, nr)); BAEUME.forEach((p, i) => baum(bau, p, zufall(301 + i * 17))); SAECKE.forEach((p, i) => muell(bau, p, zufall(77 + i * 13)));
}

// Kahler Winterbaum: jeder Ast teilt sich in dünnere, die Zweige biegen sich nach oben; unten die Baumscheibe mit niedrigem Eisengitter
function baum(bau, p, rz) {
  const ast = (a, d, l, r, tiefe) => {   // ein Ast ist ein durchgehender Schlauch, damit keine Ringe an den Biegungen entstehen
    const n = [2, 3, 4, 6, 9][tiefe], ringe = [[a.clone(), d.clone(), r]], ab = []; let q = a.clone(), w = d.clone(), rr = r;
    for (let i = 0; i < n; i++) { w = w.clone().add(new THREE.Vector3(rz() - 0.5, (rz() - 0.35) * 0.6 + 0.08, rz() - 0.5).multiplyScalar(tiefe > 3 ? 0.13 : 0.3)).normalize(); q = q.clone().addScaledVector(w, l / n); rr *= tiefe > 3 ? 0.965 : 1 - 0.42 / n; ringe.push([q, w, rr]); if (tiefe > 0 && tiefe < 4 && i < n - 1 && i > 0 && rz() < 0.7) ab.push([q, w, l * (0.4 + rz() * 0.25), rr * 0.55, tiefe - 1]); }
    schlauch(ringe, [3, 4, 5, 8, 14][tiefe], tiefe > 3);
    for (const s of ab) seite(...s);
    if (tiefe > 0) { const m = tiefe > 3 ? 5 : tiefe > 2 ? 3 : 2; for (let i = 0; i < m; i++) seite(q, w, l * (tiefe > 3 ? 0.62 : 0.72) * (0.8 + rz() * 0.35), rr * (tiefe > 3 ? 0.55 : 0.68), tiefe - 1, i / m * 6.28 + rz() * 0.8); }
  };
  const schlauch = (ringe, k, stamm) => {
    const pos = [], uv = [], idx = [], x = new THREE.Vector3(1, 0, 0), h1 = rz() * 6.28; let lang = 0;
    ringe.forEach(([p0, w, r], i) => { if (i) lang += p0.distanceTo(ringe[i - 1][0]); const u = x.clone().addScaledVector(w, -x.dot(w)).normalize(), v = new THREE.Vector3().crossVectors(w, u);
      for (let j = 0; j <= k; j++) { const a = j / k * Math.PI * 2, f = r * (stamm ? 1 + Math.sin(a * 3 + h1 + lang) * 0.05 + (i === 0 ? 0.35 : i === 1 ? 0.08 : 0) : 1), t = p0.clone().addScaledVector(u, Math.cos(a) * f).addScaledVector(v, Math.sin(a) * f); pos.push(t.x, t.y, t.z); uv.push(a * r, lang); } });
    for (let i = 0; i < ringe.length - 1; i++) for (let j = 0; j < k; j++) { const a = i * (k + 1) + j, b = a + 1, c = a + k + 1; idx.push(a, b, c, b, c + 1, c); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); bau.dazu('rinde', g);
  };
  const seite = (a, w, l, r, tiefe, phi = rz() * 6.28) => { const quer = new THREE.Vector3(Math.cos(phi), 0, Math.sin(phi)); ast(a, w.clone().addScaledVector(quer, 0.55 + rz() * 0.35).normalize(), l, r, tiefe); };
  ast(new THREE.Vector3(p.x, B, p.z), new THREE.Vector3((rz() - 0.5) * 0.08, 1, (rz() - 0.5) * 0.08), 2.7, 0.095 + rz() * 0.025, 4);
  bau.box('erde', p.x, B + 0.012, p.z, 1.1, 0.03, 1.5); for (const e of [-1, 1]) { for (const y of [0.18, 0.4]) { bau.box('eisen', p.x + e * 0.57, B + y, p.z, 0.02, 0.02, 1.56); bau.box('eisen', p.x, B + y, p.z + e * 0.78, 1.14, 0.02, 0.02); } for (let i = 0; i <= 10; i++) bau.box('eisen', p.x + e * 0.57, B + 0.2, p.z - 0.78 + i * 0.156, 0.012, 0.4, 0.012); for (let i = 0; i <= 7; i++) bau.box('eisen', p.x - 0.57 + i * 0.163, B + 0.2, p.z + e * 0.78, 0.012, 0.4, 0.012); }
}
// Schwarze Müllsäcke: ausgebeulte Kugeln mit Falten zum Knoten hin, daneben flach gelegte Kartons
function muell(bau, p, rz) {
  const laengs = Math.abs(p.lx) < A.halb;   // an der Avenue liegen sie hintereinander entlang z
  for (let i = 0; i < p.n; i++) {
    const oben = i >= Math.ceil(p.n * 0.7), j = oben ? i - Math.ceil(p.n * 0.7) + 0.5 : i, u = (j - Math.ceil(p.n * 0.7) / 2 + 0.5) * 0.42, v = (i % 2 - 0.5) * 0.36, r = 0.27 + rz() * 0.07, g = new THREE.SphereGeometry(1, 44, 26), q = g.attributes.position, f = [0, 1, 2, 3, 4, 5].map(() => rz() * 6.28), nf = 7 + Math.floor(rz() * 5);
    for (let k = 0; k < q.count; k++) { const x = q.getX(k), y = q.getY(k), z = q.getZ(k), w = Math.atan2(z, x), h = (y + 1) / 2, beule = Math.sin(w * 2 + h * 3 + f[0]) * 0.09 + Math.sin(w * 3 - h * 5 + f[1]) * 0.07 + Math.sin(w * 5 + h * 8 + f[2]) * 0.04, zug = Math.abs(Math.sin(w * nf / 2 + f[3] + Math.sin(h * 4 + f[4]) * 0.8)), knick = Math.abs(Math.sin(w * 8 + h * 17 + f[5])) * 0.035;
      const rad = Math.sqrt(x * x + z * z), s = 1 + beule + (zug - 0.6) * 0.17 * h * h - knick, dach = h > 0.9 ? 0.12 : 1; let yy = Math.max(-0.7, y * 0.86 + beule * 0.4); if (h > 0.9) yy = 0.62 + (h - 0.9) * 3.6; q.setXYZ(k, x * s * (dach < 1 ? (h > 0.97 ? 0.75 : 0.3) : 1), yy, z * s * (dach < 1 ? (h > 0.97 ? 0.75 : 0.3) : 1)); }
    g.computeVertexNormals(); g.scale(r, r * 0.95, r); const m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler((rz() - 0.5) * 0.35, rz() * 6.28, (rz() - 0.5) * 0.35)); m.setPosition(p.x + (laengs ? v : u), B + r * 0.68 + (oben ? 0.3 : 0), p.z + (laengs ? u : v)); bau.dazu('sack', g, m);
  }
  const e = Math.ceil(p.n * 0.7) * 0.21 + 0.18; for (let i = 0; i < 3; i++) bau.box('karton', p.x + (laengs ? rz() * 0.1 : e), B + 0.03 + i * 0.022, p.z + (laengs ? e : rz() * 0.1), 0.5 + rz() * 0.2, 0.018, 0.45 + rz() * 0.2, 0, rz() * 0.5, 0);
}

// Hinter den Absperrungen am Stadtrand: Straßensperren mit Warnlampen, Häuser, Laternen und Ampeln der weiteren Straßen, Hochhäuser im Dunst
export const FERN = { z0: E.z + 9, x0: E.x + 9, schritt: 27, seite: A.fahrbahn + 0.75, seiteQ: Q.fahrbahn + 0.75 };
function kulisse(bau) {
  const sperre = (x, z, quer, b) => { const k = (m, u, y, d, bu, bh, bd) => quer ? bau.box(m, x + u, y, z + d, bu, bh, bd) : bau.box(m, x + d, y, z + u, bd, bh, bu);
    for (const y of [0.95, 0.6]) k('absperrung', 0, y, 0, b, 0.22, 0.03); for (const e of [-1, 1]) { k('sperrfuss', e * (b / 2 - 0.12), 0.55, 0.02, 0.05, 1.1, 0.05); k('sperrfuss', e * (b / 2 - 0.12), 0.03, 0, 0.06, 0.06, 0.6); k('warnlicht', e * (b / 2 - 0.12), 1.17, 0, 0.13, 0.13, 0.07); } };
  const lat = (x, z, ax, az) => { bau.rohr('mastfern', [x, 0, z], [x, 9, z], 0.11, 0.07, 8); bau.rohr('mastfern', [x, 8.9, z], [x + ax * 2.3, 9.15, z + az * 2.3], 0.05, 0.05, 6); bau.box('leuchtefern', x + ax * 2.4, 9.05, z + az * 2.4, ax ? 0.6 : 0.3, 0.09, ax ? 0.3 : 0.6); };
  const punkt = (m, x, y, z, r) => bau.dazu(m, new THREE.SphereGeometry(r, 10, 8), new THREE.Matrix4().makeTranslation(x, y, z));
  for (const f of FELDER) { const rz = zufall(7 + f.nr * 13), { ox, oz } = f;
    for (const e of [-1, 1]) {
      const r = aussen(f, e, e);   // r.z: Ende der Avenue auf dieser Seite, r.x: Ende der Querstraße
      if (r.z) { for (let i = 0; i < 9; i++) sperre(ox - A.halb + 1.5 + i * 3.43, oz + e * (E.z + rz() * 0.5), true, 1.9); for (let i = 0, z = FERN.z0; z < W; z += FERN.schritt / 2, i++) { const v = i % 2 ? 1 : -1; lat(ox + v * FERN.seite, oz + e * z, -v, 0); }
        for (const vx of [1, -1]) for (let b = E.z; b < W;) { const l = 9 + rz() * 12, hh = 15 + rz() * 24; bau.box('kulisse', ox + vx * (A.halb + 10), hh / 2, oz + e * (b + l / 2), 20, hh, l); bau.box('kulissesims', ox + vx * (A.halb + 9.8), hh, oz + e * (b + l / 2), 20.4, 0.7, l); b += l; }
        for (const [x, z] of [[-5, 88], [4, 88], [-5, 134], [3, 134]]) { punkt('fernrot', ox + x, 5.6, oz + e * z, 0.16); bau.box('mastfern', ox + x, 5.6, oz + e * (z + 0.3), 0.4, 1.1, 0.2); }   // Ampeln der nächsten Kreuzungen
        if (e < 0) for (const [x, z] of [[-3, -72], [3.6, -104], [0.5, -118]]) for (const q of [-0.65, 0.65]) punkt('fernrot', ox + x + f.ix * 1.7 + q, 0.75, oz + z - f.ix * 6, 0.075); }   // Rücklichter
      if (r.x) { for (let i = 0; i < 5; i++) sperre(ox + e * (E.x + rz() * 0.5), oz - Q.halb + 1.7 + i * 3.7, false, 1.9); for (let i = 0, x = FERN.x0; x < W; x += FERN.schritt / 2, i++) { const v = i % 2 ? 1 : -1; lat(ox + e * x, oz + v * FERN.seiteQ, 0, -v); }
        for (const vz of [1, -1]) for (let a = E.x; a < W;) { const l = 8 + rz() * 9, hh = 15 + rz() * 12; bau.box('kulisse', ox + e * (a + l / 2), hh / 2, oz + vz * (Q.halb + 9), l, hh, 18); bau.box('kulissesims', ox + e * (a + l / 2), hh, oz + vz * (Q.halb + 8.8), l, 0.7, 18.4); a += l; }
        for (const z of [-2, 3]) { punkt('ferngruen', ox + e * 98, 5.6, oz + z, 0.16); bau.box('mastfern', ox + e * 98, 5.6, oz + z + 0.3, 0.4, 1.1, 0.2); }
        if (e < 0) for (const [x, z] of [[-88, 1.4], [-112, 1.2]]) for (const q of [-0.6, 0.6]) punkt('fernweiss', ox + x - f.iz * 7, 0.7, oz + z + q, 0.1); }
    } }
  // Hochhäuser: gestufte Türme in mehreren Tiefen rund um die Stadt, alle erfunden; rote Warnlichter auf den höchsten
  const rz = zufall(7), mx = (RAND.x0 + RAND.x1) / 2, mz = (RAND.z0 + RAND.z1) / 2;
  for (const [dx, dz] of [[0, -1], [0, 1], [1, 0], [-1, 0]]) for (let i = 0; i < 26; i++) {
    const quer = -275 + i * 21 + rz() * 14, weit = 158 + rz() * 140 + (dx ? STADT.px : STADT.pz) / 2, hh = 45 + rz() ** 2 * 175, b = 17 + rz() * 17, x = mx + (dx ? dx * weit : quer), z = mz + (dz ? dz * weit : quer), stufen = 1 + Math.floor(rz() * 3); let y = 0, bb = b;
    for (let k = 0; k < stufen; k++) { const t = k === stufen - 1 ? hh - y : (hh - y) * (0.45 + rz() * 0.25); bau.box('ferne', x, y + t / 2, z, bb, t, bb * (0.8 + rz() * 0.3)); y += t; bb *= 0.62 + rz() * 0.2; }
    if (hh > 120) { bau.box('ferne', x, hh + 9, z, 0.9, 18, 0.9); punkt('fernrot', x, hh + 18, z, 0.7); }
  }
}

// Lampen über den Ladenschildern: dunkles Gehäuse an zwei Armen, darunter ein Leuchtstreifen, der Schild, Wand und Gehweg anstrahlt
function schildlampen(bau) {
  for (const { q, lampe } of ladenPlan(SCHILDER)) if (lampe) { const [nx, nz] = q.n, quer = !!nx, x = q.p[0] + nx * 0.3, z = q.p[2] + nz * 0.3, y = q.p[1] + q.h / 2, k = (m, yy, b, h, d) => bau.box(m, x, yy, z, quer ? d : b, h, quer ? b : d);
    k('stoss', y + 0.2, q.b * 0.82, 0.05, 0.09); k('schildlicht', y + 0.168, q.b * 0.8, 0.014, 0.05); for (const e of [-1, 1]) bau.stab('stoss', [x + (quer ? 0 : e * q.b * 0.36), y + 0.2, z + (quer ? e * q.b * 0.36 : 0)], [x - nx * 0.3 + (quer ? 0 : e * q.b * 0.36), y + 0.2, z - nz * 0.3 + (quer ? e * q.b * 0.36 : 0)], 0.025, 0.025); }
}
function kleinkram(bau) {
  for (const p of KAESTEN) {   // Zeitungskasten: Fuß, Kasten mit schrägem Dach, Fenster zum Gehweg, Griff und Münzkasten
    const s = Math.sign(p.lx), f = 'kasten' + p.farbe, B2 = B + 0.42; bau.box('stoss', p.x, B + 0.02, p.z, 0.38, 0.04, 0.4); bau.box('stoss', p.x, B + 0.2, p.z, 0.12, 0.4, 0.12); bau.box(f, p.x, B2 + 0.3, p.z, 0.4, 0.6, 0.46); bau.box(f, p.x - s * 0.01, B2 + 0.63, p.z, 0.44, 0.07, 0.48, 0, 0, s * 0.1);
    bau.box('fenster', p.x + s * 0.203, B2 + 0.33, p.z, 0.012, 0.36, 0.36); for (const e of [-1, 1]) { bau.box(f, p.x + s * 0.208, B2 + 0.33 + e * 0.19, p.z, 0.02, 0.025, 0.4); bau.box(f, p.x + s * 0.208, B2 + 0.33, p.z + e * 0.19, 0.02, 0.4, 0.025); }
    bau.rohr('griff', [p.x + s * 0.24, B2 + 0.55, p.z - 0.1], [p.x + s * 0.24, B2 + 0.55, p.z + 0.1], 0.01, 0.01, 8); bau.box('stoss', p.x + s * 0.02, B2 + 0.74, p.z - 0.13, 0.16, 0.16, 0.14); }
  for (const p of KEGEL) { bau.box('kegel', p.x, 0.02, p.z, 0.38, 0.04, 0.38); bau.drehkoerper('kegel', [[0.15, 0.04], [0.122, 0.18], [0.102, 0.28]], p.x, 0, p.z, 24); bau.drehkoerper('kegelweiss', [[0.103, 0.28], [0.074, 0.42]], p.x, 0, p.z, 24); bau.drehkoerper('kegel', [[0.074, 0.42], [0.063, 0.48]], p.x, 0, p.z, 24); bau.drehkoerper('kegelweiss', [[0.064, 0.48], [0.05, 0.55]], p.x, 0, p.z, 24); bau.drehkoerper('kegel', [[0.05, 0.55], [0.03, 0.68], [0.024, 0.7], [0, 0.7]], p.x, 0, p.z, 24); }
  RAEDER.forEach((p, nr) => {   // Fahrrad: zwei Laufräder mit Speichen, Rahmen aus Rohren, Lenker, Sattel, Kette
    const q = (u, y, v = 0) => p.l === 'x' ? [p.x + u, B + y, p.z + v] : [p.x + v, B + y, p.z + u], r = (m, a, b, d = 0.014) => bau.rohr(m, a, b, d, d, 8), dreh = p.l === 'x' ? 0 : Math.PI / 2, f = nr ? 'kasten3' : 'kasten1', c = [-0.08, 0.28], s1 = [-0.24, 0.8], h1 = [0.4, 0.82], h2 = [0.44, 0.7];
    for (const u of [-0.52, 0.54]) { const m = new THREE.Matrix4().makeRotationY(dreh).setPosition(...q(u, 0.34)); bau.dazu('reifen', new THREE.TorusGeometry(0.325, 0.017, 8, 40), m.clone()); bau.dazu('felge', new THREE.TorusGeometry(0.303, 0.009, 6, 40), m.clone()); r('griff', q(u, 0.34, -0.05), q(u, 0.34, 0.05), 0.02); for (let i = 0; i < 20; i++) { const w = i / 20 * 6.283, w2 = w + (i % 2 ? 0.35 : -0.35); bau.stab('felge', q(u + Math.cos(w2) * 0.02, 0.34 + Math.sin(w2) * 0.02, i % 2 ? 0.03 : -0.03), q(u + Math.cos(w) * 0.3, 0.34 + Math.sin(w) * 0.3), 0.003, 0.003); } }
    r(f, q(...c), q(...s1)); r(f, q(...c), q(...h2), 0.017); r(f, q(...s1), q(...h1)); r(f, q(...h1), q(...h2), 0.018); for (const v of [-0.045, 0.045]) { r(f, q(c[0], c[1], v * 0.6), q(-0.52, 0.34, v), 0.009); r(f, q(-0.22, 0.74, v * 0.4), q(-0.52, 0.34, v), 0.008); r(f, q(0.445, 0.69, v), q(0.54, 0.34, v), 0.011); }
    r('griff', q(...s1), q(-0.28, 0.95), 0.012); bau.kasten('reifen', new THREE.SphereGeometry(1, 16, 10), [1, 1, 1], new THREE.Matrix4().makeRotationY(dreh).scale(new THREE.Vector3(0.14, 0.035, 0.07)).setPosition(...q(-0.29, 0.97))); r('griff', q(...h1), q(0.38, 0.95), 0.012); r('stoss', q(0.42, 0.97, -0.28), q(0.42, 0.97, 0.28), 0.011); for (const v of [-1, 1]) r('reifen', q(0.42, 0.97, v * 0.28), q(0.36, 0.97, v * 0.3), 0.016);
    r('felge', q(c[0], c[1], 0.05), q(c[0], c[1], 0.056), 0.085); r('stoss', q(-0.08, 0.36, 0.053), q(-0.52, 0.37, 0.053), 0.005); r('stoss', q(-0.08, 0.2, 0.053), q(-0.52, 0.31, 0.053), 0.005); r('stoss', q(-0.08, 0.28, 0.07), q(0.02, 0.15, 0.07), 0.01); r('stoss', q(-0.08, 0.28, -0.06), q(-0.18, 0.41, -0.06), 0.01); r('stoss', q(0.02, 0.15, 0.07), q(0.02, 0.15, 0.16), 0.014); r('stoss', q(-0.18, 0.41, -0.06), q(-0.18, 0.41, -0.15), 0.014); });
  // Kellerluken aus Stahl vor Läden und Löschwasser-Anschlüsse an der Hauswand
  for (const { nr, ox, oz } of FELDER) for (const vx of [1, -1]) for (const vz of [1, -1]) for (const i of [1, 2, 3]) { const z = oz + vz * (Q.halb + i * G + 1.6), x = ox + vx * (A.halb - 1.05), zb = oz + vz * (Q.halb + i * G + 0.12), xw = ox + vx * A.halb;
    if ((nr + i + (vx > 0) + 2 * (vz > 0)) % 2) { bau.box('eisen', x, B + 0.012, z, 1.62, 0.03, 1.82); for (const e of [-1, 1]) { bau.box('luke', x, B + 0.032, z + e * 0.44, 1.5, 0.022, 0.86); bau.box('griff', x - vx * 0.5, B + 0.05, z + e * 0.08, 0.16, 0.014, 0.02); for (const g of [-0.5, 0.5]) bau.rohr('eisen', [x + g - 0.06, B + 0.045, z + e * 0.87], [x + g + 0.06, B + 0.045, z + e * 0.87], 0.014, 0.014, 8); } }
    else { bau.rohr('messing', [xw, 0.95, zb], [xw - vx * 0.05, 0.95, zb], 0.16, 0.16, 24); bau.rohr('messing', [xw - vx * 0.04, 0.95, zb], [xw - vx * 0.14, 0.95, zb], 0.06, 0.06, 14); for (const e of [-1, 1]) { bau.rohr('messing', [xw - vx * 0.12, 0.95, zb], [xw - vx * 0.22, 0.93, zb + e * 0.1], 0.045, 0.045, 14); bau.rohr('hydrant', [xw - vx * 0.215, 0.931, zb + e * 0.095], [xw - vx * 0.26, 0.922, zb + e * 0.135], 0.056, 0.056, 14); } } }
}

export function eckeBauen(bau) { boden(bau); haeuser(bau); schildlampen(bau); strassenmoebel(bau); kleinkram(bau); abgang(bau); geruest(bau); kulisse(bau); return bau; }
