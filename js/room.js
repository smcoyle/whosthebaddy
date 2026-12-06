// ============================================================================
//  The daycare classroom: foam castle wall, big blue blocks (bumpable!),
//  cubbies, little table, sand table, snack shelf, hallway exit...
// ============================================================================
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { M, mergeStatic } from './characters.js';
import { sfx } from './audio.js';
import { HOTSPOTS } from './data.js';

export const ROOM = { minX: -9.7, maxX: 9.6, minZ: -6.55, maxZ: 7.0, doorZ: 1.35 };

export function add(parent, geo, mat, pos = [0, 0, 0], scale = 1, rot = [0, 0, 0], shadow = true) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(...pos);
  if (typeof scale === 'number') m.scale.setScalar(scale); else m.scale.set(...scale);
  m.rotation.set(...rot);
  m.castShadow = shadow; m.receiveShadow = true;
  parent.add(m);
  return m;
}
export const BOX = new THREE.BoxGeometry(1, 1, 1);
export const CYL = new THREE.CylinderGeometry(1, 1, 1, 24);
export const SPH = new THREE.SphereGeometry(1, 24, 16);
export const rb = (w, h, d, r = 0.05) => new RoundedBoxGeometry(w, h, d, 2, r);
export function canvasTex(w, h, draw, repeat) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  draw(cv.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); }
  return t;
}

// Base class for every place a mystery can happen. Subclasses override build(),
// setCrimes() and (optionally) update() / setWeather().
export class Room {
  constructor(scene) {
    this.scene = scene;
    this.group = new THREE.Group(); scene.add(this.group);
    this.colliders = [];     // AABBs: [minX, maxX, minZ, maxZ]
    this.blocks = [];
    this.hotspots = [];
    this.crimeProps = new THREE.Group(); this.group.add(this.crimeProps);
    this.t = 0;
    this.bounds = { ...ROOM };
    this.id = 'classroom'; this.label = 'Room 3';
    this.noahStart = [0, 4.4];
    this.lorenaPath = [[12.2, 5.5], [12.2, 0.2], [8.9, 0.2]];   // from offstage, through the door, inside
    this.exitText = "🚪 No leaving yet — there's a <b>baddy</b> to catch!";
    this.lighting = { bg: 0x1d1a2a, sky: 0xfff4e0, ground: 0x8a7a6a, hemi: 1.45, sun: 0xfff0d8, sunI: 2.1, fill: 0.5, exposure: 1.05 };
    this.build();
    mergeStatic(this.group);
  }
  build() { this.buildShell(); this.buildFurniture(); this.buildBlocks(); this.buildHotspots(HOTSPOTS); }
  box(minX, maxX, minZ, maxZ) { this.colliders.push([minX, maxX, minZ, maxZ]); }
  setActive(on) { this.group.visible = on; }
  update(dt) {}               // weather etc.
  setWeather() {}
  isExit(o, v) { return o.x > this.bounds.maxX - 0.4 && Math.abs(o.z) < this.bounds.doorZ && v.x > 0.5; }
  // a pushable thing (blocks, toy cars, hula hoops, mop buckets...)
  addBlock(m, { h, r, x, z, yaw = 0, rot = [0, 0, 0], yOff = 0, kind = 'toy' }) {
    m.userData.keep = true; m.castShadow = true;
    if (!m.parent) this.group.add(m);
    const b = { m, kind, h, r, x, z, y: h / 2, vx: 0, vz: 0, vy: 0, yaw, spin: 0, on: null, falling: false,
      tilt: new THREE.Vector2(), tiltV: new THREE.Vector2(), baseRot: rot, yOff, cool: 0 };
    this.blocks.push(b); this.syncBlock(b);
    return b;
  }

  // ------------------------------------------------------------------ shell
  buildShell() {
    const g = this.group;
    // floor: soft classroom linoleum
    const floorTex = canvasTex(512, 512, (c, w, h) => {
      c.fillStyle = '#efe4cf'; c.fillRect(0, 0, w, h);
      const cols = ['#f3e9d6', '#e8dcc3'];
      for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { c.fillStyle = cols[(x + y) % 2]; c.fillRect(x * 128, y * 128, 128, 128); }
      c.strokeStyle = 'rgba(0,0,0,0.06)'; c.lineWidth = 2;
      for (let i = 0; i <= 4; i++) { c.beginPath(); c.moveTo(i * 128, 0); c.lineTo(i * 128, h); c.stroke(); c.beginPath(); c.moveTo(0, i * 128); c.lineTo(w, i * 128); c.stroke(); }
      for (let i = 0; i < 400; i++) { c.fillStyle = `rgba(120,90,60,${Math.random() * 0.05})`; c.fillRect(Math.random() * w, Math.random() * h, 3, 3); }
    }, [7, 6]);
    const floor = add(g, new THREE.PlaneGeometry(1, 1), new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.85 }), [0, 0, 1], [21, 17, 1], [-Math.PI / 2, 0, 0], false);
    floor.name = 'floor';
    this.floor = floor;
    // hallway floor
    add(g, new THREE.PlaneGeometry(1, 1), M(0xbfc7cf, { roughness: 0.6 }), [12, 0.002, 0], [4.4, 16, 1], [-Math.PI / 2, 0, 0], false);

    // rug under the table: a big alphabet rug
    const rugTex = canvasTex(1024, 640, (c, w, h) => {
      const cols = ['#ff6b6b', '#ffb84d', '#ffe066', '#7bd389', '#5aa7ff', '#b58cff'];
      c.fillStyle = '#2f5fae'; c.fillRect(0, 0, w, h);
      const cw = w / 8, ch = h / 5;
      const L = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
      let k = 0;
      for (let y = 0; y < 5; y++) for (let x = 0; x < 8; x++) {
        const edge = y === 0 || y === 4 || x === 0 || x === 7;
        c.fillStyle = edge ? cols[(x + y) % 6] : '#3f73c8';
        c.fillRect(x * cw + 6, y * ch + 6, cw - 12, ch - 12);
        if (edge && k < 26) { c.fillStyle = '#fff'; c.font = '900 70px Nunito, Arial'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(L[k++], x * cw + cw / 2, y * ch + ch / 2 + 4); }
      }
    });
    add(g, new THREE.PlaneGeometry(1, 1), new THREE.MeshStandardMaterial({ map: rugTex, roughness: 1 }), [0, 0.01, 0.3], [6.8, 4.25, 1], [-Math.PI / 2, 0, 0], false);

    // back wall behind the castle
    const wallMat = M(0xf6ead2, { roughness: 0.95 });
    add(g, BOX, wallMat, [0, 2.6, -7.55], [22, 5.2, 0.2], [0, 0, 0], false);
    // windows above the castle
    for (const x of [-6, 0, 6]) {
      add(g, BOX, M(0xffffff), [x, 4.1, -7.43], [2.4, 1.5, 0.06], [0, 0, 0], false);
      add(g, BOX, M(0xbfe6ff, { emissive: 0x6fa8d8, emissiveIntensity: 0.45 }), [x, 4.1, -7.4], [2.2, 1.3, 0.06], [0, 0, 0], false);
      add(g, BOX, M(0xffffff), [x, 4.1, -7.36], [0.08, 1.3, 0.04], [0, 0, 0], false);
    }

    // ---- the FOAM CASTLE WALL (top of screen)
    const foamCols = [0xff9aa2, 0xffc48a, 0xfff08a, 0xa8e6a3, 0x9fd3ff, 0xc9b6ff];
    const foamMats = foamCols.map(c => M(c, { roughness: 1 }));
    const brick = rb(1.18, 0.56, 0.7, 0.12);
    const z0 = -6.95;
    for (let row = 0; row < 4; row++) {
      for (let i = 0; i < 18; i++) {
        const x = -10 + 0.6 + i * 1.2 + (row % 2 ? 0.6 : 0);
        if (x > 9.9) continue;
        if (row < 3 && Math.abs(x) < 1.0) continue;    // the gate
        add(g, brick, foamMats[(i + row * 2) % 6], [x, 0.3 + row * 0.58, z0]);
      }
    }
    // merlons (crenellations)
    const merlon = rb(0.9, 0.7, 0.7, 0.12);
    for (let i = 0; i < 11; i++) add(g, merlon, foamMats[(i * 2) % 6], [-9.4 + i * 1.88, 2.67, z0]);
    // gate arch (painted foam) + towers
    add(g, new THREE.TorusGeometry(0.95, 0.28, 10, 24, Math.PI), foamMats[5], [0, 1.6, z0], 1);
    add(g, BOX, M(0x8a5a3a, { roughness: 1 }), [0, 0.8, z0 - 0.25], [1.6, 1.6, 0.1]);   // drawbridge door
    add(g, CYL, foamMats[4], [-9.4, 1.6, -6.6], [0.75, 3.2, 0.75]);
    add(g, new THREE.ConeGeometry(0.95, 1.2, 16), foamMats[0], [-9.4, 3.8, -6.6]);
    add(g, CYL, foamMats[3], [9.3, 1.6, -6.6], [0.75, 3.2, 0.75]);
    add(g, new THREE.ConeGeometry(0.95, 1.2, 16), foamMats[1], [9.3, 3.8, -6.6]);
    // pennant banner
    for (let i = 0; i < 16; i++) {
      add(g, new THREE.ConeGeometry(0.18, 0.4, 3), foamMats[i % 6], [-7.5 + i, 3.55 - Math.sin((i / 15) * Math.PI) * 0.3, -6.55], 1, [Math.PI, 0, 0]);
    }
    this.box(-10, 10, -8, -6.55);

    // ---- left wall
    const leftMat = M(0xfff1c9, { roughness: 0.95 });
    add(g, BOX, leftMat, [-10.1, 1.9, 0], [0.2, 3.8, 15.5], [0, 0, 0], false);
    add(g, BOX, M(0x9fd3ff, { roughness: 1 }), [-9.98, 0.25, 0], [0.04, 0.5, 15.5], [0, 0, 0], false);   // baseboard stripe
    // posters
    const poster = (z, draw) => add(g, new THREE.PlaneGeometry(1.5, 1.1), new THREE.MeshStandardMaterial({ map: canvasTex(300, 220, draw) }), [-9.97, 2.3, z], 1, [0, Math.PI / 2, 0], false);
    poster(-2.6, (c, w, h) => {
      c.fillStyle = '#fff'; c.fillRect(0, 0, w, h); c.fillStyle = '#2f5fae'; c.font = '900 30px Nunito, Arial'; c.textAlign = 'center'; c.fillText('OUR FEELINGS', w / 2, 36);
      ['#ffd23a', '#5aa7ff', '#ff5446', '#7bd389'].forEach((col, i) => {
        const x = 45 + i * 70; c.fillStyle = col; c.beginPath(); c.arc(x, 120, 28, 0, 7); c.fill();
        c.fillStyle = '#222'; c.beginPath(); c.arc(x - 9, 112, 4, 0, 7); c.arc(x + 9, 112, 4, 0, 7); c.fill();
        c.strokeStyle = '#222'; c.lineWidth = 3; c.beginPath();
        if (i === 0) c.arc(x, 122, 12, 0.2, Math.PI - 0.2); else if (i === 1) c.arc(x, 140, 12, Math.PI + 0.3, -0.3); else if (i === 2) { c.moveTo(x - 10, 135); c.lineTo(x + 10, 130); } else c.arc(x, 126, 8, 0, 7);
        c.stroke();
      });
      c.fillStyle = '#555'; c.font = '700 18px Nunito, Arial'; c.fillText('happy  sad  mad  wow', w / 2, 190);
    });
    poster(0.4, (c, w, h) => {
      c.fillStyle = '#fffbe8'; c.fillRect(0, 0, w, h); c.fillStyle = '#e23b3b'; c.font = '900 28px Nunito, Arial'; c.textAlign = 'center'; c.fillText('CLASS RULES', w / 2, 34);
      c.fillStyle = '#333'; c.font = '700 20px Nunito, Arial';
      ['1. Be kind', '2. Gentle hands', '3. No baddies', '4. Clean up!'].forEach((s, i) => c.fillText(s, w / 2, 80 + i * 34));
    });

    // ---- front wall (only shown during close-up cutscene shots, so it never blocks the play view)
    const fw = this.frontWall = new THREE.Group(); g.add(fw);
    const frontMat = M(0xfde3e3, { roughness: 0.95 });
    add(fw, BOX, frontMat, [0, 2.0, 8.2], [21, 4.0, 0.2], [0, 0, 0], false);
    add(fw, BOX, M(0x9fd3ff, { roughness: 1 }), [0, 0.25, 8.08], [21, 0.5, 0.04], [0, 0, 0], false);
    for (const x of [-6.5, 6.5]) {
      add(fw, BOX, M(0xffffff), [x, 2.3, 8.08], [2.6, 1.6, 0.06], [0, 0, 0], false);
      add(fw, BOX, M(0xbfe6ff, { emissive: 0x6fa8d8, emissiveIntensity: 0.45 }), [x, 2.3, 8.05], [2.4, 1.4, 0.06], [0, 0, 0], false);
    }
    add(fw, new THREE.PlaneGeometry(4.2, 1.6), new THREE.MeshStandardMaterial({ map: canvasTex(420, 160, (c, w, h) => {
      c.fillStyle = '#c8955a'; c.fillRect(0, 0, w, h);
      const cols = ['#ffd23a', '#ff8fc4', '#9fd3ff', '#c8f0a0', '#ffb84d'];
      for (let i = 0; i < 8; i++) { c.fillStyle = cols[i % 5]; c.save(); c.translate(30 + i * 50, 40 + (i % 2) * 60); c.rotate((i % 3 - 1) * 0.12); c.fillRect(0, 0, 42, 52); c.fillStyle = '#e23b3b'; c.beginPath(); c.arc(21, 22, 9, 0, 7); c.fill(); c.restore(); }
      c.fillStyle = '#fff'; c.font = '900 22px Nunito, Arial'; c.textAlign = 'center'; c.fillText('OUR FRIENDS', w / 2, 24);
    }) }), [0, 2.3, 8.09], 1, [0, Math.PI, 0], false);
    add(g, new THREE.PlaneGeometry(1, 1), new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.85 }), [0, -0.001, 9], [21, 3, 1], [-Math.PI / 2, 0, 0], false);
    fw.visible = false;

    // ---- right wall with the doorway to the hallway
    const rightMat = M(0xdff3e8, { roughness: 0.95 });
    const dz = ROOM.doorZ;
    add(g, BOX, rightMat, [10.1, 1.9, (-7.6 - dz) / 2], [0.2, 3.8, 7.6 - dz], [0, 0, 0], false);
    add(g, BOX, rightMat, [10.1, 1.9, (7.8 + dz) / 2], [0.2, 3.8, 7.8 - dz], [0, 0, 0], false);
    add(g, BOX, rightMat, [10.1, 3.4, 0], [0.2, 0.8, dz * 2], [0, 0, 0], false);
    const frame = M(0xffb84d);
    add(g, BOX, frame, [10.0, 1.5, -dz], [0.3, 3.0, 0.12]);
    add(g, BOX, frame, [10.0, 1.5, dz], [0.3, 3.0, 0.12]);
    add(g, BOX, frame, [10.0, 3.0, 0], [0.3, 0.14, dz * 2 + 0.12]);
    // open door swung into the hallway
    add(g, BOX, M(0x9a6a3a), [10.75, 1.4, -dz - 0.05], [1.3, 2.8, 0.08], [0, 0, 0]);
    // EXIT sign
    add(g, new THREE.PlaneGeometry(0.9, 0.35), new THREE.MeshBasicMaterial({ map: canvasTex(180, 70, (c, w, h) => { c.fillStyle = '#c62828'; c.fillRect(0, 0, w, h); c.fillStyle = '#fff'; c.font = '900 46px Arial'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('EXIT', w / 2, h / 2 + 2); }) }), [9.98, 3.35, 0], 1, [0, -Math.PI / 2, 0], false);
    // hallway: far wall with lockers & bulletin board
    add(g, BOX, M(0xe9e4f2, { roughness: 0.95 }), [14.1, 1.9, 0], [0.2, 3.8, 16], [0, 0, 0], false);
    for (let i = 0; i < 10; i++) {
      const z = -6 + i * 1.2;
      if (Math.abs(z) < 1.6) continue;
      add(g, BOX, M([0x5aa7ff, 0xff8a26, 0x7bd389][i % 3], { roughness: 0.6 }), [13.75, 1.1, z], [0.5, 2.2, 1.05]);
    }
    add(g, BOX, M(0xc8955a), [13.95, 1.9, 0], [0.08, 1.2, 2.2]);
    // coat hooks on the right wall
    for (let i = 0; i < 4; i++) {
      const z = -5.0 + i * 0.75;
      add(g, CYL, M(0x888888, { metalness: 0.7 }), [9.85, 1.9, z], [0.03, 0.25, 0.03], [0, 0, Math.PI / 2]);
      add(g, rb(0.18, 0.7, 0.45, 0.08), M([0xe23b3b, 0x3d7fe0, 0xffd23a, 0x8f5ad8][i]), [9.8, 1.45, z]);
    }
  }

  // ------------------------------------------------------------------ furniture
  buildFurniture() {
    const g = this.group;
    const wood = M(0xd9a86a, { roughness: 0.7 }), woodDark = M(0xb07a45, { roughness: 0.8 });
    // little table in the middle
    add(g, rb(3.0, 0.12, 1.8, 0.05), M(0xf6efe2, { roughness: 0.5 }), [0, 0.62, 0]);
    add(g, rb(3.06, 0.06, 1.86, 0.03), M(0x5aa7ff), [0, 0.54, 0]);
    [[-1.35, -0.75], [1.35, -0.75], [-1.35, 0.75], [1.35, 0.75]].forEach(([x, z], i) => add(g, CYL, M([0xe23b3b, 0xffd23a, 0x3dae4a, 0x8f5ad8][i]), [x, 0.27, z], [0.07, 0.54, 0.07]));
    this.box(-1.55, 1.55, -0.95, 0.95);
    // tiny chairs
    const chairCols = [0xe23b3b, 0x3d7fe0, 0xffd23a, 0x3dae4a, 0xff8a26, 0x8f5ad8];
    [[-0.85, -1.35, 0], [0.85, -1.35, 0], [-0.85, 1.35, Math.PI], [0.85, 1.35, Math.PI], [-2.05, 0, Math.PI / 2], [2.05, 0, -Math.PI / 2]].forEach(([x, z, r], i) => {
      const c = new THREE.Group(); c.position.set(x, 0, z); c.rotation.y = r; g.add(c);
      const m = M(chairCols[i], { roughness: 0.4 });
      add(c, rb(0.5, 0.06, 0.5, 0.02), m, [0, 0.36, 0]);
      add(c, rb(0.5, 0.42, 0.06, 0.02), m, [0, 0.58, -0.24]);
      [[-0.2, -0.2], [0.2, -0.2], [-0.2, 0.2], [0.2, 0.2]].forEach(([a, b]) => add(c, CYL, M(0x999999, { metalness: 0.6 }), [a, 0.18, b], [0.025, 0.36, 0.025]));
    });

    // cubbies against the left wall, toward the bottom
    const cub = new THREE.Group(); cub.position.set(-9.55, 0, 4.8); g.add(cub);
    add(cub, BOX, wood, [0, 0.9, 0], [0.75, 1.8, 4.1]);
    const bins = [0xff6b6b, 0xffb84d, 0xffe066, 0x7bd389, 0x5aa7ff, 0xb58cff];
    for (let r = 0; r < 3; r++) for (let c = 0; c < 5; c++) {
      const z = -1.6 + c * 0.8, y = 0.35 + r * 0.56;
      add(cub, BOX, woodDark, [0.12, y, z], [0.62, 0.46, 0.7], [0, 0, 0], false);
      if ((r + c) % 3 !== 1) add(cub, rb(0.4, 0.36, 0.5, 0.08), M(bins[(r * 5 + c) % 6]), [0.28, y - 0.02, z]);
    }
    add(cub, BOX, wood, [0.38, 1.82, 0], [0.04, 0.06, 4.1]);
    this.box(-10, -9.1, 2.7, 6.9);

    // reading corner: beanbag + rug
    add(g, new THREE.CircleGeometry(1.4, 32), M(0xb58cff, { roughness: 1 }), [-8.1, 0.012, -5.2], 1, [-Math.PI / 2, 0, 0], false);
    add(g, SPH, M(0xff7a6b, { roughness: 0.95 }), [-8.6, 0.4, -5.7], [0.9, 0.45, 0.85]);
    add(g, SPH, M(0x5aa7ff, { roughness: 0.95 }), [-7.3, 0.35, -5.9], [0.75, 0.38, 0.7]);
    this.box(-9.5, -6.6, -6.6, -5.0);

    // bookshelf (low, against the castle)
    const bs = new THREE.Group(); bs.position.set(-2.8, 0, -6.25); g.add(bs);
    add(bs, BOX, wood, [0, 0.55, 0], [2.2, 1.1, 0.55]);
    for (let s = 0; s < 2; s++) for (let i = 0; i < 9; i++) {
      add(bs, BOX, M(bins[(i + s) % 6]), [-0.9 + i * 0.22, 0.32 + s * 0.48, 0.18], [0.16, 0.36 - (i % 3) * 0.05, 0.3]);
    }
    this.box(-3.95, -1.65, -6.6, -5.9);

    // snack shelf
    const sn = new THREE.Group(); sn.position.set(3.9, 0, -6.25); g.add(sn);
    add(sn, BOX, M(0xffffff, { roughness: 0.6 }), [0, 0.6, 0], [2.2, 1.2, 0.55]);
    add(sn, BOX, M(0xffb84d), [0, 1.22, 0], [2.24, 0.05, 0.6]);
    for (let i = 0; i < 5; i++) {
      add(sn, rb(0.32, 0.42, 0.22, 0.03), M([0xff8a26, 0x3dae4a, 0xe23b3b, 0xffd23a, 0x5aa7ff][i]), [-0.8 + i * 0.4, 1.46, 0.05]);
      add(sn, rb(0.14, 0.22, 0.1, 0.02), M([0xff8fc4, 0x7bd389, 0xffe066][i % 3]), [-0.8 + i * 0.4, 0.4, 0.2]);
    }
    add(sn, new THREE.PlaneGeometry(1.4, 0.3), new THREE.MeshBasicMaterial({ map: canvasTex(280, 60, (c, w, h) => { c.fillStyle = '#fff'; c.fillRect(0, 0, w, h); c.fillStyle = '#e23b3b'; c.font = '900 40px Nunito, Arial'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('SNACKS', w / 2, h / 2 + 2); }) }), [0, 0.9, 0.28], 1, [0, 0, 0], false);
    this.box(2.75, 5.05, -6.6, -5.9);

    // sand table
    const st = new THREE.Group(); st.position.set(6.5, 0, -3.5); g.add(st);
    add(st, BOX, wood, [0, 0.62, 0], [2.3, 0.3, 1.3]);
    add(st, BOX, M(0xf0d58a, { roughness: 1 }), [0, 0.775, 0], [2.1, 0.02, 1.1], [0, 0, 0], false);
    [[-1, -0.55], [1, -0.55], [-1, 0.55], [1, 0.55]].forEach(([x, z]) => add(st, BOX, woodDark, [x, 0.25, z], [0.1, 0.5, 0.1]));
    add(st, CYL, M(0xe23b3b), [0.6, 0.88, 0.2], [0.13, 0.2, 0.13]);   // bucket
    add(st, BOX, M(0x3d7fe0), [-0.5, 0.8, -0.1], [0.5, 0.03, 0.12], [0, 0.6, 0]);   // shovel
    this.sandTable = st;
    this.box(5.3, 7.7, -4.2, -2.8);

    // easel
    const ea = new THREE.Group(); ea.position.set(7.6, 0, 5.5); ea.rotation.y = -0.5; g.add(ea);
    add(ea, BOX, woodDark, [-0.45, 0.8, 0], [0.06, 1.7, 0.06], [0.15, 0, 0.1]);
    add(ea, BOX, woodDark, [0.45, 0.8, 0], [0.06, 1.7, 0.06], [0.15, 0, -0.1]);
    add(ea, new THREE.PlaneGeometry(1.0, 0.8), new THREE.MeshStandardMaterial({ map: canvasTex(200, 160, (c, w, h) => {
      c.fillStyle = '#fff'; c.fillRect(0, 0, w, h);
      c.fillStyle = '#ffd23a'; c.beginPath(); c.arc(160, 35, 22, 0, 7); c.fill();
      c.fillStyle = '#c9481f'; c.beginPath(); c.arc(70, 70, 22, Math.PI, 0); c.fill();
      c.fillStyle = '#ffdcc4'; c.beginPath(); c.arc(70, 78, 18, 0, 7); c.fill();
      c.fillStyle = '#2c4a8a'; c.fillRect(55, 96, 30, 40);
      c.fillStyle = '#3dae4a'; c.fillRect(0, 140, w, 20);
      c.fillStyle = '#222'; c.font = '700 16px Nunito'; c.fillText('ME', 60, 154);
    }) }), [0, 1.15, 0.1], 1, [-0.15, 0, 0]);
    this.box(7.0, 8.2, 5.0, 6.0);

    // trash can
    add(g, CYL, M(0x6a7a8a, { metalness: 0.3 }), [9.2, 0.45, 6.3], [0.38, 0.9, 0.38]);
    add(g, CYL, M(0x55606b), [9.2, 0.92, 6.3], [0.41, 0.06, 0.41]);
    this.box(8.75, 9.7, 5.85, 6.75);

    // nap mats
    const matCols = [0x5aa7ff, 0xff8fc4, 0x7bd389, 0xffd23a, 0xb58cff];
    for (let i = 0; i < 5; i++) add(g, rb(1.6, 0.08, 0.8, 0.03), M(matCols[i]), [-2.4 + (i % 2) * 0.05, 0.05 + i * 0.09, 6.3 + (i % 3) * 0.04]);
    this.box(-3.25, -1.55, 5.85, 6.75);
  }

  // ------------------------------------------------------------------ big blue foam blocks
  buildBlocks() {
    const g = this.group;
    // grey foam play mat
    add(g, rb(5.2, 0.05, 6.6, 0.02), M(0x9aa7b4, { roughness: 1 }), [-6.8, 0.02, -1.2], 1, [0, 0, 0], false);
    const blue = M(0x2f7fe8, { roughness: 0.85 }), blue2 = M(0x2a6fd0, { roughness: 0.85 });
    const shapes = {
      brick: { geo: rb(1.0, 0.36, 0.5, 0.08), h: 0.36, r: 0.45 },
      long: { geo: rb(1.5, 0.3, 0.36, 0.08), h: 0.3, r: 0.6 },
      cube: { geo: rb(0.5, 0.5, 0.5, 0.08), h: 0.5, r: 0.3 },
      cyl: { geo: new THREE.CylinderGeometry(0.2, 0.2, 0.9, 20), h: 0.4, r: 0.38, rot: [0, 0, Math.PI / 2] },
      arch: { geo: new THREE.TorusGeometry(0.4, 0.14, 10, 18, Math.PI), h: 0.54, r: 0.45, rot: [0, 0, 0], yOff: -0.27 },
    };
    const place = (kind, x, z, yaw = 0, on = null) => {
      const s = shapes[kind];
      const m = add(g, s.geo, Math.random() < 0.5 ? blue : blue2, [x, 0, z]);
      m.userData.keep = true;
      const b = { m, kind, h: s.h, r: s.r, x, z, y: s.h / 2, vx: 0, vz: 0, vy: 0, yaw, spin: 0, on, falling: false,
        tilt: new THREE.Vector2(), tiltV: new THREE.Vector2(), baseRot: s.rot || [0, 0, 0], yOff: s.yOff || 0, cool: 0 };
      if (on) { b.y = on.y + on.h / 2 + s.h / 2; b.offX = x - on.x; b.offZ = z - on.z; }
      this.blocks.push(b);
      return b;
    };
    // a little wall someone was building
    const w1 = place('brick', -7.6, -3.4, 0), w2 = place('brick', -6.55, -3.4, 0), w3 = place('brick', -5.5, -3.4, 0);
    place('brick', -7.1, -3.4, 0, w1); place('brick', -6.05, -3.4, 0, w2);
    place('cube', -6.6, -3.4, 0.2, w2 && this.blocks[this.blocks.length - 1]);
    // a tower
    const t1 = place('cube', -8.4, 0.9, 0.3), t2 = place('cube', -8.4, 0.9, 0.1, t1);
    place('cube', -8.4, 0.9, 0.5, t2);
    // scattered pieces
    [['long', -5.3, 0.6, 0.6], ['cyl', -6.4, 1.5, 1.2], ['brick', -8.6, -1.4, 2.2], ['cube', -5.1, -1.6, 0.4], ['arch', -7.3, -1.0, 0.3],
     ['cyl', -4.9, -2.6, 0.2], ['brick', -7.7, 1.8, -0.4], ['long', -8.8, -2.6, 1.57], ['cube', -6.0, 0.0, 0.9], ['arch', -4.8, 1.6, -0.6]]
      .forEach(([k, x, z, y]) => place(k, x, z, y));
    this.blocks.forEach(b => this.syncBlock(b));
  }
  syncBlock(b) {
    b.m.position.set(b.x, b.y + b.yOff, b.z);
    b.m.rotation.set(b.baseRot[0] + b.tilt.x, b.yaw, b.baseRot[2] + b.tilt.y, 'YXZ');
  }
  // pushers: [{x, z, r, vx, vz}]
  updateBlocks(dt, pushers) {
    const B = this.blocks;
    for (const b of B) {
      b.cool -= dt;
      // stacked block loses its support?
      if (b.on && !b.falling) {
        const s = b.on;
        if (s.falling || Math.hypot(b.x - (s.x + b.offX), b.z - (s.z + b.offZ)) > 0.05) {
          // ride along with the support a bit, then topple if it moved too far
          const drift = Math.hypot(s.x + b.offX - b.x, s.z + b.offZ - b.z);
          if (drift > 0.32 || s.falling) { b.falling = true; b.on = null; b.vy = 0.5; b.vx += (s.vx || 0) * 0.4 + (Math.random() - 0.5); b.vz += (s.vz || 0) * 0.4 + (Math.random() - 0.5); b.tiltV.set((Math.random() - 0.5) * 8, (Math.random() - 0.5) * 8); }
        }
      }
      if (b.falling) {
        b.vy -= 18 * dt; b.y += b.vy * dt;
        b.tilt.x += b.tiltV.x * dt; b.tilt.y += b.tiltV.y * dt;
        const rest = b.h / 2;
        if (b.y <= rest) {
          b.y = rest; b.falling = false; b.vy = 0;
          b.tilt.set(Math.round(b.tilt.x / (Math.PI / 2)) * (Math.PI / 2), 0);
          if (b.kind === 'cyl' || b.kind === 'arch') b.tilt.set(0, 0);
          if (b.kind !== 'cube') b.tilt.set(0, 0);
          sfx.thock(0.9);
        }
      }
      if (b.on) continue;
      // pushed by Noah
      for (const p of pushers) {
        const dx = b.x - p.x, dz = b.z - p.z, d = Math.hypot(dx, dz), min = b.r + p.r;
        if (d < min && d > 1e-4) {
          const nx = dx / d, nz = dz / d, push = min - d;
          b.x += nx * push; b.z += nz * push;
          const vn = Math.max(0, p.vx * nx + p.vz * nz);
          b.vx += nx * (vn * 1.4 + 0.6); b.vz += nz * (vn * 1.4 + 0.6);
          b.spin += (p.vx * nz - p.vz * nx) * 0.6;
          if (b.cool <= 0 && vn > 0.5) { sfx.thock(Math.min(1, vn / 3)); b.cool = 0.25; }
        }
      }
    }
    // block vs block
    for (let i = 0; i < B.length; i++) for (let j = i + 1; j < B.length; j++) {
      const a = B[i], b = B[j];
      if (a.on || b.on || a.falling || b.falling) continue;
      const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz), min = (a.r + b.r) * 0.85;
      if (d < min && d > 1e-4) {
        const nx = dx / d, nz = dz / d, push = (min - d) / 2;
        a.x -= nx * push; a.z -= nz * push; b.x += nx * push; b.z += nz * push;
        const rv = (b.vx - a.vx) * nx + (b.vz - a.vz) * nz;
        if (rv < 0) {
          a.vx += nx * rv * 0.8; a.vz += nz * rv * 0.8; b.vx -= nx * rv * 0.8; b.vz -= nz * rv * 0.8;
          if (-rv > 1 && a.cool <= 0) { sfx.thock(Math.min(1, -rv / 3) * 0.7); a.cool = 0.2; }
        }
      }
    }
    // integrate, friction, walls & furniture
    for (const b of B) {
      if (!b.on) {
        b.x += b.vx * dt; b.z += b.vz * dt; b.yaw += b.spin * dt;
        const f = Math.pow(0.04, dt);
        b.vx *= f; b.vz *= f; b.spin *= f;
        const r = b.r * 0.8;
        const B0 = this.bounds;
        if (b.x < B0.minX + r) { b.x = B0.minX + r; b.vx = Math.abs(b.vx) * 0.4; }
        if (b.x > B0.maxX - r) { b.x = B0.maxX - r; b.vx = -Math.abs(b.vx) * 0.4; }
        if (b.z < B0.minZ + r) { b.z = B0.minZ + r; b.vz = Math.abs(b.vz) * 0.4; }
        if (b.z > B0.maxZ - r) { b.z = B0.maxZ - r; b.vz = -Math.abs(b.vz) * 0.4; }
        for (const c of this.colliders) this.pushOut(b, r, c, true);
      } else {
        b.x = b.on.x + b.offX; b.z = b.on.z + b.offZ;
        b.y = b.on.y + b.on.h / 2 + b.h / 2;
      }
      this.syncBlock(b);
    }
  }
  pushOut(o, r, c, bounce = false) {
    const [x0, x1, z0, z1] = c;
    const cx = Math.max(x0, Math.min(o.x, x1)), cz = Math.max(z0, Math.min(o.z, z1));
    const dx = o.x - cx, dz = o.z - cz, d2 = dx * dx + dz * dz;
    if (d2 >= r * r) return false;
    if (d2 > 1e-8) {
      const d = Math.sqrt(d2), nx = dx / d, nz = dz / d;
      o.x = cx + nx * r; o.z = cz + nz * r;
      if (bounce) { const vn = o.vx * nx + o.vz * nz; if (vn < 0) { o.vx -= 1.5 * vn * nx; o.vz -= 1.5 * vn * nz; } }
    } else {
      // centre inside the box: shove out the nearest side
      const opts = [[o.x - x0, -1, 0], [x1 - o.x, 1, 0], [o.z - z0, 0, -1], [z1 - o.z, 0, 1]].sort((a, b) => a[0] - b[0])[0];
      if (opts[1]) o.x = opts[1] < 0 ? x0 - r : x1 + r; else o.z = opts[2] < 0 ? z0 - r : z1 + r;
    }
    return true;
  }
  // keep a walker inside the room & out of the furniture
  collide(o, r) {
    o.x = Math.max(this.bounds.minX + r, Math.min(this.bounds.maxX - r, o.x));
    o.z = Math.max(this.bounds.minZ + r, Math.min(this.bounds.maxZ - r, o.z));
    for (const c of this.colliders) this.pushOut(o, r, c);
  }

  // ------------------------------------------------------------------ hotspots
  // is a spot free for a person to stand? (inside, not in furniture)
  isFree(x, z, r = 0.45) {
    const B0 = this.bounds;
    if (x < B0.minX + r + 0.3 || x > B0.maxX - r - 0.3 || z < B0.minZ + r + 0.3 || z > B0.maxZ - r - 0.2) return false;
    for (const [x0, x1, z0, z1] of this.colliders) if (x > x0 - r && x < x1 + r && z > z0 - r && z < z1 + r) return false;
    return true;
  }

  buildHotspots(defs) {
    const ringGeo = new THREE.RingGeometry(0.45, 0.62, 40);
    const sparkTex = canvasTex(64, 64, (c) => {
      const g = c.createRadialGradient(32, 32, 0, 32, 32, 32);
      g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.25, 'rgba(255,240,150,0.9)'); g.addColorStop(1, 'rgba(255,200,0,0)');
      c.fillStyle = g; c.fillRect(0, 0, 64, 64);
      c.strokeStyle = 'rgba(255,255,255,0.9)'; c.lineWidth = 3; c.beginPath(); c.moveTo(32, 2); c.lineTo(32, 62); c.moveTo(2, 32); c.lineTo(62, 32); c.stroke();
    });
    const iconTex = canvasTex(128, 128, (c) => {
      c.font = '96px "Segoe UI Emoji", "Apple Color Emoji", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('🔍', 64, 70);
    });
    for (const h of defs) {
      const grp = new THREE.Group(); grp.position.set(h.x, 0, h.z); this.group.add(grp);
      const ring = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: 0xffd23a, transparent: true, opacity: 0.85, depthWrite: false }));
      ring.rotation.x = -Math.PI / 2; ring.position.y = 0.03; grp.add(ring);
      const sparks = [];
      for (let i = 0; i < 6; i++) {
        const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: sparkTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
        s.scale.setScalar(0.3); grp.add(s); sparks.push(s);
      }
      const icon = new THREE.Sprite(new THREE.SpriteMaterial({ map: iconTex, transparent: true, depthWrite: false }));
      icon.scale.setScalar(0.65); icon.position.y = 1.5; grp.add(icon);
      grp.visible = false;
      this.hotspots.push({ ...h, grp, ring, sparks, icon, active: false, used: false, phase: Math.random() * 6 });
    }
  }
  updateHotspots(dt) {
    this.t += dt;
    for (const h of this.hotspots) {
      if (!h.grp.visible) continue;
      h.phase += dt;
      const p = h.phase;
      h.ring.scale.setScalar(1 + Math.sin(p * 3) * 0.08);
      h.ring.material.opacity = 0.55 + Math.sin(p * 3) * 0.3;
      h.icon.position.y = 1.4 + Math.sin(p * 2.5) * 0.12;
      h.sparks.forEach((s, i) => {
        const a = p * 1.4 + i * (Math.PI * 2 / 6), k = (p * 0.8 + i * 0.37) % 1;
        s.position.set(Math.cos(a) * 0.55, 0.15 + k * 1.1, Math.sin(a) * 0.55);
        s.material.opacity = Math.sin(k * Math.PI);
        s.scale.setScalar(0.18 + Math.sin(k * Math.PI) * 0.22);
      });
    }
  }
  setHotspot(h, on) { h.active = on; h.grp.visible = on; }

  // ------------------------------------------------------------------ crime scene dressing
  setCrimes(ids) {
    this.crimeProps.clear();
    const g = this.crimeProps;
    if (ids.includes('snacks')) {
      add(g, rb(0.32, 0.05, 0.42, 0.02), M(0xff8a26), [0.6, 0.7, 0.2], 1, [0, 0.4, 0]);   // flattened empty goldfish bag
      for (let i = 0; i < 25; i++) add(g, new THREE.SphereGeometry(0.03, 6, 4), M(0xffa53a), [Math.random() * 1.6 - 0.4, 0.69, Math.random() * 1.2 - 0.6], 1, [0, 0, 0], false);
      for (let i = 0; i < 3; i++) add(g, rb(0.14, 0.22, 0.1, 0.02), M(0x7bd389), [3.6 + i * 0.5, 0.06, -5.4 + i * 0.2], 1, [Math.PI / 2, i, 0]);   // knocked over juice boxes
    }
    if (ids.includes('naptime')) {
      const cols = [0xffffff, 0xfff1c9, 0xcfe8ff, 0xffd6e8];
      for (let i = 0; i < 9; i++) add(g, rb(0.6, 0.18, 0.42, 0.08), M(cols[i % 4], { roughness: 1 }), [Math.random() * 16 - 8, 0.09, Math.random() * 10 - 5], 1, [0, Math.random() * 3, 0]);
      const glit = [0xff5aa0, 0xffd23a, 0x5aa7ff, 0x7bd389, 0xb58cff];
      for (let i = 0; i < 160; i++) add(g, new THREE.PlaneGeometry(0.06, 0.06), new THREE.MeshStandardMaterial({ color: glit[i % 5], metalness: 0.8, roughness: 0.2, side: THREE.DoubleSide }), [Math.random() * 18 - 9, 0.015, Math.random() * 12 - 6], 1, [-Math.PI / 2, 0, Math.random() * 3], false);
    }
    if (ids.includes('keys')) {
      const st = this.sandTable.position;
      add(g, new THREE.CircleGeometry(0.28, 20), M(0xb8995a, { roughness: 1 }), [st.x - 0.3, 0.79, st.z + 0.15], 1, [-Math.PI / 2, 0, 0], false);
      add(g, new THREE.SphereGeometry(0.3, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), M(0xf0d58a, { roughness: 1 }), [st.x + 0.2, 0.77, st.z + 0.2], [1, 0.4, 1]);
      for (let i = 0; i < 14; i++) add(g, new THREE.SphereGeometry(0.04, 6, 4), M(0xf0d58a), [st.x + Math.random() * 2.4 - 1.2, 0.03, st.z + 0.8 + Math.random() * 0.8], 1, [0, 0, 0], false);
    }
  }
}
