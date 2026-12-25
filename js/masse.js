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
// Die Stadt besteht aus vier gleich großen Feldern mit je einer Kreuzung in der Mitte. Feld 0 ist die alte Diner-Ecke, 1 liegt im Norden, 2 im Osten, 3 im Nordosten.
// Zwischen den vier Kreuzungen steht ein ganzer Häuserblock, um den man herumlaufen kann. Alles in einem Feld wird mit örtlichen Zahlen (lx, lz) ab der Mitte seiner Kreuzung beschrieben.
export const STADT = { px: 2 * M.ende.x, pz: 2 * M.ende.z };
export const FELDER = [[0, 0], [0, 1], [1, 0], [1, 1]].map(([ix, iz], nr) => ({ nr, ix, iz, ox: ix * STADT.px, oz: iz ? -iz * STADT.pz : 0 }));
export const RAND = { x0: -M.ende.x, x1: M.ende.x + STADT.px, z0: -M.ende.z - STADT.pz, z1: M.ende.z };   // Außengrenze des begehbaren Teils
export const aussen = (f, vx, vz) => ({ x: vx < 0 ? f.ix === 0 : f.ix === 1, z: vz > 0 ? f.iz === 0 : f.iz === 1 });   // liegt diese Seite des Feldes am Stadtrand?
export const feldNr = (x, z) => (x > M.ende.x ? 2 : 0) + (z < -M.ende.z ? 1 : 0);
export const oertlich = (x, z) => { const f = FELDER[feldNr(x, z)]; return [x - f.ox, z - f.oz]; };
const verteilt = liste => FELDER.flatMap(f => liste(f).map(p => ({ ...p, lx: p.x, lz: p.z, x: p.x + f.ox, z: p.z + f.oz, feld: f.nr })));

export function zufall(saat) {
  let a = saat >>> 0;
  return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// Gehweg oder Fahrbahn? Die Ecken der Gehwege sind abgerundet.
export function aufGehweg(wx, wz) {
  const [x, z] = oertlich(wx, wz);
  const ax = Math.abs(x), az = Math.abs(z);
  if (ax < A.fahrbahn || az < Q.fahrbahn) return false;
  if (ax < A.fahrbahn + R && az < Q.fahrbahn + R) return Math.hypot(ax - A.fahrbahn - R, az - Q.fahrbahn - R) <= R;
  return true;
}
export const bodenhoehe = (x, z) => aufGehweg(x, z) ? M.bord : 0;

// Weiße Farbe auf der Fahrbahn: Zebrastreifen, Haltelinien, Spurlinien. Dieselbe Rechnung steht als Grafikprogramm in oberflaechen.js.
export function markierung(wx, wz) {
  const [x, z] = oertlich(wx, wz);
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
  const l = []; for (const F of FELDER) { const rz = zufall(1811 + F.nr * 97), n0 = l.length;
  for (const vx of [1, -1]) for (const vz of [1, -1]) {
    for (let i = 0; i < 4; i++) { const g = i === 0 ? 6 : 5 + (rz() < 0.4 ? 1 : 0); l.push({ art: i === 0 ? 'ecke' : 'avenue', vx, vz, a0: A.halb, a1: A.halb + 2 * G, b0: Q.halb + i * G, b1: Q.halb + (i + 1) * G, geschosse: g, stein: 1 + Math.floor(rz() * 4), diner: F.nr === 0 && i === 0 && vx === 1 && vz === -1 }); }
    for (let j = 0; j < 3; j++) l.push({ art: 'quer', vx, vz, a0: A.halb + (2 + j) * G, a1: A.halb + (3 + j) * G, b0: Q.halb, b1: Q.halb + 16, geschosse: 5 + (rz() < 0.3 ? 1 : 0), stein: 1 + Math.floor(rz() * 4) });
  }
  for (const h of l.slice(n0)) {   // a = Abstand von der Avenue-Mitte (x), b = Abstand von der Querstraßen-Mitte (z)
    Object.assign(h, { feld: F.nr, ox: F.ox, oz: F.oz }); h.x0 = F.ox + Math.min(h.vx * h.a0, h.vx * h.a1); h.x1 = F.ox + Math.max(h.vx * h.a0, h.vx * h.a1); h.z0 = F.oz + Math.min(h.vz * h.b0, h.vz * h.b1); h.z1 = F.oz + Math.max(h.vz * h.b0, h.vz * h.b1);
    h.hoehe = M.eg + (h.geschosse - 1) * M.geschoss + M.attika;
  } }
  return l;
})();
export const TREPPE = { breite: 1.5, tiefe: 1.7, hoehe: 0.9 };   // Eingangstreppe der Häuser an der Querstraße

// Laternen: Fuß am Bordstein, der Arm zeigt zur Fahrbahn (ax, az).
const kante = A.fahrbahn + 0.75, kanteQ = Q.fahrbahn + 0.75;
const eckeX = A.fahrbahn + R - (R - 0.6) * Math.SQRT1_2, eckeZ = Q.fahrbahn + R - (R - 0.6) * Math.SQRT1_2;   // 0,6 m hinter dem runden Bordstein an der Ecke
export const LATERNEN = verteilt(() => [
  { x: kante, z: -11.2, ax: -1, az: 0 }, { x: -kante, z: 14.5, ax: 1, az: 0 }, { x: -kante, z: -31, ax: 1, az: 0 }, { x: kante, z: 31, ax: -1, az: 0 },
  { x: 37, z: kanteQ, ax: 0, az: -1 }, { x: -37, z: -kanteQ, ax: 0, az: 1 },
]);
// Ampelmasten: Arm über die Fahrbahn. Die Avenue fährt nach Norden, die Querstraße nach Osten; die Ampel hängt jeweils hinter der Kreuzung.
export const AMPELN = verteilt(() => [
  { x: eckeX, z: -eckeZ, ax: -1, az: 0, arm: 8.5, farbe: 'rot', strasse: 'avenue' },
  { x: eckeX, z: eckeZ, ax: 0, az: -1, arm: 5.5, farbe: 'gruen', strasse: 'quer' },
]);
export const FUSSAMPELN = verteilt(() => [{ x: -eckeX, z: eckeZ }, { x: -eckeX, z: -eckeZ }]);   // an den beiden Ecken ohne Ampelmast; an den anderen hängt die Fußgänger-Ampel am Mast
export const HYDRANTEN = verteilt(() => [{ x: -kante + 0.15, z: 12.2 }, { x: -30, z: kanteQ - 0.15 }]);
export const EIMER = verteilt(() => [{ x: -(A.fahrbahn + 0.9), z: 9.9 }, { x: A.fahrbahn + 1.0, z: -9.9 }]);
// Kahle Straßenbäume am Bordstein der Avenue und Müllsäcke, die nachts zur Abholung an der Straße stehen
const ohne = (liste, weg) => liste.filter((_, i) => !weg.includes(i));   // in den neuen Feldern fehlen einzelne Dinge, damit sich die Ecken unterscheiden
export const BAEUME = verteilt(f => ohne([{ x: kante + 0.35, z: -19.5 }, { x: kante + 0.35, z: -34 }, { x: -kante - 0.35, z: -17 }, { x: -kante - 0.35, z: -36 }, { x: kante + 0.35, z: 18 }, { x: kante + 0.35, z: 36 }, { x: -kante - 0.35, z: 21 }, { x: -kante - 0.35, z: 33 }], [[], [0, 5], [3, 4, 6], [1, 2, 7]][f.nr]));
export const SAECKE = verteilt(f => ohne([{ x: kante + 0.25, z: -25.5, n: 7 }, { x: -kante - 0.25, z: 27.5, n: 6 }, { x: 45.5, z: -(kanteQ + 0.15), n: 5 }, { x: -20.5, z: -(kanteQ + 0.15), n: 5 }], [[], [0, 3], [1, 2], [0, 1]][f.nr]));
export const KAESTEN = verteilt(f => f.nr === 1 ? [] : [-12.7, -13.3, -13.9].map((z, i) => ({ x: kante + 0.3, z, farbe: i + 1 })).concat([{ x: -kante - 0.3, z: 11.0, farbe: 2 }]).slice(0, f.nr ? 3 : 4));   // Zeitungskästen ohne Schrift
export const RAEDER = verteilt(f => ohne([{ x: -kante - 0.22, z: 15.75, l: 'z' }, { x: 35.7, z: kanteQ + 0.1, l: 'x' }], [[], [1], [0], [1]][f.nr]));   // angeschlossene Fahrräder an Laternen
export const KEGEL = verteilt(f => f.nr === 0 || f.nr === 3 ? [{ x: M.dampf.x + 0.95, z: M.dampf.z + 0.5 }, { x: M.dampf.x - 0.8, z: M.dampf.z + 0.85 }, { x: M.dampf.x - 0.1, z: M.dampf.z - 1.05 }] : []);   // Leitkegel um den dampfenden Gully
export const GULLYS = verteilt(() => [{ ...M.dampf }, { x: 3.2, z: -1.5 }, { x: 1.5, z: 24 }, { x: -2, z: -27 }, { x: 26, z: 1.2 }, { x: -33, z: -0.8 }]);
export const DAMPF = [[0, 0], [0, 4], [1, 2], [2, 0], [2, 5], [3, 0]].map(([f, i]) => GULLYS[f * 6 + i]);   // aus diesen Deckeln steigt Dampf
// Geparkte Autos: Mitte, Fahrtrichtung ('z' Avenue, 'x' Querstraße), Lackfarbe 1 bis 3
const pa = A.fahrbahn - M.parken / 2, pq = Q.fahrbahn - M.parken / 2;
export const AUTO = { laenge: 4.7, breite: 1.8, hoehe: 1.45 };
export const AUTOS = verteilt(f => [[
  { x: pa, z: -17.2, l: 'z', lack: 1 }, { x: pa, z: -23.4, l: 'z', lack: 2 }, { x: -pa, z: -20.5, l: 'z', lack: 3 }, { x: pa, z: 22, l: 'z', lack: 1 }, { x: -pa, z: 24.5, l: 'z', lack: 2 },
  { x: 24, z: -pq, l: 'x', lack: 3 }, { x: 30.6, z: -pq, l: 'x', lack: 1 }, { x: -27, z: -pq, l: 'x', lack: 2 }, { x: 41, z: pq, l: 'x', lack: 1 }, { x: -41, z: pq, l: 'x', lack: 3 },
], [   // Lack 4 = gelbes Taxi
  { x: pa, z: -16.6, l: 'z', lack: 4, taxi: 1 }, { x: pa, z: -29, l: 'z', lack: 2 }, { x: pa, z: -35.2, l: 'z', lack: 3 }, { x: -pa, z: -17, l: 'z', lack: 1 }, { x: -pa, z: -31, l: 'z', lack: 2 }, { x: pa, z: 17, l: 'z', lack: 3 }, { x: pa, z: 23.4, l: 'z', lack: 1 }, { x: -pa, z: 31, l: 'z', lack: 2 },
  { x: 22, z: -pq, l: 'x', lack: 1 }, { x: 38, z: -pq, l: 'x', lack: 2 }, { x: -22, z: -pq, l: 'x', lack: 3 }, { x: 28, z: pq, l: 'x', lack: 2 }, { x: -44, z: pq, l: 'x', lack: 1 },
], [
  { x: pa, z: -22, l: 'z', lack: 2 }, { x: pa, z: -28.4, l: 'z', lack: 1 }, { x: -pa, z: -15.5, l: 'z', lack: 2 }, { x: pa, z: 16, l: 'z', lack: 4, taxi: 1 }, { x: pa, z: 34, l: 'z', lack: 3 }, { x: -pa, z: 22, l: 'z', lack: 1 }, { x: -pa, z: 28.3, l: 'z', lack: 3 },
  { x: 21, z: -pq, l: 'x', lack: 2 }, { x: 45, z: -pq, l: 'x', lack: 3 }, { x: -24, z: -pq, l: 'x', lack: 1 }, { x: -40, z: -pq, l: 'x', lack: 2 }, { x: 25, z: pq, l: 'x', lack: 1 }, { x: -46, z: pq, l: 'x', lack: 2 },
], [
  { x: pa, z: -19, l: 'z', lack: 3 }, { x: -pa, z: -24, l: 'z', lack: 4, taxi: 1 }, { x: -pa, z: -30.3, l: 'z', lack: 1 }, { x: pa, z: 19, l: 'z', lack: 2 }, { x: pa, z: 25.4, l: 'z', lack: 1 }, { x: -pa, z: 26, l: 'z', lack: 1 },
  { x: 27, z: -pq, l: 'x', lack: 2 }, { x: 33.4, z: -pq, l: 'x', lack: 1 }, { x: -31, z: -pq, l: 'x', lack: 3 }, { x: 24, z: pq, l: 'x', lack: 3 }, { x: 44, z: pq, l: 'x', lack: 2 },
]][f.nr]);
// Eigenes je neuem Feld: Abgang zur U-Bahn (Feld 1), Baugerüst über dem Gehweg (Feld 2 und 3), hell erleuchtete Läden (Feld, vx, vz, Haus an der Avenue)
const abgangOrt = FELDER[1]; export const ABGANG = { x0: abgangOrt.ox + 11.2, x1: abgangOrt.ox + 12.9, z0: abgangOrt.oz + 10.4, z1: abgangOrt.oz + 15.6, tief: 2.9 };   // Treppe führt nach Süden hinunter; unten ist das Tor zu
export const GERUESTE = [{ feld: 2, vx: -1, vz: -1, von: 1, bis: 3 }, { feld: 3, vx: 1, vz: 1, von: 2, bis: 4 }].map(g => { const f = FELDER[g.feld], a = f.oz + g.vz * (Q.halb + g.von * G), b = f.oz + g.vz * (Q.halb + g.bis * G); return { ...g, ox: f.ox, z0: Math.min(a, b), z1: Math.max(a, b), wand: f.ox + g.vx * A.halb, aussen: f.ox + g.vx * (A.halb - 4.2), hoehe: 2.95 }; });
export const HELLELAEDEN = [[1, 1, -1, 0], [1, -1, -1, 2], [1, 1, 1, 2], [2, -1, 1, 0], [2, 1, -1, 1], [2, 1, 1, 0], [3, -1, -1, 0], [3, -1, 1, 1], [3, 1, -1, 2]];

// Pfosten des Gerüsts: eine Reihe am Bordstein, eine an der Hauswand, alle 2,54 m (drei je Grundstück)
export function geruestPfosten(g) { const l = [], n = Math.round((g.z1 - g.z0) / 2.54); for (let i = 0; i <= n; i++) { const z = g.z0 + 0.1 + i * (g.z1 - g.z0 - 0.2) / n; l.push([g.aussen + g.vx * 0.1, z], [g.wand - g.vx * 0.12, z]); } return l; }

export function hindernisse() {
  const l = [], O = 60, E = M.ende, W = M.welt;
  const kreis = (name, x, z, r, y1) => l.push({ name, typ: 'kreis', x, z, r, y0: -1, y1 });
  const kasten = (name, x0, x1, z0, z1, y1 = O) => l.push({ name, typ: 'kasten', x0, x1, z0, z1, y0: -1, y1 });
  for (const h of HAEUSER) kasten(h.diner ? 'Diner' : 'Haus', h.x0, h.x1, h.z0, h.z1);
  for (const f of FELDER) for (const vx of [1, -1]) for (const vz of [1, -1]) {   // Hof hinter den Häusern, bis zur Feldgrenze oder zum Stadtrand
    const r = aussen(f, vx, vz), a = f.ox + vx * (A.halb + 2 * G), b = f.ox + vx * (r.x ? W : E.x), c = f.oz + vz * (Q.halb + 16), d = f.oz + vz * (r.z ? W : E.z); kasten('Hof', Math.min(a, b), Math.max(a, b), Math.min(c, d), Math.max(c, d));
  }
  { const g = RAND; kasten('Absperrung', g.x0 - W, g.x1 + W, g.z0 - W, g.z0); kasten('Absperrung', g.x0 - W, g.x1 + W, g.z1, g.z1 + W); kasten('Absperrung', g.x0 - W, g.x0, g.z0 - W, g.z1 + W); kasten('Absperrung', g.x1, g.x1 + W, g.z0 - W, g.z1 + W); }
  { const t = ABGANG; kasten('U-Bahn-Abgang', t.x0 - 0.12, t.x1 + 0.12, t.z0 - 0.05, t.z1 + 0.12, 9); }
  for (const g of GERUESTE) for (const [x, z] of geruestPfosten(g)) kreis('Gerüst', x, z, 0.07, 3);
  for (const h of HAEUSER) if (h.art === 'quer') { const m = (h.x0 + h.x1) / 2, T = TREPPE; kasten('Eingangstreppe', m - T.breite / 2, m + T.breite / 2, h.oz + Math.min(h.vz * Q.halb, h.vz * (Q.halb - T.tiefe)), h.oz + Math.max(h.vz * Q.halb, h.vz * (Q.halb - T.tiefe)), T.hoehe + 1.1); }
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
