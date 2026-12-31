"""Per-word results: every drill counts its answers for the dictionary entries it tests, by exercise."""
import json

import pytest
from playwright.sync_api import sync_playwright

DRILLS = ["match", "verbs", "blank", "nouns", "adjectives", "prepositions", "numbers", "words", "questions", "order"]
NO_WORDS = {"preps-idioms"}  # idioms are phrases, not dictionary entries


@pytest.fixture(scope="module")
def browser():
    with sync_playwright() as p:
        b = p.chromium.launch()
        yield b
        b.close()


def open_page(ctx, base_url, name):
    page = ctx.new_page()
    page.route(lambda url: not url.startswith(base_url), lambda route: route.fulfill(status=200, body=""))
    page.goto(f"{base_url}/{name}", wait_until="networkidle")
    return page


def saved(page, name):
    return json.loads(page.evaluate("k => localStorage.getItem('darija:' + k)", name) or "null")


def answer(page):
    """Answer the question on screen (right or wrong) and go on."""
    if page.locator(".bank .wtile").count():
        page.locator(".bank .wtile").first.click()
        page.click('[data-q="build"]')
    else:
        page.locator(".opt").first.click()
    page.click('[data-q="next"]')


def test_every_drill_counts_real_words(browser, base_url):
    ctx = browser.new_context()
    drills = set()
    for name in DRILLS:
        page = open_page(ctx, base_url, name + ".html")
        page.click("#setup > summary")
        if name == "numbers":
            page.fill("#hiN", "20")  # numbers with their own entry
            page.press("#hiN", "Tab")
        for i in range(max(1, page.locator(".module").count())):
            if page.locator(".module").count():
                page.locator(".module").nth(i).click()
            for _ in range(4):
                answer(page)
        page.close()

    page = open_page(ctx, base_url, "dictionary.html")
    words = saved(page, "wordstats")["words"]
    drills = {k for k in saved(page, "history")["days"].popitem()[1]}
    labels = set(page.evaluate("async () => Object.keys((await import('./assets/wordstats.js')).EXERCISES)"))
    assert drills - NO_WORDS == labels == {n for by in words.values() for n in by}
    while page.locator("#more").is_visible():
        page.click("#more")
    known = set(page.evaluate("() => [...document.querySelectorAll('#list .vitem')].map(e => e.dataset.key)"))
    assert set(words) <= known, set(words) - known
    ctx.close()


def test_dictionary_shows_results_by_exercise(browser, base_url):
    ctx = browser.new_context()
    page = open_page(ctx, base_url, "dictionary.html#verbs/mcha")
    assert "has not come up" in page.locator(".vitem.open .vbody").inner_text()
    page.evaluate("""() => localStorage.setItem('darija:wordstats', JSON.stringify({ words: {
      'verbs/mcha': { verbs: [6, 10], match: [3, 3] }, 'verbs/chaf': { match: [0, 1] } } }))""")
    page.reload(wait_until="networkidle")
    rows = [" ".join(r.split()) for r in page.locator(".yours .row").all_inner_texts()]
    assert rows == ["Matching 100% 3 of 3", "Conjugation 60% 6 of 10", "All exercises 69% 9 of 13"]
    ctx.close()


def test_right_wrong_and_reset(browser, base_url):
    ctx = browser.new_context()
    page = open_page(ctx, base_url, "match.html")
    for right in [True, False, True]:
        page.locator(f'.opt[data-ok="{int(right)}"]').first.click()
        page.click('[data-q="next"]')
    page.evaluate("""() => { const w = JSON.parse(localStorage.getItem('darija:wordstats'));
      w.words['verbs/kteb'] = { ...w.words['verbs/kteb'], verbs: [1, 1] }; localStorage.setItem('darija:wordstats', JSON.stringify(w)); }""")
    got = [by["match"] for by in saved(page, "wordstats")["words"].values() if "match" in by]
    assert (sum(r for r, _ in got), sum(t for _, t in got)) == (2, 3)
    page.reload(wait_until="networkidle")
    page.click("#practiceHelp > summary")
    page.click('[data-q="reset"]')
    page.click('[data-q="reset"]')
    assert saved(page, "wordstats")["words"] == {"verbs/kteb": {"verbs": [1, 1]}}, "only this drill is forgotten"
    ctx.close()
