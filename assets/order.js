// Word order: the English sentence is given; tap the Darija words into the right order.
// Sentences come from data/sentences.json. One extra word (another person of the verb, another pronoun ending)
// is mixed in so the drill checks the form as well as the order.
import { $, PRON, prefs, header, load, bindSeg, esc, getJSON, shuffle } from './common.js';
import { quiz } from './quiz.js';
import { addCh } from './verbs-data.js';

header();
const set = load('order-set', { kind: 'v', len: 'short', levels: ['1'], extra: 'on' });
const [{ s: ROWS }, vdata, pdata, ndata] = await Promise.all([getJSON('data/sentences.json'), getJSON('data/verbs.json'), getJSON('data/prepositions.json'), getJSON('data/nouns.json')]);
const VERB = new Map(vdata.verbs.map(v => [v.id, v]));
const KIND = { v: 'Verbs', p: 'Prepositions', w: 'Time & place', q: 'Questions' };
const DICT = { v: 'verbs', p: 'preps', w: 'words', q: 'words' }; // the sentence counts for the entry it is an example of
const LEN = { short: [3, 4], medium: [5, 6], long: [7, 9], all: [3, 9] };

const words = s => s.trim().split(/\s+/);
// Sentences that say the same English with the same words in another order are also right.
const SAME = new Map();
for (const r of ROWS) (SAME.get(r[2]) || SAME.set(r[2], []).get(r[2])).push(r);

// Swappable word families: subject pronouns, preposition endings (m3aya, m3ak...), dyal endings, "my" forms of nouns.
const SIBS = new Map();
function family(list) {
  const fam = [...new Set(list.filter(Boolean))];
  if (fam.length > 1) for (const w of fam) if (!SIBS.has(w)) SIBS.set(w, fam);
}
family(PRON.map(p => p.lat)); family(PRON.map(p => p.ar));
for (const p of pdata.prepositions) if (p.pronouns) { family(p.pronouns.lat); family(p.pronouns.ar); }
family(['dyali', 'dyalek', 'dyalu', 'dyalha', 'dyalna', 'dyalkum', 'dyalhum']);
family(['ديالي', 'ديالك', 'ديالو', 'ديالها', 'ديالنا', 'ديالكم', 'ديالهم']);
for (const n of ndata.nouns) if (n.mine) { family(n.mine.lat); family(n.mine.ar); }

// The verb's forms in one script: past, present, and the future stem (present without ka-, written ك in Arabic).
function verbForms(v, ar) {
  const sc = ar ? 'ar' : 'lat', ka = ar ? 'ك' : 'ka';
  const strip = f => (f.startsWith(ka) ? f.slice(ka.length) : null);
  return [v.past[sc], v.pres[sc], v.pres[sc].map(strip)];
}

// Another form of a word in the sentence: the verb in another person (keeping a negative -ch), else a sibling.
function extraWord(toks, row, ar) {
  const v = row[3] === 'v' && VERB.get(row[4]);
  if (v) {
    const neg = ar ? 'ش' : 'ch';
    for (const t of toks) {
      for (const [base, suf] of [[t, ''], ...(t.endsWith(neg) ? [[t.slice(0, -neg.length), neg]] : [])]) {
        for (const forms of verbForms(v, ar)) {
          if (!forms.includes(base)) continue;
          const other = shuffle(forms.filter(f => f && f !== base));
          if (other.length) return !suf ? other[0] : ar ? other[0] + suf : addCh(other[0]);
        }
      }
    }
  }
  for (const t of shuffle([...toks])) {
    const fam = SIBS.get(t);
    if (fam) return shuffle(fam.filter(w => w !== t && !toks.includes(w)))[0];
  }
  return null;
}

let poolCache = null;
function pool() {
  const [lo, hi] = LEN[set.len];
  return (poolCache ||= ROWS.filter(r => {
    if (set.kind !== 'all' && r[3] !== set.kind) return false;
    const n = words(r[0]).length;
    if (n < lo || n > hi) return false;
    if (r[3] === 'v') { const v = VERB.get(r[4]); if (!v || !set.levels.includes(String(v.level))) return false; }
    return true;
  }).map(r => ({ r, key: r[0] })));
}

function render({ r }) {
  const ar = prefs.script === 'arabic';
  const toks = words(ar ? r[1] : r[0]);
  const same = (SAME.get(r[2]) || [r]).map(x => words(ar ? x[1] : x[0]))
    .filter(a => a.length === toks.length && [...a].sort().join(' ') === [...toks].sort().join(' '));
  const extra = set.extra === 'on' ? extraWord(toks, r, ar) : null;
  const v = r[3] === 'v' && VERB.get(r[4]);
  const link = v ? '<p class="note">From the examples for <a href="dictionary.html#verbs/' + encodeURIComponent(v.id) + '">' + esc(v.lat) + '</a> (' + esc(v.en) + ').</p>' : '';
  const alts = (SAME.get(r[2]) || []).filter(x => x[0] !== r[0]);
  return {
    chip: KIND[r[3]] + ' · ' + toks.length + ' words',
    wordHtml: '<span class="lat">' + esc(r[2]) + '</span>',
    small: true, sentence: true,
    ask: { lat: '' },
    answer: { lat: r[0], ar: r[1] },
    options: [],
    tiles: extra ? [...toks, extra] : toks,
    tileDir: ar ? 'rtl' : 'ltr',
    answers: same.length ? same : [toks],
    accept: alts.flatMap(x => [x[0], x[1]]),
    typeLabel: 'Type the Darija sentence',
    why: extra ? 'The extra word was ' + extra + '.' : '',
    after: () => link,
  };
}

export const sources = [{ name: 'order', label: 'Word order', pool, render, words: ({ r }) => [DICT[r[3]] + '/' + r[4]], retry: 0.25 }];

// The drill's own page. The mixed round (mix.js) imports only the sources.
if ($('orderSettings')) {
  const q = quiz($('quiz'), {
    ...sources[0],
    describe: () => [...$('orderSettings').querySelectorAll('.seg [aria-pressed=true]')].map(b => b.textContent),
    modes: ['Tiles', 'Type'],
  });

  function chip(label, n, on, onClick) {
    const b = document.createElement('button');
    b.type = 'button';
    b.innerHTML = esc(label) + '<small>' + n + '</small>';
    b.setAttribute('aria-pressed', String(on));
    b.addEventListener('click', () => { onClick(); on = !on; b.setAttribute('aria-pressed', String(on)); changed(); });
    return b;
  }
  function changed() {
    set.save();
    poolCache = null;
    $('levelsBox').hidden = set.kind !== 'v' && set.kind !== 'all';
    q.next();
  }
  const toggle = (arr, x) => { const k = arr.indexOf(x); if (k >= 0) arr.splice(k, 1); else arr.push(x); };
  for (const [lv, name] of Object.entries(vdata.levels)) {
    $('levels').appendChild(chip(name, vdata.verbs.filter(v => String(v.level) === lv).length, set.levels.includes(lv), () => toggle(set.levels, lv)));
  }
  bindSeg($('orderSettings'), set, changed);
  changed();
}
