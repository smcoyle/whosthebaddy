// ============================================================================
//  Mii-ish 3D people (and one wolf). Everything is built from simple shapes so
//  it stays light enough for phones.
// ============================================================================
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { SKIN, HAIR_COL, SHIRT_COL, SHOE_COL } from './data.js';

// ---------------------------------------------------------------- helpers
const matCache = new Map();
export function M(color, o = {}) {
  const key = color + '|' + JSON.stringify(o);
  let m = matCache.get(key);
  if (!m) { m = new THREE.MeshStandardMaterial({ color, roughness: 0.62, ...o }); matCache.set(key, m); }
  return m;
}
const BASIC = c => new THREE.MeshBasicMaterial({ color: c });
const geoCache = new Map();
const G = (key, make) => { let g = geoCache.get(key); if (!g) { g = make(); geoCache.set(key, g); } return g; };
export const SPH = new THREE.SphereGeometry(1, 22, 16);
const SPH_L = new THREE.SphereGeometry(1, 10, 7);
const CYL = new THREE.CylinderGeometry(1, 1, 1, 16);
const BOX = new THREE.BoxGeometry(1, 1, 1);
const capsule = (r, l) => G(`cp${r.toFixed(3)}_${l.toFixed(3)}`, () => new THREE.CapsuleGeometry(r, l, 4, 12));
const capGeo = (th, ts = 0) => G(`hc${th}_${ts}`, () => new THREE.SphereGeometry(1, 24, 14, 0, Math.PI * 2, ts, th));
const rbox = (w, h, d, r) => G(`rb${w}_${h}_${d}_${r}`, () => new RoundedBoxGeometry(w, h, d, 2, r));
const Z = new THREE.Vector3(0, 0, 1);

function add(parent, geo, mat, pos = [0, 0, 0], scale = 1, rot = [0, 0, 0]) {
  const big = typeof scale === 'number' ? scale : Math.max(scale[0], scale[1], scale[2]);
  if (geo === SPH && big < 0.07) geo = SPH_L;            // tiny spheres don't need many triangles
  const m = new THREE.Mesh(geo, mat);
  m.position.set(pos[0], pos[1], pos[2]);
  if (typeof scale === 'number') m.scale.setScalar(scale); else m.scale.set(scale[0], scale[1], scale[2]);
  m.rotation.set(rot[0], rot[1], rot[2]);
  m.castShadow = true;
  parent.add(m);
  return m;
}
function group(parent, pos = [0, 0, 0]) { const g = new THREE.Group(); g.position.set(...pos); parent.add(g); return g; }
function cylBetween(parent, a, b, r, mat) {
  const d = new THREE.Vector3().subVectors(b, a), len = d.length();
  const m = add(parent, CYL, mat, [(a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2], [r, len, r]);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
  return m;
}
const darker = (c, k) => new THREE.Color(c).multiplyScalar(k).getHex();

// Merge sibling meshes that share a material into one mesh (keeps the group
// hierarchy, so animated parts still move). Cuts draw calls a LOT.
export function mergeStatic(node) {
  for (const c of [...node.children]) if (!c.isMesh && !c.isSprite) mergeStatic(c);
  const byMat = new Map();
  for (const m of node.children) {
    if (!m.isMesh || m.userData.keep || m.isInstancedMesh) continue;
    const k = m.material.uuid;
    if (!byMat.has(k)) byMat.set(k, []);
    byMat.get(k).push(m);
  }
  for (const list of byMat.values()) {
    if (list.length < 2) continue;
    const geos = list.map(m => {
      m.updateMatrix();
      let g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone();
      for (const name of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(name)) g.deleteAttribute(name);
      if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
      g.morphAttributes = {};
      g.applyMatrix4(m.matrix);
      return g;
    });
    const merged = mergeGeometries(geos, false);
    if (!merged) continue;
    const mesh = new THREE.Mesh(merged, list[0].material);
    merged.userData.merged = true;
    mesh.castShadow = list.some(m => m.castShadow);
    mesh.receiveShadow = list.some(m => m.receiveShadow);
    list.forEach(m => node.remove(m));
    node.add(mesh);
  }
}

// ---------------------------------------------------------------- shirt prints
const texCache = new Map();
function shirtTexture(kind, base, ratio) {
  const key = kind + base + ratio.toFixed(2);
  if (texCache.has(key)) return texCache.get(key);
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 256;
  const g = cv.getContext('2d');
  const hex = '#' + new THREE.Color(base).getHexString();
  g.fillStyle = hex; g.fillRect(0, 0, 512, 256);
  const center = (fn) => { g.save(); g.translate(256, 120); g.scale(1, ratio); fn(); g.restore(); };
  const font = (px, f = 'Bangers, Impact, sans-serif') => `900 ${px}px ${f}`;
  if (kind === 'excavator') {
    center(() => {
      g.textAlign = 'center'; g.textBaseline = 'middle';
      g.font = font(30); g.fillStyle = '#ffd23a'; g.strokeStyle = '#1b2440'; g.lineWidth = 5;
      g.strokeText('I DIG', 0, -52); g.fillText('I DIG', 0, -52);
      // excavator
      g.fillStyle = '#ffc21f'; g.strokeStyle = '#1b2440'; g.lineWidth = 3;
      g.fillRect(-34, -18, 40, 24); g.strokeRect(-34, -18, 40, 24);        // body
      g.fillStyle = '#9fd3ff'; g.fillRect(-28, -14, 14, 12);               // window
      g.fillStyle = '#333'; g.beginPath(); g.roundRect(-40, 8, 54, 14, 7); g.fill();  // tracks
      g.fillStyle = '#ddd'; [-31, -18, -5, 7].forEach(x => { g.beginPath(); g.arc(x, 15, 4, 0, 7); g.fill(); });
      g.strokeStyle = '#ffc21f'; g.lineWidth = 7; g.lineCap = 'round';
      g.beginPath(); g.moveTo(4, -8); g.lineTo(26, -32); g.lineTo(40, -4); g.stroke();   // arm
      g.fillStyle = '#ffc21f'; g.beginPath(); g.moveTo(34, -6); g.lineTo(50, -6); g.lineTo(44, 10); g.lineTo(32, 6); g.fill();
      g.font = font(30); g.fillStyle = '#fff'; g.strokeStyle = '#1b2440'; g.lineWidth = 5;
      g.strokeText('4 CLUES', 0, 46); g.fillText('4 CLUES', 0, 46);
    });
  } else if (kind === 'epic') {
    center(() => {
      g.fillStyle = '#fff'; g.beginPath(); g.roundRect(-40, -46, 80, 92, 8); g.fill();
      g.fillStyle = '#27272d'; g.beginPath(); g.roundRect(-34, -40, 68, 80, 6); g.fill();
      g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.font = font(34, 'Arial Black, Impact, sans-serif'); g.fillText('EPIC', 0, -6);
      g.font = font(13, 'Arial, sans-serif'); g.fillText('GAMES', 0, 24);
    });
  } else if (kind === 'truck') {
    center(() => {
      g.fillStyle = '#e23b3b'; g.fillRect(-40, -14, 44, 26);   // bed
      g.fillStyle = '#3d7fe0'; g.fillRect(4, -24, 28, 36);     // cab
      g.fillStyle = '#bfe4ff'; g.fillRect(12, -18, 14, 12);
      g.fillStyle = '#222'; [-28, -4, 22].forEach(x => { g.beginPath(); g.arc(x, 16, 9, 0, 7); g.fill(); });
      g.fillStyle = '#ccc'; [-28, -4, 22].forEach(x => { g.beginPath(); g.arc(x, 16, 4, 0, 7); g.fill(); });
    });
  } else if (kind === 'dino') {
    center(() => {
      g.fillStyle = '#1f6b2a';
      g.beginPath();
      g.moveTo(-40, 20); g.quadraticCurveTo(-20, -6, 0, -10); g.lineTo(10, -34); g.quadraticCurveTo(34, -40, 38, -24);
      g.lineTo(22, -18); g.lineTo(18, -8); g.quadraticCurveTo(26, 6, 14, 22); g.lineTo(10, 34); g.lineTo(2, 34);
      g.lineTo(2, 24); g.lineTo(-12, 24); g.lineTo(-14, 34); g.lineTo(-22, 34); g.lineTo(-22, 22); g.closePath(); g.fill();
      g.fillStyle = '#fff'; g.beginPath(); g.arc(24, -28, 3, 0, 7); g.fill();
      g.font = font(18); g.textAlign = 'center'; g.fillStyle = '#fff'; g.fillText('RAWR', 0, 56);
    });
  } else if (kind === 'jersey') {
    g.fillStyle = '#ffffff'; for (let x = 0; x < 512; x += 44) g.fillRect(x, 0, 18, 256);
    center(() => {
      g.font = font(64); g.textAlign = 'center'; g.textBaseline = 'middle';
      g.lineWidth = 8; g.strokeStyle = '#1b2440'; g.strokeText('10', 0, 0); g.fillStyle = '#ffd23a'; g.fillText('10', 0, 0);
    });
  } else if (kind === 'western') {
    g.globalAlpha = 0.35; g.fillStyle = '#7a1010';
    for (let x = 0; x < 512; x += 32) g.fillRect(x, 0, 12, 256);
    for (let y = 0; y < 256; y += 32) g.fillRect(0, y, 512, 12);
    g.globalAlpha = 1;
    g.strokeStyle = '#fff'; g.lineWidth = 6;   // western yoke piping
    g.beginPath(); g.moveTo(150, 40); g.quadraticCurveTo(200, 70, 256, 52); g.quadraticCurveTo(312, 70, 362, 40); g.stroke();
    g.fillStyle = '#fffbe8'; for (let y = 70; y < 240; y += 32) { g.beginPath(); g.arc(256, y, 5, 0, 7); g.fill(); }
    g.fillStyle = '#5a0c0c'; g.fillRect(253, 60, 6, 196);
  } else if (kind === 'hawaiian') {
    const cols = ['#fff6a8', '#ff5aa0', '#ffffff', '#4fd1c5'];
    for (let i = 0; i < 70; i++) {
      const x = (i * 97) % 512, y = (i * 53) % 256;
      g.fillStyle = cols[i % 4];
      for (let k = 0; k < 5; k++) { const a = k * 1.256; g.beginPath(); g.ellipse(x + Math.cos(a) * 7, y + Math.sin(a) * 7, 6, 4, a, 0, 7); g.fill(); }
      g.fillStyle = '#ffb000'; g.beginPath(); g.arc(x, y, 3, 0, 7); g.fill();
    }
  } else if (kind === 'cal') {
    center(() => {
      g.textAlign = 'center'; g.textBaseline = 'middle';
      g.save(); g.transform(1, 0, -0.25, 1, 0, 0);
      g.font = 'italic 900 62px Georgia, "Times New Roman", serif';
      g.lineWidth = 9; g.strokeStyle = '#ffffff'; g.strokeText('Cal', 0, -8);
      g.fillStyle = '#fdb515'; g.fillText('Cal', 0, -8);
      g.restore();
      g.font = font(18); g.fillStyle = '#fdb515'; g.fillText('GO BEARS!', 0, 40);
    });
  }
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  texCache.set(key, tex);
  return tex;
}
let ipadTex = null;
function ipadScreen() {
  if (ipadTex) return ipadTex;
  const cv = document.createElement('canvas'); cv.width = 96; cv.height = 128;
  const g = cv.getContext('2d');
  g.fillStyle = '#9fd3ff'; g.fillRect(0, 0, 96, 128);
  const cols = ['#ffb3c6', '#ffd23a', '#c8f0a0', '#c9a7ff', '#ff9a3c', '#8fd8ff'];
  for (let y = 0; y < 4; y++) for (let x = 0; x < 3; x++) {
    g.fillStyle = cols[(x + y * 3) % 6]; g.fillRect(6 + x * 30, 8 + y * 30, 26, 26);
    g.fillStyle = '#c9481f'; g.beginPath(); g.arc(19 + x * 30, 18 + y * 30, 6, Math.PI, 0); g.fill();   // tiny red-haired Noahs
    g.fillStyle = '#ffdcc4'; g.beginPath(); g.arc(19 + x * 30, 21 + y * 30, 5, 0, 7); g.fill();
  }
  ipadTex = new THREE.CanvasTexture(cv); ipadTex.colorSpace = THREE.SRGBColorSpace;
  return ipadTex;
}

// ---------------------------------------------------------------- poses
// [shoulderX, shoulderY, shoulderZ, elbowX, elbowY, elbowZ] for left (+x) and right (-x) arms
const POSES = {
  idle:      { l: [0, 0, 0.12, -0.2, 0, 0], r: [0, 0, -0.12, -0.2, 0, 0], swing: true },
  hold:      { l: [0, 0, 0.12, -0.2, 0, 0], r: [-0.35, 0, -0.08, -1.1, 0, 0], swing: 'l' },
  detective: { l: [0, 0, 0.12, -0.2, 0, 0], r: [-0.55, 0, -0.18, -1.45, 0, 0], swing: 'l' },
  crossed:   { l: [-0.95, 0, 0.12, 0, 0, -1.65], r: [-1.1, 0, -0.12, 0, 0, 1.6] },
  ipad:      { l: [-0.4, 0, -0.1, -1.15, 0, -0.3], r: [-0.4, 0, 0.1, -1.15, 0, 0.3] },
  clipboard: { l: [-0.85, 0, 0.1, 0, 0, -1.5], r: [0.1, 0, -0.65, 0, 0, 1.9] },
  point:     { l: [0, 0, 0.12, -0.2, 0, 0], r: [-1.5, 0, -0.05, -0.05, 0, 0] },
  pinch:     { l: [0, 0, 0.12, -0.2, 0, 0], r: [-0.35, 0, -0.3, -2.1, 0, 0] },
  wave:      { l: [0, 0, 0.12, -0.2, 0, 0], r: [0, 0, -2.6, 0, 0, -0.3] },
  shock:     { l: [-0.2, 0, 1.1, -0.6, 0, 0], r: [-0.2, 0, -1.1, -0.6, 0, 0] },
  dig:       { l: [-1.1, 0, 0.15, -0.6, 0, 0], r: [-1.3, 0, -0.15, -0.5, 0, 0] },
  sit:       { l: [-0.5, 0, 0.1, -0.6, 0, 0], r: [-0.5, 0, -0.1, -0.6, 0, 0] },
  cheer:     { l: [0, 0, 2.7, 0, 0, 0.3], r: [0, 0, -2.7, 0, 0, -0.3] },
};
const UMB_L = [-0.3, 0, 0.12, -1.35, 0, 0];    // left arm holding an umbrella up
const _qa = new THREE.Quaternion(), _qb = new THREE.Quaternion();

// ---------------------------------------------------------------- weather gear
const UMB_COLS = [0xff8fc4, 0x5aa7ff, 0xffd23a, 0x7bd389, 0xb58cff, 0xff9a3c];
function makeUmbrella(hand, len, r) {
  const g = group(hand, [0, -0.02, 0.02]);
  const col = UMB_COLS[Math.floor(Math.random() * UMB_COLS.length)];
  add(g, CYL, M(0x888888, { metalness: 0.6, roughness: 0.3 }), [0, len / 2, 0], [0.013, len, 0.013]);
  add(g, G('umbHandle', () => new THREE.TorusGeometry(1, 0.25, 6, 12, Math.PI)), M(col), [0.04, 0, 0], 0.045, [0, 0, Math.PI]);
  // clear "bubble" canopy so we can still see hair & hats underneath
  const canopy = new THREE.Mesh(G('umbDome', () => new THREE.SphereGeometry(1, 20, 10, 0, Math.PI * 2, 0, Math.PI * 0.42)),
    new THREE.MeshStandardMaterial({ color: col, transparent: true, opacity: 0.38, roughness: 0.1, side: THREE.DoubleSide, depthWrite: false }));
  canopy.position.y = len - r * 0.55; canopy.scale.setScalar(r * 1.05); g.add(canopy);
  add(g, G('umbRim', () => new THREE.TorusGeometry(1, 0.025, 6, 28)), M(col), [0, len - r * 0.55 + r * 1.05 * Math.cos(Math.PI * 0.42), 0], r * 1.05 * Math.sin(Math.PI * 0.42), [Math.PI / 2, 0, 0]);
  add(g, SPH_L, M(col), [0, len + r * 0.5, 0], 0.03);
  g.traverse(o => { if (o.isMesh) o.castShadow = false; });
  return g;
}
const BEANIE_COLS = [0xe23b3b, 0x2f6fe0, 0x3dae4a, 0xffc21f, 0x8f5ad8, 0xff7ab8, 0x2bb5a8];
function makeBeanie(head, R) {
  // perched high so a fringe of hair still shows underneath (hair colour is a clue!)
  const col = M(BEANIE_COLS[Math.floor(Math.random() * BEANIE_COLS.length)], { roughness: 0.95 });
  const g = group(head, [0, R * 0.5, -R * 0.06]);
  g.rotation.x = -0.25;
  add(g, G('beanieDome', () => new THREE.SphereGeometry(1, 22, 11, 0, Math.PI * 2, 0, Math.PI / 2)), col, [0, 0, 0], [R * 0.98, R * 0.78, R * 0.98]);
  add(g, G('beanieBrim', () => new THREE.TorusGeometry(1, 0.12, 8, 26)), M(0xffffff, { roughness: 0.95 }), [0, R * 0.05, 0], R * 0.95, [Math.PI / 2, 0, 0]);
  add(g, SPH, M(0xffffff, { roughness: 1 }), [0, R * 0.82, 0], R * 0.22);
  return g;
}

// ============================================================================
export class Person {
  constructor(def, layer = {}, opts = {}) {
    this.def = def; this.layer = layer;
    this.root = new THREE.Group();
    this.root.userData.person = this;
    this.body = group(this.root);
    this.pose = def.pose || 'idle';
    this.basePose = this.pose;
    this.speed = 0; this.walkPhase = Math.random() * 6;
    this.targetYaw = 0; this.lookTarget = null;
    this.talking = false; this.shaking = 0; this.lean = 0; this.crouch = 0;
    this.blinkT = 1 + Math.random() * 3; this.blink = 0;
    this.path = null; this.t = Math.random() * 10;
    this.hopT = 0; this.wobble = 0;
    this.build();
    this.mouthOpen.userData.keep = true;
    mergeStatic(this.root);
    this.root.traverse(o => {
      if (!o.isMesh) return;
      o.userData.person = this;
      if (Math.max(o.scale.x, o.scale.y, o.scale.z) < 0.06) o.castShadow = false;   // tiny face bits don't need shadows
    });
  }

  // ------------------------------------------------------------ build
  build() {
    const d = this.def, L = this.layer;
    const kid = d.age === 'kid';
    const H = d.height;
    const R = (kid ? 0.34 : 0.305) + (d.headBoost || 0);
    const neck = kid ? 0.035 : 0.075;
    const torsoLen = kid ? H * 0.27 : H * 0.305;
    const legLen = H - torsoLen - neck - R * 1.9;
    const gth = d.girth || 1;
    const shoulderR = (kid ? 0.19 : 0.235) * (d.male ? 1.04 : 0.93) * (0.75 + 0.25 * gth);
    const hipR = shoulderR * (d.male ? 0.92 : 1.04) * (gth > 1.1 ? 1.08 : 1);
    const belly = (gth - 1) * (kid ? 0.12 : 0.17);
    Object.assign(this, { R, H, legLen, torsoLen, shoulderR, hipR, kid });

    const skin = M(SKIN[d.skin] ?? SKIN.light, { roughness: 0.5 });
    const shirtCol = SHIRT_COL[d.shirt] ?? 0xffffff;
    const pants = M(d.pants ?? 0x334466, { roughness: 0.8 });
    const shoeCol = SHOE_COL[L.shoes || d.shoes || 'white'];
    this.mats = { skin, pants };

    // ---- legs
    const legR = (kid ? 0.085 : 0.1) * (d.legs === 'skinny' ? 0.72 : 1) * (0.85 + 0.15 * gth);
    const legX = hipR * 0.5;
    this.legs = [-1, 1].map(s => {
      const pivot = group(this.body, [s * legX, legLen, 0]);
      const len = legLen - 0.05;
      if (d.shorts) {
        add(pivot, CYL, pants, [0, -len * 0.22, 0], [legR * 1.25, len * 0.44, legR * 1.25]);
        add(pivot, CYL, skin, [0, -len * 0.68, 0], [legR * 0.85, len * 0.56, legR * 0.85]);
        add(pivot, CYL, M(0xffffff), [0, -len * 0.9, 0], [legR * 0.92, len * 0.14, legR * 0.92]);   // socks
      } else {
        add(pivot, CYL, pants, [0, -len / 2, 0], [legR, len, legR]);
        if (d.pleats) add(pivot, BOX, M(darker(d.pants, 0.75)), [0, -len * 0.25, legR * 0.95], [legR * 0.12, len * 0.45, 0.01]);
      }
      add(pivot, SPH, M(shoeCol, { roughness: 0.4 }), [0, -legLen + 0.07, 0.045], [legR * 1.35, 0.08, legR * 2.0]);
      add(pivot, BOX, M(0xf4f4f4), [0, -legLen + 0.015, 0.045], [legR * 2.4, 0.03, legR * 3.6]);  // sole
      return pivot;
    });

    // ---- torso (lathe so a print can wrap around it; front of the shirt is u=0.5)
    const T = group(this.body, [0, legLen, 0]);
    this.torso = T;
    const prof = [
      [0.001, -0.02], [hipR * 0.92, -0.02], [hipR, 0.08], [hipR + belly * 0.8, 0.3], [shoulderR * 0.98 + belly, 0.55],
      [shoulderR, 0.8], [shoulderR * 0.86, 0.94], [shoulderR * 0.45, 1.0], [0.001, 1.01],
    ];
    this.torsoProfile = prof;
    const pts = prof.map(([r, y]) => new THREE.Vector2(r, y * torsoLen));
    const lathe = new THREE.LatheGeometry(pts, 28, -Math.PI, Math.PI * 2);
    const circ = Math.PI * 2 * shoulderR;
    const ratio = (256 / torsoLen) / (512 / circ);
    const shirtMat = d.shirtPrint
      ? new THREE.MeshStandardMaterial({ map: shirtTexture(d.shirtPrint, shirtCol, ratio), roughness: 0.75 })
      : M(shirtCol, { roughness: 0.75 });
    this.mats.shirt = shirtMat;
    add(T, lathe, shirtMat);
    if (d.bust) {
      [-1, 1].forEach(s => add(T, SPH, shirtMat, [s * shoulderR * 0.42, torsoLen * 0.63, shoulderR * 0.64], [shoulderR * 0.46, shoulderR * 0.42, shoulderR * 0.48]));
    }
    // waistband / hips in pant colour
    add(T, CYL, pants, [0, 0.015, 0], [hipR * 1.04, 0.07, hipR * 1.04]);
    if (d.skirt === 'tutu') {
      const tut = G('tutu', () => new THREE.CylinderGeometry(1, 1.9, 0.12, 28, 1, true));
      add(T, tut, M(0xff9fd2, { side: THREE.DoubleSide, roughness: 0.9 }), [0, 0.0, 0], [hipR * 1.05, 1, hipR * 1.05]);
      add(T, tut, M(0xffc4e4, { side: THREE.DoubleSide, roughness: 0.9 }), [0, 0.06, 0], [hipR * 1.0, 0.8, hipR * 1.0]);
    }
    if (d.coat) {
      const cpts = [[hipR * 1.35, -legLen * 0.5], [hipR * 1.18, 0], [hipR * 1.1 + belly, 0.3 * torsoLen], [shoulderR * 1.05, 0.8 * torsoLen], [shoulderR * 0.9, 0.95 * torsoLen], [shoulderR * 0.5, 1.02 * torsoLen]]
        .map(([r, y]) => new THREE.Vector2(r, y));
      const coat = new THREE.LatheGeometry(cpts, 28, -Math.PI * 0.86, Math.PI * 1.72);   // open at the front
      add(T, coat, M(0xfafafa, { side: THREE.DoubleSide, roughness: 0.85 }));
    }

    // ---- arms (shoulder -> elbow -> hand)
    const armR = kid ? 0.062 : 0.068;
    const upper = kid ? 0.2 : torsoLen * 0.46, fore = kid ? 0.18 : torsoLen * 0.44;
    const sleeveMat = d.coat ? M(0xfafafa) : M(shirtCol, { roughness: 0.75 });
    this.arms = [1, -1].map(s => {
      const sh = group(T, [s * (shoulderR * 0.92 + armR * 0.4), torsoLen * 0.83, 0]);
      add(sh, capsule(armR * 1.2, upper * 0.6), sleeveMat, [0, -upper * 0.35, 0]);
      if (d.longSleeves || d.coat) add(sh, capsule(armR * 1.05, upper * 0.7), sleeveMat, [0, -upper * 0.6, 0]);
      else add(sh, capsule(armR, upper * 0.6), skin, [0, -upper * 0.7, 0]);
      const el = group(sh, [0, -upper, 0]);
      add(el, capsule(armR * 0.95, fore * 0.8), (d.longSleeves || d.coat) ? sleeveMat : skin, [0, -fore * 0.45, 0]);
      const hand = group(el, [0, -fore, 0]);
      add(hand, SPH, skin, [0, -0.02, 0], armR * 1.4);
      return { sh, el, hand, s };
    });
    this.armL = this.arms[0]; this.armR = this.arms[1];

    // ---- neck & head
    add(T, CYL, skin, [0, torsoLen + neck / 2, 0], [shoulderR * 0.38, neck + 0.04, shoulderR * 0.38]);
    const head = this.head = group(T, [0, torsoLen + neck + R * 0.93, 0]);
    this.headBaseY = head.position.y;
    add(head, SPH, skin, [0, 0, 0], [R, R * 0.97, R * 0.94]);
    [-1, 1].forEach(s => add(head, SPH, skin, [s * R * 0.97, -R * 0.06, 0], [R * 0.11, R * 0.17, R * 0.12]));
    this.buildFace(head, R, d, L);
    this.buildHair(head, R, d, L);
    this.buildProps(d, L);

    // where speech bubbles go
    this.topY = legLen + torsoLen + neck + R * 1.95 + (d.hairStyle === 'hightop' ? R * 0.5 : 0) + (L.hat ? R * 0.2 : 0);
  }

  // ------------------------------------------------------------ face
  buildFace(head, R, d, L) {
    const sc = new THREE.Vector3(1, 0.97, 0.94);
    const on = (yaw, pitch, out = 0) => {
      const n = new THREE.Vector3(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch));
      return { p: n.clone().multiplyScalar(R * (1 + out)).multiply(sc), n };
    };
    const place = (obj, yaw, pitch, out = 0) => { const { p, n } = on(yaw, pitch, out); obj.position.copy(p); obj.quaternion.setFromUnitVectors(Z, n); return obj; };
    this.on = on;

    const eR = R * (d.bigEyes ? 0.235 : 0.19);
    const eyeYaw = d.bigEyes ? 0.38 : 0.35, eyePitch = d.bigEyes ? -0.03 : 0.0;
    this.eyes = [1, -1].map(s => {
      const g = place(group(head), s * eyeYaw, eyePitch, -0.04);
      const inner = group(g);
      add(inner, SPH, M(0xffffff, { roughness: 0.25 }), [0, 0, 0], [eR * 0.8, eR * 1.05, eR * 0.42]);
      add(inner, SPH, M(d.eyes ?? 0x3a2412, { roughness: 0.3 }), [0, -eR * 0.05, eR * 0.2], [eR * 0.6, eR * 0.74, eR * 0.3]);
      add(inner, SPH, M(0x111111, { roughness: 0.2 }), [0, -eR * 0.05, eR * 0.3], [eR * 0.32, eR * 0.4, eR * 0.2]);
      add(inner, SPH_L, BASIC(0xffffff), [eR * 0.18, eR * 0.22, eR * 0.42], eR * 0.15);
      if (d.lashes) add(inner, BOX, M(0x111111), [s * eR * 0.7, eR * 0.82, eR * 0.1], [eR * 0.45, eR * 0.12, eR * 0.1], [0, 0, s * 0.5]);
      if (d.lidded) add(inner, capGeo(1.25), this.mats.skin, [0, 0, 0.004], [eR * 0.86, eR * 1.1, eR * 0.47], [0.25, 0, 0]);
      return inner;
    });

    // eyebrows
    const browCol = d.hairStyle === 'wig' ? HAIR_COL.black : darker(HAIR_COL[d.hair] ?? 0x333333, d.hair === 'blonde' ? 0.8 : 0.9);
    const moods = { normal: [0.05, 0.05], angry: [0.45, 0.45], determined: [0.28, 0.28], soft: [-0.12, -0.12],
      sad: [-0.35, -0.35], annoyed: [0.32, 0.32], mischief: [0.5, -0.15], raised: [-0.15, 0.2], bowl: [0, 0] };
    const mood = moods[d.brows] || moods.normal;
    this.brows = [1, -1].map((s, i) => {
      let pitch = (d.bigEyes ? 0.42 : 0.37) + (d.brows === 'annoyed' ? -0.05 : 0) + (d.brows === 'raised' && s === 1 ? 0.1 : 0);
      if (d.hairStyle === 'bowl') pitch = 0.27;
      const b = place(group(head), s * 0.35, pitch, 0.01);
      add(b, capsule(R * 0.032, eR * 0.85), M(browCol), [0, 0, 0], 1, [0, 0, Math.PI / 2 + s * mood[i]]);
      return b;
    });

    // nose
    place(add(head, SPH, M(darker(SKIN[d.skin] ?? SKIN.light, 0.93), { roughness: 0.5 }), [0, 0, 0], [R * 0.075, R * 0.065, R * 0.06]), 0, -0.14, -0.02);

    // mouth
    const mouth = this.mouth = place(group(head), 0, -0.36, d.facial === 'goatee' ? 0.02 : 0);
    const lip = M(0x7a2a2a, { roughness: 0.5 });
    const dark = M(0x4a1018, { roughness: 0.6 });
    const base = this.mouthBase = group(mouth);
    switch (d.mouth) {
      case 'grin': {
        add(base, G('grin', () => new THREE.CircleGeometry(1, 20, Math.PI, Math.PI)), dark, [0, 0.02 * R, 0], [R * 0.19, R * 0.16, 1]);
        add(base, BOX, M(0xffffff), [0, 0.0, 0.003], [R * 0.34, R * 0.05, R * 0.01]);
        break;
      }
      case 'flat': add(base, capsule(R * 0.022, R * 0.16), lip, [0, 0, 0], 1, [0, 0, Math.PI / 2]); break;
      case 'smirk': add(base, G('smirk', () => new THREE.TorusGeometry(1, 0.2, 8, 16, Math.PI * 0.75)), lip, [R * 0.03, R * 0.04, 0], R * 0.12, [0, 0, Math.PI + 0.35]); break;
      case 'open': add(base, SPH_L, dark, [0, 0, 0], [R * 0.09, R * 0.1, R * 0.02]); break;
      case 'frown': add(base, G('smile', () => new THREE.TorusGeometry(1, 0.18, 8, 18, Math.PI)), lip, [0, -R * 0.08, 0], R * 0.12); break;
      default: add(base, G('smile', () => new THREE.TorusGeometry(1, 0.18, 8, 18, Math.PI)), lip, [0, R * 0.04, 0], R * 0.15, [0, 0, Math.PI]);
    }
    this.mouthOpen = add(mouth, SPH_L, dark, [0, -R * 0.01, 0.002], [R * 0.11, R * 0.1, R * 0.02]);
    this.mouthOpen.visible = false;
    if (d.snaggle) {   // one magnificent snaggle tooth
      add(mouth, G('snag', () => new THREE.ConeGeometry(1, 2.2, 6)), M(0xfffbe8, { roughness: 0.3 }), [R * 0.07, -R * 0.06, R * 0.02], [R * 0.035, R * 0.035, R * 0.03], [Math.PI, 0, -0.15]);
    }

    if (d.facial === 'mustache') {
      const mg = place(group(head), 0, -0.24, 0.03);
      [-1, 1].forEach(s => add(mg, SPH, M(HAIR_COL[d.hair]), [s * R * 0.12, 0, 0], [R * 0.16, R * 0.065, R * 0.07], [0, 0, s * -0.25]));
    }
    if (d.facial === 'goatee') {
      place(add(head, SPH, M(HAIR_COL[d.hair]), [0, 0, 0], [R * 0.13, R * 0.12, R * 0.07]), 0, -0.55, 0.0);
      const mg = place(group(head), 0, -0.25, 0.03);
      add(mg, SPH, M(HAIR_COL[d.hair]), [0, 0, 0], [R * 0.22, R * 0.05, R * 0.06]);
    }
    if (d.blush) [-1, 1].forEach(s => place(add(head, G('blush', () => new THREE.CircleGeometry(1, 16)),
      new THREE.MeshBasicMaterial({ color: 0xff7a8a, transparent: true, opacity: 0.38, depthWrite: false }), [0, 0, 0], R * 0.1), s * 0.62, -0.22, 0.012));
    if (d.freckles) for (let i = 0; i < 6; i++) {
      const s = i < 3 ? 1 : -1;
      place(add(head, SPH_L, M(0xb0623a), [0, 0, 0], R * 0.018), s * (0.22 + (i % 3) * 0.08), -0.13 - (i % 2) * 0.06, 0.0);
    }
    if (L.bandaid) {
      const b = place(group(head), -0.55, -0.12, 0.01);
      add(b, rbox(1, 1, 1, 0.3), M(0xf2c69a), [0, 0, 0], [R * 0.3, R * 0.11, R * 0.035], [0, 0, 0.5]);
      add(b, BOX, M(0xe0a878), [0, 0, R * 0.012], [R * 0.09, R * 0.09, R * 0.02], [0, 0, 0.5]);
    }

    // glasses
    if (d.glasses) {
      const frameCol = { scott: 0x1a1a1a, amy: 0x7a4a2a, esther: 0x24345a, grandma: 0xc0283a, grandpa: 0xc9a227, grantg: 0x2f6fe0 }[d.id] ?? 0x161616;
      const fm = M(frameCol, d.id === 'grandpa' ? { metalness: 0.8, roughness: 0.3 } : { roughness: 0.35 });
      const big = d.glasses === 'big', rect = d.glasses === 'rect';
      const gr = eR * (big ? 1.6 : 1.18), tube = R * (big ? 0.045 : 0.022);
      const ring = G(`ring${big}${rect}`, () => new THREE.TorusGeometry(1, big ? 0.13 : 0.09, 8, rect ? 4 : 28));
      const lensMat = new THREE.MeshStandardMaterial({ color: 0xcfe8ff, transparent: true, opacity: 0.18, roughness: 0.05, depthWrite: false });
      const lensPos = [];
      [1, -1].forEach(s => {
        const g = place(group(head), s * eyeYaw, eyePitch, 0.1);
        add(g, ring, fm, [0, 0, 0], [gr * (rect ? 1.25 : 1), gr * (rect ? 0.95 : 1), gr], [0, 0, rect ? Math.PI / 4 : 0]);
        add(g, G('lens', () => new THREE.CircleGeometry(1, 20)), lensMat, [0, 0, -0.003], gr * 0.95);
        lensPos.push(g.position.clone());
      });
      const [a, b] = lensPos;
      const inA = a.clone().add(new THREE.Vector3(-gr * 0.95, 0, 0)), inB = b.clone().add(new THREE.Vector3(gr * 0.95, 0, 0));
      cylBetween(head, inA, inB, tube * 0.8, fm);
      [a, b].forEach((p, i) => {
        const s = i === 0 ? 1 : -1;
        cylBetween(head, p.clone().add(new THREE.Vector3(s * gr * 1.1, 0, -0.01)), new THREE.Vector3(s * R * 0.99, p.y, -R * 0.15), tube * 0.7, fm);
      });
    }
  }

  // ------------------------------------------------------------ hair
  buildHair(head, R, d, L) {
    const col = HAIR_COL[d.hairStyle === 'wig' ? 'wig' : d.hair] ?? 0x333333;
    const hm = M(col, { roughness: d.hairStyle === 'slick' ? 0.22 : 0.7 });
    const cap = (th, tilt = -0.35, s = 1.07, y = 0, m = hm) => add(head, capGeo(th), m, [0, y, 0], [R * s, R * s * 0.98, R * s * 0.97], [tilt, 0, 0]);
    const blob = (p, sc, rot = [0, 0, 0], m = hm) => add(head, SPH, m, p.map(v => v * R), sc.map(v => v * R), rot);
    switch (d.hairStyle) {
      case 'short': cap(1.35); break;
      case 'swoop':
        cap(1.35);
        blob([0.18, 0.72, 0.42], [0.62, 0.24, 0.42], [0.3, 0, 0.35]);
        break;
      case 'tousled':
        cap(1.38, -0.38);
        [[0.3, 0.85, 0.35], [-0.25, 0.9, 0.3], [0.05, 0.98, -0.1], [-0.45, 0.7, 0.45], [0.5, 0.65, 0.5]]
          .forEach(([x, y, z], i) => blob([x, y, z], [0.3, 0.2, 0.28], [i, i * 2, i]));
        add(head, G('cowlick', () => new THREE.ConeGeometry(1, 2.5, 8)), hm, [0, R * 1.08, -R * 0.2], R * 0.07, [-0.6, 0, 0]);
        break;
      case 'spiky': {
        cap(1.3, -0.3);
        const cone = G('spike', () => new THREE.ConeGeometry(1, 1, 7));
        for (let i = 0; i < 11; i++) {
          const a = (i / 11) * Math.PI * 2, el = i % 2 ? 0.55 : 0.9;
          const n = new THREE.Vector3(Math.cos(a) * Math.cos(el) * 0.9, Math.sin(el), Math.sin(a) * Math.cos(el) * 0.9 - 0.15).normalize();
          const m = add(head, cone, hm, [n.x * R * 0.95, n.y * R * 0.95, n.z * R * 0.95], [R * 0.2, R * 0.45, R * 0.2]);
          m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), n);
        }
        break;
      }
      case 'bowl': cap(1.6, -0.28, 1.12); break;
      case 'balding': {
        const band = G('baldband', () => new THREE.SphereGeometry(1, 28, 10, Math.PI / 2 + 1.0, Math.PI * 2 - 2.0, 1.05, 0.7));
        add(head, band, hm, [0, 0, 0], [R * 1.05, R * 1.02, R * 1.0]);
        const strand = G('strand', () => new THREE.TorusGeometry(1, 0.06, 6, 16, Math.PI * 0.7));
        [-0.12, 0.02, 0.15].forEach((x, i) => add(head, strand, hm, [x * R, R * 0.55, R * 0.05], R * 0.48, [0, Math.PI / 2, 1.2 + i * 0.1]));
        add(head, SPH_L, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.35 }), [R * 0.15, R * 0.82, R * 0.35], [R * 0.18, R * 0.06, R * 0.12], [0.5, 0, 0]);
        break;
      }
      case 'medium':
        cap(1.45, -0.4);
        blob([0, -0.3, -0.3], [1.06, 1.15, 0.8]);
        [-1, 1].forEach(s => blob([s * 0.86, -0.4, 0.05], [0.28, 0.62, 0.42], [0, 0, s * 0.12]));
        blob([-0.25, 0.68, 0.48], [0.62, 0.22, 0.38], [0.45, 0, -0.45]);
        break;
      case 'long':
        cap(1.45, -0.4);
        blob([0, -0.75, -0.4], [1.08, 1.6, 0.72]);
        [-1, 1].forEach(s => blob([s * 0.9, -0.55, 0.0], [0.3, 0.85, 0.45], [0, 0, s * 0.18]));
        for (let i = 0; i < 6; i++) {   // daft flyaway wisps
          const a = i * 1.1;
          add(head, capsule(R * 0.035, R * 0.5), hm, [Math.cos(a) * R * 0.75, R * (0.55 + (i % 3) * 0.15), Math.sin(a) * R * 0.5 - R * 0.2], 1, [Math.sin(a) * 1.2, 0, Math.cos(a) * 1.4]);
        }
        break;
      case 'bun':
        cap(1.42, -0.36);
        blob([0, 0.62, -0.78], [0.42, 0.42, 0.42]);
        if (d.props?.includes('pencil')) {
          add(head, CYL, M(0xffc21f), [0, R * 0.65, -R * 0.78], [R * 0.04, R * 1.3, R * 0.04], [0, 0, 1.2]);
          add(head, G('pencilTip', () => new THREE.ConeGeometry(1, 2, 8)), M(0x333333), [-R * 0.6, R * 0.92, -R * 0.78], R * 0.04, [0, 0, 1.2 + Math.PI]);
        }
        break;
      case 'ponytail':
        cap(1.42, -0.36);
        blob([0, 0.3, -1.0], [0.16, 0.16, 0.16], [0, 0, 0], M(0xff5aa0));
        add(head, capsule(R * 0.2, R * 0.9), hm, [0, -R * 0.2, -R * 1.12], 1, [0.25, 0, 0]);
        break;
      case 'wig': {
        cap(1.85, -0.18, 1.2, R * 0.03);
        blob([0, 0.62, 0.62], [0.82, 0.3, 0.38], [0.5, 0, 0]);
        const curl = M(HAIR_COL.black, { roughness: 0.9 });
        for (let i = 0; i < 13; i++) {
          const a = Math.PI * 0.15 + (i / 12) * Math.PI * 1.7;   // around the back & sides
          blob([Math.cos(a + Math.PI / 2) * 1.02, -0.5 - (i % 3) * 0.12, -Math.sin(a + Math.PI / 2) * 0.95], [0.16, 0.16, 0.16], [0, 0, 0], curl);
        }
        blob([0.78, 0.1, 0.62], [0.15, 0.15, 0.15], [0, 0, 0], curl);
        blob([-0.82, 0.05, 0.6], [0.14, 0.14, 0.14], [0, 0, 0], curl);
        break;
      }
      case 'hightop': {
        cap(1.3, -0.3, 1.02, 0, M(0x2a2420, { roughness: 0.9 }));
        add(head, G('hightop', () => new THREE.CylinderGeometry(0.84, 0.76, 0.62, 24)), hm, [0, R * 0.98, -R * 0.06], R);
        add(head, G('htcap', () => new THREE.SphereGeometry(1, 24, 8, 0, Math.PI * 2, 0, 0.5)), hm, [0, R * 1.05, -R * 0.06], [R * 0.84, R * 0.4, R * 0.84]);
        // shaved design line
        add(head, G('design', () => new THREE.TorusGeometry(1, 0.04, 6, 20, Math.PI * 0.5)), M(SKIN.brown), [R * 0.68, R * 0.45, -R * 0.1], R * 0.4, [0, Math.PI / 2, 0.3]);
        break;
      }
      case 'curly':
        cap(1.4, -0.3);
        for (let i = 0; i < 18; i++) {
          const a = i * 2.399, el = 0.35 + (i / 18) * 1.1;
          blob([Math.cos(a) * Math.cos(el), Math.sin(el) + 0.05, Math.sin(a) * Math.cos(el) - 0.08], [0.24, 0.24, 0.24]);
        }
        break;
      case 'slick':
        cap(1.42, -0.3);
        blob([0.25, 0.75, 0.38], [0.62, 0.22, 0.42], [0.35, 0, 0.2]);
        add(head, BOX, M(darker(col, 0.5)), [-R * 0.35, R * 0.92, R * 0.1], [R * 0.03, R * 0.02, R * 0.8], [0, 0, 0.35]);
        break;
      case 'receding':
        cap(1.3, -0.75);
        [-1, 1].forEach(s => blob([s * 0.86, 0.15, -0.1], [0.24, 0.42, 0.55]));
        break;
    }
    if (L.hat) {
      const hc = M(L.hatColor ?? 0xe23b3b, { roughness: 0.7 });
      const hat = this.hatGroup = group(head, [0, R * 0.12, 0]);
      hat.rotation.x = -0.2;
      add(hat, G('hatdome', () => new THREE.SphereGeometry(1, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2)), hc, [0, 0, 0], [R * 1.13, R * 1.0, R * 1.13]);
      add(hat, CYL, hc, [0, R * 0.02, R * 0.95], [R * 0.6, R * 0.05, R * 0.5]);
      add(hat, SPH_L, M(0xffffff), [0, R * 1.0, 0], R * 0.1);
    }
  }

  // ------------------------------------------------------------ props
  torsoRadiusAt(f) {
    const p = this.torsoProfile;
    for (let i = 1; i < p.length; i++) if (p[i][1] >= f) {
      const [r0, y0] = p[i - 1], [r1, y1] = p[i];
      return r0 + (r1 - r0) * ((f - y0) / (y1 - y0));
    }
    return p[p.length - 1][0];
  }
  chest(f, x = 0) {   // a point on the front of the torso
    const r = this.torsoRadiusAt(f);
    return [x, f * this.torsoLen, Math.sqrt(Math.max(0.0001, r * r - x * x)) + 0.005];
  }
  buildProps(d, L) {
    const T = this.torso, hR = this.armR.hand, hL = this.armL.hand;
    const props = d.props || [];
    if (L.sticker) {
      const star = add(T, G('star', () => {
        const s = new THREE.Shape();
        for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 0.45 : 1; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); }
        return new THREE.ExtrudeGeometry(s, { depth: 0.25, bevelEnabled: false });
      }), M(0xffc21f, { metalness: 0.6, roughness: 0.3, emissive: 0x553300 }), this.chest(0.62, -this.shoulderR * 0.45), 0.055);
    }
    if (props.includes('packing')) {
      // the famous bulge: a holstered toy pistol, front of the skinny jeans, a bit right of centre
      const b = this.bulge = group(T, [-this.hipR * 0.18, -0.03, this.hipR * 0.93]);
      add(b, SPH, this.mats.pants, [0, -0.02, -0.01], [0.105, 0.13, 0.09]);                    // denim strains heroically
      add(b, rbox(1, 1, 1, 0.2), M(0x3a2a1a), [0, 0.0, 0.05], [0.12, 0.15, 0.06]);           // holster
      add(b, rbox(1, 1, 1, 0.25), M(0x2a2a2a), [0, 0.11, 0.05], [0.06, 0.12, 0.05], [0.25, 0, 0]);  // grip
      add(b, CYL, M(0xff7a00, { emissive: 0x552200 }), [0, -0.09, 0.055], [0.03, 0.035, 0.03]);  // orange safety tip
      add(T, G('belt', () => new THREE.TorusGeometry(1, 0.06, 6, 28)), M(0x4a3020), [0, 0.04, 0], [this.hipR * 1.04, this.hipR * 1.04, this.hipR * 1.04], [Math.PI / 2, 0, 0]);
      add(T, BOX, M(0xd8b04a, { metalness: 0.7, roughness: 0.3 }), [0, 0.04, this.hipR * 1.06], [0.06, 0.04, 0.015]);
    }
    if (props.includes('fannypack')) {
      add(T, G('belt', () => new THREE.TorusGeometry(1, 0.06, 6, 28)), M(0x2a2a2a), [0, 0.06, 0], [this.hipR * 1.12, this.hipR * 1.12, this.hipR * 1.12], [Math.PI / 2, 0, 0]);
      add(T, rbox(1, 1, 1, 0.3), M(0x7a2ad8), [0, 0.06, this.hipR * 1.1], [0.24, 0.12, 0.09]);
    }
    if (props.includes('magnifier')) {
      const m = group(hR, [0, -0.04, 0.02]);
      add(m, CYL, M(0x7a4a2a), [0, -0.06, 0], [0.018, 0.12, 0.018]);
      const ring = group(m, [0, -0.17, 0]);
      ring.rotation.x = Math.PI / 2;
      add(ring, G('magring', () => new THREE.TorusGeometry(1, 0.15, 8, 24)), M(0xd8b04a, { metalness: 0.7, roughness: 0.3 }), [0, 0, 0], 0.07, [Math.PI / 2, 0, 0]);
      add(ring, G('lens', () => new THREE.CircleGeometry(1, 20)), new THREE.MeshStandardMaterial({ color: 0xbfe6ff, transparent: true, opacity: 0.5, roughness: 0.05, side: THREE.DoubleSide }), [0, 0, 0], 0.065, [Math.PI / 2, 0, 0]);
      this.magnifier = m;
    }
    if (props.includes('truck')) {
      const t = group(hR, [0, -0.06, 0.06]);
      add(t, rbox(1, 1, 1, 0.15), M(0xffc21f), [0, 0, -0.03], [0.1, 0.07, 0.12]);
      add(t, rbox(1, 1, 1, 0.15), M(0xe23b3b), [0, 0.02, 0.07], [0.09, 0.08, 0.08]);
      [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([x, z]) => add(t, CYL, M(0x222222), [x * 0.055, -0.04, z * 0.05], [0.025, 0.02, 0.025], [0, 0, Math.PI / 2]));
    }
    if (props.includes('lunchbox')) {
      const t = this.lunchbox = group(hR, [0, -0.1, 0.02]);
      add(t, rbox(1, 1, 1, 0.15), M(0xe23b3b), [0, -0.05, 0], [0.18, 0.13, 0.07]);
      add(t, G('handle', () => new THREE.TorusGeometry(1, 0.15, 6, 12, Math.PI)), M(0x333333), [0, 0.02, 0], 0.04);
    }
    if (props.includes('mug')) {
      const t = group(hR, [0, -0.05, 0.05]);
      add(t, CYL, M(0xffffff), [0, 0, 0], [0.045, 0.1, 0.045]);
      add(t, CYL, M(0x4a2a12), [0, 0.048, 0], [0.04, 0.006, 0.04]);
      add(t, G('mugh', () => new THREE.TorusGeometry(1, 0.25, 6, 12)), M(0xffffff), [0.05, 0, 0], 0.025, [0, 0, 0]);
    }
    if (props.includes('tongs')) {
      const t = group(hR, [0, -0.04, 0.03]);
      [-1, 1].forEach(s => add(t, BOX, M(0xbbbbbb, { metalness: 0.8, roughness: 0.3 }), [s * 0.015, -0.12, 0], [0.012, 0.26, 0.02], [0, 0, s * 0.08]));
    }
    if (props.includes('foamfinger')) {   // Cal foam finger. GO BEARS.
      const f = group(hR, [0, -0.02, 0.03]);
      const foam = M(0xfdb515, { roughness: 0.95 });
      add(f, rbox(1, 1, 1, 0.3), foam, [0, -0.06, 0.02], [0.17, 0.2, 0.08]);
      add(f, capsule(0.035, 0.2), foam, [0.02, -0.26, 0.04]);
      add(f, BOX, M(0x003262), [0, -0.06, 0.065], [0.09, 0.05, 0.01]);
    }
    if (props.includes('petri')) {   // a petri dish of worms, naturally
      const p = group(hR, [0, -0.05, 0.08]);
      add(p, CYL, new THREE.MeshStandardMaterial({ color: 0xdff4ff, transparent: true, opacity: 0.55, roughness: 0.05 }), [0, 0, 0], [0.11, 0.025, 0.11]);
      add(p, CYL, M(0xf3e6b0, { roughness: 0.9 }), [0, -0.004, 0], [0.1, 0.012, 0.1]);
      const worm = G('worm', () => new THREE.TorusGeometry(1, 0.25, 5, 10, Math.PI * 1.2));
      for (let i = 0; i < 5; i++) add(p, worm, M(0xe88a9a), [Math.cos(i * 1.3) * 0.05, 0.01, Math.sin(i * 1.3) * 0.05], 0.018, [Math.PI / 2, 0, i]);
    }
    if (props.includes('ball')) {
      const cv = document.createElement('canvas'); cv.width = 128; cv.height = 64;
      const g = cv.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 128, 64); g.fillStyle = '#111';
      for (let i = 0; i < 9; i++) { g.beginPath(); g.arc((i * 37) % 128, (i * 23) % 64, 7, 0, 7); g.fill(); }
      const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
      add(this.root, SPH, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.5 }), [0.3, 0.12, 0.3], 0.12);
    }
    if (props.includes('ipad')) {
      const ip = group(T, [0, this.torsoLen * 0.62, this.shoulderR + 0.2]);
      ip.rotation.x = -0.9;
      add(ip, rbox(1, 1, 1, 0.1), M(0x2a2a2e, { roughness: 0.3 }), [0, 0, 0], [0.27, 0.36, 0.02]);
      add(ip, G('ipadscr', () => new THREE.PlaneGeometry(1, 1)), new THREE.MeshBasicMaterial({ map: ipadScreen() }), [0, 0, 0.012], [0.24, 0.32, 1]);
    }
    if (props.includes('clipboard')) {
      const cb = group(T, [this.shoulderR * 0.1, this.torsoLen * 0.5, this.shoulderR + 0.1]);
      cb.rotation.set(-0.15, 0, 0.12);
      add(cb, BOX, M(0x9a6a3a), [0, 0, 0], [0.26, 0.34, 0.015]);
      add(cb, BOX, M(0xffffff), [0, -0.01, 0.009], [0.22, 0.28, 0.004]);
      add(cb, BOX, M(0xbbbbbb, { metalness: 0.8 }), [0, 0.16, 0.012], [0.1, 0.04, 0.02]);
    }
    if (props.includes('lanyard')) {
      add(T, G('lany', () => new THREE.TorusGeometry(1, 0.03, 6, 24, Math.PI)), M(0x2f6fe0), this.chest(0.88), [this.shoulderR * 0.55, this.torsoLen * 0.35, 1], [0, 0, Math.PI]);
      add(T, rbox(1, 1, 1, 0.2), M(0xffffff), this.chest(0.5, 0), [0.08, 0.1, 0.012]);
    }
    if (props.includes('brooch')) {
      add(T, G('heart', () => {
        const s = new THREE.Shape(); s.moveTo(0, -1); s.bezierCurveTo(1.4, 0, 0.9, 1.2, 0, 0.55); s.bezierCurveTo(-0.9, 1.2, -1.4, 0, 0, -1);
        return new THREE.ExtrudeGeometry(s, { depth: 0.3, bevelEnabled: false });
      }), M(0xffc21f, { metalness: 0.85, roughness: 0.25, emissive: 0x442200 }), this.chest(0.66, this.shoulderR * 0.45), 0.05);
    }
  }

  // ------------------------------------------------------------ helpers
  dispose() {   // free the per-person merged geometry (shared geometry/materials stay cached)
    this.root.traverse(o => { if (o.isMesh && o.geometry.userData.merged) o.geometry.dispose(); });
  }
  headY() { return this.legLen + this.torsoLen + 0.05 + this.R * 0.93; }
  // rain: a clear bubble umbrella. snow: a beanie (caps come off).
  setWeather(w) {
    this.weather = w;
    if (w === 'rain' && !this.umbrella) {
      const r = this.kid ? 0.55 : 0.72;
      this.umbrella = makeUmbrella(this.armL.hand, this.topY - (this.legLen + this.torsoLen * 0.43) + r * 0.3 + 0.1, r);
    }
    if (w === 'snow' && !this.beanie) this.beanie = makeBeanie(this.head, this.R);
    if (this.umbrella) this.umbrella.visible = w === 'rain';
    if (this.beanie) this.beanie.visible = w === 'snow';
    if (this.hatGroup) this.hatGroup.visible = w !== 'snow';
  }
  get pos() { return this.root.position; }
  headWorld(v = new THREE.Vector3()) { return this.head.getWorldPosition(v); }
  topWorld(v = new THREE.Vector3()) { v.set(0, this.topY + 0.15, 0); return this.root.localToWorld(v); }
  setPos(x, z) { this.root.position.set(x, 0, z); }
  face(x, z, instant = false) {
    const dx = x - this.root.position.x, dz = z - this.root.position.z;
    if (dx * dx + dz * dz < 1e-4) return;
    this.targetYaw = Math.atan2(dx, dz);
    if (instant) this.root.rotation.y = this.targetYaw;
  }
  faceYaw(y, instant = false) { this.targetYaw = y; if (instant) this.root.rotation.y = y; }
  setPose(p) { this.pose = p || this.basePose; }
  walkTo(x, z, speed = 2.2) {
    return new Promise(res => { this.path = { x, z, speed, res }; });
  }
  stopWalk() { if (this.path) { const r = this.path.res; this.path = null; r(); } }

  // ------------------------------------------------------------ animate
  update(dt, noahPos) {
    this.t += dt;
    const d = this.def, t = this.t;
    // scripted walking (NPCs)
    if (this.path) {
      const p = this.root.position, dx = this.path.x - p.x, dz = this.path.z - p.z, dist = Math.hypot(dx, dz);
      if (dist < 0.05) { this.speed = 0; const r = this.path.res; this.path = null; r(); }
      else {
        const step = Math.min(dist, this.path.speed * dt);
        p.x += dx / dist * step; p.z += dz / dist * step;
        this.targetYaw = Math.atan2(dx, dz);
        this.speed = this.path.speed;
      }
    }
    // turning (shortest way round)
    if (this.pointAt && !this.path) this.face(this.pointAt.x, this.pointAt.z);
    else if (d.watchNoah && noahPos && !this.path) this.face(noahPos.x, noahPos.z);
    let dy = this.targetYaw - this.root.rotation.y;
    dy = Math.atan2(Math.sin(dy), Math.cos(dy));
    this.root.rotation.y += dy * Math.min(1, dt * 8);

    // walk cycle
    const moving = this.speed > 0.1;
    if (moving) this.walkPhase += dt * (6 + this.speed * 2.5);
    const sw = moving ? Math.sin(this.walkPhase) : 0;
    const swAmt = moving ? 0.6 : 0;
    this.legs[0].rotation.x = THREE.MathUtils.lerp(this.legs[0].rotation.x, sw * swAmt, Math.min(1, dt * 14));
    this.legs[1].rotation.x = THREE.MathUtils.lerp(this.legs[1].rotation.x, -sw * swAmt, Math.min(1, dt * 14));
    if (this.pose === 'sit') { this.legs[0].rotation.x = this.legs[1].rotation.x = -1.45; }

    // body bob, breathing, fidget hops, fear shake, foot tap
    let by = moving ? Math.abs(Math.cos(this.walkPhase)) * 0.05 : 0;
    if (d.fidget && !moving && this.pose === 'idle') {
      this.hopT -= dt;
      if (this.hopT < 0) this.hopT = 2 + Math.random() * 4;
      if (this.hopT < 0.35) by += Math.sin((this.hopT / 0.35) * Math.PI) * 0.12;
    }
    by -= this.crouch * this.legLen * 0.35;
    this.body.position.y = by;
    this.body.position.x = this.shaking ? Math.sin(t * 70) * 0.03 * this.shaking : 0;
    this.torso.scale.y = 1 + Math.sin(t * 2.2) * 0.012;
    this.body.rotation.x = THREE.MathUtils.lerp(this.body.rotation.x, this.lean + this.crouch * 0.5, Math.min(1, dt * 8));
    if (d.footTap && !moving) this.legs[1].rotation.x = Math.max(0, Math.sin(t * 9)) * -0.15;
    if (this.bulge) {
      this.wobble = Math.max(0, this.wobble - dt * 1.5);
      const w = (moving ? 0.8 : 0) + this.wobble;
      this.bulge.rotation.z = Math.sin(t * 22) * 0.12 * w;
      this.bulge.scale.setScalar(1 + Math.abs(Math.sin(t * 22)) * 0.06 * w);
    }

    // arms -> pose
    const P = POSES[this.pose] || POSES.idle;
    const k = Math.min(1, dt * 10);
    const umb = this.umbrella?.visible && !['shock', 'cheer', 'sit'].includes(this.pose);
    this.arms.forEach(a => {
      const src = umb && a.s === 1 ? UMB_L : a.s === 1 ? P.l : P.r;
      let sx = src[0];
      if (moving && !(umb && a.s === 1) && (P.swing === true || (P.swing === 'l' && a.s === 1))) sx += (a.s === 1 ? -sw : sw) * 0.5;
      a.sh.rotation.x += (sx - a.sh.rotation.x) * k;
      a.sh.rotation.y += (src[1] - a.sh.rotation.y) * k;
      a.sh.rotation.z += (src[2] - a.sh.rotation.z) * k;
      let ex = src[3], ez = src[5];
      if (this.pose === 'pinch' && a.s === -1) ex += Math.sin(t * 14) * 0.25;
      if (this.pose === 'wave' && a.s === -1) ez += Math.sin(t * 10) * 0.5;
      if (this.pose === 'dig') ex += Math.sin(t * 16 + a.s) * 0.4;
      a.el.rotation.x += (ex - a.el.rotation.x) * k;
      a.el.rotation.y += (src[4] - a.el.rotation.y) * k;
      a.el.rotation.z += (ez - a.el.rotation.z) * k;
    });

    // keep the umbrella upright whatever the arm is doing
    if (this.umbrella?.visible) {
      this.armL.hand.getWorldQuaternion(_qa);
      this.root.getWorldQuaternion(_qb);
      this.umbrella.quaternion.copy(_qa.invert().multiply(_qb));
    }

    // head: look at target (Grandpa: always Noah), grandma: down at the iPad
    let hy = 0, hx = d.pose === 'ipad' && this.pose === 'ipad' ? 0.35 : 0;
    const lt = d.watchNoah ? noahPos : this.lookTarget;
    if (lt) {
      const hp = this.root.position;
      let yaw = Math.atan2(lt.x - hp.x, lt.z - hp.z) - this.root.rotation.y;
      yaw = Math.atan2(Math.sin(yaw), Math.cos(yaw));
      hy = THREE.MathUtils.clamp(yaw, -1.1, 1.1);
    }
    if (d.id === 'sammy' || d.id === 'giuseppe') hy += Math.sin(t * 1.3) * 0.08;
    this.head.rotation.y += (hy - this.head.rotation.y) * Math.min(1, dt * 6);
    this.head.rotation.x += (hx - this.head.rotation.x) * Math.min(1, dt * 6);
    this.head.rotation.z = this.talking ? Math.sin(t * 7) * 0.05 : Math.sin(t * 0.9 + this.walkPhase) * 0.02;

    // blink
    this.blinkT -= dt;
    if (this.blinkT < 0) { this.blink = 0.14; this.blinkT = 2 + Math.random() * 4; if (d.watchNoah) this.blinkT = 30; }
    if (this.blink > 0) this.blink -= dt;
    const eyeS = this.blink > 0 ? 0.12 : 1;
    this.eyes.forEach(e => e.scale.y = eyeS);

    // talking mouth
    if (this.talking) {
      this.mouthBase.visible = false; this.mouthOpen.visible = true;
      this.mouthOpen.scale.y = this.R * (0.04 + Math.abs(Math.sin(t * 17)) * 0.13);
    } else if (this.mouthOpen.visible && !this.forceOpen) {
      this.mouthBase.visible = true; this.mouthOpen.visible = false;
    }
    if (this.forceOpen) { this.mouthBase.visible = false; this.mouthOpen.visible = true; this.mouthOpen.scale.y = this.R * 0.16; }
  }
}

// ============================================================================
//  MONTE — a husky with one blue eye and one brown eye. Heart of gold.
//  Same interface as Person so the game can treat him like any suspect.
// ============================================================================
export class Dog {
  constructor(def, layer = {}) {
    this.def = def; this.layer = layer;
    this.root = new THREE.Group();
    this.root.userData.person = this;
    this.body = group(this.root);
    this.pose = 'idle'; this.basePose = 'idle';
    this.speed = 0; this.walkPhase = 0; this.targetYaw = 0; this.lookTarget = null;
    this.talking = false; this.shaking = 0; this.t = Math.random() * 10; this.path = null;
    this.blinkT = 2; this.blink = 0; this.wobble = 0; this.shakeT = 6 + Math.random() * 6;
    this.R = 0.25; this.legLen = 0.5; this.torsoLen = 0.3; this.kid = false;
    this.build();
    mergeStatic(this.root);
    this.root.traverse(o => { if (o.isMesh) o.userData.person = this; });
  }
  build() {
    const L = this.layer, d = this.def;
    const grey = M(0x6c717d, { roughness: 0.9 }), white = M(0xf3f3f5, { roughness: 0.9 });
    const T = this.torso = group(this.body, [0, 0.62, 0]);
    add(T, SPH, grey, [0, 0.04, 0], [0.3, 0.27, 0.5]);
    add(T, SPH, white, [0, -0.08, 0.06], [0.24, 0.2, 0.44]);
    const boot = M(SHOE_COL[L.shoes || 'red'], { roughness: 0.5 });
    this.legs = [[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([x, z]) => {
      const p = group(this.body, [x * 0.15, 0.52, z * 0.3]);
      add(p, capsule(0.065, 0.32), white, [0, -0.22, 0]);
      add(p, SPH, boot, [0, -0.47, 0.03], [0.085, 0.06, 0.115]);    // little doggy booties
      return p;
    });
    // fluffy curled husky tail
    const tail = this.tail = group(this.body, [0, 0.74, -0.42]);
    add(tail, G('dogtail', () => new THREE.TorusGeometry(0.15, 0.07, 8, 16, Math.PI * 1.3)), grey, [0, 0.13, -0.02], 1, [0, Math.PI / 2, -0.4]);
    add(tail, SPH, white, [0, 0.28, 0.06], 0.075);
    // head
    const head = this.head = group(this.body, [0, 0.92, 0.42]);
    add(head, SPH, grey, [0, 0, 0], [0.25, 0.23, 0.25]);
    add(head, SPH, white, [0, -0.05, 0.1], [0.21, 0.17, 0.17]);                // face mask
    add(head, SPH, white, [0, -0.08, 0.24], [0.11, 0.085, 0.15]);              // snout
    add(head, SPH, M(0x111111, { roughness: 0.3 }), [0, -0.04, 0.385], [0.045, 0.035, 0.035]);   // nose
    add(head, SPH, grey, [0, 0.13, 0.16], [0.045, 0.07, 0.06]);                // forehead stripe
    [-1, 1].forEach(s => {
      add(head, G('dogEar', () => new THREE.ConeGeometry(1, 2, 4)), grey, [s * 0.13, 0.25, -0.03], [0.08, 0.1, 0.05], [0, 0, -s * 0.22]);
      add(head, G('dogEar', () => new THREE.ConeGeometry(1, 2, 4)), M(0xffb3c0), [s * 0.13, 0.24, 0.0], [0.05, 0.07, 0.02], [0, 0, -s * 0.22]);
      add(head, SPH_L, white, [s * 0.09, 0.115, 0.19], [0.03, 0.02, 0.015]);   // husky eyebrow spots
    });
    // one BLUE eye, one BROWN eye (heterochromia!)
    this.eyes = [[1, 0x4fb8ff], [-1, 0x6b3a1a]].map(([s, col]) => {
      const e = group(head, [s * 0.095, 0.045, 0.2]);
      add(e, SPH, M(0xffffff, { roughness: 0.25 }), [0, 0, 0], [0.05, 0.056, 0.03]);
      add(e, SPH, M(col, { roughness: 0.3 }), [-s * 0.008, -0.004, 0.018], [0.036, 0.04, 0.02]);
      add(e, SPH_L, M(0x111111), [-s * 0.01, -0.006, 0.03], [0.018, 0.02, 0.01]);
      add(e, SPH_L, BASIC(0xffffff), [0.012, 0.014, 0.037], 0.009);
      return e;
    });
    // jaw with a derpy tongue hanging out (not very bright, heart of gold)
    const jaw = this.jaw = group(head, [0, -0.13, 0.2]);
    add(jaw, SPH, white, [0, -0.01, 0.06], [0.09, 0.04, 0.11]);
    add(jaw, SPH, M(0xff7a9a, { roughness: 0.5 }), [0.025, -0.045, 0.13], [0.04, 0.016, 0.075], [0.7, 0, 0.2]);
    // the bandana counts as his "shirt" + collar and tag
    const band = M(SHIRT_COL[d.shirt] ?? 0xffd23a, { roughness: 0.8, side: THREE.DoubleSide });
    add(this.body, G('bandana', () => new THREE.ConeGeometry(1, 1, 3)), band, [0, 0.72, 0.5], [0.2, 0.3, 0.07], [Math.PI + 0.35, Math.PI / 6, 0]);
    add(this.body, G('collar', () => new THREE.TorusGeometry(1, 0.13, 6, 20)), M(0x003262), [0, 0.85, 0.42], 0.17, [Math.PI / 2 + 0.6, 0, 0]);
    add(this.body, CYL, M(0xffc21f, { metalness: 0.7, roughness: 0.3 }), [0, 0.66, 0.565], [0.03, 0.008, 0.03], [Math.PI / 2 - 0.35, 0, 0]);
    if (L.sticker) add(this.body, G('star', () => {
      const s = new THREE.Shape();
      for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 0.45 : 1; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); }
      return new THREE.ExtrudeGeometry(s, { depth: 0.25, bevelEnabled: false });
    }), M(0xffc21f, { metalness: 0.6, roughness: 0.3, emissive: 0x553300 }), [0.06, 0.74, 0.56], 0.045, [0.35, 0, 0]);
    if (L.bandaid) {
      add(head, rbox(1, 1, 1, 0.3), M(0xf2c69a), [0, 0.0, 0.33], [0.11, 0.035, 0.03], [-0.6, 0, 0.5]);
    }
    if (L.hat) {
      const hc = M(L.hatColor ?? 0xe23b3b, { roughness: 0.7 });
      const hat = this.hatGroup = group(head, [0, 0.12, -0.02]);
      hat.rotation.x = -0.15;
      add(hat, G('hatdome', () => new THREE.SphereGeometry(1, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2)), hc, [0, 0, 0], [0.2, 0.17, 0.2]);
      add(hat, CYL, hc, [0, 0.01, 0.2], [0.13, 0.012, 0.1]);
    }
    this.topY = 1.32 + (L.hat ? 0.04 : 0);
  }
  // ---- same API as Person
  get pos() { return this.root.position; }
  headWorld(v = new THREE.Vector3()) { return this.head.getWorldPosition(v); }
  topWorld(v = new THREE.Vector3()) { v.set(0, this.topY + 0.15, 0.3); return this.root.localToWorld(v); }
  headY() { return 0.92; }
  setPos(x, z) { this.root.position.set(x, 0, z); }
  face(x, z, instant = false) {
    const dx = x - this.root.position.x, dz = z - this.root.position.z;
    if (dx * dx + dz * dz < 1e-4) return;
    this.targetYaw = Math.atan2(dx, dz);
    if (instant) this.root.rotation.y = this.targetYaw;
  }
  faceYaw(y, instant = false) { this.targetYaw = y; if (instant) this.root.rotation.y = y; }
  setPose(p) { this.pose = p || 'idle'; }
  walkTo(x, z, speed = 2.2) { return new Promise(res => { this.path = { x, z, speed, res }; }); }
  stopWalk() { if (this.path) { const r = this.path.res; this.path = null; r(); } }
  dispose() { this.root.traverse(o => { if (o.isMesh && o.geometry.userData.merged) o.geometry.dispose(); }); }
  setWeather(w) {
    this.weather = w;
    if (w === 'snow' && !this.beanie) { this.beanie = makeBeanie(this.head, 0.19); this.beanie.position.set(0, 0.1, -0.03); }
    if (this.beanie) this.beanie.visible = w === 'snow';
    if (this.hatGroup) this.hatGroup.visible = w !== 'snow';
  }
  update(dt, noahPos) {
    this.t += dt;
    const t = this.t;
    if (this.path) {
      const p = this.root.position, dx = this.path.x - p.x, dz = this.path.z - p.z, dist = Math.hypot(dx, dz);
      if (dist < 0.05) { this.speed = 0; const r = this.path.res; this.path = null; r(); }
      else {
        const step = Math.min(dist, this.path.speed * dt);
        p.x += dx / dist * step; p.z += dz / dist * step;
        this.targetYaw = Math.atan2(dx, dz); this.speed = this.path.speed;
      }
    }
    if (this.pointAt && !this.path) this.face(this.pointAt.x, this.pointAt.z);
    let dy = this.targetYaw - this.root.rotation.y;
    dy = Math.atan2(Math.sin(dy), Math.cos(dy));
    this.root.rotation.y += dy * Math.min(1, dt * 8);
    const moving = this.speed > 0.1;
    if (moving) this.walkPhase += dt * (8 + this.speed * 3);
    const sw = moving ? Math.sin(this.walkPhase) * 0.6 : 0;
    const legT = [sw, -sw, -sw, sw];
    if (this.pose === 'point') legT[0] = -1.3;          // pointer-dog stance: front paw up!
    this.legs.forEach((l, i) => l.rotation.x += (legT[i] - l.rotation.x) * Math.min(1, dt * 14));
    // body
    const near = noahPos && this.root.position.distanceTo(noahPos) < 2.5;
    let bodyRx = 0;
    if (this.pose === 'shock') bodyRx = -0.25;
    if (this.pose === 'point') bodyRx = 0.08;
    this.body.rotation.x += (bodyRx - this.body.rotation.x) * Math.min(1, dt * 8);
    this.body.position.y = moving ? Math.abs(Math.cos(this.walkPhase)) * 0.04 : Math.sin(t * 6) * 0.006;   // panting
    this.body.position.x = this.shaking ? Math.sin(t * 70) * 0.03 * this.shaking : 0;
    // shaking off the rain every so often
    this.body.rotation.z = 0;
    if (this.weather === 'rain' && !moving) {
      this.shakeT -= dt;
      if (this.shakeT < 0) this.shakeT = 7 + Math.random() * 6;
      if (this.shakeT < 0.7) this.body.rotation.z = Math.sin(t * 40) * 0.25 * (this.shakeT / 0.7);
    }
    // tail wag (faster near Noah or when talking)
    const wag = this.pose === 'point' ? 0 : this.talking || near ? 20 : 8;
    this.tail.rotation.z = Math.sin(t * wag) * (wag ? 0.45 : 0);
    // head look
    let hy = 0;
    const lt = this.pointAt || this.lookTarget || (near ? noahPos : null);
    if (lt) {
      let yaw = Math.atan2(lt.x - this.root.position.x, lt.z - this.root.position.z) - this.root.rotation.y;
      yaw = Math.atan2(Math.sin(yaw), Math.cos(yaw));
      hy = THREE.MathUtils.clamp(yaw, -0.9, 0.9);
    }
    this.head.rotation.y += (hy - this.head.rotation.y) * Math.min(1, dt * 6);
    this.head.rotation.z = this.pose === 'point' ? 0 : Math.sin(t * 0.7) * 0.18;   // the classic confused head tilt
    // mouth
    const jawT = this.talking ? Math.abs(Math.sin(t * 16)) * 0.55 : this.forceOpen ? 0.6 : 0.12 + Math.abs(Math.sin(t * 6)) * 0.06;
    this.jaw.rotation.x += (jawT - this.jaw.rotation.x) * Math.min(1, dt * 14);
    // blink
    this.blinkT -= dt;
    if (this.blinkT < 0) { this.blink = 0.12; this.blinkT = 2 + Math.random() * 4; }
    if (this.blink > 0) this.blink -= dt;
    this.eyes.forEach(e => e.scale.y = this.blink > 0 ? 0.15 : 1);
  }
}

// ============================================================================
//  THE WOLF (Levi's true form)
// ============================================================================
export class Wolf {
  constructor() {
    this.root = new THREE.Group();
    const fur = M(0x7d7f88, { roughness: 0.9 }), light = M(0xc9cbd2, { roughness: 0.9 }), dark = M(0x3c3d44);
    this.body = group(this.root, [0, 0.75, 0]);
    add(this.body, SPH, fur, [0, 0, 0], [0.42, 0.38, 0.65]);
    add(this.body, SPH, light, [0, -0.1, 0.25], [0.3, 0.28, 0.4]);
    this.legs = [];
    [[-1, 1], [1, 1], [-1, -1], [1, -1]].forEach(([x, z]) => {
      const p = group(this.body, [x * 0.22, -0.15, z * 0.38]);
      add(p, capsule(0.08, 0.45), fur, [0, -0.3, 0]);
      add(p, SPH, dark, [0, -0.6, 0.04], [0.1, 0.06, 0.13]);
      this.legs.push(p);
    });
    const tail = this.tail = group(this.body, [0, 0.1, -0.6]);
    add(tail, capsule(0.09, 0.45), fur, [0, 0.15, -0.15], 1, [-0.9, 0, 0]);
    add(tail, SPH, light, [0, 0.36, -0.42], [0.1, 0.12, 0.12]);
    const head = this.head = group(this.body, [0, 0.35, 0.62]);
    add(head, SPH, fur, [0, 0, 0], [0.3, 0.28, 0.3]);
    add(head, SPH, light, [0, -0.08, 0.25], [0.15, 0.12, 0.2]);
    add(head, SPH, dark, [0, -0.02, 0.43], [0.06, 0.05, 0.05]);
    const jaw = this.jaw = group(head, [0, -0.12, 0.12]);
    add(jaw, SPH, light, [0, -0.02, 0.15], [0.13, 0.06, 0.18]);
    [-1, 1].forEach(s => {
      add(head, G('ear', () => new THREE.ConeGeometry(1, 2, 4)), fur, [s * 0.16, 0.28, -0.02], [0.08, 0.1, 0.06], [0, 0, -s * 0.25]);
      add(head, SPH, M(0xffd23a, { emissive: 0x664400 }), [s * 0.12, 0.08, 0.24], [0.06, 0.05, 0.03]);
      add(head, SPH, BASIC(0x111111), [s * 0.12, 0.08, 0.265], [0.025, 0.035, 0.02]);
      add(head, G('fang', () => new THREE.ConeGeometry(1, 2, 6)), M(0xffffff), [s * 0.06, -0.15, 0.38], [0.02, 0.035, 0.02], [Math.PI, 0, 0]);
    });
    // Levi's tiny shirt, still on
    add(this.body, CYL, M(SHIRT_COL.yellow, { side: THREE.DoubleSide }), [0, 0, 0.1], [0.44, 0.5, 0.44], [Math.PI / 2, 0, 0]);
    this.root.traverse(o => { if (o.isMesh) o.castShadow = true; });
    this.mode = 'stand'; this.t = 0;
  }
  update(dt) {
    this.t += dt;
    const t = this.t;
    if (this.mode === 'howl') {
      this.head.rotation.x = -0.7; this.jaw.rotation.x = 0.4 + Math.sin(t * 20) * 0.1;
      this.body.rotation.x = -0.25;
    } else if (this.mode === 'eat') {
      this.body.rotation.x = 0.15;
      this.head.rotation.x = 0.7 + Math.abs(Math.sin(t * 12)) * 0.35;
      this.jaw.rotation.x = Math.abs(Math.sin(t * 12)) * 0.5;
    } else {
      this.head.rotation.x = Math.sin(t * 2) * 0.05; this.jaw.rotation.x = 0.1;
      this.body.rotation.x = 0;
    }
    this.tail.rotation.z = Math.sin(t * (this.mode === 'eat' ? 18 : 6)) * 0.5;
  }
}
