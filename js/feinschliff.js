// Feinschliff der Kulisse: Backsteinhäuser mit Fenstern hinter den Absperrungen, Hochhäuser im Dunst, Straßensperren mit Warnlampen.
import { vec2, vec3, float, positionWorld, normalWorldGeometry, cameraPosition, texture, uv, time, abs, floor, fract, sin, dot, step, mix, length, smoothstep, exp } from 'three/tsl';
import { DUNST } from './umwelt.js';
import { M } from './masse.js';

export function kulisseFenster(materialien, R) {
  const n = normalWorldGeometry, w = positionWorld, quer = step(0.5, abs(n.x)), lauf = mix(w.x, w.z, quer), wand = step(abs(n.y), 0.5), hash = (z, k) => fract(sin(dot(z.add(quer.mul(17)), vec2(12.9898 + k, 78.233 - k))).mul(43758.5453));
  { const m = materialien.kulisse, feld = vec2(lauf.div(2.54), w.y.sub(M.eg).div(M.geschoss)), z = floor(feld), f = fract(feld), in_ = (a, b, c, d) => step(a, f.x).mul(step(f.x, b)).mul(step(c, f.y)).mul(step(f.y, d)), oben = step(M.eg, w.y).mul(wand);
    const fenster = in_(0.3, 0.7, 0.3, 0.86).mul(oben), stein = in_(0.26, 0.74, 0.24, 0.93).mul(oben).sub(fenster), laden = step(w.y, 3.1).mul(step(0.08, fract(lauf.div(7.62)))).mul(step(fract(lauf.div(7.62)), 0.92)).mul(wand).mul(step(0.5, w.y));
    const an = step(0.86, hash(z, 0)), warm = mix(vec3(1.0, 0.6, 0.27), vec3(1.0, 0.8, 0.55), hash(z, 3)), farbe = mix(warm, vec3(0.45, 0.62, 1.0), step(0.92, hash(z, 5))), gr = texture(R, vec2(lauf, w.y).div(9));
    m.colorNode = mix(mix(vec3(0.075, 0.035, 0.025).mul(gr.x.mul(0.9).add(0.55)), vec3(0.14, 0.13, 0.115), stein), vec3(0.004), fenster.max(laden));
    const verlauf = f.y.sub(0.3).div(0.56).mul(0.7).add(0.3); m.emissiveNode = farbe.mul(fenster).mul(an).mul(hash(z, 7).mul(0.55).add(0.15)).mul(verlauf).add(vec3(1.0, 0.7, 0.4).mul(laden).mul(step(0.8, hash(vec2(floor(lauf.div(7.62)), 3), 9))).mul(smoothstep(0.3, 3.1, w.y).mul(0.05).add(0.012)).mul(gr.y.add(0.4)).mul(step(0.05, fract(lauf.div(2.1))))); m.needsUpdate = true; }
  // Hochhäuser: je weiter weg, desto mehr gehen sie im Dunst auf; einzelne Büros brennen, manche Stockwerke ganz
  { const m = materialien.ferne, feld = vec2(lauf.div(3.1), w.y.div(3.7)), z = floor(feld), f = fract(feld), weit = length(w.sub(cameraPosition)), dicht = exp(weit.mul(-0.0045)), hoehe = smoothstep(0, 190, w.y);
    const an = step(0.83, hash(z, 1)).add(step(0.965, hash(vec2(z.y, floor(lauf.div(60))), 2)).mul(step(0.25, hash(z, 4)))).min(1), fenster = step(0.2, f.x).mul(step(f.x, 0.8)).mul(step(0.3, f.y)).mul(step(f.y, 0.78)).mul(wand), farbe = mix(vec3(1.0, 0.66, 0.33), vec3(0.8, 0.9, 1.0), step(0.75, hash(z, 6)));
    m.fog = false; m.colorNode = vec3(0); m.lightMapNode = vec3(0); m.emissiveNode = mix(DUNST.mul(mix(1.0, 0.62, hoehe)), vec3(0.0035, 0.004, 0.006), dicht.mul(0.95)).add(farbe.mul(fenster).mul(an).mul(hash(z, 8).mul(0.5).add(0.2)).mul(dicht).mul(0.85)); m.needsUpdate = true; }
  for (const n2 of ['fernrot', 'ferngruen', 'fernweiss', 'leuchtefern']) materialien[n2].fog = false;
  { const m = materialien.neonrot, q = abs(uv().sub(0.5)); m.emissiveNode = vec3(0.16, 0.008, 0.005).mul(smoothstep(0.75, 0.15, length(q.mul(vec2(1.3, 0.9))))); m.needsUpdate = true; }
  { const m = materialien.absperrung, s = fract(uv().x.add(w.y).mul(3.2)); m.colorNode = mix(vec3(0.3, 0.075, 0.012), vec3(0.24), step(0.5, s)).mul(texture(R, uv().mul(1.3)).x.mul(0.5).add(0.6)); m.needsUpdate = true; }
  { const m = materialien.warnlicht, k = floor(w.x.add(w.z).div(2.4)), takt = step(fract(time.mul(0.9).add(fract(k.mul(0.37)))), 0.35); m.emissiveNode = vec3(1.0, 0.36, 0.03).mul(takt.mul(5).add(0.12)); m.needsUpdate = true; }
}
