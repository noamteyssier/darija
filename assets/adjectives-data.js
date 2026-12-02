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
const GREAT = [...FOOD_ALL, 'work', 'people', 'film', 'ktab', 'otil', 'mat3am', 'kafi', 'tumubil', 'tilifun', 'ordinatur', 'fikra', 'ntija', 'musiqa', 'fursa', 'plaja', '-tfel', '-tefla', '-deri', '-nas', '-bnadm', '-bolis', '-khlas'];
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

  // quality
  // excellent / great: what people rate (food, work, places to eat and stay), not every noun.
  mumtaz: GREAT, nadi: GREAT,
  khatir: ['triq', 'zenqa', 'otorut', 'motor', 'wad', 'b7er', 'mewja', '7ench', 'dib', 'qerd', 'dwa', 'muchkil', '7ala', 'khbar', '7erb', 'lila'],
  wade7: ['klma', 'fikra', 'khbar', 'sut', 'tswira', 'ntija', 'tariqa', 'qanun', 'sbab', 'jarida'],
  daruri: ['dwa', 'btaqa', 'permi', 'chahada', 'jtima3', 'ders', 'mti7an', 'khdma', 'mew3id', 'sfer', 'tamrin', 'ordinatur', 'tilifun'],
  mufid: ['ktab', 'dwa', 'fikra', 'ders', 'tamrin', 'ordinatur', 'tilifun', 'khbar', 'lugha', 'jarida', 'machru3', 'khudra', 'sellum', 'meqs', 'charjur'],
  tbi3i: ['3sir', '3sel', 'lben', '7lib', 'ma', 'rayeb', '7ala', 'muchkil', 'sut', 'chkkel', '7aja', 'ntija'],
  '3adi': ['people', 'yum', 'lila', 'semmana', '7aja', '7ala', 'muchkil', 'khdma', 'makla', 'film', 'dar', 'tumubil', 'ktab', 'sut', 'ntija', 'tilifun', '-nas', '-bnadm', '-bolis'],
  kaml: ['yum', 'lila', 'semmana', 'chher', '3am', 'ktab', 'tajin', 'film', 'sa3a', 'dar', 'bida', 'tfa7a', 'qisa', 'mdina', 'blad', 'jarida', 'gato', 'bastila'],
  naqs: ['ktab', 'qisa', 'khdma', 'taqrir', 'tamrin', 'jarida', 'film', 'ders', 'machru3'],
  safi: ['ma', '3sel', 'zit', 'atay', '3sir', 'b7ira', 'b7er', 'qelb', 'sut'],
  mzewweq: ['dar', 'bab', 'tbsil', 'kas', 'siniya', 'brrad', 'jellaba', 'qeftan', 'tbla', 'senduq', 'kswa', '7it', 'mesjid', 'qser', 'zlafa', 'fenjal', 'gato'],
  munasib: ['weqt', 'blasa', 'mew3id', 'taman', 'khdma', 'kswa', '7ala', 'tariqa', 'dar', 'klma', 'fursa', 'otil'],
  '7aqiqi': ['qisa', 'khbar', '7ub', 'sbab', 'muchkil', 'smiya', 'fer7a', 'ntija', 'sdaqa', 'flus'],
  // feeling
  m3esseb: HUMAN, mfeqqes: HUMAN, mkhlu3: LIVING, '7echchumi': HUMAN, ghayer: [...HUMAN, '-tfel', '-tefla', '-deri'], msdum: HUMAN, mhmum: HUMAN, nadem: HUMAN,
  // condition
  khaser: [...FOOD_ALL, '-ma', '-mel7', '-sukar', '-zit', '-3sel', '-atay', '-qehwa'],
  tayeb: [...DISHES, ...FRUIT, 'khudra', 'maticha', 'djaj', 'l7em', '7ut', '-ftur', '-ghda', '-3cha', '-sandwich', '-khubz'],
  mretteb: ['dar', 'bit', 'kuzina', 'salon', 'biro', 'khzana', 'tbla', 'sak', 'chanta', 'kunnach', 'senduq'],
  mkherbeq: ['dar', 'bit', 'kuzina', 'salon', 'biro', 'khzana', 'tbla', 'sak', 'chanta', 'kunnach', 'senduq', 'ch3er'],
  musta3mel: ['tumubil', 'tilifun', 'ordinatur', 'ktab', 'kswa', 'qamija', 'serwal', 'sebbat', 'bichklita', 'motor', 'kursi', 'tbla', 'serir', 'telfaza', 'tilaja', 'kamyon', 'jakita', 'kebbut'],
  m3ewwej: ['triq', 'zenqa', '7it', 'mesmar', 'sellum', 'chejra', 'tbla', 'kursi', 'senna', 'nif', 'stilo', 'tswira'],
  mtfi: ['du', 'lamba', 'telfaza', 'tilifun', 'ordinatur', 'radyo', 'klima', 'chofaj', 'furnu', 'tumubil', 'motor', 'chem3a'],
  mch3ul: ['du', 'lamba', 'telfaza', 'tilifun', 'ordinatur', 'radyo', 'klima', 'chofaj', 'furnu', 'tumubil', 'motor', 'chem3a'],
  mqtu3: ['ma', 'du', 'triq', 'zenqa', 'tilifun', '7bel', 'qentra'],
  m7ruq: [...DISHES, 'khubz', 'qehwa', 'kswa', 'qamija', 'yedd', 'werqa', 'kaghet', 'dar', 'tumubil', '-ftur', '-ghda', '-3cha', '-sandwich'],
  mjemmed: ['l7em', 'djaj', '7ut', 'sardin', 'kefta', 'ma', 'khudra', '3sir', 'jelbana'],
  // state
  '7ayy': ['animal', 'chejra', 'nebta', 'werda', 'nkhla'], miyyet: ['animal', 'chejra', 'nebta', 'werda', 'nkhla'],
  msafer: [...HUMAN, '-tfel', '-tefla', '-deri'],
  '3ezri': [...HUMAN, '-tfel', '-tefla', '-deri', '-telmid', '-telmida', '-mra', '-rajel', '-3ris', '-3rusa', '-khtib', '-khtiba', '-bba', '-mmi', '-jedd', '-jedda'],
  mjru7: LIVING, ghani: [...HUMAN, 'blad', 'mdina', 'duwwar', '7uma'], fqir: [...HUMAN, 'blad', 'mdina', 'duwwar', '7uma'],
  '7ader': HUMAN, ghayeb: HUMAN, sakt: LIVING, m3etel: [...HUMAN, 'tobis', 'qetar', 'tayara', 'kar', 'tram'],
  // taste
  male7: [...DISHES, 'jben', 'zitun', 'zebda', 'ma', 'khubz'], messus: [...DISHES, 'jben', 'khubz'],
  dafi: [...DISHES, 'ma', '7lib', 'atay', 'bit', 'dar', 'manta', 'kebbut', 'triko', 'jakita', 'yum', 'lila', '-ftur', '-ghda', '-3cha'],
  tri: ['khubz', 'l7em', 'djaj', '7ut', 'sardin', 'khudra', 'jben', 'zitun', 'msemmen', 'baghrir', 'n3na3', ...FRUIT],
  bayet: ['khubz', 'makla', 'tajin', '7rira', 'churba', 'l7em', 'kesksu', 'ruz', 'msemmen', 'baghrir', '7ut', 'atay'],
  mechwi: ['l7em', 'djaj', '7ut', 'sardin', 'kefta', 'denjal', 'felfel', 'maticha', 'basla', 'batata', 'khizzu'],
  mqli: ['7ut', 'sardin', 'bida', 'batata', 'denjal', 'djaj', 'l7em', 'kefta', 'felfel'],
  msluq: ['bida', 'batata', 'khizzu', 'khudra', 'djaj', 'l7em', 'ruz', 'jelbana', 'ful', 'lubya', '7ummus'],
  // size
  '3miq': ['wad', 'b7ira', 'b7er', 'tenjra', 'zlafa', 'stel', 'muchkil', 'fikra', 'jib'],
  '3ali': ['jbel', '7it', 'chejra', 'nkhla', 'dar', 'tabeq', 'sut', 'taman', 'kursi', 'tbla', 'serir', 'chebbak', 'sellum', 'qser', 'bab'],
  wati: ['7it', 'kursi', 'tbla', 'serir', 'chebbak', 'sut', 'taman', 'dar', 'sellum', 'bab'],
  mdewwer: ['tbla', 'tbsil', 'zlafa', 'siniya', 'wjeh', 'kura', 'mraya', 'chebbak', 'magana', 'khubz', 'tenjra'],
  mrebbe3: ['tbla', 'senduq', 'chebbak', 'mraya', 'zerbiya', 'bit', 'tswira', 'werqa', 'btaqa'],
  dkhem: ['animal', 'jbel', 'tumubil', 'kamyon', 'babbur', 'qser', 'dar', 'chejra', 'mdina', 'mel3eb', 'rajel', ...BUGS.map(b => '-' + b)],
  sghiwer: [...STUFF, 'animal', 'places', 'kas', 'tfa7a', 'bida', 'tfel', 'tefla', 'weld', 'bent', '-denya', '-blad', '-jbel', '-mdina', '-otorut'],
  // place
  fuqani: ['tabeq', 'bit', 'chebbak', 'bab', 'khzana', 'jib', 'senna'],
  te7tani: ['tabeq', 'bit', 'chebbak', 'bab', 'khzana', 'jib', 'senna'],
  westani: ['tabeq', 'bit', 'chebbak', 'bab', 'khzana', 'jib', 'senna'],
  // character
  kerim: HUMAN, bkhil: HUMAN, hadi: [...LIVING, 'zenqa', '7uma', 'derb', 'blasa', 'mdina', 'duwwar', 'lila', 'b7er', 'musiqa', 'otil'],
  '7ennin': [...HUMAN, 'animal'], qbi7: HUMAN, m7taram: [...HUMAN, '-tfel', '-tefla', '-deri', 'khdma', 'charika', 'otil', 'mat3am'],
  mrebbi: HUMAN, sbur: HUMAN, chji3: HUMAN, jban: HUMAN, keddab: HUMAN, nchit: LIVING, tmma3: HUMAN,
  // color
  limuni: [...PAINT, 'werda'], benefsiji: [...PAINT, 'werda'], smawi: PAINT, mlewwen: [...PAINT, 'werda', 'tswira', 'zerbiya', 'tir'],
  dehbi: ['khatem', 'sensla', 'demlij', 'magana', 'tbsil', 'siniya', 'brrad', 'kas', 'fenjal', 'tilifun', 'tumubil', 'qeftan', 'stilo', 'mraya', 'ch3er'],
  feddi: ['khatem', 'sensla', 'demlij', 'magana', 'tbsil', 'siniya', 'brrad', 'kas', 'fenjal', 'tilifun', 'tumubil', 'stilo', 'mraya'],
  // origin
  almani: [...HUMAN, ...ORIGIN_THINGS, ...NOT_A_PERSON_THING], talyani: [...HUMAN, ...ORIGIN_THINGS, ...NOT_A_PERSON_THING],
  sini: [...HUMAN, ...ORIGIN_THINGS, 'tilifun', ...NOT_A_PERSON_THING], rusi: [...HUMAN, 'lugha', 'film', 'ktab', 'musiqa', ...NOT_A_PERSON_THING],
  jazayri: [...HUMAN, 'makla', 'musiqa', 'film', 'flus', ...NOT_A_PERSON_THING], masri: [...HUMAN, 'makla', 'musiqa', 'film', 'flus', ...NOT_A_PERSON_THING],
  tunsi: [...HUMAN, 'makla', 'musiqa', 'film', 'flus', ...NOT_A_PERSON_THING],
  berrani: [...HUMAN, 'tumubil', 'makla', 'kswa', 'film', 'musiqa', 'ktab', 'klyan', ...NOT_A_PERSON_THING],
};

// Nouns that never take one of these adjectives: mass words and things there is only one of.
// Plural-only words (waldin, nwader) would need plural agreement, so they are left out too.
export const NO_AGREE = new Set(['chems', 'ch3er', 'nas', 'bolis', 'bnadm', 'denya', 'sma', 'qmer', 'chta', 'ri7', 'telj', '3afya', 'ard', 'dem',
  'waldin', 'druj', 'tqacher', 'nwader', 'zbel', 's7ab', 'rmel', 'trab', 'dell', 'hwa', 'dkhan', 'tbi3a', 's7ra', 'benzin',
  'ramdan', 'zman', 'fjer', 'ghrub', 'mustaqbal', '7uzn', 'ghdeb', 'de7k', 'sber', 'salam', 'khlas', 'kra', 'jeld', 'mukh', 'lsan']);
// Kin words that already mean "my" or sound odd with the article: drilled as "my brother is tired".
export const KIN = new Set(['bba', 'mmi', 'khu', 'khet', '3emm', '3emma', 'khal', 'khala', 'jedd', 'jedda', '7fid', '7fida', 'nsib', 'nsiba', 'khtib', 'khtiba']);

const inList = (f, n) => !f.includes('-' + n.id) && (f.includes(n.id) || f.includes(n.topic));
const fits = (a, n) => inList(FIT[a.id] || [], n);
// Sentences to put "the big house" in, so it cannot be read as "the house is big" (d-dar l-kbira vs d-dar kbira).
// Each opener is the same for every noun ("I saw", "I bought"), so only the adjective changes.
// The list says which nouns it fits, the same way FIT does. glue: the Arabic is written onto the noun (فالدار).
const FIXED = ['-bit', '-bab', '-7emmam', '-kuzina', '-salon', '-chebbak', '-7it', '-du', '-sta7', '-druj', '-tabeq', '-zbel'];
const PORTABLE = ['things', 'home', 'clothes', ...FIXED];
export const OPENERS = [
  { lat: 'chft', ar: 'شفت', en: 'I saw', fit: [...HUMAN, 'animal', 'places', 'transport', 'nature', 'home', 'things', 'clothes', '-sfer', '-benzin', '-permi', '-flus', '-derhem'] },
  { lat: 'kan3ref', ar: 'كنعرف', en: 'I know', fit: [...HUMAN, 'abstract', 'work'] },
  { lat: 'hdert m3a', ar: 'هضرت مع', en: 'I talked with', fit: HUMAN },
  { lat: 'tsennit', ar: 'تسنيت', en: 'I waited for', fit: [...HUMAN, 'tobis', 'taksi', 'qetar', 'tram', 'tayara', 'babbur'] },
  { lat: 'bghit', ar: 'بغيت', en: 'I want', fit: [...PORTABLE, 'food', 'work', '-sebbura', '-qism', 'tumubil', 'bichklita', 'motor', 'dar'] },
  { lat: 'chrit', ar: 'شريت', en: 'I bought', fit: [...PORTABLE, 'food', 'tumubil', 'bichklita', 'motor', 'kamyon', 'dar', '-flus', '-derhem'] },
  { lat: 'jbt', ar: 'جبت', en: 'I brought', fit: [...PORTABLE, 'food', '-dar'] },
  { lat: 'lbest', ar: 'لبست', en: 'I wore', fit: ['clothes'] },
  { lat: 'klit', ar: 'كليت', en: 'I ate', fit: [...DISHES, ...FRUIT] },
  { lat: 'chrebt', ar: 'شربت', en: 'I drank', fit: DRINKS },
  { lat: 'qrit', ar: 'قريت', en: 'I read', fit: ['ktab', 'qisa', 'khbar', 'jarida', 'taqrir', 'werqa'] },
  { lat: 'skent f', ar: 'سكنت ف', en: 'I lived in', glue: true, fit: ['dar', 'bit', 'mdina', 'zenqa', 'blad', 'duwwar', '7uma', 'derb', 'otil'] },
  { lat: 'f', ar: 'ف', en: 'in', glue: true, fit: ['time', '-sa3a', '-dqiqa'] },
];
export const openersFor = n => OPENERS.filter(o => inList(o.fit, n));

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
  khatir: n => (['muchkil', '7ala', 'khbar'].includes(n.id) ? 'serious' : 'dangerous'),
  tbi3i: n => (n.topic === 'food' ? 'natural' : 'normal'), naqs: () => 'incomplete',
  safi: n => (['3sel', 'zit', 'qelb'].includes(n.id) ? 'pure' : 'clear'),
  tayeb: n => (FRUIT.includes(n.id) ? 'ripe' : 'cooked'),
  mtfi: n => (n.id === 'chem3a' ? 'out' : 'off'), mch3ul: n => (n.id === 'chem3a' ? 'lit' : 'on'),
  mqtu3: n => (n.id === '7bel' ? 'cut' : n.id === 'triq' || n.id === 'zenqa' || n.id === 'qentra' ? 'closed' : 'cut off'),
  tri: n => (['l7em', 'djaj'].includes(n.id) ? 'tender' : 'fresh'),
  bayet: n => (['khubz', 'msemmen', 'baghrir'].includes(n.id) ? 'stale' : 'leftover'),
  '3ali': n => (n.id === 'sut' ? 'loud' : ['chejra', 'nkhla', 'dar', 'qser', 'sellum'].includes(n.id) ? 'tall' : 'high'),
  hadi: n => (isHuman(n) || n.topic === 'animal' ? 'calm' : 'quiet'),
  '7ennin': n => (isHuman(n) ? 'kind' : 'gentle'),
  qbi7: n => (['tfel', 'tefla', 'deri', 'weld', 'bent'].includes(n.id) ? 'naughty' : 'mean'),
  mrebbi: () => 'well-mannered',
};
export const enAdj = (a, n) => (EN[a.id] ? EN[a.id](n) : a.en.split(' / ')[0].replace(/\s*\(.*\)$/, ''));
// English only puts these before a noun awkwardly ("an afraid child"), so they are drilled as "the child is afraid".
export const PRED_ONLY = new Set(['b3id', 'qrib', 'wajd', 'fayeq', 'zerban', 'hani', 'cheb3an', 'khayf', 'na3es', 'merta7',
  'nadem', 'tayeb', 'mtfi', 'mch3ul', 'mqtu3', '7ayy', 'msafer', '7ader', 'ghayeb', 'm3etel']);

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
// "a used car", "a useful book": u sounding like you takes a.
export const article = w => (/^(?!us|uni|eu)[aeiou]/i.test(w) ? 'an ' : 'a ') + w;
