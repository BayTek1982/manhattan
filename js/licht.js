// Vorberechnetes Licht in vier Gruppen: 0 = Laternen und Nachthimmel, 1 = Diner, Fenster und Leuchtschrift, 2 = Ampel-Zustand A (Avenue rot), 3 = Ampel-Zustand B.
// Jede Gruppe hat eine Lichtkarte (Boden und Hauswände) und ein Lichtgitter (alles andere). Das Spiel zählt sie zusammen und dreht nur die Stärke.
import * as THREE from 'three';
import { Fn, abs, clamp, sqrt, mod, smoothstep, step, min, vec2, vec3, float, uniform, texture, texture3D, uv, positionWorld, normalWorld, normalWorldGeometry, select, pow, max, dot } from 'three/tsl';
import { M, STADT } from './masse.js';
import { GITTER, LICHTKARTE, KULISSE, LICHT } from './stoffe.js';

// Ort (x, z) in der Welt -> Ort ab der Mitte der nächsten Kreuzung, wie oertlich() in masse.js
export const oertlichTSL = v => vec2(v.x.sub(step(M.ende.x, v.x).mul(STADT.px)), v.y.add(step(v.y, -M.ende.z).mul(STADT.pz)));

export const staerke = LICHT.staerke.map(s => uniform(s)), indirekt = uniform(1);

export async function lichtLaden() {
  const hol = async n => { const a = await fetch('licht/' + n); if (!a.ok) throw new Error('Licht fehlt: ' + n + ''); return a; }, roh = n => n === 'karte-uv.bin' ? hol(n).then(a => a.arrayBuffer()) : hol(n + '.gz').then(a => new Response(a.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
  const [info, uvs, ...daten] = await Promise.all([hol('licht.json').then(a => a.json()), roh('karte-uv.bin'), ...[0, 1, 2, 3].flatMap(i => [roh(`karte-${i}.bin`), roh(`gitter-${i}.bin`)])]);
  const [nx, ny, nz] = info.gitter.zahl, karten = [], gitter = [];
  for (let i = 0; i < 4; i++) {
    const k = new THREE.DataTexture(new Uint32Array(daten[i * 2]), info.groessen[i], info.groessen[i], THREE.RGBFormat, THREE.UnsignedInt5999Type); k.minFilter = k.magFilter = THREE.LinearFilter; k.channel = 1; k.needsUpdate = true; karten.push(k);
    const g = new THREE.Data3DTexture(new Uint16Array(daten[i * 2 + 1]), nx, ny, nz * 6); g.format = THREE.RGBAFormat; g.type = THREE.HalfFloatType; g.minFilter = g.magFilter = THREE.LinearFilter; g.needsUpdate = true; gitter.push(g);
  }
  return { info, uv: new Float32Array(uvs), karten, gitter };
}

const PI = Math.PI;
// Wie eine Kamera mit großem Umfang: grelle Stellen unter den Laternen etwas zurück, dunkle Ecken etwas hoch. 0 = Rechnung unverändert.
export const ausgleich = uniform(0.32), mitte = 0.08;
const weich = l => { const hell = dot(l, vec3(0.2126, 0.7152, 0.0722)).toVar(); return l.mul(pow(max(hell, 0.0008).div(mitte), ausgleich.negate())); };
const [nx, ny, nz] = GITTER.zahl, von = vec3(...GITTER.von), weite = vec3(...GITTER.bis.map((b, i) => b - GITTER.von[i]));
const lesen = (l, ort) => { const p = ort.sub(von).div(weite).clamp(0, 1).mul(vec3(nx - 1, ny - 1, nz - 1)).add(0.5).toVar(); return seite => { const q = vec3(p.x.div(nx), p.y.div(ny), p.z.add(seite.mul(nz)).div(nz * 6)); return l.gitter.map((g, i) => texture3D(g, q).level(0).rgb.mul(staerke[i])).reduce((a, b) => a.add(b)); }; };
export const gitterLicht = l => Fn(() => {
  const n = normalWorld, lies = lesen(l, positionWorld.add(normalWorldGeometry.mul(0.25))), q = n.mul(n);
  return weich(lies(select(n.x.greaterThan(0), float(0), float(1))).mul(q.x).add(lies(select(n.y.greaterThan(0), float(2), float(3))).mul(q.y)).add(lies(select(n.z.greaterThan(0), float(4), float(5))).mul(q.z)).toVar()).mul(PI).mul(indirekt);
})();
// Licht an einem Ort in der Luft (Regen, Dampf): von oben und von den vier Seiten
export const luftLicht = (l, ort) => { const lies = lesen(l, ort); return lies(float(3)).mul(0.4).add(lies(float(0)).add(lies(float(1))).add(lies(float(4))).add(lies(float(5))).mul(0.15)).mul(PI); };
export const karteLicht = l => Fn(() => weich(l.karten.map((k, i) => texture(k, uv(1)).rgb.mul(staerke[i])).reduce((a, b) => a.add(b)).toVar()).mul(PI).mul(indirekt))();
// Tiefe der Fugen: das Lichtgitter weiß, aus welcher Richtung mehr Licht kommt. relief sagt, wie viel eine geneigte Stelle (n = Neigung aus dem Foto) heller oder dunkler ist.
export const relief = (l, n, kraft = 2.2) => Fn(() => {
  const g = normalWorldGeometry, p = positionWorld.add(g.mul(0.35)), q = p.sub(von).div(weite).clamp(0, 1).mul(vec3(nx - 1, ny - 1, nz - 1)).add(0.5).toVar(), xs = abs(g.x).greaterThan(0.5);
  const lies = seite => l.gitter.slice(0, 2).map((t, i) => dot(texture3D(t, vec3(q.x.div(nx), q.y.div(ny), q.z.add(seite.mul(nz)).div(nz * 6))).level(0).rgb, vec3(0.3, 0.6, 0.1)).mul(staerke[i])).reduce((a, b) => a.add(b));
  const a = lies(select(xs, float(5), float(0))), b = lies(select(xs, float(4), float(1))), o = lies(float(2)), u = lies(float(3));
  return clamp(n.x.mul(a.sub(b)).add(n.y.mul(o.sub(u))).div(a.add(b).add(o).add(u).add(0.0005)).mul(kraft), -0.7, 1.6).add(1);
})();
// Laternen hinter den Absperrungen (Kulisse): zwei Reihen je Straße, alle 27 m, direkt im Bildpunkt gerechnet
export const FERNLAMPE = { schritt: 27, h: 9 };
export const fernLicht = () => Fn(() => {
  const o = oertlichTSL(positionWorld.xz), w = vec3(o.x, positionWorld.y, o.y).toVar(), n = normalWorldGeometry, summe = float(0).toVar(), E = M.ende;
  const reihe = (laengs, quer, nl, nq, ab, seite, versatz) => { const a = abs(laengs), z0 = ab + 9 + versatz, k = clamp(a.sub(z0).div(27).add(0.5).floor(), 0, 9), dl = k.mul(27).add(z0).sub(a), dq = float(seite).sub(quer), dh = float(9).sub(w.y), d2 = dl.mul(dl).add(dq.mul(dq)).add(dh.mul(dh)), r = sqrt(d2);
    const c = nl.mul(select(laengs.greaterThan(0), dl, dl.negate())).add(nq.mul(dq)).add(n.y.mul(dh)).div(r); summe.addAssign(max(c, 0).mul(dh.div(r).mul(1.4).clamp(0, 1)).div(d2)); };
  const sa = M.av.fahrbahn + 0.75 - 2.4, sq = M.qu.fahrbahn + 0.75 - 2.4;
  reihe(w.z, w.x, n.z, n.x, E.z, -sa, 0); reihe(w.z, w.x, n.z, n.x, E.z, sa, 13.5); reihe(w.x, w.z, n.x, n.z, E.x, -sq, 0); reihe(w.x, w.z, n.x, n.z, E.x, sq, 13.5);
  return vec3(...LICHT.laterne).mul(summe).mul(150).add(vec3(0.105, 0.1, 0.115));   // Himmelslicht wie im gerechneten Teil
})();
export function lichtAnlegen(materialien, l) {
  for (const [n, m] of Object.entries(materialien)) m.lightMapNode = KULISSE.includes(n) ? fernLicht() : LICHTKARTE.includes(n) ? karteLicht(l) : gitterLicht(l);
}
