// ============================================================================
//  THE PLAYGROUND (outside the daycare). Rain or snow, every time.
//
//   left: the daycare's outside wall (door back in)   bottom: picket fence + gate
//   a path runs along the wall down to the gate; 2/3 of the way up a boardwalk
//   branches right to a square platform. Sandbox by the top of the path,
//   Lincoln-log cabin bottom right, toys everywhere, grass everywhere else.
// ============================================================================
import * as THREE from 'three';
import { Room, add, BOX, CYL, SPH, rb, canvasTex } from './room.js';
import { M } from './characters.js';

const BW_Z = -2.33, BW_HALF = 0.8;           // boardwalk centre line & half width
const PATH_X0 = -9.7, PATH_X1 = -7.9;         // path along the wall

export class Playground extends Room {
  build() {
    this.id = 'playground'; this.label = 'The Playground';
    this.bounds = { minX: -9.6, maxX: 9.45, minZ: -6.55, maxZ: 6.75, doorZ: 0 };
    this.noahStart = [-3, 4.6];
    this.lorenaPath = [[-12, -4.2], [-10.7, -4.2], [-8.6, -4.2]];
    this.exitText = "🚧 The gate's locked — no leaving until the <b>baddy</b> is caught!";
    this.weather = 'rain';
    this.buildGround();
    this.buildWallAndPath();
    this.buildFences();
    this.buildSandbox();
    this.buildPlatform();
    this.buildCabin();
    this.buildExtras();
    this.buildToys();
    this.buildHotspots([
      { id: 'sandbox', name: 'sandbox', x: -6.2, z: -4.9 },
      { id: 'cabin', name: 'log cabin', x: 6.7, z: 2.25 },
      { id: 'platform', name: 'square platform', x: 7.0, z: -2.3 },
      { id: 'boardwalk', name: 'space under the boardwalk', x: 0.5, z: BW_Z },
      { id: 'door', name: 'daycare doormat', x: -8.8, z: -3.2 },
      { id: 'gate', name: 'locked gate', x: -8.8, z: 6.0 },
      { id: 'picnic', name: 'picnic table', x: 1.6, z: 2.4 },
      { id: 'bushes', name: 'bushes by the fence', x: 2.8, z: -5.9 },
      { id: 'hoops', name: 'pile of hula hoops', x: -2.2, z: 5.6 },
      { id: 'weather', name: 'big puddle', x: -3.4, z: 0.6 },
      { id: 'tires', name: 'tire pile', x: 8.6, z: -5.6 },
    ]);
    this.frontWall = new THREE.Group(); this.group.add(this.frontWall);   // nothing to hide outdoors
    this.buildWeather();
  }
  isExit(o, v) {
    if (o.z > this.bounds.maxZ - 0.4 && o.x < PATH_X1 + 0.2 && v.z > 0.5) return true;
    if (o.x < this.bounds.minX + 0.4 && Math.abs(o.z + 4.2) < 0.9 && v.x < -0.5) { this.exitText = "🚪 Back inside? Not until the <b>baddy</b> is caught!"; return true; }
    this.exitText = "🚧 The gate's locked — no leaving until the <b>baddy</b> is caught!";
    return false;
  }

  // ------------------------------------------------------------------ ground
  buildGround() {
    const g = this.group;
    const grassTex = canvasTex(512, 512, (c, w, h) => {
      c.fillStyle = '#6fb34f'; c.fillRect(0, 0, w, h);
      for (let i = 0; i < 5000; i++) {
        c.fillStyle = ['#5ea343', '#7cc35b', '#68ad49', '#86c965'][i % 4];
        c.fillRect(Math.random() * w, Math.random() * h, 2, 5);
      }
    }, [10, 8]);
    this.grassMat = new THREE.MeshStandardMaterial({ map: grassTex, roughness: 1 });
    this.grassBase = new THREE.Color(0xffffff);
    add(g, new THREE.PlaneGeometry(1, 1), this.grassMat, [0, 0, 0], [70, 50, 1], [-Math.PI / 2, 0, 0], false);
  }
  buildWallAndPath() {
    const g = this.group;
    // the daycare's outside wall
    const siding = canvasTex(256, 256, (c, w, h) => {
      c.fillStyle = '#f0dcb4'; c.fillRect(0, 0, w, h);
      c.strokeStyle = 'rgba(120,90,50,0.25)'; c.lineWidth = 3;
      for (let y = 0; y < h; y += 32) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); }
    }, [8, 2]);
    const wallMat = new THREE.MeshStandardMaterial({ map: siding, roughness: 0.9 });
    add(g, BOX, wallMat, [-10.45, 2.3, (-8 + -5.0) / 2], [0.6, 4.6, 3.0], [0, 0, 0], false);
    add(g, BOX, wallMat, [-10.45, 2.3, (-3.4 + 8) / 2], [0.6, 4.6, 11.4], [0, 0, 0], false);
    add(g, BOX, wallMat, [-10.45, 3.6, -4.2], [0.6, 2.0, 1.6], [0, 0, 0], false);
    add(g, BOX, M(0x8a3a2a), [-10.2, 4.7, 0], [1.2, 0.3, 16.2], [0, 0, 0], false);             // roof edge
    const trim = M(0xffffff);
    add(g, BOX, trim, [-10.12, 1.3, -5.0], [0.12, 2.6, 0.12]); add(g, BOX, trim, [-10.12, 1.3, -3.4], [0.12, 2.6, 0.12]);
    add(g, BOX, trim, [-10.12, 2.6, -4.2], [0.12, 0.12, 1.7]);
    add(g, BOX, M(0x9fd3ff, { emissive: 0x3a6a90, emissiveIntensity: 0.4, roughness: 0.1 }), [-10.3, 1.3, -4.2], [0.05, 2.5, 1.5], [0, 0, 0], false);
    add(g, BOX, M(0xc8955a), [-9.85, 0.02, -4.2], [0.8, 0.03, 1.3], [0, 0, 0], false);          // doormat
    const sign = canvasTex(512, 96, (c, w, h) => { c.fillStyle = '#ffd23a'; c.fillRect(0, 0, w, h); c.fillStyle = '#c8221a'; c.font = '900 54px Nunito, Arial'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('SUNSHINE DAYCARE', w / 2, h / 2 + 3); });
    add(g, new THREE.PlaneGeometry(4.2, 0.8), new THREE.MeshBasicMaterial({ map: sign }), [-10.13, 3.3, 0.5], 1, [0, Math.PI / 2, 0], false);
    for (const z of [-0.8, 3.2]) {                                                                 // windows
      add(g, BOX, trim, [-10.13, 2.0, z], [0.06, 1.5, 1.9], [0, 0, 0], false);
      add(g, BOX, M(0xbfe6ff, { emissive: 0x6fa8d8, emissiveIntensity: 0.5 }), [-10.1, 2.0, z], [0.05, 1.3, 1.7], [0, 0, 0], false);
    }
    this.box(-11, -9.9, -8, -5.0); this.box(-11, -9.9, -3.4, 8);
    // concrete path along the wall, down to the gate
    const pathTex = canvasTex(128, 512, (c, w, h) => {
      c.fillStyle = '#c9c4ba'; c.fillRect(0, 0, w, h);
      for (let i = 0; i < 900; i++) { c.fillStyle = `rgba(80,70,60,${Math.random() * 0.12})`; c.fillRect(Math.random() * w, Math.random() * h, 2, 2); }
      c.strokeStyle = 'rgba(0,0,0,0.18)'; c.lineWidth = 3;
      for (let y = 0; y < h; y += 64) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); }
    }, [1, 4]);
    add(g, new THREE.PlaneGeometry(1, 1), new THREE.MeshStandardMaterial({ map: pathTex, roughness: 0.95 }), [(PATH_X0 + PATH_X1) / 2, 0.015, 0.2], [PATH_X1 - PATH_X0, 15, 1], [-Math.PI / 2, 0, 0], false);
    // boardwalk branching right, 2/3 of the way up
    const planks = canvasTex(512, 64, (c, w, h) => {
      for (let x = 0; x < w; x += 32) { c.fillStyle = ['#b98552', '#a8743f', '#c18e5b'][(x / 32) % 3]; c.fillRect(x, 0, 30, h); }
      c.fillStyle = 'rgba(0,0,0,0.25)'; for (let x = 30; x < w; x += 32) c.fillRect(x, 0, 2, h);
    }, [6, 1]);
    const bwLen = 5.0 - PATH_X1;
    add(g, BOX, new THREE.MeshStandardMaterial({ map: planks, roughness: 0.9 }), [(PATH_X1 + 5.0) / 2, 0.05, BW_Z], [bwLen, 0.1, BW_HALF * 2]);
    const beam = M(0x7a5230);
    add(g, BOX, beam, [(PATH_X1 + 5.0) / 2, 0.08, BW_Z - BW_HALF], [bwLen, 0.12, 0.1]);
    add(g, BOX, beam, [(PATH_X1 + 5.0) / 2, 0.08, BW_Z + BW_HALF], [bwLen, 0.12, 0.1]);
  }
  buildFences() {
    const g = this.group;
    const white = M(0xfafafa, { roughness: 0.7 });
    const picket = (x0, z0, x1, z1, skip) => {
      const len = Math.hypot(x1 - x0, z1 - z0), n = Math.floor(len / 0.32);
      const ang = Math.atan2(x1 - x0, z1 - z0);
      for (let i = 0; i <= n; i++) {
        const k = i / n, x = x0 + (x1 - x0) * k, z = z0 + (z1 - z0) * k;
        if (skip && skip(x, z)) continue;
        add(g, BOX, white, [x, 0.55, z], [0.12, 1.1, 0.05], [0, ang, 0]);
        add(g, new THREE.ConeGeometry(0.085, 0.16, 4), white, [x, 1.17, z], 1, [0, ang + Math.PI / 4, 0]);
      }
      for (const y of [0.3, 0.85]) add(g, BOX, white, [(x0 + x1) / 2, y, (z0 + z1) / 2], [0.06, 0.08, len], [0, ang, 0]);
    };
    picket(PATH_X1 + 0.05, 7.05, 9.9, 7.05);                         // bottom fence (gate on the path)
    picket(9.9, 7.05, 9.9, -7.0);                                     // right fence
    picket(-9.9, -7.0, 9.9, -7.0);                                    // top fence
    // the gate at the bottom of the path
    const gate = new THREE.Group(); gate.position.set((PATH_X0 + PATH_X1) / 2, 0, 7.05); g.add(gate);
    for (let i = 0; i < 6; i++) add(gate, BOX, M(0xffd23a), [-0.75 + i * 0.3, 0.55, 0], [0.1, 1.0, 0.05]);
    for (const y of [0.3, 0.85]) add(gate, BOX, M(0xffd23a), [0, y, 0], [1.75, 0.08, 0.06]);
    add(gate, BOX, M(0xffd23a), [0, 0.57, 0], [1.9, 0.06, 0.06], [0, 0, 0.55]);
    add(gate, BOX, M(0x777777, { metalness: 0.8 }), [0.8, 0.6, 0.05], [0.12, 0.2, 0.05]);   // padlock
    // trees & houses beyond the fences
    const trunk = M(0x7a5230), leaf = [M(0x3f8f3a), M(0x4fa046), M(0x5aae52)];
    this.treeLeaves = [];
    const tree = (x, z, s) => {
      add(g, CYL, trunk, [x, 0.9 * s, z], [0.18 * s, 1.8 * s, 0.18 * s]);
      const l = add(g, SPH, leaf[Math.floor(Math.abs(x * 7 + z * 3)) % 3], [x, 2.4 * s, z], [1.2 * s, 1.1 * s, 1.2 * s]);
      this.treeLeaves.push(l);
    };
    for (let i = 0; i < 9; i++) tree(-8 + i * 2.2 + (i % 2) * 0.5, -8.6 - (i % 3) * 0.7, 1 + (i % 3) * 0.2);
    for (let i = 0; i < 6; i++) tree(11.5 + (i % 2), -6 + i * 2.4, 1.1 + (i % 2) * 0.3);
    for (let i = 0; i < 6; i++) tree(-6 + i * 3.4, 9.6 + (i % 2) * 0.8, 1.0 + (i % 3) * 0.15);
    for (let i = 0; i < 4; i++) {
      const hx = -4 + i * 6, h = new THREE.Group(); h.position.set(hx, 0, 14); g.add(h);
      add(h, BOX, M([0xf6d7a7, 0xcfe3f3, 0xf3c6c6, 0xd9efd0][i]), [0, 1.3, 0], [3.4, 2.6, 2.4]);
      add(h, new THREE.ConeGeometry(2.7, 1.4, 4), M(0x9a3a2a), [0, 3.3, 0], 1, [0, Math.PI / 4, 0]);
    }
    // bushes along the top fence
    for (let i = 0; i < 6; i++) add(g, SPH, leaf[i % 3], [0.8 + i * 0.9, 0.35, -6.5 + (i % 2) * 0.15], [0.6, 0.45, 0.45]);
    this.box(0.2, 6.0, -6.9, -6.15);
  }
  buildSandbox() {
    const g = this.group;
    const x0 = -7.75, x1 = -4.65, z0 = -6.35, z1 = -3.55, wood = M(0xb07a45, { roughness: 0.9 });
    add(g, BOX, M(0xf0d58a, { roughness: 1 }), [(x0 + x1) / 2, 0.06, (z0 + z1) / 2], [x1 - x0 - 0.2, 0.08, z1 - z0 - 0.2], [0, 0, 0], false);
    add(g, BOX, wood, [(x0 + x1) / 2, 0.12, z0], [x1 - x0, 0.24, 0.16]);
    add(g, BOX, wood, [(x0 + x1) / 2, 0.12, z1], [x1 - x0, 0.24, 0.16]);
    add(g, BOX, wood, [x0, 0.12, (z0 + z1) / 2], [0.16, 0.24, z1 - z0]);
    add(g, BOX, wood, [x1, 0.12, (z0 + z1) / 2], [0.16, 0.24, z1 - z0]);
    add(g, new THREE.ConeGeometry(0.5, 0.45, 12), M(0xe8c878, { roughness: 1 }), [-5.6, 0.32, -5.4]);     // sand castle
    add(g, CYL, M(0xe23b3b), [-6.8, 0.22, -4.3], [0.15, 0.25, 0.15]);
    add(g, BOX, M(0x3d7fe0), [-7.0, 0.12, -5.6], [0.5, 0.03, 0.12], [0, 0.7, 0]);
    this.sandTable = { position: new THREE.Vector3((x0 + x1) / 2, -0.7, (z0 + z1) / 2) };
  }
  buildPlatform() {
    const g = this.group;
    const deck = canvasTex(256, 256, (c, w, h) => {
      for (let y = 0; y < h; y += 32) { c.fillStyle = ['#c49461', '#b4824e', '#cc9d6a'][(y / 32) % 3]; c.fillRect(0, y, w, 30); }
      c.fillStyle = 'rgba(0,0,0,0.25)'; for (let y = 30; y < h; y += 32) c.fillRect(0, y, w, 2);
    }, [2, 2]);
    const x0 = 5.0, x1 = 9.0, z0 = BW_Z - 2, z1 = BW_Z + 2, H = 0.14;
    add(g, BOX, new THREE.MeshStandardMaterial({ map: deck, roughness: 0.9 }), [(x0 + x1) / 2, H / 2, (z0 + z1) / 2], [x1 - x0, H, z1 - z0]);
    const post = M(0xe23b3b, { roughness: 0.6 }), rail = M(0xffd23a, { roughness: 0.6 });
    for (const [x, z] of [[x0, z0], [x1, z0], [x0, z1], [x1, z1]]) add(g, CYL, post, [x, 1.4, z], [0.09, 2.8, 0.09]);
    // roof
    add(g, new THREE.ConeGeometry(3.1, 1.2, 4), M(0x3d7fe0, { roughness: 0.6 }), [(x0 + x1) / 2, 3.35, (z0 + z1) / 2], 1, [0, Math.PI / 4, 0]);
    // railings on three sides (open on the boardwalk side, plus a gap at the front)
    const railSeg = (ax, az, bx, bz) => {
      const len = Math.hypot(bx - ax, bz - az), ang = Math.atan2(bx - ax, bz - az);
      add(g, BOX, rail, [(ax + bx) / 2, 0.85, (az + bz) / 2], [0.08, 0.08, len], [0, ang, 0]);
      for (let k = 0.25; k < len; k += 0.5) add(g, CYL, rail, [ax + (bx - ax) * k / len, 0.5, az + (bz - az) * k / len], [0.03, 0.7, 0.03]);
    };
    railSeg(x0, z0, x1, z0); railSeg(x1, z0, x1, z1);
    railSeg(x0, z1, 6.3, z1); railSeg(7.7, z1, x1, z1);
    railSeg(x0, z0, x0, BW_Z - BW_HALF); railSeg(x0, BW_Z + BW_HALF, x0, z1);
    this.box(x0, x1, z0 - 0.1, z0 + 0.1); this.box(x1 - 0.1, x1 + 0.1, z0, z1);
    this.box(x0, 6.3, z1 - 0.1, z1 + 0.1); this.box(7.7, x1, z1 - 0.1, z1 + 0.1);
    this.box(x0 - 0.1, x0 + 0.1, z0, BW_Z - BW_HALF - 0.05); this.box(x0 - 0.1, x0 + 0.1, BW_Z + BW_HALF + 0.05, z1);
    // a flag on top
    add(g, CYL, M(0xdddddd), [(x0 + x1) / 2, 4.3, (z0 + z1) / 2], [0.03, 1.2, 0.03]);
    add(g, BOX, M(0xff8fc4), [(x0 + x1) / 2 + 0.3, 4.7, (z0 + z1) / 2], [0.6, 0.35, 0.02]);
    this.roofs = [];
  }
  buildCabin() {
    // a little Lincoln-log cabin
    const g = this.group, c = new THREE.Group();
    const x0 = 5.0, x1 = 8.5, z0 = 3.0, z1 = 5.9;
    c.position.set((x0 + x1) / 2, 0, (z0 + z1) / 2); g.add(c);
    const W = x1 - x0, D = z1 - z0, r = 0.13;
    const logs = [M(0xa0663a, { roughness: 0.85 }), M(0x8f5a32, { roughness: 0.85 })];
    const logGeo = new THREE.CylinderGeometry(r, r, 1, 12);
    for (let i = 0; i < 6; i++) {
      const y = r + i * r * 1.8, m = logs[i % 2], off = i % 2 ? 0 : r;
      // back & sides
      add(c, logGeo, m, [0, y + off * 0.3, -D / 2], [1, W + 0.4, 1], [0, 0, Math.PI / 2]);
      add(c, logGeo, m, [-W / 2, y + (r - off) * 0.3, 0], [1, D + 0.4, 1], [Math.PI / 2, 0, 0]);
      add(c, logGeo, m, [W / 2, y + (r - off) * 0.3, 0], [1, D + 0.4, 1], [Math.PI / 2, 0, 0]);
      // front with a door opening in the middle
      if (i < 4) {
        const seg = (W - 1.0) / 2 + 0.2;
        add(c, logGeo, m, [-W / 2 + seg / 2 - 0.2, y + off * 0.3, D / 2], [1, seg, 1], [0, 0, Math.PI / 2]);
        add(c, logGeo, m, [W / 2 - seg / 2 + 0.2, y + off * 0.3, D / 2], [1, seg, 1], [0, 0, Math.PI / 2]);
      } else add(c, logGeo, m, [0, y + off * 0.3, D / 2], [1, W + 0.4, 1], [0, 0, Math.PI / 2]);
    }
    const top = r + 6 * r * 1.8;
    // gable roof made of green slats
    const roofMat = M(0x3f8f3a, { roughness: 0.8 });
    for (const s of [-1, 1]) add(c, BOX, roofMat, [s * W * 0.26, top + 0.55, 0], [W * 0.62, 0.1, D + 0.6], [0, 0, -s * 0.6]);
    add(c, logGeo, logs[0], [0, top + 0.95, 0], [1.2, D + 0.7, 1.2], [Math.PI / 2, 0, 0]);
    this.roofs.push(c);
    // tiny window
    add(c, BOX, M(0xffe7a0, { emissive: 0x664400, emissiveIntensity: 0.3 }), [-W / 2 - 0.02, top * 0.55, 0], [0.04, 0.45, 0.6], [0, 0, 0], false);
    this.box(x0 - 0.15, x1 + 0.15, z0 - 0.15, z1 + 0.15);
    this.cabinTop = top;
  }
  buildExtras() {
    const g = this.group;
    // picnic table
    const pt = new THREE.Group(); pt.position.set(1.6, 0, 3.4); g.add(pt);
    const wood = M(0xc8955a, { roughness: 0.85 });
    add(pt, BOX, wood, [0, 0.62, 0], [2.0, 0.08, 0.9]);
    for (const z of [-0.75, 0.75]) add(pt, BOX, wood, [0, 0.36, z], [2.0, 0.07, 0.32]);
    for (const x of [-0.8, 0.8]) for (const s of [-1, 1]) add(pt, BOX, wood, [x, 0.32, s * 0.25], [0.08, 0.66, 0.08], [s * 0.45, 0, 0]);
    this.box(0.55, 2.65, 2.85, 3.95);
    // tire pile in the corner
    const tire = new THREE.TorusGeometry(0.42, 0.17, 10, 22), black = M(0x2a2a2e, { roughness: 0.9 });
    [[8.6, -5.7, 0.17], [8.0, -5.9, 0.17], [8.3, -5.75, 0.5]].forEach(([x, z, y]) => add(g, tire, black, [x, y, z], 1, [Math.PI / 2, 0, 0]));
    this.box(7.4, 9.2, -6.4, -5.2);
    // puddles (rain) and a snowman (snow)
    this.puddles = new THREE.Group(); g.add(this.puddles);
    const pud = new THREE.MeshStandardMaterial({ color: 0x8aa2b8, roughness: 0.05, metalness: 0.4, transparent: true, opacity: 0.75 });
    [[-3.4, 0.6, 1.1], [3.0, -4.6, 0.7], [-1.2, -4.5, 0.8], [4.0, 5.9, 0.6], [-5.6, 2.5, 0.7]].forEach(([x, z, s]) =>
      add(this.puddles, new THREE.CircleGeometry(1, 24), pud, [x, 0.02, z], [s * 1.3, s, 1], [-Math.PI / 2, 0, 0], false));
    this.snowman = new THREE.Group(); this.snowman.position.set(-3.4, 0, 0.6); g.add(this.snowman);
    const snowM = M(0xffffff, { roughness: 1 });
    add(this.snowman, SPH, snowM, [0, 0.4, 0], 0.45); add(this.snowman, SPH, snowM, [0, 1.0, 0], 0.33); add(this.snowman, SPH, snowM, [0, 1.48, 0], 0.24);
    add(this.snowman, new THREE.ConeGeometry(0.05, 0.25, 8), M(0xff8a26), [0, 1.48, 0.3], 1, [Math.PI / 2, 0, 0]);
    [-0.08, 0.08].forEach(x => add(this.snowman, SPH, M(0x111111), [x, 1.56, 0.21], 0.03));
    add(this.snowman, CYL, M(0x111111), [0, 1.75, 0], [0.2, 0.25, 0.2]);
    add(this.snowman, CYL, M(0x111111), [0, 1.63, 0], [0.3, 0.02, 0.3]);
    add(this.snowman, BOX, M(0xe23b3b), [0, 1.27, 0], [0.5, 0.08, 0.5]);
    // snow piles along the fences / on the cabin
    this.snowPiles = new THREE.Group(); g.add(this.snowPiles);
    for (let i = 0; i < 16; i++) add(this.snowPiles, SPH, snowM, [-8 + i * 1.15, 0.05, -6.7 + (i % 3) * 0.1], [0.6, 0.18, 0.4], [0, 0, 0], false);
    for (let i = 0; i < 12; i++) add(this.snowPiles, SPH, snowM, [9.5, 0.05, -6 + i * 1.1], [0.4, 0.16, 0.6], [0, 0, 0], false);
    for (let i = 0; i < 10; i++) add(this.snowPiles, SPH, snowM, [(Math.random() - 0.5) * 17, 0.03, (Math.random() - 0.5) * 12], [0.7, 0.06, 0.5], [0, Math.random() * 3, 0], false);
    add(this.snowPiles, BOX, snowM, [6.75, this.cabinTop + 0.75, 4.45], [3.6, 0.12, 3.4], [0, 0, 0], false);
    this.snowmanBox = [-3.85, -2.95, 0.15, 1.05];
  }
  buildToys() {
    const g = this.group;
    const wheel = new THREE.CylinderGeometry(0.07, 0.07, 0.05, 12), black = M(0x222222);
    const car = (col, x, z, yaw) => {
      const c = new THREE.Group();
      add(c, rb(0.5, 0.16, 0.28, 0.06), M(col, { roughness: 0.4 }), [0, 0.13, 0]);
      add(c, rb(0.26, 0.13, 0.24, 0.05), M(0xbfe6ff, { roughness: 0.1 }), [-0.03, 0.26, 0]);
      for (const [wx, wz] of [[-0.16, -0.14], [0.16, -0.14], [-0.16, 0.14], [0.16, 0.14]]) add(c, wheel, black, [wx, 0.07, wz], 1, [Math.PI / 2, 0, 0]);
      g.add(c); this.addBlock(c, { h: 0, r: 0.3, x, z, yaw, kind: 'car' });
    };
    const truck = (x, z, yaw) => {
      const c = new THREE.Group();
      add(c, rb(0.32, 0.26, 0.34, 0.05), M(0xffc21f, { roughness: 0.4 }), [0.24, 0.2, 0]);
      add(c, rb(0.5, 0.2, 0.4, 0.04), M(0xff8a26, { roughness: 0.4 }), [-0.18, 0.24, 0], [0, 0, 0.12]);
      for (const [wx, wz] of [[-0.25, -0.19], [0.25, -0.19], [-0.25, 0.19], [0.25, 0.19]]) add(c, new THREE.CylinderGeometry(0.09, 0.09, 0.06, 12), black, [wx, 0.09, wz], 1, [Math.PI / 2, 0, 0]);
      g.add(c); this.addBlock(c, { h: 0, r: 0.4, x, z, yaw, kind: 'truck' });
    };
    const hoop = (col, x, z) => {
      const m = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.03, 6, 28), M(col, { roughness: 0.5 }));
      g.add(m); this.addBlock(m, { h: 0.06, r: 0.42, x, z, rot: [Math.PI / 2, 0, 0], yOff: 0, kind: 'hoop' });
    };
    const ball = (col, x, z) => {
      const m = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 12), M(col, { roughness: 0.5 }));
      g.add(m); this.addBlock(m, { h: 0.44, r: 0.24, x, z, kind: 'ball' });
    };
    car(0xe23b3b, -5.0, 1.8, 0.4); car(0x3d7fe0, -1.0, 0.9, 2.1); car(0x3dae4a, 3.6, 0.2, -0.6); car(0xff8fc4, -6.4, 5.4, 1.0);
    truck(-3.4, 3.2, 0.3); truck(2.6, -0.7, 2.6); truck(-6.6, -1.0, -1.2);
    hoop(0xff8fc4, -2.2, 5.6); hoop(0x7bd389, -1.7, 5.9); hoop(0xb58cff, -2.6, 5.2); hoop(0xffd23a, 4.2, -5.0);
    ball(0xe23b3b, 0.2, 5.4); ball(0x3d7fe0, -4.6, -1.0); ball(0xffd23a, 3.3, 5.0);
  }

  // ------------------------------------------------------------------ weather
  buildWeather() {
    // rain: falling streaks
    const N = 1400;
    const rpos = new Float32Array(N * 6);
    this.rainDrops = Array.from({ length: N }, () => [Math.random() * 30 - 15, Math.random() * 12, Math.random() * 22 - 10]);
    const rgeo = new THREE.BufferGeometry(); rgeo.setAttribute('position', new THREE.BufferAttribute(rpos, 3));
    this.rain = new THREE.LineSegments(rgeo, new THREE.LineBasicMaterial({ color: 0xc8d6ea, transparent: true, opacity: 0.55 }));
    this.rain.frustumCulled = false; this.group.add(this.rain);
    // snow: drifting flakes
    const S = 1600, spos = new Float32Array(S * 3);
    this.flakes = Array.from({ length: S }, () => [Math.random() * 30 - 15, Math.random() * 12, Math.random() * 22 - 10, Math.random() * 6]);
    const sgeo = new THREE.BufferGeometry(); sgeo.setAttribute('position', new THREE.BufferAttribute(spos, 3));
    const flakeTex = canvasTex(32, 32, c => { const gr = c.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = gr; c.fillRect(0, 0, 32, 32); });
    this.snow = new THREE.Points(sgeo, new THREE.PointsMaterial({ size: 0.14, map: flakeTex, transparent: true, depthWrite: false }));
    this.snow.frustumCulled = false; this.group.add(this.snow);
  }
  setWeather(w) {
    this.weather = w;
    const rainy = w === 'rain';
    this.rain.visible = rainy; this.puddles.visible = rainy;
    this.snow.visible = !rainy; this.snowman.visible = !rainy; this.snowPiles.visible = !rainy;
    this.grassMat.color.set(rainy ? 0xb8c4b0 : 0xf2f6fa);
    if (!rainy) this.grassMat.color.lerp(new THREE.Color(0xffffff), 0.6);
    const hs = this.hotspots.find(h => h.id === 'weather');
    if (hs) hs.name = rainy ? 'big puddle' : 'snowman';
    this.colliders = this.colliders.filter(c => c !== this.snowmanBox);
    if (!rainy) this.colliders.push(this.snowmanBox);
    this.lighting = rainy
      ? { bg: 0x7d8896, sky: 0xc4ccd8, ground: 0x4a5a44, hemi: 1.35, sun: 0xdfe6f0, sunI: 1.1, fill: 0.45, exposure: 1.0, fog: [26, 70] }
      : { bg: 0xcfdbe8, sky: 0xffffff, ground: 0x9aa6b4, hemi: 1.45, sun: 0xfff6ea, sunI: 1.6, fill: 0.5, exposure: 1.0, fog: [28, 75] };
  }
  update(dt) {
    if (this.rain.visible) {
      const a = this.rain.geometry.attributes.position.array;
      this.rainDrops.forEach((d, i) => {
        d[1] -= dt * 16; d[0] -= dt * 1.5;
        if (d[1] < 0) { d[1] = 10 + Math.random() * 2; d[0] = Math.random() * 30 - 15; d[2] = Math.random() * 22 - 10; }
        a.set([d[0], d[1], d[2], d[0] + 0.05, d[1] + 0.45, d[2]], i * 6);
      });
      this.rain.geometry.attributes.position.needsUpdate = true;
    }
    if (this.snow.visible) {
      const a = this.snow.geometry.attributes.position.array, t = performance.now() / 1000;
      this.flakes.forEach((f, i) => {
        f[1] -= dt * 1.1;
        if (f[1] < 0) { f[1] = 11 + Math.random(); f[0] = Math.random() * 30 - 15; f[2] = Math.random() * 22 - 10; }
        a[i * 3] = f[0] + Math.sin(t * 0.8 + f[3]) * 0.5; a[i * 3 + 1] = f[1]; a[i * 3 + 2] = f[2] + Math.cos(t * 0.6 + f[3]) * 0.3;
      });
      this.snow.geometry.attributes.position.needsUpdate = true;
    }
  }

  // ------------------------------------------------------------------ crime scene dressing
  setCrimes(ids) {
    this.crimeProps.clear();
    const g = this.crimeProps;
    if (ids.includes('snacks')) {   // ransacked picnic
      add(g, BOX, M(0xe23b3b, { roughness: 1 }), [1.6, 0.665, 3.4], [1.4, 0.01, 0.7], [0, 0.1, 0], false);
      for (let i = 0; i < 20; i++) add(g, new THREE.SphereGeometry(0.03, 6, 4), M(0xffa53a), [1.0 + Math.random() * 1.2, 0.68, 3.1 + Math.random() * 0.6], 1, [0, 0, 0], false);
      for (let i = 0; i < 4; i++) add(g, rb(0.14, 0.22, 0.1, 0.02), M(0x7bd389), [0.6 + i * 0.5, 0.06, 4.3 + (i % 2) * 0.3], 1, [Math.PI / 2, i, 0]);
      for (let i = 0; i < 5; i++) add(g, new THREE.SphereGeometry(0.08, 8, 6, 0, Math.PI), M(0xff8a26), [2.4 + Math.random(), 0.03, 2.3 + Math.random()], [1, 0.4, 1], [-Math.PI / 2, 0, 0], false);   // orange peels
    }
    if (ids.includes('naptime')) {  // hula hoops in the trees, trucks on the cabin roof, nap mats everywhere
      const cols = [0xff8fc4, 0x7bd389, 0xb58cff, 0xffd23a];
      this.treeLeaves.slice(0, 4).forEach((l, i) => add(g, new THREE.TorusGeometry(0.42, 0.03, 6, 28), M(cols[i]), [l.position.x, l.position.y - 0.3, l.position.z + 0.9], 1, [0.3, 0, 0.4]));
      add(g, rb(0.5, 0.26, 0.34, 0.05), M(0xffc21f), [6.6, this.cabinTop + 0.75, 4.2], 1, [0, 0, 0.6]);
      const matCols = [0x5aa7ff, 0xff8fc4, 0x7bd389, 0xffd23a, 0xb58cff];
      for (let i = 0; i < 7; i++) add(g, rb(1.4, 0.06, 0.7, 0.03), M(matCols[i % 5]), [Math.random() * 14 - 6, 0.04, Math.random() * 10 - 5], 1, [0, Math.random() * 3, 0]);
    }
    if (ids.includes('keys')) {     // a fresh hole in the sandbox
      add(g, new THREE.CircleGeometry(0.32, 20), M(0xb8995a, { roughness: 1 }), [-6.4, 0.105, -4.7], 1, [-Math.PI / 2, 0, 0], false);
      add(g, new THREE.SphereGeometry(0.35, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), M(0xf0d58a, { roughness: 1 }), [-5.9, 0.1, -4.4], [1, 0.45, 1]);
      for (let i = 0; i < 16; i++) add(g, new THREE.SphereGeometry(0.04, 6, 4), M(0xf0d58a), [-6.6 + Math.random() * 2.2, 0.03, -3.3 + Math.random() * 0.9], 1, [0, 0, 0], false);
    }
  }
}
