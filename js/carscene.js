// ============================================================================
//  GAME OVER: Noah in his car seat, looking out the window, driving off in
//  the rain. The saddest scene in gaming history.
// ============================================================================
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { Person, M } from './characters.js';
import { NOAH } from './data.js';

export class CarScene {
  constructor() {
    const s = this.scene = new THREE.Scene();
    s.background = new THREE.Color(0x4a5566);
    s.fog = new THREE.Fog(0x5a6576, 6, 30);
    this.camera = new THREE.PerspectiveCamera(40, innerWidth / innerHeight, 0.05, 100);
    s.add(new THREE.HemisphereLight(0xb8c6dc, 0x2a3850, 1.7));
    const key = new THREE.DirectionalLight(0x9fb4d0, 1.4); key.position.set(-2, 3, -4); s.add(key);
    const face = new THREE.PointLight(0xc8d8f0, 2.2, 4); face.position.set(-1.2, 1.6, 0.6); s.add(face);
    this.flashLight = new THREE.PointLight(0xffe8b0, 0, 6); this.flashLight.position.set(0, 2, -1.6); s.add(this.flashLight);

    // ---- outside world (moves past the window)
    this.outside = new THREE.Group(); s.add(this.outside);
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(200, 40), M(0x4c5a4a, { roughness: 1 }));
    ground.rotation.x = -Math.PI / 2; ground.position.set(0, -0.6, -15); s.add(ground);
    const road = new THREE.Mesh(new THREE.PlaneGeometry(200, 4), M(0x2c2f36, { roughness: 0.4, metalness: 0.2 }));
    road.rotation.x = -Math.PI / 2; road.position.set(0, -0.58, -3.5); s.add(road);
    this.movers = [];
    const tree = () => {
      const g = new THREE.Group();
      const t = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.2, 2, 8), M(0x3a2f28)); t.position.y = 0.4; g.add(t);
      const l = new THREE.Mesh(new THREE.SphereGeometry(1.1, 12, 10), M(0x2f4a36, { roughness: 1 })); l.position.y = 2; g.add(l);
      return g;
    };
    const pole = () => {
      const g = new THREE.Group();
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 4.5, 6), M(0x555a60)); p.position.y = 1.6; g.add(p);
      const h = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.08, 0.1), M(0x555a60)); h.position.set(0.3, 3.8, 0); g.add(h);
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffe8a0 })); b.position.set(0.65, 3.7, 0); g.add(b);
      return g;
    };
    for (let i = 0; i < 9; i++) { const t = tree(); t.position.set(-30 + i * 7.5, -0.6, -7 - (i % 3) * 3); this.outside.add(t); this.movers.push({ o: t, speed: 1 }); }
    for (let i = 0; i < 4; i++) { const p = pole(); p.position.set(-24 + i * 14, -0.6, -5); this.outside.add(p); this.movers.push({ o: p, speed: 1 }); }
    // the daycare, slowly leaving us behind
    const dc = this.daycare = new THREE.Group();
    const body = new THREE.Mesh(new THREE.BoxGeometry(7, 3, 3), M(0xd9b48a)); body.position.y = 0.9; dc.add(body);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(5.2, 1.8, 4), M(0x9a3a2a)); roof.rotation.y = Math.PI / 4; roof.position.y = 3.3; roof.scale.z = 0.5; dc.add(roof);
    const cv = document.createElement('canvas'); cv.width = 512; cv.height = 96; const g = cv.getContext('2d');
    g.fillStyle = '#ffd23a'; g.fillRect(0, 0, 512, 96); g.fillStyle = '#c8221a'; g.font = '900 52px Nunito, Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('SUNSHINE DAYCARE', 256, 50);
    const st = new THREE.CanvasTexture(cv); st.colorSpace = THREE.SRGBColorSpace;
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(5, 0.9), new THREE.MeshBasicMaterial({ map: st })); sign.position.set(0, 2.0, 1.52); dc.add(sign);
    for (const x of [-2.3, 2.3]) { const w = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.9), new THREE.MeshBasicMaterial({ color: 0xffe7a0 })); w.position.set(x, 0.8, 1.52); dc.add(w); }
    dc.position.set(-1, -0.6, -11); s.add(dc);

    // ---- car interior
    const inside = new THREE.Group(); s.add(inside);
    const trim = M(0x2a2d34, { roughness: 0.8 }), trim2 = M(0x3a3e47, { roughness: 0.9 });
    const box = (w, h, d, x, y, z, m = trim) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); inside.add(b); return b; };
    box(6, 1.3, 0.2, 0, 0.25, -1.5);           // door panel under the window
    box(6, 0.9, 0.2, 0, 2.55, -1.5);           // above the window
    box(0.4, 1.4, 0.22, -1.7, 1.6, -1.48);     // window pillars
    box(0.4, 1.4, 0.22, 1.7, 1.6, -1.48);
    box(6, 0.2, 4, 0, 3.0, 0, trim2);          // roof
    box(3.2, 0.08, 0.08, 0, 0.92, -1.36, M(0x50545e));   // window sill
    // rainy glass
    this.rainCv = document.createElement('canvas'); this.rainCv.width = 512; this.rainCv.height = 256;
    this.rainTex = new THREE.CanvasTexture(this.rainCv);
    const glass = new THREE.Mesh(new THREE.PlaneGeometry(3.0, 1.4), new THREE.MeshBasicMaterial({ map: this.rainTex, transparent: true, depthWrite: false }));
    glass.position.set(0, 1.6, -1.42); inside.add(glass);
    this.drops = Array.from({ length: 70 }, () => this.newDrop(true));
    // car seat
    const seat = new THREE.Group(); seat.position.set(0.15, 0, -0.55); inside.add(seat);
    const shell = M(0x30343c, { roughness: 0.7 }), pad = M(0x4a4f5c, { roughness: 1 });
    const rb = (w, h, d, r) => new RoundedBoxGeometry(w, h, d, 3, r);
    const add = (geo, m, x, y, z, rx = 0, ry = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.set(rx, ry, 0); seat.add(o); return o; };
    add(rb(0.9, 0.2, 0.9, 0.08), shell, 0, 0.35, 0);
    add(rb(0.9, 1.3, 0.18, 0.08), shell, 0.48, 0.95, 0, 0, Math.PI / 2 - 0.15);    // backrest (behind Noah)
    add(rb(0.18, 0.55, 0.9, 0.08), shell, 0, 0.62, -0.45);
    add(rb(0.18, 0.55, 0.9, 0.08), shell, 0, 0.62, 0.45);
    add(rb(0.5, 0.35, 0.18, 0.06), pad, 0.32, 1.45, -0.32);                          // head wings
    add(rb(0.5, 0.35, 0.18, 0.06), pad, 0.32, 1.45, 0.32);
    // big rear seat behind
    box(1.2, 0.5, 3.6, 1.3, 0.2, 0, M(0x22252b));
    box(0.3, 1.6, 3.6, 1.9, 1.0, 0, M(0x22252b));

    // Noah (sad version)
    const sadNoah = { ...NOAH, brows: 'sad', mouth: 'frown', props: [] };
    this.noah = new Person(sadNoah, { shoes: 'red' });
    this.noah.root.position.set(0.12, 0.42 - this.noah.legLen, -0.55);
    this.noah.faceYaw(-Math.PI / 2, true);      // facing the front of the car
    this.noah.setPose('sit');
    this.noah.lookTarget = new THREE.Vector3(-2.6, 1.3, -2.2);
    s.add(this.noah.root);
    this.tear = new THREE.Mesh(new THREE.SphereGeometry(0.025, 8, 6), new THREE.MeshStandardMaterial({ color: 0x9fd3ff, transparent: true, opacity: 0.85, roughness: 0.05 }));
    s.add(this.tear);
    this.t = 0;
  }
  newDrop(anywhere = false) {
    return { x: Math.random() * 512, y: anywhere ? Math.random() * 256 : -10, r: 2 + Math.random() * 4, v: 10 + Math.random() * 50, trail: [] };
  }
  start() {
    this.t = 0;
    this.daycare.position.set(-1, -0.6, -11);
    this.camera.aspect = innerWidth / innerHeight; this.camera.updateProjectionMatrix();
  }
  update(dt) {
    this.t += dt;
    const t = this.t;
    // scenery slides past (we're driving to the left)
    for (const m of this.movers) { m.o.position.x += dt * 9; if (m.o.position.x > 34) m.o.position.x -= 66; }
    this.daycare.position.x += dt * 2.2;
    // the camera sits up front across the car, looking back at Noah's sad little face and the window
    const port = this.camera.aspect < 1 ? 1.5 : 1;
    this.camera.position.set(-1.95 * port + Math.sin(t * 0.3) * 0.05, 1.22 + Math.sin(t * 7) * 0.006, 0.4 * port);
    this.camera.lookAt(0.05, 1.0, -0.75);
    this.flashLight.intensity = Math.max(0, Math.sin(t * 0.7 + 1) - 0.85) * 25;   // passing street lights
    this.noah.update(dt, null);
    this.noah.body.position.y += Math.sin(t * 6) * 0.004;
    // a single tear rolling down his cheek
    const R = this.noah.R, k = (t % 4) / 4;
    const tp = this.noah.head.localToWorld(new THREE.Vector3(R * 0.42, -R * (0.15 + k * 0.6), R * 0.86 - k * R * 0.15));
    this.tear.position.copy(tp);
    this.tear.visible = t > 2.5 && k < 0.9;
    // rain on the window
    const g = this.rainCv.getContext('2d');
    g.clearRect(0, 0, 512, 256);
    g.fillStyle = 'rgba(160,180,210,0.10)'; g.fillRect(0, 0, 512, 256);
    for (const d of this.drops) {
      d.y += d.v * dt * (d.r > 4.5 ? 2.5 : 1); d.x -= dt * 6;
      if (Math.random() < 0.02) d.v = 10 + Math.random() * 60;
      if (d.y > 270 || d.x < -10) Object.assign(d, this.newDrop());
      g.strokeStyle = 'rgba(220,235,255,0.35)'; g.lineWidth = d.r * 0.6;
      g.beginPath(); g.moveTo(d.x + 3, d.y - d.v * 0.4); g.lineTo(d.x, d.y); g.stroke();
      g.fillStyle = 'rgba(235,245,255,0.6)'; g.beginPath(); g.arc(d.x, d.y, d.r, 0, 7); g.fill();
    }
    this.rainTex.needsUpdate = true;
  }
}
