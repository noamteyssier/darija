"""Saved Numbers sessions are explicit, short and independent of Settings."""

import pytest
from playwright.sync_api import sync_playwright


@pytest.fixture
def page(base_url):
    with sync_playwright() as pw:
        browser = pw.chromium.launch()
        p = browser.new_page(viewport={"width": 320, "height": 800})
        p.route(lambda url: not url.startswith(base_url), lambda r: r.fulfill(body=""))
        p.add_init_script("window.ms = 0; performance.now = () => window.ms")
        p.goto(base_url)
        p.evaluate("""() => {
          localStorage['darija:numbers-set'] = JSON.stringify({min:1, max:1, dir:'en-ar'});
          localStorage['darija:numbers'] = JSON.stringify({savedMisses:{version:1, items:[
            {key:'stale'}, {key:'f|1/2|ar-en', ms:2300, style:'choose/both'}, {key:'42|en-ar'},
            ...[2,3,4,5].map(n => ({key:n+'|en-ar'}))
          ]}});
        }""")
        p.goto(base_url + "/numbers.html#saved-mistakes")
        p.wait_for_selector("#saved-mistakes")
        yield p
        browser.close()


def record(page):
    return page.evaluate("JSON.parse(localStorage['darija:numbers'])")


def answer(page, correct):
    page.evaluate("ms += 1200")
    page.locator(f'.opt[data-ok="{int(correct)}"]').first.click()
    page.click('[data-q="next"]')


def test_saved_session(page):
    assert "Review saved mistakes (6)" in page.inner_text("#saved-mistakes")
    assert page.locator(".word").inner_text() == "1"
    page.evaluate("ms += 9000")
    page.click("#saved-mistakes")
    assert page.inner_text(".round") == "Review 1 of 5"
    assert "another set" in page.inner_text(".gloss")
    assert "1/2" in page.inner_text('.opt[data-ok="1"]')
    assert page.evaluate("document.body.scrollWidth <= innerWidth")
    answer(page, True)
    assert page.inner_text(".word") == "42"
    answer(page, False)
    for _ in range(3):
        answer(page, True)
    data = record(page)
    assert data["all"] == [4, 5]
    assert [i["key"] for i in data["savedMisses"]["items"]] == ["42|en-ar", "5|en-ar"]
    (review,) = data["rounds"]
    assert review["review"]
    assert [r["ms"] for r in review["times"]] == [1200] * 5
    assert page.locator(".prior").all_text_contents() == ["Previous attempt · Incorrect · 2.3s"]
    assert page.inner_text(".review-results dd") == "4 of 5"
    page.click('[data-q="again"]')
    assert page.inner_text(".word") == "1"
    assert page.locator(".round").is_hidden()


def test_leave_and_finish(page):
    page.click("#saved-mistakes")
    answer(page, True)
    page.reload()
    assert "5" in page.inner_text("#saved-mistakes")
    assert not record(page).get("rounds")
    page.click("#saved-mistakes")
    for _ in range(5):
        answer(page, True)
    assert record(page)["all"] == [6, 6]
    assert not record(page)["savedMisses"]["items"]
    page.reload()
    page.wait_for_selector(".opt")
    assert page.locator("#saved-mistakes").is_hidden()


def test_switch_to_type_retains_correction_without_comparing_times(page):
    page.click("#setup > summary")
    page.click('[data-group="mode"] [data-val="type"]')
    page.click("#done")
    page.click("#saved-mistakes")
    page.fill("#response", "1/2")
    page.press("#response", "Enter")
    assert "was" not in page.inner_text('[data-q="duration"]')
    data = record(page)
    assert data["all"] == [1, 1]
    assert len(data["savedMisses"]["items"]) == 5
