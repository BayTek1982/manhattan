// Himmel mit Dunst, Rundum-Bild der Straße für Spiegelungen in Glas, Lack und Chrom, und der leuchtende Dunst um die Lampen.
import * as THREE from 'three';
import { Fn, vec2, vec3, vec4, float, uniform, uniformArray, cubeTexture, texture, positionWorldDirection, fog, densityFogFactor, dot, max, min, sqrt, atan, mix, pow, clamp, smoothstep, length, normalize, select, uv, screenUV, fract, sin, time } from 'three/tsl';
import { M, LATERNEN, AMPELN, FELDER, RAND, HELLELAEDEN, ABGANG, feldNr } from './masse.js';
import { LICHT } from './stoffe.js';

// Nachthimmel über der Stadt: unten vom Straßenlicht aufgehellter Dunst, oben dunkles Blau, dazwischen tiefe Wolken
export const DUNST = vec3(0.0125, 0.0190, 0.0300);
export const himmelFarbe = (d, R) => { const h = max(d.y, 0), w = R ? texture(R, d.xz.div(h.add(0.22)).mul(0.07)).level(0) : null, grund = mix(vec3(0.0225, 0.0315, 0.0465), vec3(0.0050, 0.0105, 0.0240), pow(h, 0.42)); return w ? grund.mul(w.x.mul(0.7).add(w.y.mul(0.3)).mul(0.9).add(0.55)) : grund; };
export function himmelAnlegen(szene, R) { szene.background = null; szene.backgroundNode = himmelFarbe(positionWorldDirection, R); szene.fog = null; szene.fogNode = fog(DUNST, densityFogFactor(uniform(0.0090))); }

// Rundum-Bild: einmal von der Kreuzung aus aufgenommen. Solange es entsteht, lesen alle Materialien ein leeres Ersatzbild.
const neu = g => new THREE.CubeRenderTarget(g, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
// Jede Kreuzung hat ihr eigenes Bild; rundumWaehlen nimmt das der nächsten Kreuzung.
const ORTE = FELDER.map(f => new THREE.Vector3(f.ox + 1.5, 2.6, f.oz - 1.5)), leer = neu(4), rund = FELDER.map(() => neu(512)), basis = cubeTexture(leer.texture), ort = uniform(ORTE[0].clone()); let feldJetzt = 0;
export function rundumWaehlen(x, z) { const n = feldNr(x, z); if (n === feldJetzt) return; feldJetzt = n; basis.value = rund[n].texture; ort.value.copy(ORTE[n]); }
export function rundumAufnehmen(renderer, szene, weg = []) {
  const war = weg.map(n => n.visible); weg.forEach(n => { n.visible = false; }); basis.value = leer.texture;
  ORTE.forEach((o, i) => { const k = new THREE.CubeCamera(0.1, 500, rund[i]); k.position.copy(o); szene.add(k); k.update(renderer, szene); szene.remove(k); });
  basis.value = rund[feldJetzt].texture; weg.forEach((n, i) => { n.visible = war[i]; });
}
// Farbe, die aus Richtung d am Ort p gespiegelt wird. Das Bild wird auf eine Kugel von 24 m um die Kreuzung gelegt, damit es sich beim Gehen verschiebt.
export const rundum = (p, d, stufe = 0) => { const v = p.sub(ort), q = v.mul(min(float(1), float(15).div(max(length(v), 0.01)))).toVar(), b = dot(q, d), t = b.negate().add(sqrt(max(b.mul(b).sub(dot(q, q).sub(24 * 24)), 0))); return basis.sample(q.add(d.mul(t))).level(stufe).rgb.min(vec3(9)); };

// Leuchtender Dunst: Licht jeder Lampe, das auf dem Weg vom Auge bis zur Wand an Regen und Dunst hängen bleibt (geschlossene Formel je Lampe)
const a = LICHT.laterne, quellen = [
  ...LATERNEN.map(p => ({ o: [p.x + p.ax * M.laterne.arm, M.laterne.hoehe - 0.15, p.z + p.az * M.laterne.arm], f: a, k: 0.026, unten: 1 })),
  { o: [M.av.halb - 0.5, 3.6, -M.qu.halb - 2.4], f: [1, 0.1, 0.05], k: 0.007 }, { o: [M.av.halb + 2.4, 3.6, -M.qu.halb + 0.5], f: [1, 0.1, 0.05], k: 0.007 },
  { o: [M.av.halb + 4, 2, -M.qu.halb + 1], f: [1, 0.6, 0.25], k: 0.005 }, { o: [M.av.halb - 1, 2, -M.qu.halb - 4], f: [1, 0.6, 0.25], k: 0.004 },
];
const L = M.av.halb - 0.6; for (const [f, vx, vz, i] of HELLELAEDEN) { const F = FELDER[f]; quellen.push({ o: [F.ox + vx * L, 2, F.oz + vz * (M.qu.halb + (i + 0.4) * M.grund)], f: [1, 0.68, 0.34], k: 0.0035 }); }
for (const x of [ABGANG.x0, ABGANG.x1]) quellen.push({ o: [x, 2.57, ABGANG.z0], f: [0.2, 1, 0.5], k: 0.0025 });
for (const p of AMPELN) quellen.push({ o: [p.x + p.ax * p.arm, M.ampel.kopf, p.z + p.az * p.arm], f: [0, 0, 0], k: 0.007, ampel: p.strasse });
export const ampelDunst = zustandA => { for (const q of quellen) if (q.ampel) q.f = (q.ampel === 'avenue') === (zustandA > 0.5) ? [1, 0.08, 0.04] : [0.05, 0.9, 0.5]; };
// Es gibt viele Lampen in der Stadt: je Bild zählen nur die stärksten vor dem Auge, die schwächsten davon blenden weich ein und aus
const ZAHL = 14, orte = Array.from({ length: ZAHL }, () => new THREE.Vector4()), farben = Array.from({ length: ZAHL }, () => new THREE.Vector4()), uOrte = uniformArray(orte), uFarben = uniformArray(farben);
function lampenWaehlen(k, blick) {
  const e = k.matrixWorld.elements; for (const q of quellen) { const dx = q.o[0] - e[12], dy = q.o[1] - e[13], dz = q.o[2] - e[14], d = Math.hypot(dx, dy, dz), v = -(dx * blick.x + dy * blick.y + dz * blick.z); q.w = (v < -6 ? 0 : Math.min(1, (v + 6) / 5)) * Math.max(0, Math.min(1, (125 - d) / 40)) * q.k / (d + 4); }
  quellen.sort((p, q) => q.w - p.w); const rest = quellen[ZAHL]?.w ?? 0;
  for (let i = 0; i < ZAHL; i++) { const q = quellen[i], s = q.w > 0 ? Math.min(1, (q.w - rest) / q.w * 4) * Math.min(1, q.w * (Math.hypot(q.o[0] - e[12], q.o[1] - e[13], q.o[2] - e[14]) + 4) / q.k) : 0; orte[i].set(...q.o, q.unten ? 1 : 0); farben[i].set(q.f[0] * q.k * s, q.f[1] * q.k * s, q.f[2] * q.k * s, 0); }
}
const rechts = uniform(new THREE.Vector3()), hoch = uniform(new THREE.Vector3()), vor = uniform(new THREE.Vector3()), auge = uniform(new THREE.Vector3());
const X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3();
export function dunstStellen(k) { k.updateMatrixWorld(); k.matrixWorld.extractBasis(X, Y, Z); const h = Math.tan(k.fov * Math.PI / 360); auge.value.setFromMatrixPosition(k.matrixWorld); rechts.value.copy(X).multiplyScalar(h * k.aspect); hoch.value.copy(Y).multiplyScalar(h); vor.value.copy(Z).negate(); lampenWaehlen(k, Z); }
export const lampenDunst = grund => Fn(() => {
  const s = uv().mul(2).sub(1), roh = vor.add(rechts.mul(s.x)).add(hoch.mul(s.y.negate())), l = length(roh), d = roh.div(l).toVar(), weit = min(grund.getViewZNode().negate().mul(l), 140).toVar(), summe = vec3(0).toVar();
  for (let i = 0; i < ZAHL; i++) { const o = uOrte.element(i), q = o.xyz.sub(auge).toVar(), b = dot(q, d).toVar(), h = sqrt(max(dot(q, q).sub(b.mul(b)), 0)).add(0.22).toVar(), w = atan(weit.sub(b).div(h)).add(atan(b.div(h))).div(h), y = auge.y.add(d.y.mul(clamp(b, 0, weit))).sub(o.y);
    summe.addAssign(uFarben.element(i).xyz.mul(w).mul(mix(float(1), smoothstep(0.5, -1.2, y).mul(0.85).add(0.15), o.w))); }
  return summe;
})();
// Wie ein Foto bei Nacht: Ränder etwas dunkler, feines Korn, Schatten leicht ins Blaue
export const foto = farbe => Fn(() => { const c = farbe.rgb.toVar(), s = screenUV.sub(0.5), rand = smoothstep(0.35, 0.95, length(s.mul(vec2(1.15, 1)))).mul(0.42).oneMinus(), korn = fract(sin(dot(screenUV.mul(vec2(1917, 1081)).add(fract(time).mul(37)), vec2(12.9898, 78.233))).mul(43758.5453)).sub(0.5);
  const hell = dot(c, vec3(0.2126, 0.7152, 0.0722)); c.assign(mix(vec3(hell), c, 1.2).max(0)); c.mulAssign(hell.max(0).div(0.05).pow(0.12).clamp(0.82, 1.16)); return vec4(c.mul(rand).mul(korn.mul(0.07).add(1)).add(korn.mul(0.0012)).max(0), 1); })();
