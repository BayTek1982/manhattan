// Manhattan-Straßenecke, Lichtprobe: baut die Ecke, legt das vorberechnete Licht an, dazu nasse Straße, Regen und Dampf, und lässt den Besucher laufen.
import * as THREE from 'three';
import { pass } from 'three/tsl';
import { bloom } from 'three/addons/tsl/display/BloomNode.js';
import { M, DAMPF, RAND, bodenhoehe, oertlich } from './masse.js';
import { STOFFE, LICHT, LICHTKARTE } from './stoffe.js';
import { lichtLaden, lichtAnlegen, staerke, indirekt, ausgleich } from './licht.js';
import { texturenLaden, stoffeBauen } from './oberflaechen.js';
import { rauStaerke, rauschbild, strasseAnlegen, regenAnlegen, dampfAnlegen, spritzerAnlegen, naesse } from './wetter.js';
import { kulisseFenster } from './feinschliff.js';
import { himmelAnlegen, rundumAufnehmen, rundumWaehlen, dunstStellen, lampenDunst, ampelDunst, foto } from './umwelt.js';
import { Ton } from './ton.js';
import { Bau } from './bau.js';
import { eckeBauen, SCHILDER } from './ecke.js';
import { schilderAnlegen, geh, hand } from './schrift.js';
import { Laeufer } from './laufen.js';
import { Finger, HANDY } from './finger.js';
import { vorbereiten } from './vorbereiten.js';

const el = id => document.getElementById(id);
const fehler = e => { console.error(e); el('start').classList.remove('aus'); el('meldung').textContent = 'Fehler: ' + (e?.message || e); };
addEventListener('error', e => fehler(e.error || e.message)); addEventListener('unhandledrejection', e => fehler(e.reason));

const materialien = {};
for (const [n, [farbe, rauh, metall, leucht, staerke]] of Object.entries(STOFFE)) materialien[n] = new THREE.MeshStandardNodeMaterial({ color: farbe, roughness: rauh, metalness: metall, emissive: leucht ?? 0x000000, emissiveIntensity: staerke ?? 1 });

const renderer = new THREE.WebGPURenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5)); renderer.setSize(innerWidth, innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = LICHT.belichtung;
document.body.prepend(renderer.domElement);
try { await renderer.init(); } catch (e) { throw new Error('Die Grafikkarte antwortet gerade nicht. Bitte die Seite neu laden (F5) oder den Browser neu starten.', { cause: e }); }
renderer.onDeviceLost = i => { renderer.setAnimationLoop(null); document.exitPointerLock(); fehler(new Error('Die Grafikkarte wurde zurückgesetzt. Bitte die Seite neu laden (F5). ' + (i?.message || ''))); };

const szene = new THREE.Scene();
const kamera = new THREE.PerspectiveCamera(innerWidth < innerHeight ? 84 : 66, innerWidth / innerHeight, 0.08, 600); kamera.rotation.order = 'YXZ';

const frage = new URLSearchParams(location.search), licht = await lichtLaden(); lichtAnlegen(materialien, licht);
const t0 = performance.now(), bau = eckeBauen(new Bau()), welt = bau.netze(materialien, LICHTKARTE, licht.uv); szene.add(welt);
let dreiecke = 0; welt.traverse(n => { if (n.isMesh) { dreiecke += (n.geometry.index ?? n.geometry.attributes.position).count / 3; n.castShadow = n.receiveShadow = false; } });
const bauzeit = performance.now() - t0;

// Nasse Straße mit Spiegelung, Regen und Dampf. Zum Vergleichen abschaltbar: ?ohne=spiegel,regen,dampf,leuchten
const ohne = new Set((frage.get('ohne') || '').split(',')), rausch = rauschbild(), T = await texturenLaden(); himmelAnlegen(szene, rausch); stoffeBauen(materialien, T, rausch, licht);
const spiegel = ohne.has('spiegel') ? null : strasseAnlegen(materialien, szene, rausch, T), regen = ohne.has('regen') ? null : regenAnlegen(szene, licht), dampf = ohne.has('dampf') ? [] : DAMPF.map((o, i) => { const d = dampfAnlegen(szene, licht, rausch, o, i % 2 ? 14 : 28); d.kraft.value = i % 2 ? 0.7 : 1; return d; });
if (spiegel && regen) spiegel.ohne.push(regen);
// Feinschliff: Aufschlag-Ringe der Tropfen, Fenster in der Kulisse
const spritzer = ohne.has('regen') ? null : spritzerAnlegen(szene, licht);
if (spiegel && spritzer) spiegel.ohne.push(spritzer); kulisseFenster(materialien, rausch, T);
// Schrift und Zeichen; die Tafeln der Leuchtschrift und die Felder der Fußgängerampeln leuchten selbst nicht mehr (ihr Licht steckt in der Lichtrechnung)
const schilder = schilderAnlegen(szene, SCHILDER, licht); materialien.neonblau.visible = false; for (const n of ['neonrot', 'neonblau', 'fussrot']) { materialien[n].emissiveIntensity = 0; materialien[n].color.set(0x08080a); }
// Bildaufbau: Straße -> Leuchten um helle Stellen (Laternen, Leuchtschrift, Ampeln)
const pipeline = new THREE.RenderPipeline(renderer), grund = pass(szene, kamera), glanz = bloom(grund, 0.3, 0.55, 1.0);
const mitDunst = ohne.has('dunst') ? grund : grund.add(lampenDunst(grund)); pipeline.outputNode = foto(ohne.has('leuchten') ? mitDunst : mitDunst.add(glanz));
// Ampeln: 20 Sekunden Zustand A (Avenue rot, Querstraße grün), dann 20 Sekunden B. Das Licht auf Straße und Wänden wechselt mit.
let ampelFest = null;
function ampeln(t) {
  const p = (t % 40) / 40, a = ampelFest ?? Math.min(1, Math.max(0, p < 0.5 ? (0.5 - p) * 200 : (p - 0.99) * 100)), s = STOFFE.ampAvRot[4];
  staerke[2].value = a * LICHT.staerke[2]; staerke[3].value = (1 - a) * LICHT.staerke[3];
  materialien.ampAvRot.emissiveIntensity = materialien.ampQuGruen.emissiveIntensity = a * s; materialien.ampAvGruen.emissiveIntensity = materialien.ampQuRot.emissiveIntensity = (1 - a) * s;
  // Fußgänger: über die Avenue geht man, solange die Avenue Rot hat. In den letzten 5 Sekunden blinkt schon die Hand.
  ampelDunst(a); const rest = ampelFest !== null ? 99 : (p < 0.5 ? 0.5 - p : 1 - p) * 40, blink = rest < 5, an = Math.floor(t * 2) % 2;
  geh[0].value = a > 0.5 && !blink ? 1 : 0; geh[1].value = a <= 0.5 && !blink ? 1 : 0; hand[0].value = a > 0.5 && blink ? an : 1; hand[1].value = a <= 0.5 && blink ? an : 1; ampelA = a;
}
let ampelA = 1;
const ton = new Ton({ neon: SCHILDER.filter(q => q.art.startsWith('neon')).map(q => [q.p[0], q.p[2]]), dampf: DAMPF.map(p => [p.x, p.z]) });

const laeufer = new Laeufer(), tasten = new Set(); let gesperrt = false, messwerte = false, zieht = false;   // gesperrt = Spiel läuft
laeufer.y = bodenhoehe(laeufer.x, laeufer.z);
addEventListener('keydown', e => { if (e.code === 'KeyQ' && !e.repeat) stufeWechseln(); if (e.code === 'KeyM' && !e.repeat) ton.schalten(); if (e.code === 'F3') { messwerte = !messwerte; e.preventDefault(); } if (gesperrt && ['Space', 'ArrowUp', 'ArrowDown'].includes(e.code)) e.preventDefault(); tasten.add(e.code); });
addEventListener('keyup', e => tasten.delete(e.code)); addEventListener('blur', () => tasten.clear());
const spielen = an => { gesperrt = an; if (an) ton.start(); ton.pause(!an); zieht = false; tasten.clear(); el('start').classList.toggle('aus', an); finger.zeigen(an && beruehrt); if (!an) el('meldung').textContent = `Pause. ${beruehrt ? 'Tippen' : 'Klicken'} zum Weitergehen.`; };
const drehen = (x, y) => { laeufer.gier -= x; laeufer.nick = Math.max(-1.5, Math.min(1.5, laeufer.nick - y)); };
const gefangen = () => document.pointerLockElement === renderer.domElement;
let beruehrt = HANDY, schnell = false;
const stufeWechseln = (s = !schnell) => { schnell = s; renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5) * (s ? 0.67 : 1)); renderer.setSize(innerWidth, innerHeight); if (spiegel) spiegel.reflector.resolutionScale = s ? 0.25 : 0.5; };
const finger = new Finger({ drehen, pause: () => spielen(false), ton: () => ton.schalten(), grafik: () => { stufeWechseln(); return !schnell; } });
if (HANDY) stufeWechseln(true);
el('start').addEventListener('pointerdown', e => { beruehrt = e.pointerType !== 'mouse'; });
document.addEventListener('fullscreenchange', () => { if (beruehrt && gesperrt && !document.fullscreenElement) spielen(false); });
document.addEventListener('visibilitychange', () => { if (document.hidden && beruehrt && gesperrt) spielen(false); });
let bereit = false;   // erst nach dem Übersetzen der Grafikprogramme (vorbereiten.js)
// Lässt sich die Maus nicht einfangen, geht es trotzdem los: dann mit gedrückter Maustaste umsehen, Esc = Pause
el('start').addEventListener('click', async () => { if (!bereit) return; if (beruehrt) { spielen(true); try { await document.documentElement.requestFullscreen?.({ navigationUI: 'hide' }); await screen.orientation?.lock?.('landscape'); } catch { /* geht auch ohne Vollbild */ } return; } try { await renderer.domElement.requestPointerLock(); } catch { /* Ersatz unten */ } setTimeout(() => { if (!gefangen()) spielen(true); }, 150); });
document.addEventListener('pointerlockchange', () => spielen(gefangen()));
addEventListener('keydown', e => { if (e.code === 'Escape' && gesperrt && !gefangen()) spielen(false); });
renderer.domElement.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') return; zieht = true; if (gesperrt && !gefangen()) renderer.domElement.requestPointerLock()?.catch?.(() => {}); }); addEventListener('pointerup', () => { zieht = false; });
addEventListener('mousemove', e => { if (!gesperrt || !(gefangen() || zieht)) return; drehen(e.movementX * 0.0021, e.movementY * 0.0021); });
addEventListener('resize', () => { renderer.setSize(innerWidth, innerHeight); kamera.aspect = innerWidth / innerHeight; kamera.fov = innerWidth < innerHeight ? 84 : 66; kamera.updateProjectionMatrix(); });

const an = (...c) => c.some(k => tasten.has(k)) ? 1 : 0;
let letzte = performance.now(), bilder = 0, seit = letzte, bps = 0;
function bild(jetzt) {
  const dt = Math.min(0.1, Math.max(0, (jetzt - letzte) / 1000)); letzte = jetzt;
  if (gesperrt) laeufer.schritt(dt, { vor: an('KeyW', 'ArrowUp') - an('KeyS', 'ArrowDown') + finger.vor, seite: an('KeyD', 'ArrowRight') - an('KeyA', 'ArrowLeft') + finger.seite, rennen: an('ShiftLeft', 'ShiftRight') || finger.rennen, ducken: an('KeyC') || finger.ducken, springen: an('Space') || finger.springen });
  const g = laeufer.weg * Math.PI / 0.75;
  kamera.position.set(laeufer.x + Math.cos(laeufer.gier) * Math.sin(g) * 0.012, laeufer.y + laeufer.auge + Math.abs(Math.cos(g)) * 0.022 - 0.022, laeufer.z - Math.sin(laeufer.gier) * Math.sin(g) * 0.012);
  kamera.rotation.set(laeufer.nick, laeufer.gier, 0);
  ampeln(jetzt / 1000); ton.bild(dt, laeufer, ampelA); dunstStellen(kamera); rundumWaehlen(laeufer.x, laeufer.z); for (const d of dampf) d.visible = Math.hypot(d.ort.x - laeufer.x, d.ort.z - laeufer.z) < 110; pipeline.render();
  if (++bilder && jetzt - seit > 500) { bps = bilder * 1000 / (jetzt - seit); bilder = 0; seit = jetzt; el('info').style.display = messwerte ? 'block' : 'none'; if (messwerte) el('info').textContent = `${bps.toFixed(0)} Bilder/s   x ${laeufer.x.toFixed(1)}  z ${laeufer.z.toFixed(1)}  Höhe ${laeufer.y.toFixed(2)}   ${laeufer.beruehrt}`; }
}
// Erst alle Grafikprogramme übersetzen und zwei Bilder fertig rechnen lassen, dann freigeben
await vorbereiten(renderer, szene, () => bild(performance.now()), (n, von) => { el('meldung').textContent = `Die Straße wird aufgebaut … ${n} von ${von}`; });
// Rundum-Bild für die Spiegelungen in Glas, Lack und Chrom: einmal ohne Regen und Dampf aufnehmen
const rundumBild = () => { ampeln(0); rundumAufnehmen(renderer, szene, [regen, spritzer, ...dampf].filter(Boolean)); }; rundumBild();
for (let i = 0; i < 2; i++) { renderer._nodes.nodeFrame.update(); bild(performance.now()); await renderer.backend.device?.queue.onSubmittedWorkDone(); }
renderer.setAnimationLoop(bild); bereit = true;
el('meldung').textContent = HANDY ? 'Tippen zum Losgehen' : 'Klicken zum Losgehen';

// Zum Prüfen (werkzeug/schau.js, werkzeug/bildprobe.js)
window.MH = { rauStaerke, rundumBild, ton, spritzer, schilder, staerke, indirekt, ausgleich, naesse, regen, dampf, spiegel, pipeline, ampel: v => { ampelFest = v; }, belichtung: v => { renderer.toneMappingExposure = v; }, finger, stufeWechseln, bild, laeufer, kamera, szene, renderer, materialien, tasten, ohneMenue: () => el('start').classList.add('aus'), spielen,
  sicht: (x, z, gier = 0, nick = 0) => { Object.assign(laeufer, { x, z, gier, nick, vx: 0, vz: 0, vy: 0 }); laeufer.y = bodenhoehe(x, z); },
  stand: () => ({ bps: +bps.toFixed(1), dreiecke, bauzeit: Math.round(bauzeit), webgpu: !!renderer.backend.isWebGPUBackend, x: laeufer.x, y: laeufer.y, z: laeufer.z, aufrufe: renderer.info.render.drawCalls }) };
