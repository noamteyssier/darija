// Per-word results: how often each dictionary entry was answered right, in each exercise.
// Saved as darija:wordstats, { words: { 'verbs/mcha': { match: [right, total], verbs: [right, total] } } }.
// Words are keyed like the dictionary's links (dictionary.html#verbs/mcha), exercises by the name given to quiz().
import { load, esc } from './common.js';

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
  for (const w of words) {
    const [r, t] = tally(w, exercise);
    (saved.words[w] ||= {})[exercise] = [r + (good ? 1 : 0), t + 1];
  }
  if (words.length) saved.save();
}

// "Reset progress for this drill" also forgets its per-word results.
export function forget(exercise) {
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
