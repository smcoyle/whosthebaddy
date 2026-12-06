// ============================================================================
//  YOU'RE THE BADDY!  —  main game: scene, input, camera, the case, cutscenes
// ============================================================================
import * as THREE from 'three';
import { PEOPLE, NOAH, LORENA, CRIMES, DIFFICULTIES, LOCATIONS, DUDS, SHIRT_COL } from './data.js';
import { generateCase, clueLines, knowledgeOf, filterBy, pick, shuffle } from './logic.js';
import { Person, Dog, Wolf, M } from './characters.js';
import { Room } from './room.js';
import { Playground } from './playground.js';
import { Bathroom } from './bathroom.js';
import { CarScene } from './carscene.js';
import { Dialogue, shout, flash, speedLines } from './dialogue.js';
import * as UI from './ui.js';
import { ensureAudio, unlockSpeech, sfx, music, rain, vo, speak, hasCustom, state as audioState, setSound, setMusic } from './audio.js';

const $ = id => document.getElementById(id);
const wait = ms => new Promise(r => setTimeout(r, ms));
const params = new URLSearchParams(location.search);

// ======================================================= renderer / scene
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
$('stage').appendChild(renderer.domElement);
const IS_TOUCH = matchMedia('(pointer: coarse)').matches;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x1d1a2a);
const camera = new THREE.PerspectiveCamera(40, innerWidth / innerHeight, 0.1, 200);
const hemi = new THREE.HemisphereLight(0xfff4e0, 0x8a7a6a, 1.45);
scene.add(hemi);
const sun = new THREE.DirectionalLight(0xfff0d8, 2.1);
sun.position.set(-6, 16, 9);
sun.castShadow = true;
sun.shadow.mapSize.set(IS_TOUCH ? 1024 : 2048, IS_TOUCH ? 1024 : 2048);
Object.assign(sun.shadow.camera, { left: -15, right: 15, top: 12, bottom: -12, near: 1, far: 50 });
sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.02;
scene.add(sun, sun.target);
const fill = new THREE.DirectionalLight(0xcfe0ff, 0.5); fill.position.set(8, 6, 10); scene.add(fill);

// ======================================================= locations
const LOC_CLASSES = { classroom: Room, playground: Playground, bathroom: Bathroom };
const locCache = {};
let room = null;
function useLocation(id) {
  if (!LOC_CLASSES[id]) id = 'classroom';
  for (const k in locCache) locCache[k].setActive(false);
  room = locCache[id] || (locCache[id] = new LOC_CLASSES[id](scene));
  room.setActive(true);
  return room;
}
function applyLighting(L) {
  scene.background = new THREE.Color(L.bg);
  hemi.color.set(L.sky); hemi.groundColor.set(L.ground); hemi.intensity = L.hemi;
  sun.color.set(L.sun); sun.intensity = L.sunI; fill.intensity = L.fill;
  renderer.toneMappingExposure = L.exposure;
  scene.fog = L.fog ? new THREE.Fog(L.bg, L.fog[0], L.fog[1]) : null;
}
useLocation('classroom');
const carScene = new CarScene();
let activeScene = scene, activeCam = camera;

const dlg = new Dialogue();

// fade-to-black overlay
const fadeEl = document.createElement('div');
fadeEl.style.cssText = 'position:fixed;inset:0;background:#000;opacity:0;pointer-events:none;z-index:44;transition:opacity .6s';
document.body.appendChild(fadeEl);
const fade = (to, ms = 600) => { fadeEl.style.transition = `opacity ${ms}ms`; fadeEl.style.opacity = to; return wait(ms); };

// ======================================================= people
let suspects = [];          // Person[]
const byId = {};
const noah = new Person(NOAH, { shoes: 'red' });
scene.add(noah.root);
const lorena = new Person(LORENA, { shoes: 'white' });
lorena.root.visible = false; scene.add(lorena.root);
let wolf = null;

function buildSuspects(cast, layers, weather) {
  for (const p of suspects) { scene.remove(p.root); p.dispose(); }
  for (const k of Object.keys(byId)) delete byId[k];
  suspects = cast.map(def => {
    const p = def.species === 'dog' ? new Dog(def, layers[def.id]) : new Person(def, layers[def.id]);
    p.idleT = 2 + Math.random() * 6;
    p.setWeather(weather);
    scene.add(p.root);
    byId[def.id] = p;
    return p;
  });
  byId.noah = noah; byId.lorena = lorena;
  placeCast();
}
// stand everyone somewhere sensible. Companions (Monte, the Judiths) stay side by side.
function placeCast() {
  const taken = [];
  const [nx, nz] = room.noahStart;
  const set = (p, x, z) => {
    p.setPos(x, z); p.home = new THREE.Vector3(x, 0, z); taken.push([x, z, p.def.id]);
    p.faceYaw(Math.atan2(nx - x, nz - z) + (Math.random() - 0.5) * 1.2, true);
  };
  const fixed = p => room.id === 'classroom' && p.def.home && !p.def.companion;
  const order = [...suspects.filter(fixed), ...suspects.filter(p => !fixed(p) && !p.def.companion), ...suspects.filter(p => p.def.companion)];
  for (const p of order) {
    const d = p.def;
    if (fixed(p)) { set(p, d.home[0], d.home[1]); continue; }
    const buddy = d.companion && byId[d.companion];
    let spot = null;
    for (let i = 0; i < 600 && !spot; i++) {
      const near = buddy && i < 300;
      let x, z;
      if (near) { const a = Math.random() * Math.PI * 2; x = buddy.home.x + Math.cos(a) * 0.95; z = buddy.home.z + Math.sin(a) * 0.95; }
      else { x = THREE.MathUtils.randFloat(room.bounds.minX + 0.8, room.bounds.maxX - 0.8); z = THREE.MathUtils.randFloat(room.bounds.minZ + 0.8, room.bounds.maxZ - 0.8); }
      const gap = i < 450 ? 1.2 : 0.8;
      if (!room.isFree(x, z, 0.4)) continue;
      if (Math.hypot(x - nx, z - nz) < 1.6) continue;
      if (!taken.every(t => (near && t[2] === d.companion) || Math.hypot(t[0] - x, t[1] - z) > gap)) continue;
      if (!room.hotspots.every(h => Math.hypot(h.x - x, h.z - z) > 1.2)) continue;
      if (!room.blocks.every(b => Math.hypot(b.x - x, b.z - z) > b.r + 0.35)) continue;
      spot = [x, z];
    }
    spot ||= [THREE.MathUtils.randFloat(-6, 6), THREE.MathUtils.randFloat(-4, 4)];
    set(p, spot[0], spot[1]);
  }
}

const colorOf = def => '#' + new THREE.Color(SHIRT_COL[def.shirt] ?? 0x3f8cff).multiplyScalar(def.shirt === 'white' || def.shirt === 'yellow' ? 0.65 : 0.9).getHexString();
const spk = who => {
  if (!who) return null;
  const def = who.def || who;
  if (def.id === 'noah') return { name: 'Detective Noah', color: '#c9481f', blip: def.blip, person: noah };
  return { name: def.name, color: colorOf(def), blip: def.blip, person: byId[def.id] };
};
const say = (who, text, opts) => dlg.say(spk(who), text, opts);
dlg.onSpeakerChange = (speaker, typing) => {
  for (const p of [...suspects, noah, lorena]) {
    const me = speaker?.person === p;
    if (me && typing && !p.talking && p.def.species === 'dog') sfx.bark();
    p.talking = me && typing;
    if (p.def.pinch && (p.pose === 'pinch' || p.pose === p.basePose)) p.setPose(me ? 'pinch' : p.basePose);
  }
  document.body.classList.toggle('talking', !!speaker || dlg.active);
};

// ======================================================= game state
let G = null;
let titleMode = true;

function newCase(diff) {
  useLocation(params.get('loc') || pick(LOCATIONS).id);
  const weather = room.id === 'playground' ? (params.get('weather') || pick(['rain', 'snow'])) : null;
  room.setWeather(weather);
  applyLighting(room.lighting);
  const judiths = params.has('judiths') || Math.random() < 0.2;          // the Judiths only show up 1 game in 5
  const cast = PEOPLE.filter(p => !p.rare || judiths);
  const force = params.get('baddy') || (judiths && Math.random() < 0.35 ? pick(['judith', 'ditto']) : null);
  const c = generateCase(diff.clues, cast, { noHat: weather === 'snow', force });
  const picked = diff.id === 'master' ? CRIMES.slice() : [pick(CRIMES)];
  const crimes = picked.map(cr => ({ ...cr, ...(cr.at?.[room.id] || {}) }));
  const totalActions = diff.clues + diff.slack;
  G = {
    diff, ...c, crimes, revealed: 0, strikes: 3, actionsLeft: totalActions, totalActions,
    startMin: 17 * 60 - totalActions * 30, wrong: new Set(), flipped: new Set(),
    autoFlip: diff.autoFlip, pondersLeft: diff.ponders, sketchK: null, pondering: false,
    busy: false, over: false, modal: null, searches: 0, talkIdx: {}, saidOnce: new Set(),
    lorenaT: 45 + Math.random() * 20, startTime: performance.now(),
    cast, weather, judiths, noHat: weather === 'snow', locId: room.id,
  };
  room.hotspots.forEach(h => { h.used = false; room.setHotspot(h, false); });
  for (let i = 0; i < 3; i++) activateHotspot();
  buildSuspects(cast, c.layers, weather);
  G.portraits = UI.makePortraits(cast, c.layers, weather);
  room.setCrimes(crimes.map(x => x.id));
  noah.setPos(...room.noahStart); noah.faceYaw(Math.PI, true); noah.setPose('detective');
  noah.basePose = 'detective';
  noah.setWeather(weather); lorena.setWeather(weather);
  lorena.root.visible = false;
  if (wolf) { scene.remove(wolf.root); wolf = null; }
  UI.clearBubbles();
  refreshHUD();
  refreshFlipMarkers();
  window.__G = G;
}
function activateHotspot() {
  let pool = room.hotspots.filter(h => !h.active && !h.used);
  if (!pool.length) { room.hotspots.forEach(h => h.used = false); pool = room.hotspots.filter(h => !h.active); }
  // prefer spots away from Noah
  pool.sort((a, b) => Math.hypot(b.x - noah.pos.x, b.z - noah.pos.z) - Math.hypot(a.x - noah.pos.x, a.z - noah.pos.z));
  const h = pick(pool.slice(0, Math.max(3, Math.ceil(pool.length / 2))));
  if (h) room.setHotspot(h, true);
}
function clockText() {
  const m = G.startMin + (G.totalActions - G.actionsLeft) * 30;
  const h = Math.floor(m / 60), mm = m % 60;
  return `${((h + 11) % 12) + 1}:${String(mm).padStart(2, '0')}`;
}
function refreshHUD() {
  UI.setClock(clockText(), G.actionsLeft <= 2);
  $('clockSub').textContent = `pickup at 5:00 · ${G.actionsLeft} turn${G.actionsLeft === 1 ? '' : 's'} left`;
  UI.setStrikes(G.strikes);
  UI.setClueCount(G.revealed, G.clues.length);
}
function refreshFlipMarkers() {
  UI.clearBubbles(b => b.kind === 'x');
  if (!G || G.over) return;
  const f = UI.flippedSet(G);
  for (const p of suspects) if (f.has(p.def.id)) { const b = UI.bubble(p, G.wrong.has(p.def.id) ? '✕ not the baddy' : '✕', 'x', 0); b.kind = 'x'; }
}

// ======================================================= camera
const cam = { pos: new THREE.Vector3(0, 14, 14), look: new THREE.Vector3(0, 0, 0), mode: 'follow', speed: 3, orbit: null };
const portraitK = () => camera.aspect < 1 ? Math.min(1.9, Math.pow(1 / camera.aspect, 0.75)) : camera.aspect < 1.3 ? 1.15 : 1;
function followTarget() {
  const k = portraitK();
  const nx = THREE.MathUtils.clamp(noah.pos.x, -9, 9), nz = noah.pos.z;
  const lx = nx * (camera.aspect < 1 ? 0.75 : 0.32), lz = nz * 0.22 - 0.4;
  cam.pos.set(lx, 13.2 * k, lz + 12.6 * k);
  cam.look.set(lx, 0, lz);
}
function shot(pos, look, speed = 3) { cam.mode = 'cine'; cam.orbit = null; cam.pos.copy(pos); cam.look.copy(look); cam.speed = speed; }
function focusOn(p, { from = null, dist = null, speed = 3, side = 0.5, height = 0.25 } = {}) {
  const head = p.headWorld(new THREE.Vector3());
  let dir;
  if (from) dir = new THREE.Vector3(from.x - p.pos.x, 0, from.z - p.pos.z);
  else dir = new THREE.Vector3(Math.sin(p.root.rotation.y), 0, Math.cos(p.root.rotation.y));
  if (dir.lengthSq() < 0.01) dir.set(0, 0, 1);
  dir.normalize();
  const sideV = new THREE.Vector3(dir.z, 0, -dir.x);
  const d = dist ?? (p.def.age === 'kid' || p.def.id === 'noah' ? 2.4 : 2.9);
  const pos = head.clone().addScaledVector(dir, d).addScaledVector(sideV, side).add(new THREE.Vector3(0, height + 0.2, 0));
  shot(pos, head.clone().add(new THREE.Vector3(0, -0.12, 0)), speed);
}
function backToFollow() { cam.mode = 'follow'; cam.speed = 3; cam.orbit = null; }
function updateCamera(dt) {
  if (titleMode && cam.mode === 'title') {
    const t = performance.now() / 1000 * 0.08;
    const k = portraitK();
    cam.pos.set(Math.sin(t) * 9 * k, 9 * k, 9 + Math.cos(t) * 5 * k);
    cam.look.set(0, 0.5, -1);
  } else if (cam.mode === 'follow') followTarget();
  else if (cam.orbit) {
    // sway around the subject, always from the open (camera) side of the room so we never end up inside a wall
    const o = cam.orbit; o.t = (o.t || 0) + dt * o.speed;
    const a = (o.base || 0) + Math.sin(o.t) * 0.6;
    cam.pos.set(THREE.MathUtils.clamp(o.c.x + Math.sin(a) * o.r, -9, 9), o.c.y + o.h, Math.min(o.c.z + Math.cos(a) * o.r, 9.5));
    cam.look.copy(o.c);
  }
  if (cam.mode === 'cine' && room.frontWall.children.length) {   // never put the camera behind the (cutscene-only) front wall
    cam.pos.z = Math.min(cam.pos.z, cam.pos.y > 4.3 ? 12 : 7.85);
    cam.pos.x = THREE.MathUtils.clamp(cam.pos.x, -9.6, 9.6);
  }
  const k = 1 - Math.exp(-dt * cam.speed);
  camera.position.lerp(cam.pos, k);
  camLook.lerp(cam.look, k);
  camera.lookAt(camLook);
}
const camLook = new THREE.Vector3();
followTarget(); camera.position.copy(cam.pos); camLook.copy(cam.look);

// during close-ups, anybody standing between the camera and the subject steps out of the way (invisibly)
const _seg = new THREE.Line3(), _cp = new THREE.Vector3(), _pc = new THREE.Vector3();
function updateOccluders() {
  const cine = cam.mode === 'cine' && !cam.orbit;
  _seg.set(camera.position, camLook);
  const len = _seg.distance();
  for (const p of [...suspects, noah]) {
    if (p === byId.levi && wolf) continue;
    let hide = false;
    if (cine && (p !== noah || p.pos.distanceTo(camera.position) < 1.0)) {
      _pc.copy(p.pos).setY(Math.min(1.1, camLook.y));
      const t = _seg.closestPointToPointParameter(_pc, true);
      _seg.at(t, _cp);
      hide = t > 0.02 && t * len < len - 0.9 && _cp.distanceTo(_pc) < 0.6;
    }
    if (hide && p.root.visible) { p.root.visible = false; p.cineHidden = true; }
    else if (!hide && p.cineHidden) { p.root.visible = true; p.cineHidden = false; }
  }
}

// ======================================================= particles
const particles = [];
function burst(pos, { n = 14, color = 0x9a7a55, size = 0.06, speed = 2.5, up = 2.5, life = 0.9, grav = 9 } = {}) {
  const geo = new THREE.SphereGeometry(1, 6, 4), mat = M(color, { roughness: 1 });
  for (let i = 0; i < n; i++) {
    const m = new THREE.Mesh(geo, mat);
    m.scale.setScalar(size * (0.6 + Math.random() * 0.8));
    m.position.copy(pos);
    const a = Math.random() * Math.PI * 2;
    particles.push({ m, v: new THREE.Vector3(Math.cos(a) * speed * Math.random(), up * (0.5 + Math.random()), Math.sin(a) * speed * Math.random()), life, max: life, grav });
    scene.add(m);
  }
}
function updateParticles(dt) {
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.life -= dt;
    p.v.y -= p.grav * dt; p.m.position.addScaledVector(p.v, dt);
    if (p.m.position.y < 0.02) { p.m.position.y = 0.02; p.v.multiplyScalar(0.5); p.v.y = 0; }
    if (p.life <= 0) { scene.remove(p.m); particles.splice(i, 1); }
  }
}

// ======================================================= input
const keys = new Set();
let walkTarget = null, pendingAction = null;
addEventListener('keydown', e => {
  const k = e.key.toLowerCase();
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
  ensureAudio(); unlockSpeech();
  if (k === 'escape') { if (G?.modal) closeModal(G.modal); else if (UI.cardOpen()) UI.hideCard(); else if (G && !G.busy && !titleMode) openModal('menu'); return; }
  if (dlg.active && (k === ' ' || k === 'enter' || k === 'e')) { dlg.advance(); return; }
  keys.add(k);
  if (!canPlay()) return;
  if (k === 'e' || k === ' ' || k === 'enter') interact();
  if (k === 'f') openModal('caseFile');
  if (k === 'c') openModal('culprit');
});
addEventListener('keyup', e => keys.delete(e.key.toLowerCase()));
addEventListener('blur', () => keys.clear());

const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
const floorPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
renderer.domElement.addEventListener('pointerdown', e => {
  ensureAudio(); unlockSpeech();
  if (dlg.active) { dlg.advance(); return; }
  if (!canPlay()) return;
  if (UI.cardOpen()) { UI.hideCard(); return; }
  ndc.set(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
  ray.setFromCamera(ndc, camera);
  const hits = ray.intersectObjects(suspects.map(p => p.root), true);
  if (hits.length) { const p = hits[0].object.userData.person; if (p) { openCard(p); return; } }
  const pt = new THREE.Vector3();
  if (ray.ray.intersectPlane(floorPlane, pt)) {
    const h = room.hotspots.find(h => h.active && Math.hypot(h.x - pt.x, h.z - pt.z) < 1.1);
    if (h) { walkTarget = new THREE.Vector3(h.x, 0, h.z); pendingAction = { type: 'search', h }; }
    else { walkTarget = pt; pendingAction = null; }
    // tap marker
    burst(pt.clone().setY(0.05), { n: 6, color: 0xffd23a, size: 0.04, speed: 1, up: 1.2, life: 0.4 });
  }
});
const canPlay = () => G && !titleMode && !G.busy && !G.over && !G.modal && !dlg.active;

// ======================================================= modals & card
function openModal(id) {
  if (!G) return;
  UI.hideCard();
  G.modal = id; walkTarget = null; keys.clear();
  if (id === 'caseFile') renderCase();
  if (id === 'culprit') UI.renderCulprit(G);
  $(id).classList.add('show');
  sfx.page();
}
function closeModal(id) {
  $(id).classList.remove('show');
  if (G && G.modal === id) G.modal = null;
  sfx.back();
  refreshFlipMarkers();
}
document.querySelectorAll('[data-close]').forEach(b => b.addEventListener('click', () => closeModal(b.dataset.close)));
document.querySelectorAll('.modal').forEach(m => m.addEventListener('pointerdown', e => { if (e.target === m) closeModal(m.id); }));
$('caseBtn').onclick = () => openModal('caseFile');
$('culpritBtn').onclick = () => openModal('culprit');
$('menuBtn').onclick = () => openModal('menu');
$('autoFlip').onchange = e => { G.autoFlip = e.target.checked; renderCase(); };
$('restartBtn').onclick = () => { closeModal('menu'); startGame(G.diff, true); };
$('titleBtn').onclick = () => { closeModal('menu'); toTitle(); };
function renderCase() {
  UI.renderCaseFile(G, {
    onToggle: id => { G.flipped.has(id) ? G.flipped.delete(id) : G.flipped.add(id); sfx.select(); renderCase(); },
    onOpen: id => { closeModal('caseFile'); openCard(byId[id]); },
  });
}
function openCard(p) {
  if (!p || !suspects.includes(p)) return;
  sfx.select();
  const def = p.def, prof = G.profiles.find(x => x.id === def.id);
  UI.showCard(def, prof, G.portraits[def.id], {
    flipped: G.flipped.has(def.id), wrong: G.wrong.has(def.id),
    onTalk: () => talk(p),
    onAccuse: () => accuse(p),
    onFlip: () => { G.flipped.has(def.id) ? G.flipped.delete(def.id) : G.flipped.add(def.id); refreshFlipMarkers(); },
  });
}
$('ponderBtn').onclick = async () => {
  if (G.pondersLeft <= 0 || G.pondering) return;
  G.pondersLeft--; G.pondering = true;
  G.sketchK = knowledgeOf(G.clues.slice(0, G.revealed));
  if (G.noHat) G.sketchK.hat = false;
  UI.renderCulprit(G);
  await UI.drawSketch(G.sketchK, true);
  G.pondering = false;
  UI.renderCulprit(G);
};

// audio buttons
function refreshAudioButtons() {
  $('musicBtn').classList.toggle('off', !audioState.music);
  $('soundBtn').classList.toggle('off', !audioState.sound);
  $('soundBtn').textContent = audioState.sound ? '🔊' : '🔇';
}
$('musicBtn').onclick = () => { ensureAudio(); setMusic(!audioState.music); refreshAudioButtons(); };
$('soundBtn').onclick = () => { ensureAudio(); setSound(!audioState.sound); refreshAudioButtons(); };
refreshAudioButtons();

// action button that floats over Noah
const actBtn = $('actBtn');
let actTarget = null;
actBtn.addEventListener('pointerdown', e => { e.stopPropagation(); });
actBtn.onclick = () => interact();
function nearestTarget() {
  let best = null, bd = 1.35;
  for (const h of room.hotspots) if (h.active) { const d = Math.hypot(h.x - noah.pos.x, h.z - noah.pos.z); if (d < bd) { bd = d; best = { type: 'search', h }; } }
  if (best) return best;
  bd = 1.7;
  for (const p of suspects) { const d = p.pos.distanceTo(noah.pos); if (d < bd) { bd = d; best = { type: 'talk', p }; } }
  return best;
}
function interact() {
  if (!canPlay()) return;
  const t = nearestTarget();
  if (!t) return;
  if (t.type === 'search') search(t.h); else openCard(t.p);
}
const tmpV = new THREE.Vector3();
function updateActBtn() {
  actTarget = canPlay() && !UI.cardOpen() ? nearestTarget() : null;
  if (!actTarget) { actBtn.classList.add('hidden'); return; }
  actBtn.classList.remove('hidden');
  const label = actTarget.type === 'search' ? `🔍 Search the ${actTarget.h.name}` : `💬 ${actTarget.p.def.name}`;
  if (actBtn.dataset.l !== label) { actBtn.textContent = label + (IS_TOUCH ? '' : '  (E)'); actBtn.dataset.l = label; }
  noah.topWorld(tmpV); tmpV.y += 0.3; tmpV.project(camera);
  actBtn.style.left = ((tmpV.x + 1) / 2 * innerWidth) + 'px';
  actBtn.style.top = ((1 - tmpV.y) / 2 * innerHeight) + 'px';
}

// ======================================================= movement
const noahVel = new THREE.Vector3();
let stepT = 0;
function updateNoah(dt) {
  const dir = new THREE.Vector3();
  if (canPlay() && !UI.cardOpen()) {
    if (keys.has('arrowup') || keys.has('w')) dir.z -= 1;
    if (keys.has('arrowdown') || keys.has('s')) dir.z += 1;
    if (keys.has('arrowleft') || keys.has('a')) dir.x -= 1;
    if (keys.has('arrowright') || keys.has('d')) dir.x += 1;
    if (dir.lengthSq()) { walkTarget = null; pendingAction = null; }
    else if (walkTarget) {
      dir.set(walkTarget.x - noah.pos.x, 0, walkTarget.z - noah.pos.z);
      const stopDist = pendingAction ? 0.75 : 0.1;
      if (dir.length() < stopDist) {
        dir.set(0, 0, 0); walkTarget = null;
        const a = pendingAction; pendingAction = null;
        if (a?.type === 'search' && a.h.active) search(a.h);
      }
    }
  } else if (!noah.path) { walkTarget = null; }
  if (noah.path) { noahVel.set(0, 0, 0); return; }
  const speed = 3.4;
  if (dir.lengthSq() > 0) {
    dir.normalize();
    noahVel.lerp(dir.multiplyScalar(speed), Math.min(1, dt * 12));
    noah.targetYaw = Math.atan2(noahVel.x, noahVel.z);
  } else noahVel.multiplyScalar(Math.pow(0.001, dt));
  const before = noah.pos.clone();
  const o = { x: noah.pos.x + noahVel.x * dt, z: noah.pos.z + noahVel.z * dt };
  // people are solid
  for (const p of suspects) {
    const r = (p.def.age === 'kid' ? 0.32 : 0.42) * (p.def.girth || 1) + 0.28;
    const dx = o.x - p.pos.x, dz = o.z - p.pos.z, d = Math.hypot(dx, dz);
    if (d < r && d > 1e-4) { o.x = p.pos.x + dx / d * r; o.z = p.pos.z + dz / d * r; }
  }
  room.collide(o, 0.3);
  if (room.isExit(o, noahVel) && !G.toldDoor) { G.toldDoor = true; UI.toast(room.exitText); setTimeout(() => G && (G.toldDoor = false), 4000); }
  noah.pos.x = o.x; noah.pos.z = o.z;
  const moved = Math.hypot(noah.pos.x - before.x, noah.pos.z - before.z) / Math.max(dt, 1e-4);
  noah.speed = moved;
  if (moved > 0.5) { stepT -= dt; if (stepT < 0) { stepT = 0.28; sfx.step(); } }
}

// ======================================================= idle life
function updateIdle(dt) {
  if (!G || G.over) return;
  for (const p of suspects) {
    if (p.path || p.pointAt || G.busy) continue;
    p.idleT -= dt;
    const dn = p.pos.distanceTo(noah.pos);
    p.lookTarget = dn < 3.2 ? noah.pos : null;
    // companions (Monte & Aunt Lizzie, the Judiths) never drift apart
    const buddy = p.def.companion && byId[p.def.companion];
    if (buddy && p.pos.distanceTo(buddy.pos) > 1.5) {
      const a = Math.atan2(p.pos.x - buddy.pos.x, p.pos.z - buddy.pos.z);
      const o = { x: buddy.pos.x + Math.sin(a) * 0.95, z: buddy.pos.z + Math.cos(a) * 0.95 };
      room.collide(o, 0.4);
      p.walkTo(o.x, o.z, 2.4).then(() => p.face(buddy.pos.x, buddy.pos.z));
      continue;
    }
    if (p.idleT < 0) {
      p.idleT = 4 + Math.random() * 7;
      if (Math.random() < 0.45 && !p.def.watchNoah) {
        const a = Math.random() * Math.PI * 2, r = buddy ? 0.95 : Math.random() * 0.5;
        const base = buddy ? buddy.pos : p.home;
        const tx = base.x + Math.cos(a) * r, tz = base.z + Math.sin(a) * r;
        if (Math.hypot(tx - noah.pos.x, tz - noah.pos.z) > 1) p.walkTo(tx, tz, 1.1).then(() => p.faceYaw(p.root.rotation.y + (Math.random() - 0.5) * 1.5));
      } else p.faceYaw(p.root.rotation.y + (Math.random() - 0.5) * 1.6);
    }
    if (p.def.id === 'fabiola' && dn < 2.2 && Math.random() < dt * 0.8) { sfx.heart(); UI.bubble(p, '❤️', 'heart', 1600); }
  }
}

// ======================================================= SEARCH
async function search(h) {
  if (!canPlay() || !h.active) return;
  G.busy = true; walkTarget = null;
  noah.face(h.x, h.z);
  noah.setPose('dig'); noah.crouch = 1;
  sfx.dig();
  for (let i = 0; i < 3; i++) { setTimeout(() => burst(new THREE.Vector3(h.x, 0.1, h.z), { n: 10 }), i * 320); }
  await wait(1100);
  noah.crouch = 0; noah.setPose('detective');
  room.setHotspot(h, false); h.used = true;
  G.searches++;
  if (G.revealed >= G.clues.length) {
    await say(NOAH, "Noah already has {o:every clue} he needs! No need to dig any more...");
    await say(NOAH, "Time to check the {b:Case File} and find {r:THE BADDY}.");
    dlg.hide(); activateHotspot(); G.busy = false; return;
  }
  const mustLeave = (G.clues.length - G.revealed) + 1;
  const dud = G.searches > 1 && G.actionsLeft - 1 >= mustLeave && Math.random() < 0.28;
  G.actionsLeft--;
  sfx.tick();
  refreshHUD();
  if (dud) {
    await say(NOAH, pick(["Noah digs through the {o:" + h.name + "}...", "Something's hidden in the {o:" + h.name + "}..."]));
    sfx.dud();
    await say(null, "It's " + pick(DUDS));
  } else {
    const st = G.clues[G.revealed];
    const lines = clueLines(st, h.name);
    await say(NOAH, lines.intro);
    G.revealed++;
    sfx.clue(); flash('#fff8c0', 300);
    refreshHUD();
    UI.toast(`📁 Clue #${G.revealed} added to the Case File!`);
    await say(NOAH, lines.ev);
    await say(NOAH, lines.fact);
    refreshFlipMarkers();
    if (G.revealed === G.clues.length) {
      await say(NOAH, "That's it. I've got {o:every clue}. Only {r:ONE} person matches them all...");
      await say(null, "Check the {b:Case File} 📁 or {y:Candidate Culprit} 🕵️ — then tap the baddy and accuse them!");
    }
  }
  dlg.hide();
  activateHotspot();
  G.busy = false;
  if (G.actionsLeft <= 0) return lose('time');
  if (G.actionsLeft === 2) UI.toast('⏰ Hurry! Pickup time is coming!');
}

// ======================================================= TALK
async function talk(p) {
  if (!G || G.busy || G.over) return;
  G.busy = true; walkTarget = null;
  const def = p.def;
  noah.face(p.pos.x, p.pos.z);
  p.face(noah.pos.x, noah.pos.z);
  p.lookTarget = noah.pos;
  await wait(250);
  focusOn(p, { from: noah.pos });
  const i = G.talkIdx[def.id] ?? Math.floor(Math.random() * def.talk.length);
  G.talkIdx[def.id] = (i + 1) % def.talk.length;
  const line = def.talk[i];
  // a little extra flavour (custom recordings if present, robot voice otherwise)
  if (def.id === 'giuseppe' && !G.saidOnce.has('g')) { G.saidOnce.add('g'); vo('giuseppe', 'Mamma mia!', def.voice); }
  if (def.id === 'david' && /y'all/i.test(line) && !G.saidOnce.has('d')) { G.saidOnce.add('d'); vo('david_yall', "Y'all!", def.voice); }
  if (def.id === 'grandpa' && !G.saidOnce.has('gp')) { G.saidOnce.add('gp'); vo('grandpa', "That's my boy.", def.voice); }
  await say(p, line);
  if (def.id === 'brailyn') await say(NOAH, pick(["...thanks, Brailyn.", "...you're cool, Brailyn.", "...okay. Bye, Brailyn."]));
  if (def.id === 'amy' && /water pistol/.test(line)) { const s = byId.scott; s.wobble = 2.5; await say(s, "It's a {o:water pistol}, Amy. ...{r:Mostly}."); }
  dlg.hide();
  backToFollow();
  G.busy = false;
}

// ======================================================= ACCUSE
async function accuse(p) {
  if (!G || G.busy || G.over || G.wrong.has(p.def.id)) return;
  G.busy = true; walkTarget = null;
  const def = p.def;
  document.body.classList.add('cine');
  // Brailyn can never be the baddy. Noah would never.
  if (def.canBeBaddy === false) {
    noah.face(p.pos.x, p.pos.z); p.face(noah.pos.x, noah.pos.z);
    focusOn(p, { from: noah.pos });
    await say(NOAH, `You're the... wait. {o:Brailyn}?`);
    await say(p, "...hi Noah.");
    await say(NOAH, "No. No way. Brailyn is the {g:nicest, coolest} kid in the whole class...");
    await say(null, "Noah takes it back. {g:Brailyn could never be the baddy.} (No penalty!)");
    G.flipped.add(def.id); refreshFlipMarkers();
    dlg.hide(); backToFollow(); document.body.classList.remove('cine'); G.busy = false;
    return;
  }
  // walk up close
  const d = p.pos.distanceTo(noah.pos);
  if (d > 2.2) {
    const dir = new THREE.Vector3().subVectors(noah.pos, p.pos).setY(0).normalize();
    const tgt = p.pos.clone().addScaledVector(dir, 1.8);
    const o = { x: tgt.x, z: tgt.z }; room.collide(o, 0.3);
    await noah.walkTo(o.x, o.z, 4);
  }
  noah.speed = 0;
  noah.face(p.pos.x, p.pos.z); p.face(noah.pos.x, noah.pos.z);
  music.set('tense');
  // Noah, from behind
  const back = new THREE.Vector3().subVectors(noah.pos, p.pos).setY(0).normalize();
  shot(noah.pos.clone().addScaledVector(back, 2.2).add(new THREE.Vector3(0.8, 1.6, 0)), p.headWorld(new THREE.Vector3()), 4);
  await wait(500);
  noah.setPose('point'); noah.pointAt = p.pos;
  sfx.slam();
  speedLines(true, 'rgba(255,59,48,.35)');
  vo('youre_the_baddy', "You're the baddy!", NOAH.voice);
  await shout("YOU'RE THE BADDY!", { ms: 1500 });
  focusOn(p, { from: noah.pos, dist: 2.0, speed: 6 });
  p.shaking = 1;
  await say(null, "...", { auto: 900 });
  speedLines(false);
  if (G.guilty.includes(def.id)) return win(p);
  // ---- wrong!
  p.shaking = 0;
  await say(p, def.innocent);
  sfx.penalty(); flash('#ff3b30', 500);
  document.body.classList.remove('shake'); void document.body.offsetWidth; document.body.classList.add('shake');
  G.strikes--; G.actionsLeft--; G.wrong.add(def.id);
  refreshHUD(); refreshFlipMarkers();
  noah.setPose('detective'); noah.pointAt = null;
  await say(NOAH, G.strikes > 0
    ? `It wasn't ${def.name}... {r:${G.strikes} wrong guess${G.strikes === 1 ? '' : 'es'} left}. Think, Noah. {o:Think}...`
    : "No... not again...");
  dlg.hide();
  music.set('lofi');
  document.body.classList.remove('cine');
  backToFollow();
  G.busy = false;
  if (G.strikes <= 0) return lose('strikes');
  if (G.actionsLeft <= 0) return lose('time');
}

// ======================================================= WIN
async function win(p) {
  G.over = true;
  const def = p.def;
  p.shaking = 0; p.setPose('shock'); p.forceOpen = true; sfx.gasp();
  await say(p, def.species === 'dog' ? "AWOO-WOO-WOO?!" : "W-W-WHAAAAAAT?!", { auto: 1200 });
  p.forceOpen = false;
  let target = p;
  if (def.id === 'levi') {
    await say(p, "Hehe... you got me, Noah...");
    music.set('none');
    sfx.poof(); flash('#ffffff', 600);
    burst(p.pos.clone().setY(0.6), { n: 40, color: 0xdddddd, size: 0.18, speed: 3, up: 2, life: 1.4, grav: 1 });
    wolf = new Wolf();
    wolf.root.position.copy(p.pos); wolf.root.rotation.y = p.root.rotation.y;
    scene.add(wolf.root);
    p.root.visible = false;
    const lb = new THREE.Group();
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.25, 0.25), M(0xe23b3b)); box.position.y = 0.13; lb.add(box);
    const sand = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.06, 0.18), M(0xf3d9a0)); sand.position.y = 0.28; lb.add(sand);
    const fw = new THREE.Vector3(Math.sin(wolf.root.rotation.y), 0, Math.cos(wolf.root.rotation.y));
    lb.position.copy(p.pos).addScaledVector(fw, 1.0);
    scene.add(lb); G.lunchbox = lb;
    target = { pos: wolf.root.position, headWorld: v => wolf.head.getWorldPosition(v), def: { age: 'kid' }, root: wolf.root };
    focusOn(target, { from: noah.pos, dist: 2.2, side: 2.6, height: 0.6, speed: 4 });
    wolf.mode = 'howl'; sfx.howl();
    await wait(1200);
    vo('levi_wolf', "YEAH I'M THE BADDIE!", { pitch: 0.4, rate: 0.9, g: 'm' });
    await shout("YEAH I'M THE BADDIE!", { color: '#b36bff', ms: 1900 });
    wolf.mode = 'eat';
    const chomp = setInterval(() => { sfx.chomp(); burst(lb.position.clone().setY(0.3), { n: 3, color: 0xf3d9a0, size: 0.04, speed: 1.2, up: 1.5, life: 0.6 }); }, 260);
    G.chomp = chomp;
    await say(null, "Levi turns into a {r:WOLF} and eats his lunch... {o:like a dog}.");
    await say(byId.esther, "Levi. Honey. {r:We talked about this.}");
  } else {
    p.setPose('idle');
    const pair = G.guilty.length > 1;
    await say(p, def.caught);
    if (def.species === 'dog') {
      await say(null, `Monte ${G.crimes.map(c => c.short).join(', AND ')}. {g:...He's still a very good boy.}`);
      if (byId.lizzie) { focusOn(byId.lizzie, { from: noah.pos }); await say(byId.lizzie, "Monte! {r:Bad dog!} ...Okay, good dog. But {r:BAD} dog."); }
    } else await say(p, `Yes! ${pair ? 'We' : 'I'} ${G.crimes.map(c => c.short).join(', AND ')}!`);
    if (def.id === 'lizzie' && byId.monte) { focusOn(byId.monte, { from: noah.pos }); await say(byId.monte, "{g:(Monte licks Aunt Lizzie's face supportively. He would follow her anywhere. Even to jail.)}"); }
    // the Judiths: one is guilty, so the other is too. Ditto.
    for (const id of G.guilty.filter(id => id !== def.id)) {
      const q = byId[id];
      q.setPose('shock'); q.face(noah.pos.x, noah.pos.z);
      focusOn(q, { from: noah.pos });
      await say(q, id === 'ditto' ? "...{o:Ditto}." : "Oh, fine. It was me too. ...{o:Ditto}.");
    }
    if (pair) {
      focusOn(noah, { dist: 2.4, side: -0.3, height: 0.1, speed: 6 });
      await say(NOAH, "Wait... {r:BOTH} of you?!");
      await say(null, "When one Judith is the baddy... {o:the other Judith is too}. {y:DITTO!}");
    }
  }
  // everyone turns and points
  dlg.hide();
  music.set('tense');
  const guiltyP = G.guilty.map(id => byId[id]).filter(Boolean);
  const tp = def.id === 'levi' ? target.pos.clone()
    : guiltyP.reduce((a, q) => a.add(q.pos), new THREE.Vector3()).multiplyScalar(1 / guiltyP.length);
  const chantText = guiltyP.length > 1 ? "You're the baddies!" : "You're the baddy!";
  const crowd = [...suspects.filter(s => !G.guilty.includes(s.def.id) && s.root.visible), noah];
  crowd.forEach((s, i) => setTimeout(() => {
    s.stopWalk(); s.pointAt = tp; s.setPose('point'); s.lookTarget = tp;
    if (s.bulge) s.wobble = 3;
    UI.bubble(s, chantText, 'red', 0);
  }, 120 + i * 110));
  UI.clearBubbles(b => b.kind === 'x');
  cam.mode = 'cine'; cam.speed = 2;
  cam.orbit = { c: tp.clone().setY(1.0), r: 6.0, h: 3.0, t: 0, speed: 0.35,
    base: THREE.MathUtils.clamp(Math.atan2(noah.pos.x - tp.x, noah.pos.z - tp.z), -1.1, 1.1) };
  if (def.id !== 'levi') guiltyP.forEach(q => { q.setPose('shock'); q.shaking = 0.5; q.lookTarget = noah.pos; });
  speedLines(true, 'rgba(255,207,58,.3)');
  if (hasCustom('chant')) vo('chant', '', {});
  else (async () => {
    const vs = [{ pitch: 1.6, rate: 1.2, g: 'm' }, { pitch: 0.8, rate: 1.1, g: 'f' }, { pitch: 1.9, rate: 1.25, g: 'f' }, { pitch: 0.6, rate: 1.1, g: 'm' }];
    for (let i = 0; i < 4 && G.over; i++) await speak(chantText, vs[i], { queue: i > 0 });
  })();
  await wait(5200);
  speedLines(false);
  sfx.fanfare();
  UI.clearBubbles();
  const secs = Math.round((performance.now() - G.startTime) / 1000);
  const names = guiltyP.map(q => q.def.name).join(' & ');
  showResult(`
    <div class="rBox">
      <div class="rBig win">CASE CLOSED!</div>
      <div class="rPortraits">${guiltyP.map(q => `<img class="rPortrait" src="${G.portraits[q.def.id]}">`).join('')}</div>
      <div class="rSub">${names} ${G.crimes.map(c => c.short).join(' + ')}!</div>
      <div class="stampClosed">${guiltyP.length > 1 ? 'BADDIES CAUGHT' : 'BADDY CAUGHT'}</div><br><br>
      <div class="rStats"><span>🔎 ${G.revealed}/${G.clues.length} clues</span><span>❌ ${3 - G.strikes} wrong guesses</span><span>⏱️ ${Math.floor(secs / 60)}m ${secs % 60}s</span><span>${G.diff.emoji} ${G.diff.label}</span></div>
      <div class="rBtns"><button class="btn gold" id="rAgain">🔁 New case</button><button class="btn blue" id="rTitle">🏠 Change difficulty</button></div>
    </div>`);
  vo('case_closed', 'Case closed!', NOAH.voice, { queue: true });
  music.set('lofi');
}

// ======================================================= LOSE
async function lose(reason) {
  if (G.over) return;
  G.over = true; G.busy = true;
  document.body.classList.add('cine');
  if (reason === 'time') {
    sfx.clock();
    await say(null, "{o:5:00 PM}. Pickup time...");
    await say(null, "Noah has to go home. The baddy... {r:got away}.");
  } else {
    await say(null, "Three wrong guesses. The real baddy is still out there...");
  }
  dlg.hide();
  music.set('none');
  await fade(1, 1400);
  UI.clearBubbles();
  activeScene = carScene.scene; activeCam = carScene.camera;
  carScene.start();
  music.set('sad'); rain(true);
  sfx.thunder();
  await fade(0, 1600);
  await wait(4200);
  renderer.domElement.style.filter = 'grayscale(1) brightness(0.8) contrast(1.05)';
  await wait(2600);
  const gdefs = G.guilty.map(id => byId[id].def);
  showResult(`
    <div class="rBox">
      <div class="rBig lose">GAME OVER</div>
      <div class="rSub" style="font-family:Bangers;font-size:42px;letter-spacing:2px;color:#ff6a60">— ${gdefs.length > 1 ? 'BADDIES WIN' : 'BADDY WINS'} —</div>
      <div class="rSub" style="font-size:18px">${gdefs.length > 1 ? 'The baddies were...' : 'The baddy was...'}</div>
      <div class="rPortraits">${gdefs.map(d => `<img class="rPortrait" src="${G.portraits[d.id]}" style="filter:none">`).join('')}</div>
      <div class="rSub">${gdefs.map(d => d.name).join(' & ')}!${gdefs.length > 1 ? ' (Ditto.)' : ''}</div>
      <div class="rBtns"><button class="btn gold" id="rAgain">🔁 Try another case</button><button class="btn blue" id="rTitle">🏠 Change difficulty</button></div>
    </div>`);
  vo('game_over', 'Game over. Baddy wins.', { pitch: 0.7, rate: 0.85, g: 'm' });
}

function showResult(html) {
  const r = $('result');
  r.innerHTML = html; r.classList.add('show');
  $('rAgain').onclick = () => { sfx.select(); startGame(G.diff, true); };
  $('rTitle').onclick = () => { sfx.select(); toTitle(); };
}
function cleanupScene() {
  $('result').classList.remove('show');
  renderer.domElement.style.filter = '';
  activeScene = scene; activeCam = camera;
  rain(false);
  speedLines(false);
  dlg.hide();
  if (G?.chomp) clearInterval(G.chomp);
  if (G?.lunchbox) scene.remove(G.lunchbox);
  if ('speechSynthesis' in window) speechSynthesis.cancel();
  document.body.classList.remove('cine', 'talking');
  noah.pointAt = null;
}

// ======================================================= LORENA drops by
async function lorenaVisit() {
  G.busy = true; walkTarget = null;
  const [s0, d0, in0] = room.lorenaPath;
  lorena.root.visible = true; lorena.setPos(s0[0], s0[1]); lorena.face(d0[0], d0[1], true);
  await lorena.walkTo(d0[0], d0[1], 2.6);
  sfx.door();
  await lorena.walkTo(in0[0], in0[1], 2.6);
  lorena.face(noah.pos.x, noah.pos.z); lorena.lookTarget = noah.pos;
  noah.face(lorena.pos.x, lorena.pos.z);
  focusOn(lorena, { from: noah.pos, dist: 3.2 });
  lorena.setPose('wave');
  vo('lorena', 'Noah, are you being good?', LORENA.voice);
  await say(LORENA, "Noah, are you being {g:good}?");
  lorena.setPose('idle');
  const first = !G.saidOnce.has('lorena'); G.saidOnce.add('lorena');
  if (first) vo('noah_yes', 'Yes, Mrs. Lorena.', NOAH.voice);
  await say(NOAH, first ? "...Yes, Mrs. Lorena." : pick(["...Yes, Mrs. Lorena.", "I'm being a {o:detective}, Mrs. Lorena.", "...Define {o:good}, Mrs. Lorena.", "...Mostly, Mrs. Lorena."]));
  await say(LORENA, pick(["Okay! Keep it up, sweetie!", "Good boy! I'll check on you later!", "Love that energy! Bye, Noah!"]));
  dlg.hide(); backToFollow();
  G.busy = false;
  G.lorenaT = 70 + Math.random() * 50;
  await lorena.walkTo(d0[0], d0[1], 2.8);
  await lorena.walkTo(s0[0], s0[1], 2.8);
  lorena.root.visible = false;
}

// ======================================================= INTRO cutscene
let skipping = false, skipRes = null;
const skipP = () => new Promise(r => { skipRes = r; });
$('skipBtn').onclick = e => { e.stopPropagation(); skipping = true; skipRes?.(); dlg.hide(); };
async function S(p) {
  if (skipping) throw 'skip';
  await Promise.race([p, skipP()]);
  if (skipping) throw 'skip';
}
let stampGen = 0;
async function typeStamp(text) {
  const el = $('stamp'); el.textContent = '';
  const gen = ++stampGen;
  for (const ch of text) { if (skipping || gen !== stampGen) return; el.textContent += ch; if (ch.trim()) sfx.type(); await wait(ch === '\n' ? 250 : 45); }
}
async function intro() {
  skipping = false;
  G.busy = true;
  document.body.classList.add('cine');
  $('skipBtn').classList.remove('hidden');
  $('hud').classList.add('hidden');
  const crimes = G.crimes;
  const reporter = byId[crimes[0].reporter];
  try {
    await fade(1, 10);
    music.set('tense');
    const d = new Date();
    const date = d.toLocaleDateString('en-US', { month: 'long', day: 'numeric' });
    await S(typeStamp(`${date}, ${clockText()} PM\nSunshine Daycare\n${room.label}${G.weather ? (G.weather === 'rain' ? ' — raining' : ' — snowing') : ''}`));
    await S(wait(1100));
    $('stamp').textContent = '';
    shot(new THREE.Vector3(-9, 6, 9), new THREE.Vector3(-2, 1, -2), 50);
    updateCamera(1);
    await S(fade(0, 900));
    shot(new THREE.Vector3(7, 5, 8), new THREE.Vector3(1, 1, -1), 0.35);
    await S(wait(1600));
    focusOn(reporter, { dist: 3.2, speed: 2.5 });
    reporter.faceYaw(Math.atan2(camera.position.x - reporter.pos.x, camera.position.z - reporter.pos.z));
    for (const line of crimes[0].report) await S(say(reporter, line));
    for (const c of crimes) {
      sfx.slam();
      await S(shout(c.title, { color: '#ffcf3a', ms: 2000, sub: crimes.length > 1 ? `CRIME #${crimes.indexOf(c) + 1}` : 'A DAYCARE MYSTERY' }));
    }
    if (crimes.length > 1) {
      focusOn(byId.fabiola, { dist: 3.0 });
      byId.fabiola.faceYaw(Math.atan2(camera.position.x - byId.fabiola.pos.x, camera.position.z - byId.fabiola.pos.z));
      const triple = {
        classroom: "And the snacks are {r:GONE}, and naptime was {r:CHAOS}, and my keys are {r:BURIED}! ¡Ay, Dios mío!",
        playground: "And the picnic is {r:GONE}, and the playground is {r:CHAOS}, and my keys are {r:BURIED}! ¡Ay, Dios mío!",
        bathroom: "And there are snacks in a {r:STALL}, and toilet paper {r:EVERYWHERE}, and my keys are in the {r:POTTY}! ¡Ay, Dios mío!",
      }[room.id];
      await S(say(byId.fabiola, triple));
    }
    focusOn(byId.jackie, { dist: 3.2 });
    await S(say(byId.jackie, room.id === 'bathroom' ? "Great. A crime. In the {o:bathroom}. Somebody please find the baddy so I can go home."
      : G.weather === 'rain' ? "Great. Just great. A crime. In the {b:rain}. Somebody please find the baddy so I can go {o:home}."
      : G.weather === 'snow' ? "Great. Just great. A crime. In the {b:snow}. My toes are frozen. Somebody please find the baddy."
      : "Great. Just great. Somebody please find the baddy so I can go {o:home}."));
    if (G.judiths && byId.judith) {
      focusOn(byId.judith, { dist: 3.0 });
      await S(say(byId.judith, "How exciting. A {g:mystery}. Like a mutant worm screen, but with toddlers."));
      await S(say(byId.ditto, "Ditto."));
      await S(say(null, "{g:The Judiths} are here today! (They only show up sometimes...)"));
    }
    // HOLD IT!
    noah.faceYaw(0.35, true);
    focusOn(noah, { dist: 2.6, side: -0.3, height: 0.1, speed: 6 });
    noah.setPose('point');
    vo('hold_it', 'Hold it!', NOAH.voice);
    await S(shout('HOLD IT!', { ms: 1300 }));
    noah.setPose('detective');
    await S(say(NOAH, "Detective Noah. {o:On the case}."));
    vo('i_dig_4_clues', 'Because I dig for clues.', NOAH.voice);
    await S(say(NOAH, "Because I {y:DIG 4 CLUES}."));
    shot(new THREE.Vector3(0, 7, 9), new THREE.Vector3(0, 0.8, -1), 1.2);
    await S(say(NOAH, "One of you... is {r:THE BADDY}..."));
    await S(say(null, "Search the {y:✨ sparkly spots} for clues. Every clue tells you something true about {r:the baddy}."));
    if (G.weather === 'snow') await S(say(null, "It's {b:snowing}! ❄️ Everyone's wearing beanies... so {o:hats don't count as clues} today."));
    if (G.weather === 'rain') await S(say(null, "It's {b:pouring}! 🌧️ Everyone grabbed a see-through umbrella. Look underneath for hair and hats!"));
    await S(say(null, "Check the {b:📁 Case File} and the {y:🕵️ Candidate Culprit} page. When you know who did it, tap them and shout {r:YOU'RE THE BADDY!}"));
    await S(say(null, `Find the baddy before {o:pickup at 5:00}... and don't guess wrong {r:3 times}! You need {y:${G.clues.length} clues}.`));
  } catch (e) { if (e !== 'skip') console.error(e); }
  skipping = false;
  stampGen++;
  $('stamp').textContent = '';
  dlg.hide();
  $('shout').classList.remove('show');
  noah.setPose('detective');
  fade(0, 300);
  $('skipBtn').classList.add('hidden');
  $('hud').classList.remove('hidden');
  document.body.classList.remove('cine');
  backToFollow();
  music.set('lofi');
  G.busy = false;
}

// ======================================================= title / start
function buildTitle() {
  $('diffs').innerHTML = DIFFICULTIES.map((d, i) => `
    <button class="diff" data-i="${i}">
      <div class="de">${d.emoji}</div><div class="dn">${d.label}</div>
      <div class="dd">${d.clues} clues to find the baddy<br>${d.ponders} crayon ponders${d.id === 'master' ? '<br>⚠️ TRIPLE CRIME' : ''}</div>
    </button>`).join('');
  $('diffs').querySelectorAll('.diff').forEach(b => b.onclick = () => {
    ensureAudio(); unlockSpeech(); sfx.select();
    startGame(DIFFICULTIES[+b.dataset.i]);
  });
}
function toTitle() {
  cleanupScene();
  titleMode = true;
  if (G) G.over = true;
  cam.mode = 'title';
  $('title').style.display = '';
  $('hud').classList.add('hidden');
  music.set('lofi');
}
async function startGame(diff, skipIntro = false) {
  cleanupScene();
  $('loading').style.display = 'flex'; $('loading').textContent = 'Building the case…';
  await wait(30);
  newCase(diff);
  rain(G.weather === 'rain');
  $('loading').style.display = 'none';
  titleMode = false;
  $('title').style.display = 'none';
  if (skipIntro || params.has('nointro')) {
    $('hud').classList.remove('hidden');
    backToFollow();
    music.set('lofi');
    if (skipIntro) { G.busy = true; await say(null, `New case: {r:${G.crimes.map(c => c.title).join(' + ')}}. Find {y:${G.clues.length} clues}!`); dlg.hide(); G.busy = false; }
  } else await intro();
}

// ======================================================= loop
let last = performance.now();
function loop(now) {
  requestAnimationFrame(loop);
  const rawDt = Math.min(0.5, (now - last) / 1000);
  const dt = Math.min(0.05, rawDt); last = now;
  if (activeScene === scene) {
    room.frontWall.visible = cam.mode === 'cine';
    if (G && !titleMode) {
      updateNoah(dt);
      updateIdle(dt);
      if (!G.busy && !G.over && !G.modal && !dlg.active) {
        G.lorenaT -= dt;
        if (G.lorenaT <= 0) lorenaVisit();
      }
    }
    noah.update(dt, null);
    for (const p of suspects) p.update(dt, noah.pos);
    if (lorena.root.visible) lorena.update(dt, noah.pos);
    if (wolf) wolf.update(dt);
    room.updateBlocks(dt, [{ x: noah.pos.x, z: noah.pos.z, r: 0.3, vx: noahVel.x, vz: noahVel.z }]);
    room.updateHotspots(dt);
    room.update(dt);
    updateParticles(dt);
    updateCamera(rawDt);
    updateOccluders();
    updateActBtn();
    UI.updateBubbles(camera);
  } else {
    carScene.update(dt);
    actBtn.classList.add('hidden');
  }
  renderer.render(activeScene, activeCam);
}

addEventListener('resize', () => {
  renderer.setSize(innerWidth, innerHeight);
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
  carScene.camera.aspect = camera.aspect; carScene.camera.updateProjectionMatrix();
});

// ======================================================= go!
buildTitle();
document.fonts?.ready.then(() => {});
newCase(DIFFICULTIES[0]);      // dress the room for the title screen
G.over = true;
cam.mode = 'title';
$('loading').style.display = 'none';
requestAnimationFrame(loop);
if (params.has('diff')) startGame(DIFFICULTIES[+params.get('diff')] || DIFFICULTIES[0]);

// handy for testing / grown-ups:  __game.G, __game.start(1), ...
window.__game = {
  get G() { return G; }, start: i => startGame(DIFFICULTIES[i]), accuse: id => accuse(byId[id]), talk: id => talk(byId[id]),
  search: () => { const h = room.hotspots.find(h => h.active); if (h) { G.busy = false; return search(h); } },
  lose: r => lose(r || 'time'), lorena: () => lorenaVisit(), openModal, byId, noah, camera, cam, shot, focusOn,
  tp: (x, z) => noah.setPos(x, z), renderer,
  snap: () => { updateCamera(0); camera.position.copy(cam.pos); camLook.copy(cam.look); camera.lookAt(camLook); },
  lineup: (from = 0, n = 7) => {   // debug: stand people in a row for a close-up
    G.busy = true;
    const list = [...suspects, noah, lorena].slice(from, from + n);
    list.forEach((p, i) => { p.root.visible = true; p.setPos(-((n - 1) * 0.55) + i * 1.1, 3); p.faceYaw(0, true); p.idleT = 999; });
    shot(new THREE.Vector3(0, 1.6, 9.5), new THREE.Vector3(0, 1.0, 3), 99);
    updateCamera(1); camera.position.copy(cam.pos); camLook.copy(cam.look); camera.lookAt(camLook);
  },
};
