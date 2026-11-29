// ============================================================================
//  Ace-Attorney-style dialogue box: typed text, blips, highlighted keywords,
//  animated "..." endings, plus the big jagged SHOUT bubble.
//
//  Markup:  {r:red words} {b:blue} {g:green} {y:gold} {o:orange} {p:pink}
//           {#5aa7ff:any hex colour}
// ============================================================================
import { sfx, music } from './audio.js';

const CODES = { r: '#ff5446', b: '#5aa7ff', g: '#68e070', y: '#ffd23a', o: '#ffa53a', p: '#ff8fc4', w: '#ffffff' };

export function parseMarkup(text) {
  const segs = [];
  const re = /\{(#[0-9a-fA-F]{6}|[rbgyopw]):([^}]*)\}/g;
  let last = 0, m;
  while ((m = re.exec(text))) {
    if (m.index > last) segs.push({ text: text.slice(last, m.index), color: null });
    segs.push({ text: m[2], color: m[1][0] === '#' ? m[1] : CODES[m[1]] });
    last = re.lastIndex;
  }
  if (last < text.length) segs.push({ text: text.slice(last), color: null });
  return segs;
}
// markup -> static HTML (for notebooks, cards...)
export function markupHTML(text) {
  return parseMarkup(text).map(s => s.color
    ? `<b class="kw" style="color:${s.color}">${esc(s.text)}</b>` : esc(s.text)).join('');
}
const esc = s => s.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));

export class Dialogue {
  constructor() {
    this.el = document.getElementById('dlg');
    this.nameEl = document.getElementById('dlgName');
    this.textEl = document.getElementById('dlgText');
    this.nextEl = document.getElementById('dlgNext');
    this.active = false;
    this._resolve = null; this._typing = false; this._finish = null; this._timer = null;
    this.el.addEventListener('pointerdown', e => { e.stopPropagation(); this.advance(); });
    this.onSpeakerChange = null;
  }
  say(speaker, text, opts = {}) {
    return new Promise(resolve => {
      clearTimeout(this._timer);
      this.active = true;
      this.el.classList.add('show');
      this.el.classList.toggle('narration', !speaker);
      if (speaker) {
        this.nameEl.style.display = '';
        this.nameEl.textContent = speaker.name;
        this.nameEl.style.background = speaker.color || '#2a5bd7';
      } else this.nameEl.style.display = 'none';
      this.onSpeakerChange?.(speaker, true);
      this.nextEl.classList.remove('show');
      this.textEl.innerHTML = '';

      let raw = text, trailingDots = false;
      if (/\.\.\.$/.test(raw.replace(/\}$/, ''))) {
        trailingDots = true;
        raw = raw.endsWith('}') ? raw.replace(/\.\.\.\}$/, '}') : raw.slice(0, -3);
      }
      const segs = parseMarkup(raw);
      // build empty spans, then fill letter by letter
      const spans = segs.map(s => {
        const sp = document.createElement(s.color ? 'b' : 'span');
        if (s.color) { sp.className = 'kw'; sp.style.color = s.color; }
        this.textEl.appendChild(sp);
        return sp;
      });
      let si = 0, ci = 0, count = 0;
      const blipF = speaker?.blip || 0;
      const speed = opts.speed || 1;
      this._typing = true;

      const done = () => {
        this._typing = false;
        segs.forEach((s, i) => spans[i].textContent = s.text);
        if (trailingDots) {
          const d = document.createElement('span'); d.className = 'dots';
          d.innerHTML = '<i>.</i><i>.</i><i>.</i>'; this.textEl.appendChild(d);
        }
        this.onSpeakerChange?.(speaker, false);
        this.nextEl.classList.add('show');
        if (opts.auto) this._timer = setTimeout(() => this.advance(), opts.auto);
      };
      this._finish = () => { clearTimeout(this._timer); done(); };
      this._resolve = () => { this._resolve = null; resolve(); };

      const tick = () => {
        if (!this._typing) return;
        if (si >= segs.length) return done();
        const seg = segs[si];
        const ch = seg.text[ci];
        spans[si].textContent += ch;
        ci++; if (ci >= seg.text.length) { si++; ci = 0; }
        if (ch !== ' ' && (count++ % 2 === 0)) { if (blipF) sfx.blip(blipF * (0.96 + Math.random() * 0.08)); else if (count % 4 === 1) sfx.type(); }
        let delay = 26 / speed;
        if (ch === ',') delay = 110;
        else if (ch === '.' || ch === '!' || ch === '?') delay = 190;
        else if (ch === '…') delay = 300;
        this._timer = setTimeout(tick, delay);
      };
      tick();
    });
  }
  advance() {
    if (!this.active) return;
    if (this._typing) { this._finish(); return; }
    clearTimeout(this._timer);
    sfx.select();
    const r = this._resolve; if (r) r();
  }
  hide() {
    clearTimeout(this._timer);
    this._typing = false;
    this.active = false;
    this.el.classList.remove('show');
    this.onSpeakerChange?.(null, false);
  }
}

// ---------------------------------------------------------------------------
//  SHOUT bubble  ("HOLD IT!", "YOU'RE THE BADDY!")
// ---------------------------------------------------------------------------
export function shout(text, { color = '#ff3b30', ms = 1500, sub = '' } = {}) {
  const el = document.getElementById('shout');
  const cls = text.length > 22 ? ' xlong' : text.length > 12 ? ' long' : '';
  el.innerHTML = `<div class="burst"><div class="burstText${cls}" style="color:${color}">${text}</div>${sub ? `<div class="burstSub">${sub}</div>` : ''}</div>`;
  el.classList.remove('show'); void el.offsetWidth; el.classList.add('show');
  document.body.classList.remove('shake'); void document.body.offsetWidth; document.body.classList.add('shake');
  sfx.shout();
  music.duck(true);
  return new Promise(res => setTimeout(() => { el.classList.remove('show'); music.duck(false); res(); }, ms));
}

export function flash(color = '#fff', ms = 350) {
  const el = document.getElementById('flash');
  el.style.background = color;
  el.classList.remove('go'); void el.offsetWidth; el.classList.add('go');
  el.style.animationDuration = ms + 'ms';
}

export function speedLines(on, color) {
  const el = document.getElementById('speed');
  el.classList.toggle('show', on);
  if (color) el.style.setProperty('--sl', color);
}
