# Exercise ideas

What the site drills today, what is missing, and which new drills are worth building first.

## What exists

| Page | Drills |
|---|---|
| Verbs | conjugation: past, present, future, positive and negative, 8 persons |
| Fill in the blank | the verb form that completes an example sentence |
| Match | pairs of words, both directions |
| Nouns | possessive endings, `dyal`, the article, gender, plurals, noun + adjective agreement |
| Adjectives | the adjective form that agrees with a noun or pronoun |
| Prepositions | where things are (`l-far te7t t-tbla`), pronoun endings (`m3aya`, `fih`), verb collocations, idioms |
| Numbers | whole numbers and fractions, both directions |
| Time & place, Questions | word lists both directions, with examples |
| Sentences, Dictionary, Rules | reference: 33k sentences, every word, grammar notes |

Nearly every drill takes one word and asks for one form of it. The site has no drills for:

- **putting words together:** counting things, "this/that", "there is", word order;
- **verb forms other than the three tenses:** commands, object endings (`cheftu`, `qultlha`), participles (`mchi`, `jay`);
- **producing a whole sentence** rather than one form.

## Ranked ideas

Effort: **S** = a page built from data the site already has; **M** = needs a small hand-written data file; **L** = needs new data at scale or a new technique.

### 1. Counting things: number + noun (S)

Darija counting is irregular and comes up constantly in shops, ages and time. The site has the numbers and the noun plurals, but no drill that combines them.

| Ask | Answer | Rule |
|---|---|---|
| two houses | `juj dyur` | 2: `juj` + plural (the dual `darayn` for a few words) |
| three books | `tlata d l-ktub` | 3–10: number + `d` + definite plural |
| eleven books | `7dach l-ktab` | 11+: number + singular (`-ch` / `-chr` before the noun) |
| a hundred dirhams | `mya derhem` | |

- Data: `nouns.json` plurals plus `numbers-data.js`. A few nouns need a flag for the dual (`yumayn`, `3amayn`, `chehrayn`, `merratayn`).
- Same quiz engine as Numbers. Misses are weighted by number band (2, 3–10, 11+), so whichever rule someone gets wrong comes back.
- The reverse drill (`tlata d l-wlad` → how many and what) is cheap to add.

### 2. Money in rials (S)

Prices are often given in rials (1 dirham = 20 rials), and that confuses every learner at the market. It's a natural extension of Numbers.

- "`mitayn ryal`: how many dirhams?" → 10. "15 dh in rials?" → `tlt mya ryal`.
- Three levels: round amounts, amounts with francs/centimes, and spoken prices (`rb3 alaf ryal` = 200 dh).
- Data: numbers only. Some regions, the north for one, count differently, so keep it to Casablanca/Rabat usage.

### 3. Imperatives (M)

Commands (`sir`, `aji`, `kul`, `sber`, `ma tmchich`) are among the first things heard, and the Verbs page has no imperative.

- Forms: m, f, pl, and the negative (`ma tktebch`, `ma tktebich`, `ma tktebuch`). The stem comes from the present (`tkteb` → `kteb`).
- Irregulars need a hand list: `aji`/`ajiw`, `kul`, `ghiyyed`, `sir` vs `mchi`, `ara` (give), `hak` (take), `jib`. Hollow and final-vowel verbs follow from `build_verbs.py`'s verb types.
- Add it as a fourth tense on Verbs and Fill in the blank, rather than a new page. The example generator would need imperative sentences (`--ids` rerun).

### 4. "This / that" and "there is" (S)

Demonstratives and existentials with noun agreement. The nouns page already knows gender, number and the article, so this is mostly frames:

| Frame | Example |
|---|---|
| this X | `had d-dar`, `had l-ktab` (one `had` for all, + article) |
| this one (m/f/pl) | `hada`, `hadi`, `hadu` |
| that X / that one | `dak l-weld`, `dik l-bent`, `duk n-nas`; `hadak`, `hadik`, `haduk` |
| there is / isn't | `kayn atay`, `kayna l-khubza`, `kaynin n-nas`; `ma kaynch` |
| I have / don't have | `3endi tumubil`, `ma 3endich l-weqt` |

- `kayn`/`kayna`/`kaynin` agree with the noun; the drill reuses the agreement logic from Adjectives.
- Fits as new modes on the Nouns page, or as a "Sentences: building blocks" page together with idea 6.

### 5. Object endings on verbs (M)

`cheftu`, `chefthum`, `3titu l-ktab`, `qultlha`, `ma cheftuch`. These may be the most common verb forms in speech, and the site has none.

- Direct object: the same endings as possessives (`-u/-h`, `-ha`, `-na`, `-kum`, `-hum`, `-ni`, `-k`). Vowel changes at the join: `chefti` + `ha` → `cheftiha`, `kla` + `u` → `klah`.
- Indirect object: `-li`, `-lek`, `-lu`, `-lha`... (`gal-lu`, `jab-lha`).
- Negation wraps the whole block: `ma cheftuhach`.
- Data: verb paradigms exist; the join rules are a generator in the style of `build_verbs.py`. A small test table of known forms keeps it honest. Pick high-frequency transitive verbs only (`chaf`, `3ta`, `qal`, `3ref`, `jab`, `kla`, `chra`, `bgha`, `3iyyet`, `sowwel`).

### 6. Word order: build the sentence (S)

Give the English and a set of shuffled Darija word tiles, and the learner taps them into order. It turns the 33k sentences into a production drill for free.

- Source: the Sentences data, filtered to 3–8 words, with filters by kind (verb, preposition, place).
- One or two distractor tiles from the same sentence's paradigm (`kteb`/`ktebt`, `dyali`/`dyalek`) make it a grammar check rather than a puzzle.
- Accept any order that matches another known sentence with the same English (rare), otherwise the stored one.
- Typed mode later: translate to Darija, checked with `norm()` and a word-level diff.

### 7. Comparatives and superlatives (M)

`kber men`, `sgher`, `7sen`, `ktar`, `qell`, `ghla`, `rkhes`, `bkhes`; `l-kber`, `7sen wa7ed`. They follow the adjective work in #66–68.

- Data: an elative form for each adjective where one exists (about 40 of the 176). The rest use `ktar` + adjective (`m3esseb ktar men`).
- Frames: "X is bigger than Y" with two nouns of the same topic, "the biggest X".

### 8. Negation transform (S)

Make a sentence negative: `kanakul` → `ma kanakulch`, `huwa mrid` → `huwa machi mrid`, `kayn` → `ma kaynch`, `3endi` → `ma 3endich`, `ghadi nmchi` → `ma ghadich nmchi`, plus the `ma ... 7ta 7aja` / `7ta wa7ed` forms.

- The verb examples already come in positive/negative pairs (`neg: true`), so the verb part needs no new data.
- The value is in mixing the cases: `ma...ch` for verbs, `kayn`/`3end` and prepositions with endings; `machi` for adjectives, nouns and the future. That mix is the usual learner mistake.

### 9. Everyday situations (M–L)

Short phrase sets by situation: greetings and politeness (`la bas?`, `bslama`, `allah ykhellik`, `bsse77tek`), taxi, café, market and bargaining (`b ch7al?`, `ghali bezzaf`, `nqes chwiya`), directions, at home, on the phone.

- A drill in the Time & place style, plus a "what do you say when…" mode: the situation in English, choose or type the phrase.
- Data: hand-written, about 15–25 phrases per situation, with notes on register. This is the part most worth having a speaker review.

### 10. Mixed daily review (S, infrastructure)

One page that pulls the heaviest-weighted items from every drill's saved weights into one 20-question session. The weights are already stored per drill (`quiz.js`); this needs a registry so each drill can rebuild a question from its saved key.

- Gives the site the "come back tomorrow" loop without accounts.
- Show a per-drill count of weak items on the home page.

### 11. Reading Arabic script (S)

Show a word in Arabic only and ask for the arabizi or the meaning. Every word on the site already has both scripts. Useful for signs, menus and WhatsApp.

- Levels: single nouns, then short phrases, then sentences.
- Grade the typed arabizi with `norm()`, which already accepts `ou`/`u` and extra `e`.

### 12. Participles (M)

`ana mchi`, `hiya jaya`, `7na msafrin`, `huwa na3es`, `ana fahem`, `3ref`/`3aref`: the participle is how Darija says "I'm going", "I understand" and "I'm sitting".

- About 30 verbs whose participle is in everyday use. Built from the verb type (`kteb` → `kateb`, `chaf` → `chayef`, `mcha` → `mchi`, `ja` → `jay`), with `m3ellem`-style forms for derived verbs listed by hand.
- Meaning is the hard part: for motion verbs a participle means "on the way", for others it means a state (`kayen`, `galess`). The drill should give the English per verb rather than a rule.

### Not now

- **Listening:** there's no good Darija text-to-speech. Browser `ar-*` voices read Modern Standard Arabic, which would teach the wrong pronunciation. Revisit with recorded audio.
- **Dialogues with comprehension questions:** model-written dialogues need heavy review. Better once idea 9 exists and a speaker can check it.
- **Speech input:** same problem as listening.

## Suggested order

1. **Counting things** and **money in rials**: data exists, the payoff is immediate, and the rules are a known pain point.
2. **Demonstratives / there is** and **negation transform**: small, and they reuse the agreement code.
3. **Imperatives**: needs the irregular list and example sentences, and is high value.
4. **Word order** from existing sentences: the first production drill.
5. **Object endings**: the biggest grammar gap, and needs a careful generator and tests.
6. **Mixed daily review**: worth doing once there are more drills to mix.
7. **Comparatives**, **situations**, **participles**, **Arabic reading**, as data gets written.

Every drill should keep the site's conventions: canonical spelling through `spelling.py`, Arabic shown next to arabizi, configurable subsets, misses weighted by trait, and offline support (add new files to `CORE` in `sw.js`).
