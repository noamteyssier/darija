"""Numbers mistakes survive later visits independently of completed rounds."""

import pytest
from playwright.sync_api import sync_playwright


@pytest.fixture(scope="module")
def browser():
    with sync_playwright() as p:
        b = p.chromium.launch()
        yield b
        b.close()


@pytest.fixture
def page(browser, base_url):
    p = browser.new_page()
    p.route(lambda url: not url.startswith(base_url), lambda r: r.fulfill(body=""))
    p.add_init_script("window.ms = 0; performance.now = () => window.ms")
    p.goto(base_url)
    yield p
    p.close()


def saved(page):
    return page.evaluate("JSON.parse(localStorage['darija:numbers'])")


def restore(page, record):
    return page.evaluate(
        """async record => {
        const { savedNumbers } = await import('./assets/numbers-data.js');
        return savedNumbers(record);
    }""",
        record,
    )


def test_reconstruct_saved_numbers(page):
    whole = {"key": "42|en-ar", "ms": 123}
    fraction = {"key": "f|1/2|ar-en"}
    assert restore(page, {"misses": [{"q": "42"}]}) == []
    assert restore(page, {"savedMisses": {"version": 2, "items": [whole]}}) == []
    assert restore(page, {"savedMisses": {"version": 1, "items": "bad"}}) == []
    bad = ["-1|en-ar", "10001|ar-en", "1.5|en-ar", "42|unknown", "f|1/7|en-ar", "42|ar-en|x"]
    items = [None, whole, *({"key": k} for k in bad), fraction, whole]
    rows = restore(page, {"savedMisses": {"version": 1, "items": items}})
    assert len(rows) == 2
    assert rows[0]["item"] == {"key": whole["key"], "n": 42, "dir": "en-ar"}
    assert rows[0]["ms"] == 123
    assert rows[1].get("ms") is None
    assert rows[1]["item"]["key"] == fraction["key"]
    assert rows[1]["item"]["dir"] == "ar-en"
    assert rows[1]["item"]["f"]["sym"] == "1/2"
    assert all(r["good"] is False for r in rows)


def test_misses_move_to_front_and_expire(page, base_url):
    rounds = [{"at": t, "times": [{"prompt": "1", "ms": 500, "good": True}]} for t in range(5)]
    other = [{"key": "42|ar-en"}] + [{"key": f"{n}|en-ar"} for n in range(18)]
    items = [*other, {"key": "42|en-ar", "ms": 333}]
    page.evaluate(
        """record => {
        localStorage['darija:numbers'] = JSON.stringify(record);
        localStorage['darija:numbers-set'] = JSON.stringify({min: 42, max: 42});
        localStorage['darija:prefs'] = JSON.stringify({roundSize: '5'});
    }""",
        {"rounds": rounds, "savedMisses": {"version": 1, "items": items}},
    )
    page.goto(base_url + "/numbers.html")
    page.wait_for_selector(".opt")
    page.evaluate("ms += 1234")
    page.locator('.opt[data-ok="0"]').first.click()
    repeated = {"key": "42|en-ar", "ms": 1234, "style": "choose/both"}
    assert saved(page)["savedMisses"]["items"] == [repeated, *other]

    page.evaluate("localStorage['darija:numbers-set'] = JSON.stringify({min: 43, max: 43})")
    page.reload()
    page.wait_for_selector(".opt")
    page.evaluate("ms += 567")
    page.locator('.opt[data-ok="0"]').first.click()
    new = {"key": "43|en-ar", "ms": 567, "style": "choose/both"}
    assert saved(page)["savedMisses"]["items"] == [new, repeated, *other[:-1]]
    page.click('[data-q="next"]')
    page.click('.opt[data-ok="1"]')
    assert saved(page)["savedMisses"]["items"] == [repeated, *other[:-1]]
    assert saved(page)["rounds"] == rounds


def test_endless_fraction_backup_and_reset(page, base_url, tmp_path):
    page.evaluate("""() => {
        localStorage['darija:numbers'] = JSON.stringify({all: [2, 3]});
        localStorage['darija:numbers-set'] = JSON.stringify({kind:'fractions', dir:'ar-en'});
    }""")
    page.goto(base_url + "/numbers.html")
    sym = page.locator('.opt[data-ok="1"]').inner_text().split()[0]
    page.locator('.opt[data-ok="0"]').first.click()
    queue = {"version": 1, "items": [{"key": f"f|{sym}|ar-en"}]}
    assert saved(page)["savedMisses"] == queue
    assert saved(page)["all"] == [2, 4]
    page.goto(base_url)
    page.click("#backup > summary")
    with page.expect_download() as download:
        page.click("#export")
    backup = tmp_path / "progress.json"
    download.value.save_as(backup)

    page.goto(base_url + "/numbers.html")
    page.click("#practiceHelp > summary")
    page.click('[data-q="reset"]')
    page.click('[data-q="reset"]')
    assert restore(page, saved(page)) == []

    page.goto(base_url)
    with page.expect_event("load"):
        page.set_input_files("#importfile", backup)
    page.goto(base_url + "/numbers.html")
    assert saved(page)["savedMisses"] == queue
    assert restore(page, saved(page))[0]["item"]["f"]["sym"] == sym
