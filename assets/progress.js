// Progress: answers per day (the shared history from common.js) and each drill's all-time totals and recent misses.
import { savedNumbers } from './numbers-data.js';
import { header, load, history, today, disp, esc, prefs, bindSeg, duration, timingTable } from './common.js';

header();
const DAYS = 30;
const SKIP = new Set(['prefs', 'history']);

// Every saved drill: darija:<name> entries written by quiz.js (they have all = [right, total]).
const drills = [];
try {
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i);
    if (!k.startsWith('darija:')) continue;
    const name = k.slice(7);
    if (SKIP.has(name) || name.endsWith('-set')) continue;
    try {
      const d = JSON.parse(localStorage.getItem(k));
      if (d && Array.isArray(d.all) && d.all[1] > 0) drills.push({ name, ...d });
    } catch (e) { /* not ours */ }
  }
} catch (e) { /* blocked storage */ }

// Answers in a mixed round are already counted in the drill they came from.
const own = drills.filter(d => d.name !== 'mix');

const sum = rows => rows.reduce((a, [r, t]) => [a[0] + r, a[1] + t], [0, 0]);
const dayTotal = key => sum(Object.values(history.days[key] || {}));
const pct = ([r, t]) => (t ? Math.round((100 * r) / t) + '%' : '–');
const fmt = n => n.toLocaleString();
const shift = (n, from = new Date()) => { const d = new Date(from); d.setDate(d.getDate() - n); return d; };

// Days in a row with at least one answer, counting back from today (or from yesterday if today has none yet).
function streaks() {
  const keys = Object.keys(history.days).filter(k => dayTotal(k)[1] > 0).sort();
  let best = 0, run = 0, prev = null;
  for (const k of keys) {
    run = prev && today(shift(-1, new Date(prev + 'T12:00'))) === k ? run + 1 : 1;
    best = Math.max(best, run);
    prev = k;
  }
  let cur = 0;
  for (let i = dayTotal(today())[1] ? 0 : 1; dayTotal(today(shift(i)))[1] > 0; i++) cur++;
  return { cur, best };
}

const series = Array.from({ length: DAYS }, (_, i) => {
  const d = shift(DAYS - 1 - i), key = today(d);
  const [r, t] = dayTotal(key);
  return { d, key, r, t };
});
const all = sum(own.map(d => d.all));
const week = sum(series.slice(-7).map(x => [x.r, x.t]));
const now = dayTotal(today());
const { cur, best } = streaks();

document.getElementById('kpis').innerHTML = [
  ['Today', fmt(now[1]), now[1] ? pct(now) + ' right' : 'nothing yet'],
  ['Day streak', fmt(cur), 'best ' + fmt(best) + (best === 1 ? ' day' : ' days')],
  ['Last 7 days', fmt(week[1]), week[1] ? pct(week) + ' right' : '–'],
  ['All time', fmt(all[1]), all[1] ? pct(all) + ' right' : '–'],
].map(([k, v, sub]) => '<div class="kpi"><span class="k">' + k + '</span><b>' + v + '</b><span class="sub">' + esc(sub) + '</span></div>').join('');

const box = document.getElementById('chart');
// Column chart: answers per day. One series, so no legend; the heading names it.
function chart() {
  // Drawn at the box's real width so the axis text stays 11px on a phone.
  const W = Math.max(280, Math.round(box.clientWidth)), H = 190, L = 34, B = 22, T = 10, slot = (W - L) / DAYS, bw = Math.min(24, slot - 2);
  const max = Math.max(...series.map(x => x.t));
  const step = [1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500, 1000].find(s => s * 4 >= max) || Math.ceil(max / 4);
  const top = Math.max(step, Math.ceil(max / step) * step);
  const y = v => T + (H - T - B) * (1 - v / top);
  let g = '';
  for (let v = 0; v <= top; v += step) {
    g += '<line x1="' + L + '" x2="' + W + '" y1="' + y(v) + '" y2="' + y(v) + '" class="grid"/>'
      + '<text x="' + (L - 6) + '" y="' + (y(v) + 4) + '" class="tick" text-anchor="end">' + fmt(v) + '</text>';
  }
  let bars = '', hits = '';
  series.forEach((x, i) => {
    const cx = L + slot * i + slot / 2, x0 = cx - bw / 2;
    if (x.t) {
      const yt = y(x.t), yb = y(0), r = Math.min(4, (yb - yt) / 2);
      bars += '<path class="bar" d="M' + x0 + ',' + yb + 'V' + (yt + r) + 'Q' + x0 + ',' + yt + ' ' + (x0 + r) + ',' + yt + 'H' + (x0 + bw - r)
        + 'Q' + (x0 + bw) + ',' + yt + ' ' + (x0 + bw) + ',' + (yt + r) + 'V' + yb + 'Z"/>';
    }
    if (i % (W < 420 ? 10 : 7) === (DAYS - 1) % (W < 420 ? 10 : 7)) {
      bars += '<text x="' + (i === DAYS - 1 ? W : cx) + '" y="' + (H - 6) + '" class="tick" text-anchor="' + (i === DAYS - 1 ? 'end' : 'middle') + '">' + x.d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) + '</text>';
    }
    hits += '<rect class="hit" data-i="' + i + '" x="' + (L + slot * i) + '" y="' + T + '" width="' + slot + '" height="' + (H - T - B) + '"/>';
  });
  return '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Answers per day, last ' + DAYS + ' days: ' + fmt(sum(series.map(x => [x.r, x.t]))[1]) + ' in all">'
    + g + bars + hits + '</svg><div class="tip" hidden></div>';
}
let tip;
function draw() {
  box.innerHTML = chart();
  tip = box.querySelector('.tip');
  box.querySelectorAll('.hit').forEach(h => {
    h.addEventListener('pointerenter', () => showTip(h));
    h.addEventListener('click', () => showTip(h));
  });
}
const showTip = el => {
  const x = series[el.dataset.i];
  box.querySelectorAll('.hit').forEach(h => h.classList.toggle('on', h === el));
  tip.innerHTML = '<b>' + x.d.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' }) + '</b><br>'
    + (x.t ? fmt(x.t) + ' answered · ' + pct([x.r, x.t]) + ' right' : 'No practice');
  tip.hidden = false;
  const b = box.getBoundingClientRect(), r = el.getBoundingClientRect();
  tip.style.left = Math.min(Math.max(0, r.left - b.left + r.width / 2 - tip.offsetWidth / 2), b.width - tip.offsetWidth) + 'px';
};
draw();
let lastW = box.clientWidth;
window.addEventListener('resize', () => { if (box.clientWidth !== lastW) { lastW = box.clientWidth; draw(); } });
box.addEventListener('pointerleave', () => { tip.hidden = true; box.querySelectorAll('.hit.on').forEach(h => h.classList.remove('on')); });
document.getElementById('dayTable').innerHTML = '<table><thead><tr><th>Day</th><th>Answered</th><th>Right</th></tr></thead><tbody>'
  + series.slice().reverse().filter(x => x.t).map(x => '<tr><td>' + x.d.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' }) + '</td><td>' + fmt(x.t) + '</td><td>' + pct([x.r, x.t]) + '</td></tr>').join('')
  + '</tbody></table>';

// Per drill, most recently practiced first.
const ago = t => {
  if (!t) return '–';
  const days = Math.round((new Date(today()) - new Date(today(new Date(t)))) / 864e5);
  return days === 0 ? 'today' : days === 1 ? 'yesterday' : days + ' days ago';
};
drills.sort((a, b) => (b.last || 0) - (a.last || 0));
const label = d => d.label || d.name;
document.getElementById('drills').innerHTML = own.length
  ? '<table><thead><tr><th>Drill</th><th>Today</th><th>All time</th><th>Right</th><th>Best streak</th><th>Last</th></tr></thead><tbody>'
    + own.map(d => {
      const t = history.days[today()]?.[d.name] || [0, 0];
      return '<tr><td><a href="' + esc(d.page || 'index.html') + '">' + esc(label(d)) + '</a></td><td>' + fmt(t[1]) + '</td><td>' + fmt(d.all[1]) + '</td><td>' + pct(d.all) + '</td><td>' + fmt(d.best || 0) + '</td><td>' + ago(d.last) + '</td></tr>';
    }).join('') + '</tbody></table>'
  : '<p class="note">No answers yet. Pick a drill on the <a href="./">home page</a>; every answer counts from then on.</p>';

const rounds = drills.flatMap(d => (d.rounds || []).map(round => ({ ...round, drill: label(d), key: d.name })))
  .sort((a, b) => b.at - a.at);
function roundDetails(r) {
  const total = r.times.reduce((sum, row) => sum + row.ms, 0);
  const date = new Date(r.at).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
  return '<details class="more"><summary>' + esc(r.drill) + (r.review ? ' · Review' : '')
    + '<small>' + esc(date) + ' · ' + r.times.filter(row => row.good).length + '/' + r.times.length
    + ' correct · ' + esc(duration(total / r.times.length)) + ' average</small></summary>'
    + timingTable(r.times) + '</details>';
}

const roundTimes = document.getElementById('roundTimes');
if (!rounds.length) {
  roundTimes.innerHTML = '<p class="note">Choose 5, 10 or 25 questions in a drill’s settings to record a round.</p>';
} else {
  const filters = document.getElementById('roundFilters');
  const drill = document.getElementById('roundDrill');
  const clear = document.getElementById('clearRounds');
  const state = { type: 'all' };
  for (const [key, name] of new Map(rounds.map(r => [r.key, r.drill]))) {
    drill.add(new Option(name, key));
  }
  function showRounds() {
    const matches = rounds.filter(r => (!drill.value || r.key === drill.value)
      && (state.type === 'all' || state.type === (r.review ? 'review' : 'round')));
    clear.hidden = !drill.value && state.type === 'all';
    roundTimes.innerHTML = matches.length ? matches.map(roundDetails).join('')
      : '<p class="note" role="status">No results match these filters. Try another drill or clear the filters.</p>';
  }
  bindSeg(filters, state, showRounds);
  drill.addEventListener('change', showRounds);
  clear.addEventListener('click', () => {
    drill.value = '';
    filters.querySelector('[data-val="all"]').click();
    drill.focus();
  });
  filters.hidden = false;
  showRounds();
}

// The saved queue can change while Progress is in the back/forward cache.
function refreshSavedNumbers() {
  const count = savedNumbers(load('numbers', {})).length;
  const link = document.getElementById('savedNumbers');
  link.hidden = !count;
  link.textContent = 'Review saved mistakes in Numbers (' + count + ')';
}
refreshSavedNumbers();
window.addEventListener('pageshow', e => { if (e.persisted) refreshSavedNumbers(); });
window.addEventListener('storage', e => {
  if (e.key === 'darija:numbers' || !e.key) refreshSavedNumbers();
});

// Recent misses across drills: what was asked and the right answer.
const misses = drills.flatMap(d => (d.misses || []).map(m => ({ ...m, d }))).sort((a, b) => b.t - a.t).slice(0, 15);
document.getElementById('misses').innerHTML = misses.length
  ? '<div class="table">' + misses.map(m => '<div class="row"><span class="p">' + esc(m.q || '–') + '<small>' + esc(label(m.d)) + ' · ' + ago(m.t) + '</small></span><span class="f">' + (m.ar ? disp(m.lat, m.ar) : '<span class="lat">' + esc(m.lat) + '</span>') + '</span></div>').join('') + '</div>'
  : '<p class="note">No misses yet.</p>';
document.body.dataset.script = prefs.script;
