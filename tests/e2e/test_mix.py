"""A mixed round draws on several drills, credits each of them, and is kept as one round."""
from playwright.sync_api import expect, sync_playwright

STORE = """() => Object.fromEntries(Object.keys(localStorage).filter(k => k.startsWith('darija:'))
  .map(k => [k.slice(7), JSON.parse(localStorage.getItem(k))]))"""


def answer(page, good):
    page.wait_for_selector('.opt:not(:disabled), [data-q="build"]')
    if page.locator(".opt").count():
        page.click(f'.opt[data-ok="{int(good)}"]')
    else:  # word order: one tile alone is always wrong
        page.locator(".bank .wtile").first.click()
        page.click('[data-q="build"]')
        good = False
    return good


def run_round(page, size, good):
    labels, results = [], []
    for i in range(size):
        step = page.locator('[data-q="step"]').inner_text()
        assert step.startswith(f"Question {i + 1} of {size} · "), step
        labels.append(step.split(" · ", 1)[1])
        assert page.locator('[data-q="meter"]').bounding_box()["width"] > 40
        results.append(answer(page, good(i)))
        page.click('[data-q="next"]')
    return labels, results


def test_mixed_round(base_url):
    with sync_playwright() as p:
        browser = p.chromium.launch()
        page = browser.new_page(viewport={"width": 375, "height": 812})
        page.route(lambda url: not url.startswith(base_url), lambda r: r.fulfill(body=""))
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.on("console", lambda m: m.type == "warning" and errors.append(m.text))
        page.goto(base_url)
        page.click('#practice a[href="mix.html"]')
        labels, results = run_round(page, 10, lambda i: i != 4)
        assert len(set(labels)) >= 5
        assert all(a != b for a, b in zip(labels, labels[1:]))

        # Every answer is in exactly one drill's record, in the history, and in the one mixed round.
        store = page.evaluate(STORE)
        mix = store["mix"]
        drills = {k: v for k, v in store.items() if k != "mix" and "all" in v}
        total = [sum(results), 10]
        assert mix["all"] == total
        assert [sum(d["all"][i] for d in drills.values()) for i in (0, 1)] == total
        days = next(iter(store["history"]["days"].values()))
        assert days == {k: v["all"] for k, v in drills.items()}
        assert {d["label"].split(" · ")[0] for d in drills.values()} == set(labels)
        assert sum(len(d["misses"]) for d in drills.values()) == results.count(False)
        assert mix["weights"] == {} and mix["misses"] == []
        assert [len(r["times"]) for r in mix["rounds"]] == [10]

        # Mistakes from different drills are retried together.
        page.click('[data-q="retry"]')
        expect(page.locator('[data-q="step"]')).to_contain_text(f"Review 1 of {results.count(False)}")

        # Home resumes the mix; Progress does not count its answers twice.
        page.goto(base_url)
        expect(page.locator("#lesson")).to_have_text("Mixed round")
        expect(page.locator("#lastRound")).to_contain_text("/10 correct")
        page.goto(base_url + "/progress.html")
        assert page.locator("#kpis .kpi").last.locator("b").inner_text() == "10"
        assert page.locator("#drills tbody tr").count() == len(drills)
        assert "Mixed round" in page.locator("#roundTimes").inner_text()
        assert errors == []
        browser.close()


def test_mix_follows_progress_and_settings(base_url):
    with sync_playwright() as p:
        browser = p.chromium.launch()
        page = browser.new_page()
        page.route(lambda url: not url.startswith(base_url), lambda r: r.fulfill(body=""))
        page.goto(base_url)
        # Only Numbers and Verbs; Numbers has one question, and Verbs asks one tense.
        page.evaluate("""() => {
          const put = (k, v) => localStorage.setItem('darija:' + k, JSON.stringify(v));
          put('mix-set', { roundSize: '5', off: ['match', 'blank', 'nouns', 'adjectives', 'prepositions', 'words', 'questions', 'order'] });
          put('numbers-set', { min: 7, max: 7 });
          put('verbs-set', { tense: 'past' });
          put('prefs', { roundSize: '0' });
        }""")
        page.goto(base_url + "/mix.html")
        page.wait_for_selector(".opt")
        assert page.locator("#selection").inner_text().startswith("2 of 10 exercises")
        labels, _ = run_round(page, 5, lambda i: True)
        assert sorted(labels) == ["Numbers"] + ["Verbs"] * 4
        store = page.evaluate(STORE)
        assert all("Past" in r["prompt"] or r["prompt"] == "7" for r in store["mix"]["rounds"][0]["times"])

        # The round length is the mix's own. With nothing picked there is nothing to start.
        page.click("#setup > summary")
        page.click('[data-group="roundSize"] [data-val="25"]')
        page.click('[data-group="script"] [data-val="latin"]')
        store = page.evaluate(STORE)
        assert (store["mix-set"]["roundSize"], store["prefs"]["roundSize"]) == ("25", "0")
        expect(page.locator('[data-q="step"]')).to_contain_text("Question 1 of 25")
        page.click("#kinds button:has-text('Numbers')")
        page.click("#kinds button:has-text('Verbs')")
        expect(page.locator('[data-q="empty"]')).to_be_visible()
        expect(page.locator("#done")).to_be_disabled()
        page.click("#kinds button:has-text('Question words')")
        expect(page.locator('[data-q="step"]')).to_contain_text("Question words")

        # Seeded, as a round is drawn at random.
        page.add_init_script("let s = 1; Math.random = () => (s = (s * 48271) % 2147483647) / 2147483647;")
        # A drill that is always missed comes up more than one always answered right.
        page.evaluate("""() => {
          const put = (k, v) => localStorage.setItem('darija:' + k, JSON.stringify(v));
          put('mix-set', { roundSize: '25', off: ['match', 'blank', 'nouns', 'adjectives', 'prepositions', 'words', 'order'] });
          put('numbers-set', { min: 1, max: 100 });
          put('numbers', { all: [0, 100] });
          put('verbs', { all: [100, 100] });
          for (const m of ['meanings', 'blank']) put('questions-' + m, { all: [100, 100] });
        }""")
        page.goto(base_url + "/mix.html")
        page.wait_for_selector(".opt")
        labels, _ = run_round(page, 25, lambda i: True)
        assert labels.count("Numbers") > labels.count("Verbs")
        browser.close()


def test_mix_keeps_other_tabs_and_waits_for_loading(base_url):
    with sync_playwright() as p:
        browser = p.chromium.launch()
        context = browser.new_context(service_workers="block")  # so the held request below is the page's own
        context.route(lambda url: not url.startswith(base_url), lambda r: r.fulfill(body=""))
        mix, verbs = context.new_page(), context.new_page()
        mix.goto(base_url)
        mix.evaluate("""() => localStorage.setItem('darija:mix-set', JSON.stringify({ roundSize: '5',
          off: ['match', 'blank', 'nouns', 'adjectives', 'prepositions', 'numbers', 'words', 'questions', 'order'] }))""")
        mix.goto(base_url + "/mix.html")
        mix.wait_for_selector(".opt")

        # Answers given in another tab since the mix was opened are kept.
        verbs.goto(base_url + "/verbs.html")
        for _ in range(3):
            verbs.click('.opt[data-ok="1"]')
            verbs.click('[data-q="next"]')
        mix.click('.opt[data-ok="1"]')
        store = mix.evaluate(STORE)
        assert store["verbs"]["all"] == [4, 4]
        assert next(iter(store["history"]["days"].values())) == {"verbs": [4, 4]}
        assert sum(w["verbs"][1] for w in store["wordstats"]["words"].values()) == 4
        # So is a reset.
        verbs.evaluate("localStorage.removeItem('darija:verbs')")
        mix.click('[data-q="next"]')
        mix.click('.opt[data-ok="1"]')
        assert mix.evaluate(STORE)["verbs"]["all"] == [1, 1]
        mix.click('[data-q="next"]')

        # While an exercise loads the old round is locked; switching it off again starts without it.
        held = []
        mix.route("**/data/sentences.json", lambda r: held.append(r))
        mix.click("#setup > summary")
        mix.click("#kinds button:has-text('Word order')")
        expect(mix.locator("#selection")).to_have_text("Loading exercises…")
        expect(mix.locator("#done")).to_be_disabled()
        assert mix.locator("#quiz").evaluate("el => el.inert")
        while not held:
            mix.wait_for_timeout(50)
        mix.click("#kinds button:has-text('Word order')")
        expect(mix.locator("#done")).to_be_enabled()
        mix.click("#done")
        mix.click('.opt[data-ok="1"]')
        mix.click('[data-q="next"]')
        with mix.expect_response("**/data/sentences.json"):
            held[0].continue_()
        mix.wait_for_timeout(500)
        expect(mix.locator('[data-q="step"]')).to_have_text("Question 2 of 5 · Verbs")
        browser.close()
