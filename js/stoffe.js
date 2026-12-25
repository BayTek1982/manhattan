// Farben und Eigenschaften je Material: [Farbe, Rauheit, Metall, Leuchtfarbe, Leuchtstärke]. Rohbau: nur Farben, noch keine Fotos.
export const STOFFE = {
  asphalt: [0x1b1b1d, 0.32, 0], asphaltfern: [0x1b1b1d, 0.6, 0], gehweg: [0x4a4a48, 0.45, 0], gehwegfern: [0x4a4a48, 0.6, 0], bordstein: [0x5c5c59, 0.5, 0], gully: [0x232323, 0.5, 0.5],
  ziegel1: [0x5a2f25, 0.85, 0], ziegel2: [0x4a2a22, 0.85, 0], ziegel3: [0x6a4a38, 0.85, 0], ziegel4: [0x3e3230, 0.85, 0], stein: [0x77736a, 0.8, 0],
  fenster: [0x0b0d12, 0.1, 0], fensterlicht: [0x201810, 0.4, 0, 0xffc680, 1.5], fernseher: [0x10141c, 0.4, 0, 0x6f9cff, 1.2],
  ladenglas: [0x0e1014, 0.08, 0], schildband: [0x22201e, 0.7, 0], dinerband: [0x55585c, 0.35, 0.6],
  neonrot: [0x200404, 0.4, 0, 0xff2a1a, 6], neonblau: [0x04061e, 0.4, 0, 0x2a50ff, 6], tuer: [0x1a1512, 0.6, 0],
  eisen: [0x0c0c0d, 0.6, 0.3], mast: [0x5d6266, 0.45, 0.6], leuchte: [0x30281c, 0.4, 0, 0xffb968, 8],
  ampel: [0xb58a12, 0.5, 0], ampelaus: [0x1a1a1a, 0.6, 0], fussrot: [0x200402, 0.4, 0, 0xff3a10, 4],
  ampAvRot: [0x200402, 0.4, 0, 0xff1e10, 8], ampAvGruen: [0x02200f, 0.4, 0, 0x18ff9a, 8], ampQuRot: [0x200402, 0.4, 0, 0xff1e10, 8], ampQuGruen: [0x02200f, 0.4, 0, 0x18ff9a, 8],
  hydrant: [0x8a1712, 0.4, 0], eimer: [0x101112, 0.5, 0.4], absperrung: [0x6a5a2a, 0.8, 0],
  lack1: [0x0d0e10, 0.15, 0.5], lack2: [0x2a2d31, 0.15, 0.5], lack3: [0x3a1114, 0.15, 0.5], autoglas: [0x050607, 0.05, 0], reifen: [0x0a0a0a, 0.9, 0],
  rahmen: [0x1c1a17, 0.6, 0], klima: [0x6b6c68, 0.5, 0.4], rolltor: [0x4a4c4e, 0.5, 0.6], markise1: [0x1d3a2a, 0.9, 0], markise2: [0x4a1616, 0.9, 0], tuerlicht: [0x201810, 0.4, 0, 0xffc680, 0.8], griff: [0x8a8478, 0.3, 0.9], tuerglas: [0x0b0d12, 0.1, 0],
  tank: [0x3a2c20, 0.9, 0], gitter: [0x2e3a30, 0.5, 0.6], felge: [0x6c6e72, 0.3, 0.9], stoss: [0x101113, 0.5, 0.2], kennzeichen: [0x8a8672, 0.6, 0], lichtaus: [0x5a5e62, 0.1, 0.3], ruecklicht: [0x3a0606, 0.2, 0],
  kulisse: [0x4a3a34, 1, 0], kulissesims: [0x5a564e, 1, 0], ferne: [0x0c0e14, 1, 0], mastfern: [0x3a3d40, 0.8, 0], leuchtefern: [0x30281c, 0.4, 0, 0xffb060, 9], fernrot: [0x200402, 0.4, 0, 0xff1e10, 7], ferngruen: [0x02200f, 0.4, 0, 0x18ff9a, 6], fernweiss: [0x202020, 0.4, 0, 0xfff0d8, 7],
  sperrfuss: [0x55585a, 0.6, 0.3], warnlicht: [0x402004, 0.4, 0, 0xff8a10, 5],
  laibung1: [0x5a2f25, 0.85, 0], laibung2: [0x4a2a22, 0.85, 0], laibung3: [0x6a4a38, 0.85, 0], laibung4: [0x3e3230, 0.85, 0],
  // Diner innen
  dinerwand: [0xb9a684, 0.6, 0], dinerboden: [0x8a8478, 0.3, 0], dinerdecke: [0xc9bfa8, 0.8, 0], dinerglas: [0x0a0c10, 0.05, 0], alurahmen: [0x3a3b3d, 0.4, 0.4], chrom: [0x8c8d8e, 0.2, 0.9], sitzrot: [0x7a1410, 0.35, 0], holzhell: [0x7a5230, 0.6, 0], holzdunkel: [0x2c1a10, 0.6, 0], porzellan: [0xd8d2c2, 0.3, 0], flasche: [0x4a2a10, 0.2, 0], senf: [0xb8860b, 0.4, 0], tafel: [0x14130f, 0.7, 0],
  flaschegruen: [0x12301c, 0.2, 0], kaffee: [0x140a05, 0.15, 0], griffschwarz: [0x0d0d0e, 0.4, 0], tischplatte: [0xb8b0a0, 0.3, 0],
  schildlicht: [0x302010, 0.4, 0, 0xffb866, 2.2], kasten1: [0x4a1612, 0.35, 0.1], kasten2: [0x1a2c48, 0.35, 0.1], kasten3: [0x1c3a28, 0.35, 0.1], kegel: [0x9c4412, 0.6, 0], kegelweiss: [0xb0aea6, 0.4, 0], luke: [0x34373a, 0.45, 0.5], messing: [0x7a5a22, 0.35, 0.8],
  taxilicht: [0x302010, 0.4, 0, 0xffc878, 2.6], lack4: [0xb8800c, 0.15, 0.2], ladenhell: [0x14120e, 0.1, 0, 0xffd9a0, 1.6], kugelgruen: [0x0c2a16, 0.3, 0, 0x4dff9a, 2.4], abganglicht: [0x303030, 0.4, 0, 0xfff0d0, 5], fliese: [0x9a968a, 0.35, 0], sperrholz: [0x24402f, 0.8, 0], bohle: [0x6b5236, 0.85, 0], gestell: [0x74777a, 0.4, 0.6], geruestlicht: [0x302818, 0.4, 0, 0xffe0b0, 6],
  rinde: [0x4a4038, 0.9, 0], erde: [0x1a130d, 0.95, 0], sack: [0x050506, 0.3, 0], karton: [0x6a5e50, 0.9, 0],
  lampenschirm: [0x7a1c14, 0.4, 0, 0xff8a40, 0.35], dinerbirne: [0x302010, 0.4, 0, 0xffc070, 9], dinerlampe: [0x303030, 0.4, 0, 0xffce90, 2.6], durchreiche: [0x302818, 0.4, 0, 0xffd8a0, 1.4],
};
// Große Flächen bekommen eine eigene Lichtkarte, alles andere fragt das Lichtgitter im Raum ab.
export const LICHTKARTE = ['asphalt', 'gehweg', 'bordstein', 'ziegel1', 'ziegel2', 'ziegel3', 'ziegel4', 'dinerwand', 'dinerboden', 'dinerdecke'];
// Kulisse hinter den Absperrungen: liegt außerhalb der Lichtrechnung und bekommt ein festes schwaches Licht
export const KULISSE = ['asphaltfern', 'gehwegfern', 'kulisse', 'kulissesims', 'ferne', 'mastfern', 'leuchtefern', 'fernrot', 'ferngruen', 'fernweiss'];
// Bleibt bei der Lichtrechnung weg: Straßensperren (nur Zierde) und die Scheiben des Diners (sonst käme das Licht nicht heraus)
export const OHNELICHT = ['absperrung', 'sperrfuss', 'warnlicht', 'dinerglas'];
export const GITTER = { von: [-54.5, -0.1, -120], bis: [161.5, 20.9, 40.5], zahl: [146, 22, 108] };
// Licht für die Rechnung in Blender. Gruppen: 0 Laternen und Nachthimmel, 1 Diner, Fenster und Leuchtschrift, 2 Ampel-Zustand A (Avenue rot), 3 Ampel-Zustand B (Avenue grün)
export const LICHT = {
  himmel: 0x0a0e18, nebel: 0.006, belichtung: 1.5,
  laterne: [1.0, 0.62, 0.28], laterneWatt: 2600, nacht: [0.44, 0.42, 0.48], nachtStaerke: 0.075, leuchtFaktor: 1.6, ampelWatt: 90, nur: { dinerlampe: 14, dinerbirne: 26, neonrot: 9, neonblau: 9, fensterlicht: 1.1, schildlicht: 15, ladenhell: 4, kugelgruen: 5, geruestlicht: 100, taxilicht: 4 },   // nur: Leuchtstärke in der Lichtrechnung, wo sie vom Bild abweicht
  ampelRot: [1.0, 0.12, 0.06], ampelGruen: [0.1, 1.0, 0.6],
  dunkel: [0.004, 0.005, 0.008], staerke: [1, 1.5, 1, 1],
};
