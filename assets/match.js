import { $, prefs, header, load, bindSeg, esc, shuffle, getJSON } from './common.js';
import { quiz, formTable } from './quiz.js';
import { loadVerbs, loadExamples, exampleTable, glossOf } from './verbs-data.js';

header();
const set = load('match-set', { type: 'verb', dir: 'en-ar', choices: '4', f: {} });
// Older saves kept the verb filters at the top level.
if (!set.f.verb) set.f.verb = { levels: set.levels || ['1'], topics: set.topics || [], starred: !!set.starred };
delete set.levels; delete set.topics; delete set.starred;
for (const t of ['noun', 'adj']) set.f[t] ||= { levels: ['1'], topics: [] };

const [vdata, ndata] = await Promise.all([loadVerbs(), getJSON('data/nouns.json')]);
const cap = s => s[0].toUpperCase() + s.slice(1);
const topicsOf = (xs, key) => Object.fromEntries([...new Set(xs.map(x => x[key]))].sort().map(t => [t, cap(t)]));
// "son / boy" and "teacher (m)" are shown whole; any of the meanings, without the note, is accepted.
const meanings = en => en.split(' / ').map(s => s.replace(/\s*\(.*\)$/, '').trim());

// Each word type: its name in dictionary links (dict), items, filters, and how one item reads in English and Darija.
const TYPES = {
  verb: {
    label: 'Verb set', dict: 'verbs', what: 'verbs', items: vdata.verbs, levels: vdata.levels, topics: vdata.topics, stars: true,
    topicsOf: v => v.topics, key: v => v.id,
    darija: v => ({ lat: v.lat, ar: v.ar }),
    gloss: glossOf,
    accept: v => [...meanings(v.en).flatMap(s => [s, 'to ' + s]), v.en, glossOf(v).replace(/ \(\+.*\)$/, ''), 'to ' + v.en],
    prep: v => loadExamples(v.id),
    after: v => exampleTable(v, { script: prefs.script, max: 3 }),
  },
  noun: {
    label: 'Noun set', dict: 'nouns', what: 'nouns', items: ndata.nouns, levels: ndata.levels, topics: topicsOf(ndata.nouns, 'topic'),
    topicsOf: n => [n.topic], key: n => 'n|' + n.id,
    darija: n => ({ lat: n.lat, ar: n.ar }),
    gloss: n => n.en,
    accept: n => meanings(n.en),
    after: n => formTable(n.lat + ' · ' + (n.g === 'f' ? 'feminine' : 'masculine'),
      n.pl ? ['singular', 'the …', 'plural', 'the … (pl.)'] : ['singular', 'the …'],
      n.pl ? [n.lat, n.def.lat, n.pl.lat, n.pl.def.lat] : [n.lat, n.def.lat],
      n.pl ? [n.ar, n.def.ar, n.pl.ar, n.pl.def.ar] : [n.ar, n.def.ar], 0),
  },
  adj: {
    label: 'Adjective set', dict: 'adjs', what: 'adjectives', items: ndata.adjectives, levels: ndata.levels, topics: topicsOf(ndata.adjectives, 'group'),
    topicsOf: a => [a.group], key: a => 'a|' + a.id,
    darija: a => ({ lat: a.lat[0], ar: a.ar[0] }),
    gloss: a => a.en,
    accept: a => meanings(a.en),
    after: a => formTable(a.lat[0] + ' · ' + a.en, ['masculine', 'feminine', 'plural'], a.lat, a.ar, 0),
  },
};
const T = () => TYPES[set.type] || TYPES.verb;
const F = () => set.f[set.type] || set.f.verb;

let poolCache = null;
function pool() {
  const t = T(), f = F();
  return (poolCache ||= t.items.filter(x => {
    const inLevel = f.levels.includes(String(x.level)) || (t.stars && f.starred && prefs.stars.includes(x.id));
    return inLevel && (!f.topics.length || t.topicsOf(x).some(tp => f.topics.includes(tp)));
  }).flatMap(x => (set.dir === 'both' ? ['en-ar', 'ar-en'] : [set.dir]).map(dir => ({ x, t, dir, key: t.key(x) + '|' + dir }))));
}

function render({ x, t, dir }) {
  t.prep?.(x);
  const toAr = dir === 'en-ar';
  const gloss = t.gloss(x), word = t.darija(x), mean = new Set(meanings(gloss));
  // Wrong choices come from the whole set (every word of the type if it is tiny), never sharing the answer's meaning or spelling.
  const src = pool().length > 3 ? pool().map(c => c.x) : t.items;
  const others = shuffle(src.filter(o => o.id !== x.id && t.darija(o).lat !== word.lat && t.gloss(o) !== gloss
    && !meanings(t.gloss(o)).some(m => mean.has(m)))).slice(0, 6);
  return {
    chip: toAr ? 'English → Darija' : 'Darija → English',
    word: toAr ? null : word,
    wordHtml: toAr ? '<span class="lat">' + esc(gloss) + '</span>' : undefined,
    small: toAr,
    ask: { lat: '' },
    plain: !toAr,
    answer: toAr ? word : { lat: gloss, ar: '' },
    options: others.map(o => (toAr ? t.darija(o) : { lat: t.gloss(o), ar: '' })),
    accept: toAr
      ? t.items.filter(o => o.id !== x.id && t.gloss(o) === gloss).flatMap(o => [t.darija(o).lat, t.darija(o).ar])
      : t.accept(x),
    typeLabel: toAr ? 'Type it in arabizi or Arabic script' : 'Type the English meaning',
    max: Number(set.choices),
    after: () => t.after(x),
  };
}

export const sources = [{ name: 'match', label: 'Match', pool, render, words: ({ x, t }) => [t.dict + '/' + x.id] }];

// The drill's own page. The mixed round (mix.js) imports only the sources.
if ($('matchSettings')) {
  const q = quiz($('quiz'), { ...sources[0],
    describe: () => [T().what, F().levels.map(l => T().levels[l]).join(' + '), F().starred && 'Starred', F().topics.length && 'Filtered', { 'ar-en': 'Darija → English', 'en-ar': 'English → Darija', both: 'Both directions' }[set.dir], prefs.mode === 'choose' && set.choices + ' choices'] });

  function chip(label, n, on, onClick) {
    const b = document.createElement('button');
    b.type = 'button';
    b.innerHTML = esc(label) + '<small>' + n + '</small>';
    b.setAttribute('aria-pressed', String(on));
    b.addEventListener('click', () => { onClick(); on = !on; b.setAttribute('aria-pressed', String(on)); changed(); });
    return b;
  }
  const toggle = (arr, x) => { const k = arr.indexOf(x); if (k >= 0) arr.splice(k, 1); else arr.push(x); };

  // The level and topic chips belong to the word type, so they are rebuilt when it changes.
  function filters() {
    const t = T(), f = F();
    $('setLabel').textContent = t.label;
    $('starNote').hidden = !t.stars;
    $('levels').replaceChildren(...Object.entries(t.levels).map(([lv, name]) =>
      chip(name, t.items.filter(x => String(x.level) === lv).length, f.levels.includes(lv), () => toggle(f.levels, lv))));
    if (t.stars) $('levels').appendChild(chip('★ Starred', prefs.stars.length, f.starred, () => { f.starred = !f.starred; }));
    $('topics').replaceChildren(...Object.entries(t.topics).map(([tp, name]) =>
      chip(name, t.items.filter(x => t.topicsOf(x).includes(tp)).length, f.topics.includes(tp), () => toggle(f.topics, tp))));
  }

  function changed(k) {
    if (k === 'type') filters();
    set.save();
    poolCache = null;
    const n = F().topics.length;
    $('moreSummary').textContent = n ? 'More filters (' + n + ' on)' : 'More filters';
    q.next();
  }
  bindSeg($('matchSettings'), set, changed);
  filters();
  changed();
}
