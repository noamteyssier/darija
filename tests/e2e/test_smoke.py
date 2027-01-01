"""Every page loads, renders its header, and raises no console errors or failed requests.

Run: uv run --with pytest --with playwright pytest tests/e2e
First time: uv run --with playwright playwright install chromium
"""
import pytest
from playwright.sync_api import expect, sync_playwright

PAGES = ["index.html", "mix.html", "verbs.html", "match.html", "blank.html", "nouns.html", "adjectives.html", "prepositions.html", "numbers.html", "words.html", "questions.html", "order.html", "sentences.html", "dictionary.html", "rules.html", "progress.html"]
VIEWPORTS = {"desktop": {"width": 1280, "height": 800}, "mobile": {"width": 375, "height": 812}}


@pytest.fixture(scope="module")
def browser():
    with sync_playwright() as p:
        b = p.chromium.launch()
        yield b
        b.close()


@pytest.mark.parametrize("size", VIEWPORTS)
@pytest.mark.parametrize("name", PAGES)
def test_page_loads_clean(browser, base_url, name, size):
    page = browser.new_page(viewport=VIEWPORTS[size])
    problems = []
    page.on("console", lambda m: m.type == "error" and problems.append("console: " + m.text))
    page.on("pageerror", lambda e: problems.append("pageerror: " + str(e)))
    page.on("requestfailed", lambda r: problems.append("failed: " + r.url))
    page.on("response", lambda r: r.status >= 400 and problems.append(f"{r.status}: {r.url}"))
    # Keep the test offline: fonts are the only external requests.
    page.route(
        lambda url: not url.startswith(base_url),
        lambda route: route.fulfill(status=200, body=""),
    )

    page.goto(f"{base_url}/{name}", wait_until="networkidle")

    assert page.locator("#top .brand").count() == 1, "header did not render"
    assert page.locator('#top nav a[aria-current="page"]').count() == (0 if name == "index.html" else 1)
    overflow = page.evaluate("document.documentElement.scrollWidth > document.documentElement.clientWidth")
    assert not overflow, "horizontal scroll"
    assert not problems, "\n".join(problems)
    page.close()


def test_negative_verb_drill(browser, base_url):
    page = browser.new_page()
    page.route(lambda url: not url.startswith(base_url), lambda route: route.fulfill(status=200, body=""))
    page.goto(f"{base_url}/verbs.html", wait_until="networkidle")
    page.click("#setup > summary")
    page.click('.seg[data-group="polarity"] button[data-val="neg"]')
    page.click('.seg[data-group="script"] button[data-val="latin"]')
    for _ in range(12):
        assert "negative" in page.locator('[data-q="chip"]').inner_text().lower()
        page.locator(".opt").first.click()
        answer = page.locator(".opt.right").inner_text()
        assert answer.startswith("ma ") and (answer.rstrip().endswith("ch") or " ghadich " in answer), answer
        page.click('[data-q="next"]')
    page.close()


def test_prepositions_drill(browser, base_url):
    page = browser.new_page()
    page.route(lambda url: not url.startswith(base_url), lambda route: route.fulfill(status=200, body=""))
    page.goto(f"{base_url}/prepositions.html", wait_until="networkidle")

    # Module 1: Where is it? A sentence with the preposition blanked, never two right options.
    assert page.locator(".module").count() == 4
    for _ in range(40):
        assert "___" in page.locator('[data-q="ask"]').inner_text()
        opts = page.locator(".opt").all_inner_texts()
        assert len(opts) == 4 and len(set(opts)) == 4, opts
        page.locator(".opt").first.click()
        assert page.locator(".opt.right").count() == 1
        page.click('[data-q="next"]')

    # Module 2: Pronoun endings
    page.click("#setup > summary")
    page.click('.module[data-id="endings"]')
    assert page.locator("#pronBox").is_visible()
    assert page.locator(".opt").count() >= 3
    page.locator(".opt").first.click()
    assert page.locator(".table").count() >= 1  # formTable is shown after answering
    page.click('[data-q="next"]')

    # Module 3: Verb collocations
    page.click('.module[data-id="collocations"]')
    assert page.locator(".opt").count() >= 3
    page.locator(".opt").first.click()
    assert page.locator('[data-q="next"]').is_visible()

    # Module 4: Idioms
    page.click('.module[data-id="idioms"]')
    assert page.locator(".opt").count() >= 3
    page.locator(".opt").first.click()
    assert page.locator('[data-q="next"]').is_visible()

    page.close()


def test_pwa_installable_and_offline(browser, base_url):
    ctx = browser.new_context()
    page = ctx.new_page()
    page.route(lambda url: not url.startswith(base_url), lambda route: route.fulfill(status=200, body=""))
    page.goto(f"{base_url}/index.html", wait_until="networkidle")

    manifest = page.evaluate("fetch(document.querySelector('link[rel=manifest]').href).then(r => r.json())")
    assert manifest["display"] == "standalone" and len(manifest["icons"]) >= 3
    page.evaluate("navigator.serviceWorker.ready")
    page.reload(wait_until="networkidle")  # now controlled by the worker

    ctx.set_offline(True)
    page.goto(f"{base_url}/verbs.html", wait_until="load")
    assert page.locator("#top .brand").count() == 1
    ctx.close()


def test_adjective_drill(browser, base_url):
    """Every question has a blank, its answer among the options, and a form table after answering."""
    page = browser.new_page()
    page.route(lambda url: not url.startswith(base_url), lambda route: route.fulfill(status=200, body=""))
    page.goto(f"{base_url}/adjectives.html", wait_until="networkidle")
    page.click("#setup > summary")
    page.click('.seg[data-group="script"] button[data-val="latin"]')
    for name in ["Everyday", "Extended"]:
        page.click(f'#levels button:has-text("{name}")')
    for _ in range(20):
        assert "___" in page.locator('[data-q="ask"]').inner_text()
        assert page.locator(".opt").count() == 4
        assert page.locator('.opt[data-ok="1"]').count() == 1
        page.locator(".opt").first.click()
        assert page.locator('[data-q="after"] .row.asked').count() == 1
        page.click('[data-q="next"]')
    page.click('.seg[data-group="number"] button[data-val="pl"]')
    for _ in range(10):
        page.locator(".opt").first.click()
        assert page.locator('[data-q="after"] .row.asked .p').inner_text() in ("plural", "the + pl.")
        page.click('[data-q="next"]')
    page.close()


@pytest.mark.parametrize("kind", ["verb", "noun", "adj"])
def test_match_word_types(browser, base_url, kind):
    page = browser.new_page()
    problems = []
    page.on("pageerror", lambda e: problems.append(str(e)))
    page.route(lambda url: not url.startswith(base_url), lambda route: route.fulfill(status=200, body=""))
    page.goto(f"{base_url}/match.html", wait_until="networkidle")
    page.click("#setup > summary")
    page.click(f'.seg[data-group="type"] button[data-val="{kind}"]')
    label = {"verb": "Verb set", "noun": "Noun set", "adj": "Adjective set"}[kind]
    assert page.locator("#setLabel").text_content() == label
    assert page.locator("#topics button").count() > 1
    for direction in ["en-ar", "ar-en"]:
        page.click(f'.seg[data-group="dir"] button[data-val="{direction}"]')
        for _ in range(5):
            assert page.locator(".opt").count() == 4
            page.locator(".opt").first.click()
            assert page.locator(".opt.right").count() == 1
            page.click('[data-q="next"]')
    page.reload(wait_until="networkidle")
    assert page.locator(f'.seg[data-group="type"] button[data-val="{kind}"]').get_attribute("aria-pressed") == "true"
    assert not problems, "\n".join(problems)
    page.close()


def test_type_across_drills(browser, base_url):
    page = browser.new_page(viewport=VIEWPORTS["mobile"])
    page.route(lambda url: not url.startswith(base_url), lambda route: route.fulfill(status=200, body=""))
    page.goto(f"{base_url}/numbers.html")
    page.click("#setup > summary")
    page.click('[data-val="type"]')
    page.click('[data-val="ar-en"]')
    for field in ("#loN", "#hiN"):
        page.fill(field, "11")
        page.locator(field).blur()
    page.click("#done")
    for attempt, result in [("1", "bad"), ("11", "good"), ("١١", "good")]:
        page.fill("#response", attempt)
        page.click('[data-q="check"]')
        assert page.locator(".fb." + result).is_visible()
        page.click('[data-q="next"]')

    page.click("#setup > summary")
    page.click('[data-val="fractions"]')
    page.click("#done")
    fractions = {"nus": "1/2", "tlt": "1/3", "rub3": "1/4", "khums": "1/5", "tmn": "1/8"}
    page.fill("#response", fractions[page.locator(".word .lat").inner_text()])
    page.click('[data-q="check"]')
    assert page.locator(".fb.good").is_visible()

    for drill in ("match", "nouns", "verbs", "prepositions", "words", "adjectives", "blank", "questions", "order"):
        page.goto(f"{base_url}/{drill}.html")
        page.wait_for_selector("#response")
        assert not page.locator(".opts").is_visible()
        page.click("#setup > summary")
        assert page.locator('[data-val="type"]').get_attribute("aria-pressed") == "true"
        if drill == "match":
            assert not page.locator("#choiceCount").is_visible()
            page.click('[data-val="choose"]')
            assert page.locator("#choiceCount").is_visible()
            page.click('[data-val="type"]')
        page.click("#done")
        page.fill("#response", "test response")
        page.click('[data-q="check"]')
        assert page.locator('[data-q="next"]').is_visible()
    page.close()


def test_home_practice(browser, base_url):
    page = browser.new_page(viewport=VIEWPORTS["mobile"])
    page.route(lambda url: not url.startswith(base_url), lambda route: route.fulfill(status=200, body=""))
    page.goto(base_url)
    assert page.locator("#practice a").count() == 11
    assert page.locator(".reference a").count() == 4
    assert page.locator("#resume").get_attribute("href") == "match.html"
    page.click('[href="numbers.html"]')
    page.locator(".opt").first.click()
    page.click(".brand")
    # The static resume link exists before the module reads saved practice.
    expect(page.locator("#lesson")).to_have_text("Numbers")
    page.click("#resume")
    assert page.url.endswith("/numbers.html")
    page.close()


def test_round_and_review(browser, base_url):
    page = browser.new_page(viewport=VIEWPORTS["mobile"])
    page.route(lambda url: not url.startswith(base_url), lambda route: route.fulfill(status=200, body=""))
    page.goto(f"{base_url}/numbers.html")
    page.click("#setup > summary")
    page.click('[data-group="roundSize"] [data-val="5"]')
    page.click("#done")
    prompts = []
    for i in range(5):
        prompts.append(page.locator(".word").inner_text())
        page.locator(f'.opt[data-ok="{int(i != 1)}"]').first.click()
        page.click('[data-q="next"]')
    assert len(set(prompts)) == 5
    assert "4 of 5" in page.locator(".finish").inner_text()
    page.click('[data-q="retry"]')
    assert page.locator(".word").inner_text() == prompts[1]
    page.click('.opt[data-ok="1"]')
    page.click('[data-q="next"]')
    assert "1 of 1" in page.locator(".finish").inner_text()
    assert page.locator('[data-q="retry"]').is_hidden()
    page.click('[data-q="again"]')
    assert page.locator(".round").inner_text() == "Question 1 of 5"
    assert page.locator('[data-s="total"]').inner_text() == "6"
    page.close()


def test_round_active_time(browser, base_url):
    page = browser.new_page(viewport=VIEWPORTS["mobile"])
    page.route(lambda url: not url.startswith(base_url), lambda route: route.fulfill(status=200, body=""))
    # Separate the question clock from real browser/network delays.
    page.add_init_script("""window.ms = 0; performance.now = () => window.ms;
        document.addEventListener('toggle', e => {
          if (e.target.id === 'setup') window.settingsOpen = e.target.open;
        }, true);
        window.background = hidden => {
          Object.defineProperty(document, 'hidden', {value: hidden, configurable: true});
          document.dispatchEvent(new Event('visibilitychange'));
        };""")
    page.goto(f"{base_url}/numbers.html")
    page.click("#setup > summary")
    page.click('[data-group="roundSize"] [data-val="5"]')
    page.click("#done")
    page.wait_for_function("window.settingsOpen === false")
    first = page.locator(".word").inner_text()
    page.evaluate("ms += 800")
    page.click("#setup > summary")
    page.wait_for_function("window.settingsOpen === true")
    page.evaluate("ms += 6000")
    page.click('[data-val="latin"]')
    page.click("#done")
    page.wait_for_function("window.settingsOpen === false")
    page.evaluate("ms += 200; background(true); ms += 9000; background(false)")
    for i in range(5):
        page.evaluate("ms += 1000")
        page.locator(f'.opt[data-ok="{int(i != 1)}"]').first.click()
        elapsed = page.locator('[data-q="duration"]')
        assert elapsed.inner_text() == ("2.0s" if i == 0 else "1.0s")
        page.evaluate("ms += 30000")
        page.click('[data-q="next"]')
    assert page.locator('[data-q="pace"]').inner_text() == "6.0s total · 1.2s average"
    assert page.locator(".times li").count() == 5
    assert page.locator(".timed-prompt").first.inner_text() == first
    assert page.locator(".miss-time").count() == 1
    assert page.evaluate("document.body.scrollWidth <= innerWidth")
    page.click('[data-q="retry"]')
    page.evaluate("ms += 3500")
    page.click('.opt[data-ok="1"]')
    page.click('[data-q="next"]')
    assert page.locator('[data-q="pace"]').inner_text() == "3.5s total · 3.5s average"
    page.goto(f"{base_url}/progress.html")
    page.wait_for_selector("#roundTimes summary")
    assert page.locator("#roundTimes summary").count() == 2
    assert "Review" in page.locator("#roundTimes summary").first.inner_text()
    page.locator("#roundTimes summary").last.click()
    assert page.locator("#roundTimes details[open] li").count() == 5
    assert page.evaluate("document.body.scrollWidth <= innerWidth")
    page.close()


@pytest.mark.parametrize("perfect", [True, False])
def test_slowest_review(browser, base_url, perfect):
    page = browser.new_page(viewport=VIEWPORTS["mobile"])
    page.route(lambda url: not url.startswith(base_url), lambda route: route.fulfill(status=200, body=""))
    page.add_init_script("window.ms = 0; performance.now = () => window.ms")
    page.goto(f"{base_url}/numbers.html")
    page.click("#setup > summary")
    page.click('[data-group="roundSize"] [data-val="5"]')
    page.click("#done")
    page.wait_for_function("!document.querySelector('#setup').open")
    prompts = []
    for i, seconds in enumerate([1, 5, 2, 4, 3]):
        prompts.append(page.locator(".word").inner_text())
        page.evaluate("n => ms += n * 1000", seconds)
        page.locator(f'.opt[data-ok="{int(perfect or i != 1)}"]').first.click()
        page.click('[data-q="next"]')
    if perfect:
        assert page.locator('[data-q="include"]').is_hidden()
        assert "3 slowest" in page.locator('[data-q="retry"]').inner_text()
    else:
        page.check('[data-q="slow"]')
        assert "4 questions" in page.locator('[data-q="retry"]').inner_text()
    page.click('[data-q="retry"]')
    order = [1, 3, 4] if perfect else [1, 3, 4, 2]
    for i in order:
        assert page.locator(".word").inner_text() == prompts[i]
        page.evaluate("n => ms += n", {1: 6000 if not perfect else 500, 3: 3960}.get(i, 500))
        page.locator(f'.opt[data-ok="{int(perfect or i != 4)}"]').first.click()
        page.click('[data-q="next"]')
    assert page.locator(".prior").count() == len(order)
    assert "5.0s" in page.locator(".prior").first.inner_text()
    assert page.locator('[data-q="retry"]').is_hidden() == perfect
    expected = ["2 of 3"] if perfect else ["1 of 1", "1 of 3"]
    assert page.locator(".review-results dd").all_text_contents() == expected
    assert page.evaluate("document.body.scrollWidth <= innerWidth")
    # 3.96s displays as 4.0s. The slower correction counts, the faster miss doesn't.
    if not perfect:
        page.click('[data-q="retry"]')
        assert page.locator(".word").inner_text() == prompts[4]
        page.evaluate("ms += 800")
        page.click('.opt[data-ok="1"]')
        page.click('[data-q="next"]')
        assert page.locator(".prior").inner_text() == "Previous attempt · Incorrect · 0.5s"
        assert page.locator(".review-results dd").all_text_contents() == ["1 of 1"]

    page.goto(f"{base_url}/progress.html")
    page.reload()
    entries = page.locator("#roundTimes details")
    for i, counts in enumerate([expected] if perfect else [["1 of 1"], expected]):
        entry = entries.nth(i)
        entry.locator("summary").click()
        assert entry.locator(".review-results dd").all_text_contents() == counts
    assert page.evaluate("document.body.scrollWidth <= innerWidth")

    # Simulate a review saved before previous correctness was recorded.
    page.evaluate("""() => {
        const data = JSON.parse(localStorage['darija:numbers']);
        data.rounds[0].times.forEach(row => delete row.previousGood);
        localStorage['darija:numbers'] = JSON.stringify(data);
    }""")
    page.reload()
    entries.first.locator("summary").click()
    assert entries.first.locator(".review-results").count() == 0
    assert entries.first.locator(".prior").first.inner_text() == (
        "Previous attempt · 5.0s" if perfect else "Previous attempt · 0.5s"
    )
    page.close()
