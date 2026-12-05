//! Verb data, read from the same `data/` folder the website uses (built by scripts/build_verbs.py).
//! Mirrors assets/verbs-data.js: the future is derived here, negation wraps the form in ma ... ch.

use std::collections::{BTreeMap, HashMap};
use std::path::{Path, PathBuf};

use anyhow::{Context as _, Result};
use serde::Deserialize;

pub struct Pron {
    pub lat: &'static str,
    pub ar: &'static str,
    pub en: &'static str,
}

pub const PRON: [Pron; 8] = [
    Pron { lat: "ana", ar: "أنا", en: "I" },
    Pron { lat: "nta", ar: "نتا", en: "you (m.)" },
    Pron { lat: "nti", ar: "نتي", en: "you (f.)" },
    Pron { lat: "huwa", ar: "هو", en: "he" },
    Pron { lat: "hiya", ar: "هي", en: "she" },
    Pron { lat: "7na", ar: "حنا", en: "we" },
    Pron { lat: "ntuma", ar: "نتوما", en: "you (pl.)" },
    Pron { lat: "huma", ar: "هوما", en: "they" },
];

#[derive(Clone, Copy, PartialEq, Eq, Hash, Debug, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum Tense {
    Past,
    Pres,
    Fut,
}

impl Tense {
    pub const ALL: [Tense; 3] = [Tense::Past, Tense::Pres, Tense::Fut];
    pub fn label(self) -> &'static str {
        match self {
            Tense::Past => "Past",
            Tense::Pres => "Present",
            Tense::Fut => "Future",
        }
    }
    pub fn ar(self) -> &'static str {
        match self {
            Tense::Past => "ماضي",
            Tense::Pres => "مضارع",
            Tense::Fut => "مستقبل",
        }
    }
    pub fn key(self) -> &'static str {
        match self {
            Tense::Past => "past",
            Tense::Pres => "pres",
            Tense::Fut => "fut",
        }
    }
}

/// One word in both scripts.
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct Form {
    pub lat: String,
    pub ar: String,
}

impl Form {
    pub fn new(lat: impl Into<String>, ar: impl Into<String>) -> Self {
        Form { lat: lat.into(), ar: ar.into() }
    }
}

#[derive(Deserialize, Clone, Debug)]
pub struct Paradigm {
    pub lat: Vec<String>,
    pub ar: Vec<String>,
}

impl Paradigm {
    pub fn form(&self, p: usize) -> Form {
        Form::new(self.lat[p].clone(), self.ar[p].clone())
    }
}

#[derive(Deserialize, Clone, Debug)]
pub struct Verb {
    pub id: String,
    pub lat: String,
    pub ar: String,
    pub en: String,
    pub kind: String,
    #[serde(default)]
    pub prep: Option<String>,
    #[serde(default)]
    pub note: Option<String>,
    pub level: u8,
    #[serde(default)]
    #[allow(dead_code)] // for a topic filter, as on the web
    pub topics: Vec<String>,
    pub past: Paradigm,
    pub pres: Paradigm,
    /// Not in the JSON: ghadi + the present without ka-.
    #[serde(skip)]
    pub fut: Option<Paradigm>,
}

impl Verb {
    pub fn tense(&self, t: Tense) -> &Paradigm {
        match t {
            Tense::Past => &self.past,
            Tense::Pres => &self.pres,
            Tense::Fut => self.fut.as_ref().expect("future is built on load"),
        }
    }
    pub fn gloss(&self) -> String {
        match &self.prep {
            Some(p) => format!("to {} (+ {p})", self.en),
            None => format!("to {}", self.en),
        }
    }
}

#[derive(Deserialize, Clone, Debug)]
pub struct Example {
    pub t: Tense,
    pub p: usize,
    #[serde(default)]
    pub neg: bool,
    pub lat: String,
    pub ar: String,
    pub en: String,
}

#[derive(Deserialize)]
pub struct VerbData {
    pub levels: BTreeMap<String, String>,
    #[allow(dead_code)]
    pub topics: BTreeMap<String, String>,
    pub verbs: Vec<Verb>,
    #[serde(skip)]
    root: PathBuf,
    #[serde(skip)]
    examples: HashMap<String, Vec<Example>>,
}

/// The repo's `data/` folder: $DARIJA_DATA, else `data/` next to the crate (the website's copy).
pub fn data_dir() -> PathBuf {
    if let Ok(p) = std::env::var("DARIJA_DATA") {
        return PathBuf::from(p);
    }
    Path::new(env!("CARGO_MANIFEST_DIR")).join("../data")
}

fn strip_first_char(s: &str) -> &str {
    let mut c = s.chars();
    c.next();
    c.as_str()
}

impl VerbData {
    pub fn load(root: &Path) -> Result<Self> {
        let path = root.join("verbs.json");
        let text = std::fs::read_to_string(&path).with_context(|| format!("reading {}", path.display()))?;
        let mut data: VerbData = serde_json::from_str(&text).context("parsing verbs.json")?;
        for v in &mut data.verbs {
            v.fut = Some(Paradigm {
                lat: v.pres.lat.iter().map(|f| format!("ghadi {}", f.strip_prefix("ka").unwrap_or(f))).collect(),
                ar: v.pres.ar.iter().map(|f| format!("غادي {}", strip_first_char(f))).collect(),
            });
        }
        data.root = root.to_path_buf();
        Ok(data)
    }

    /// Example sentences for a verb (data/examples/<id>.json), cached; empty when the file is missing.
    pub fn examples(&mut self, id: &str) -> &[Example] {
        let root = &self.root;
        self.examples.entry(id.to_string()).or_insert_with(|| {
            std::fs::read_to_string(root.join("examples").join(format!("{id}.json")))
                .ok()
                .and_then(|t| serde_json::from_str(&t).ok())
                .unwrap_or_default()
        })
    }
}

// Negation wraps the verb: ma + form + ch (ma ktebtch). The future's ghadi takes the ch: ma ghadich nkteb.
fn ma(x: &Form) -> Form {
    Form::new(format!("ma {}", x.lat), format!("ما {}", x.ar))
}
fn ch(x: &Form, t: Tense) -> Form {
    if t == Tense::Fut {
        Form::new(x.lat.replacen("ghadi ", "ghadich ", 1), x.ar.replacen("غادي ", "غاديش ", 1))
    } else {
        Form::new(format!("{}ch", x.lat), format!("{}ش", x.ar))
    }
}
pub fn negate(x: &Form, t: Tense) -> Form {
    ma(&ch(x, t))
}
/// The two half-negations learners produce by mistake: ma without ch, and ch without ma.
pub fn half_negations(x: &Form, t: Tense) -> [Form; 2] {
    [ma(x), ch(x, t)]
}

/// Typed-answer matching, as in common.js `norm`: ignores schwa, doubled letters and spaces.
#[allow(dead_code)]
pub fn norm(s: &str) -> String {
    let s = s.to_lowercase().replace('š', "sh").replace('x', "kh").replace('ġ', "gh").replace(['н', 'ḥ'], "7");
    let s = s.replace("ch", "sh").replace("ou", "u").replace('9', "q").replace('e', "");
    let s: String = s
        .chars()
        .map(|c| match c {
            'أ' | 'إ' | 'آ' | 'ى' => 'ا',
            'ة' => 'ه',
            'ڭ' | 'گ' => 'ك',
            c => c,
        })
        .filter(|c| c.is_ascii_lowercase() || c.is_ascii_digit() || ('\u{0621}'..='\u{064A}').contains(c) || ('\u{0671}'..='\u{06FF}').contains(c))
        .collect();
    let mut out = String::with_capacity(s.len());
    for c in s.chars() {
        if !out.ends_with(c) {
            out.push(c);
        }
    }
    out
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn loads_and_builds_future() {
        let d = VerbData::load(&data_dir()).unwrap();
        assert!(d.verbs.len() > 500);
        let kteb = d.verbs.iter().find(|v| v.id == "kteb").unwrap();
        assert_eq!(kteb.tense(Tense::Fut).lat[0], "ghadi nkteb");
        assert!(kteb.tense(Tense::Fut).ar[0].starts_with("غادي ن"));
    }

    #[test]
    fn negation() {
        let f = Form::new("ktebt", "كتبت");
        assert_eq!(negate(&f, Tense::Past), Form::new("ma ktebtch", "ما كتبتش"));
        let fut = Form::new("ghadi nkteb", "غادي نكتب");
        assert_eq!(negate(&fut, Tense::Fut).lat, "ma ghadich nkteb");
    }

    #[test]
    fn typed_matching() {
        assert_eq!(norm("Ketbat"), norm("ktbat"));
        assert_eq!(norm("kanchuf"), norm("kanshuf"));
        assert_eq!(norm("ma ktebtch"), norm("maktbtsh"));
    }
}
