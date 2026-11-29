import { $, PRON, OWNER, prefs, header, load, bindSeg, both, norm, esc, getJSON, toggleStar } from './common.js';
import { say, english, FRACTIONS, clock, theHour } from './numbers-data.js';
import { loadVerbs, loadExamples, exampleTable, TENSE, KINDS, isStrong, glossOf } from './verbs-data.js';

header();
const st = load('dict', { what: 'verbs', level: 'all', tense: 'pres', tag: '' });
const [vdata, ndata, pdata, wdata, qdata] = await Promise.all([loadVerbs(), getJSON('data/nouns.json'), getJSON('data/prepositions.json'), getJSON('data/words.json'), getJSON('data/questions.json')]);
const PAGE = 60;
let shown = PAGE, open = null, q = '';

// dictionary.html#verbs/kteb opens that entry (links from the Sentences page).
const [hashWhat, hashId] = decodeURIComponent(location.hash.slice(1)).split('/');
if (hashId && ['verbs', 'nouns', 'adjs', 'preps', 'words', 'nums'].includes(hashWhat)) { st.what = hashWhat; st.tag = ''; open = hashId; if (hashWhat === 'verbs') { st.level = 'all'; await loadExamples(hashId); } }

// 0 a whole gloss matches, 1 a word matches, 2 a word starts with the query, 3 contains it,
// -1 no match. So "go" puts mcha before tle3 (go up), and "house" puts dar before husband.
function score(texts) {
  const n = norm(q);
  if (!n) return 0;
  let best = -1;
  const keep = s => { if (s >= 0 && (best < 0 || s < best)) best = s; };
  for (const t of texts) {
    for (const g of String(t).split(' / ')) if (norm(g) === n) keep(0);
    for (const w of String(t).split(/[\s/(),]+/)) {
      const x = norm(w);
      keep(x === n ? 1 : x.startsWith(n) ? 2 : x.includes(n) ? 3 : -1);
    }
  }
  return best;
}
function ranked(list, texts) {
  return list.map(x => [score(texts(x)), x]).filter(([s]) => s >= 0).sort((a, b) => a[0] - b[0]).map(([, x]) => x);
}

function table(title, labels, lat, ar) {
  return '<div class="table"><h2>' + esc(title) + '</h2>' + labels.map((p, i) =>
    '<div class="row"><span class="p"><span>' + esc(p.lat) + '</span><span class="par" lang="ar" dir="rtl">' + esc(p.ar) + '</span><span class="pen">' + esc(p.en) + '</span></span><span class="f">' + both(lat[i], ar[i]) + '</span></div>').join('') + '</div>';
}

function verbItems() {
  return ranked(vdata.verbs.filter(v => st.level === 'star' ? prefs.stars.includes(v.id) : st.level === 'all' || String(v.level) === st.level),
    v => [v.lat, v.ar, v.en, v.id]).map(v => ({
    id: v.id, lat: v.lat, ar: v.ar, en: v.en, star: true,
    badges: [[isStrong(v) ? 'strong' : 'weak', KINDS[v.kind].name], ['l' + v.level, vdata.levels[v.level]], ...v.topics.map(t => ['', vdata.topics[t]])],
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
  return ranked(ndata.nouns, n => [n.lat, n.ar, n.en, n.pl ? n.pl.lat : '']).map(n => ({
    id: n.id, lat: n.lat, ar: n.ar, en: n.en,
    badges: [[n.g === 'f' ? 'weak' : 'strong', n.g === 'f' ? 'feminine' : 'masculine'], ['l' + n.level, ndata.levels[n.level]], ['', n.topic]],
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
  return ranked(ndata.adjectives, a => [...a.lat, ...a.ar, a.en]).map(a => ({
    id: a.id, lat: a.lat[0], ar: a.ar[0], en: a.en, badges: [['l' + a.level, ndata.levels[a.level]], ['', a.group]],
    body: () => table('forms', [{ lat: 'masculine', ar: '', en: '' }, { lat: 'feminine', ar: '', en: '' }, { lat: 'plural', ar: '', en: '' }], a.lat, a.ar)
      + '<p class="note">' + (a.src ? 'Source: ' + esc(a.src) : 'Not in the book; check with a speaker.') + '</p>',
  }));
}

function prepItems() {
  return ranked(pdata.prepositions, p => [p.lat, p.ar, p.en, p.type, ...(p.pronouns ? p.pronouns.lat : [])]).map(p => ({
    id: p.id, lat: p.lat, ar: p.ar, en: p.en,
    badges: [['strong', p.type]],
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
  return ranked(items, x => [x.lat, x.ar, x.en]).map(x => ({
    id: 'num-' + x.n, lat: x.lat, ar: x.ar, en: x.en,
    badges: [['strong', x.sym ? 'fraction' : x.n < 21 ? 'number' : x.n < 100 ? 'tens' : x.n < 1000 ? 'hundreds' : 'thousands']],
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
  return ranked([...wdata.words, ...QUESTIONS, ...CLOCK], w => [w.lat, w.ar, w.en, GROUP[w.group] || 'question', SUB[w.id] || '', ...(w.rows ? w.rows.flat().map(r => r.en) : [])]).map(w => w.rows ? ({
    id: w.id, lat: w.lat, ar: w.ar, en: w.en,
    badges: [['strong', 'time of day']],
    body: () => '<div class="table"><h2>' + esc(w.en) + ' · am / pm</h2>' + w.rows.map(([a, p]) =>
      '<div class="row"><span class="p">' + esc(a.en) + '</span><span class="f">' + both(a.lat, a.ar) + '</span></div>'
      + '<div class="row"><span class="p">' + esc(p.en) + '</span><span class="f">' + both(p.lat, p.ar) + '</span></div>').join('') + '</div>'
      + '<p class="note">Noon is <strong>z-zwal</strong> and midnight is <strong>nus l-lil</strong>. Check the times of day with a speaker.</p>',
  }) : ({
    id: w.id, lat: w.lat, ar: w.ar, en: w.en,
    badges: [['strong', GROUP[w.group] || 'question'], ...(SUB[w.id] ? [['strong', SUB[w.id]]] : [])],
    body: () => {
      if (w.s) return '<p class="kind">' + esc(w.note) + '</p><div class="table"><h2>examples</h2>' + w.s.map(s => '<div class="row"><span class="p">' + esc(s.en) + '</span><span class="f">' + both(s.lat.replace(/[{}]/g, ''), s.ar.replace(/[{}]/g, '')) + '</span></div>').join('') + '</div>';
      let h = '';
      if (w.note) h += '<p class="kind">' + esc(w.note) + '</p>';
      if (w.ex) h += '<div class="table"><h2>example</h2><div class="row"><span class="p">' + esc(w.ex.en) + '</span><span class="f">' + both(w.ex.lat, w.ex.ar) + '</span></div></div>';
      return h || '<p class="note">Does not change form.</p>';
    },
  }));
}

function render(focusId) {
  let items = st.what === 'verbs' ? verbItems() : st.what === 'nouns' ? nounItems() : st.what === 'adjs' ? adjItems() : st.what === 'words' ? wordItems() : st.what === 'nums' ? numberItems() : prepItems();
  const total = st.what === 'verbs' ? vdata.verbs.length : st.what === 'nouns' ? ndata.nouns.length : st.what === 'adjs' ? ndata.adjectives.length : st.what === 'words' ? wdata.words.length + QUESTIONS.length : st.what === 'nums' ? NUMS.length + FRACTIONS.length : pdata.prepositions.length;
  const tags = [...new Set(items.flatMap(it => it.badges.map(b => b[1])))].sort();
  if (!tags.includes(st.tag)) st.tag = '';
  if (st.tag) items = items.filter(it => it.badges.some(b => b[1] === st.tag));
  const tf = $('tagFilters');
  $('tagBox').hidden = !tags.length;
  $('tagSummary').textContent = st.tag ? 'Tags (' + st.tag + ')' : 'Tags';
  tf.innerHTML = tags.map(t => '<button type="button" aria-pressed="' + (t === st.tag) + '" data-tag="' + esc(t) + '">' + esc(t) + '</button>').join('');
  $('verbFilters').hidden = st.what !== 'verbs';
  $('count').textContent = items.length + ' of ' + total;
  const at = items.findIndex(it => it.id === open);
  if (at >= shown) shown = at + 1;
  const box = $('list');
  box.innerHTML = '';
  if (!items.length) { box.innerHTML = '<p class="note">Nothing matches. Try another spelling.</p>'; $('more').hidden = true; return; }
  let toFocus = null;
  for (const it of items.slice(0, shown)) {
    const isOpen = open === it.id;
    const el = document.createElement('div');
    el.className = 'vitem' + (isOpen ? ' open' : '');
    el.innerHTML = '<div class="vrow"><button type="button" class="vhead" aria-expanded="' + isOpen + '"><span class="vmain">' + both(it.lat, it.ar) + '</span>'
      + '<span class="vside"><span class="en">' + esc(it.en) + '</span><span class="badges">' + it.badges.map(([c, t]) => '<span class="badge ' + c + '">' + esc(t) + '</span>').join('') + '</span></span></button>'
      + (it.star ? '<button type="button" class="star" aria-label="Star ' + esc(it.lat) + '" aria-pressed="' + prefs.stars.includes(it.id) + '">★</button>' : '') + '</div>';
    el.querySelector('.vhead').addEventListener('click', async () => {
      open = isOpen ? null : it.id;
      if (open && st.what === 'verbs') await loadExamples(it.id);
      render(it.id);
    });
    const star = el.querySelector('.star');
    if (star) star.addEventListener('click', () => star.setAttribute('aria-pressed', String(toggleStar(it.id))));
    if (isOpen) {
      const b = document.createElement('div');
      b.className = 'vbody';
      b.innerHTML = it.body();
      b.querySelectorAll('[data-tense]').forEach(t => t.addEventListener('click', () => { st.tense = t.dataset.tense; st.save(); render(it.id); }));
      el.appendChild(b);
    }
    if (focusId === it.id) toFocus = el.querySelector('.vhead');
    box.appendChild(el);
  }
  $('more').hidden = items.length <= shown;
  if (toFocus) try { toFocus.focus({ preventScroll: true }); } catch (e) { /* ignore */ }
}

$('tagFilters').addEventListener('click', e => {
  const t = e.target.closest('[data-tag]');
  if (!t) return;
  st.tag = st.tag === t.dataset.tag ? '' : t.dataset.tag;
  st.save(); shown = PAGE; open = null; render();
});
bindSeg($('filters'), st, () => { st.save(); shown = PAGE; open = null; render(); });
$('search').addEventListener('input', e => { q = e.target.value; shown = PAGE; render(); });
$('more').addEventListener('click', () => { shown += PAGE; render(); });
render();
