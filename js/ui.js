// ============================================================================
//  UI: portraits, case file, suspect card, Candidate Culprit + crayon sketch,
//  HUD, toasts and world-space speech bubbles
// ============================================================================
import * as THREE from 'three';
import { Person, Dog } from './characters.js';
import { CSS } from './data.js';
import { chipsFor, clueShort, knowledgeOf, filterBy } from './logic.js';
import { markupHTML } from './dialogue.js';
import { sfx } from './audio.js';

const $ = id => document.getElementById(id);

// ---------------------------------------------------------------- portraits
let pr = null;
export function makePortraits(defs, layers, weather = null) {
  if (!pr) {
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
    renderer.setPixelRatio(1); renderer.setSize(240, 280);
    const scene = new THREE.Scene();
    scene.add(new THREE.HemisphereLight(0xffffff, 0x445577, 1.6));
    const key = new THREE.DirectionalLight(0xffffff, 2.0); key.position.set(2, 3, 4); scene.add(key);
    const cam = new THREE.PerspectiveCamera(30, 240 / 280, 0.1, 50);
    pr = { renderer, scene, cam };
  }
  const out = {};
  const front = new THREE.Vector3(0, 0, 10);
  for (const def of defs) {
    const dog = def.species === 'dog';
    const p = dog ? new Dog(def, layers?.[def.id] || {}) : new Person(def, layers?.[def.id] || {});
    if (weather === 'snow') p.setWeather('snow');      // beanies in the snow (umbrellas would hide faces)
    p.update(1, front); p.update(1, front);
    if (dog) p.head.rotation.z = 0.15;
    pr.scene.add(p.root);
    const headY = p.headY(), hz = dog ? 0.42 : 0;
    const dist = p.R * (dog ? 8.5 : 7.2);
    pr.cam.position.set(0, headY - p.R * 0.15, dist + hz);
    pr.cam.lookAt(0, headY - p.R * (dog ? 1.0 : 0.75), hz);
    pr.renderer.render(pr.scene, pr.cam);
    out[def.id] = pr.renderer.domElement.toDataURL('image/png');
    pr.scene.remove(p.root);
    p.dispose();
  }
  return out;
}

// ---------------------------------------------------------------- HUD
export function setClock(text, warn) {
  $('clockTime').textContent = text;
  $('clock').classList.toggle('warn', !!warn);
}
export function setStrikes(left, max = 3) {
  $('strikes').innerHTML = Array.from({ length: max }, (_, i) => `<span class="${i < left ? '' : 'x'}">❤️</span>`).join('');
}
export function setClueCount(n, N) { $('clueCount').innerHTML = `🔎 <b>${n}</b>/${N} clues`; }
let toastT = 0;
export function toast(html, ms = 2200) {
  const t = $('toast'); t.innerHTML = html; t.classList.add('show');
  clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), ms);
}

// ---------------------------------------------------------------- bubbles over heads
const bubbles = [];
export function bubble(person, html, cls = '', ms = 2000) {
  const el = document.createElement('div');
  el.className = 'bub ' + cls; el.innerHTML = html;
  $('bubbles').appendChild(el);
  const b = { person, el, until: ms ? performance.now() + ms : Infinity, yOff: 0 };
  bubbles.push(b);
  return b;
}
export function clearBubbles(filter = () => true) {
  for (let i = bubbles.length - 1; i >= 0; i--) if (filter(bubbles[i])) { bubbles[i].el.remove(); bubbles.splice(i, 1); }
}
const tmpV = new THREE.Vector3();
export function updateBubbles(camera) {
  const now = performance.now();
  for (let i = bubbles.length - 1; i >= 0; i--) {
    const b = bubbles[i];
    if (now > b.until || !b.person.root.parent) { b.el.remove(); bubbles.splice(i, 1); continue; }
    b.person.topWorld(tmpV); tmpV.y += b.yOff;
    tmpV.project(camera);
    const vis = tmpV.z < 1;
    b.el.style.display = vis ? '' : 'none';
    b.el.style.left = ((tmpV.x + 1) / 2 * innerWidth) + 'px';
    b.el.style.top = ((1 - tmpV.y) / 2 * innerHeight) + 'px';
  }
}

// ---------------------------------------------------------------- suspect card
export function chipHTML(def, profile) {
  const chips = chipsFor(profile, def).map(c => `<span class="chip${c.off ? ' off' : ''}" style="border-color:${c.c};color:${c.c}">${c.t}</span>`);
  if (def.joke) chips.push(`<span class="chip" style="border-color:#ff7a00;color:#ff7a00">${def.joke}</span>`);
  return chips.join('');
}
export function showCard(def, profile, portrait, { flipped, wrong, onTalk, onAccuse, onFlip }) {
  $('cardImg').src = portrait;
  $('cardName').textContent = def.name;
  $('cardRole').textContent = def.role;
  $('cardChips').innerHTML = chipHTML(def, profile);
  $('flipBtn').textContent = flipped ? '↩ Un-rule out' : '❌ Rule out';
  $('accuseBtn').disabled = !!wrong;
  $('talkBtn').onclick = () => { hideCard(); onTalk(); };
  $('accuseBtn').onclick = () => { hideCard(); onAccuse(); };
  $('flipBtn').onclick = () => { onFlip(); hideCard(); };
  $('cardClose').onclick = () => { sfx.back(); hideCard(); };
  $('card').classList.add('show');
}
export function hideCard() { $('card').classList.remove('show'); }
export const cardOpen = () => $('card').classList.contains('show');

// ---------------------------------------------------------------- case file
export function renderCaseFile(G, { onToggle, onOpen }) {
  $('caseCrime').textContent = '— ' + G.crimes.map(c => c.title).join(' + ');
  const revealed = G.clues.slice(0, G.revealed);
  $('nbCount').textContent = `(${G.revealed} of ${G.clues.length})`;
  $('clueList').innerHTML = revealed.length
    ? revealed.map(st => `<li>The baddy: ${markupHTML(clueShort(st))}</li>`).join('')
    : '<li class="none">No clues yet... search the ✨ sparkly spots!</li>';
  $('autoFlip').checked = G.autoFlip;
  const flipped = flippedSet(G);
  $('grid').innerHTML = G.cast.map(def => {
    const prof = G.profiles.find(p => p.id === def.id);
    const cls = ['sus', flipped.has(def.id) ? 'flipped' : '', G.wrong.has(def.id) ? 'wrong' : ''].join(' ');
    return `<div class="${cls}" data-id="${def.id}">
      <img src="${G.portraits[def.id]}" alt="">
      <div class="sn">${def.name}</div>
      <div class="chips">${chipsFor(prof, def).filter(c => !c.off).map(c => `<span class="chip" style="border-color:${c.c};color:${c.c}">${c.t}</span>`).join('')}</div>
    </div>`;
  }).join('');
  $('grid').querySelectorAll('.sus').forEach(el => {
    const id = el.dataset.id;
    let pressT = 0, longFired = false;
    el.onpointerdown = () => { longFired = false; pressT = setTimeout(() => { longFired = true; onOpen(id); }, 520); };
    el.onpointerup = el.onpointerleave = () => clearTimeout(pressT);
    el.onclick = () => { if (!longFired) { onToggle(id); } };
    el.oncontextmenu = e => { e.preventDefault(); clearTimeout(pressT); onOpen(id); };
  });
}
export function flippedSet(G) {
  const s = new Set(G.flipped);
  for (const id of G.wrong) s.add(id);
  if (G.autoFlip) {
    const ok = new Set(filterBy(G.profiles, G.clues.slice(0, G.revealed)).map(p => p.id));
    for (const p of G.cast) if (!ok.has(p.id)) s.add(p.id);
  }
  return s;
}

// ---------------------------------------------------------------- candidate culprit
const sw = (c, no) => `<span class="sw${no ? ' no' : ''}" style="background:${CSS[c]}"></span>`;
export function renderCulprit(G) {
  const K = knowledgeOf(G.clues.slice(0, G.revealed));
  const rows = [];
  const multi = (ic, label, k, verb = 'is') => {
    if (k.is) rows.push(`<li><span class="ic">${ic}</span>${label} ${verb} ${sw(k.is)} <span style="color:${CSS[k.is]}">${k.is.toUpperCase()}</span></li>`);
    else if (k.not.length) rows.push(`<li><span class="ic">${ic}</span>${label} ${verb} <span style="color:#ff6a60">NOT</span> ${k.not.map(c => sw(c, true)).join('')} <small style="opacity:.75">(${k.not.join(', ')})</small></li>`);
    else rows.push(`<li class="unk"><span class="ic">${ic}</span>${label}: ???</li>`);
  };
  const bool = (ic, v, yes, no, unk) => {
    if (v === true) rows.push(`<li><span class="ic">${ic}</span>${yes}</li>`);
    else if (v === false) rows.push(`<li><span class="ic">${ic}</span>${no}</li>`);
    else rows.push(`<li class="unk"><span class="ic">${ic}</span>${unk}</li>`);
  };
  multi('💇', 'Hair', K.hair);
  bool('🧑', K.grownup, 'Is a <span style="color:#ff9a3c">GROWN-UP</span>', 'Is a <span style="color:#ff9a3c">KID</span>', 'Grown-up or kid? ???');
  bool('🚻', K.male, 'Is a <span style="color:#5aa7ff">BOY or a MAN</span>', 'Is a <span style="color:#ff8fc4">GIRL or a LADY</span>', 'Boy or girl? ???');
  bool('👓', K.glasses, 'Wears <span style="color:#5aa7ff">GLASSES</span>', '<span style="color:#ff6a60">NO</span> glasses', 'Glasses? ???');
  multi('👕', 'Shirt', K.shirt);
  multi('👟', 'Shoes', K.shoes, 'are');
  if (!G.noHat) bool('🧢', K.hat, 'Wears a <span style="color:#ff9a3c">HAT</span>', '<span style="color:#ff6a60">NO</span> hat', 'Hat? ???');
  bool('⭐', K.sticker, 'Has a <span style="color:#ffd23a">GOLD STAR</span> sticker', '<span style="color:#ff6a60">NO</span> star sticker', 'Star sticker? ???');
  bool('🩹', K.bandaid, 'Has a <span style="color:#ffb37a">BAND-AID</span>', '<span style="color:#ff6a60">NO</span> band-aid', 'Band-aid? ???');
  // known facts first
  rows.sort((a, b) => (a.includes('unk') ? 1 : 0) - (b.includes('unk') ? 1 : 0));
  $('ccList').innerHTML = rows.join('');
  const n = filterBy(G.profiles, G.clues.slice(0, G.revealed)).filter(p => !G.wrong.has(p.id)).length;
  const pairLeft = G.guilty.length > 1 && n === G.guilty.length;
  $('ccCount').innerHTML = G.revealed === 0 ? '🔎 No clues yet! Go search the sparkly spots.'
    : n === 1 ? '🎯 Only <b class="gold-t">ONE</b> person matches all the clues! Who is it?!'
    : pairLeft && G.revealed === G.clues.length ? '🎯 Only <b class="gold-t">TWO</b> people match ALL the clues... and they\'re both named Judith. <i>Ditto?</i>'
    : `🤔 <b class="gold-t">${n}</b> people still match all the clues.`;
  $('ponderLeft').textContent = `(${G.pondersLeft} left)`;
  $('ponderBtn').disabled = G.pondersLeft <= 0 || G.pondering;
  $('ponderHint').textContent = G.pondersLeft > 0 ? 'Noah draws what he thinks the baddy looks like.' : 'Noah is all out of crayons! (No more ponders.)';
  if (!G.sketchK) blankSketch();
  else if (!G.pondering) drawSketch(G.sketchK, false);
}

// ---------------------------------------------------------------- the crayon sketch
const SK = { skin: '#f7c9a0', paper: '#fffdf3', ink: '#2b2b38', unk: '#9aa0aa' };
const HEX = { red: '#e0422c', brown: '#7a4a26', blonde: '#f2c230', black: '#26222a', grey: '#a5a5ad',
  blue: '#2f6fe0', pink: '#ff7ab8', orange: '#ff8a26', yellow: '#ffd21f', purple: '#8f4ad8', green: '#2e9e3e', white: '#f2f2f2' };
function paper(g, w, h) {
  g.fillStyle = SK.paper; g.fillRect(0, 0, w, h);
  g.strokeStyle = 'rgba(90,140,220,.18)'; g.lineWidth = 1.5;
  for (let y = 40; y < h; y += 30) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
  g.strokeStyle = 'rgba(230,80,80,.25)'; g.beginPath(); g.moveTo(40, 0); g.lineTo(40, h); g.stroke();
}
function blankSketch() {
  const c = $('sketch'), g = c.getContext('2d');
  paper(g, c.width, c.height);
  g.fillStyle = '#8a8fa0'; g.font = '30px "Patrick Hand", cursive'; g.textAlign = 'center';
  g.fillText('Tap "Ponder" and Noah', c.width / 2, 230);
  g.fillText('will draw the baddy!', c.width / 2, 266);
  g.font = '80px serif'; g.fillText('🖍️', c.width / 2, 370);
}
const J = (a = 2) => (Math.random() - 0.5) * a;
function crayonPath(g, pts, color, w = 5, closed = false, passes = 3) {
  g.save(); g.lineCap = 'round'; g.lineJoin = 'round'; g.strokeStyle = color;
  for (let p = 0; p < passes; p++) {
    g.globalAlpha = 0.5 + Math.random() * 0.3; g.lineWidth = w * (0.6 + Math.random() * 0.5);
    g.beginPath();
    pts.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x + J(3), y + J(3)));
    if (closed) g.closePath();
    g.stroke();
  }
  g.restore();
}
function circlePts(cx, cy, rx, ry = rx, n = 28, a0 = 0, a1 = Math.PI * 2) {
  const pts = []; for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; pts.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]); } return pts;
}
function scribbleFill(g, pathFn, box, color, gap = 7) {
  g.save(); g.beginPath(); pathFn(g); g.clip();
  g.strokeStyle = color; g.lineCap = 'round';
  const [x0, y0, x1, y1] = box;
  for (let pass = 0; pass < 2; pass++) {
    g.globalAlpha = 0.55; g.lineWidth = 5 + Math.random() * 2;
    g.beginPath();
    for (let k = -(y1 - y0); k < (x1 - x0); k += gap) {
      g.moveTo(x0 + k + J(4), y1 + J(4)); g.lineTo(x0 + k + (y1 - y0) * (pass ? 0.8 : 1.1) + J(4), y0 + J(4));
    }
    g.stroke();
  }
  g.restore();
}
function qmark(g, x, y, size = 40, color = '#e0422c') {
  g.save(); g.fillStyle = color; g.globalAlpha = 0.85; g.font = `${size}px "Patrick Hand", cursive`; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText('?', x + J(2), y + J(2)); g.restore();
}
function label(g, txt, x, y, size = 26, color = SK.ink, rot = 0) {
  g.save(); g.translate(x, y); g.rotate(rot); g.fillStyle = color; g.font = `${size}px "Patrick Hand", cursive`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, 0, 0); g.restore();
}

// returns a list of "strokes" (functions) so the drawing can appear bit by bit
function sketchOps(K) {
  const ops = [];
  const W = 420, cx = W / 2 + 10;
  const tall = K.grownup === true, small = K.grownup === false;
  const footY = 470;
  const headR = small ? 58 : 50;
  const headY = tall ? 130 : small ? 215 : 170;
  const neckY = headY + headR;
  const bodyBot = tall ? 345 : small ? 375 : 360;
  const shW = small ? 62 : 72;
  const girl = K.male === false, boy = K.male === true;
  const hairC = K.hair.is ? HEX[K.hair.is] : null;
  const shirtC = K.shirt.is ? HEX[K.shirt.is] : null;
  const shoeC = K.shoes.is ? HEX[K.shoes.is] : null;

  ops.push(g => label(g, 'THE BADDY', W / 2, 30, 38, '#d8322a', -0.03));
  // long hair goes behind the head
  if (girl || (!boy && !hairC && false)) {
    ops.push(g => {
      const c = hairC || SK.unk;
      const path = gg => { gg.moveTo(cx - headR - 14, headY - 10); gg.lineTo(cx - headR - 22, headY + headR + 55); gg.lineTo(cx + headR + 22, headY + headR + 55); gg.lineTo(cx + headR + 14, headY - 10); gg.closePath(); };
      if (hairC) scribbleFill(g, path, [cx - 90, headY - 20, cx + 90, headY + headR + 60], c);
      crayonPath(g, [[cx - headR - 14, headY - 10], [cx - headR - 22, headY + headR + 55], [cx + headR + 22, headY + headR + 55], [cx + headR + 14, headY - 10]], hairC ? c : SK.unk, 4);
    });
  }
  // legs / skirt
  ops.push(g => {
    const legC = '#4a5b8c';
    if (girl) {
      const sc = shirtC || SK.unk;
      const path = gg => { gg.moveTo(cx - shW + 10, bodyBot - 10); gg.lineTo(cx - shW - 18, bodyBot + 50); gg.lineTo(cx + shW + 18, bodyBot + 50); gg.lineTo(cx + shW - 10, bodyBot - 10); gg.closePath(); };
      if (shirtC) scribbleFill(g, path, [cx - 100, bodyBot - 20, cx + 100, bodyBot + 60], sc);
      crayonPath(g, [[cx - shW + 10, bodyBot - 10], [cx - shW - 18, bodyBot + 50], [cx + shW + 18, bodyBot + 50], [cx + shW - 10, bodyBot - 10]], shirtC || SK.ink, 4, true);
      crayonPath(g, [[cx - 25, bodyBot + 50], [cx - 28, footY - 12]], SK.skin === '' ? legC : '#e0a070', 9);
      crayonPath(g, [[cx + 25, bodyBot + 50], [cx + 28, footY - 12]], '#e0a070', 9);
    } else {
      crayonPath(g, [[cx - 22, bodyBot], [cx - 30, footY - 12]], legC, 22, false, 4);
      crayonPath(g, [[cx + 22, bodyBot], [cx + 30, footY - 12]], legC, 22, false, 4);
    }
  });
  // shoes
  ops.push(g => {
    [-1, 1].forEach(s => {
      const x = cx + s * 36, y = footY;
      const path = gg => gg.ellipse(x + s * 6, y, 26, 13, 0, 0, Math.PI * 2);
      if (shoeC) scribbleFill(g, path, [x - 40, y - 20, x + 40, y + 20], shoeC, 5);
      crayonPath(g, circlePts(x + s * 6, y, 26, 13), shoeC ? (K.shoes.is === 'white' ? '#888' : shoeC) : SK.ink, 3.5, true);
      if (!shoeC) qmark(g, x + s * 6, y, 26);
    });
  });
  // body / shirt
  const bodyPath = gg => { gg.moveTo(cx - shW, neckY + 12); gg.lineTo(cx + shW, neckY + 12); gg.lineTo(cx + shW - 8, bodyBot); gg.lineTo(cx - shW + 8, bodyBot); gg.closePath(); };
  ops.push(g => {
    if (shirtC) scribbleFill(g, bodyPath, [cx - shW, neckY, cx + shW, bodyBot], shirtC, 6);
    crayonPath(g, [[cx - shW, neckY + 12], [cx + shW, neckY + 12], [cx + shW - 8, bodyBot], [cx - shW + 8, bodyBot]], shirtC && K.shirt.is !== 'white' ? shirtC : SK.ink, 4, true);
    if (!shirtC) qmark(g, cx, (neckY + bodyBot) / 2, 64);
  });
  // arms (one pointing sneakily)
  ops.push(g => {
    const ac = shirtC || '#6a6f80';
    crayonPath(g, [[cx - shW + 4, neckY + 22], [cx - shW - 34, neckY + 70], [cx - shW - 40, neckY + 112]], ac, 13);
    crayonPath(g, [[cx + shW - 4, neckY + 22], [cx + shW + 38, neckY + 60], [cx + shW + 70, neckY + 40]], ac, 13);
    [[cx - shW - 40, neckY + 118], [cx + shW + 76, neckY + 36]].forEach(([x, y]) => {
      scribbleFill(g, gg => gg.arc(x, y, 12, 0, Math.PI * 2), [x - 14, y - 14, x + 14, y + 14], SK.skin, 4);
      crayonPath(g, circlePts(x, y, 12), '#c08060', 2.5, true);
    });
  });
  if (K.sticker === true) ops.push(g => {
    const x = cx - shW * 0.45, y = neckY + 48, pts = [];
    for (let i = 0; i <= 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 8 : 18; pts.push([x + Math.cos(a) * r, y + Math.sin(a) * r]); }
    scribbleFill(g, gg => { pts.forEach(([px, py], i) => gg[i ? 'lineTo' : 'moveTo'](px, py)); gg.closePath(); }, [x - 20, y - 20, x + 20, y + 20], '#ffc21f', 3);
    crayonPath(g, pts, '#d89a00', 2.5, true);
  });
  // head
  ops.push(g => {
    scribbleFill(g, gg => gg.arc(cx, headY, headR, 0, Math.PI * 2), [cx - headR, headY - headR, cx + headR, headY + headR], SK.skin, 6);
    crayonPath(g, circlePts(cx, headY, headR, headR * 1.02), '#c08060', 4, true);
  });
  // face: sneaky baddy face
  ops.push(g => {
    const ey = headY - 4;
    crayonPath(g, [[cx - 30, ey - 22], [cx - 8, ey - 12]], SK.ink, 5);   // angry brows
    crayonPath(g, [[cx + 30, ey - 22], [cx + 8, ey - 12]], SK.ink, 5);
    [-1, 1].forEach(s => { g.save(); g.fillStyle = SK.ink; g.beginPath(); g.arc(cx + s * 18 + J(2), ey + J(2), 6, 0, 7); g.fill(); g.restore(); });
    crayonPath(g, [[cx - 22, headY + 22], [cx - 8, headY + 30], [cx + 8, headY + 30], [cx + 24, headY + 18]], '#9a2a2a', 4);   // smirk
    if (K.bandaid === true) {
      g.save(); g.translate(cx + 30, headY + 12); g.rotate(-0.5); g.fillStyle = '#f2c69a'; g.fillRect(-16, -6, 32, 12); g.strokeStyle = '#c99a6a'; g.lineWidth = 2; g.strokeRect(-16, -6, 32, 12); g.restore();
    }
  });
  // glasses
  ops.push(g => {
    const ey = headY - 4;
    if (K.glasses === true) {
      [-1, 1].forEach(s => crayonPath(g, circlePts(cx + s * 18, ey, 15), '#222', 3.5, true));
      crayonPath(g, [[cx - 4, ey], [cx + 4, ey]], '#222', 3);
    } else if (K.glasses === undefined) {
      g.save(); g.setLineDash([4, 6]);
      [-1, 1].forEach(s => { g.strokeStyle = SK.unk; g.lineWidth = 2; g.beginPath(); g.arc(cx + s * 18, ey, 15, 0, 7); g.stroke(); });
      g.restore();
      qmark(g, cx + headR + 22, ey - 6, 30, '#5aa7ff');
    }
  });
  // hair on top
  ops.push(g => {
    const c = hairC || SK.unk;
    if (hairC) {
      if (boy) {
        const pts = []; for (let i = 0; i <= 8; i++) { const a = Math.PI + i * Math.PI / 8; const r = i % 2 ? headR + 20 : headR + 4; pts.push([cx + Math.cos(a) * r, headY - 10 + Math.sin(a) * r * 0.85]); }
        scribbleFill(g, gg => { gg.moveTo(cx - headR - 4, headY - 8); pts.forEach(([x, y]) => gg.lineTo(x, y)); gg.closePath(); }, [cx - headR - 25, headY - headR - 30, cx + headR + 25, headY], c, 5);
        crayonPath(g, pts, c, 4);
      } else {
        const path = gg => { gg.ellipse(cx, headY - headR * 0.45, headR + 12, headR * 0.72, 0, Math.PI, Math.PI * 2); gg.closePath(); };
        scribbleFill(g, path, [cx - headR - 14, headY - headR * 1.3, cx + headR + 14, headY], c, 5);
        crayonPath(g, circlePts(cx, headY - headR * 0.45, headR + 12, headR * 0.72, 22, Math.PI, Math.PI * 2), c, 4);
      }
    } else {
      g.save(); g.setLineDash([6, 7]); g.strokeStyle = SK.unk; g.lineWidth = 3;
      g.beginPath(); g.ellipse(cx, headY - headR * 0.45, headR + 12, headR * 0.72, 0, Math.PI, Math.PI * 2); g.stroke(); g.restore();
      qmark(g, cx, headY - headR - 4, 40);
    }
  });
  // hat
  ops.push(g => {
    if (K.hat === true) {
      const hc = '#e0422c', top = headY - headR - (boy ? 22 : 14);
      scribbleFill(g, gg => { gg.ellipse(cx, top + 26, headR + 4, 34, 0, Math.PI, Math.PI * 2); gg.closePath(); }, [cx - headR - 6, top - 10, cx + headR + 6, top + 30], hc, 5);
      crayonPath(g, [[cx - headR - 4, top + 26], [cx + headR + 50, top + 30]], hc, 9);
    } else if (K.hat === undefined) {
      label(g, 'hat?', cx + headR + 40, headY - headR - 10, 24, '#9aa0aa', 0.2);
    }
  });
  // height marker
  ops.push(g => {
    if (K.grownup === undefined) { label(g, 'big? small?', 80, 250, 24, '#9aa0aa', -1.2); crayonPath(g, [[70, 140], [70, 440]], '#c0c4cc', 3); }
    else label(g, tall ? 'BIG!' : 'little', 74, 250, 30, '#e0422c', -0.2);
  });
  // not-colours notes
  ops.push(g => {
    const notes = [];
    K.hair.not.forEach(c => notes.push([c, 'hair']));
    K.shirt.not.forEach(c => notes.push([c, 'shirt']));
    K.shoes.not.forEach(c => notes.push([c, 'shoes']));
    if (!notes.length) return;
    label(g, 'NOT:', 375, 70, 24, '#e0422c');
    notes.slice(0, 9).forEach(([c, kind], i) => {
      const y = 100 + i * 38, x = 375;
      scribbleFill(g, gg => gg.arc(x - 12, y, 11, 0, 7), [x - 24, y - 12, x, y + 12], HEX[c], 3);
      crayonPath(g, [[x - 24, y - 12], [x, y + 12]], '#e0422c', 3, false, 2);
      crayonPath(g, [[x, y - 12], [x - 24, y + 12]], '#e0422c', 3, false, 2);
      label(g, kind, x + 20, y + 2, 17, '#555');
    });
  });
  ops.push(g => label(g, 'by NOAH', 345, 500, 24, '#2f6fe0', -0.08));
  return ops;
}
export function drawSketch(K, animate = true) {
  const c = $('sketch'), g = c.getContext('2d');
  paper(g, c.width, c.height);
  const ops = sketchOps(K);
  // same jitter every redraw would need seeding; we just redraw freshly (it's crayon!)
  if (!animate) { ops.forEach(op => op(g)); return Promise.resolve(); }
  return new Promise(res => {
    let i = 0;
    const step = () => {
      if (i >= ops.length) return res();
      ops[i++](g); sfx.scribble();
      setTimeout(step, 150);
    };
    step();
  });
}
