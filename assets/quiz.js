// A drill card: prompt, choose-or-type answer, feedback, and a table after answering.
// Missed items get heavier and come back more often; weights are saved per drill.
// A drill can pass traits(item) (e.g. pronoun, tense, verb type): then misses weigh the traits (weight = sqrt of their product), not the item.
import { $, prefs, disp, norm, shuffle, load, bindSeg, scriptSeg, esc, history, today, duration, timingTable } from './common.js';
import { record, forget, tally, setProgress, setList, loadNames } from './wordstats.js';

const STATS = '<div class="stats" aria-live="polite"><span>Today <b data-s="right">0</b>/<b data-s="total">0</b></span><span>Streak <b data-s="streak">0</b></span><span>Best <b data-s="best">0</b></span><span>Weak <b data-s="weak">0</b></span><span>All time <b data-s="all">0</b> · <b data-s="acc">–</b></span><span data-s="pool"></span><a class="statlink" href="progress.html">Progress</a></div>';
// Average score and coverage of the words in the current set (this drill only); opens to the list of words.
const SETBOX = '<details class="more setbox" data-q="set" hidden><summary><span class="settext" data-q="settext"></span><span class="setbar" aria-hidden="true"><i class="solid"></i><i class="shaky"></i></span></summary>'
  + '<p class="note">Average score of the words you have practiced in this drill, each word counting the same; the list starts with the weakest. Green: right at least 80% of the time. Orange: less. Gray: not practiced yet.</p><div class="setlist" data-q="setlist"></div></details>';
const MISSES = 30; // recent misses kept per drill for the Progress page
// Missed items can outweigh the words that have not come up yet, so with this chance the next item is one with a word
// that is new in this drill, until the whole set has come up.
const FRESH = 0.5;

// Every answer is also counted in the shared history (common.js): per day and per drill, so "Today" survives a reload
// and the Progress page can chart it. saved.all is this drill's all-time [right, total]; saved.misses its latest misses.
// retry (0-1): in a big pool a missed item's extra weight is lost among thousands, so with this chance the next item
// is drawn from the missed ones (weight > 1.5) directly.
// words(item) lists the dictionary entries an item tests ('verbs/mcha'); each answer counts for them (wordstats.js),
// and the words of the whole pool are the set whose progress is shown.
// Darija spelling rules collapse repeated characters. Keep English, times and digits separate.
// Spacing and punctuation inside English words do not matter (it's, T-shirt), but "1 1", "-5" and "1/2" keep theirs.
function englishKey(text) {
  return text.normalize('NFKC').toLowerCase().trim()
    .replace(/[٠-٩]/g, d => String(d.charCodeAt(0) - 0x660))
    .replace(/⁄/g, '/').replace(/\s+/g, ' ')
    .replace(/(\d),(?=\d{3}(?!\d))/g, '$1') // 1,000
    .replace(/['‘’ʼ`"()!?]|[-‐‑–](?!\d)/g, '')
    .replace(/(?<!\d)[ .,]|[ .,](?!\d)/g, '');
}

export function matchesTyped(view, attempt) {
  const answers = [view.answer.lat, view.answer.ar, ...(view.accept || [])].filter(Boolean);
  if (!view.plain) {
    const key = norm(attempt);
    return !!key && answers.some(a => norm(a) === key);
  }
  const key = englishKey(attempt);
  if (!key) return false;
  return answers.some(a => {
    if (englishKey(a) === key) return true;
    // A slash with spaces separates glosses. Keep fractions like 1/2 intact.
    return a.split(' / ').some(part => {
      const bare = part.replace(/\s*\([^)]*\)/g, '');
      return [part, bare].some(s => englishKey(s) === key);
    });
  });
}

// One drill's saved state. The mixed round opens the record of every drill it draws from.
export const openRecord = name => load(name, { weights: {}, traits: {}, best: 0, all: [0, 0], misses: [] });
const w1 = (m, k) => (typeof m[k] === 'number' ? m[k] : 1);
// Here d is a drill: { name, saved, words, traits, retry }.
const weigh = (d, c) => (d.traits ? Math.sqrt(d.traits(c).reduce((a, t) => a * w1(d.saved.traits, t), 1)) : w1(d.saved.weights, c.key));

// Items with a word that has not come up in this drill. Where no item stands for a dictionary word (idioms), the items themselves.
function unseen(d, cs) {
  if (cs.some(c => d.words(c).length)) return cs.filter(c => d.words(c).some(w => !tally(w, d.name)[1]));
  return d.traits ? [] : cs.filter(c => !(c.key in d.saved.weights));
}

export function weighted(xs, weight) {
  const ws = xs.map(weight);
  let r = Math.random() * ws.reduce((a, b) => a + b, 0);
  return xs[ws.findIndex(w => (r -= w) <= 0)] ?? xs.at(-1);
}

// The next item from cs: a missed one, a new one, or any by weight.
export function pickFrom(d, cs) {
  const missed = Math.random() < (d.retry || 0) ? cs.filter(c => weigh(d, c) > 1.5) : [];
  if (missed.length) cs = missed;
  else if (Math.random() < FRESH) { const fresh = unseen(d, cs); if (fresh.length) cs = fresh; }
  return weighted(cs, c => weigh(d, c));
}

// Only one drill runs on a page. Module switches replace the active clock.
let clockListeners;
// A mixed round passes build(size) instead of pool: it returns the round's items, { key, from, of }, where from is the drill
// an item belongs to and of is that drill's own item. Answers then count for that drill, and the round for this one.
// size holds the round length (roundSize) and sizes lists the lengths offered.
export function quiz(root, { name, pool, render, describe, words = () => [], onSettings, traits, modes, remember, revisit, retry = 0, build, size = prefs, sizes = ['5', '10', '25', '0'] }) {
  const saved = openRecord(name);
  const self = { name, saved, render, words, traits, remember, retry };
  const drill = () => item.from || self;
  const own = () => item.of || item;
  const sess = { streak: 0 };
  const day = () => {
    const d = history.days[today()] || {};
    return build ? Object.values(d).reduce(([r, t], [a, b]) => [r + a, t + b], [0, 0]) : d[name] || [0, 0];
  };
  let attempt = '';
  let item = null, view = null, answered = false, ok = false, lastKey = '', tab = null;

  // Resetting a mixed round leaves the progress of the drills it drew from.
  const RESET = build ? 'Reset mixed round results' : 'Reset progress for this drill';
  const settingsBox = $('answerSettings');
  settingsBox.innerHTML = '<div class="settings"><div data-q="style" style="display:contents"><div class="seg" role="group" aria-label="Answer style" data-group="mode"><button type="button" data-val="choose">' + (modes?.[0] || 'Choose') + '</button><button type="button" data-val="type">' + (modes?.[1] || 'Type') + '</button></div>'
    + scriptSeg()
    + '</div><div data-q="size"><p class="lbl">Questions per round</p><div class="seg" role="group" aria-label="Questions per round" data-group="roundSize">'
    + sizes.map(n => '<button type="button" data-val="' + n + '">' + (n === '0' ? 'Endless' : n) + '</button>').join('')
    + '</div></div><p class="note">Changing the set or round length starts a new round. Answer times exclude time in Settings and in background tabs.</p></div>';
  root.innerHTML = STATS + SETBOX
    + '<section class="card" aria-live="polite">'
    + '<div class="round" data-q="round" hidden><span data-q="step"></span><progress data-q="meter" aria-label="Questions answered"></progress></div>'
    + '<div class="finish" data-q="finish" hidden><h2 data-q="score" tabindex="-1"></h2><p data-q="summary"></p>'
    + '<label class="include-slow" data-q="include" hidden><input type="checkbox" data-q="slow"><span data-q="includeLabel"></span></label>'
    + '<button class="btn" type="button" data-q="retry"></button><button class="btn" type="button" data-q="again">Start another round</button>'
    + '<section class="breakdown"><h3>Answer times</h3><div data-q="pace"></div><div data-q="times"></div></section></div>'
    + '<p class="note" data-q="empty" hidden>Nothing in this set yet. Pick at least one group above.</p><div data-q="main" style="display:contents">'
    + '<div class="chips"><span class="chip" data-q="chip"></span><span class="gloss" data-q="gloss"></span></div>'
    + '<div class="word" tabindex="-1" data-q="word"></div><p class="ask" tabindex="-1" data-q="ask"></p>'
    + '<div class="opts" data-q="opts"></div>'
    + '<form class="type" data-q="form" autocomplete="off" hidden><label for="response" data-q="typelbl">Type it in arabizi or Arabic script</label>'
    + '<input type="text" id="response" dir="auto" data-q="answer" inputmode="text" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="done">'
    + '<button class="btn" type="submit" data-q="check">Check</button></form>'
    + '<div class="fb" data-q="fb" hidden></div>'
    + '<button class="btn" type="button" data-q="next" hidden>Next →</button><div data-q="after" hidden></div></div></section>';
  $('progressHelp').innerHTML = '<div class="foot"><p class="note">Missed answers come back more often. Progress is saved in this browser only. Typed Darija answers ignore schwa (e), doubled letters and spaces, and accept the book letters š x ġ ع н.</p>'
    + '<button class="btn ghost" type="button" data-q="reset">' + RESET + '</button></div>';

  const q = k => root.querySelector('[data-q="' + k + '"]');
  const s = k => root.querySelector('[data-s="' + k + '"]');
  // view.plain: lat is a plain English string, shown as is in every script setting.
  const show = (lat, ar) => (view.plain ? '<span class="lat">' + esc(lat) + '</span>' : disp(lat, ar));
  // With traits, "Weak" counts weak traits (pronouns, tenses, verb types) in the set, not items.
  const weight = c => weigh(self, c);
  for (const el of [s('weak').parentElement, s('all').parentElement, s('pool')]) el.hidden = !!build;

  // A trait is weak when it is high and clearly above the rest of its kind (the first letter of its name),
  // so a weak pronoun that drags every tense up with it does not flag all the tenses too.
  function weakTraits(p) {
    const byKind = {};
    for (const t of new Set(p.flatMap(traits))) (byKind[t[0]] = byKind[t[0]] || []).push(w1(saved.traits, t));
    return Object.values(byKind).reduce((n, ws) => {
      const mean = ws.reduce((a, b) => a + b, 0) / ws.length;
      return n + ws.filter(w => w > 1.5 && w > 1.5 * mean).length;
    }, 0);
  }

  function stats() {
    const [r, t] = day();
    s('right').textContent = r;
    s('total').textContent = t;
    s('all').textContent = saved.all[1].toLocaleString();
    s('acc').textContent = saved.all[1] ? Math.round(100 * saved.all[0] / saved.all[1]) + '%' : '–';
    s('streak').textContent = sess.streak;
    s('best').textContent = saved.best;
    if (build) return; // no single set to sum up
    const p = pool();
    s('weak').textContent = traits
      ? weakTraits(p)
      : p.filter(c => weight(c) > 1.5).length;
    s('pool').textContent = p.length.toLocaleString() + ' questions in this set';
    showSet(p);
  }

  let setOf = null, setWords = []; // the pool the words were last gathered from: drills keep the same array until a filter changes
  function showSet(p) {
    if (p !== setOf) { setOf = p; setWords = [...new Set(p.flatMap(words))]; }
    q('set').hidden = !setWords.length;
    if (!setWords.length) return;
    const g = setProgress(name, setWords);
    q('settext').innerHTML = 'This set: ' + (g.seen ? '<b>' + g.average + '%</b> average · ' : '') + '<b>' + g.seen + '</b> of ' + g.total + ' practiced';
    root.querySelector('.setbar .solid').style.width = (100 * g.solid) / g.total + '%';
    root.querySelector('.setbar .shaky').style.width = (100 * (g.seen - g.solid)) / g.total + '%';
    if (q('set').open) q('setlist').innerHTML = setList(name, setWords);
  }
  q('set').addEventListener('toggle', async () => {
    if (!q('set').open) return;
    await loadNames();
    q('setlist').innerHTML = setList(name, setWords);
  });

  // Rounds are local to the current set. Every answer still goes through grade().
  let limit, review, queue, completed, right;
  const misses = new Map();
  const seen = new Set();
  const slowest = new Map();

  const times = [];
  const clock = { ms: 0, since: null };
  // Runs while Settings is open. It counts only if the question is answered without closing Settings,
  // and then from the last change made there.
  const aside = { ms: 0, since: null };
  const resetClock = c => { c.ms = 0; c.since = null; };
  function runClock(c, on) {
    if (on && c.since === null) c.since = performance.now();
    if (!on && c.since !== null) { c.ms += performance.now() - c.since; c.since = null; }
  }
  function syncClock() {
    const waiting = limit && item && !answered && q('finish').hidden && !document.hidden;
    const open = $('setup').open;
    runClock(clock, waiting && !open);
    runClock(aside, waiting && open);
    if (!open) resetClock(aside);
  }
  clockListeners?.abort();
  clockListeners = new AbortController();
  const { signal } = clockListeners;
  document.addEventListener('visibilitychange', syncClock, { signal });
  $('setup').addEventListener('toggle', syncClock, { signal });
  for (const type of ['click', 'input', 'change']) {
    $('setup').addEventListener(type, () => { resetClock(aside); syncClock(); }, { signal });
  }

  const answerStyle = () => prefs.mode + '/' + prefs.script;

  function recordTime(good) {
    syncClock(); // All answer paths set answered before grading.
    const word = q('word').querySelector('.lat')?.textContent || q('word').textContent;
    const prompt = [word, view.ask.lat || view.ask.en].filter(Boolean);
    if (drill().name === 'verbs') prompt.push(q('chip').firstChild.textContent);
    const row = { prompt: [...new Set(prompt)].join(' · '), ms: Math.round(clock.ms + aside.ms), good };
    const previous = review?.[completed];
    if (previous) {
      // Changing input mode or script makes the times hard to compare.
      if (previous.style === answerStyle()) row.previous = previous.ms;
      row.previousGood = previous.good;
    }
    times.push(row);
    // Keep the question itself in memory only. A miss takes priority if a small set repeats.
    const entry = { item, ms: row.ms, style: answerStyle(), good };
    if (!good) {
      misses.set(item.key, entry);
      slowest.delete(item.key);
    } else if (!review && !misses.has(item.key) && row.ms > (slowest.get(item.key)?.ms ?? -1)) {
      slowest.set(item.key, entry);
    }
    if (times.length === limit) {
      const round = { at: Date.now(), review: !!review, times: times.slice() };
      saved.rounds = [round, ...(saved.rounds || [])].slice(0, 5);
    }
  }

  function startRound(retries = null) {
    times.length = 0;
    review = retries;
    queue = review ? review.map(r => r.item) : build?.(Number(size.roundSize));
    limit = queue ? queue.length : Number(size.roundSize);
    completed = right = 0;
    misses.clear();
    slowest.clear();
    seen.clear();
    q('finish').hidden = true;
    updateRevisit();
    next();
  }

  // Offer a fresh session without interrupting an unfinished finite round.
  function updateRevisit() {
    if (!revisit) return;
    const entries = revisit.read(saved);
    const button = revisit.button;
    button.hidden = !entries.length || (q('finish').hidden && limit > 0 && (review !== null || completed > 0));
    button.textContent = 'Review saved mistakes (' + entries.length + ')'
      + (entries.length > 5 ? ' · Start with 5' : '');
  }
  if (revisit) revisit.button.onclick = () => {
    const entries = revisit.read(saved).slice(0, 5);
    if (!entries.length) return;
    $('setup').open = false;
    startRound(entries);
    focusQuestion();
  };

  function updateRound() {
    q('round').hidden = !limit || !item;
    if (!limit || !item) return;
    q('step').textContent = (review ? 'Review ' : 'Question ') + (completed + (answered ? 0 : 1)) + ' of ' + limit + (item.from ? ' · ' + item.from.label.split(' · ')[0] : '');
    q('meter').max = limit;
    q('meter').value = completed;
  }

  function finishRound() {
    answered = false;
    q('main').hidden = true;
    q('round').hidden = true;
    q('finish').hidden = false;
    q('score').textContent = (review ? 'Review' : 'Round') + ' complete';
    q('summary').textContent = right + ' of ' + limit + ' correct · ' + Math.round(100 * right / limit) + '%';
    const total = times.reduce((sum, r) => sum + r.ms, 0);
    q('pace').textContent = duration(total) + ' total · ' + duration(total / limit) + ' average';
    q('times').innerHTML = timingTable(times);
    const slow = [...slowest.values()].sort((a, b) => b.ms - a.ms).slice(0, 3);
    const count = slow.length;
    const label = count === 1 ? '1 slow correct answer' : 'the ' + count + ' slowest correct answers';
    q('include').hidden = !count || !misses.size;
    q('includeLabel').textContent = 'Include ' + label;
    q('slow').checked = false;
    const updateRetry = () => {
      const extra = q('slow').checked ? count : 0;
      q('retry').textContent = !misses.size ? 'Retry ' + label
        : extra ? 'Review ' + (misses.size + extra) + ' questions'
        : 'Review ' + misses.size + (misses.size === 1 ? ' mistake' : ' mistakes');
    };
    q('slow').onchange = updateRetry;
    updateRetry();
    q('retry').hidden = !misses.size && !count;
    q('retry').onclick = () => {
      const extras = q('slow').checked || !misses.size ? slow : [];
      startRound([...misses.values(), ...extras]);
      focusQuestion();
    };
    q('again').classList.toggle('ghost', !q('retry').hidden);
    updateRevisit();
    q('score').focus();
  }
  q('again').onclick = () => { startRound(); focusQuestion(); };

  function focusQuestion() {
    if (!item || $('setup').open) return;
    const prompt = q('word').textContent.trim() ? q('word') : q('ask');
    const target = prefs.mode === 'type' ? q('answer') : prompt;
    target.focus({ preventScroll: true });
    target.scrollIntoView({ block: 'nearest' });
  }

  function pick() {
    if (queue) return queue[completed] || null;
    let cs = pool().filter(c => c.key !== lastKey);
    if (!cs.length) return pool()[0] || null;
    if (limit) {
      const remaining = cs.filter(c => !seen.has(c.key));
      if (remaining.length) cs = remaining;
      else seen.clear();
    }
    return pickFrom(self, cs);
  }

  function updateSelection() {
    const labels = describe().filter(Boolean);
    labels.push(prefs.mode === 'type' ? 'Type' : modes?.[0] || 'Choose');
    labels.push({ latin: 'Latin', arabic: 'عربي', both: 'Both scripts' }[prefs.script]);
    $('selection').textContent = labels.join(' · ');
  }

  function draw() {
    updateSelection();
    q('main').hidden = !item;
    q('empty').hidden = !!item;
    $('done').disabled = !item;
    $('done').textContent = item ? 'Done' : 'No matches. Adjust your filters';
    if (!item) {
      $('setup').open = true;
      stats();
      return;
    }
    view = drill().render(own());
    q('ask').hidden = !view.ask.lat && !view.ask.en && !view.ask.ar;
    q('chip').innerHTML = view.chip || '';
    q('chip').className = 'chip' + (view.chipCls ? ' ' + view.chipCls : '');
    q('gloss').textContent = view.gloss || '';
    q('word').className = 'word' + (view.small ? ' small' : '') + (view.sentence ? ' sentence' : '');
    q('word').innerHTML = view.wordHtml ?? (view.word ? disp(view.word.lat, view.word.ar) : '');
    const who = !view.ask.ar || prefs.script === 'latin' ? view.ask.lat : prefs.script === 'arabic' ? view.ask.ar : view.ask.lat + (view.ask.stack ? '\n' : ' · ') + view.ask.ar;
    q('ask').className = 'ask' + (view.ask.stack ? ' stack' : '');
    q('ask').innerHTML = '<span class="who"></span>' + (view.ask.en ? '<span class="en">(' + esc(view.ask.en) + ')</span>' : '');
    const whoEl = q('ask').querySelector('.who');
    // Stacked asks put each script on its own line; the Arabic line is right-to-left so a blank stays at the start of the sentence.
    if (view.ask.stack) {
      const lines = [];
      if (!view.ask.ar || prefs.script !== 'arabic') lines.push(['', view.ask.lat]);
      if (view.ask.ar && prefs.script !== 'latin') lines.push([' dir="rtl" lang="ar"', view.ask.ar]);
      whoEl.innerHTML = lines.map(([a, x]) => '<div' + a + '>' + esc(x) + '</div>').join('');
    } else whoEl.textContent = who || '';
  }

  function next(forced) {
    // A script or answer style change redraws the same unanswered item.
    if (!forced) resetClock(clock);
    resetClock(aside);
    item = forced || pick();
    answered = false;
    tab = null;
    attempt = '';
    lastKey = item ? item.key : '';
    q('fb').hidden = true; q('after').hidden = true; q('next').hidden = true;
    draw();
    updateRound();
    if (!item) return;
    const opts = q('opts'), form = q('form');
    opts.innerHTML = '';
    if (view.tiles && prefs.mode === 'choose') {
      form.hidden = true; opts.hidden = false;
      buildTiles(opts);
    } else if (prefs.mode === 'choose') {
      form.hidden = true; opts.hidden = false;
      const seen = new Set([view.answer.lat]);
      const items = [{ ...view.answer, ok: true }];
      for (const d of view.options) { // render() orders these: likeliest mix-ups first
        if (items.length >= (view.max || 4)) break;
        if (seen.has(d.lat)) continue;
        seen.add(d.lat);
        items.push({ ...d, ok: false });
      }
      (view.keepOrder ? items.sort((a, b) => view.order.indexOf(a.lat) - view.order.indexOf(b.lat)) : shuffle(items)).forEach(it => {
        const b = document.createElement('button');
        b.type = 'button'; b.className = 'opt';
        b.innerHTML = show(it.lat, it.ar);
        b.dataset.ok = it.ok ? '1' : '0'; b.dataset.lat = it.lat; b.dataset.ar = it.ar;
        b.addEventListener('click', () => choose(b, it.ok));
        opts.appendChild(b);
      });
    } else {
      opts.hidden = true; form.hidden = false;
      const inp = q('answer');
      q('typelbl').textContent = view.typeLabel || (view.plain ? 'Type one English meaning' : 'Type it in arabizi or Arabic script');
      inp.inputMode = view.inputMode || 'text';
      inp.value = ''; inp.disabled = false; q('check').hidden = false;
    }
    stats();
    syncClock();
  }

  // Build mode: view.tiles (words, shuffled here) go from the bank to the answer line and back; view.answers holds
  // every accepted word sequence (each an array). view.tileDir 'rtl' for Arabic tiles.
  function buildTiles(box) {
    const dir = view.tileDir || 'ltr';
    box.innerHTML = '<div class="built" data-q="built" dir="' + dir + '" aria-label="Your sentence"><span class="hint">Tap the words in order</span></div>'
      + '<div class="bank" data-q="bank" dir="' + dir + '" aria-label="Words"></div>'
      + '<div class="buildbar"><button class="btn ghost" type="button" data-q="clear">Clear</button><button class="btn" type="button" data-q="build">Check</button></div>';
    const built = q('built'), bank = q('bank'), hint = built.querySelector('.hint');
    const lang = dir === 'rtl' ? ' lang="ar"' : '';
    const sync = () => { hint.hidden = built.querySelectorAll('.wtile').length > 0; q('build').disabled = !hint.hidden; };
    shuffle(view.tiles.map((w, i) => ({ w, i }))).forEach(({ w, i }) => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'wtile' + (dir === 'rtl' ? ' ar' : ''); b.dataset.i = i; b.dataset.w = w;
      b.innerHTML = '<span' + lang + '>' + esc(w) + '</span>';
      b.addEventListener('click', () => {
        if (answered) return;
        (b.parentElement === bank ? built : bank).appendChild(b);
        sync();
      });
      bank.appendChild(b);
    });
    q('clear').addEventListener('click', () => {
      if (answered) return;
      [...built.querySelectorAll('.wtile')].sort((a, b) => a.dataset.i - b.dataset.i).forEach(t => bank.appendChild(t));
      sync();
    });
    q('build').addEventListener('click', () => {
      if (answered) return;
      const got = [...built.querySelectorAll('.wtile')].map(t => t.dataset.w);
      if (!got.length) return;
      answered = true;
      const good = view.answers.some(a => a.length === got.length && a.every((w, i) => w === got[i]));
      const want = view.answers[0];
      built.querySelectorAll('.wtile').forEach((t, i) => t.classList.add(good || want[i] === t.dataset.w ? 'right' : 'wrong'));
      root.querySelectorAll('.wtile').forEach(t => { t.disabled = true; });
      q('build').hidden = true; q('clear').hidden = true; bank.hidden = !bank.children.length;
      grade(good); result(good);
    });
    sync();
  }

  function grade(good) {
    for (const x of new Set([drill().saved, saved, history])) x.reload();
    if (limit) {
      recordTime(good);
      completed++;
      seen.add(item.key);
      if (good) right++;
      updateRound();
    }
    const d = drill(), rec = d.saved, it = own(); // rec is saved, or in a mixed round the record of the item's drill
    d.remember?.(rec, it, good, times.at(-1)?.ms, answerStyle());
    updateRevisit();
    if (d.traits) {
      for (const t of d.traits(it)) { const w = w1(rec.traits, t); rec.traits[t] = good ? Math.max(0.3, w * 0.9) : Math.min(8, w + 1); }
    } else {
      const k = it.key, w = w1(rec.weights, k);
      rec.weights[k] = good ? Math.max(0.3, w * 0.6) : Math.min(12, w + 3);
    }
    if (good) { sess.streak++; if (sess.streak > saved.best) saved.best = sess.streak; }
    else sess.streak = 0;
    const now = Date.now();
    for (const x of new Set([rec, saved])) {
      x.all = [x.all[0] + (good ? 1 : 0), x.all[1] + 1];
      x.last = now;
    }
    if (item.from) { rec.page ||= d.page; rec.label ||= d.label; }
    saved.topic = describe().filter(Boolean).join(' · ');
    saved.page = location.pathname.split('/').pop() || 'index.html';
    // Pages with modules (Nouns, Prepositions...) name the drill after the module that is on.
    const mod = document.querySelector('.module[aria-pressed="true"] b');
    saved.label = document.title.split(' · ')[0] + (mod ? ' · ' + mod.textContent : '');
    if (!good) {
      const prompt = view.ask.en || view.ask.lat || view.word?.lat || (view.wordHtml || '').replace(/<[^>]+>/g, '');
      rec.misses = [{ q: prompt, lat: view.answer.lat, ar: view.answer.ar || '', t: now }, ...rec.misses].slice(0, MISSES);
    }
    const days = (history.days[today()] ||= {});
    const [r, t] = days[d.name] || [0, 0];
    days[d.name] = [r + (good ? 1 : 0), t + 1];
    rec.save(); saved.save(); history.save();
    record(d.name, d.words(it), good);
    stats();
  }

  function result(good, reveal = true) {
    ok = good;
    const fb = q('fb');
    fb.className = 'fb ' + (good ? 'good' : 'bad');
    const tip = !good && view.explain?.(attempt);
    const whyContent = tip ? esc(tip) : view.whyHtml || (view.why ? esc(view.why) : '');
    const time = times.at(-1);
    const before = time?.previous == null ? '' : ' · was ' + duration(time.previous);
    fb.innerHTML = '<div class="verdict"><strong>' + (good ? 'Correct' : 'Incorrect · Correct answer') + '</strong>'
      + (limit ? '<span data-q="duration">' + esc(duration(time.ms) + before) + '</span>' : '') + '</div>'
      + '<div class="ans">' + show(view.answer.lat, view.answer.ar) + '</div>'
      + (whyContent ? '<div class="why">' + whyContent + '</div>' : '');
    fb.hidden = false;
    // after(good) returns html, or tabs [{ label, html, open }] where open marks the default tab.
    const after = view.after ? view.after(good) : '';
    const box = q('after');
    if (Array.isArray(after)) {
      const cur = tab ?? Math.max(0, after.findIndex(t => t.open));
      box.innerHTML = '<div class="seg" role="group" aria-label="Show">' + after.map((t, i) =>
        '<button type="button" data-tab="' + i + '" aria-pressed="' + (i === cur) + '">' + esc(t.label) + '</button>').join('') + '</div>'
        + after.map((t, i) => '<div data-panel="' + i + '"' + (i === cur ? '' : ' hidden') + '>' + t.html + '</div>').join('');
      box.querySelectorAll('[data-tab]').forEach(b => b.addEventListener('click', () => {
        tab = Number(b.dataset.tab);
        box.querySelectorAll('[data-tab]').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
        box.querySelectorAll('[data-panel]').forEach(x => { x.hidden = x.dataset.panel !== b.dataset.tab; });
      }));
    } else box.innerHTML = after;
    box.hidden = !after.length;
    const nb = q('next');
    nb.hidden = false;
    nb.textContent = limit && completed === limit ? 'See results →' : 'Next →';
    if (reveal) {
      nb.focus({ preventScroll: true });
      if (nb.getBoundingClientRect().bottom > window.innerHeight - 12) {
        nb.scrollIntoView({ block: 'nearest' });
      }
    }
  }

  function choose(btn, good) {
    if (answered) return;
    answered = true;
    root.querySelectorAll('.opt').forEach(b => {
      b.disabled = true;
      if (b.dataset.ok === '1') b.classList.add('right');
    });
    attempt = btn.dataset.lat;
    if (!good) btn.classList.add('wrong');
    grade(good); result(good);
  }

  q('form').addEventListener('submit', e => {
    e.preventDefault();
    if (answered) return;
    attempt = q('answer').value.trim();
    if (!attempt) return;
    answered = true;
    const good = matchesTyped(view, attempt);
    q('answer').disabled = true; q('check').hidden = true;
    grade(good); result(good);
  });
  function advance() {
    if (!answered) return;
    if (limit && completed === limit) return finishRound();
    next();
    if (card.getBoundingClientRect().top < 0) card.scrollIntoView({ block: 'start' });
    focusQuestion();
  }
  q('next').onclick = advance;

  // Swipe left on the card to go to the next question once answered (touch screens).
  // Ignores mostly-vertical drags (scrolling) and swipes that start in a horizontally scrollable area, e.g. a wide table.
  let sw = null;
  const card = root.querySelector('.card');
  const hScroll = el => {
    for (; el && el !== card; el = el.parentElement) if (el.scrollWidth > el.clientWidth + 1 && /auto|scroll/.test(getComputedStyle(el).overflowX)) return true;
    return false;
  };
  card.addEventListener('touchstart', e => {
    const t = e.touches[0];
    sw = e.touches.length === 1 && answered && !hScroll(e.target) ? { x: t.clientX, y: t.clientY } : null;
  }, { passive: true });
  card.addEventListener('touchend', e => {
    if (!sw) return;
    const t = e.changedTouches[0], dx = t.clientX - sw.x, dy = t.clientY - sw.y;
    sw = null;
    if (answered && dx < -60 && Math.abs(dx) > 1.5 * Math.abs(dy)) advance();
  }, { passive: true });
  card.addEventListener('touchcancel', () => { sw = null; }, { passive: true });

  $('done').onclick = () => {
    $('setup').open = false;
    $('setup').querySelector('summary').focus();
  };
  bindSeg(settingsBox.querySelector('[data-q="size"]'), size, () => { size.save(); startRound(); });
  bindSeg(settingsBox.querySelector('[data-q="style"]'), prefs, k => {
    prefs.save();
    document.body.dataset.script = prefs.script;
    if (!q('finish').hidden) {
      updateSelection();
      return;
    }
    if (k === 'script' && item) {
      if (!answered) return next(item);
      draw();
      root.querySelectorAll('.opt').forEach(b => { b.innerHTML = show(b.dataset.lat, b.dataset.ar); });
      result(ok, false);
    } else if (answered) advance();
    else next(item);
    if (onSettings) onSettings(k);
  });
  document.body.dataset.script = prefs.script;

  let armed = null;
  $('progressHelp').querySelector('button').addEventListener('click', e => {
    const b = e.currentTarget;
    if (!armed) {
      b.textContent = build ? 'Tap again to erase mixed round results' : 'Tap again to erase this drill’s history';
      armed = setTimeout(() => { armed = null; b.textContent = RESET; }, 4000);
      return;
    }
    clearTimeout(armed); armed = null;
    b.textContent = RESET;
    history.reload();
    saved.weights = {}; saved.traits = {}; saved.best = 0; saved.all = [0, 0]; saved.misses = []; saved.rounds = []; sess.streak = 0;
    delete saved.savedMisses;
    for (const d of Object.values(history.days)) delete d[name];
    saved.save(); history.save(); forget(name); startRound();
  });

  return { next: startRound, weight };
}

// Table of forms shown after an answer.
export function formTable(title, labels, lat, ar, asked) {
  let h = '<div class="table"><h2>' + esc(title) + '</h2>';
  labels.forEach((p, i) => {
    h += '<div class="row' + (i === asked ? ' asked' : '') + '"><span class="p">' + esc(p) + '</span><span class="f">' + disp(lat[i], ar[i]) + '</span></div>';
  });
  return h + '</div>';
}
