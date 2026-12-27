// Dictionary: one list of every word. The type (verb, noun...) is a filter and the first tag on each entry.
import { $, PRON, OWNER, prefs, header, load, bindSeg, both, norm, esc, getJSON, toggleStar } from './common.js';
import { say, english, FRACTIONS, clock, theHour } from './numbers-data.js';
import { loadVerbs, loadExamples, exampleTable, TENSE, KINDS, isStrong, glossOf } from './verbs-data.js';

header();
const st = load('dict', { type: 'all', level: 'all', tense: 'pres', tag: '' });
delete st.what; // saves from when each word type was its own list
const [vdata, ndata, pdata, wdata, qdata] = await Promise.all([loadVerbs(), getJSON('data/nouns.json'), getJSON('data/prepositions.json'), getJSON('data/words.json'), getJSON('data/questions.json')]);
const PAGE = 60;
let shown = PAGE, open = null, q = ''; // open: the key of the open entry, 'verbs/kteb'
// Types: the name used in links and saved state -> the tag. Only levels: true types have Starter / Everyday / Extended.
const TYPES = {
  verbs: { tag: 'verb', levels: true, stars: true },
  nouns: { tag: 'noun', levels: true },
  adjs: { tag: 'adjective', levels: true },
  preps: { tag: 'preposition' },
  words: { tag: 'word' },
  nums: { tag: 'number' },
};

// dictionary.html#verbs/kteb opens that entry (links from the Sentences page).
// The key is cut at the first slash only: ids can hold one (nums/num-1/2).
const linked = decodeURIComponent(location.hash.slice(1));
const [hashType, hashId] = [linked.split('/')[0], linked.slice(linked.indexOf('/') + 1)];
if (linked.includes('/') && hashId && TYPES[hashType]) {
  st.type = hashType; st.tag = ''; st.level = 'all'; open = linked;
  if (hashType === 'verbs') await loadExamples(hashId);
}

// 0 a whole gloss matches, 1 a word matches, 2 a word starts with the query, 3 contains it,
// -1 no match. So "go" puts mcha before tle3 (go up), and "house" puts dar before husband.
const normed = new Map(); // norm() of every word searched so far: the whole dictionary is scored on each key press
const fast = s => { let x = normed.get(s); if (x === undefined) normed.set(s, x = norm(s)); return x; };
function score(texts, n) {
  if (!n) return 0;
  let best = -1;
  const keep = s => { if (s >= 0 && (best < 0 || s < best)) best = s; };
  for (const t of texts) {
    for (const g of String(t).split(' / ')) if (fast(g) === n) keep(0);
    for (const w of String(t).split(/[\s/(),]+/)) {
      const x = fast(w);
      keep(x === n ? 1 : x.startsWith(n) ? 2 : x.includes(n) ? 3 : -1);
    }
  }
  return best;
}
function search(items) {
  const n = norm(q);
  return n ? items.map(x => [score(x.texts, n), x]).filter(([s]) => s >= 0).sort((a, b) => a[0] - b[0]).map(([, x]) => x) : items;
}

function table(title, labels, lat, ar) {
  return '<div class="table"><h2>' + esc(title) + '</h2>' + labels.map((p, i) =>
    '<div class="row"><span class="p"><span>' + esc(p.lat) + '</span><span class="par" lang="ar" dir="rtl">' + esc(p.ar) + '</span><span class="pen">' + esc(p.en) + '</span></span><span class="f">' + both(lat[i], ar[i]) + '</span></div>').join('') + '</div>';
}

function verbItems() {
  return vdata.verbs.map(v => ({
    id: v.id, lat: v.lat, ar: v.ar, en: v.en, level: v.level, texts: [v.lat, v.ar, v.en, v.id],
    tags: [[isStrong(v) ? 'strong' : 'weak', KINDS[v.kind].name], ...v.topics.map(t => ['', vdata.topics[t]])],
    body: () => {
      const k = KINDS[v.kind];
      let h = '<p class="kind"><strong>' + esc(k.name[0].toUpperCase() + k.name.slice(1)) + '.</strong> ' + esc(k.text) + '</p>';
      if (v.prep) h += '<p class="kind">Used with <strong>' + esc(v.prep) + '</strong>.</p>';
      if (v.note) h += '<p class="kind">' + esc(v.note) + '</p>';
      if (v.verify) h += '<p class="kind">Check: ' + esc(v.verify) + '</p>';
      h += '<div class="seg" role="group" aria-label="Tense">' + Object.entries(TENSE).map(([t, x]) =>
        '<button type="button" data-tense="' + t + '" aria-pressed="' + (st.tense === t) + '">' + x.label + '</button>').join('') + '</div>';
      const f = v[st.tense];
      h += table(v.lat + ' · ' + TENSE[st.tense].label.toLowerCase(), PRON, f.lat, f.ar);
      h += exampleTable(v, { t: st.tense });
      h += '<p class="note">' + esc(glossOf(v)) + ' · source: ' + esc(v.src) + ' (book spelling: ' + esc(v.pc) + ')</p>';
      return h;
    },
  }));
}

function nounItems() {
  return ndata.nouns.map(n => ({
    id: n.id, lat: n.lat, ar: n.ar, en: n.en, level: n.level, texts: [n.lat, n.ar, n.en, n.pl ? n.pl.lat : ''],
    tags: [[n.g === 'f' ? 'weak' : 'strong', n.g === 'f' ? 'feminine' : 'masculine'], ['', n.topic]],
    body: () => {
      let h = '<div class="table"><h2>forms</h2>'
        + '<div class="row"><span class="p">the</span><span class="f">' + both(n.def.lat, n.def.ar) + '</span></div>'
        + (n.pl ? '<div class="row"><span class="p">plural' + (n.plSrc ? ' (' + esc(n.plSrc) + ')' : '') + '</span><span class="f">' + both(n.pl.lat, n.pl.ar) + '</span></div>' : '')
        + '</div>';
      if (n.mine) h += table('with endings', OWNER, n.mine.lat, n.mine.ar);
      if (n.dyal) h += table('with dyal', OWNER, n.dyal.lat, n.dyal.ar);
      if (n.note) h += '<p class="note">' + esc(n.note) + '</p>';
      h += '<p class="note">' + (n.src ? 'Source: ' + esc(n.src) : 'Not in the book; check with a speaker.') + '</p>';
      return h;
    },
  }));
}

function adjItems() {
  return ndata.adjectives.map(a => ({
    id: a.id, lat: a.lat[0], ar: a.ar[0], en: a.en, level: a.level, texts: [...a.lat, ...a.ar, a.en],
    tags: [['', a.group]],
    body: () => table('forms', [{ lat: 'masculine', ar: '', en: '' }, { lat: 'feminine', ar: '', en: '' }, { lat: 'plural', ar: '', en: '' }], a.lat, a.ar)
      + '<p class="note">' + (a.src ? 'Source: ' + esc(a.src) : 'Not in the book; check with a speaker.') + '</p>',
  }));
}

function prepItems() {
  return pdata.prepositions.map(p => ({
    id: p.id, lat: p.lat, ar: p.ar, en: p.en, texts: [p.lat, p.ar, p.en, p.type, ...(p.pronouns ? p.pronouns.lat : [])],
    tags: [['strong', p.type]],
    body: () => {
      let h = '';
      if (p.note) h += '<p class="kind">' + esc(p.note) + '</p>';
      if (p.with_pronouns && p.pronouns) {
        h += table(p.lat + ' · with pronoun endings', OWNER, p.pronouns.lat, p.pronouns.ar);
      }
      if (p.examples && p.examples.length) {
        h += '<div class="table"><h2>examples</h2>' + p.examples.map(ex =>
          '<div class="row"><span class="p">' + esc(ex.en) + '</span><span class="f">' + both(ex.lat, ex.ar) + '</span></div>').join('') + '</div>';
      }
      if (p.src) h += '<p class="note">Source: ' + esc(p.src) + '</p>';
      return h;
    },
  }));
}

// Round numbers only: 0-20, tens, hundreds, thousands. The rest are built from these (see Rules).
const NUMS = [...Array(21).keys(), ...[3, 4, 5, 6, 7, 8, 9, 10].map(i => i * 10), 200, ...[3, 4, 5, 6, 7, 8, 9, 10].map(i => i * 100), 2000, ...[3, 4, 5, 6, 7, 8, 9, 10].map(i => i * 1000)];
const NUM_ADD = n => (n < 20 ? 0 : n < 100 ? 5 : n < 1000 ? 21 : 500);
function numberItems() {
  const items = [...NUMS.map(n => ({ n, ...say(n), en: english(n) + ' (' + n + ')' })), ...FRACTIONS.map(f => ({ ...f, n: f.sym, en: f.en + ' (' + f.sym + ')' }))];
  return items.map(x => ({
    id: 'num-' + x.n, lat: x.lat, ar: x.ar, en: x.en, texts: [x.lat, x.ar, x.en],
    tags: x.n < 21 ? [] : [['strong', x.sym ? 'fraction' : x.n < 100 ? 'tens' : x.n < 1000 ? 'hundreds' : 'thousands']],
    body: () => {
      if (x.sym) return '<p class="note">Does not change form.</p>';
      const m = x.n + NUM_ADD(x.n), e = say(m);
      if (x.n === 2) return '<p class="kind">Also <strong>tnin</strong> (تنين), which is the form beside a ten: ' + both(say(22).lat, say(22).ar) + '.</p>';
      return NUM_ADD(x.n)
        ? '<div class="table"><h2>example</h2><div class="row"><span class="p">' + m + '</span><span class="f">' + both(e.lat, e.ar) + '</span></div></div>'
        : '<p class="note">Does not change form.</p>';
    },
  }));
}

const GROUP = { time: 'time', calendar: 'calendar', direction: 'place', weather: 'weather' };
// Calendar words get a second tag. Week and month also cover "this / next / last" phrases.
const SUB = Object.fromEntries(Object.entries({
  week: ['t-tnin', 't-tlata', 'l-arb3a', 'l-khmis', 'j-jem3a', 's-sebt', 'l-7ed', 'semmana', 'had-s-semmana', 's-semmana-jaya', 's-semmana-lli-fatet'],
  month: ['chher', 'had-ch-chher', 'ch-chher-jay', 'ch-chher-lli-fat'],
  season: ['ch-chta', 'r-rbi3', 's-sif', 'l-khrif'],
}).flatMap(([t, ids]) => ids.map(id => [id, t])));
// One entry per hour (1 to 12), with its half and quarter forms in the morning and the afternoon.
const CLOCK = Array.from({ length: 12 }, (_, i) => {
  const h = i + 1, w = theHour(h);
  return { id: 'clock-' + h, lat: 's-sa3a ' + w.lat, ar: 'الساعة ' + w.ar, en: h + ' o\'clock', rows: [0, 15, 30, 45].map(m => [clock(h % 12, m), clock(h % 12 + 12, m)]) };
});
const QUESTIONS = qdata.words.map(w => ({ ...w, id: 'q-' + w.id, group: 'question' }));
function wordItems() {
  const texts = w => [w.lat, w.ar, w.en, GROUP[w.group] || 'question', SUB[w.id] || '', ...(w.rows ? w.rows.flat().map(r => r.en) : [])];
  return [...wdata.words, ...QUESTIONS, ...CLOCK].map(w => w.rows ? ({
    id: w.id, lat: w.lat, ar: w.ar, en: w.en, texts: texts(w),
    tags: [['strong', 'time of day']],
    body: () => '<div class="table"><h2>' + esc(w.en) + ' · am / pm</h2>' + w.rows.map(([a, p]) =>
      '<div class="row"><span class="p">' + esc(a.en) + '</span><span class="f">' + both(a.lat, a.ar) + '</span></div>'
      + '<div class="row"><span class="p">' + esc(p.en) + '</span><span class="f">' + both(p.lat, p.ar) + '</span></div>').join('') + '</div>'
      + '<p class="note">Noon is <strong>z-zwal</strong> and midnight is <strong>nus l-lil</strong>. Check the times of day with a speaker.</p>',
  }) : ({
    id: w.id, lat: w.lat, ar: w.ar, en: w.en, texts: texts(w),
    tags: [['strong', GROUP[w.group] || 'question'], ...(SUB[w.id] ? [['strong', SUB[w.id]]] : [])],
    body: () => {
      if (w.s) return '<p class="kind">' + esc(w.note) + '</p><div class="table"><h2>examples</h2>' + w.s.map(s => '<div class="row"><span class="p">' + esc(s.en) + '</span><span class="f">' + both(s.lat.replace(/[{}]/g, ''), s.ar.replace(/[{}]/g, '')) + '</span></div>').join('') + '</div>';
      let h = '';
      if (w.note) h += '<p class="kind">' + esc(w.note) + '</p>';
      if (w.ex) h += '<div class="table"><h2>example</h2><div class="row"><span class="p">' + esc(w.ex.en) + '</span><span class="f">' + both(w.ex.lat, w.ex.ar) + '</span></div></div>';
      return h || '<p class="note">Does not change form.</p>';
    },
  }));
}

// Every entry, tagged with its type and level. "All" is sorted by the English; a single type keeps its own order (by topic, by size).
const ITEMS = Object.entries({ verbs: verbItems, nouns: nounItems, adjs: adjItems, preps: prepItems, words: wordItems, nums: numberItems })
  .flatMap(([type, make]) => make().map(it => ({
    ...it, type, key: type + '/' + it.id,
    badges: [['type', TYPES[type].tag], ...(it.level ? [['l' + it.level, ndata.levels[it.level]]] : []), ...it.tags],
  })));
const digit = it => /^\d/.test(it.en); // clock times go last
const BY_ENGLISH = [...ITEMS].sort((a, b) => digit(a) - digit(b) || a.en.localeCompare(b.en, 'en', { sensitivity: 'base', numeric: true }));
const same = (a, b) => a.toLowerCase() === b.toLowerCase(); // verb topics are "People", noun topics "people"

function inFilters() {
  const typed = st.type === 'all' ? BY_ENGLISH : ITEMS.filter(it => it.type === st.type);
  if (st.level === 'all' || (st.type !== 'all' && !TYPES[st.type].levels)) return typed;
  return typed.filter(it => (st.level === 'star' ? TYPES[it.type].stars && prefs.stars.includes(it.id) : String(it.level) === st.level));
}

function render(focusId) {
  const base = inFilters();
  const tags = new Map(); // lower-case tag -> [name, how many]
  for (const it of base) for (const [, t] of it.tags) { const k = t.toLowerCase(); tags.set(k, [tags.get(k)?.[0] ?? t, (tags.get(k)?.[1] ?? 0) + 1]); }
  if (!tags.has(st.tag.toLowerCase())) st.tag = '';
  const items = search(st.tag ? base.filter(it => it.tags.some(([, t]) => same(t, st.tag))) : base);
  $('tagBox').hidden = !tags.size;
  $('tagSummary').textContent = st.tag ? 'Tags (' + st.tag + ')' : 'Tags';
  $('tagFilters').innerHTML = [...tags.values()].sort((a, b) => a[0].localeCompare(b[0])).map(([t, n]) =>
    '<button type="button" aria-pressed="' + same(t, st.tag) + '" data-tag="' + esc(t) + '">' + esc(t) + '<small>' + n + '</small></button>').join('');
  $('levelFilters').hidden = st.type !== 'all' && !TYPES[st.type].levels;
  $('starFilter').hidden = st.type !== 'all' && !TYPES[st.type].stars;
  $('count').textContent = items.length + ' of ' + (st.type === 'all' ? ITEMS.length : ITEMS.filter(it => it.type === st.type).length) + ' words';
  const at = items.findIndex(it => it.key === open);
  if (at >= shown) shown = at + 1;
  const box = $('list');
  box.innerHTML = '';
  if (!items.length) { box.innerHTML = '<p class="note">Nothing matches. Try another spelling' + (st.type === 'all' && st.level === 'all' && !st.tag ? '' : ' or fewer filters') + '.</p>'; $('more').hidden = true; return; }
  let toFocus = null;
  for (const it of items.slice(0, shown)) {
    const isOpen = open === it.key;
    const el = document.createElement('div');
    el.className = 'vitem' + (isOpen ? ' open' : '');
    el.innerHTML = '<div class="vrow"><button type="button" class="vhead" aria-expanded="' + isOpen + '"><span class="vmain">' + both(it.lat, it.ar) + '</span>'
      + '<span class="vside"><span class="en">' + esc(it.en) + '</span><span class="badges">' + it.badges.map(([c, t]) => '<span class="badge ' + c + '">' + esc(t) + '</span>').join('') + '</span></span></button>'
      + (TYPES[it.type].stars ? '<button type="button" class="star" aria-label="Star ' + esc(it.lat) + '" aria-pressed="' + prefs.stars.includes(it.id) + '">★</button>' : '') + '</div>';
    el.querySelector('.vhead').addEventListener('click', async () => {
      open = isOpen ? null : it.key;
      if (open && it.type === 'verbs') await loadExamples(it.id);
      render(it.key);
    });
    const star = el.querySelector('.star');
    if (star) star.addEventListener('click', () => star.setAttribute('aria-pressed', String(toggleStar(it.id))));
    if (isOpen) {
      const b = document.createElement('div');
      b.className = 'vbody';
      b.innerHTML = it.body();
      b.querySelectorAll('[data-tense]').forEach(t => t.addEventListener('click', () => { st.tense = t.dataset.tense; st.save(); render(it.key); }));
      el.appendChild(b);
    }
    if (focusId === it.key) toFocus = el.querySelector('.vhead');
    box.appendChild(el);
  }
  $('more').hidden = items.length <= shown;
  if (toFocus) try { toFocus.focus({ preventScroll: true }); } catch (e) { /* ignore */ }
}

$('tagFilters').addEventListener('click', e => {
  const t = e.target.closest('[data-tag]');
  if (!t) return;
  st.tag = same(st.tag, t.dataset.tag) ? '' : t.dataset.tag;
  st.save(); shown = PAGE; open = null; render();
});
bindSeg($('filters'), st, k => {
  // Only verbs have stars: leaving them drops the ★ filter.
  if (k === 'type' && st.level === 'star' && st.type !== 'all' && !TYPES[st.type].stars) { $('filters').querySelector('[data-group="level"] [data-val="all"]').click(); return; }
  st.save(); shown = PAGE; open = null; render();
});
$('search').addEventListener('input', e => { q = e.target.value; shown = PAGE; render(); });
$('more').addEventListener('click', () => { shown += PAGE; render(); });
render();
if (open) document.querySelector('.vitem.open')?.scrollIntoView({ block: 'start' });
