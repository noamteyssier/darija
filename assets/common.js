// Shared helpers for every page: header, saved state, script display, answer matching.

export const PRON = [
  { lat: 'ana', ar: 'أنا', en: 'I' },
  { lat: 'nta', ar: 'نتا', en: 'you (m.)' },
  { lat: 'nti', ar: 'نتي', en: 'you (f.)' },
  { lat: 'huwa', ar: 'هو', en: 'he' },
  { lat: 'hiya', ar: 'هي', en: 'she' },
  { lat: '7na', ar: 'حنا', en: 'we' },
  { lat: 'ntuma', ar: 'نتوما', en: 'you (pl.)' },
  { lat: 'huma', ar: 'هوما', en: 'they' },
];

// Possessive endings have one "your" for nta and nti.
export const OWNER = [
  { lat: 'ana', ar: 'أنا', en: 'my' },
  { lat: 'nta / nti', ar: 'نتا / نتي', en: 'your' },
  { lat: 'huwa', ar: 'هو', en: 'his' },
  { lat: 'hiya', ar: 'هي', en: 'her' },
  { lat: '7na', ar: 'حنا', en: 'our' },
  { lat: 'ntuma', ar: 'نتوما', en: 'your (pl.)' },
  { lat: 'huma', ar: 'هوما', en: 'their' },
];

export function $(id) { return document.getElementById(id); }

// Ids renamed since progress was saved, old -> new. Add a line per rename (collocations use the whole key).
const RENAMED = {
  // verbs
  'shreb': 'chreb',
  'shref': 'chref',
  'neshshet': 'nechet',
  'shedd': 'chedd',
  'tshetter': 'tchetter',
  'mshet': 'mchet',
  'shra': 'chra',
  'nqesh': 'nqech',
  'gheshsh': 'ghech',
  'shmet': 'chmet',
  'shre7': 'chre7',
  'tshekka': 'tchekka',
  'tshawer': 'tchawer',
  'khsha': 'khcha',
  'shte7': 'chte7',
  't3eshsha': 't3echa',
  'ktashef': 'ktachef',
  'naqesh': 'naqech',
  'sherreb': 'cherreb',
  'nshef': 'nchef',
  'neshshef': 'nechef',
  '7eshshem': '7echem',
  '7shem': '7chem',
  'shejje3': 'chejje3',
  'shbe3': 'chbe3',
  'nshet': 'nchet',
  'msha': 'mcha',
  'shwa': 'chwa',
  'nsher': 'ncher',
  'sherref': 'cherref',
  'shedd-2': 'chedd-2',
  'fettesh': 'fettech',
  'hemmesh': 'hemmech',
  'shat': 'chat',
  'sh3el': 'ch3el',
  'shaf': 'chaf',
  'tshabeh': 'tchabeh',
  'shbeh': 'chbeh',
  'rshem': 'rchem',
  'reshshe7': 'reche7',
  'sharek': 'charek',
  'qeshsher': 'qecher',
  'tqeshsher': 'tqecher',
  'riyesh': 'riyech',
  'shellel': 'chellel',
  'tshawef': 'tchawef',
  'duwesh': 'duwech',
  'terresh': 'terrech',
  'shemm': 'chemm',
  'reshsh': 'rech',
  'feshshesh': 'fechech',
  "s'her": 'sher',
  'sheffer': 'cheffer',
  'tmeshsha': 'tmecha',
  'tshemmesh': 'tchemmech',
  '3ash': '3ach',
  'shetteb': 'chetteb',
  'qeshsheb': 'qecheb',
  'shiyer': 'chiyer',
  'shhed': 'chhed',
  'teshten': 'techten',
  // nouns and adjectives
  'wjjeh': 'wjeh',
  'fumm': 'fum',
  'khedma': 'khdma',
  'sh3er': 'ch3er',
  'kersh': 'kerch',
  'tebla': 'tbla',
  'tebsil': 'tbsil',
  'tlfaza': 'telfaza',
  'medrasa': 'mdrasa',
  'meshsh': 'mech',
  'shher': 'chher', // also a word
  'shems': 'chems',
  'sukkar': 'sukar',
  'shurba': 'churba',
  'sandwish': 'sandwich',
  '3sha': '3cha',
  'matisha': 'maticha',
  'furshita': 'furchita',
  'salun': 'salon',
  'shebbak': 'chebbak',
  'meshghul': 'mchghul',
  // words
  'b3d-ghda': 'b3d-ghedda',
  'men-b3d': 'mn-b3d',
  'bekri': 'bkri',
  'l-3shiya': 'l-3chiya',
  'sh-shta': 'ch-chta',
  'had-sh-shher': 'had-ch-chher',
  'sh-shher-jay': 'ch-chher-jay',
  'sh-shher-lli-fat': 'ch-chher-lli-fat',
  'nishan': 'nichan',
  'shmal': 'chmal',
  'sharq': 'charq',
  'temma': 'tmma',
  'tma': 'tmma',
  'dwer-3la-limen': 'dewer-3la-limen',
  'dwer-3la-liser': 'dewer-3la-liser',
  'mshi-nishan': 'mchi-nichan',
  // question words
  'wa9tach': 'waqtach',
  // collocations
  'c|2|d7k|3la': 'c|2|de7k|3la',
  'c|3|d7k|m3a': 'c|3|de7k|m3a',
  'c|8|khaf|men': 'c|8|khaf|mn',
  'c|9|thlla|f': 'c|9|thla|f',
  'c|21|shark|f': 'c|21|chark|f',
  'c|30|tleb|men': 'c|30|tleb|mn',
  // a doubled ch is written once
  '7echchem': '7echem',
  '7echchumi': '7echumi',
  'fechchech': 'fechech',
  'ghechch': 'ghech',
  'mechch': 'mech',
  'nechchef': 'nechef',
  'nechchet': 'nechet',
  'qechcheb': 'qecheb',
  'qechcher': 'qecher',
  'rechch': 'rech',
  'rechche7': 'reche7',
  't3echcha': 't3echa',
  'tmechcha': 'tmecha',
  'tqechcher': 'tqecher',
};

// Saved weights are keyed by drill keys that embed ids ('mine|khu|0', 'shaf|pres|1'); stars hold bare ids.
function renameKey(k) {
  return RENAMED[k] ?? k.split('|').map(s => RENAMED[s] ?? s).join('|');
}

function migrate(p) {
  if (Array.isArray(p.stars)) p.stars = [...new Set(p.stars.map(id => RENAMED[id] ?? id))];
  if (p.weights && typeof p.weights === 'object') {
    const w = {};
    for (const k of Object.keys(p.weights)) { const n = renameKey(k); if (!(n in p.weights) || n === k) w[n] = p.weights[k]; }
    p.weights = w;
  }
  // Per-word results (wordstats.js) are keyed by dictionary link: 'verbs/chaf'.
  if (p.words && typeof p.words === 'object') {
    for (const k of Object.keys(p.words)) {
      const i = k.indexOf('/'), id = RENAMED[k.slice(i + 1)];
      if (id) { p.words[k.slice(0, i + 1) + id] ??= p.words[k]; delete p.words[k]; }
    }
  }
  // The Adjectives page keeps a weight per adjective as 'a' + id.
  if (p.traits && typeof p.traits === 'object') {
    for (const k of Object.keys(p.traits)) {
      const id = k[0] === 'a' && RENAMED[k.slice(1)];
      if (id) { p.traits['a' + id] ??= p.traits[k]; delete p.traits[k]; }
    }
  }
}

export function load(name, defaults) {
  const key = 'darija:' + name;
  const data = structuredClone(defaults);
  const read = () => {
    const p = JSON.parse(localStorage.getItem(key));
    if (p && typeof p === 'object') migrate(p);
    return p;
  };
  try { Object.assign(data, read()); } catch (e) { /* private mode or blocked storage: start fresh */ }
  let stored = true;
  data.save = () => {
    try { localStorage.setItem(key, JSON.stringify(data)); stored = true; } catch (e) { stored = false; }
  };
  // Take in what another tab or page has saved (or reset) since. Call it before changing a record that others also write.
  data.reload = () => {
    if (!stored) return; // storage is blocked or full: what is in memory is all there is
    try {
      const p = read();
      for (const k of Object.keys(data)) if (typeof data[k] !== 'function') delete data[k];
      Object.assign(data, structuredClone(defaults), p);
    } catch (e) { /* keep what is in memory */ }
  };
  return data;
}

// Answers per day and drill, shared by every drill: { days: { '2026-11-29': { verbs: [right, total] } } }.
export const history = load('history', { days: {} });
export function today(d = new Date()) {
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}

// Display preference shared by all pages.
export const prefs = load('prefs', { script: 'both', mode: 'choose', roundSize: '0', stars: [] });

export function esc(s) {
  return String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
}

export function disp(lat, ar, script = prefs.script) {
  const L = '<span class="lat">' + esc(lat) + '</span>';
  const A = '<span class="ar" lang="ar" dir="rtl">' + esc(ar) + '</span>';
  return script === 'latin' ? L : script === 'arabic' ? A : L + A;
}
export function both(lat, ar) { return disp(lat, ar, 'both'); }

// Answer matching ignores schwa (e), doubled letters (chch too), hyphens, apostrophes and spaces,
// and accepts the book's letters (š x ġ ع н) alongside arabizi.
export function norm(s) {
  return String(s).toLowerCase().normalize('NFC')
    .replace(/š/g, 'sh').replace(/x/g, 'kh').replace(/ġ/g, 'gh').replace(/[нḥ]/g, '7')
    .replace(/ع(?=[a-z])/g, '3').replace(/(?<=[a-z0-9])ع/g, '3')
    .normalize('NFD').replace(/[̀-ًͯ-ٰٟ]/g, '')
    .replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ا').replace(/ڭ|گ/g, 'ك')
    .replace(/ch/g, 'sh').replace(/(sh)+/g, 'sh').replace(/ou/g, 'u').replace(/9/g, 'q')
    .replace(/e/g, '')
    .replace(/[^a-z0-9؀-ۿ]/g, '')
    .replace(/(.)\1+/g, '$1');
}

export function shuffle(a) {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

const cache = {};
export function getJSON(path) {
  cache[path] ||= fetch(path).then(r => {
    if (!r.ok) throw new Error(path + ': ' + r.status);
    return r.json();
  });
  return cache[path];
}

const PAGES = [
  ['mix.html', 'Mixed'],
  ['verbs.html', 'Verbs'],
  ['match.html', 'Match'],
  ['blank.html', 'Fill in'],
  ['nouns.html', 'Nouns'],
  ['adjectives.html', 'Adjectives'],
  ['prepositions.html', 'Prepositions'],
  ['numbers.html', 'Numbers'],
  ['words.html', 'Time &amp; place'],
  ['questions.html', 'Questions'],
  ['order.html', 'Word order'],
  ['sentences.html', 'Sentences'],
  ['dictionary.html', 'Dictionary'],
  ['rules.html', 'Rules'],
  ['progress.html', 'Progress'],
];
const LOGO = '<svg width="34" height="34" viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="22" height="22"/><rect x="9" y="9" width="22" height="22" transform="rotate(45 20 20)"/><circle cx="20" cy="20" r="3.2" fill="currentColor" stroke="none"/></svg>';

export function header() {
  const here = location.pathname.split('/').pop() || 'index.html';
  const el = $('top');
  if (el.firstChild) return; // the mixed round loads several drills on one page
  el.className = 'top';
  el.innerHTML = '<a class="brand" href="./">' + LOGO + '<h1>Darija Drills</h1></a>';
  if (here === 'index.html') return;
  el.insertAdjacentHTML('beforeend', '<nav class="tabs" aria-label="Pages">'
    + PAGES.map(([href, name]) => '<a href="' + href + '"' + (href === here ? ' aria-current="page"' : '') + '>' + name + '</a>').join('')
    + '</nav>');
  const cur = el.querySelector('nav.tabs a[aria-current="page"]');
  if (cur && cur.offsetLeft > 0) {
    const nav = el.querySelector('nav.tabs');
    nav.scrollLeft = cur.offsetLeft - nav.offsetLeft - (nav.clientWidth - cur.clientWidth) / 2;
  }
}

// Segmented buttons: <div class="seg" data-group="x"><button data-val="...">
export function bindSeg(root, state, onChange) {
  root.querySelectorAll('.seg[data-group]').forEach(g => {
    const k = g.dataset.group;
    const sync = () => g.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.val === state[k])));
    g.querySelectorAll('button').forEach(b => b.addEventListener('click', () => {
      state[k] = b.dataset.val;
      sync();
      onChange(k);
    }));
    sync();
  });
}

export function scriptSeg() {
  return '<div class="seg" role="group" aria-label="Script" data-group="script">'
    + '<button type="button" data-val="latin">Latin</button>'
    + '<button type="button" data-val="arabic">عربي</button>'
    + '<button type="button" data-val="both">Both</button></div>';
}

export function toggleStar(id) {
  const i = prefs.stars.indexOf(id);
  if (i >= 0) prefs.stars.splice(i, 1); else prefs.stars.push(id);
  prefs.save();
  return i < 0;
}

// Offline support. Ask the browser not to evict progress; iOS may still refuse.
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
try { navigator.storage?.persist?.(); } catch (e) { /* ignore */ }

export function exportProgress() {
  const out = {};
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k.startsWith('darija:')) out[k] = localStorage.getItem(k);
    }
  } catch (e) { /* blocked storage: export nothing */ }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify(out)], { type: 'application/json' }));
  a.download = 'darija-progress.json';
  a.click();
  URL.revokeObjectURL(a.href);
}

export async function importProgress(file) {
  const data = JSON.parse(await file.text());
  for (const [k, v] of Object.entries(data)) if (k.startsWith('darija:')) localStorage.setItem(k, v);
}

// Minimal markdown for the home page text: paragraphs, "- " lists, "### " headings, **bold**, *italic*, `code`, [links](url).
export function md(src) {
  const inline = s => esc(s)
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>')
    .replace(/\*([^*]+)\*/g, '<i>$1</i>')
    .replace(/\[([^\]]+)\]\(((?:https?:\/\/|[\w./#-])[^)\s]*)\)/g, '<a href="$2">$1</a>');
  return src.trim().split(/\n\s*\n/).map(block => {
    const lines = block.split('\n');
    if (lines.every(l => /^\s*[-*] /.test(l))) return '<ul>' + lines.map(l => '<li>' + inline(l.replace(/^\s*[-*] /, '')) + '</li>').join('') + '</ul>';
    if (/^###? /.test(block)) return '<h3>' + inline(block.replace(/^###? /, '')) + '</h3>';
    return '<p>' + inline(lines.join(' ')) + '</p>';
  }).join('');
}

// Shared by the round summary and saved rounds on Progress.
export function duration(ms) {
  const tenths = Math.round(ms / 100);
  if (tenths === 0) return '<0.1s';
  if (tenths < 600) return (tenths / 10).toFixed(1) + 's';
  return Math.floor(tenths / 600) + 'm ' + ((tenths % 600) / 10).toFixed(1) + 's';
}

// Older reviews only saved the previous time, so leave their results unclassified.
function reviewResults(rows) {
  const missed = rows.filter(r => r.previousGood === false);
  const correct = rows.filter(r => r.previousGood === true && r.previous != null);
  const results = [];
  if (missed.length) results.push(['Mistakes corrected', missed.filter(r => r.good).length, missed.length]);
  if (correct.length) {
    // Compare at the precision shown in the table.
    const faster = correct.filter(r => r.good && Math.round(r.ms / 100) < Math.round(r.previous / 100));
    results.push(['Faster and still correct', faster.length, correct.length]);
  }
  if (!results.length) return '';
  return '<dl class="review-results">' + results.map(([label, count, total]) =>
    '<div><dt>' + label + '</dt><dd>' + count + ' of ' + total + '</dd></div>'
  ).join('') + '</dl>';
}

export function timingTable(rows) {
  const longest = Math.max(1, ...rows.map(r => r.ms));
  return reviewResults(rows) + '<ol class="times" aria-label="Answer times">' + rows.map((r, i) =>
    '<li class="' + (r.good ? 'hit-time' : 'miss-time') + '">'
    + '<span class="ordinal">' + (i + 1) + '</span><span class="timed-prompt" dir="auto">' + esc(r.prompt) + '</span>'
    + '<span class="elapsed"><span role="img" aria-label="' + (r.good ? 'Correct' : 'Incorrect') + '">' + (r.good ? '✓' : '×') + '</span> ' + esc(duration(r.ms)) + '</span>'
    + (r.previous == null ? '' : '<small class="prior">Previous attempt · '
      + (r.previousGood == null ? '' : r.previousGood ? 'Correct · ' : 'Incorrect · ') + esc(duration(r.previous)) + '</small>')
    + '<span class="track" aria-hidden="true"><i style="width:' + Math.max(1, 100 * r.ms / longest) + '%"></i></span></li>'
  ).join('') + '</ol>';
}
