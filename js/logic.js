// ============================================================================
//  Deduction logic: per-game "layers", traits, clue generation, knowledge
// ============================================================================
import { PEOPLE, CSS, SHOE_COL, HAT_COL, DIG_INTROS } from './data.js';

export const rand = (a, b) => a + Math.random() * (b - a);
export const pick = arr => arr[Math.floor(Math.random() * arr.length)];
export const shuffle = arr => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

// ---------------------------------------------------------------------------
//  Per-game accessory layers (visible on the 3D people, and usable as clues)
// ---------------------------------------------------------------------------
export function rollLayers(cast = PEOPLE) {
  for (let tries = 0; tries < 300; tries++) {
    const layers = {};
    for (const p of cast) {
      layers[p.id] = {
        hat: !p.hatBan && Math.random() < 0.3,
        hatColor: pick(HAT_COL),
        sticker: Math.random() < 0.35,
        bandaid: Math.random() < 0.28,
        shoes: pick(Object.keys(SHOE_COL)),
      };
    }
    // partners in crime dress alike (Ditto!)
    for (const p of cast) if (p.partner && layers[p.partner] && p.id > p.partner) layers[p.id] = { ...layers[p.partner] };
    // keep every trait useful: not too rare, not too common
    const count = k => cast.filter(p => layers[p.id][k]).length;
    const shoeCounts = Object.keys(SHOE_COL).map(c => cast.filter(p => layers[p.id].shoes === c).length);
    const hi = Math.round(cast.length * 0.45);
    if ([count('hat'), count('sticker'), count('bandaid')].every(n => n >= 3 && n <= hi) &&
        shoeCounts.every(n => n >= 4)) return layers;
  }
}

export function profileOf(p, layer, noHat = false) {
  return {
    id: p.id, hair: p.hair, glasses: !!p.glasses, grownup: p.age !== 'kid', male: p.male,
    shirt: p.shirt, hat: noHat ? false : layer.hat, sticker: layer.sticker, bandaid: layer.bandaid, shoes: layer.shoes,
  };
}

// ---------------------------------------------------------------------------
//  Traits — every clue is "the baddy DOES / DOES NOT have trait X"
// ---------------------------------------------------------------------------
const HAIRS = ['red', 'brown', 'blonde', 'black', 'grey'];
const SHIRTS = ['blue', 'pink', 'orange', 'yellow', 'purple', 'red', 'green', 'white', 'black'];
const SHOES = Object.keys(SHOE_COL);
const C = (color, text) => `{${CSS[color] || '#ffffff'}:${text}}`;

export const TRAITS = [
  ...HAIRS.map(c => ({ key: 'hair_' + c, cat: 'hair', val: c, multi: true, test: p => p.hair === c })),
  ...SHIRTS.map(c => ({ key: 'shirt_' + c, cat: 'shirt', val: c, multi: true, test: p => p.shirt === c })),
  ...SHOES.map(c => ({ key: 'shoes_' + c, cat: 'shoes', val: c, multi: true, test: p => p.shoes === c })),
  { key: 'glasses', cat: 'glasses', test: p => p.glasses },
  { key: 'grownup', cat: 'grownup', test: p => p.grownup },
  { key: 'male', cat: 'male', test: p => p.male },
  { key: 'hat', cat: 'hat', test: p => p.hat },
  { key: 'sticker', cat: 'sticker', test: p => p.sticker },
  { key: 'bandaid', cat: 'bandaid', test: p => p.bandaid },
];
const holds = (st, prof) => st.trait.test(prof) === st.positive;

export function filterBy(profiles, statements) {
  return profiles.filter(p => statements.every(s => holds(s, p)));
}

// ---------------------------------------------------------------------------
//  Build a chain of N true statements about the guilty party such that the
//  suspects shrink step by step and ONLY after the N-th clue just the guilty
//  remain. Usually that's one baddy; the Judiths are always guilty together.
// ---------------------------------------------------------------------------
function tryChain(profiles, guilty, N, traits) {
  let cand = profiles.slice();
  const seq = [], used = new Set();
  const total = profiles.length, G = guilty.length;
  for (let k = 0; k < N; k++) {
    const last = k === N - 1;
    const target = last ? G : Math.max(G + 1, Math.round(G * Math.pow(total / G, (N - k - 1) / N)));
    const opts = [];
    for (const trait of traits) {
      if (used.has(trait.key)) continue;
      const positive = !!trait.test(guilty[0]);
      if (guilty.some(g => !!trait.test(g) !== positive)) continue;   // must be true for every guilty party
      const st = { trait, positive };
      const next = cand.filter(p => holds(st, p));
      if (next.length >= cand.length) continue;           // must eliminate someone
      if (last ? next.length !== G : next.length < G + 1) continue;
      opts.push({ st, next, score: Math.abs(next.length - target) + Math.random() * 1.6 });
    }
    if (!opts.length) return null;
    opts.sort((a, b) => a.score - b.score);
    const choice = opts[Math.floor(Math.random() * Math.min(2, opts.length))];
    seq.push(choice.st); used.add(choice.st.trait.key); cand = choice.next;
  }
  return seq;
}

// cast: who's in this game. opts.noHat: beanie weather (hats don't count). opts.force: preferred baddy id
export function generateCase(N, cast = PEOPLE, opts = {}) {
  const traits = opts.noHat ? TRAITS.filter(t => t.cat !== 'hat') : TRAITS;
  for (let round = 0; round < 60; round++) {
    const layers = rollLayers(cast);
    const profiles = cast.map(p => profileOf(p, layers[p.id], opts.noHat));
    let eligible = shuffle(cast.filter(p => p.canBeBaddy !== false));
    if (opts.force && round < 30) eligible = eligible.filter(p => p.id === opts.force).concat(eligible.filter(p => p.id !== opts.force));
    for (const b of eligible.slice(0, 6)) {
      const ids = [b.id];
      if (b.partner && cast.some(p => p.id === b.partner)) ids.push(b.partner);
      const guilty = ids.map(id => profiles.find(pr => pr.id === id));
      for (let t = 0; t < 120; t++) {
        const clues = tryChain(profiles, guilty, N, traits);
        if (clues) return { layers, profiles, baddyId: b.id, guilty: ids, clues };
      }
    }
  }
  throw new Error('could not build a case');
}

// ---------------------------------------------------------------------------
//  What we know so far (for the Candidate Culprit page + crayon drawing)
// ---------------------------------------------------------------------------
export function knowledgeOf(statements) {
  const K = {
    hair: { is: null, not: [] }, shirt: { is: null, not: [] }, shoes: { is: null, not: [] },
    glasses: undefined, grownup: undefined, male: undefined, hat: undefined, sticker: undefined, bandaid: undefined,
  };
  for (const { trait, positive } of statements) {
    if (trait.multi) { if (positive) K[trait.cat].is = trait.val; else K[trait.cat].not.push(trait.val); }
    else K[trait.cat] = positive;
  }
  return K;
}

// ---------------------------------------------------------------------------
//  Words
// ---------------------------------------------------------------------------
const NEG_EVIDENCE = [
  "A tattle-tale note, written in wobbly {o:crayon}!",
  "A blurry photo from Grandma's {b:iPad}!",
  "Noah suddenly {o:remembers} something important!",
  "Smudgy fingerprints... next to a {o:secret message}!",
  "A tiny witness (baby Nora) points and babbles {o:very confidently}!",
];

export function clueLines(st, locName) {
  const { trait, positive } = st;
  const intro = pick(DIG_INTROS).replace('LOC', locName);
  let ev, fact;
  const NOT = '{#ff3b30:NOT}';
  const v = trait.val;
  switch (trait.cat) {
    case 'hair':
      ev = positive ? `A single ${C(v, v.toUpperCase())} hair!` : pick(NEG_EVIDENCE);
      fact = positive ? `The baddy has ${C(v, v.toUpperCase() + ' HAIR')}.` : `The baddy does ${NOT} have ${C(v, v + ' hair')}.`;
      break;
    case 'shirt':
      ev = positive ? `A ${C(v, v)} thread from somebody's shirt!` : pick(NEG_EVIDENCE);
      fact = positive ? `The baddy is wearing a ${C(v, v.toUpperCase() + ' SHIRT')}.` : `The baddy is ${NOT} wearing a ${C(v, v + ' shirt')}.`;
      break;
    case 'shoes':
      ev = positive ? `${C(v, v[0].toUpperCase() + v.slice(1))} shoe scuff marks on the floor!` : pick(NEG_EVIDENCE);
      fact = positive ? `The baddy wears ${C(v, v.toUpperCase() + ' SHOES')}.` : `The baddy does ${NOT} wear ${C(v, v + ' shoes')}.`;
      break;
    case 'glasses':
      ev = positive ? 'A smudgy {#5aa7ff:glasses-cleaning cloth}!' : pick(NEG_EVIDENCE);
      fact = positive ? 'The baddy {#5aa7ff:WEARS GLASSES}.' : `The baddy does ${NOT} wear {#5aa7ff:glasses}.`;
      break;
    case 'grownup':
      ev = positive ? 'A GIANT {o:grown-up footprint}!' : 'A teeny tiny {o:kid-sized footprint}!';
      fact = positive ? 'The baddy is a {o:GROWN-UP}.' : 'The baddy is a {o:KID}.';
      break;
    case 'male':
      ev = 'A witness whispers in Noah\'s ear...';
      fact = positive ? 'The baddy is a {#5aa7ff:BOY or a MAN}.' : 'The baddy is a {#ff8fc4:GIRL or a LADY}.';
      break;
    case 'hat':
      ev = positive ? 'A {o:hat-shaped dent} in the beanbag!' : pick(NEG_EVIDENCE);
      fact = positive ? 'The baddy is wearing a {o:HAT}.' : `The baddy is ${NOT} wearing a {o:hat}.`;
      break;
    case 'sticker':
      ev = positive ? 'The backing paper from a {y:gold star sticker}!' : pick(NEG_EVIDENCE);
      fact = positive ? 'The baddy has a {y:GOLD STAR STICKER}.' : `The baddy does ${NOT} have a {y:gold star sticker}.`;
      break;
    case 'bandaid':
      ev = positive ? 'An empty {o:band-aid wrapper}!' : pick(NEG_EVIDENCE);
      fact = positive ? 'The baddy has a {o:BAND-AID} on their face.' : `The baddy does ${NOT} have a {o:band-aid}.`;
      break;
  }
  return { intro, ev, fact };
}

// short plain-ish version for the notebook
export function clueShort(st) {
  const { trait, positive } = st, v = trait.val;
  const no = positive ? '' : '{#ff3b30:NOT} ';
  switch (trait.cat) {
    case 'hair': return `${no}${C(v, v + ' hair')}`;
    case 'shirt': return `${no}${C(v, v + ' shirt')}`;
    case 'shoes': return `${no}${C(v, v + ' shoes')}`;
    case 'glasses': return `${no}{#5aa7ff:glasses}`;
    case 'grownup': return positive ? '{o:grown-up}' : '{o:kid}';
    case 'male': return positive ? '{#5aa7ff:boy / man}' : '{#ff8fc4:girl / lady}';
    case 'hat': return `${no}{o:hat}`;
    case 'sticker': return `${no}{y:gold star sticker}`;
    case 'bandaid': return `${no}{o:band-aid}`;
  }
}

// trait chips for case-file cards (def lets a dog say "fur" / "bandana")
export function chipsFor(profile, def = {}) {
  return [
    { t: profile.hair + ' ' + (def.hairWord ? `${def.hairWord} (=hair)` : 'hair'), c: CSS[profile.hair] },
    { t: profile.shirt + ' ' + (def.shirtWord ? `${def.shirtWord} (=shirt)` : 'shirt'), c: CSS[profile.shirt] },
    { t: profile.shoes + ' ' + (def.species === 'dog' ? 'booties (=shoes)' : 'shoes'), c: CSS[profile.shoes] },
    profile.glasses ? { t: 'glasses', c: '#5aa7ff' } : { t: 'no glasses', c: '#888', off: true },
    { t: profile.grownup ? (def.species === 'dog' ? 'grown-up dog' : 'grown-up') : 'kid', c: '#ff9a3c' },
    { t: profile.male ? (def.species === 'dog' ? 'good boy' : 'boy/man') : 'girl/lady', c: profile.male ? '#5aa7ff' : '#ff8fc4' },
    profile.hat && { t: 'hat', c: '#ff9a3c' },
    profile.sticker && { t: '⭐ sticker', c: '#ffd23a' },
    profile.bandaid && { t: 'band-aid', c: '#ffb37a' },
  ].filter(Boolean);
}
