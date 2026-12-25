// Alle Maße der Straßenecke in Metern. Bild, Berührung und Prüfskript rechnen mit denselben Zahlen.
// x: nach Osten, y: hoch (0 = Fahrbahn), z: nach Süden (Norden = -z). Nullpunkt = Mitte der Kreuzung.
// Die Avenue läuft von Süd nach Nord (entlang z), die Querstraße von West nach Ost (entlang x).
const FUSS = 0.3048;
export const M = {
  av: { halb: 50 * FUSS, fahrbahn: 30 * FUSS },     // Avenue 100 Fuß zwischen den Hauswänden, Fahrbahn 60 Fuß, Gehwege je 20 Fuß
  qu: { halb: 30 * FUSS, fahrbahn: 16 * FUSS },     // Querstraße 60 Fuß, Fahrbahn 32 Fuß, Gehwege je 14 Fuß
  grund: 25 * FUSS,                                 // Grundstücksbreite 7,62 m
  bord: 0.15, bordbreite: 0.18, eckradius: 3.7,     // nachempfunden
  spur: 10 * FUSS, parken: 8 * FUSS,
  zebra: 3.7, balken: 0.6,
  eg: 4.0, geschoss: 3.0, attika: 0.9,              // nachempfunden
  laterne: { hoehe: 30 * FUSS, arm: 2.4 },
  ampel: { hoehe: 6.5, kopf: 5.6 },                 // nachempfunden
  welt: 140,                                        // so weit reichen Boden und Kulisse
  dampf: { x: -5.5, z: 2.0 },                       // Gullydeckel mit Dampf
  start: { x: -13.4, z: 11.8, gier: -0.9, nick: 0.03 },
  auge: 1.7, augeGeduckt: 1.0, radius: 0.3,
};
M.ende = { z: M.qu.halb + 4 * M.grund, x: M.av.halb + 5 * M.grund };   // begehbar bis 39,62 m (Avenue) und 53,34 m (Querstraße)
const A = M.av, Q = M.qu, G = M.grund, R = M.eckradius;

export function zufall(saat) {
  let a = saat >>> 0;
  return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// Gehweg oder Fahrbahn? Die Ecken der Gehwege sind abgerundet.
export function aufGehweg(x, z) {
  const ax = Math.abs(x), az = Math.abs(z);
  if (ax < A.fahrbahn || az < Q.fahrbahn) return false;
  if (ax < A.fahrbahn + R && az < Q.fahrbahn + R) return Math.hypot(ax - A.fahrbahn - R, az - Q.fahrbahn - R) <= R;
  return true;
}
export const bodenhoehe = (x, z) => aufGehweg(x, z) ? M.bord : 0;

// Weiße Farbe auf der Fahrbahn: Zebrastreifen, Haltelinien, Spurlinien. Dieselbe Rechnung steht als Grafikprogramm in oberflaechen.js.
export function markierung(x, z) {
  const ax = Math.abs(x), az = Math.abs(z), br = v => v - Math.floor(v);
  const zq = Q.fahrbahn + (Q.halb - Q.fahrbahn) / 2, xa = A.fahrbahn + (A.halb - A.fahrbahn) / 2, h = M.zebra / 2;
  if (Math.abs(az - zq) < h && x > -A.fahrbahn + 0.45 && x < A.fahrbahn - 0.3 && br((x + A.fahrbahn - 0.45) / 1.2) < 0.5) return true;   // über die Avenue
  if (Math.abs(ax - xa) < h && z > -Q.fahrbahn + 0.35 && z < Q.fahrbahn - 0.3 && br((z + Q.fahrbahn - 0.35) / 1.2) < 0.5) return true;   // über die Querstraße
  if (ax < A.fahrbahn - M.parken && z > Q.halb + 0.5 && z < Q.halb + 0.9) return true;   // Haltelinie Avenue (Fahrt nach Norden)
  if (az < Q.fahrbahn - M.parken && x < -A.halb - 0.5 && x > -A.halb - 0.9) return true;   // Haltelinie Querstraße (Fahrt nach Osten)
  if (az > 13 && ax < M.spur * 1.5 && Math.abs(br(x / M.spur + 0.5) - 0.5) * M.spur < 0.06 && br((az - 13) / 12) < 0.25) return true;   // Spurlinien
  return false;
}

// Häuser: in jedem der vier Viertel vier Häuser an der Avenue (das erste ist das Eckhaus) und drei an der Querstraße.
// vx, vz = Vorzeichen des Viertels. Das Diner sitzt im Eckhaus im Nordosten (vx = 1, vz = -1).
export const HAEUSER = (() => {
  const l = [], rz = zufall(1811);
  for (const vx of [1, -1]) for (const vz of [1, -1]) {
    for (let i = 0; i < 4; i++) { const g = i === 0 ? 6 : 5 + (rz() < 0.4 ? 1 : 0); l.push({ art: i === 0 ? 'ecke' : 'avenue', vx, vz, a0: A.halb, a1: A.halb + 2 * G, b0: Q.halb + i * G, b1: Q.halb + (i + 1) * G, geschosse: g, stein: 1 + Math.floor(rz() * 4), diner: i === 0 && vx === 1 && vz === -1 }); }
    for (let j = 0; j < 3; j++) l.push({ art: 'quer', vx, vz, a0: A.halb + (2 + j) * G, a1: A.halb + (3 + j) * G, b0: Q.halb, b1: Q.halb + 16, geschosse: 5 + (rz() < 0.3 ? 1 : 0), stein: 1 + Math.floor(rz() * 4) });
  }
  for (const h of l) {   // a = Abstand von der Avenue-Mitte (x), b = Abstand von der Querstraßen-Mitte (z)
    h.x0 = Math.min(h.vx * h.a0, h.vx * h.a1); h.x1 = Math.max(h.vx * h.a0, h.vx * h.a1); h.z0 = Math.min(h.vz * h.b0, h.vz * h.b1); h.z1 = Math.max(h.vz * h.b0, h.vz * h.b1);
    h.hoehe = M.eg + (h.geschosse - 1) * M.geschoss + M.attika;
  }
  return l;
})();
export const TREPPE = { breite: 1.5, tiefe: 1.7, hoehe: 0.9 };   // Eingangstreppe der Häuser an der Querstraße

// Laternen: Fuß am Bordstein, der Arm zeigt zur Fahrbahn (ax, az).
const kante = A.fahrbahn + 0.75, kanteQ = Q.fahrbahn + 0.75;
const eckeX = A.fahrbahn + R - (R - 0.6) * Math.SQRT1_2, eckeZ = Q.fahrbahn + R - (R - 0.6) * Math.SQRT1_2;   // 0,6 m hinter dem runden Bordstein an der Ecke
export const LATERNEN = [
  { x: kante, z: -11.2, ax: -1, az: 0 }, { x: -kante, z: 14.5, ax: 1, az: 0 }, { x: -kante, z: -31, ax: 1, az: 0 }, { x: kante, z: 31, ax: -1, az: 0 },
  { x: 37, z: kanteQ, ax: 0, az: -1 }, { x: -37, z: -kanteQ, ax: 0, az: 1 },
];
// Ampelmasten: Arm über die Fahrbahn. Die Avenue fährt nach Norden, die Querstraße nach Osten; die Ampel hängt jeweils hinter der Kreuzung.
export const AMPELN = [
  { x: eckeX, z: -eckeZ, ax: -1, az: 0, arm: 8.5, farbe: 'rot', strasse: 'avenue' },
  { x: eckeX, z: eckeZ, ax: 0, az: -1, arm: 5.5, farbe: 'gruen', strasse: 'quer' },
];
export const FUSSAMPELN = [{ x: -eckeX, z: eckeZ }, { x: -eckeX, z: -eckeZ }];   // an den beiden Ecken ohne Ampelmast; an den anderen hängt die Fußgänger-Ampel am Mast
export const HYDRANTEN = [{ x: -kante + 0.15, z: 12.2 }, { x: -30, z: kanteQ - 0.15 }];
export const EIMER = [{ x: -(A.fahrbahn + 0.9), z: 9.9 }, { x: A.fahrbahn + 1.0, z: -9.9 }];
// Kahle Straßenbäume am Bordstein der Avenue und Müllsäcke, die nachts zur Abholung an der Straße stehen
export const BAEUME = [{ x: kante + 0.35, z: -19.5 }, { x: kante + 0.35, z: -34 }, { x: -kante - 0.35, z: -17 }, { x: -kante - 0.35, z: -36 }, { x: kante + 0.35, z: 18 }, { x: kante + 0.35, z: 36 }, { x: -kante - 0.35, z: 21 }, { x: -kante - 0.35, z: 33 }];
export const SAECKE = [{ x: kante + 0.25, z: -25.5, n: 7 }, { x: -kante - 0.25, z: 27.5, n: 6 }, { x: 45.5, z: -(kanteQ + 0.15), n: 5 }, { x: -20.5, z: -(kanteQ + 0.15), n: 5 }];
export const KAESTEN = [-12.7, -13.3, -13.9].map((z, i) => ({ x: kante + 0.3, z, farbe: i + 1 })).concat([{ x: -kante - 0.3, z: 11.0, farbe: 2 }]);   // Zeitungskästen ohne Schrift
export const RAEDER = [{ x: -kante - 0.22, z: 15.75, l: 'z' }, { x: 35.7, z: kanteQ + 0.1, l: 'x' }];   // angeschlossene Fahrräder an Laternen
export const KEGEL = [{ x: M.dampf.x + 0.95, z: M.dampf.z + 0.5 }, { x: M.dampf.x - 0.8, z: M.dampf.z + 0.85 }, { x: M.dampf.x - 0.1, z: M.dampf.z - 1.05 }];   // Leitkegel um den dampfenden Gully
export const GULLYS = [{ ...M.dampf }, { x: 3.2, z: -1.5 }, { x: 1.5, z: 24 }, { x: -2, z: -27 }, { x: 26, z: 1.2 }, { x: -33, z: -0.8 }];
// Geparkte Autos: Mitte, Fahrtrichtung ('z' Avenue, 'x' Querstraße), Lackfarbe 1 bis 3
const pa = A.fahrbahn - M.parken / 2, pq = Q.fahrbahn - M.parken / 2;
export const AUTO = { laenge: 4.7, breite: 1.8, hoehe: 1.45 };
export const AUTOS = [
  { x: pa, z: -17.2, l: 'z', lack: 1 }, { x: pa, z: -23.4, l: 'z', lack: 2 }, { x: -pa, z: -20.5, l: 'z', lack: 3 }, { x: pa, z: 22, l: 'z', lack: 1 }, { x: -pa, z: 24.5, l: 'z', lack: 2 },
  { x: 24, z: -pq, l: 'x', lack: 3 }, { x: 30.6, z: -pq, l: 'x', lack: 1 }, { x: -27, z: -pq, l: 'x', lack: 2 }, { x: 41, z: pq, l: 'x', lack: 1 }, { x: -41, z: pq, l: 'x', lack: 3 },
];

export function hindernisse() {
  const l = [], O = 60, E = M.ende, W = M.welt;
  const kreis = (name, x, z, r, y1) => l.push({ name, typ: 'kreis', x, z, r, y0: -1, y1 });
  const kasten = (name, x0, x1, z0, z1, y1 = O) => l.push({ name, typ: 'kasten', x0, x1, z0, z1, y0: -1, y1 });
  for (const h of HAEUSER) kasten(h.diner ? 'Diner' : 'Haus', h.x0, h.x1, h.z0, h.z1);
  for (const vx of [1, -1]) for (const vz of [1, -1]) {   // Hof hinter den Häusern und alles dahinter
    kasten('Hof', Math.min(vx * (A.halb + 2 * G), vx * W), Math.max(vx * (A.halb + 2 * G), vx * W), Math.min(vz * (Q.halb + 16), vz * W), Math.max(vz * (Q.halb + 16), vz * W));
  }
  kasten('Absperrung', -W, W, -W, -E.z); kasten('Absperrung', -W, W, E.z, W); kasten('Absperrung', -W, -E.x, -W, W); kasten('Absperrung', E.x, W, -W, W);
  for (const h of HAEUSER) if (h.art === 'quer') { const m = (h.x0 + h.x1) / 2, T = TREPPE; kasten('Eingangstreppe', m - T.breite / 2, m + T.breite / 2, Math.min(h.vz * Q.halb, h.vz * (Q.halb - T.tiefe)), Math.max(h.vz * Q.halb, h.vz * (Q.halb - T.tiefe)), T.hoehe + 1.1); }
  for (const p of LATERNEN) kreis('Laterne', p.x, p.z, 0.13, 9);
  for (const p of AMPELN) kreis('Ampelmast', p.x, p.z, 0.14, 7);
  for (const p of FUSSAMPELN) kreis('Fußgänger-Ampel', p.x, p.z, 0.08, 3);
  for (const p of HYDRANTEN) kreis('Hydrant', p.x, p.z, 0.2, 0.95);
  for (const p of BAEUME) { kreis('Baum', p.x, p.z, 0.2, 7); kasten('Baumgitter', p.x - 0.58, p.x + 0.58, p.z - 0.79, p.z + 0.79, 1.2); }   // höher als ein Sprung
  for (const p of SAECKE) kreis('Müllsäcke', p.x, p.z, 0.75, 0.75);
  for (const p of KAESTEN) kasten('Zeitungskasten', p.x - 0.23, p.x + 0.23, p.z - 0.25, p.z + 0.25, 1.25); for (const p of KEGEL) kreis('Leitkegel', p.x, p.z, 0.18, 1.2);
  for (const p of RAEDER) { const a = p.l === 'x' ? 0.9 : 0.2, b = p.l === 'x' ? 0.2 : 0.9; kasten('Fahrrad', p.x - a, p.x + a, p.z - b, p.z + b, 1.2); }
  for (const p of EIMER) kreis('Mülleimer', p.x, p.z, 0.3, 1.1);
  for (const a of AUTOS) { const hx = (a.l === 'x' ? AUTO.laenge : AUTO.breite) / 2, hz = (a.l === 'x' ? AUTO.breite : AUTO.laenge) / 2; kasten('Auto', a.x - hx, a.x + hx, a.z - hz, a.z + hz, AUTO.hoehe); }
  return l;
}
