// Which adjectives go with which nouns, and how to say the pair in English.
// Shared by the Nouns page (agreement drills) and the Adjectives page (fill in the blank).

// Each adjective lists noun topics and noun ids it fits; '-id' takes a noun back out.
const ALL = ['family', 'people', 'body', 'home', 'clothes', 'things', 'transport', 'places', 'nature', 'animal', 'work'];
const HUMAN = ['family', 'people'];
const STUFF = ['home', 'clothes', 'things', 'transport'];
// Insects are animals, but "a tired ant" or "a fat fly" is not worth drilling.
const BUGS = ['debbana', 'namusa', 'nemla', 'ne7la', 'fertettu'];
const LIVING = [...HUMAN, 'animal', ...BUGS.map(b => '-' + b)];
const DISHES = ['tajin', 'kesksu', 'churba', '7rira', 'makla', 'l7em', 'djaj', '7ut', 'ruz', 'khubz', 'sandwich', 'ftur', 'ghda', '3cha', 'batata', 'bida', 'kefta', 'sardin', 'msemmen', 'baghrir', 'bisara', 'bastila', 'lubya', '3des'];
const DRINKS = ['atay', 'qehwa', '7lib', 'ma', 'lben', '3sir', 'rayeb'];
const FRUIT = ['fakiya', 'tfa7a', 'banana', 'burtuqal', '3nab', 'tmer', 'della7', 'bettikh', 'mechmach', 'khukh', 'rumman', 'kermus'];
const CONTAINERS = ['kas', 'fenjal', 'kis', 'senduq', 'brrad', 'tbsil', 'mqla', 'tilaja', 'tobis', 'taksi', 'qetar', 'tumubil', 'mat3am', 'kafi', 'suq', 'sbitar', 'otil', 'sinima', '7anut', 'zenqa', 'triq', 'bit', 'dar', 'kursi', 'mesjid', 'mdrasa', 'qr3a', 'tenjra', 'zlafa', 'stel', 'khzana', 'sak', 'chanta', 'jib', 'kar', 'tram', 'kamyon', 'buta', 'fran'];
const OPENS = ['bab', 'chebbak', '7anut', 'benka', 'bosta', 'farmasyan', 'mat3am', 'kafi', 'suq', 'mesjid', 'sbitar', 'mktaba', 'triq', 'kis', 'ktab', 'senduq', 'fum', 'brrad', 'mdrasa', 'khzana', 'chanta', 'sak', 'qr3a', 'met7ef', 'fran', 'kumisariya'];
const BREAKS = ['kursi', 'tbla', 'bab', 'chebbak', 'tilifun', 'kas', 'fenjal', 'tbsil', 'telfaza', 'tilaja', 'mraya', 'tumubil', 'bichklita', 'motor', 'stilo', 'senduq', 'l3ba', 'serir', 'sarut', 'brrad', 'dra3', 'rjel', 'yedd', 'tayara', 'sa3a', 'ordinatur', 'lamba', 'rwida', 'charjur', 'radyo', 'klima', 'chofaj', 'duch', 'furnu', 'sellum', 'zlafa', 'qr3a', 'kamyon', 'sensla'];
// Things with no color worth naming.
const NOCOLOR = ['-permi', '-otorut', '-sekka', '-tabeq'];
const PAINT = [...STUFF, ...NOCOLOR];
const COLORED = [...PAINT, 'animal', 'werda'];
// Jewelry and small accessories: not long, loose or wet.
const TRINKETS = ['-demlij', '-sensla', '-jib', '-sak', '-zif', '-belgha', '-sendala'];
const ORIGIN_THINGS = ['makla', 'lugha', 'film', 'musiqa', 'tumubil', 'kswa', 'ktab'];
const FOOD_ALL = [...DISHES, ...DRINKS, ...FRUIT, 'zit', 'zebda', 'jben', '3sel', 'khizzu', 'khudra', '7elwa', 'zitun', 'tfa7a', 'basla', 'tuma', 'maticha', 'sukar', 'mel7', 'luz', 'zbib', '7ummus', 'khyar', 'denjal', 'gato', 'n3na3'];
const PRICED = [...STUFF, ...FOOD_ALL, 'otil', 'mat3am', 'kafi', 'dar', 'dwa', 'hdiya', 'sfer', '-derhem', '-bra', '-werqa', '-sarut', '-flus', '-sukar', '-mel7', '-ma', '-sekka'];
const NOT_A_PERSON_THING = ['-bba', '-mmi', '-khu', '-khet']; // used through "my" instead, see possessed()

export const FIT = {
  mzyan: [...ALL, ...FOOD_ALL, 'abstract', 'time'], khayb: [...ALL, ...FOOD_ALL, 'abstract', 'time'],
  zwin: [...ALL, 'abstract', 'yum', 'lila'], bsit: ['abstract', 'work', 'l3ba', 'dar', 'makla', '-sebbura', '-7erb', '-3qel', '-sut', '-fer7a'],
  kbir: [...ALL, 'abstract', 'kas', 'tfa7a', 'bida', 'tajin', '-tfel', '-deri'], sghir: [...ALL, 'kas', 'tfa7a', 'bida', 'tajin', 'muchkil'],
  twil: [...HUMAN, 'clothes', 'triq', 'zenqa', 'film', 'qisa', 'sfer', 'yum', 'lila', 'semmana', 'chejra', 'wad', 'nkhla', '-khatem', '-sebbat', '-kaskita', ...TRINKETS],
  qsir: [...HUMAN, 'clothes', 'triq', 'film', 'qisa', 'sfer', 'yum', 'lila', '-khatem', '-sebbat', '-kaskita', ...TRINKETS],
  jdid: [...STUFF, 'places', 'work', '3am', 'chher', 'semmana', 'film', 'fikra', '-denya', '-blad'], qdim: [...STUFF, 'places', 'work', 'film', 'ktab', '-denya'],
  nqi: ['body', ...STUFF, 'places', 'animal', 'ma'], mussekh: ['body', ...STUFF, 'places', 'animal', 'ma'],
  ghali: PRICED, rkhis: PRICED,
  b3id: ['places', 'matar', 'm7etta', '-denya'], qrib: ['places', 'matar', 'm7etta', '-denya'],
  '7lu': [...HUMAN, 'atay', 'qehwa', '7lib', '3sel', '7elwa', '3sir', ...FRUIT],
  fer7an: HUMAN, meskin: [...LIVING], '3iyan': LIVING, ji3an: LIVING, mchghul: HUMAN, mrid: LIVING,
  byed: COLORED, k7el: COLORED, '7mer': COLORED, zreq: PAINT, khder: [...PAINT, 'tfa7a'], sfer: [...PAINT, 'tfa7a', 'banana', 'mechmach'],
  rmadi: COLORED, qehwi: COLORED, wardi: [...PAINT, 'werda'],
  ghlid: [...LIVING, 'ktab', 'kebbut', 'mekhedda', '7it', 'zerbiya', 'manta', 'triko', 'jakita', '-tfel', '-tefla'], rqiq: ['werqa', 'ktab', '7it', 'kswa', 'qamija', 'mekhedda', 'zerbiya', 'kebbut', 'manta', 'kaghet', 'triko', 'maryul'],
  wase3: ['clothes', 'dar', 'bit', 'kuzina', 'salon', '7emmam', 'zenqa', 'triq', 'tumubil', '-khatem', '-kaskita', ...TRINKETS],
  diyyeq: ['clothes', 'dar', 'bit', 'kuzina', 'salon', '7emmam', 'zenqa', 'triq', 'tumubil', '-kaskita', ...TRINKETS],
  tqil: ['home', 'things', 'kebbut', 'jellaba', 'makla', '-telfaza', '-flus', '-werqa', '-stilo', '-sarut', '-tabeq'], khfif: ['home', 'clothes', 'things', 'bichklita', 'makla', 'atay', '-flus', '-sarut', '-tabeq', '-lamba'],
  muhim: ['abstract', 'work', 'yum', 'khbar', ...HUMAN, '-musiqa', '-lun', '-smiya', '-khuf', '-zher', '-taman', '-sebbura', '-chkkel', '-sut', '-fer7a', ...NOT_A_PERSON_THING],
  s3ib: ['work', 'lugha', 'muchkil', 'klma', '7aja', 'l3ba', 'triq', 'sfer', '7ala', 'tariqa', '-biro', '-charika', '-qism', '-sebbura', '-rukhsa', '-7essa', '-jtima3'],
  sahel: ['work', 'lugha', 'klma', '7aja', 'l3ba', 'triq', 'fikra', 'tariqa', '-biro', '-charika', '-qism', '-sebbura', '-rukhsa', '-7essa', '-jtima3'],
  s7i7: ['klma', 'khbar', 'kursi', 'tbla', 'bab', 'serir', 'senduq', '7it'], ghalet: ['klma', 'khbar', 'fikra'],
  mkhtalef: [...ALL, ...FOOD_ALL, 'abstract', 'time', '-denya', '-sma', '-chems', '-qmer'],
  ghrib: ['abstract', 'people', 'things', 'places', 'makla', 'lugha', '-sbab', '-7eqq'],
  mechhur: ['people', 'film', 'ktab', 'otil', 'mat3am', 'mdina', 'mesjid', 'tajin', 'kesksu', '7rira', 'suq', 'jbel', 'musiqa', 'qisa', 'sinima', '-bnadm', '-nas', '-telmid', '-telmida', '-tfel', '-dif', '-jar', '-deri', '-tefla', '-chab', '-chabba', '-chibani', '-chibaniya', '-klyan', 'plaja', 'sa7a', 'qser', 'met7ef', 'mel3eb', 'bastila', 'msemmen'],
  khawi: CONTAINERS, '3amer': CONTAINERS, m7lul: OPENS, msdud: OPENS, mherres: BREAKS,
  fazeg: ['clothes', 'futa', 'kswa', 'werqa', 'serir', 'mekhedda', 'manta', 'kaghet', 'rmel', 'trab', '-khatem', '-demlij', '-sensla'], yabes: ['clothes', 'futa', 'khubz', 'werqa', 'chejra', 'werda', 'manta', 'kaghet', 'nebta', 'trab', '-khatem', '-demlij', '-sensla'],
  qase7: ['khubz', 'l7em', 'jben', 'kursi', 'serir', 'mekhedda', 'mti7an', 'khdma', 'triq'], rteb: ['khubz', 'l7em', 'jben', 'kursi', 'serir', 'mekhedda', 'kswa', 'qamija'],
  qwi: [...LIVING, 'atay', 'qehwa', 'qelb', 'motor', '-tfel'], d3if: [...LIVING, 'atay', 'qehwa'],
  '7zin': HUMAN, mqelleq: HUMAN, khayf: LIVING, merta7: HUMAN, hani: HUMAN, mzewwej: [...HUMAN, '-tfel', '-deri', '-telmid', '-telmida', '-tefla', '-7fid', '-7fida', '-khtib', '-khtiba'],
  wajd: [...HUMAN, 'makla', 'ftur', 'ghda', '3cha', 'atay', 'qehwa', 'tajin'], '3etchan': LIVING, cheb3an: LIVING, na3es: LIVING, fayeq: LIVING, zerban: HUMAN,
  qafez: HUMAN, chater: HUMAN, drif: [...HUMAN, 'animal'], '7meq': HUMAN, m3gaz: HUMAN,
  skhun: [...DISHES, ...DRINKS, 'brrad', 'lila', 'yum'], bard: [...DISHES, ...DRINKS, 'lila', 'yum', '7it', 'bit'],
  bnin: [...DISHES, ...FRUIT, 'atay', 'qehwa', '3sir', 'jben', '3sel', 'zitun', '7elwa', 'khudra', 'zebda', '-ftur', '-ghda', '-3cha'],
  '7arr': ['tajin', 'makla', 'sandwich', '7ut', 'l7em', 'djaj', 'ruz', '7rira', 'churba', 'khizzu', 'kefta', 'sardin', 'felfel', 'lubya', '3des', 'bisara'],
  '7amed': ['lben', '7lib', 'tfa7a', '3nab', '3sir', 'zitun', 'rayeb', 'rumman', 'mechmach'], merr: ['qehwa', 'atay', 'dwa', 'zitun'],
  meghribi: [...HUMAN, ...ORIGIN_THINGS, 'tajin', 'kesksu', 'atay', 'jellaba', 'flus', 'mdina', ...NOT_A_PERSON_THING],
  '3arbi': [...HUMAN, 'lugha', 'musiqa', 'klma', 'blad', ...NOT_A_PERSON_THING], amazighi: [...HUMAN, 'lugha', 'musiqa', 'klma', 'duwwar', ...NOT_A_PERSON_THING],
  fransawi: [...HUMAN, ...ORIGIN_THINGS, 'jben', 'khubz', ...NOT_A_PERSON_THING], sbanyuli: [...HUMAN, ...ORIGIN_THINGS, ...NOT_A_PERSON_THING],
  mirikani: [...HUMAN, 'film', 'musiqa', 'tumubil', 'sandwich', ...NOT_A_PERSON_THING], neglizi: [...HUMAN, 'lugha', 'film', 'ktab', 'musiqa', ...NOT_A_PERSON_THING],
};

// Nouns that never take one of these adjectives: mass words and things there is only one of.
// Plural-only words (waldin, nwader) would need plural agreement, so they are left out too.
export const NO_AGREE = new Set(['chems', 'ch3er', 'nas', 'bolis', 'bnadm', 'denya', 'sma', 'qmer', 'chta', 'ri7', 'telj', '3afya', 'ard', 'dem',
  'waldin', 'druj', 'tqacher', 'nwader', 'zbel', 's7ab', 'rmel', 'trab', 'dell', 'hwa', 'dkhan', 'tbi3a', 's7ra', 'benzin',
  'ramdan', 'zman', 'fjer', 'ghrub', 'mustaqbal', '7uzn', 'ghdeb', 'de7k', 'sber', 'salam', 'khlas', 'kra', 'jeld', 'mukh', 'lsan']);
// Kin words that already mean "my" or sound odd with the article: drilled as "my brother is tired".
export const KIN = new Set(['bba', 'mmi', 'khu', 'khet', '3emm', '3emma', 'khal', 'khala', 'jedd', 'jedda', '7fid', '7fida', 'nsib', 'nsiba', 'khtib', 'khtiba']);

const fits = (a, n) => {
  const f = FIT[a.id] || [];
  return !f.includes('-' + n.id) && (f.includes(n.id) || f.includes(n.topic));
};
export const isHuman = n => n.topic === 'family' || n.topic === 'people';
export const adjsFor = (n, adjs) => (NO_AGREE.has(n.id) ? [] : adjs.filter(a => fits(a, n)));
export const nounsFor = (a, nouns) => nouns.filter(n => !NO_AGREE.has(n.id) && fits(a, n));
// Nationality plurals like mgharba are for people; for things only the singular is drilled.
export const pluralOk = (a, n) => a.group !== 'origin' || isHuman(n);

// The English for an adjective depends on what it describes: a tall man, a long road.
const EN = {
  twil: n => (isHuman(n) || n.id === 'chejra' ? 'tall' : 'long'),
  zwin: n => (isHuman(n) || n.topic === 'animal' ? 'good-looking' : 'nice'),
  khayb: n => (isHuman(n) || n.topic === 'animal' ? 'ugly' : 'bad'),
  bsit: () => 'simple', ghlid: n => (isHuman(n) || n.topic === 'animal' ? 'fat' : 'thick'), rqiq: () => 'thin',
  wase3: n => (n.topic === 'clothes' ? 'loose' : ['zenqa', 'triq'].includes(n.id) ? 'wide' : 'roomy'),
  diyyeq: n => (n.topic === 'clothes' ? 'tight' : 'narrow'),
  khfif: () => 'light', s7i7: n => (['klma', 'khbar'].includes(n.id) ? 'correct' : 'sturdy'), ghalet: () => 'wrong',
  ghrib: n => (['lugha', 'blad'].includes(n.id) ? 'foreign' : 'strange'),
  qase7: n => (['mti7an', 'khdma', 'triq'].includes(n.id) ? 'tough' : 'hard'), qwi: () => 'strong',
  d3if: n => (isHuman(n) || n.topic === 'animal' ? 'thin' : 'weak'),
  mqelleq: () => 'upset', merta7: () => 'comfortable', hani: () => 'fine', na3es: () => 'sleepy', chater: () => 'smart', drif: () => 'cute',
  cheb3an: () => 'full', '3amer': () => 'full', neglizi: n => (n.id === 'lugha' ? 'English' : 'British'),
  skhun: n => (DRINKS.includes(n.id) || DISHES.includes(n.id) ? 'hot' : 'warm'),
};
export const enAdj = (a, n) => (EN[a.id] ? EN[a.id](n) : a.en.split(' / ')[0].replace(/\s*\(.*\)$/, ''));
// English only puts these before a noun awkwardly ("an afraid child"), so they are drilled as "the child is afraid".
export const PRED_ONLY = new Set(['b3id', 'qrib', 'wajd', 'fayeq', 'zerban', 'hani', 'cheb3an', 'khayf', 'na3es', 'merta7']);

export const first = en => en.split(' / ')[0];
export function enPlural(en) {
  const m = first(en).match(/^([^(]*?)\s*(\(.*\))?$/);
  const w = m[1], tail = m[2] ? ' ' + m[2] : '';
  const irr = { man: 'men', woman: 'women', child: 'children', fish: 'fish', foot: 'feet', knife: 'knives', shoes: 'shoes', pants: 'pants', 'small shop': 'small shops', 'sheet of paper': 'sheets of paper', sheep: 'sheep', mouse: 'mice', tooth: 'teeth', person: 'people', wife: 'wives', life: 'lives', 'leaf': 'leaves',
    'young man': 'young men', 'young woman': 'young women', 'old man': 'old men', 'old woman': 'old women', wolf: 'wolves', calf: 'calves',
    mosquito: 'mosquitoes', headscarf: 'headscarves', scissors: 'scissors' };
  const p = irr[w] || (/[^aeiou]y$/.test(w) ? w.slice(0, -1) + 'ies' : /(s|sh|ch|x)$/.test(w) ? w + 'es' : w + 's');
  return p + tail;
}
export const article = w => (/^[aeiou]/i.test(w) ? 'an ' : 'a ') + w;
