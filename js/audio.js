// ============================================================================
//  AUDIO — sfx, dialogue blips, a procedural lo-fi hip hop soundtrack,
//  dramatic cues, rain, and the custom-voice system (see sounds/README.md)
// ============================================================================

let ctx = null, master = null, sfxBus = null, musicBus = null, musicFilter = null;
export const state = {
  sound: localStorage.getItem('baddy_sound') !== 'off',
  music: localStorage.getItem('baddy_music') !== 'off',
};
const custom = {};   // decoded custom audio files, by id

// every optional recording the game will look for in sounds/ (see sounds/README.md)
export const VO_IDS = [
  'hold_it', 'youre_the_baddy', 'i_dig_4_clues', 'chant', 'levi_wolf', 'lorena', 'noah_yes',
  'game_over', 'case_closed', 'giuseppe', 'david_yall', 'grandpa', 'objection_sting',
];
const MUSIC_IDS = ['music', 'music_tense', 'music_sad'];

export function ensureAudio() {
  try {
    if (!ctx) {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      master = ctx.createGain(); master.gain.value = state.sound ? 1 : 0; master.connect(ctx.destination);
      sfxBus = ctx.createGain(); sfxBus.gain.value = 0.9; sfxBus.connect(master);
      musicFilter = ctx.createBiquadFilter(); musicFilter.type = 'lowpass'; musicFilter.frequency.value = 5200;
      musicBus = ctx.createGain(); musicBus.gain.value = 0; musicBus.connect(musicFilter).connect(master);
      loadCustom();
    }
    if (ctx.state === 'suspended') ctx.resume();
  } catch (e) { console.warn(e); }
  return ctx;
}
export const audioCtx = () => ctx;

function loadCustom() {
  if (location.protocol === 'file:') return;
  for (const id of [...VO_IDS, ...MUSIC_IDS]) {
    fetch(`sounds/${id}.mp3`).then(r => r.ok ? r.arrayBuffer() : Promise.reject())
      .then(b => new Promise((res, rej) => ctx.decodeAudioData(b, res, rej)))
      .then(buf => { custom[id] = buf; if (MUSIC_IDS.includes(id) && music.mode) music.set(music.mode, true); })
      .catch(() => {});
  }
}
export const hasCustom = id => !!custom[id];

export function setSound(on) {
  state.sound = on; localStorage.setItem('baddy_sound', on ? 'on' : 'off');
  if (master) master.gain.setTargetAtTime(on ? 1 : 0, ctx.currentTime, 0.05);
  if (!on && 'speechSynthesis' in window) speechSynthesis.cancel();
}
export function setMusic(on) {
  state.music = on; localStorage.setItem('baddy_music', on ? 'on' : 'off');
  if (!ctx) return;
  if (on) music.set(music.wanted || 'lofi', true); else music.stopAll();
}

// ---------------------------------------------------------------------------
//  primitives
// ---------------------------------------------------------------------------
function env(node, t, a, peak, d, sustain = 0.0001, rel = 0) {
  const g = node.gain;
  g.setValueAtTime(0.0001, t);
  g.exponentialRampToValueAtTime(Math.max(peak, 0.0002), t + a);
  g.exponentialRampToValueAtTime(Math.max(sustain, 0.0001), t + a + d);
  if (rel) g.exponentialRampToValueAtTime(0.0001, t + a + d + rel);
}
function osc(type, f, t, dur, vol, dest, attack = 0.005, detuneLfo = true) {
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t);
  if (detuneLfo && wobble) {
    const w = wobble; w.connect(o.detune);
    o.onended = () => { try { w.disconnect(o.detune); } catch (e) {} };
  }
  env(g, t, attack, vol, dur);
  o.connect(g).connect(dest); o.start(t); o.stop(t + attack + dur + 0.05);
  return o;
}
let noiseBuf = null;
function getNoise() {
  if (!noiseBuf) {
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 1.5, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  return noiseBuf;
}
function noise({ t, dur = 0.05, vol = 0.2, type = 'highpass', freq = 6000, q = 1, dest = sfxBus, attack = 0.002, sweep = null }) {
  const s = ctx.createBufferSource(); s.buffer = getNoise();
  const f = ctx.createBiquadFilter(); f.type = type; f.frequency.setValueAtTime(freq, t); f.Q.value = q;
  if (sweep) f.frequency.exponentialRampToValueAtTime(sweep, t + dur);
  const g = ctx.createGain(); env(g, t, attack, vol, dur);
  s.connect(f).connect(g).connect(dest);
  s.start(t, Math.random() * 1.0); s.stop(t + dur + attack + 0.05);
}
const now = () => ctx.currentTime;
const midiF = m => 440 * Math.pow(2, (m - 69) / 12);
function tone(f0, f1, dur, type = 'sine', vol = 0.15, delay = 0) {
  if (!ctx) return;
  const t = now() + delay;
  const o = osc(type, f0, t, dur, vol, sfxBus, 0.008, false);
  if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
}
function bell(f, t, vol = 0.12, dur = 1.0) {
  osc('sine', f, t, dur, vol, sfxBus, 0.003, false);
  osc('sine', f * 2.76, t, dur * 0.4, vol * 0.35, sfxBus, 0.002, false);
  osc('sine', f * 5.4, t, dur * 0.15, vol * 0.15, sfxBus, 0.001, false);
}

// ---------------------------------------------------------------------------
//  sound effects
// ---------------------------------------------------------------------------
export const sfx = {
  blip(freq = 200) {
    if (!ctx) return;
    const t = now();
    osc('square', freq, t, 0.035, 0.035, sfxBus, 0.002, false);
    osc('triangle', freq * 2, t, 0.025, 0.02, sfxBus, 0.002, false);
  },
  type() { if (!ctx) return; noise({ t: now(), dur: 0.025, vol: 0.12, type: 'bandpass', freq: 3200, q: 2 }); osc('square', 1400, now(), 0.012, 0.02, sfxBus, 0.001, false); },
  select() { tone(660, 990, 0.08, 'triangle', 0.1); },
  back() { tone(500, 330, 0.08, 'triangle', 0.08); },
  page() { if (!ctx) return; noise({ t: now(), dur: 0.18, vol: 0.12, type: 'bandpass', freq: 2500, q: 0.6, sweep: 5000 }); },
  step() { if (!ctx) return; noise({ t: now(), dur: 0.04, vol: 0.035, type: 'lowpass', freq: 600 }); },
  dig() {
    if (!ctx) return;
    for (let i = 0; i < 3; i++) {
      const t = now() + i * 0.32;
      noise({ t, dur: 0.16, vol: 0.32, type: 'bandpass', freq: 900 + Math.random() * 400, q: 0.8 });
      const o = osc('sine', 150, t, 0.1, 0.25, sfxBus, 0.003, false); o.frequency.exponentialRampToValueAtTime(60, t + 0.1);
    }
  },
  sparkle() { if (!ctx) return; const t = now(); [1568, 2093, 2637, 3136].forEach((f, i) => osc('sine', f, t + i * 0.05, 0.2, 0.04, sfxBus, 0.003, false)); },
  clue() {   // the "discovery!" sting
    if (!ctx) return;
    const t = now();
    [[784, 0], [1175, 0.12], [1568, 0.24]].forEach(([f, d]) => bell(f, t + d, 0.14, 0.9));
    noise({ t, dur: 0.6, vol: 0.06, type: 'highpass', freq: 7000 });
  },
  dud() { tone(330, 260, 0.18, 'triangle', 0.1); tone(262, 196, 0.3, 'triangle', 0.1, 0.18); },
  slam() {   // desk slam
    if (!ctx) return;
    const t = now();
    const o = osc('sine', 110, t, 0.35, 0.7, sfxBus, 0.002, false); o.frequency.exponentialRampToValueAtTime(38, t + 0.3);
    noise({ t, dur: 0.25, vol: 0.55, type: 'lowpass', freq: 1400 });
    noise({ t, dur: 0.08, vol: 0.3, type: 'bandpass', freq: 3000, q: 1 });
  },
  shout() {  // big "HOLD IT!" crash
    if (!ctx) return;
    if (custom.objection_sting) return playBuffer(custom.objection_sting, sfxBus, 1);
    const t = now();
    noise({ t, dur: 1.4, vol: 0.4, type: 'highpass', freq: 3000, sweep: 9000 });
    noise({ t, dur: 0.5, vol: 0.5, type: 'lowpass', freq: 900 });
    [0, 7, 12, 16].forEach(i => osc('sawtooth', midiF(57 + i), t, 0.6, 0.05, sfxBus, 0.01, false));
    const o = osc('sine', 220, t, 0.5, 0.5, sfxBus, 0.002, false); o.frequency.exponentialRampToValueAtTime(55, t + 0.45);
  },
  penalty() {
    if (!ctx) return;
    const t = now();
    noise({ t, dur: 0.8, vol: 0.5, type: 'lowpass', freq: 2500, sweep: 200 });
    [0, 0.15, 0.3].forEach((d, i) => { const o = osc('sawtooth', 300 - i * 70, t + d, 0.22, 0.12, sfxBus, 0.005, false); o.frequency.exponentialRampToValueAtTime(90, t + d + 0.2); });
  },
  fanfare() {
    if (!ctx) return;
    const t = now();
    [[72, 0], [76, 0.12], [79, 0.24], [84, 0.36], [79, 0.6], [84, 0.72]].forEach(([m, d]) => {
      osc('square', midiF(m), t + d, 0.35, 0.05, sfxBus, 0.01, false);
      osc('triangle', midiF(m - 12), t + d, 0.35, 0.1, sfxBus, 0.01, false);
    });
    [60, 64, 67, 72].forEach(m => osc('sawtooth', midiF(m), t + 0.72, 1.4, 0.035, sfxBus, 0.05, false));
  },
  thock(v = 1) {   // foam block bump
    if (!ctx) return;
    const t = now();
    const o = osc('triangle', 240 + Math.random() * 60, t, 0.09, 0.18 * v, sfxBus, 0.002, false); o.frequency.exponentialRampToValueAtTime(110, t + 0.08);
    noise({ t, dur: 0.05, vol: 0.12 * v, type: 'bandpass', freq: 700, q: 1.2 });
  },
  poof() { if (!ctx) return; noise({ t: now(), dur: 0.7, vol: 0.45, type: 'bandpass', freq: 400, q: 0.7, sweep: 3000 }); },
  howl() {
    if (!ctx) return;
    const t = now(), o = ctx.createOscillator(), g = ctx.createGain(), lfo = ctx.createOscillator(), lg = ctx.createGain();
    o.type = 'sawtooth'; o.frequency.setValueAtTime(330, t); o.frequency.linearRampToValueAtTime(700, t + 0.5);
    o.frequency.linearRampToValueAtTime(620, t + 1.3); o.frequency.linearRampToValueAtTime(420, t + 1.8);
    lfo.frequency.value = 6; lg.gain.value = 14; lfo.connect(lg).connect(o.frequency);
    const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 1600;
    env(g, t, 0.15, 0.15, 1.7);
    o.connect(f).connect(g).connect(sfxBus); o.start(t); o.stop(t + 2); lfo.start(t); lfo.stop(t + 2);
  },
  chomp() { if (!ctx) return; const t = now(); noise({ t, dur: 0.09, vol: 0.4, type: 'bandpass', freq: 800, q: 1.5 }); osc('square', 90, t, 0.05, 0.08, sfxBus, 0.002, false); },
  bark() { [0, 0.2].forEach(d => { tone(620, 240, 0.12, 'sawtooth', 0.09, d); tone(310, 140, 0.12, 'square', 0.05, d); }); },
  door() { if (!ctx) return; const t = now(); noise({ t, dur: 0.4, vol: 0.12, type: 'bandpass', freq: 500, q: 3, sweep: 300 }); osc('sine', 80, t + 0.35, 0.2, 0.3, sfxBus, 0.003, false); },
  tick() { if (!ctx) return; osc('square', 2000, now(), 0.02, 0.05, sfxBus, 0.001, false); },
  clock() { if (!ctx) return; const t = now(); bell(1046, t, 0.08, 0.5); bell(784, t + 0.25, 0.08, 0.7); },
  scribble() { if (!ctx) return; const t = now(); noise({ t, dur: 0.12 + Math.random() * 0.1, vol: 0.09, type: 'bandpass', freq: 1800 + Math.random() * 2500, q: 2 }); },
  whoosh() { if (!ctx) return; noise({ t: now(), dur: 0.4, vol: 0.2, type: 'bandpass', freq: 400, q: 0.8, sweep: 2500 }); },
  gasp() { tone(500, 900, 0.15, 'triangle', 0.1); },
  heart() { if (!ctx) return; const t = now(); bell(1318, t, 0.05, 0.4); bell(1760, t + 0.08, 0.05, 0.5); },
  thunder() { if (!ctx) return; noise({ t: now(), dur: 2.5, vol: 0.35, type: 'lowpass', freq: 300, attack: 0.3 }); },
};

export function playBuffer(buf, dest = sfxBus, vol = 1, loop = false) {
  const s = ctx.createBufferSource(); s.buffer = buf; s.loop = loop;
  const g = ctx.createGain(); g.gain.value = vol;
  s.connect(g).connect(dest); s.start();
  s.gainNode = g;
  return s;
}

// ---------------------------------------------------------------------------
//  RAIN (for the saddest car ride in gaming history)
// ---------------------------------------------------------------------------
let rainNodes = null;
export function rain(on) {
  if (!ctx) return;
  if (on && !rainNodes) {
    const s = ctx.createBufferSource(); s.buffer = getNoise(); s.loop = true;
    const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 500;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2600;
    const g = ctx.createGain(); g.gain.value = 0; g.gain.setTargetAtTime(0.22, now(), 1.2);
    s.connect(hp).connect(lp).connect(g).connect(master); s.start();
    const drip = setInterval(() => {
      if (!state.sound) return;
      const t = now() + Math.random() * 0.2;
      osc('sine', 1800 + Math.random() * 1800, t, 0.04, 0.02, master, 0.001, false);
    }, 90);
    rainNodes = { s, g, drip };
  } else if (!on && rainNodes) {
    const { s, g, drip } = rainNodes; clearInterval(drip);
    g.gain.setTargetAtTime(0, now(), 0.4); setTimeout(() => s.stop(), 2000);
    rainNodes = null;
  }
}

// ---------------------------------------------------------------------------
//  MUSIC — three procedural moods
//    lofi  : 78 bpm swung boom-bap, dusty Rhodes 9th chords, vinyl crackle
//    tense : Ace-Attorney-ish pursuit ostinato for cutscenes & accusations
//    sad   : slow lonely piano for the rainy car ride home
//  Drop music.mp3 / music_tense.mp3 / music_sad.mp3 into sounds/ to replace.
// ---------------------------------------------------------------------------
let wobble = null;     // tape wow & flutter, shared by all music oscillators
let crackle = null;

const LOFI = {
  bpm: 78,
  chords: [   // [bass, voicing]  Dm9 – G13 – Cmaj9 – Am9 (then a Fmaj7#11 – E7alt turnaround)
    [38, [53, 57, 60, 64, 69]], [43, [53, 57, 59, 64, 71]], [36, [52, 55, 59, 62, 67]], [45, [55, 59, 60, 64, 67]],
    [38, [53, 57, 60, 64, 69]], [43, [53, 57, 59, 64, 71]], [41, [52, 57, 59, 64, 69]], [40, [50, 56, 60, 65, 68]],
  ],
  kick: [1, 0, 0, 0, 0, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 0],
  snare: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0.25],
  scale: [62, 64, 67, 69, 72, 74, 76, 79, 81],
};
const TENSE = {
  bpm: 146,
  prog: [[45, [57, 60, 64]], [45, [57, 60, 64]], [41, [57, 60, 65]], [43, [55, 59, 62]],
         [45, [57, 60, 64]], [45, [57, 60, 64]], [41, [53, 57, 60]], [40, [56, 59, 64]]],
};
const SAD = {
  bpm: 62,
  prog: [[45, [57, 60, 64]], [41, [57, 60, 65]], [36, [55, 60, 64]], [43, [55, 59, 62]]],
};

export const music = {
  mode: null, wanted: 'lofi', timer: null, src: null, step: 0, next: 0, seed: 1, phrase: [],
  set(mode, force = false) {
    this.wanted = mode;
    if (!ctx) return;
    if (!state.music) return;
    if (this.mode === mode && !force) return;
    this.stopAll(true);
    this.mode = mode;
    if (mode === 'none') return;
    const g = musicBus.gain, t = now();
    g.cancelScheduledValues(t); g.setValueAtTime(0.0001, t); g.setTargetAtTime(mode === 'sad' ? 0.6 : 0.55, t, 0.6);
    const fileId = { lofi: 'music', tense: 'music_tense', sad: 'music_sad' }[mode];
    if (custom[fileId]) { this.src = playBuffer(custom[fileId], musicBus, 0.8, true); return; }
    if (!wobble) {
      const lfo = ctx.createOscillator(); lfo.frequency.value = 0.55;
      wobble = ctx.createGain(); wobble.gain.value = 7; lfo.connect(wobble); lfo.start();
    }
    if (mode === 'lofi') this.startCrackle();
    musicFilter.frequency.setTargetAtTime(mode === 'lofi' ? 2600 : mode === 'sad' ? 3000 : 7000, t, 0.3);
    this.step = 0; this.next = t + 0.12;
    this.timer = setInterval(() => this.schedule(), 25);
  },
  stopAll(quick = false) {
    clearInterval(this.timer); this.timer = null;
    if (this.src) { try { this.src.stop(now() + 0.3); } catch (e) {} this.src = null; }
    if (crackle) { try { crackle.stop(now() + 0.3); } catch (e) {} crackle = null; }
    if (musicBus) { const g = musicBus.gain; g.cancelScheduledValues(now()); g.setTargetAtTime(0.0001, now(), quick ? 0.05 : 0.3); }
    this.mode = null;
  },
  duck(on) {
    if (!musicBus || !this.mode) return;
    const g = musicBus.gain; g.cancelScheduledValues(now());
    g.setTargetAtTime(on ? 0.18 : 0.55, now(), 0.15);
  },
  startCrackle() {
    const len = ctx.sampleRate * 3, buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      d[i] = (Math.random() * 2 - 1) * 0.012;                       // hiss
      if (Math.random() < 0.0009) d[i] += (Math.random() * 2 - 1) * 0.7;   // pops
    }
    crackle = ctx.createBufferSource(); crackle.buffer = buf; crackle.loop = true;
    const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 2500; f.Q.value = 0.4;
    const g = ctx.createGain(); g.gain.value = 0.5;
    crackle.connect(f).connect(g).connect(musicBus); crackle.start();
  },
  schedule() {
    const t = now();
    const cfg = this.mode === 'tense' ? TENSE : this.mode === 'sad' ? SAD : LOFI;
    const s16 = 60 / cfg.bpm / 4;
    if (this.next < t - 0.2) this.next = t + 0.05;
    while (this.next < t + 0.25) {
      if (this.mode === 'lofi') this.lofi(this.step, this.next, s16);
      else if (this.mode === 'tense') this.tense(this.step, this.next, s16);
      else if (this.mode === 'sad') this.sad(this.step, this.next, s16);
      this.step++; this.next += s16;
    }
  },
  // ---- lo-fi ----
  rhodes(m, t, dur, vol) {
    const f = midiF(m);
    osc('sine', f, t, dur, vol, musicBus, 0.012);
    osc('sine', f * 2.0, t, dur * 0.35, vol * 0.22, musicBus, 0.006);
    osc('triangle', f * 1.003, t, dur * 0.8, vol * 0.25, musicBus, 0.02);
  },
  lofi(step, t, s16) {
    const s = step % 16, bar = Math.floor(step / 16), chordI = bar % 8, loop = Math.floor(bar / 8);
    const swing = s % 2 ? s16 * 0.28 : 0;
    const tt = t + swing;
    const [bass, voicing] = LOFI.chords[chordI];
    const drums = !(bar < 2 && loop === 0);
    if (drums) {
      if (LOFI.kick[s] || (s === 13 && bar % 4 === 3)) {
        const o = osc('sine', 125, tt, 0.32, 0.55, musicBus, 0.003, false); o.frequency.exponentialRampToValueAtTime(42, tt + 0.22);
      }
      if (LOFI.snare[s]) {
        const v = LOFI.snare[s];
        noise({ t: tt + 0.01, dur: 0.2, vol: 0.2 * v, type: 'bandpass', freq: 1700, q: 0.7, dest: musicBus });
        osc('triangle', 185, tt + 0.01, 0.09, 0.12 * v, musicBus, 0.002, false);
      }
      if (s % 2 === 0 || Math.random() < 0.25) noise({ t: tt, dur: s % 4 === 2 ? 0.06 : 0.03, vol: (s % 4 === 2 ? 0.05 : 0.03) * (0.7 + Math.random() * 0.5), type: 'highpass', freq: 8000, dest: musicBus });
    }
    // chords: on 1 and the "and" of 2, gently strummed
    if (s === 0 || s === 6 || (s === 11 && bar % 2)) {
      voicing.forEach((m, i) => this.rhodes(m, tt + i * 0.018, s === 0 ? 2.2 : 1.2, s === 0 ? 0.05 : 0.035));
    }
    // bass
    if (s === 0 || s === 7 || s === 10) {
      const m = s === 7 ? bass + 7 : bass;
      osc('sine', midiF(m), tt, 0.45, 0.32, musicBus, 0.01);
      osc('triangle', midiF(m), tt, 0.2, 0.06, musicBus, 0.01);
    }
    // lazy melody on every other 8-bar loop
    if (loop % 2 === 1) {
      if (s === 0 && chordI === 0) this.makePhrase();
      const n = this.phrase[(chordI * 16 + s)];
      if (n) {
        const o = osc('triangle', midiF(n[0]), tt, n[1] * s16 * 1.5, 0.045, musicBus, 0.03);
        osc('sine', midiF(n[0] + 12), tt, n[1] * s16, 0.012, musicBus, 0.03);
      }
    }
  },
  makePhrase() {
    this.phrase = [];
    let idx = 4;
    for (let i = 0; i < 128; i += 2) {
      if (Math.random() < 0.28 && (i % 16) < 12) {
        idx = Math.max(0, Math.min(LOFI.scale.length - 1, idx + Math.floor(Math.random() * 5) - 2));
        this.phrase[i] = [LOFI.scale[idx], Math.random() < 0.5 ? 2 : 4];
      }
    }
  },
  // ---- tense ----
  tense(step, t, s16) {
    const s = step % 16, bar = Math.floor(step / 16) % 8;
    const [root, ch] = TENSE.prog[bar];
    if (s % 4 === 0) { const o = osc('sine', 120, t, 0.2, 0.5, musicBus, 0.003, false); o.frequency.exponentialRampToValueAtTime(45, t + 0.15); }
    if (s === 4 || s === 12) noise({ t, dur: 0.14, vol: 0.22, type: 'bandpass', freq: 2000, q: 0.8, dest: musicBus });
    if (s % 2 === 0) noise({ t, dur: 0.03, vol: 0.04, type: 'highpass', freq: 9000, dest: musicBus });
    // driving bass eighths
    if (s % 2 === 0) osc('sawtooth', midiF(root + (s === 6 || s === 14 ? 12 : 0)), t, 0.16, 0.07, musicBus, 0.004, false);
    // brass-ish stabs
    if (s === 0 || s === 3 || s === 6 || s === 10) ch.forEach(m => osc('sawtooth', midiF(m + 12), t, 0.18, 0.025, musicBus, 0.01, false));
    // urgent lead
    if (bar % 2 === 0 && s % 4 === 0) osc('square', midiF(ch[2] + 12 + (s === 8 ? 2 : s === 12 ? -1 : 0)), t, 0.22, 0.03, musicBus, 0.01, false);
  },
  // ---- sad ----
  sad(step, t, s16) {
    const s = step % 16, bar = Math.floor(step / 16) % 4;
    const [root, ch] = SAD.prog[bar];
    const piano = (m, v, d = 2.4) => { osc('sine', midiF(m), t, d, v, musicBus, 0.004); osc('sine', midiF(m) * 2, t, d * 0.3, v * 0.2, musicBus, 0.003); };
    if (s === 0) piano(root, 0.12, 3.5);
    if (s % 4 === 0) piano(ch[(s / 4) % 3] + 12, 0.06);
    if (s === 10 && bar % 2) piano(ch[2] + 24, 0.035, 2);
  },
};

// ---------------------------------------------------------------------------
//  VOICES. Any id in VO_IDS can be replaced with a recording in sounds/.
//  Otherwise we fall back to the browser's built-in speech (silly robot voice).
// ---------------------------------------------------------------------------
let voices = [];
function loadVoices() { voices = 'speechSynthesis' in window ? speechSynthesis.getVoices() : []; }
if ('speechSynthesis' in window) { loadVoices(); speechSynthesis.onvoiceschanged = loadVoices; }
function chooseVoice(v = {}) {
  if (!voices.length) return null;
  if (v.lang === 'it') { const it = voices.find(x => /^it/i.test(x.lang)); if (it) return it; }
  const en = voices.filter(x => /^en/i.test(x.lang));
  const fem = /female|zira|samantha|susan|hazel|aria|jenny|karen|moira|tessa|victoria|serena|libby|sonia|michelle/i;
  const mal = /male|david|mark|daniel|alex|guy|george|ryan|fred|james|thomas|christopher|eric/i;
  const pool = en.filter(x => v.g === 'f' ? fem.test(x.name) && !/\bmale/i.test(x.name.replace(/female/i, '')) : mal.test(x.name) && !/female/i.test(x.name));
  return pool[0] || en[0] || voices[0];
}
let speechUnlocked = false;
export function unlockSpeech() {
  if (speechUnlocked || !('speechSynthesis' in window)) return;
  speechUnlocked = true;
  const u = new SpeechSynthesisUtterance(' '); u.volume = 0; speechSynthesis.speak(u);
}
export function speak(text, v = {}, { queue = false } = {}) {
  return new Promise(res => {
    if (!state.sound || !('speechSynthesis' in window)) return res();
    if (!queue) speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    const voice = chooseVoice(v); if (voice) u.voice = voice;
    u.pitch = Math.min(2, v.pitch ?? 1); u.rate = v.rate ?? 1; u.volume = v.soft ? 0.7 : 1;
    let done = false; const fin = () => { if (!done) { done = true; res(); } };
    u.onend = u.onerror = fin;
    setTimeout(fin, 900 + text.length * 110);
    speechSynthesis.speak(u);
  });
}
// play a custom recording if one exists, otherwise speak it with the robot voice
export function vo(id, text, voice, opts) {
  if (ctx && custom[id] && state.sound) {
    music.duck(true);
    const s = playBuffer(custom[id], sfxBus, 1);
    return new Promise(res => { s.onended = () => { music.duck(false); res(); }; });
  }
  return speak(text, voice, opts);
}
