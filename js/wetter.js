// Nasse Straße (Spiegelung, Pfützen, weiße Farbe), Regen und Dampf.
import * as THREE from 'three';
import { Fn, vec2, vec3, vec4, float, uniform, reflector, positionWorld, positionLocal, cameraPosition, cameraWorldMatrix, attribute, uv, time, texture, length, dot, fract, abs, pow, clamp, smoothstep, step, mix, max, sin, varying, interleavedGradientNoise, screenCoordinate } from 'three/tsl';
import { M } from './masse.js';
import { luftLicht, oertlichTSL } from './licht.js';
import { gehwegFarbe, asphaltFarbe } from './oberflaechen.js';

// Weiches Rauschen als Bild (kachelbar), vier unabhängige Kanäle
export function rauschbild(gr = 256) {
  const d = new Uint8Array(gr * gr * 4); let s = 4711; const zuf = () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
  for (let k = 0; k < 4; k++) { const f = new Float32Array(gr * gr);
    for (const [n, w] of [[8, 0.5], [16, 0.25], [32, 0.15], [64, 0.1]]) { const g = Float32Array.from({ length: n * n }, zuf);
      for (let y = 0; y < gr; y++) for (let x = 0; x < gr; x++) { const u = x / gr * n, v = y / gr * n, i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, sa = a * a * (3 - 2 * a), sb = b * b * (3 - 2 * b), i1 = (i + 1) % n, j1 = (j + 1) % n;
        f[y * gr + x] += w * ((g[j * n + i] * (1 - sa) + g[j * n + i1] * sa) * (1 - sb) + (g[j1 * n + i] * (1 - sa) + g[j1 * n + i1] * sa) * sb); } }
    for (let i = 0; i < gr * gr; i++) d[i * 4 + k] = Math.max(0, Math.min(255, (f[i] - 0.5) * 1.9 * 255 + 127.5)); }
  const t = new THREE.DataTexture(d, gr, gr, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}

// Weiße Farbe auf der Fahrbahn: dieselbe Rechnung wie markierung() in masse.js
const weiss = Fn(() => {
  const A = M.av, Q = M.qu, ort = oertlichTSL(positionWorld.xz).toVar(), x = ort.x, z = ort.y, ax = abs(x), az = abs(z), h = M.zebra / 2, zq = Q.fahrbahn + (Q.halb - Q.fahrbahn) / 2, xa = A.fahrbahn + (A.halb - A.fahrbahn) / 2;
  const zw = (v, a, b) => step(a, v).mul(step(v, b));
  const zebraA = step(abs(az.sub(zq)), h).mul(zw(x, -A.fahrbahn + 0.45, A.fahrbahn - 0.3)).mul(step(fract(x.add(A.fahrbahn - 0.45).div(1.2)), 0.5));
  const zebraQ = step(abs(ax.sub(xa)), h).mul(zw(z, -Q.fahrbahn + 0.35, Q.fahrbahn - 0.3)).mul(step(fract(z.add(Q.fahrbahn - 0.35).div(1.2)), 0.5));
  const haltA = step(ax, A.fahrbahn - M.parken).mul(zw(z, Q.halb + 0.5, Q.halb + 0.9)), haltQ = step(az, Q.fahrbahn - M.parken).mul(zw(x, -A.halb - 0.9, -A.halb - 0.5));
  const spur = step(13, az).mul(step(ax, M.spur * 1.5)).mul(step(abs(fract(x.div(M.spur).add(0.5)).sub(0.5)).mul(M.spur), 0.06)).mul(step(fract(az.sub(13).div(12)), 0.25));
  return max(max(zebraA, zebraQ), max(max(haltA, haltQ), spur));
});

export const naesse = uniform(1), rauStaerke = uniform(5.0);
// Der Asphalt spiegelt: in Pfützen scharf, daneben vom Korn zerstreut und in die Länge gezogen. Das Spiegelbild kommt als eigenes Leuchten dazu.
export function strasseAnlegen(materialien, szene, R, T) {
  const r = reflector({ resolutionScale: 0.5, bounces: false, generateMipmaps: true }); r.target.rotation.x = -Math.PI / 2; r.target.position.set(0, 0.002, 0); szene.add(r.target);
  const v = vec2(positionWorld.x, positionWorld.z), grob = texture(R, v.div(9.3)), mittel = texture(R, v.div(2.1).add(0.37)), fein = texture(R, v.div(0.31));
  const fresnel = basis => { const c = clamp(dot(cameraPosition.sub(positionWorld).normalize(), vec3(0, 1, 0)), 0, 1); return float(basis).add(float(1 - basis).mul(pow(c.oneMinus(), 4.2))); };
  const weit = length(positionWorld.sub(cameraPosition)), nahe = float(1).div(weit.mul(0.25).add(1)), wurf = interleavedGradientNoise(screenCoordinate.add(time.mul(61))).sub(0.5), af = asphaltFarbe(T, R, v), gf = gehwegFarbe(T, R, v);
  let korn = af.n.mul(0.5), kh = af.h;   // das Korn des Asphalt-Fotos zerstreut das Spiegelbild
  const tropfen = texture(R, v.div(0.6).add(vec2(time.mul(0.9), time.mul(1.3)))).w.sub(0.5);   // Regen kräuselt die Pfützen
  // Pfütze: glatt in der Mitte, zum Rand hin immer rauer (unschärferes Spiegelbild), damit keine harten Flecken entstehen
  const pfuetzenbild = tief => r.sample(r.uvNode.add(vec2(mittel.z.sub(0.5).mul(0.004).add(tropfen.mul(0.006)), tropfen.mul(0.012)))).level(tief.oneMinus().mul(2.6)).rgb.mul(fresnel(0.05)).mul(tief.oneMinus().mul(1.6).add(1.25));
  // acht Proben übereinander ziehen die Lichter in lange Streifen, wie auf nassem, rauem Asphalt; das Korn lässt sie glitzern
  const rau = staerk => { const nk = smoothstep(16, 3, weit), gl = mix(float(1), kh.sub(0.45).mul(3).clamp(0.3, 1.8), nk).mul(mix(0.72, 1.28, mittel.x)), kx = korn.x.mul(nk), ky = korn.y.mul(nk); return [-3.5, -2.3, -1.3, -0.45, 0.45, 1.3, 2.3, 3.5].map(k => r.sample(r.uvNode.add(vec2(kx.mul(0.05).add(mittel.y.sub(0.5).mul(0.01)), ky.mul(0.09).add(wurf.mul(0.3).add(k).mul(0.036))).mul(nahe.mul(0.8).add(0.45)))).level(2.4).rgb.mul(Math.exp(-k * k / 7))).reduce((x, y) => x.add(y)).mul(1 / 4.2).mul(fresnel(0.05)).mul(gl).mul(staerk); };
  const bauen = (m, pfuetze, rauKraft, farbe) => { m.colorNode = farbe; m.emissiveNode = mix(rau(rauKraft), pfuetzenbild(smoothstep(0.25, 0.95, pfuetze)), smoothstep(0, 0.6, pfuetze)).mul(naesse); m.needsUpdate = true; };
  const a = materialien.asphalt, riesig = texture(R, v.div(31).add(0.13)), o = oertlichTSL(v), rinne = max(smoothstep(1.5, 0.1, abs(abs(o.x).sub(M.av.fahrbahn - 0.35))).mul(step(M.qu.fahrbahn + 1, abs(o.y))), smoothstep(1.5, 0.1, abs(abs(o.y).sub(M.qu.fahrbahn - 0.35))).mul(step(M.av.fahrbahn + 1, abs(o.x)))).mul(0.17),
    pf = smoothstep(0.50, 0.70, grob.x.mul(0.5).add(riesig.y.mul(0.36)).add(mittel.y.mul(0.14)).add(rinne).sub(af.h.sub(0.5).mul(0.16))), w = weiss().mul(smoothstep(0.3, 0.5, af.h.mul(0.5).add(mittel.w.mul(0.5)).add(0.15)));
  bauen(a, pf, rauStaerke, mix(af.farbe, vec3(0.25, 0.255, 0.255).mul(af.h.mul(0.5).add(0.7)), w).mul(mix(1, 0.6, pf)));
  const g = materialien.gehweg, pg = smoothstep(0.58, 0.76, grob.z.mul(0.7).add(mittel.x.mul(0.3)).sub(gf.h.sub(0.5).mul(0.16)));
  // Die Straßen hinter den Absperrungen spiegeln mit
  const af2 = materialien.asphaltfern, gf2 = materialien.gehwegfern; bauen(af2, pf, rauStaerke, mix(af.farbe, vec3(0.25, 0.255, 0.255).mul(af.h.mul(0.5).add(0.7)), w).mul(mix(1, 0.55, pf)));
  korn = gf.n.mul(0.5); kh = gf.h; const wegNass = gf.farbe.mul(mix(1, 0.8, pg)); bauen(g, pg, rauStaerke.mul(0.3), wegNass); bauen(gf2, pg, rauStaerke.mul(0.3), wegNass); const boeden = [a, g, af2, gf2];
  // Während das Spiegelbild gezeichnet wird, müssen beide spiegelnden Böden weg sein (sie lesen das Bild, das gerade entsteht)
  const kern = r.reflector, alt = kern.updateBefore.bind(kern);
  kern.updateBefore = bild => { for (const m of boeden) m.visible = false; for (const n of r.ohne) n.visible = false; try { return alt(bild); } finally { for (const m of boeden) m.visible = true; for (const n of r.ohne) n.visible = true; } };
  r.ohne = []; return r;
}

// Regen: Striche in einem Kasten um die Kamera, beleuchtet vom Lichtgitter (nahe an Laternen und Schaufenstern hell, im Dunkeln fast unsichtbar)
export function regenAnlegen(szene, licht, zahl = 9000) {
  const g = new THREE.InstancedBufferGeometry().copy(new THREE.PlaneGeometry(1, 1)), a = new Float32Array(zahl * 4); for (let i = 0; i < a.length; i++) a[i] = Math.random(); g.setAttribute('korn', new THREE.InstancedBufferAttribute(a, 4)); g.instanceCount = zahl;
  const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, side: THREE.DoubleSide }), k = attribute('korn', 'vec4'), raum = vec3(26, 13, 26), kraft = uniform(1);
  const tempo = k.w.mul(3).add(8.5), fall = vec3(time.mul(0.9), time.mul(tempo).negate(), time.mul(0.3));   // leichter Wind von Westen
  const mitte = fract(k.xyz.add(fall.sub(cameraPosition).div(raum))).sub(0.5).mul(raum).add(cameraPosition).toVar();
  const seite = cameraWorldMatrix.mul(vec4(1, 0, 0, 0)).xyz, laenge = k.w.mul(0.14).add(0.2), dicke = float(0.0016);
  m.positionNode = mitte.add(seite.mul(positionLocal.x.mul(dicke))).add(vec3(0.1, -1, 0.033).mul(positionLocal.y.mul(laenge)));
  const hell = varying(luftLicht(licht, mitte)), nah = length(mitte.sub(cameraPosition));
  m.colorNode = hell; m.opacityNode = smoothstep(0.5, 0.2, abs(uv().y.sub(0.5))).mul(0.19).mul(smoothstep(1.2, 3.5, nah)).mul(smoothstep(13, 8, nah)).mul(kraft);
  const n = new THREE.Mesh(g, m); n.frustumCulled = false; n.name = 'regen'; n.renderOrder = 5; szene.add(n); n.kraft = kraft; return n;
}

// Dampf aus dem Gullydeckel: weiche Schwaden steigen auf, werden größer und verwehen; beleuchtet vom Lichtgitter
export function dampfAnlegen(szene, licht, R, ort = M.dampf, zahl = 28) {
  const g = new THREE.InstancedBufferGeometry().copy(new THREE.PlaneGeometry(1, 1)), a = new Float32Array(zahl * 4); for (let i = 0; i < a.length; i++) a[i] = Math.random(); g.setAttribute('korn', new THREE.InstancedBufferAttribute(a, 4)); g.instanceCount = zahl;
  const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, fog: false }), k = attribute('korn', 'vec4'), kraft = uniform(1);
  const alter = fract(time.div(7).add(k.x)), hoch = alter.mul(5.2), breit = alter.mul(2.6).add(0.5);
  const schwank = vec3(sin(time.mul(0.6).add(k.y.mul(30))).mul(0.25).add(alter.mul(alter).mul(2.2)), 0, sin(time.mul(0.5).add(k.z.mul(40))).mul(0.25).add(alter.mul(0.5))).mul(alter.add(0.15));
  const mitte = vec3(ort.x, 0.1, ort.z).add(vec3(k.y.sub(0.5).mul(0.3), hoch, k.z.sub(0.5).mul(0.3))).add(schwank).toVar();
  m.positionNode = mitte.add(cameraWorldMatrix.mul(vec4(positionLocal.xy, 0, 0)).xyz.mul(breit));
  const c = uv().sub(0.5), wolke = texture(R, uv().mul(0.35).add(vec2(k.z, k.w)).add(vec2(0, time.mul(-0.03)))).x, hell = varying(luftLicht(licht, mitte));
  m.colorNode = hell.mul(0.9).add(vec3(0.004, 0.005, 0.007));
  m.opacityNode = smoothstep(0.5, 0.12, length(c)).mul(smoothstep(0.25, 0.7, wolke)).mul(smoothstep(0, 0.12, alter)).mul(smoothstep(1, 0.45, alter)).mul(0.34).mul(kraft);
  const n = new THREE.Mesh(g, m); n.frustumCulled = false; n.name = 'dampf'; n.ort = ort; n.renderOrder = 4; szene.add(n); n.kraft = kraft; return n;
}

// Aufschlag-Ringe: wo ein Tropfen auf den nassen Boden trifft, läuft ein kleiner Ring auseinander. Nur in der Nähe, beleuchtet vom Lichtgitter.
export function spritzerAnlegen(szene, licht, zahl = 1800) {
  const fl = new THREE.PlaneGeometry(1, 1); fl.rotateX(-Math.PI / 2);
  const g = new THREE.InstancedBufferGeometry().copy(fl), a = new Float32Array(zahl * 4); for (let i = 0; i < a.length; i++) a[i] = Math.random(); g.setAttribute('korn', new THREE.InstancedBufferAttribute(a, 4)); g.instanceCount = zahl;
  const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }), k = attribute('korn', 'vec4'), kraft = uniform(1), raum = vec2(18, 18), A = M.av, Q = M.qu, R = M.eckradius;
  const lauf = time.mul(k.w.mul(0.8).add(1.6)).add(k.z.mul(7)), alter = fract(lauf), runde = lauf.floor();   // jede Runde ein neuer Platz
  const platz = fract(vec2(k.x, k.y).add(vec2(runde.mul(0.618), runde.mul(0.377))).sub(vec2(cameraPosition.x, cameraPosition.z).div(raum))).sub(0.5).mul(raum).add(vec2(cameraPosition.x, cameraPosition.z)).toVar();
  const oe = oertlichTSL(platz).toVar(), ax = abs(oe.x), az = abs(oe.y), bahn = max(step(ax, A.fahrbahn - 0.05), step(az, Q.fahrbahn - 0.05)), weg = max(step(A.fahrbahn + R, ax), step(Q.fahrbahn + R, az)).mul(bahn.oneMinus());   // Fahrbahn oder Gehweg; im Eckbogen keine
  const mitte = vec3(platz.x, mix(float(0.012), float(M.bord + 0.012), weg), platz.y).toVar(), gross = alter.mul(0.075).add(0.012);
  m.positionNode = mitte.add(positionLocal.mul(gross));
  const r = length(uv().sub(0.5)).mul(2), ring = smoothstep(0.35, 0.8, r).mul(smoothstep(1.0, 0.82, r)), hell = varying(luftLicht(licht, mitte.add(vec3(0, 0.4, 0)))), nah = length(mitte.sub(cameraPosition));
  m.colorNode = hell; m.opacityNode = ring.mul(alter.oneMinus()).mul(alter.oneMinus()).mul(max(bahn, weg)).mul(smoothstep(9, 4, nah)).mul(0.3).mul(kraft);
  const n = new THREE.Mesh(g, m); n.frustumCulled = false; n.name = 'spritzer'; n.renderOrder = 3; szene.add(n); n.kraft = kraft; return n;
}
