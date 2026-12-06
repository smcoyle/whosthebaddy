// ============================================================================
//  THE BATHROOM. A run-of-the-mill daycare bathroom: tiles, little potties,
//  low sinks, and enough room for everyone. Crimes here get... potty-fied.
// ============================================================================
import * as THREE from 'three';
import { Room, ROOM, add, BOX, CYL, SPH, rb, canvasTex } from './room.js';
import { M } from './characters.js';

const STALL_XS = [-5.4, -3.2, -1.0, 1.2, 3.4];      // stall centres along the top wall
const STALL_W = 2.2, STALL_Z0 = -7.0, STALL_Z1 = -4.5;

export class Bathroom extends Room {
  build() {
    this.id = 'bathroom'; this.label = 'The Bathroom';
    this.bounds = { ...ROOM };
    this.noahStart = [0, 4.4];
    this.lorenaPath = [[12.2, 5.5], [12.2, 0.2], [8.9, 0.2]];
    this.exitText = "🚪 No leaving yet — there's a <b>baddy</b> to catch! (Wash your hands first.)";
    this.lighting = { bg: 0x1a2030, sky: 0xf2fbff, ground: 0x8899aa, hemi: 1.55, sun: 0xf6fbff, sunI: 1.9, fill: 0.55, exposure: 1.05 };
    this.buildShell();
    this.buildStalls();
    this.buildSinks();
    this.buildExtras();
    this.buildHotspots([
      { id: 'potty1', name: 'first potty', x: STALL_XS[0], z: -4.9 },
      { id: 'potty3', name: 'middle potty', x: STALL_XS[2], z: -4.9 },
      { id: 'potty5', name: 'big kid potty', x: STALL_XS[4], z: -4.9 },
      { id: 'sinks', name: 'sinks', x: -8.4, z: 0.5 },
      { id: 'towels', name: 'paper towel dispenser', x: -8.6, z: 4.6 },
      { id: 'trash', name: 'bathroom trash can', x: -8.4, z: 6.0 },
      { id: 'mop', name: 'mop bucket', x: 7.2, z: 4.6 },
      { id: 'dryer', name: 'hand dryer', x: 8.9, z: -3.4 },
      { id: 'pottychairs', name: 'little potty chairs', x: 6.6, z: -2.2 },
      { id: 'tp', name: 'toilet paper pyramid', x: 4.2, z: 5.4 },
      { id: 'lostfound', name: 'lost & found box', x: 8.8, z: 3.6 },
    ]);
  }

  buildShell() {
    const g = this.group;
    const tile = canvasTex(512, 512, (c, w, h) => {
      c.fillStyle = '#d7e3ea'; c.fillRect(0, 0, w, h);
      const n = 8, s = w / n;
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
        c.fillStyle = (x + y) % 5 === 0 ? '#9fd3e8' : (x * 3 + y) % 7 === 0 ? '#ffd6e8' : '#f6fafc';
        c.fillRect(x * s + 3, y * s + 3, s - 6, s - 6);
      }
    }, [8, 6]);
    add(g, new THREE.PlaneGeometry(1, 1), new THREE.MeshStandardMaterial({ map: tile, roughness: 0.35 }), [0, 0, 1], [21, 17, 1], [-Math.PI / 2, 0, 0], false);
    // walls: tiled lower half, sunny paint above
    const wallTile = canvasTex(256, 256, (c, w, h) => {
      c.fillStyle = '#9ccfe6'; c.fillRect(0, 0, w, h);
      c.strokeStyle = '#e8f6fc'; c.lineWidth = 4;
      for (let i = 0; i <= 8; i++) { c.beginPath(); c.moveTo(i * 32, 0); c.lineTo(i * 32, h); c.stroke(); c.beginPath(); c.moveTo(0, i * 32); c.lineTo(w, i * 32); c.stroke(); }
    }, [10, 1]);
    const tileMat = new THREE.MeshStandardMaterial({ map: wallTile, roughness: 0.3 });
    const paint = M(0xfff4c9, { roughness: 0.95 });
    add(g, BOX, tileMat, [0, 0.8, -7.55], [22, 1.6, 0.2], [0, 0, 0], false);
    add(g, BOX, paint, [0, 3.2, -7.55], [22, 3.2, 0.2], [0, 0, 0], false);
    add(g, BOX, tileMat, [-10.1, 0.8, 0], [0.2, 1.6, 15.5], [0, 0, 0], false);
    add(g, BOX, paint, [-10.1, 2.7, 0], [0.2, 2.2, 15.5], [0, 0, 0], false);
    const dz = this.bounds.doorZ;
    for (const [z, len] of [[(-7.6 - dz) / 2, 7.6 - dz], [(7.8 + dz) / 2, 7.8 - dz]]) {
      add(g, BOX, tileMat, [10.1, 0.8, z], [0.2, 1.6, len], [0, 0, 0], false);
      add(g, BOX, paint, [10.1, 2.7, z], [0.2, 2.2, len], [0, 0, 0], false);
    }
    add(g, BOX, paint, [10.1, 3.4, 0], [0.2, 0.8, dz * 2], [0, 0, 0], false);
    const frame = M(0x5aa7ff);
    add(g, BOX, frame, [10.0, 1.5, -dz], [0.3, 3.0, 0.12]); add(g, BOX, frame, [10.0, 1.5, dz], [0.3, 3.0, 0.12]);
    add(g, BOX, frame, [10.0, 3.0, 0], [0.3, 0.14, dz * 2 + 0.12]);
    add(g, BOX, M(0x9a6a3a), [10.75, 1.4, -dz - 0.05], [1.3, 2.8, 0.08]);
    add(g, new THREE.PlaneGeometry(1.2, 0.4), new THREE.MeshBasicMaterial({ map: canvasTex(240, 80, (c, w, h) => { c.fillStyle = '#2f6fe0'; c.fillRect(0, 0, w, h); c.fillStyle = '#fff'; c.font = '900 40px Nunito, Arial'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('🚻 POTTY', w / 2, h / 2 + 2); }) }), [9.98, 3.35, 0], 1, [0, -Math.PI / 2, 0], false);
    // hallway beyond the door
    add(g, new THREE.PlaneGeometry(1, 1), M(0xbfc7cf, { roughness: 0.6 }), [12, 0.002, 0], [4.4, 16, 1], [-Math.PI / 2, 0, 0], false);
    add(g, BOX, M(0xe9e4f2, { roughness: 0.95 }), [14.1, 1.9, 0], [0.2, 3.8, 16], [0, 0, 0], false);
    // front wall for close-ups
    const fw = this.frontWall = new THREE.Group(); g.add(fw);
    add(fw, BOX, tileMat, [0, 0.8, 8.2], [21, 1.6, 0.2], [0, 0, 0], false);
    add(fw, BOX, paint, [0, 2.8, 8.2], [21, 2.4, 0.2], [0, 0, 0], false);
    add(fw, new THREE.PlaneGeometry(2.2, 1.4), new THREE.MeshStandardMaterial({ map: canvasTex(330, 210, (c, w, h) => {
      c.fillStyle = '#fff'; c.fillRect(0, 0, w, h); c.fillStyle = '#e23b3b'; c.font = '900 30px Nunito, Arial'; c.textAlign = 'center'; c.fillText('WASH YOUR HANDS!', w / 2, 40);
      ['💧', '🧼', '👏', '🧻'].forEach((e, i) => { c.font = '48px "Segoe UI Emoji", sans-serif'; c.fillText(e, 50 + i * 77, 120); });
      c.fillStyle = '#333'; c.font = '700 18px Nunito, Arial'; c.fillText('sing the ABCs twice', w / 2, 180);
    }) }), [0, 2.4, 8.09], 1, [0, Math.PI, 0], false);
    fw.visible = false;
    this.box(-10, 10, -8, -7.0);
  }
  buildStalls() {
    const g = this.group;
    const part = M(0x7bd389, { roughness: 0.5 }), door = M(0xffb84d, { roughness: 0.5 });
    const porcelain = M(0xffffff, { roughness: 0.15 }), water = M(0x9fd3ff, { roughness: 0.05, metalness: 0.2 });
    this.toilets = [];
    for (let i = 0; i <= STALL_XS.length; i++) {
      const x = STALL_XS[0] - STALL_W / 2 + i * STALL_W;
      add(g, BOX, part, [x, 0.95, (STALL_Z0 + STALL_Z1) / 2], [0.08, 1.7, STALL_Z1 - STALL_Z0]);
      add(g, BOX, M(0xcccccc, { metalness: 0.7 }), [x, 0.05, STALL_Z1 - 0.1], [0.12, 0.1, 0.12]);
      this.box(x - 0.08, x + 0.08, STALL_Z0, STALL_Z1);
    }
    STALL_XS.forEach((x, i) => {
      // door swung open
      const d = add(g, BOX, door, [x - STALL_W / 2 + 0.45, 0.95, STALL_Z1 + 0.42], [0.06, 1.5, 0.85], [0, 0.35, 0]);
      add(g, CYL, M(0xdddddd, { metalness: 0.6 }), [x - STALL_W / 2 + 0.7, 0.95, STALL_Z1 + 0.78], [0.03, 0.04, 0.03], [Math.PI / 2, 0, 0]);
      // little toilet
      const t = new THREE.Group(); t.position.set(x, 0, STALL_Z0 + 0.75); g.add(t);
      add(t, CYL, porcelain, [0, 0.18, 0.1], [0.24, 0.36, 0.28]);
      add(t, new THREE.TorusGeometry(0.23, 0.05, 8, 20), porcelain, [0, 0.38, 0.12], [1, 1.2, 1], [Math.PI / 2, 0, 0]);
      add(t, new THREE.CircleGeometry(0.19, 16), water, [0, 0.37, 0.12], [1, 1.2, 1], [-Math.PI / 2, 0, 0], false);
      add(t, rb(0.5, 0.42, 0.2, 0.05), porcelain, [0, 0.52, -0.2]);
      add(t, BOX, M(0xbbbbbb, { metalness: 0.8 }), [0.16, 0.68, -0.2], [0.08, 0.03, 0.1]);
      add(t, CYL, M(0xffffff, { roughness: 0.9 }), [STALL_W / 2 - 0.2, 0.62, 0.1], [0.08, 0.1, 0.08], [0, 0, Math.PI / 2]);   // TP roll
      this.toilets.push(t.position.clone());
      this.box(x - 0.3, x + 0.3, STALL_Z0, STALL_Z0 + 1.1);
      // stall number
      add(g, new THREE.PlaneGeometry(0.35, 0.35), new THREE.MeshBasicMaterial({ map: canvasTex(64, 64, (c) => { c.fillStyle = '#fff'; c.beginPath(); c.arc(32, 32, 30, 0, 7); c.fill(); c.fillStyle = '#2f6fe0'; c.font = '900 40px Nunito, Arial'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(String(i + 1), 32, 35); }) }), [x, 1.95, STALL_Z0 + 0.08], 1, [0, 0, 0], false);
    });
  }
  buildSinks() {
    const g = this.group;
    const counter = M(0xf6efe2, { roughness: 0.4 }), porcelain = M(0xffffff, { roughness: 0.15 }), chrome = M(0xdddddd, { metalness: 0.9, roughness: 0.2 });
    add(g, BOX, M(0x5aa7ff), [-9.55, 0.35, 0.5], [0.9, 0.7, 6.4]);
    add(g, BOX, counter, [-9.5, 0.73, 0.5], [1.0, 0.07, 6.6]);
    [-1.8, 0.5, 2.8].forEach(z => {
      add(g, new THREE.CylinderGeometry(0.3, 0.22, 0.12, 20), porcelain, [-9.45, 0.72, z]);
      add(g, new THREE.CircleGeometry(0.26, 20), M(0xcfe8f4, { roughness: 0.1 }), [-9.45, 0.775, z], 1, [-Math.PI / 2, 0, 0], false);
      add(g, CYL, chrome, [-9.85, 0.9, z], [0.03, 0.3, 0.03]);
      add(g, CYL, chrome, [-9.72, 1.04, z], [0.025, 0.28, 0.025], [0, 0, Math.PI / 2]);
      add(g, rb(0.12, 0.22, 0.12, 0.03), M(0xff8fc4), [-9.85, 0.88, z + 0.45]);   // soap
    });
    // big mirror
    add(g, BOX, M(0xffffff), [-9.98, 1.8, 0.5], [0.04, 1.1, 6.2], [0, 0, 0], false);
    add(g, BOX, M(0xcfe6f2, { metalness: 0.9, roughness: 0.05 }), [-9.95, 1.8, 0.5], [0.04, 0.95, 6.0], [0, 0, 0], false);
    this.box(-10, -9.0, -2.75, 3.75);
    // paper towels + trash
    add(g, rb(0.25, 0.5, 0.6, 0.05), M(0x9aa7b4, { roughness: 0.4 }), [-9.9, 1.4, 4.6]);
    add(g, BOX, M(0xffffff), [-9.75, 1.12, 4.6], [0.02, 0.12, 0.3], [0, 0, 0], false);
    add(g, CYL, M(0x5a6a7a, { metalness: 0.3 }), [-9.35, 0.4, 6.0], [0.33, 0.8, 0.33]);
    this.box(-9.75, -8.95, 5.6, 6.4);
  }
  buildExtras() {
    const g = this.group;
    // hand dryer & posters on the right wall
    add(g, rb(0.3, 0.45, 0.55, 0.08), M(0xdddddd, { metalness: 0.7, roughness: 0.3 }), [9.85, 1.5, -3.4]);
    add(g, new THREE.PlaneGeometry(1.5, 1.1), new THREE.MeshStandardMaterial({ map: canvasTex(300, 220, (c, w, h) => {
      c.fillStyle = '#fffbe8'; c.fillRect(0, 0, w, h); c.fillStyle = '#2f6fe0'; c.font = '900 26px Nunito, Arial'; c.textAlign = 'center'; c.fillText('I WENT POTTY!', w / 2, 32);
      for (let r = 0; r < 4; r++) for (let k = 0; k < 7; k++) { c.font = '22px "Segoe UI Emoji", sans-serif'; c.fillText((r * 7 + k) % 3 ? '⭐' : '·', 40 + k * 36, 75 + r * 38); }
    }) }), [9.97, 2.2, 4.0], 1, [0, -Math.PI / 2, 0], false);
    // lost & found box
    add(g, rb(0.8, 0.5, 0.6, 0.05), M(0xc8955a), [9.3, 0.25, 3.6]);
    add(g, SPH, M(0xe23b3b), [9.25, 0.52, 3.5], [0.18, 0.08, 0.14]);   // a lone mitten
    this.box(8.85, 9.75, 3.25, 3.95);
    // pushable stuff: mop bucket, wet-floor sign, potty chairs, step stools, toilet paper rolls
    const bucket = new THREE.Group();
    add(bucket, CYL, M(0xffd23a, { roughness: 0.5 }), [0, 0.25, 0], [0.3, 0.5, 0.3]);
    add(bucket, CYL, M(0x9fd3ff), [0, 0.49, 0], [0.27, 0.02, 0.27]);
    add(bucket, CYL, M(0xb07a45), [0.1, 0.9, 0], [0.025, 1.1, 0.025], [0, 0, 0.2]);
    add(bucket, CYL, M(0xf3f3f3, { roughness: 1 }), [-0.0, 0.45, 0], [0.12, 0.2, 0.12]);
    g.add(bucket); this.addBlock(bucket, { h: 0, r: 0.36, x: 7.2, z: 5.3, kind: 'bucket' });
    const sign = new THREE.Group();
    for (const s of [-1, 1]) add(sign, BOX, M(0xffd23a, { roughness: 0.5 }), [0, 0.42, s * 0.16], [0.42, 0.85, 0.03], [s * 0.35, 0, 0]);
    add(sign, new THREE.PlaneGeometry(0.35, 0.3), new THREE.MeshBasicMaterial({ map: canvasTex(128, 110, (c, w, h) => { c.fillStyle = '#ffd23a'; c.fillRect(0, 0, w, h); c.fillStyle = '#111'; c.font = '900 22px Arial'; c.textAlign = 'center'; c.fillText('CAUTION', w / 2, 30); c.font = '900 18px Arial'; c.fillText('WET FLOOR', w / 2, 92); c.font = '36px "Segoe UI Emoji"'; c.fillText('🚶', w / 2, 66); }) }), [0, 0.5, 0.31], 1, [-0.35, 0, 0], false);
    g.add(sign); this.addBlock(sign, { h: 0, r: 0.3, x: 5.8, z: 3.4, yaw: 0.5, kind: 'sign' });
    const potty = (col, x, z) => {
      const p = new THREE.Group();
      add(p, rb(0.5, 0.3, 0.45, 0.1), M(col, { roughness: 0.4 }), [0, 0.15, 0]);
      add(p, new THREE.TorusGeometry(0.17, 0.05, 8, 18), M(0xffffff, { roughness: 0.2 }), [0, 0.31, 0.02], 1, [Math.PI / 2, 0, 0]);
      add(p, rb(0.5, 0.3, 0.08, 0.04), M(col, { roughness: 0.4 }), [0, 0.42, -0.2]);
      g.add(p); this.addBlock(p, { h: 0, r: 0.33, x, z, yaw: Math.random() * 0.6, kind: 'potty' });
    };
    potty(0xff8fc4, 6.1, -3.0); potty(0x5aa7ff, 7.1, -3.0);
    const stool = (x, z) => {
      const s = new THREE.Group();
      add(s, rb(0.6, 0.12, 0.4, 0.04), M(0x7bd389), [0, 0.3, 0]); add(s, rb(0.6, 0.3, 0.06, 0.03), M(0x7bd389), [0, 0.15, 0.17]); add(s, rb(0.6, 0.3, 0.06, 0.03), M(0x7bd389), [0, 0.15, -0.17]);
      g.add(s); this.addBlock(s, { h: 0, r: 0.35, x, z, kind: 'stool' });
    };
    stool(-8.2, -1.6); stool(-8.1, 2.4);
    // toilet paper pyramid (knock it over!)
    const roll = new THREE.CylinderGeometry(0.11, 0.11, 0.2, 16), tpMat = M(0xffffff, { roughness: 0.95 });
    [[3.9, 5.3], [4.15, 5.3], [4.4, 5.3], [4.03, 5.55], [4.28, 5.55], [4.15, 5.05]].forEach(([x, z]) => {
      const m = new THREE.Mesh(roll, tpMat); g.add(m);
      this.addBlock(m, { h: 0.2, r: 0.13, x, z, kind: 'tp' });
    });
  }

  // ------------------------------------------------------------------ crime scene dressing (potty edition)
  setCrimes(ids) {
    this.crimeProps.clear();
    const g = this.crimeProps;
    const mid = this.toilets[2];
    if (ids.includes('keys')) {   // the keys... in the potty
      const k = new THREE.Group(); k.position.set(mid.x, 0.375, mid.z + 0.12); g.add(k);
      const gold = M(0xffc21f, { metalness: 0.9, roughness: 0.2, emissive: 0x443300 });
      add(k, new THREE.TorusGeometry(0.05, 0.012, 6, 16), gold, [0, 0, 0], 1, [Math.PI / 2, 0, 0]);
      add(k, BOX, M(0xcccccc, { metalness: 0.9, roughness: 0.2 }), [0.07, 0, 0.02], [0.1, 0.01, 0.03], [0, 0.3, 0]);
      add(k, BOX, M(0xcccccc, { metalness: 0.9, roughness: 0.2 }), [0.05, 0, -0.05], [0.1, 0.01, 0.03], [0, -0.6, 0]);
      add(k, rb(0.06, 0.02, 0.08, 0.01), M(0x111111), [-0.07, 0, 0.0]);   // car fob
    }
    if (ids.includes('naptime')) {  // toilet paper EVERYWHERE
      const tp = M(0xffffff, { roughness: 1, side: THREE.DoubleSide });
      for (let i = 0; i < 26; i++) {
        const len = 1 + Math.random() * 3;
        add(g, new THREE.PlaneGeometry(0.16, len), tp, [Math.random() * 17 - 8, 0.012 + i * 0.0005, Math.random() * 10 - 3.5], 1, [-Math.PI / 2, 0, Math.random() * 3], false);
      }
      STALL_XS.forEach(x => add(g, new THREE.PlaneGeometry(0.16, 1.6), tp, [x - STALL_W / 2, 1.0, STALL_Z1 + 0.06], 1, [0, 0, 0.2], false));   // draped over the stalls
      for (let i = 0; i < 8; i++) add(g, new THREE.CylinderGeometry(0.11, 0.11, 0.2, 14), tp, [Math.random() * 14 - 6, 0.11, Math.random() * 8 - 2], 1, [Math.PI / 2, Math.random() * 3, 0]);
    }
    if (ids.includes('snacks')) {   // goldfish in stall number three. Nobody is touching them.
      for (let i = 0; i < 30; i++) add(g, new THREE.SphereGeometry(0.035, 6, 4), M(0xffa53a), [mid.x - 0.7 + Math.random() * 1.4, 0.02, mid.z + 0.6 + Math.random() * 1.2], [1.4, 0.6, 1], [0, 0, 0], false);
      for (let i = 0; i < 3; i++) add(g, rb(0.14, 0.22, 0.1, 0.02), M(0x7bd389), [mid.x - 0.5 + i * 0.5, 0.06, mid.z + 1.4], 1, [Math.PI / 2, i, 0]);
      add(g, rb(0.32, 0.03, 0.42, 0.02), M(0xff8a26), [mid.x + 0.4, 0.02, mid.z + 0.9], 1, [0, 0.5, 0]);
    }
  }
}
