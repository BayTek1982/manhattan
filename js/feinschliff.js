// Feinschliff der Kulisse: Backsteinhäuser mit Fenstern hinter den Absperrungen, Hochhäuser im Dunst, Straßensperren mit Warnlampen.
import { vec2, vec3, float, positionWorld, normalWorldGeometry, cameraPosition, texture, uv, time, abs, floor, fract, sin, dot, step, mix, length, smoothstep, exp, max } from 'three/tsl';
import { DUNST } from './umwelt.js';
import { M } from './masse.js';
import { zimmer, foto } from './oberflaechen.js';

export function kulisseFenster(materialien, R, T) {
  const n = normalWorldGeometry, w = positionWorld, quer = step(0.5, abs(n.x)), lauf = mix(w.x, w.z, quer), wand = step(abs(n.y), 0.5), hash = (z, k) => fract(sin(dot(z.add(quer.mul(17)), vec2(12.9898 + k, 78.233 - k))).mul(43758.5453));
  { const m = materialien.kulisse, feld = vec2(lauf.div(2.54), w.y.sub(M.eg).div(M.geschoss)), z = floor(feld), f = fract(feld), in_ = (a, b, c, d) => step(a, f.x).mul(step(f.x, b)).mul(step(c, f.y)).mul(step(f.y, d)), oben = step(M.eg, w.y).mul(wand);
    const fenster = in_(0.3, 0.7, 0.3, 0.86).mul(oben), stein = in_(0.26, 0.74, 0.24, 0.93).mul(oben).sub(fenster), laden = step(w.y, 3.1).mul(step(0.08, fract(lauf.div(7.62)))).mul(step(fract(lauf.div(7.62)), 0.92)).mul(wand).mul(step(0.5, w.y));
    const an = step(0.86, hash(z, 0)), warm = mix(vec3(1.0, 0.6, 0.27), vec3(1.0, 0.8, 0.55), hash(z, 3)), farbe = mix(warm, vec3(0.45, 0.62, 1.0), step(0.92, hash(z, 5))), gr = texture(R, vec2(lauf, w.y).div(9));
    // echte Ziegel vom selben Foto, Schaufenster mit Rolltor oder Auslage, Schildband, Fenster mit Rahmen und Zimmer dahinter
    const bz = foto(T, 'ziegel', vec2(lauf, w.y)), haus = hash(vec2(floor(lauf.div(7.62)), 1), 21), nr = hash(vec2(floor(lauf.div(7.62)), 3), 9), offen = step(0.8, nr), richt = step(0, mix(n.z, n.x.negate(), quer)), qx0 = f.x.sub(0.3).div(0.4), q = vec2(mix(qx0.oneMinus(), qx0, richt), f.y.sub(0.3).div(0.56));
    const rahmen = max(max(step(0.44, abs(q.x.sub(0.5))), step(0.472, abs(q.y.sub(0.5)))), step(abs(q.y.sub(0.5)), 0.014)).mul(fenster), scheibe = fenster.sub(rahmen), schatten = smoothstep(0.78, 1, q.y).mul(0.6).oneMinus();
    const band = step(3.1, w.y).mul(step(w.y, 3.72)).mul(wand).mul(step(0.05, fract(lauf.div(7.62)))).mul(step(fract(lauf.div(7.62)), 0.95)), gesims = step(3.72, w.y).mul(step(w.y, 3.95)).mul(wand), tor = smoothstep(0.1, 0.35, abs(fract(w.y.mul(9)).sub(0.5))).mul(0.6).add(0.4), pfosten = step(fract(lauf.div(2.54).add(0.02)), 0.045).mul(laden);
    const bandfarbe = mix(vec3(0.05, 0.012, 0.01), mix(vec3(0.012, 0.03, 0.022), vec3(0.015, 0.018, 0.03), step(0.6, haus)), step(0.35, haus)), wandfarbe = mix(vec3(0.125, 0.06, 0.044), vec3(0.115, 0.088, 0.068), step(0.6, haus)).mul(bz.f).mul(gr.x.mul(0.7).add(0.55));
    m.colorNode = mix(mix(mix(mix(mix(wandfarbe, vec3(0.13, 0.12, 0.105).mul(gr.y.mul(0.6).add(0.6)), stein.max(gesims)), bandfarbe, band), vec3(0.05, 0.052, 0.055).mul(tor).mul(offen.oneMinus()), laden), vec3(0.02), pfosten), mix(vec3(0.003), vec3(0.05, 0.047, 0.042), rahmen), fenster);
    const reihe = w.y.sub(0.5).div(0.52), ware = step(fract(reihe), hash(vec2(floor(lauf.div(0.19)), floor(reihe)), 13).mul(0.55).add(0.18)).mul(step(w.y, 2.3)), auslage = vec3(1.0, 0.62, 0.3).mul(smoothstep(0.2, 3.1, w.y).mul(0.09).add(0.02)).mul(ware.mul(0.8).oneMinus()).mul(gr.y.mul(0.8).add(0.5));
    const tv = step(0.93, hash(z, 5)), licht = zimmer(R, hash(z, 11).mul(0.91).add(0.03), q).mul(mix(vec3(1.7), vec3(0.35, 0.75, 1.9), tv)).mul(hash(z, 7).mul(0.8).add(0.5)), dunkel = vec3(0.004, 0.0062, 0.0105).mul(hash(z, 15).mul(1.2).add(0.3)).mul(gr.w.add(0.5));
    m.emissiveNode = mix(dunkel, licht.mul(schatten), an).mul(scheibe).add(auslage.mul(laden).mul(offen).mul(pfosten.oneMinus())); m.needsUpdate = true; }
  // Hochhäuser: je weiter weg, desto mehr gehen sie im Dunst auf; einzelne Büros brennen, manche Stockwerke ganz
  { const m = materialien.ferne, feld = vec2(lauf.div(3.1), w.y.div(3.7)), z = floor(feld), f = fract(feld), weit = length(w.sub(cameraPosition)), dicht = exp(weit.mul(-0.0045)), hoehe = smoothstep(0, 190, w.y);
    const an = step(0.83, hash(z, 1)).add(step(0.965, hash(vec2(z.y, floor(lauf.div(60))), 2)).mul(step(0.25, hash(z, 4)))).min(1), fenster = step(0.2, f.x).mul(step(f.x, 0.8)).mul(step(0.3, f.y)).mul(step(f.y, 0.78)).mul(wand), farbe = mix(vec3(1.0, 0.66, 0.33), vec3(0.8, 0.9, 1.0), step(0.75, hash(z, 6)));
    m.fog = false; m.colorNode = vec3(0); m.lightMapNode = vec3(0); m.emissiveNode = mix(DUNST.mul(mix(1.0, 0.62, hoehe)), vec3(0.0035, 0.004, 0.006), dicht.mul(0.95)).add(farbe.mul(fenster).mul(an).mul(hash(z, 8).mul(0.5).add(0.2)).mul(dicht).mul(0.85)); m.needsUpdate = true; }
  for (const n2 of ['fernrot', 'ferngruen', 'fernweiss', 'leuchtefern']) materialien[n2].fog = false;
  { const m = materialien.neonrot, q = abs(uv().sub(0.5)); m.emissiveNode = vec3(0.16, 0.008, 0.005).mul(smoothstep(0.75, 0.15, length(q.mul(vec2(1.3, 0.9))))); m.needsUpdate = true; }
  // Lampenschirm: von innen durchleuchtet, unten hell, oben dunkel; Rinde mit Längsrissen; Karton mit Wellen; Schreibtafel mit Kreidestaub
  { const m = materialien.lampenschirm, h = w.y.sub(M.bord + 0.02 + 1.72).div(0.25).clamp(0, 1); m.emissiveNode = mix(vec3(0.95, 0.3, 0.09), vec3(0.09, 0.012, 0.006), smoothstep(0, 0.85, h)); m.needsUpdate = true; }
  { const m = materialien.rinde, r = texture(R, uv().mul(vec2(1.6, 0.35))); m.colorNode = vec3(0.075, 0.062, 0.05).mul(smoothstep(0.3, 0.65, r.x).mul(0.9).add(0.35)); m.needsUpdate = true; }
  { const m = materialien.tafel, r = texture(R, vec2(lauf, w.y).mul(0.6)); m.colorNode = vec3(0.012, 0.014, 0.013).add(vec3(0.05).mul(smoothstep(0.45, 0.8, r.x))); m.needsUpdate = true; }
  { const m = materialien.absperrung, s = fract(uv().x.add(w.y).mul(3.2)); m.colorNode = mix(vec3(0.3, 0.075, 0.012), vec3(0.24), step(0.5, s)).mul(texture(R, uv().mul(1.3)).x.mul(0.5).add(0.6)); m.needsUpdate = true; }
  { const m = materialien.warnlicht, k = floor(w.x.add(w.z).div(2.4)), takt = step(fract(time.mul(0.9).add(fract(k.mul(0.37)))), 0.35); m.emissiveNode = vec3(1.0, 0.36, 0.03).mul(takt.mul(5).add(0.12)); m.needsUpdate = true; }
}
