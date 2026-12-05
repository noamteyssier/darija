//! The verb drill: pool, weighted pick, grading and saved progress.
//! A port of assets/verbs.js + assets/quiz.js. Misses weigh traits (pronoun, tense, verb kind, polarity),
//! and an item's weight is the square root of the product of its traits' weights, as on the web.

use std::collections::{BTreeMap, HashSet};
use std::path::PathBuf;

use rand::seq::SliceRandom;
use rand::Rng;
use serde::{Deserialize, Serialize};

use crate::data::{half_negations, negate, Form, Tense, Verb, VerbData};

#[derive(Clone, Copy, PartialEq, Eq, Serialize, Deserialize, Debug)]
#[serde(rename_all = "lowercase")]
pub enum TenseSet {
    Past,
    Pres,
    Fut,
    All,
}

#[derive(Clone, Copy, PartialEq, Eq, Serialize, Deserialize, Debug)]
#[serde(rename_all = "lowercase")]
pub enum Polarity {
    Pos,
    Neg,
    All,
}

#[derive(Clone, Copy, PartialEq, Eq, Serialize, Deserialize, Debug)]
#[serde(rename_all = "lowercase")]
pub enum Script {
    Latin,
    Arabic,
    Both,
}

/// Same shape as the web's `darija:verbs-set` + `darija:prefs`.
#[derive(Clone, Serialize, Deserialize, Debug)]
#[serde(default)]
pub struct Settings {
    pub tense: TenseSet,
    pub polarity: Polarity,
    pub levels: Vec<String>,
    pub prons: Vec<usize>,
    pub script: Script,
}

impl Default for Settings {
    fn default() -> Self {
        Settings { tense: TenseSet::All, polarity: Polarity::All, levels: vec!["1".into()], prons: (0..8).collect(), script: Script::Both }
    }
}

/// Same shape as the web's `darija:verbs` (weights, traits, best, all, misses).
#[derive(Clone, Serialize, Deserialize, Default, Debug)]
#[serde(default)]
pub struct Saved {
    pub traits: BTreeMap<String, f64>,
    pub best: u32,
    pub all: [u32; 2],
    pub misses: Vec<Miss>,
}

#[derive(Clone, Serialize, Deserialize, Debug)]
pub struct Miss {
    pub q: String,
    pub lat: String,
    pub ar: String,
    pub t: u64,
}

#[derive(Serialize, Deserialize, Default)]
#[serde(default)]
struct Store {
    settings: Settings,
    verbs: Saved,
    /// { "2026-12-05": { "verbs": [right, total] } }, like `darija:history`.
    history: BTreeMap<String, BTreeMap<String, [u32; 2]>>,
}

fn store_path() -> PathBuf {
    dirs::data_dir().unwrap_or_else(std::env::temp_dir).join("darija-drills").join("progress.json")
}

#[derive(Clone, Copy, PartialEq, Eq, Debug)]
pub struct Item {
    pub verb: usize,
    pub t: Tense,
    pub p: usize,
    pub neg: bool,
}

impl Item {
    fn traits(&self, v: &Verb) -> [String; 4] {
        [format!("p{}", self.p), format!("t{}", self.t.key()), format!("k{}", v.kind), format!("n{}", self.neg as u8)]
    }
}

pub struct Question {
    pub item: Item,
    pub answer: Form,
    /// Up to four choices, shuffled; one is the answer.
    pub options: Vec<Form>,
    /// The full table for the drilled tense and polarity, shown after answering.
    pub table: Vec<Form>,
}

pub struct Drill {
    pub data: VerbData,
    pub settings: Settings,
    pub saved: Saved,
    history: BTreeMap<String, BTreeMap<String, [u32; 2]>>,
    pub streak: u32,
    pool: Vec<Item>,
    last: Option<Item>,
}

impl Drill {
    pub fn new(data: VerbData) -> Self {
        let store: Store = std::fs::read_to_string(store_path()).ok().and_then(|t| serde_json::from_str(&t).ok()).unwrap_or_default();
        let mut d = Drill { data, settings: store.settings, saved: store.verbs, history: store.history, streak: 0, pool: vec![], last: None };
        d.rebuild_pool();
        d
    }

    pub fn save(&self) {
        let store = Store { settings: self.settings.clone(), verbs: self.saved.clone(), history: self.history.clone() };
        let path = store_path();
        if let Some(dir) = path.parent() {
            let _ = std::fs::create_dir_all(dir);
        }
        if let Ok(json) = serde_json::to_string_pretty(&store) {
            let _ = std::fs::write(path, json);
        }
    }

    pub fn rebuild_pool(&mut self) {
        let ts: Vec<Tense> = match self.settings.tense {
            TenseSet::All => Tense::ALL.to_vec(),
            TenseSet::Past => vec![Tense::Past],
            TenseSet::Pres => vec![Tense::Pres],
            TenseSet::Fut => vec![Tense::Fut],
        };
        let ns: &[bool] = match self.settings.polarity {
            Polarity::All => &[false, true],
            Polarity::Pos => &[false],
            Polarity::Neg => &[true],
        };
        self.pool.clear();
        for (vi, v) in self.data.verbs.iter().enumerate() {
            if !self.settings.levels.contains(&v.level.to_string()) {
                continue;
            }
            for &t in &ts {
                for &p in &self.settings.prons {
                    for &neg in ns {
                        self.pool.push(Item { verb: vi, t, p, neg });
                    }
                }
            }
        }
    }

    pub fn pool_len(&self) -> usize {
        self.pool.len()
    }

    pub fn verbs_in_level(&self, level: &str) -> usize {
        self.data.verbs.iter().filter(|v| v.level.to_string() == level).count()
    }

    fn trait_w(&self, t: &str) -> f64 {
        self.saved.traits.get(t).copied().unwrap_or(1.0)
    }

    fn weight(&self, it: &Item) -> f64 {
        it.traits(&self.data.verbs[it.verb]).iter().map(|t| self.trait_w(t)).product::<f64>().sqrt()
    }

    /// Traits that are high and clearly above the rest of their kind (the "Weak" stat).
    pub fn weak_traits(&self) -> Vec<String> {
        let mut by_kind: BTreeMap<char, Vec<(String, f64)>> = BTreeMap::new();
        let mut seen = HashSet::new();
        for it in &self.pool {
            for t in it.traits(&self.data.verbs[it.verb]) {
                if seen.insert(t.clone()) {
                    let w = self.trait_w(&t);
                    by_kind.entry(t.chars().next().unwrap()).or_default().push((t, w));
                }
            }
        }
        let mut out = vec![];
        for ws in by_kind.values() {
            let mean = ws.iter().map(|x| x.1).sum::<f64>() / ws.len() as f64;
            out.extend(ws.iter().filter(|(_, w)| *w > 1.5 && *w > 1.5 * mean).map(|(t, _)| t.clone()));
        }
        out
    }

    fn pick(&self) -> Option<Item> {
        let cs: Vec<&Item> = self.pool.iter().filter(|c| Some(**c) != self.last).collect();
        if cs.is_empty() {
            return self.pool.first().copied();
        }
        let total: f64 = cs.iter().map(|c| self.weight(c)).sum();
        let mut r = rand::thread_rng().gen::<f64>() * total;
        for c in &cs {
            r -= self.weight(c);
            if r <= 0.0 {
                return Some(**c);
            }
        }
        cs.last().map(|c| **c)
    }

    pub fn next_question(&mut self) -> Option<Question> {
        let item = self.pick()?;
        self.last = Some(item);
        let v = &self.data.verbs[item.verb];
        let other = if item.t == Tense::Pres { Tense::Past } else { Tense::Pres };
        let forms = |t: Tense| -> Vec<Form> {
            let par = v.tense(t);
            (0..8).map(|j| par.form(j)).map(|f| if item.neg { negate(&f, t) } else { f }).collect()
        };
        let table = forms(item.t);
        let answer = table[item.p].clone();
        let mut rng = rand::thread_rng();
        // Likeliest mix-ups first: half-negations, then the same tense, then the other tense.
        let mut cands: Vec<Form> = vec![];
        if item.neg {
            cands.extend(half_negations(&v.tense(item.t).form(item.p), item.t));
        }
        let mut same = table.clone();
        same.shuffle(&mut rng);
        let mut oth = forms(other);
        oth.shuffle(&mut rng);
        cands.extend(same);
        cands.extend(oth);
        let mut seen = HashSet::from([answer.lat.clone()]);
        let mut options = vec![answer.clone()];
        for c in cands {
            if options.len() >= 4 {
                break;
            }
            if seen.insert(c.lat.clone()) {
                options.push(c);
            }
        }
        options.shuffle(&mut rng);
        Some(Question { item, answer, options, table })
    }

    pub fn grade(&mut self, q: &Question, good: bool) {
        let v = &self.data.verbs[q.item.verb];
        for t in q.item.traits(v) {
            let w = self.trait_w(&t);
            self.saved.traits.insert(t, if good { (w * 0.9).max(0.3) } else { (w + 1.0).min(8.0) });
        }
        if good {
            self.streak += 1;
            self.saved.best = self.saved.best.max(self.streak);
        } else {
            self.streak = 0;
            let now = std::time::SystemTime::now().duration_since(std::time::UNIX_EPOCH).map(|d| d.as_millis() as u64).unwrap_or(0);
            let p = &crate::data::PRON[q.item.p];
            self.saved.misses.insert(0, Miss { q: p.en.to_string(), lat: q.answer.lat.clone(), ar: q.answer.ar.clone(), t: now });
            self.saved.misses.truncate(30);
        }
        self.saved.all[0] += good as u32;
        self.saved.all[1] += 1;
        let day = self.history.entry(today()).or_default().entry("verbs".into()).or_insert([0, 0]);
        day[0] += good as u32;
        day[1] += 1;
        self.save();
    }

    pub fn today(&self) -> [u32; 2] {
        self.history.get(&today()).and_then(|d| d.get("verbs")).copied().unwrap_or([0, 0])
    }
}

/// Local date as YYYY-MM-DD without pulling in a date crate (UTC; good enough for a prototype).
fn today() -> String {
    let secs = std::time::SystemTime::now().duration_since(std::time::UNIX_EPOCH).map(|d| d.as_secs() as i64).unwrap_or(0);
    let days = secs.div_euclid(86_400);
    // Civil-from-days (Howard Hinnant).
    let z = days + 719_468;
    let era = z.div_euclid(146_097);
    let doe = z - era * 146_097;
    let yoe = (doe - doe / 1460 + doe / 36_524 - doe / 146_096) / 365;
    let doy = doe - (365 * yoe + yoe / 4 - yoe / 100);
    let mp = (5 * doy + 2) / 153;
    let d = doy - (153 * mp + 2) / 5 + 1;
    let m = if mp < 10 { mp + 3 } else { mp - 9 };
    let y = yoe + era * 400 + (m <= 2) as i64;
    format!("{y:04}-{m:02}-{d:02}")
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::data::data_dir;

    #[test]
    fn questions_have_the_answer_and_distinct_options() {
        let mut d = Drill::new(VerbData::load(&data_dir()).unwrap());
        d.settings = Settings::default();
        d.rebuild_pool();
        assert!(d.pool_len() > 0);
        for _ in 0..200 {
            let q = d.next_question().unwrap();
            assert_eq!(q.options.iter().filter(|o| **o == q.answer).count(), 1);
            let lats: HashSet<_> = q.options.iter().map(|o| &o.lat).collect();
            assert_eq!(lats.len(), q.options.len());
        }
    }
}
