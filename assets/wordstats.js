// Per-word results: how often each dictionary entry was answered right, in each exercise.
// Saved as darija:wordstats, { words: { 'verbs/mcha': { match: [right, total], verbs: [right, total] } } }.
// Words are keyed like the dictionary's links (dictionary.html#verbs/mcha), exercises by the name given to quiz().
import { load, esc, disp, getJSON } from './common.js';

const saved = load('wordstats', { words: {} });

// quiz() name -> [label, page], in the order they are listed.
export const EXERCISES = {
  match: ['Matching', 'match.html'],
  verbs: ['Conjugation', 'verbs.html'],
  blank: ['Fill in the blank', 'blank.html'],
  'nouns-mine': ['My book (endings)', 'nouns.html'],
  'nouns-dyal': ['The book of mine (dyal)', 'nouns.html'],
  'nouns-gender': ['Gender and agreement', 'nouns.html'],
  'nouns-plural': ['Plurals', 'nouns.html'],
  adjectives: ['Adjective agreement', 'adjectives.html'],
  'preps-where': ['Where is it?', 'prepositions.html'],
  'preps-endings': ['Pronoun endings', 'prepositions.html'],
  'preps-collocations': ['Verb collocations', 'prepositions.html'],
  numbers: ['Numbers', 'numbers.html'],
  'words-time': ['Time words', 'words.html'],
  'words-calendar': ['Week, month, year', 'words.html'],
  'words-direction': ['Directions', 'words.html'],
  'words-clock': ['Telling the time', 'words.html'],
  'words-weather': ['Seasons and weather', 'words.html'],
  'questions-meanings': ['Question words: meanings', 'questions.html'],
  'questions-blank': ['Question words: fill in', 'questions.html'],
  order: ['Word order', 'order.html'],
};

export const pct = ([r, t]) => (t ? Math.round((100 * r) / t) + '%' : '–');
export const tally = (word, exercise) => saved.words[word]?.[exercise] || [0, 0];

export function record(exercise, words, good) {
  saved.reload();
  for (const w of words) {
    const [r, t] = tally(w, exercise);
    (saved.words[w] ||= {})[exercise] = [r + (good ? 1 : 0), t + 1];
  }
  if (words.length) saved.save();
}

// "Reset progress for this drill" also forgets its per-word results.
export function forget(exercise) {
  saved.reload();
  for (const [w, by] of Object.entries(saved.words)) {
    delete by[exercise];
    if (!Object.keys(by).length) delete saved.words[w];
  }
  saved.save();
}

// The dictionary's "Your answers" table: one row per exercise the word came up in, and all of them together.
export function wordTable(word) {
  const by = saved.words[word] || {};
  const names = Object.keys(EXERCISES).filter(n => by[n]);
  if (!names.length) return '<p class="note">Your answers: this word has not come up in an exercise yet.</p>';
  const row = (label, a) => '<div class="row"><span class="p">' + label + '</span><span class="f score"><span><b>' + pct(a) + '</b> <small>' + a[0] + ' of ' + a[1] + '</small></span></span></div>';
  const all = names.reduce((s, n) => [s[0] + by[n][0], s[1] + by[n][1]], [0, 0]);
  return '<div class="table yours"><h2>Your answers</h2>'
    + names.map(n => row('<a href="' + EXERCISES[n][1] + '">' + esc(EXERCISES[n][0]) + '</a>', by[n])).join('')
    + (names.length > 1 ? row('All exercises', all) : '') + '</div>';
}

// Progress in a set of words, one exercise at a time. The average gives each practiced word the same weight,
// however often it came up; words that have not come up are counted apart, not as 0%.
export const SOLID = 0.8; // right at least this often: the green part of the bar
export function setProgress(exercise, words) {
  const scores = words.map(w => { const [r, t] = tally(w, exercise); return t ? r / t : null; });
  const seen = scores.filter(s => s !== null);
  return {
    total: words.length,
    seen: seen.length,
    solid: seen.filter(s => s >= SOLID).length,
    average: seen.length ? Math.round((100 * seen.reduce((a, b) => a + b, 0)) / seen.length) : null,
  };
}

// Spelling and English of the dictionary entries by key, for the list. Numbers and clock times are not in the data files.
let names = null;
export async function loadNames() {
  if (names) return;
  const [v, n, p, w, q] = await Promise.all(['verbs', 'nouns', 'prepositions', 'words', 'questions'].map(f => getJSON('data/' + f + '.json')));
  names = new Map([
    ...v.verbs.map(x => ['verbs/' + x.id, x]),
    ...n.nouns.map(x => ['nouns/' + x.id, x]),
    ...n.adjectives.map(x => ['adjs/' + x.id, { lat: x.lat[0], ar: x.ar[0], en: x.en }]),
    ...p.prepositions.map(x => ['preps/' + x.id, x]),
    ...w.words.map(x => ['words/' + x.id, x]),
    ...q.words.map(x => ['words/q-' + x.id, x]),
  ]);
}

// The words of a set in this exercise, weakest first, then those that have not come up.
const LIST = 100;
export function setList(exercise, words) {
  const rows = words.map(w => [w, tally(w, exercise)]);
  const seen = rows.filter(([, a]) => a[1]).sort(([, a], [, b]) => a[0] / a[1] - b[0] / b[1] || b[1] - a[1]);
  const all = [...seen, ...rows.filter(([, a]) => !a[1])];
  const name = w => {
    const x = names?.get(w), id = w.slice(w.indexOf('/') + 1);
    return x ? [disp(x.lat, x.ar), x.en] : [esc(id.replace(/^num-/, '').replace(/^clock-(\d+)$/, "$1 o'clock")), ''];
  };
  return '<div class="table yours">' + all.slice(0, LIST).map(([w, a]) => {
    const [label, en] = name(w);
    return '<div class="row"><span class="p"><a href="dictionary.html#' + encodeURI(w) + '">' + label + '</a>' + (en ? '<small>' + esc(en) + '</small>' : '') + '</span>'
      + '<span class="f score"><span>' + (a[1] ? '<b>' + pct(a) + '</b> <small>' + a[0] + ' of ' + a[1] + '</small>' : '<small>not yet</small>') + '</span></span></div>';
  }).join('') + '</div>' + (all.length > LIST ? '<p class="note">And ' + (all.length - LIST) + ' more.</p>' : '');
}
