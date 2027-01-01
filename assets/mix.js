// Mixed round: one round drawn from every drill. Each drill's own settings decide what it can ask, and its saved progress
// decides how often it comes up and with which item. Answers count for that drill.
import { $, header, load } from './common.js';
import { quiz, openRecord, pickFrom, weighted } from './quiz.js';

header();
// Module (assets/<id>.js, page <id>.html) and the name on its chip.
const KINDS = {
  verbs: 'Verbs', match: 'Match', blank: 'Fill in the blank', nouns: 'Nouns', adjectives: 'Adjectives', prepositions: 'Prepositions',
  numbers: 'Numbers', words: 'Time & place', questions: 'Question words', order: 'Word order',
};
const set = load('mix-set', { roundSize: '10', off: [] });
const isOn = id => !set.off.includes(id);

// Kind -> its drills, loaded when first needed. A kind that cannot load (offline, not cached yet) is left out.
const loading = {}, loaded = {};
const loadKind = id => (loading[id] ||= import('./' + id + '.js').then(async ({ sources }) => {
  for (const s of sources) await s.ready?.();
  loaded[id] = sources.map(s => ({ ...s, words: s.words || (() => []), page: id + '.html', saved: openRecord(s.name) }));
}).catch(e => { delete loading[id]; console.warn('mix: no ' + id, e); }));

// 1 for a drill always answered right, up to 4 for one always missed; a new drill is in between.
const need = ({ saved: { all: [r, t] } }) => 1 + 3 * (1 - (r + 1) / (t + 2));
const mean = xs => xs.reduce((a, b) => a + b, 0) / xs.length;

function build(size) {
  for (const from of Object.values(loaded).flat()) from.saved.reload();
  let kinds = Object.keys(KINDS).filter(id => isOn(id) && loaded[id]).map(id => [...loaded[id]]);
  const used = new Map(), taken = new Set(), items = [];
  // Weak ones first, but the more often one has come up in this round the less likely it is to come again.
  const spread = (xs, weight) => weighted(xs, x => weight(x) / (1 + (used.get(x) || 0)) ** 2);
  let last = null;
  while (items.length < size && kinds.length) {
    const kind = spread(kinds.length > 1 ? kinds.filter(k => k !== last) : kinds, k => mean(k.map(need)));
    const from = spread(kind, need);
    const key = c => from.name + '/' + c.key;
    const left = (from.items ||= from.pool()).filter(c => !taken.has(key(c)));
    if (!left.length) { // nothing (more) in this drill's set
      kind.splice(kind.indexOf(from), 1);
      kinds = kinds.filter(k => k.length);
      continue;
    }
    const of = pickFrom(from, left);
    items.push({ key: key(of), from, of });
    taken.add(key(of));
    for (const x of [kind, from]) used.set(x, (used.get(x) || 0) + 1);
    last = kind;
  }
  return items;
}

const describe = () => {
  const all = Object.keys(KINDS), on = all.filter(isOn), missing = on.filter(id => !loaded[id]);
  return [on.length === all.length ? 'All exercises' : on.length + ' of ' + all.length + ' exercises',
    missing.length && missing.map(id => KINDS[id]).join(', ') + ' unavailable'];
};

// Loads what is on and starts a round. Until then the old round is locked, and only the latest change starts a new one.
let q = null, latest = 0;
async function start() {
  const mine = ++latest;
  $('quiz').inert = $('done').disabled = true;
  $('selection').textContent = 'Loading exercises…';
  await Promise.all(Object.keys(KINDS).filter(isOn).map(loadKind));
  if (mine !== latest) return;
  $('quiz').inert = false;
  q ||= quiz($('quiz'), { name: 'mix', build, describe, size: set, sizes: ['5', '10', '25'] });
  q.next();
}

for (const [id, name] of Object.entries(KINDS)) {
  const b = document.createElement('button');
  b.type = 'button';
  b.textContent = name;
  b.setAttribute('aria-pressed', String(isOn(id)));
  b.addEventListener('click', () => {
    set.off = isOn(id) ? [...set.off, id] : set.off.filter(x => x !== id);
    set.save();
    b.setAttribute('aria-pressed', String(isOn(id)));
    start();
  });
  $('kinds').appendChild(b);
}
// Back from a drill's page, where its filters may have changed.
window.addEventListener('pageshow', e => { if (e.persisted) location.reload(); });
start();
