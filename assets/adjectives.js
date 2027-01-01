// Fill in the adjective: a noun in a short phrase or sentence with a blank, and the English to say which adjective.
// The answer has to agree with the noun (masculine, feminine, plural) and take the article or not.
import { $, PRON, header, load, bindSeg, esc, getJSON, shuffle } from './common.js';
import { quiz, formTable } from './quiz.js';
import { nounsFor, isHuman, pluralOk, enAdj, PRED_ONLY, KIN, first, enPlural, article, openersFor } from './adjectives-data.js';

header();
const set = load('adjectives-set', { levels: ['1'], groups: [], number: 'all' });
const { levels: LEVELS, nouns: NOUNS, adjectives: ADJS } = await getJSON('data/nouns.json');
const GROUPS = [...new Set(ADJS.map(a => a.group))];
const cap = s => s[0].toUpperCase() + s.slice(1);

// Sentence frames. num: which number the noun is in; attr: the adjective sits inside a noun phrase ("a big house").
const FRAMES = {
  ind: { num: 'sg', attr: true },
  def: { num: 'sg', attr: true },
  pred: { num: 'sg' },
  neg: { num: 'sg' },
  pl: { num: 'pl' },
  pli: { num: 'pl', attr: true },
  pron: { num: 'any' },
};
const MACHI = { lat: 'machi', ar: 'ماشي' };
// Pronoun subjects, by index in PRON: ana is left out because it can be either gender.
const PRON_FORM = { 1: 0, 2: 1, 3: 0, 4: 1, 5: 2, 6: 2, 7: 2 };
const PRON_EN = { 1: 'you (m.) are', 2: 'you (f.) are', 3: 'he is', 4: 'she is', 5: 'we are', 6: 'you (pl.) are', 7: 'they are' };

function framesFor(a, n) {
  const kin = KIN.has(n.id);
  const count = !!n.pl && !kin;
  return Object.keys(FRAMES).filter(f => {
    if (f === 'pron') return false;
    const fr = FRAMES[f];
    if (fr.attr && (PRED_ONLY.has(a.id) || kin)) return false;
    if (kin && !n.mine) return false;
    if (f === 'ind' && !count) return false;
    if (fr.num === 'pl' && !(count && pluralOk(a, n))) return false;
    return true;
  });
}

const inSet = a => set.levels.includes(String(a.level)) && (!set.groups.length || set.groups.includes(a.group));
const numOk = f => set.number === 'all' || FRAMES[f].num === 'any' || FRAMES[f].num === set.number;

// A few random nouns per adjective and frame, so big, good and new do not crowd out the rest.
const PER_FRAME = 4;
let poolCache = [];
function build() {
  poolCache = ADJS.filter(inSet).flatMap(a => {
    const byFrame = {};
    for (const n of shuffle(nounsFor(a, NOUNS))) {
      for (const f of framesFor(a, n)) if (numOk(f)) (byFrame[f] ||= []).length < PER_FRAME && byFrame[f].push(n);
    }
    const items = Object.entries(byFrame).flatMap(([f, ns]) => ns.map(n => ({ a, n, f, o: f === 'def' ? shuffle(openersFor(n))[0] : null, key: f + '|' + a.id + '|' + n.id })));
    if (a.human && numOk('pron')) {
      const ps = shuffle(Object.keys(PRON_FORM).map(Number)).filter(p => set.number === 'all' || (PRON_FORM[p] === 2) === (set.number === 'pl'));
      items.push(...ps.slice(0, 3).map(p => ({ a, p, f: 'pron', key: 'pron|' + a.id + '|' + p })));
    }
    return items;
  });
}

const form = (a, k, def) => (def ? { lat: a.def.lat[k], ar: a.def.ar[k] } : { lat: a.lat[k], ar: a.ar[k] });
const slotOf = ({ n, f, p }) => {
  if (f === 'pron') return { k: PRON_FORM[p], def: false };
  return { k: FRAMES[f].num === 'pl' ? 2 : n.g === 'f' ? 1 : 0, def: f === 'def' };
};

// weld and bent are son and daughter with "my", and boy and girl without it.
const NOUN_EN = { weld: 'boy', bent: 'girl' };
const nounEn = n => NOUN_EN[n.id] || first(n.en);

// The phrase around the blank, in both scripts, and its English.
function frame({ a, n, f, p, o }) {
  if (f === 'pron') return { lat: PRON[p].lat + ' ___', ar: PRON[p].ar + ' ___', en: PRON_EN[p] + ' ' + enAdj(a, { topic: 'people' }) };
  const adj = enAdj(a, n), noun = nounEn(n);
  const kin = KIN.has(n.id);
  const subj = kin ? { lat: n.mine.lat[0], ar: n.mine.ar[0], en: 'my ' + noun } : { lat: n.def.lat, ar: n.def.ar, en: 'the ' + noun };
  switch (f) {
    case 'ind': return { lat: n.lat + ' ___', ar: n.ar + ' ___', en: article(adj + ' ' + noun) };
    // In a sentence ("I saw the big house") so it cannot be read as "the house is big".
    case 'def': return o
      ? { lat: o.lat + ' ' + n.def.lat + ' ___', ar: o.ar + (o.glue ? '' : ' ') + n.def.ar + ' ___', en: o.en + ' the ' + adj + ' ' + noun }
      : { lat: n.def.lat + ' ___', ar: n.def.ar + ' ___', en: 'the ' + adj + ' ' + noun };
    case 'pred': return { lat: subj.lat + ' ___', ar: subj.ar + ' ___', en: subj.en + ' is ' + adj };
    case 'neg': return { lat: subj.lat + ' ' + MACHI.lat + ' ___', ar: subj.ar + ' ' + MACHI.ar + ' ___', en: subj.en + ' is not ' + adj };
    case 'pl': return { lat: n.pl.def.lat + ' ___', ar: n.pl.def.ar + ' ___', en: 'the ' + enPlural(nounEn(n)) + ' are ' + adj };
    default: return { lat: n.pl.lat + ' ___', ar: n.pl.ar + ' ___', en: adj + ' ' + enPlural(nounEn(n)) };
  }
}

const G_NAME = ['masculine', 'feminine', 'plural'];
function why({ a, n, f, p }, { k, def }) {
  const ans = form(a, k, def).lat;
  let s;
  if (f === 'pron') s = PRON[p].lat + (k === 2 ? ' is plural, so the plural: ' : k === 1 ? ' is feminine, so the feminine: ' : ' is masculine, so the adjective stays as it is: ') + ans + '.';
  else if (k === 2) s = 'A plural noun takes the plural adjective' + (isHuman(n) ? ': ' : ', even for things: ') + ans + '.';
  else s = n.lat + ' is ' + G_NAME[n.g === 'f' ? 1 : 0] + (k === 1 ? ', so the feminine: ' + ans + '.' : ', so the adjective stays as it is: ' + ans + '.');
  if (f === 'def') s += ' With the on both words it is a phrase, the ' + enAdj(a, n) + ' ' + nounEn(n) + '. With the on the noun only, it would be a sentence.';
  if (f === 'pred' || f === 'pl') s += ' The article goes on the noun only: that makes it a sentence.';
  if (f === 'neg') s += ' machi makes an adjective negative; ma...ch is for verbs.';
  // The noun with the looks the same in both, so put the phrase and the sentence side by side.
  if ((f === 'def' || f === 'pred' || f === 'pl') && !KIN.has(n.id)) {
    const pl = k === 2, adj = enAdj(a, n);
    const noun = pl ? n.pl.def.lat : n.def.lat, en = pl ? enPlural(nounEn(n)) : nounEn(n);
    s += ' Compare: ' + noun + ' ' + a.def.lat[k] + ' = the ' + adj + ' ' + en
      + ' · ' + noun + ' ' + a.lat[k] + ' = the ' + en + (pl ? ' are ' : ' is ') + adj + '.';
  }
  return s;
}

function render(it) {
  const { a, n } = it;
  const slot = slotOf(it), { k, def } = slot;
  const fr = frame(it);
  const answer = form(a, k, def);
  // Likeliest mix-ups first: the wrong gender or number, another adjective that fits, then the article.
  const wrongK = k === 2 ? (n ? (n.g === 'f' ? 1 : 0) : 0) : 1 - k;
  // An adjective with the same English (meskin and fqir are both "poor") would be a second right answer.
  const en = enAdj(a, n || { topic: 'people' });
  const others = shuffle(n ? ADJS.filter(o => o.id !== a.id && nounsFor(o, [n]).length && (!PRED_ONLY.has(o.id) || !FRAMES[it.f].attr) && enAdj(o, n) !== en)
    : ADJS.filter(o => o.human && o.id !== a.id && enAdj(o, { topic: 'people' }) !== en));
  const near = [...others.filter(o => o.group === a.group), ...others.filter(o => o.group !== a.group)];
  const options = [
    form(a, wrongK, def),
    ...near.slice(0, 1).map(o => form(o, k, def)),
    form(a, k, !def),
    form(a, k === 2 ? 1 - wrongK : 2, def),
    ...near.slice(1, 4).map(o => form(o, k, def)),
  ];
  const labels = ['masculine', 'feminine', 'plural', 'the + m.', 'the + f.', 'the + pl.'];
  return {
    chip: cap(a.group),
    word: null, wordHtml: '',
    ask: { lat: fr.lat, ar: fr.ar, en: fr.en, stack: true },
    answer, options,
    why: why(it, slot),
    after: () => formTable(a.lat[0] + ' · ' + a.en, labels, [...a.lat, ...a.def.lat], [...a.ar, ...a.def.ar], (def ? 3 : 0) + k),
  };
}

export const sources = [{ name: 'adjectives', label: 'Adjectives', ready: build, pool: () => poolCache, render, words: c => ['adjs/' + c.a.id], traits: c => ['a' + c.a.id, 'f' + c.f, 'k' + slotOf(c).k] }];

// The drill's own page. The mixed round (mix.js) imports only the sources.
if ($('adjSettings')) {
  const q = quiz($('quiz'), { ...sources[0],
    describe: () => [set.levels.map(l => LEVELS[l]).join(' + '), set.groups.length && 'Filtered', $('adjSettings').querySelector('[aria-pressed=true]')?.textContent] });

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
    $('moreSummary').textContent = set.groups.length ? 'Groups (' + set.groups.length + ' on)' : 'Groups';
    build();
    q.next();
  }
  const toggle = (arr, x) => { const i = arr.indexOf(x); if (i >= 0) arr.splice(i, 1); else arr.push(x); };

  for (const [lv, name] of Object.entries(LEVELS)) {
    $('levels').appendChild(chip(name, ADJS.filter(a => String(a.level) === lv).length, set.levels.includes(lv), () => toggle(set.levels, lv)));
  }
  for (const g of GROUPS) {
    $('groups').appendChild(chip(cap(g), ADJS.filter(a => a.group === g).length, set.groups.includes(g), () => toggle(set.groups, g)));
  }
  bindSeg($('adjSettings'), set, () => changed());
  changed();
}
