// Foto-Oberflächen: Kacheln aus den anderen Projekten (texturen/, Quellen in QUELLEN.md). Das Licht kommt fertig aus der Lichtrechnung,
// darum zählt hier vor allem die Farbe: Backstein mit Fugen, Schmutzläufern und nassen Bahnen, Beton für Gehweg und Stein, Asphalt mit Korn.
// Koordinaten in Metern aus bau.js (uv); "teil".x ist eine Zufallszahl je Bauteil (also je Hauswand).
import * as THREE from 'three';
import { normalWorld, sqrt, pow, Fn, vec2, vec3, float, texture, uv, attribute, positionWorld, normalWorldGeometry, cameraPosition, time, mix, smoothstep, abs, fract, floor, max, min, step, clamp, dot, sin, select, length, sign } from 'three/tsl';
import { STOFFE, LICHT } from './stoffe.js';
import { M, LATERNEN } from './masse.js';
import { luftLicht, karteLicht, relief, oertlichTSL } from './licht.js';
import { rundum } from './umwelt.js';

export const GROESSE = { ziegel: 2.0, asphalt: 1.6, beton: 2.4, rost: 0.8 };   // Meter je Kachel
const MITTEL = { ziegel: [0.2375, 0.13, 0.0795], asphalt: [0.0564, 0.0538, 0.0474], beton: [0.2545, 0.2384, 0.2022], rost: [0.1027, 0.0471, 0.0259] };   // mittlere Farbe der Kachel
export async function texturenLaden() {
  const hol = async (datei, farbe) => {
    const a = await fetch('texturen/' + datei + '.webp'); if (!a.ok) throw new Error('Oberfläche fehlt: ' + datei);
    const t = new THREE.Texture(await createImageBitmap(await a.blob(), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }));
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; t.colorSpace = farbe ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.needsUpdate = true; return t;
  };
  const T = {}; await Promise.all(Object.keys(GROESSE).flatMap(n => [hol(n + '-f', true).then(t => T[n + 'F'] = t), hol(n + '-n').then(t => T[n + 'N'] = t)])); return T;
}

const ton = n => { const c = new THREE.Color(STOFFE[n][0]); return vec3(c.r, c.g, c.b); };
// Foto so, dass seine mittlere Helligkeit 1 ist: mal Stoff-Farbe ergibt im Mittel wieder die Farbe, mit der das Licht gerechnet wurde
export const foto = (T, n, p) => { const q = p.div(GROESSE[n]), b = texture(T[n + 'N'], q); return { f: texture(T[n + 'F'], q).rgb.div(vec3(...MITTEL[n])), n: b.xy.mul(2).sub(1), rauh: b.z, h: b.w }; };
const grau = f => dot(f, vec3(0.2126, 0.7152, 0.0722));

export function stoffeBauen(materialien, T, R, licht) {
  const u = uv(), w = positionWorld, zufall = attribute('teil', 'vec2').x, rausch = p => texture(R, p);
  const seite = smoothstep(0.5, 0.2, abs(normalWorldGeometry.y));   // 1 an Wänden
  // Backstein: je Haus versetzt und leicht anders getönt; Ruß und Regenläufer von oben, Spritzschmutz am Sockel, nasse dunkle Bahnen
  for (const n of ['ziegel1', 'ziegel2', 'ziegel3', 'ziegel4']) {
    const p = u.add(vec2(fract(zufall.mul(17.3)), fract(zufall.mul(5.7))).mul(4)), z = foto(T, 'ziegel', p), gr = rausch(u.div(vec2(11, 17)).add(zufall)), lauf = rausch(u.div(vec2(1.3, 14)).add(zufall.mul(3)));
    const farbe = mix(vec3(grau(z.f)), z.f, 0.8).mul(ton(n)).mul(zufall.mul(0.35).add(1.1));
    const russ = smoothstep(0.45, 0.75, gr.x).mul(0.45), streifen = smoothstep(0.5, 0.72, lauf.y).mul(smoothstep(0.35, 0.6, gr.z)).mul(0.5), sockel = smoothstep(1.6, 0.0, w.y).mul(gr.w.mul(0.5).add(0.3));
    const nass = smoothstep(0.52, 0.66, lauf.w.mul(0.6).add(gr.y.mul(0.4))).mul(0.4);
    materialien[n].lightMapNode = karteLicht(licht).mul(relief(licht, z.n)); materialien['laibung' + n.slice(-1)].colorNode = farbe.mul(mix(0.62, 1.05, z.h));
    materialien[n].colorNode = farbe.mul(mix(0.62, 1.05, z.h)).mul(russ.add(streifen).clamp(0, 0.8).oneMinus()).mul(mix(vec3(1), vec3(0.55, 0.52, 0.5), sockel)).mul(nass.oneMinus());
  }
  // Stein (Fensterbänke, Simse, Treppen): Beton, oben nass und dunkler, Läufer an den Seiten
  { const b = foto(T, 'beton', u.add(zufall.mul(7))), gr = rausch(u.div(3.1).add(zufall));
    materialien.stein.colorNode = b.f.mul(ton('stein')).mul(mix(0.7, 1.1, gr.x)).mul(mix(1, 0.7, smoothstep(0.45, 0.7, rausch(u.div(vec2(0.5, 3))).y).mul(seite))); }
  { const b = foto(T, 'beton', u.div(0.6)); materialien.bordstein.colorNode = b.f.mul(ton('bordstein')).mul(mix(0.75, 1.1, rausch(u.div(1.9)).z)); }
  // Eisen der Feuertreppen und Masten: dunkler Lack, an Kanten und in Flecken Rost
  { const p = vec2(w.x.add(w.z), w.y), r = foto(T, 'rost', p), fl = rausch(p.div(1.7));
    materialien.eisen.colorNode = mix(ton('eisen'), r.f.mul(vec3(...MITTEL.rost)).mul(0.7), smoothstep(0.5, 0.7, fl.x.mul(0.6).add(r.h.mul(0.4))));
    materialien.mast.colorNode = mix(ton('mast').mul(fl.y.mul(0.4).add(0.8)), r.f.mul(vec3(...MITTEL.rost)), smoothstep(0.62, 0.78, fl.z.mul(0.6).add(r.h.mul(0.4))).mul(smoothstep(2.5, 0, w.y).mul(0.6).add(0.25)));
    { const g = fract(vec2(u.x.add(u.y), u.x.sub(u.y)).mul(14)), raute = step(0.32, abs(g.x.sub(0.5))).mul(step(0.36, abs(fract(u.x.mul(7)).sub(0.5)).add(0.2))); materialien.luke.colorNode = mix(ton('luke').mul(raute.mul(0.7).add(0.65)), r.f.mul(vec3(...MITTEL.rost)), smoothstep(0.55, 0.75, fl.y.mul(0.6).add(r.h.mul(0.4))).mul(0.6)); }
    for (const n of ['kasten1', 'kasten2', 'kasten3', 'kegel', 'kegelweiss']) { const dreck = smoothstep(0.42, 0.7, fl.x.mul(0.6).add(r.h.mul(0.4))).mul(0.55).add(smoothstep(0.55, 0.1, w.y).mul(0.35)); materialien[n].colorNode = mix(ton(n).mul(fl.w.mul(0.5).add(0.75)), vec3(0.03, 0.026, 0.022), dreck.min(0.8)); }
    materialien.hydrant.colorNode = mix(ton('hydrant').mul(fl.w.mul(0.4).add(0.8)), r.f.mul(vec3(...MITTEL.rost)), smoothstep(0.6, 0.75, fl.x)); }
  // Nasser Lack, Glas und Chrom: Glanzlichter der sechs Laternen und ein heller Rand gegen das Umgebungslicht (ohne Schatten gerechnet)
  const glanz = (kraft, n) => Fn(() => { const V = cameraPosition.sub(w).normalize(), oe = oertlichTSL(w.xz), wo = vec3(oe.x, w.y, oe.y).toVar(), N = normalWorld, sp = V.negate().reflect(N); let su = float(0);
    for (const p of LATERNEN.filter(q => q.feld === 0)) { const Lv = vec3(p.x + p.ax * M.laterne.arm, M.laterne.hoehe - 0.2, p.z + p.az * M.laterne.arm).sub(wo), d2 = dot(Lv, Lv), l = Lv.div(sqrt(d2)); su = su.add(pow(max(dot(sp, l), 0), n).mul(smoothstep(-0.1, 0.2, dot(N, l))).div(d2.mul(0.015).add(1))); }
    return vec3(...LICHT.laterne).mul(su).mul(kraft * 0.3).add(luftLicht(licht, w.add(N.mul(0.3))).mul(pow(float(1).sub(max(dot(N, V), 0)), 3).mul(0.9).add(0.1)).mul(kraft * 0.03)); })();
  // Spiegelung der Straße (Rundum-Bild) auf einer Fläche mit Normale N; grund = Spiegelung bei geradem Blick, am Rand spiegelt alles
  const blick = w.sub(cameraPosition).normalize(), spiegeln = (N, grund, stufe = 0) => { const f = float(grund).add(float(1 - grund).mul(pow(float(1).sub(abs(dot(blick, N))).clamp(0, 1), 5))); return rundum(w, blick.reflect(N), stufe).mul(f); };
  const tropfen = (p, kraft) => { const e = 0.35 / 256, a = rausch(p).w, b = rausch(p.add(vec2(e * 6, 0))).w, c = rausch(p.add(vec2(0, e * 6))).w; return vec2(a.sub(b), a.sub(c)).mul(kraft); };
  // Autolack: Tropfen auf der Haut, Klarlack spiegelt; Scheinwerfer, Grill, Rücklichter und Türfugen nach Lage auf der Karosserie
  { const quer = attribute('teil', 'vec2').y, lx = u.x, ly = u.y, t = tropfen(vec2(w.x.add(w.z.mul(0.7)), w.y.add(w.z.mul(0.6))).mul(3.1), 0.55).mul(smoothstep(0.5, 0.8, ly).mul(0.9).add(0.1)), N = normalWorld.add(vec3(t.x, t.y, t.x.negate())).normalize(), zw = (v, a, b, d = 0.008) => smoothstep(a - d, a + d, v).mul(smoothstep(b + d, b - d, v));
    const fuge = v => smoothstep(0.009, 0.003, abs(lx.sub(v))).mul(step(0.4, ly)).mul(step(0.7, quer)), haube = smoothstep(0.008, 0.003, abs(quer.sub(0.66))).mul(step(0.72, ly)).mul(step(lx, -1.02).add(step(1.8, lx)).min(1)), fugen = max(max(max(fuge(-0.98), fuge(0.34)), fuge(1.12)).mul(step(quer, 0.93)), haube);
    const linse = c => length(vec2(quer.sub(c), ly.sub(0.645))), auge = max(smoothstep(0.036, 0.03, linse(0.56)), smoothstep(0.036, 0.03, linse(0.72))), ring = max(smoothstep(0.012, 0.004, abs(linse(0.56).sub(0.04))), smoothstep(0.012, 0.004, abs(linse(0.72).sub(0.04)))), rippe = step(0.18, fract(ly.mul(70))), weissr = zw(quer, 0.46, 0.55).mul(step(ly, 0.755));
    const lampe = zw(ly, 0.6, 0.69).mul(zw(quer, 0.44, 0.84)).mul(step(lx, -2.1)), grill = zw(ly, 0.55, 0.71).mul(step(quer, 0.37)).mul(step(lx, -2.12)), rueck = zw(ly, 0.71, 0.81).mul(step(0.44, quer)).mul(step(2.14, lx)), leiste = zw(ly, 0.5, 0.535, 0.004).mul(step(0.8, quer)).mul(step(abs(lx), 2.0));
    for (const n of ['lack1', 'lack2', 'lack3', 'lack4']) { const m = materialien[n], schmutz = smoothstep(0.75, 0.25, ly).mul(rausch(vec2(lx, ly).div(1.7)).x.mul(0.5).add(0.2)).mul(step(0.5, quer));
      m.colorNode = mix(mix(mix(mix(ton(n).mul(1.2), vec3(0.09, 0.08, 0.07), schmutz.mul(0.16)), vec3(0.002), max(fugen, max(grill.mul(step(0.35, fract(ly.mul(34)))), leiste))), mix(mix(vec3(0.05, 0.053, 0.058), vec3(0.012), auge), vec3(0.11, 0.115, 0.12), ring), lampe), mix(vec3(0.17, 0.006, 0.006).mul(rippe.mul(0.45).add(0.55)), vec3(0.2), weissr), rueck);
      m.emissiveNode = spiegeln(N, 0.055, 0.5).mul(fugen.oneMinus()).add(glanz(1.6, 160)).add(rundum(w, blick.reflect(N), 3).mul(lampe).mul(0.35)).add(vec3(0.07, 0.003, 0.002).mul(rueck).mul(luftLicht(licht, w.add(normalWorld.mul(0.4))).x)); }
    materialien.autoglas.colorNode = vec3(0.004); { const Ng2 = normalWorld.add(vec3(t.x, t.y, t.x.negate()).mul(0.35)).normalize(); materialien.autoglas.emissiveNode = spiegeln(Ng2, 0.1, 0).mul(1.3).add(glanz(1.0, 300)); } }
  for (const [n, k, e, f, st] of [['felge', 0.8, 40, 0.42, 2.5], ['hydrant', 0.7, 40, 0.045, 2], ['stoss', 0.4, 30, 0.04, 3], ['griff', 0.8, 40, 0.5, 2], ['alurahmen', 0.3, 40, 0.08, 2.5], ['mast', 0.25, 30, 0.08, 3], ['gitter', 0.4, 30, 0.08, 3], ['ampel', 0.2, 40, 0.045, 2.5], ['kennzeichen', 0.2, 40, 0.04, 2], ['lichtaus', 0.8, 80, 0.08, 1], ['kasten1', 0.6, 50, 0.05, 2], ['kasten2', 0.6, 50, 0.05, 2], ['kasten3', 0.6, 50, 0.05, 2], ['kegel', 0.3, 30, 0.04, 3], ['kegelweiss', 0.4, 30, 0.04, 3], ['luke', 0.5, 30, 0.12, 3], ['messing', 0.7, 40, 0.3, 2.5], ['gestell', 0.5, 30, 0.1, 3]]) materialien[n].emissiveNode = glanz(k, e).add(spiegeln(normalWorld, f, st));
  // Müllsäcke: dünne Folie voller Knitter, jeder Knick fängt anderes Licht
  materialien.sack.side = THREE.DoubleSide;
  { const p = vec2(w.x.add(w.z.mul(0.6)), w.y.add(w.z.mul(0.5)).sub(w.x.mul(0.3))), a = tropfen(p.mul(1.1), 1.5), b = tropfen(p.mul(3.1).add(0.3), 0.8), N = normalWorld.add(vec3(a.x.add(b.x), a.y.add(b.y), a.x.sub(b.y))).normalize(), ref = blick.reflect(N); materialien.sack.emissiveNode = spiegeln(N, 0.05, 1.5).add(luftLicht(licht, w.add(ref.mul(0.6))).mul(smoothstep(0.72, 0.98, ref.y)).mul(0.05)); }
  // Chrom und rote Polster im Diner: sie spiegeln das Licht des Raums, das Lichtgitter gibt es her
  { const ref = blick.reflect(normalWorld), raum = luftLicht(licht, w.add(ref.mul(0.9))); materialien.chrom.colorNode = vec3(0.12); materialien.chrom.emissiveNode = raum.mul(0.3).add(rundum(w, ref, 2).mul(0.12)); const f = pow(float(1).sub(abs(dot(blick, normalWorld))).clamp(0, 1), 4).mul(0.4).add(0.035);
    for (const n of ['sitzrot', 'porzellan', 'flasche', 'flaschegruen', 'kaffee', 'griffschwarz', 'tischplatte', 'senf', 'dinerboden']) materialien[n].emissiveNode = raum.mul(f); }
  { const p = vec2(w.x, w.z).div(0.305), k = fract(floor(p.x).add(floor(p.y)).mul(0.5)).mul(2), fu = max(step(fract(p.x), 0.02), step(fract(p.y), 0.02)); materialien.dinerboden.colorNode = mix(vec3(0.02), vec3(0.42, 0.39, 0.33), k).mul(fu.mul(0.5).oneMinus()).mul(rausch(p.div(9)).x.mul(0.4).add(0.75));
    const lauf = u.x, h = w.y.sub(0.17), fl = vec2(lauf.div(0.15), h.div(0.075)), zeile = floor(fl.y), fx = fract(fl.x.add(zeile.mul(0.5))), fug = max(step(fx, 0.03), step(fract(fl.y), 0.06)), unten = step(h, 1.24), band = smoothstep(1.24, 1.245, h).mul(smoothstep(1.32, 1.315, h));
    materialien.dinerwand.colorNode = mix(mix(vec3(0.5, 0.4, 0.25), vec3(0.5, 0.48, 0.4).mul(fug.mul(0.45).oneMinus()), unten), vec3(0.28, 0.03, 0.02), band).mul(rausch(vec2(lauf, h).div(4)).y.mul(0.3).add(0.8));
    materialien.dinerdecke.colorNode = vec3(0.52, 0.48, 0.4).mul(max(step(fract(w.x.div(0.6)), 0.03), step(fract(w.z.div(0.6)), 0.03)).mul(0.5).oneMinus()); }
  // Warmes Glühlampenlicht im Diner: der Raum wird bernsteinfarben wie auf dem Zielbild
  for (const n of ['dinerwand', 'dinerboden', 'dinerdecke']) materialien[n].colorNode = materialien[n].colorNode.mul(vec3(1.0, 0.68, 0.36)); materialien.dinerlampe.emissive.set(0xffb060);
  // Scheiben des Diners: innen beschlagen (unten und an den Rändern mehr), Regenläufer außen, darüber die Spiegelung der Straße
  { const m = materialien.dinerglas, n = normalWorldGeometry, p = vec2(w.x.add(w.z), w.y), laeufer = rausch(vec2(p.x.mul(0.9), p.y.mul(0.05).add(time.mul(0.004)))), perlen = smoothstep(0.6, 0.72, rausch(p.mul(1.7)).y), unten = smoothstep(1.7, 0.75, w.y), t = tropfen(p.mul(1.1), 0.5), N = normalWorld.add(vec3(t.x, t.y, t.x)).normalize();
    const beschlag = unten.mul(0.3).mul(laeufer.y.mul(0.7).add(0.5)).add(laeufer.x.mul(laeufer.x).mul(0.14)).add(0.03).add(perlen.mul(0.025)).clamp(0, 0.55), sicht = pow(float(1).sub(abs(dot(blick, n))).clamp(0, 1), 5).mul(0.94).add(0.05), deck = beschlag.add(sicht).clamp(0.02, 1);
    const innen = n.mul(sign(dot(n, blick))), schein = luftLicht(licht, w.add(innen.mul(1.6))).mul(0.13);
    m.transparent = true; m.depthWrite = false; m.lightMapNode = vec3(0); m.colorNode = vec3(0); m.emissiveNode = schein.mul(beschlag).add(rundum(w, blick.reflect(N)).mul(sicht)).div(deck); m.opacityNode = deck; }
  // Rolltor: waagrechte Lamellen; Markisen: Streifen; Wassertank: Dauben; Klimagerät: Lüftungsschlitze
  { const l = fract(u.y.mul(38)), fl = rausch(vec2(u.x.mul(1.5), u.y.mul(1.2)).add(zufall));
    materialien.rolltor.colorNode = ton('rolltor').mul(smoothstep(0, 0.5, l).mul(0.55).add(0.5)).mul(fl.x.mul(0.5).add(0.7)).mul(mix(vec3(1), vec3(0.75, 0.55, 0.4), smoothstep(0.55, 0.75, fl.z).mul(0.6)));
    for (const n of ['markise1', 'markise2']) { materialien[n].colorNode = mix(ton(n), vec3(0.3, 0.29, 0.25), step(0.5, fract(w.x.add(w.z).mul(n === 'markise1' ? 1.4 : 0)))).mul(rausch(u.mul(2)).y.mul(0.4).add(0.75)); materialien[n].side = THREE.DoubleSide; }
    materialien.tank.colorNode = ton('tank').mul(step(0.08, fract(u.x.mul(7))).mul(0.5).add(0.5)).mul(rausch(vec2(w.x.add(w.z), w.y).div(3)).x.mul(0.6).add(0.6));
    materialien.klima.colorNode = ton('klima').mul(step(0.4, fract(w.y.mul(22))).mul(0.5).add(0.5)); }
  // Dunkle Fenster: schwarzes Glas, hinter manchen Jalousien oder Vorhänge; erleuchtete: Vorhang, Jalousie, Rollo oder kahles Zimmer
  { const art = fract(zufall.mul(91.7)), q = u, jalousie = step(0.45, fract(q.y.mul(24))), falten = sin(q.x.mul(46).add(sin(q.y.mul(5)).mul(1.5))).mul(0.22).add(0.78);
    materialien.fenster.colorNode = select(art.lessThan(0.55), ton('fenster'), select(art.lessThan(0.8), vec3(0.07, 0.065, 0.055).mul(jalousie.mul(0.6).add(0.4)), vec3(0.06, 0.05, 0.045).mul(falten)));
    const warm = mix(vec3(1.0, 0.62, 0.3), vec3(1.0, 0.86, 0.66), fract(zufall.mul(37.1))), kraft = STOFFE.fensterlicht[4];
    materialien.fensterlicht.emissiveNode = zimmer(R, zufall).mul(kraft).add(spiegeln(normalWorld, 0.05, 1)); materialien.fensterlicht.colorNode = vec3(0.01);
    const wellig = tropfen(vec2(w.x.add(w.z), w.y).mul(0.12).add(zufall), 0.16), Ng = normalWorld.add(vec3(fract(zufall.mul(7.7)).sub(0.5).mul(0.05), fract(zufall.mul(3.3)).sub(0.5).mul(0.05), fract(zufall.mul(5.1)).sub(0.5).mul(0.05))).add(vec3(wellig.x, wellig.y, wellig.x)).normalize();
    materialien.fenster.emissiveNode = spiegeln(Ng, 0.09, 0.6); materialien.tuerglas.emissiveNode = spiegeln(Ng, 0.09, 0.6); materialien.tuerlicht.emissiveNode = warm.mul(0.42).mul(rausch(q.mul(0.8).add(zufall)).x.mul(0.5).add(0.6));
    const flimmer = rausch(vec2(time.mul(0.11), zufall)).x.mul(0.9).add(rausch(vec2(time.mul(0.9), zufall.add(0.4))).y.mul(0.5)).add(0.2);   // Fernseher flackert
    materialien.fernseher.emissiveNode = mix(vec3(0.35, 0.55, 1.0), vec3(0.9, 0.8, 1.0), rausch(vec2(time.mul(0.07), zufall.add(0.7))).z).mul(flimmer).mul(STOFFE.fernseher[4]).mul(smoothstep(1.1, 0.1, length(q.sub(vec2(0.5, 0.3)))).mul(0.8).add(0.2)).mul(0.6); }
  // Blick durch die Schaufenster: ein Raum hinter dem Glas, im Bildpunkt gerechnet (kein gebauter Innenraum)
{ const p = vec2(w.x.add(w.z), w.y), t = tropfen(p.mul(1.1), 0.5); materialien.ladenglas.emissiveNode = innenraum(R, zufall, false).mul(1.6).add(spiegeln(normalWorld.add(vec3(t.x, t.y, t.x)).normalize(), 0.06, 0.4)); }
  // Hell erleuchteter Laden: derselbe Raum mit Regalen, aber alle Lampen an
  { const p = vec2(w.x.add(w.z), w.y), t = tropfen(p.mul(1.1), 0.5); materialien.ladenhell.colorNode = vec3(0.004); materialien.ladenhell.emissiveNode = innenraum(R, zufall, false, true).add(spiegeln(normalWorld.add(vec3(t.x, t.y, t.x)).normalize(), 0.05, 0.4)); }
  // Kacheln im U-Bahn-Abgang: weiß, vergilbt, nach unten vom Licht aus dem Gang heller; gestrichenes Sperrholz und Bohlen am Gerüst
  { const l = mix(w.x, w.z, step(0.5, abs(normalWorldGeometry.x))), q = vec2(l.div(0.15), w.y.div(0.075)), z = floor(q.y), fx = fract(q.x.add(z.mul(0.5))), fuge = max(step(fx, 0.03), step(fract(q.y), 0.06)), gr = rausch(vec2(l, w.y).div(2.7)), tief = smoothstep(-0.1, -2.6, w.y), f = vec3(0.5, 0.47, 0.4).mul(fuge.mul(0.5).oneMinus()).mul(smoothstep(0.3, 0.7, gr.x).mul(0.5).add(0.5));
    materialien.fliese.colorNode = f.mul(tief.mul(0.7).oneMinus()); materialien.fliese.emissiveNode = f.mul(vec3(1, 0.82, 0.55)).mul(tief.mul(tief).mul(0.75));
    materialien.stein.emissiveNode = vec3(0.085, 0.066, 0.042).mul(smoothstep(-0.25, -2.6, w.y).pow(2)).mul(step(w.y, -0.05));
    const h = vec2(l, w.y), m = rausch(h.div(vec2(3.1, 0.9)).add(zufall)); materialien.sperrholz.colorNode = ton('sperrholz').mul(m.x.mul(0.7).add(0.6)).mul(mix(1, 0.45, smoothstep(0.55, 0.75, rausch(h.div(vec2(0.7, 4)).add(zufall)).y))); materialien.sperrholz.emissiveNode = glanz(0.15, 20);
    materialien.bohle.colorNode = ton('bohle').mul(rausch(vec2(w.z.div(2.3), w.x.div(0.12)).add(zufall)).x.mul(0.8).add(0.45)).mul(zufall.mul(0.4).add(0.7)); }
  for (const m of Object.values(materialien)) m.needsUpdate = true;
}

// Zimmer hinter einem erleuchteten Fenster (1 m breit, 1,7 m hoch): Wände, Decke mit Lampe, ein Bild an der Rückwand; davor Vorhänge, Jalousie oder Rollo
export const zimmer = (R, zufall, q = uv()) => Fn(() => {
  const n = normalWorldGeometry, T = vec3(n.z, 0, n.x.negate()), V = positionWorld.sub(cameraPosition).normalize(), z = k => fract(zufall.mul(k)), D = 3.2;
  const o = vec3(q.x.sub(0.5), q.y.mul(1.7).add(0.8), 0), d = vec3(dot(V, T), V.y, max(dot(V, n).negate(), 0.03)).toVar(), nn = v => v.add(select(v.greaterThanEqual(0), 1e-4, -1e-4)), links = z(23.1).mul(1.2).add(1.0);
  const tz = float(D).div(d.z), tx = select(d.x.greaterThan(0), float(2.8).sub(links), links.negate()).sub(o.x).div(nn(d.x)), ty = select(d.y.greaterThan(0), float(2.75), float(0)).sub(o.y).div(nn(d.y)), t = min(tz, min(tx, ty)), h = o.add(d.mul(t)).toVar(), hinten = step(tz, t.add(1e-4)), decke = step(ty, t.add(1e-4)).mul(step(0, d.y));
  const lampe = vec3(z(11.7).sub(0.5), 2.35, z(5.9).mul(1.2).add(1.1)), ab = h.sub(lampe), licht = float(1.1).div(dot(ab, ab).add(0.35)), ton1 = mix(vec3(0.75, 0.62, 0.42), vec3(0.55, 0.6, 0.5), z(41.3)), bildF = hinten.mul(step(abs(h.x.sub(z(3.7).sub(0.5))), 0.35)).mul(step(abs(h.y.sub(1.65)), 0.25)), schrank = hinten.mul(step(h.y, z(9.1).mul(1.2).add(0.6))).mul(step(z(6.1).sub(0.6), h.x));
  let f = mix(mix(ton1, vec3(0.75, 0.72, 0.64), decke), mix(vec3(0.12, 0.08, 0.05), vec3(0.25, 0.3, 0.32), z(2.9)), max(bildF, schrank).mul(0.8)).mul(licht.add(0.12)); const lv = lampe.sub(o), la = length(lv.sub(d.mul(dot(lv, d).div(dot(d, d))))); f = f.add(vec3(2.4, 1.9, 1.2).mul(smoothstep(0.17, 0.13, la)).mul(step(dot(lv, d).div(dot(d, d)), t)));
  const warm = mix(vec3(1.0, 0.5, 0.18), vec3(1.0, 0.7, 0.38), z(37.1)).mul(0.6), art = z(91.7), falten = sin(q.x.mul(52).add(sin(q.y.mul(5)).mul(1.5))).mul(0.2).add(0.7), stoff = vec3(0.62, 0.5, 0.36).mul(falten).mul(q.y.mul(0.35).add(0.35));
  const auf = z(17.9).mul(0.22).add(0.14), vorhang = step(auf, min(q.x, q.x.oneMinus())).oneMinus(), jal = step(0.4, fract(q.y.mul(30))), rollo = step(z(13.3).mul(0.45).add(0.4), q.y), gardine = rausch2(R, q.mul(vec2(3, 0.4)).add(zufall)).mul(0.3).add(0.55);
  f = select(art.lessThan(0.4), mix(f, stoff, vorhang), select(art.lessThan(0.6), mix(f.mul(0.8), vec3(0.55, 0.47, 0.35).mul(0.5), jal), select(art.lessThan(0.82), mix(f, vec3(0.7, 0.55, 0.35).mul(0.55), rollo), mix(f, vec3(0.7, 0.6, 0.45).mul(gardine), 0.6)))); return f.mul(warm).mul(step(abs(n.y), 0.5));
})();
const rausch2 = (R, p) => texture(R, p).x;

// Raum hinter einer Scheibe. Die Scheibe ist 5,02 m breit und 2,5 m hoch (uv 0 bis 1); der Raum reicht etwas weiter und ist 6 m tief.
// diner: Fliesenboden, Theke mit Hockern, Rückwand mit Regal und Durchreiche, Hängelampen. Laden: dunkler Raum mit Regalen im Nachtlicht.
const innenraum = (R, zufall, diner, hell = false) => Fn(() => {
  const n = normalWorldGeometry, T = vec3(n.z, 0, n.x.negate()), V = positionWorld.sub(cameraPosition).normalize(), q = uv();
  const BR = 5.02, HW = 3.4, YF = -0.5, YC = 2.75, D = diner ? 5.5 : 6.5;   // Raum: halbe Breite, Boden und Decke gemessen ab Unterkante Scheibe, Tiefe
  const o = vec3(q.x.sub(0.5).mul(BR), q.y.mul(2.5), 0), d = vec3(dot(V, T), V.y, max(dot(V, n).negate(), 0.02)).toVar();
  const tz = float(D).div(d.z), tx = sign(d.x).mul(HW).sub(o.x).div(d.x.add(select(d.x.greaterThanEqual(0), 1e-4, -1e-4))), ty = select(d.y.greaterThan(0), float(YC), float(YF)).sub(o.y).div(d.y.add(select(d.y.greaterThanEqual(0), 1e-4, -1e-4)));
  const t = min(tz, min(tx, ty)).toVar(), h = o.add(d.mul(t)).toVar(), hinten = step(tz, t.add(1e-4)), seite = step(tx, t.add(1e-4)).mul(hinten.oneMinus()), obenUnten = hinten.oneMinus().mul(seite.oneMinus()), decke = obenUnten.mul(step(0, d.y)), boden = obenUnten.mul(step(d.y, 0));
  const hoehe = h.y.sub(YF);   // Höhe über dem Boden
  let farbe;
  if (diner) {
    const fliese = step(0.5, fract(floor(h.x.div(0.3)).add(floor(h.z.div(0.3))).mul(0.5))), lampe = smoothstep(0.5, 0.1, length(vec2(fract(h.x.div(1.7)).sub(0.5).mul(1.7), fract(h.z.div(1.8)).sub(0.5).mul(1.8))));
    const regal = step(1.25, hoehe).mul(step(hoehe, 2.25)), brett = step(fract(hoehe.sub(1.25).div(0.34)), 0.08), ware = texture(R, vec2(floor(h.x.div(0.14)).div(64), floor(hoehe.div(0.34)).div(8))).level(0), durch = step(abs(h.x.sub(1.4)), 0.8).mul(step(1.05, hoehe)).mul(step(hoehe, 1.75));
    const wand = mix(mix(vec3(0.62, 0.68, 0.62), vec3(0.75, 0.72, 0.62), step(1.0, hoehe)), mix(mix(vec3(0.3, 0.33, 0.36), vec3(0.2, 0.4, 0.5), ware.x).mul(ware.y.mul(0.9).add(0.4)), vec3(0.2, 0.18, 0.15), brett), regal.mul(durch.oneMinus()));
    const rueck = mix(wand, vec3(1.2, 1.0, 0.7), durch.mul(0.7)).mul(step(0.5, fract(hoehe.div(0.15))).mul(step(hoehe, 1.0)).mul(0.12).oneMinus());
    farbe = rueck.mul(hinten).add(vec3(0.6, 0.64, 0.58).mul(mix(0.8, 1, step(1.0, hoehe))).mul(seite)).add(mix(vec3(0.07), vec3(0.62, 0.6, 0.55), fliese).mul(boden)).add(mix(vec3(0.6, 0.58, 0.5), vec3(3.2, 2.7, 1.9), lampe).mul(decke));
    farbe = farbe.mul(h.z.div(D).mul(-0.35).add(1)).toVar();
    // davor stehende Dinge als flache Schichten: Theke (2,9 m tief im Raum) und Hocker (2,2 m)
    const schicht = (tief, f) => { const p = o.add(d.mul(float(tief).div(d.z))), in_ = step(float(tief).div(d.z), t).mul(step(abs(p.x), HW)); f(p, p.y.sub(YF), in_); };
    schicht(2.9, (p, y, in_) => { const theke = step(y, 1.08).mul(in_), kante = step(1.0, y), paneel = step(0.06, fract(p.x.div(0.6))); farbe.assign(mix(farbe, mix(vec3(0.36, 0.08, 0.06).mul(paneel.mul(0.4).add(0.6)), vec3(0.8, 0.8, 0.78), kante), theke)); });
    schicht(2.2, (p, y, in_) => { const k = fract(p.x.div(0.8)).sub(0.5).mul(0.8), sitz = step(abs(k), 0.19).mul(step(0.66, y)).mul(step(y, 0.76)), fuss = step(abs(k), 0.025).mul(step(y, 0.66)), teller = step(abs(k), 0.16).mul(step(y, 0.04));
      farbe.assign(mix(farbe, mix(vec3(0.5, 0.52, 0.55), vec3(0.55, 0.06, 0.05), sitz), max(sitz, max(fuss, teller)).mul(in_))); });
    schicht(1.5, (p, y, in_) => { const k = fract(p.x.div(1.7)).sub(0.5).mul(1.7), schirm = step(abs(k), y.sub(2.02).mul(-1.1).add(0.3)).mul(step(2.02, y)).mul(step(y, 2.26)), kabel = step(abs(k), 0.008).mul(step(2.26, y));
      farbe.assign(mix(farbe, mix(vec3(0.05), vec3(2.6, 1.9, 1.0), schirm), max(schirm, kabel).mul(in_))); });
  } else {
    const brett = step(fract(hoehe.div(0.42)), 0.07), ware = texture(R, vec2(floor(h.x.div(0.22)).div(64).add(zufall), floor(hoehe.div(0.42)).div(8))).level(0), tint = mix(vec3(0.5, 0.6, 0.9), vec3(0.9, 0.7, 0.45), fract(zufall.mul(53.3)));
    if (hell) {   // Regale an Rückwand und Seiten voller Packungen, davor eine niedrige Regalreihe, Leuchtstoffröhren an der Decke
      // Packungen verschieden breit und hoch, in kleinen Gruppen gleicher Sorte, mit Etikett und Schatten unter dem nächsten Brett
      const regal = (lauf, hh, k) => { const reihe = floor(hh.div(0.36)), fy = fract(hh.div(0.36)), z = (x, n) => fract(sin(x.mul(12.9898).add(reihe.mul(78.233)).add(zufall.mul(311)).add(k * 57 + n * 19.7)).mul(43758.5453)), gruppe = floor(lauf.div(0.36)), breit = z(gruppe, 1).mul(3).floor().add(3), fx = fract(lauf.div(0.36)).mul(breit), stueck = floor(fx).add(gruppe.mul(7)), gx = fract(fx), hoch = z(gruppe, 2).mul(0.38).add(0.45).add(z(stueck, 3).mul(0.04));
        const da = step(fy, hoch.add(0.07)).mul(step(0.07, fy)).mul(step(0.05, gx)).mul(step(gx, 0.95)).mul(step(0.05, z(stueck, 4))), art = z(gruppe, 5), grundf = mix(mix(vec3(0.3, 0.06, 0.035), vec3(0.42, 0.27, 0.07), step(0.22, art)), mix(mix(vec3(0.08, 0.15, 0.08), vec3(0.45, 0.4, 0.31), step(0.58, art)), vec3(0.07, 0.11, 0.2), step(0.86, art)), step(0.42, art)).mul(z(gruppe, 6).mul(0.7).add(0.6));
        const etikett = step(abs(fy.sub(hoch.mul(0.5).add(0.05))), hoch.mul(0.19)).mul(step(abs(gx.sub(0.5)), 0.34)), rund = sin(gx.mul(3.1416)).mul(0.45).add(0.6), ware = mix(grundf, mix(vec3(0.5, 0.46, 0.37), grundf.mul(0.35), step(0.5, z(gruppe, 8))), etikett).mul(rund), dach = smoothstep(1, 0.45, fy).mul(0.75).add(0.25);
        return mix(mix(vec3(0.05, 0.045, 0.038), ware, da).mul(dach), vec3(0.3, 0.27, 0.22), step(fy, 0.07)); };
      const roehre = smoothstep(0.12, 0.07, abs(fract(h.z.div(1.9)).sub(0.5)).mul(1.9)).mul(step(0.12, fract(h.x.div(1.6)))), wandoben = vec3(0.6, 0.55, 0.45), kachel = max(step(fract(h.x.div(0.4)), 0.02), step(fract(h.z.div(0.4)), 0.02));
      farbe = mix(regal(h.x, hoehe, 0), wandoben, step(2.2, hoehe)).mul(hinten).add(mix(regal(h.z, hoehe, 0.37), wandoben, step(2.2, hoehe)).mul(0.85).mul(seite)).add(vec3(0.4, 0.37, 0.31).mul(kachel.mul(0.4).oneMinus()).add(vec3(0.5, 0.45, 0.35).mul(smoothstep(0.4, 0.0, abs(fract(h.z.div(1.9)).sub(0.5)).mul(1.9)))).mul(boden)).add(mix(vec3(0.42, 0.4, 0.35), vec3(3.4, 3.1, 2.5), roehre).mul(decke)).mul(h.z.div(D).mul(-0.3).add(1.05)).toVar();
      for (const tief of [3.4, 1.7]) { const p = o.add(d.mul(float(tief).div(d.z))), y = p.y.sub(YF), in_ = step(float(tief).div(d.z), t).mul(step(abs(p.x.sub(0.5)), tief > 2 ? 2.5 : 1.5)).mul(step(y, 1.42)); farbe.assign(mix(farbe, regal(p.x.add(tief), y, tief * 0.11).mul(1.0), in_)); }
      farbe.mulAssign(vec3(1.0, 0.76, 0.46).mul(0.75));
    } else {
    const rueck = mix(mix(vec3(0.25, 0.3, 0.4), vec3(0.55, 0.35, 0.25), ware.z).mul(ware.w.mul(0.9).add(0.3)), vec3(0.08), brett).mul(step(hoehe, 2.3));
    farbe = rueck.mul(hinten).add(vec3(0.16).mul(seite)).add(vec3(0.1, 0.09, 0.08).mul(boden)).add(vec3(0.14).mul(decke)).mul(tint).mul(h.z.div(D).mul(-0.6).add(1)).mul(0.05).mul(smoothstep(3.3, 0.4, length(vec2(h.x.sub(1.2), h.y.sub(2.2)))).mul(2.5).add(0.25)).toVar(); }
  }
  // Scheibe: Sprossen, Regentropfen und Schlieren, unten beschlagen
  const sprosse = max(step(abs(fract(q.x.mul(3)).sub(0.5)), 0.493).oneMinus(), step(abs(q.y.sub(0.78)), 0.006)), nass = texture(R, vec2(q.x.mul(BR).mul(1.7), q.y.mul(0.6).add(time.mul(0.02)))).x, tropfen = smoothstep(0.62, 0.7, texture(R, q.mul(vec2(BR, 2.5)).mul(2.3)).y);
  return farbe.mul(nass.mul(0.05).add(0.96)).mul(tropfen.mul(0.05).oneMinus()).mul(sprosse.oneMinus()).mul(step(abs(n.y), 0.5));
})();

// Gehweg: Betonplatten 5 Fuß (1,52 m), jede etwas anders getönt, dunkle Fugen, einzelne Risse und geflickte helle Platten
export function gehwegFarbe(T, R, v) {
  const P = 5 * 0.3048, k = v.div(P), platte = floor(k), in_ = fract(k), jede = texture(R, platte.add(0.5).div(64)).level(0), b = foto(T, 'beton', v.add(jede.xy.mul(5)));
  const fuge = max(smoothstep(0.012, 0.004, in_.x.min(in_.x.oneMinus())), smoothstep(0.012, 0.004, in_.y.min(in_.y.oneMinus()))), riss = smoothstep(0.006, 0.0, abs(texture(R, v.div(6.3)).x.sub(0.5))).mul(smoothstep(0.6, 0.72, texture(R, v.div(23)).w)).mul(0.8);
  const farbe = b.f.mul(ton('gehweg')).mul(mix(0.78, 1.15, jede.z)).mul(mix(vec3(1), vec3(1.25, 1.22, 1.15), step(0.82, jede.w)));
  return { farbe: farbe.mul(mix(1, 0.3, max(fuge, riss))), h: b.h, n: b.n };
}
// Asphalt: Korn aus dem Foto, hellere abgefahrene Spuren, dunkle Flicken
export function asphaltFarbe(T, R, v) {
  const a = foto(T, 'asphalt', v), gr = texture(R, v.div(vec2(3.1, 19))), flick = smoothstep(0.66, 0.68, texture(R, v.div(13).add(0.3)).y);
  return { farbe: a.f.mul(ton('asphalt')).mul(mix(0.8, 1.25, gr.x)).mul(mix(1, 0.62, flick)), h: a.h, n: a.n };
}
