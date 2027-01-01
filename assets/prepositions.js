import { $, header, load, esc, disp, getJSON, shuffle } from './common.js';
import { quiz, formTable } from './quiz.js';

export const PREP_PRONS = [
  { lat: 'ana', ar: 'أنا', en: 'me' },
  { lat: 'nta / nti', ar: 'نتا / نتي', en: 'you' },
  { lat: 'huwa', ar: 'هو', en: 'him' },
  { lat: 'hiya', ar: 'هي', en: 'her' },
  { lat: '7na', ar: 'حنا', en: 'us' },
  { lat: 'ntuma', ar: 'نتوما', en: 'you (pl.)' },
  { lat: 'huma', ar: 'هوما', en: 'them' },
];

header();
const st = load('prepositions-set', { module: 'where', prons: PREP_PRONS.map((_, i) => i) });
const [{ prepositions: PREPS, collocations: COLLOCS, idioms: IDIOMS }, { nouns: NOUNS }] = await Promise.all([getJSON('data/prepositions.json'), getJSON('data/nouns.json')]);
const PREP_MAP = Object.fromEntries(PREPS.map(p => [p.id, p]));
const NOUN = Object.fromEntries(NOUNS.map(n => [n.id, n]));

// "Where is it?": two nouns that make sense together, the preposition blanked out.
// f: the form after a feminine subject (l-mdrasa qriba mn d-dar). glue: Arabic writes the last letter onto the noun (فالكيس).
// data: the id in data/prepositions.json, for its note. opp: the likeliest mix-up, offered first.
const WHERE = {
  fuq: { lat: 'fuq', ar: 'فوق', en: 'above', opp: 'te7t' },
  '3la': { lat: '3la', ar: 'على', en: 'on', opp: 'te7t' },
  te7t: { lat: 'te7t', ar: 'تحت', en: 'under', opp: 'fuq' },
  f: { lat: 'f', ar: 'ف', en: 'in', glue: true, opp: 'berra' },
  dakhl: { lat: 'dakhl', ar: 'داخل', en: 'inside', data: 'dakhel', opp: 'berra' },
  berra: { lat: 'berra mn', ar: 'برا من', en: 'outside', alt: ['berra d'], opp: 'dakhl' },
  qdam: { lat: 'qdam', ar: 'قدام', en: 'in front of', data: 'qddam', opp: 'mura' },
  mura: { lat: 'mura', ar: 'مورا', en: 'behind', alt: ['wra', 'mur'], opp: 'qdam' },
  '7da': { lat: '7da', ar: 'حدا', en: 'next to', opp: 'b3id' },
  'b-jenb': { lat: 'b-jenb', ar: 'بجنب', en: 'beside', opp: 'b3id' },
  bin: { lat: 'bin', ar: 'بين', en: 'between', opp: 'west' },
  qrib: { lat: 'qrib mn', ar: 'قريب من', f: ['qriba mn', 'قريبة من'], en: 'near', data: 'qrib_men', opp: 'b3id' },
  b3id: { lat: 'b3id mn', ar: 'بعيد من', f: ['b3ida mn', 'بعيدة من'], en: 'far from', data: 'b3id_men', opp: 'qrib' },
  mqabl: { lat: 'mqabl m3a', ar: 'مقابل مع', en: 'opposite', data: 'mqabl_m3a', opp: '7da' },
  west: { lat: 'f west', ar: 'فوسط', en: 'in the middle of', opp: 'dayr', data: 'f_west' },
  dayr: { lat: 'dayr b', ar: 'داير ب', f: ['dayra b', 'دايرة ب'], en: 'around', glue: true, opp: 'west', data: 'dayr_b' },
  limen: { lat: '3la limen d', ar: 'على ليمن د', en: 'to the right of', alt: ['3la limen'], opp: 'liser', data: '3la_limen' },
  liser: { lat: '3la liser d', ar: 'على ليسر د', en: 'to the left of', alt: ['3la liser'], opp: 'limen', data: '3la_liser' },
};
// Same meaning: when a scene allows both, either is right, and neither is offered as a wrong option.
const SYN = { fuq: '3la', '3la': 'fuq', '7da': 'b-jenb', 'b-jenb': '7da', f: 'dakhl', dakhl: 'f' };

// A scene: the prepositions that are true, the things (a) and where they are (b). en: English for this scene only.
const S = (p, a, b, en = {}) => ({ p: p.split(' '), a: a.split(' '), b: b.split(' '), en });
const BUILDINGS = 'benka kafi farmasyan mesjid mat3am 7anut bosta otil mdrasa sbitar sinima mktaba fran kumisariya m7etta';
const CARS = 'taksi tobis tumubil kamyon';
const FOLK = 'weld bent tfel ustad tbib jar chibani chibaniya chofur';
const ROOM = 'kursi tbla serir khzana telfaza lamba chofaj mraya';
const TOP = { fuq: 'on top of' };
const SCENES = [
  S('3la fuq', 'kas fenjal brrad tbsil zlafa siniya ktab tilifun stilo sarut magana jarida lamba radyo ordinatur kis tswira', 'tbla', TOP),
  S('3la fuq', 'ktab tilifun kis sak manta mekhedda mech kelb', 'kursi serir', TOP),
  S('3la fuq', 'senduq kis chanta mech', 'khzana tilaja', TOP),
  S('fuq', 'chems qmer nejma tayara tir', 'ard b7er mdina jbel ghaba s7ra duwwar'),
  S('fuq', 'tswira mraya', 'serir'),
  S('fuq', 'lamba', 'tbla serir'),
  S('te7t', 'mech far kelb kura sak chanta l3ba kis zerbiya', 'tbla kursi serir'),
  S('te7t', 'kelb mech tfel 3ewd 7mar begra djaja khruf', 'chejra nkhla'),
  S('te7t', 'fluka babbur wad', 'qentra'),
  S('f dakhl', 'flus sarut tilifun stilo btaqa', 'kis sak jib chanta senduq'),
  S('f dakhl', '7lib ma l7em djaj jben zebda bida 3sir', 'tilaja'),
  S('f dakhl', 'ktab kunnach', 'sak chanta kis'),
  S('f', 'atay', 'brrad kas'), S('f', 'ma', 'kas qr3a stel'), S('f', 'qehwa', 'fenjal'), S('f', '7rira churba', 'zlafa tenjra'),
  S('f dakhl', 'tbib fermli', 'sbitar'), S('f dakhl', 'telmid telmida ustad ustada', 'qism mdrasa'),
  S('f dakhl', 'tebbakh', 'kuzina mat3am'), S('f dakhl', 'serbay', 'kafi mat3am'),
  S('f dakhl', 'mech kelb far', 'bit kuzina dar'), S('f dakhl', 'chofur', CARS),
  S('f', 'tir tayara qmer', 'sma'), S('f', '7ut', 'b7er wad b7ira'), S('f', 'tumubil taksi tobis', 'zenqa triq'),
  S('berra', 'kelb mech', 'dar'),
  S('berra', 'weld bent tfel chibani taksi tumubil bichklita motor', 'mdrasa benka mesjid 7anut kafi mat3am sbitar otil sinima dar'),
  S('qdam mura 7da b-jenb limen liser mqabl qrib b3id bin', BUILDINGS, BUILDINGS),
  S('qdam mura 7da b-jenb', CARS + ' motor bichklita', BUILDINGS),
  S('qdam mura 7da b-jenb', CARS, CARS),
  S('qdam mura 7da b-jenb limen liser bin', FOLK + ' kelb mech', FOLK),
  S('7da b-jenb limen liser bin', ROOM, ROOM),
  S('qdam', 'kursi tbla', 'telfaza chebbak'), S('qdam', 'ustad ustada', 'sebbura'), S('mura', 'kursi', 'bab'),
  S('mura', 'jnan 7diqa', 'dar mdrasa otil'), S('qdam', '7diqa sa7a', 'mesjid otil sbitar'),
  S('qdam mura 7da b-jenb', 'chejra nkhla', 'dar mesjid mdrasa otil'),
  S('mqabl 7da b-jenb', 'otil mat3am kafi dar', 'b7er plaja'),
  S('qrib b3id', 'dar otil mdrasa matar m7etta duwwar mdina plaja jnan', 'b7er jbel mdina s7ra ghaba wad matar m7etta'),
  S('bin', 'mdina duwwar', 'b7er jbel wad ghaba'),
  S('west', 'sa7a mesjid suq', 'mdina duwwar'), S('west', 'tbla zerbiya', 'bit salon'), S('west', 'nkhla chejra', 'jnan 7diqa sa7a'),
  S('west', 'jzira fluka', 'b7er b7ira'),
  S('dayr', '7it', 'dar jnan mdrasa 7diqa mdina'), S('dayr', '7bel', 'senduq chejra'), S('dayr', 'sensla', 'reqba'), S('dayr', 'zif', 'ras'),
  S('dayr', '7diqa jnan', 'dar'), S('dayr', 'ghaba', 'duwwar b7ira'), S('dayr', 'b7er', 'jzira'),
];
const PER_PREP = 15; // scenes drawn per preposition each visit, so every preposition comes up as often

const NOUN_EN = { weld: 'boy', bent: 'girl', ard: 'earth', fran: 'bakery', '7anut': 'shop', sak: 'backpack', qism: 'classroom' };
const nounEn = n => NOUN_EN[n.id] || first(n.en).replace(/\s*\(.*\)$/, '');
const cap = s => s[0].toUpperCase() + s.slice(1);
// The preposition after this subject: qrib mn, or qriba mn after a feminine noun.
const form = (pid, n) => {
  const w = WHERE[pid];
  return w.f && n.g === 'f' ? { lat: w.f[0], ar: w.f[1] } : { lat: w.lat, ar: w.ar };
};

function wherePool() {
  for (const s of SCENES) for (const id of [...s.a, ...s.b]) if (!NOUN[id]) console.error('prepositions: no noun ' + id);
  const items = [];
  for (const pid of Object.keys(WHERE)) {
    const all = [];
    for (const s of SCENES.filter(s => s.p.includes(pid))) {
      for (const a of s.a) for (const b of s.b) {
        if (a === b || !NOUN[a] || !NOUN[b] || nounEn(NOUN[a]) === nounEn(NOUN[b])) continue;
        if (pid !== 'bin') { all.push({ s, a, b }); continue; }
        for (const c of s.b) if (c !== a && c > b && nounEn(NOUN[c]) !== nounEn(NOUN[a])) all.push({ s, a, b, c });
      }
    }
    for (const x of shuffle(all).slice(0, PER_PREP)) items.push({ pid, ...x, key: ['w', pid, x.a, x.b, x.c].filter(Boolean).join('|') });
  }
  return items;
}

function whereRender({ pid, s, a, b, c }) {
  const fig = NOUN[a], g = NOUN[b], g2 = c && NOUN[c], w = WHERE[pid];
  const ans = form(pid, fig);
  const tailLat = g.def.lat + (g2 ? ' w ' + g2.def.lat : '');
  const tailAr = g.def.ar + (g2 ? ' و' + g2.def.ar : '');
  const en = cap('the ' + nounEn(fig) + ' is ' + (s.en[pid] || w.en) + ' the ' + nounEn(g) + (g2 ? ' and the ' + nounEn(g2) : '') + '.');
  // Right answers: every preposition the scene allows that means the same as this one.
  const ok = new Set([pid, ...(s.p.includes(SYN[pid]) ? [SYN[pid]] : [])]);
  const accept = [...ok].flatMap(id => [form(id, fig).lat, form(id, fig).ar, ...(WHERE[id].alt || [])]);
  const wrong = new Set([...s.p, ...[...ok].map(id => SYN[id]).filter(Boolean)]);
  const others = shuffle(Object.keys(WHERE).filter(id => !wrong.has(id) && id !== w.opp));
  const options = [
    ...(w.f ? [fig.g === 'f' ? { lat: w.lat, ar: w.ar } : { lat: w.f[0], ar: w.f[1] }] : []),
    ...(wrong.has(w.opp) ? [] : [form(w.opp, fig)]),
    ...others.map(id => form(id, fig)),
  ];
  const full = { lat: fig.def.lat + ' ' + ans.lat + ' ' + tailLat, ar: fig.def.ar + ' ' + ans.ar + (w.glue ? '' : ' ') + tailAr };
  const note = PREP_MAP[w.data || pid]?.note || '';
  return {
    chip: 'Where is it?',
    word: null, wordHtml: '',
    ask: { lat: fig.def.lat + ' ___ ' + tailLat, ar: fig.def.ar + ' ___ ' + tailAr, en, stack: true },
    answer: ans, options, accept,
    whyHtml: disp(full.lat, full.ar) + ' <em>(' + esc(en) + ')</em>'
      + (w.f ? '<div class="ex">' + esc(w.lat + ' changes with the thing it describes: ' + w.f[0] + ' after a feminine noun.') + '</div>' : '')
      + (note ? '<div class="ex">' + esc(note) + '</div>' : ''),
  };
}

const first = en => en.split(' / ')[0];

const MODULES = {
  where: {
    n: 1, title: 'Where is it?', sub: 'fuq, te7t, qdam, mura, 7da, bin, qrib mn, f west...',
    intro: '<p>Say where one thing is next to another: <em>l-far te7t t-tbla</em> (the mouse is under the table). Darija needs no "is": the thing, the preposition, then the place. <strong>qrib mn</strong>, <strong>b3id mn</strong> and <strong>dayr b</strong> agree with the thing: <em>l-mdrasa qriba mn d-dar</em>.</p>',
    pool: wherePool,
    render: whereRender,
    traits: c => ['p' + c.pid],
    words: c => ['preps/' + (WHERE[c.pid].data || c.pid)],
  },
  endings: {
    n: 2, title: 'Pronoun endings', sub: 'm3aya, lih, fiha, mna, 3ndkum, blak...',
    intro: '<p>Prepositions attach pronoun suffixes, but with distinct sound changes: <strong>l</strong> becomes <em>liya, lik, lih...</em>; <strong>f</strong> becomes <em>fiya, fik...</em>; <strong>mn</strong> doubles the n: <em>mni, mnek, mna...</em>; <strong>3la</strong> becomes <em>3liya, 3lik...</em>; <strong>bin</strong> adds -at- in the plural: <em>binatna, binatkum, binathum</em>.</p>',
    pool: () => PREPS.filter(p => p.with_pronouns).flatMap(p => st.prons.map(i => ({ p, i, key: 'e|' + p.id + '|' + i }))),
    words: ({ p }) => ['preps/' + p.id],
    render: ({ p, i }) => {
      const pron = PREP_PRONS[i];
      const correctLat = p.pronouns.lat[i];
      const correctAr = p.pronouns.ar[i];
      const alts = [
        ...(p.pronouns.altLat && p.pronouns.altLat[i] ? [p.pronouns.altLat[i]] : []),
        ...(p.pronouns.altAr && p.pronouns.altAr[i] ? [p.pronouns.altAr[i]] : []),
      ];

      // Distractors: other persons of the same preposition
      const otherPersons = p.pronouns.lat
        .map((lat, j) => ({ lat, ar: p.pronouns.ar[j] }))
        .filter((_, j) => j !== i);

      return {
        chip: 'Pronoun ending',
        gloss: p.en,
        word: { lat: p.lat, ar: p.ar },
        ask: { lat: pron.lat, ar: pron.ar, en: pron.en },
        answer: { lat: correctLat, ar: correctAr },
        options: shuffle(otherPersons).slice(0, 3),
        accept: [correctLat, correctAr, ...alts],
        whyHtml: esc(p.note),
        after: () => formTable(p.lat + ' · with pronoun endings', PREP_PRONS.map(pr => pr.lat + ' (' + pr.en + ')'), p.pronouns.lat, p.pronouns.ar, i),
      };
    },
  },
  collocations: {
    n: 3, title: 'Verb collocations', sub: 'fkkr f, qllb 3la, tlaqa m3a, khaf mn, sm7 l...',
    intro: '<p>Many Darija verbs require a specific preposition: you think <em>in</em> something (<strong>fkkr f</strong>), look <em>on</em> something (<strong>qllb 3la</strong>), and joke <em>with</em> someone (<strong>de7k m3a</strong>) but mock / laugh <em>at</em> someone with <strong>de7k 3la</strong>.</p>',
    pool: () => COLLOCS.map((c, idx) => ({ c, key: 'c|' + idx + '|' + c.verb + '|' + c.prep })),
    words: ({ c }) => { const p = PREPS.find(x => x.id === c.prep || x.lat === c.prep); return p ? ['preps/' + p.id] : []; },
    render: ({ c }) => {
      const verbObj = { lat: c.verb, ar: c.verbAr };
      const prepChoice = PREP_MAP[c.prep] || { lat: c.prep, ar: c.prepAr };
      const distractors = shuffle(['f', '3la', 'm3a', 'men', 'l', 'b'].filter(p => p !== c.prep)).slice(0, 3)
        .map(p => PREP_MAP[p] || { lat: p, ar: p });

      return {
        chip: 'Verb collocation',
        gloss: c.verb + ' (' + c.en + ') → ' + c.meaning,
        word: verbObj,
        ask: { lat: c.exampleBlank, en: c.exampleEn },
        answer: { lat: prepChoice.lat, ar: prepChoice.ar },
        options: distractors,
        accept: [c.prep, c.prepAr, prepChoice.lat, prepChoice.ar],
        whyHtml: '<strong>' + esc(c.verb) + '</strong> takes <strong>' + esc(c.prep) + '</strong> to mean &ldquo;' + esc(c.meaning) + '&rdquo;.<div class="ex"><strong>Example:</strong> ' + esc(c.exampleLat) + ' <em>(' + esc(c.exampleEn) + ')</em></div>',
      };
    },
  },
  idioms: {
    n: 4, title: 'Idioms & States', sub: 'fiya j-ju3, 3ndi flus, thla f rasek...',
    intro: '<p>Prepositions power everyday Darija phrases: <strong>f</strong> expresses sensations and illnesses (<em>fiya j-ju3</em> = I am hungry, <em>fih s-skhana</em> = he has a fever); <strong>3nd</strong> expresses possession (<em>3ndi flus</em>); <strong>3la</strong> expresses obligation (<em>3liya n-mchi</em>); and polite greetings use <em>sm7 liya</em> and <em>bla jmil</em>.</p>',
    pool: () => IDIOMS.map(im => ({ im, key: 'i|' + im.id })),
    render: ({ im }) => {
      const distractors = shuffle(IDIOMS.filter(o => o.id !== im.id)).slice(0, 3).map(o => ({ lat: o.lat, ar: o.ar }));
      return {
        chip: 'Idiom · ' + im.pattern,
        gloss: im.note,
        word: { lat: im.prompt, ar: '' },
        ask: { lat: im.prompt, en: im.en },
        answer: { lat: im.lat, ar: im.ar },
        options: distractors,
        accept: [im.lat, im.ar],
        why: im.note + (im.src ? ' (' + im.src + ')' : ''),
      };
    },
  },
};

const source = id => ({ name: 'preps-' + id, label: 'Prepositions · ' + MODULES[id].title, pool: MODULES[id].pool, render: MODULES[id].render, traits: MODULES[id].traits, words: MODULES[id].words });
export const sources = Object.keys(MODULES).map(source);

// The drill's own page. The mixed round (mix.js) imports only the sources.
if ($('pronBox')) {
  let q = null, cache = null;
  const hasPronFilter = () => st.module === 'endings';

  function syncProns() {
    $('pronBox').hidden = !hasPronFilter();
    $('prons').querySelectorAll('button').forEach((b, i) => b.setAttribute('aria-pressed', String(st.prons.includes(i))));
    $('pronSummary').textContent = 'Pronouns (' + st.prons.length + ' of ' + PREP_PRONS.length + ')';
  }

  function toggle(arr, x) {
    const k = arr.indexOf(x);
    if (k >= 0) arr.splice(k, 1);
    else arr.push(x);
  }

  function pronsChanged() {
    st.prons.sort((a, b) => a - b);
    st.save();
    cache = null;
    syncProns();
    q.next();
  }

  PREP_PRONS.forEach((pr, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.innerHTML = esc(pr.lat) + '<small>' + esc(pr.en) + '</small>';
    b.addEventListener('click', () => {
      if (st.prons.includes(i) && st.prons.length === 1) return;
      toggle(st.prons, i);
      pronsChanged();
    });
    $('prons').appendChild(b);
  });

  $('pronAll').addEventListener('click', () => {
    st.prons = PREP_PRONS.map((_, i) => i);
    pronsChanged();
  });

  function progress(id) {
    const saved = load('preps-' + id, { weights: {}, traits: {} });
    // Where is it? weighs prepositions, not sentences: learned = prepositions answered well.
    const items = id === 'where' ? Object.keys(WHERE).map(k => ({ key: 'p' + k })) : MODULES[id].pool();
    const w = id === 'where' ? saved.traits : saved.weights;
    if (!items.length) return 0;
    const learned = items.filter(c => w[c.key] < 1).length;
    return Math.round(100 * learned / items.length);
  }

  function drawModules() {
    $('modules').innerHTML = Object.entries(MODULES).map(([id, m]) =>
      '<button type="button" class="module" data-id="' + id + '" aria-pressed="' + (st.module === id) + '"><span class="n">' + m.n + '</span><span class="t"><b>' + esc(m.title) + '</b><span>' + esc(m.sub) + '</span></span><span class="pct">' + progress(id) + '%</span></button>'
    ).join('');

    $('modules').querySelectorAll('.module').forEach(b => b.addEventListener('click', () => {
      st.module = b.dataset.id;
      st.save();
      start();
    }));
  }

  function start() {
    if (!MODULES[st.module]) st.module = 'where';
    const m = MODULES[st.module];
    drawModules();
    $('introText').innerHTML = m.intro + '<p><a href="rules.html#prepositions">All preposition rules</a></p>';
    cache = null;
    syncProns();
    q = quiz($('quiz'), {
      ...source(st.module),
      pool: () => (cache ||= m.pool()),
      describe: () => [m.title, hasPronFilter() && st.prons.length < PREP_PRONS.length && st.prons.length + ' pronouns'],
    });
    q.next();
  }

  start();
}
