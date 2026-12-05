//! Darija Drills, native: the verb conjugation drill rendered with GPUI.
//! Keys: 1-4 pick an answer, Enter/Space next, E switches table/examples, S cycles the script.

mod data;
mod drill;

use gpui::{
    div, prelude::*, px, rgb, size, App, Application, Bounds, ClickEvent, Context, Div, FocusHandle, KeyDownEvent,
    Rgba, SharedString, TitlebarOptions, Window, WindowBounds, WindowOptions,
};

use data::{Form, Tense, VerbData, PRON};
use drill::{Drill, Polarity, Question, Script, Settings, TenseSet};

// Gruvbox dark, the same tokens as assets/style.css.
mod c {
    pub const BG: u32 = 0x282828;
    pub const SURFACE: u32 = 0x32302f;
    pub const FG: u32 = 0xebdbb2;
    pub const MUTED: u32 = 0xa89984;
    pub const LINE: u32 = 0x504945;
    pub const ACCENT: u32 = 0xfabd2f;
    pub const ACCENT_FG: u32 = 0x282828;
    pub const HI: u32 = 0x45403d;
    pub const GOOD: u32 = 0xb8bb26;
    pub const GOOD_BG: u32 = 0x34381b;
    pub const BAD: u32 = 0xfb4934;
    pub const BAD_BG: u32 = 0x4a2522;
    pub const WEAK: u32 = 0xfe8019;
    pub const INFO: u32 = 0x83a598;
}

fn col(x: u32) -> Rgba {
    rgb(x)
}

#[cfg(target_os = "macos")]
const ARABIC_FONT: &str = "Geeza Pro";
#[cfg(target_os = "windows")]
const ARABIC_FONT: &str = "Segoe UI";
#[cfg(not(any(target_os = "macos", target_os = "windows")))]
const ARABIC_FONT: &str = "Noto Naskh Arabic";

#[derive(Clone, Copy, PartialEq)]
enum After {
    Table,
    Examples,
}

struct DrillView {
    drill: Drill,
    question: Option<Question>,
    /// Index of the option clicked, once answered.
    picked: Option<usize>,
    after: After,
    focus: FocusHandle,
}

impl DrillView {
    fn new(drill: Drill, cx: &mut Context<Self>) -> Self {
        let mut v = DrillView { drill, question: None, picked: None, after: After::Table, focus: cx.focus_handle() };
        v.next();
        v
    }

    fn next(&mut self) {
        self.question = self.drill.next_question();
        self.picked = None;
        if let Some(q) = &self.question {
            let id = self.drill.data.verbs[q.item.verb].id.clone();
            self.drill.data.examples(&id); // warm the cache before the answer is shown
        }
    }

    fn choose(&mut self, i: usize, cx: &mut Context<Self>) {
        let Some(q) = &self.question else { return };
        if self.picked.is_some() || i >= q.options.len() {
            return;
        }
        let good = q.options[i] == q.answer;
        self.picked = Some(i);
        self.after = if good { After::Examples } else { After::Table };
        let q = self.question.take().unwrap();
        self.drill.grade(&q, good);
        self.question = Some(q);
        cx.notify();
    }

    fn settings_changed(&mut self, cx: &mut Context<Self>) {
        self.drill.rebuild_pool();
        self.drill.save();
        self.next();
        cx.notify();
    }

    fn on_key(&mut self, ev: &KeyDownEvent, _: &mut Window, cx: &mut Context<Self>) {
        let k = ev.keystroke.key.as_str();
        match k {
            "1" | "2" | "3" | "4" => self.choose(k.parse::<usize>().unwrap() - 1, cx),
            "enter" | "space" | "right" if self.picked.is_some() => {
                self.next();
                cx.notify();
            }
            "e" if self.picked.is_some() => {
                self.after = if self.after == After::Table { After::Examples } else { After::Table };
                cx.notify();
            }
            "s" => {
                self.drill.settings.script = match self.drill.settings.script {
                    Script::Both => Script::Latin,
                    Script::Latin => Script::Arabic,
                    Script::Arabic => Script::Both,
                };
                self.drill.save();
                cx.notify();
            }
            _ => {}
        }
    }

    // ---- small building blocks ----

    /// A word in the chosen script(s): arabizi left, Arabic right.
    fn word(&self, f: &Form, lat_size: f32) -> Div {
        let script = self.drill.settings.script;
        let mut row = div().flex().flex_row().flex_wrap().items_baseline().gap_x(px(lat_size * 0.6)).min_w_0();
        if script != Script::Arabic {
            row = row.child(div().text_size(px(lat_size)).child(SharedString::from(f.lat.clone())));
        }
        if script != Script::Latin {
            row = row.child(
                div().font_family(ARABIC_FONT).text_size(px(lat_size * 1.15)).text_color(col(c::MUTED)).child(SharedString::from(f.ar.clone())),
            );
        }
        row
    }

    fn seg<T: Copy + PartialEq + 'static>(
        &self,
        id: &'static str,
        label: &'static str,
        options: &[(T, &'static str)],
        current: T,
        set: fn(&mut Settings, T),
        cx: &mut Context<Self>,
    ) -> Div {
        let buttons = options.iter().enumerate().map(|(i, &(val, text))| {
            let on = val == current;
            div()
                .id(SharedString::from(format!("{id}-{i}")))
                .flex_1()
                .px_2()
                .py_1()
                .rounded_md()
                .text_center()
                .text_sm()
                .cursor_pointer()
                .when(on, |d| d.bg(col(c::ACCENT)).text_color(col(c::ACCENT_FG)))
                .when(!on, |d| d.hover(|s| s.bg(col(c::HI))))
                .child(text)
                .on_click(cx.listener(move |this, _: &ClickEvent, _, cx| {
                    set(&mut this.drill.settings, val);
                    this.settings_changed(cx);
                }))
        }).collect::<Vec<_>>();
        div()
            .flex()
            .flex_col()
            .gap_1()
            .child(div().text_xs().text_color(col(c::MUTED)).child(label))
            .child(div().flex().flex_row().gap_1().p_1().rounded_lg().bg(col(c::BG)).border_1().border_color(col(c::LINE)).children(buttons))
    }

    fn chip(id: SharedString, text: SharedString, small: SharedString, on: bool) -> gpui::Stateful<Div> {
        div()
            .id(id)
            .flex()
            .flex_row()
            .items_center()
            .gap_1()
            .px_2()
            .py_1()
            .rounded_full()
            .border_1()
            .text_sm()
            .cursor_pointer()
            .border_color(col(if on { c::ACCENT } else { c::LINE }))
            .when(on, |d| d.bg(col(c::HI)))
            .hover(|s| s.bg(col(c::HI)))
            .child(text)
            .child(div().text_xs().text_color(col(c::MUTED)).child(small))
    }

    fn sidebar(&self, cx: &mut Context<Self>) -> impl IntoElement {
        let s = &self.drill.settings;
        let levels: Vec<(String, String)> = self.drill.data.levels.iter().map(|(k, v)| (k.clone(), v.clone())).collect();
        let level_chips = levels.into_iter().map(|(lv, name)| {
            let on = s.levels.contains(&lv);
            let n = self.drill.verbs_in_level(&lv);
            Self::chip(SharedString::from(format!("lv-{lv}")), name.into(), n.to_string().into(), on).on_click(cx.listener(
                move |this, _: &ClickEvent, _, cx| {
                    let l = &mut this.drill.settings.levels;
                    if let Some(k) = l.iter().position(|x| *x == lv) {
                        if l.len() > 1 {
                            l.remove(k);
                        }
                    } else {
                        l.push(lv.clone());
                    }
                    this.settings_changed(cx);
                },
            ))
        }).collect::<Vec<_>>();
        let pron_chips = PRON.iter().enumerate().map(|(i, p)| {
            let on = s.prons.contains(&i);
            Self::chip(SharedString::from(format!("pr-{i}")), p.lat.into(), p.en.into(), on).on_click(cx.listener(
                move |this, _: &ClickEvent, _, cx| {
                    let ps = &mut this.drill.settings.prons;
                    if let Some(k) = ps.iter().position(|x| *x == i) {
                        if ps.len() > 1 {
                            ps.remove(k);
                        }
                    } else {
                        ps.push(i);
                        ps.sort();
                    }
                    this.settings_changed(cx);
                },
            ))
        }).collect::<Vec<_>>();

        div()
            .flex()
            .flex_col()
            .gap_4()
            .w(px(280.))
            .flex_none()
            .p_5()
            .bg(col(c::SURFACE))
            .border_r_1()
            .border_color(col(c::LINE))
            .child(
                div()
                    .flex()
                    .flex_col()
                    .child(div().text_xl().font_weight(gpui::FontWeight::BOLD).text_color(col(c::ACCENT)).child("Darija Drills"))
                    .child(div().text_sm().text_color(col(c::MUTED)).child("Verbs · native preview")),
            )
            .child(self.seg(
                "tense",
                "Tense",
                &[(TenseSet::Past, "Past"), (TenseSet::Pres, "Present"), (TenseSet::Fut, "Future"), (TenseSet::All, "All")],
                s.tense,
                |s, v| s.tense = v,
                cx,
            ))
            .child(self.seg(
                "pol",
                "Polarity",
                &[(Polarity::Pos, "Positive"), (Polarity::Neg, "Negative"), (Polarity::All, "Both")],
                s.polarity,
                |s, v| s.polarity = v,
                cx,
            ))
            .child(self.seg(
                "script",
                "Script  (S)",
                &[(Script::Latin, "Arabizi"), (Script::Arabic, "عربي"), (Script::Both, "Both")],
                s.script,
                |s, v| s.script = v,
                cx,
            ))
            .child(
                div()
                    .flex()
                    .flex_col()
                    .gap_1()
                    .child(div().text_xs().text_color(col(c::MUTED)).child("Verb set"))
                    .child(div().flex().flex_row().flex_wrap().gap_1().children(level_chips)),
            )
            .child(
                div()
                    .flex()
                    .flex_col()
                    .gap_1()
                    .child(div().text_xs().text_color(col(c::MUTED)).child(format!("Pronouns ({} of 8)", s.prons.len())))
                    .child(div().flex().flex_row().flex_wrap().gap_1().children(pron_chips)),
            )
            .child(div().flex_1())
            .child(
                div()
                    .text_xs()
                    .text_color(col(c::MUTED))
                    .child("1–4 answer · Enter next · E table/examples · S script"),
            )
    }

    fn stats(&self) -> impl IntoElement {
        let [r, t] = self.drill.today();
        let all = self.drill.saved.all;
        let acc = if all[1] > 0 { format!("{}%", 100 * all[0] / all[1]) } else { "–".into() };
        let weak = self.drill.weak_traits();
        let stat = |label: &'static str, val: String, color: u32| {
            div()
                .flex()
                .flex_row()
                .gap_1()
                .child(div().text_color(col(c::MUTED)).child(label))
                .child(div().font_weight(gpui::FontWeight::BOLD).text_color(col(color)).child(val))
        };
        div()
            .flex()
            .flex_row()
            .flex_wrap()
            .gap_4()
            .text_sm()
            .child(stat("Today", format!("{r}/{t}"), c::FG))
            .child(stat("Streak", self.drill.streak.to_string(), c::ACCENT))
            .child(stat("Best", self.drill.saved.best.to_string(), c::FG))
            .child(stat("Weak", weak.len().to_string(), if weak.is_empty() { c::FG } else { c::WEAK }))
            .child(stat("All time", format!("{} · {acc}", all[1]), c::FG))
            .child(div().text_color(col(c::MUTED)).child(format!("{} in this set", self.drill.pool_len())))
    }

    fn after_panel(&mut self, q: &Question, cx: &mut Context<Self>) -> Div {
        let v_id = self.drill.data.verbs[q.item.verb].id.clone();
        let v_lat = self.drill.data.verbs[q.item.verb].lat.clone();
        let item = q.item;
        let tab = |this: &Self, id: &'static str, label: &'static str, which: After, cx: &mut Context<Self>| {
            let on = this.after == which;
            div()
                .id(id)
                .px_3()
                .py_1()
                .rounded_md()
                .text_sm()
                .cursor_pointer()
                .when(on, |d| d.bg(col(c::HI)).text_color(col(c::ACCENT)))
                .child(label)
                .on_click(cx.listener(move |this, _: &ClickEvent, _, cx| {
                    this.after = which;
                    cx.notify();
                }))
        };
        let tabs = div().flex().flex_row().gap_1().child(tab(self, "tab-table", "Conjugation", After::Table, cx)).child(tab(
            self,
            "tab-ex",
            "Examples",
            After::Examples,
            cx,
        ));

        let body = match self.after {
            After::Table => {
                let title = format!(
                    "{v_lat} · {}{}",
                    item.t.label().to_lowercase(),
                    if item.neg { " · negative" } else { "" }
                );
                let rows = q.table.iter().enumerate().map(|(i, f)| {
                    div()
                        .flex()
                        .flex_row()
                        .items_center()
                        .px_3()
                        .py_1()
                        .rounded_md()
                        .when(i == item.p, |d| d.bg(col(c::HI)))
                        .child(div().w(px(80.)).text_sm().text_color(col(c::MUTED)).child(PRON[i].lat))
                        .child(self.word(f, 17.))
                });
                div().flex().flex_col().child(div().text_xs().text_color(col(c::MUTED)).pb_1().child(title)).children(rows)
            }
            After::Examples => {
                let script = self.drill.settings.script;
                let mut ex: Vec<_> = self.drill.data.examples(&v_id).to_vec();
                // Same person and polarity first, the drilled tense on top (as exampleTable does on the web).
                let rank = |e: &data::Example| {
                    let same = e.p == item.p && e.neg == item.neg;
                    if same && e.t == item.t {
                        0
                    } else if same {
                        1
                    } else if e.p == item.p {
                        2
                    } else if e.t == item.t {
                        3
                    } else {
                        4
                    }
                };
                ex.sort_by_key(rank);
                if ex.first().map(|e| rank(e) <= 1).unwrap_or(false) {
                    ex.retain(|e| rank(e) <= 1);
                }
                ex.truncate(4);
                if ex.is_empty() {
                    div().text_sm().text_color(col(c::MUTED)).child("No example sentences for this verb yet.")
                } else {
                    div().flex().flex_col().gap_3().children(ex.into_iter().map(move |e| {
                        let tag = format!(
                            "{} · {}{}",
                            e.t.label().to_lowercase(),
                            PRON[e.p].lat,
                            if e.neg { " · negative" } else { "" }
                        );
                        div()
                            .flex()
                            .flex_col()
                            .gap(px(2.))
                            .child(div().text_xs().text_color(col(c::MUTED)).child(tag))
                            .when(script != Script::Arabic, |d| d.child(div().child(e.lat.clone())))
                            .when(script != Script::Latin, |d| {
                                d.child(div().font_family(ARABIC_FONT).text_size(px(18.)).child(e.ar.clone()))
                            })
                            .child(div().text_sm().text_color(col(c::INFO)).child(e.en.clone()))
                    }))
                }
            }
        };
        div().flex().flex_col().gap_3().pt_2().border_t_1().border_color(col(c::LINE)).child(tabs).child(body)
    }

    fn card(&mut self, cx: &mut Context<Self>) -> Div {
        let Some(q) = self.question.take() else {
            return div().text_color(col(c::MUTED)).child("Nothing in this set yet. Pick at least one level.");
        };
        let v = &self.drill.data.verbs[q.item.verb];
        let (t, neg, p) = (q.item.t, q.item.neg, q.item.p);
        let chip_color = match t {
            Tense::Past => c::INFO,
            Tense::Pres => c::GOOD,
            Tense::Fut => c::WEAK,
        };
        let chip = div()
            .flex()
            .flex_row()
            .gap_2()
            .items_center()
            .px_3()
            .py(px(2.))
            .rounded_full()
            .border_1()
            .border_color(col(chip_color))
            .text_color(col(chip_color))
            .text_sm()
            .child(format!("{}{}", t.label(), if neg { " · negative" } else { "" }))
            .child(div().font_family(ARABIC_FONT).child(format!("{}{}", t.ar(), if neg { " منفي" } else { "" })));
        let head = div()
            .flex()
            .flex_row()
            .items_center()
            .gap_3()
            .child(chip)
            .child(div().text_color(col(c::MUTED)).child(v.gloss()));
        let word = self.word(&Form::new(v.lat.clone(), v.ar.clone()), 44.).font_weight(gpui::FontWeight::BOLD);
        let pron = &PRON[p];
        let ask = div()
            .flex()
            .flex_row()
            .items_baseline()
            .gap_2()
            .text_size(px(22.))
            .child(self.word(&Form::new(pron.lat, pron.ar), 22.).text_color(col(c::ACCENT)))
            .child(div().text_color(col(c::MUTED)).child(format!("({})", pron.en)));

        let answered = self.picked.is_some();
        let opts = q.options.iter().enumerate().map(|(i, o)| {
            let is_answer = *o == q.answer;
            let picked = self.picked == Some(i);
            let (bg, border) = if answered && is_answer {
                (c::GOOD_BG, c::GOOD)
            } else if picked {
                (c::BAD_BG, c::BAD)
            } else {
                (c::SURFACE, c::LINE)
            };
            div()
                .id(SharedString::from(format!("opt-{i}")))
                .flex()
                .flex_row()
                .items_center()
                .gap_3()
                .px_4()
                .py_3()
                .rounded_lg()
                .border_1()
                .bg(col(bg))
                .border_color(col(border))
                .when(!answered, |d| d.cursor_pointer().hover(|s| s.border_color(col(c::ACCENT))))
                .child(
                    div()
                        .flex()
                        .flex_none()
                        .items_center()
                        .justify_center()
                        .size(px(22.))
                        .rounded_md()
                        .bg(col(c::BG))
                        .text_xs()
                        .text_color(col(c::MUTED))
                        .child((i + 1).to_string()),
                )
                .child(self.word(o, 20.).flex_1())
                .on_click(cx.listener(move |this, _: &ClickEvent, _, cx| this.choose(i, cx)))
        }).collect::<Vec<_>>();
        let grid = div().grid().grid_cols(2).gap_3().children(opts);

        let mut card = div()
            .flex()
            .flex_col()
            .gap_5()
            .p_6()
            .rounded_xl()
            .bg(col(c::SURFACE))
            .border_1()
            .border_color(col(c::LINE))
            .child(head)
            .child(word)
            .child(ask)
            .child(grid);

        if let Some(i) = self.picked {
            let good = q.options[i] == q.answer;
            let fb = div()
                .flex()
                .flex_row()
                .items_center()
                .justify_between()
                .px_4()
                .py_3()
                .rounded_lg()
                .bg(col(if good { c::GOOD_BG } else { c::BAD_BG }))
                .child(
                    div()
                        .flex()
                        .flex_row()
                        .items_center()
                        .gap_3()
                        .child(
                            div()
                                .font_weight(gpui::FontWeight::BOLD)
                                .text_color(col(if good { c::GOOD } else { c::BAD }))
                                .child(if good { "Correct" } else { "Not quite. It is:" }),
                        )
                        .when(!good, |d| d.child(self.word(&q.answer, 20.))),
                )
                .child(
                    div()
                        .id("next")
                        .px_4()
                        .py_1()
                        .rounded_md()
                        .bg(col(c::ACCENT))
                        .text_color(col(c::ACCENT_FG))
                        .font_weight(gpui::FontWeight::BOLD)
                        .cursor_pointer()
                        .child("Next  ↵")
                        .on_click(cx.listener(|this, _: &ClickEvent, _, cx| {
                            this.next();
                            cx.notify();
                        })),
                );
            card = card.child(fb);
            if let Some(note) = self.drill.data.verbs[q.item.verb].note.clone() {
                card = card.child(div().text_sm().text_color(col(c::MUTED)).child(note));
            }
            card = card.child(self.after_panel(&q, cx));
        }
        self.question = Some(q);
        card
    }
}

impl Render for DrillView {
    fn render(&mut self, window: &mut Window, cx: &mut Context<Self>) -> impl IntoElement {
        if !self.focus.is_focused(window) {
            window.focus(&self.focus);
        }
        let card = self.card(cx);
        div()
            .track_focus(&self.focus)
            .on_key_down(cx.listener(Self::on_key))
            .flex()
            .flex_row()
            .size_full()
            .bg(col(c::BG))
            .text_color(col(c::FG))
            .child(self.sidebar(cx))
            .child(
                div()
                    .id("main")
                    .flex_1()
                    .overflow_y_scroll()
                    .child(div().flex().flex_col().gap_4().max_w(px(760.)).p_8().child(self.stats()).child(card)),
            )
    }
}

fn main() {
    let data = match VerbData::load(&data::data_dir()) {
        Ok(d) => d,
        Err(e) => {
            eprintln!("Could not load verb data: {e:#}\nRun from the repo, or set DARIJA_DATA to its data/ folder.");
            std::process::exit(1);
        }
    };
    let drill = Drill::new(data);

    Application::new().run(move |cx: &mut App| {
        let bounds = Bounds::centered(None, size(px(1120.), px(820.)), cx);
        cx.open_window(
            WindowOptions {
                window_bounds: Some(WindowBounds::Windowed(bounds)),
                titlebar: Some(TitlebarOptions { title: Some("Darija Drills".into()), ..Default::default() }),
                ..Default::default()
            },
            |_, cx| cx.new(|cx| DrillView::new(drill, cx)),
        )
        .expect("open window");
        cx.on_window_closed(|cx| cx.quit()).detach();
        cx.activate(true);
    });
}
