"""Active time and single grading across the three answer controls."""

import pytest
from playwright.sync_api import sync_playwright


@pytest.fixture(scope="module")
def browser():
    with sync_playwright() as p:
        b = p.chromium.launch()
        yield b
        b.close()


@pytest.fixture(
    params=[{"width": 375, "height": 812}, {"width": 1280, "height": 800}],
    ids=["mobile", "desktop"],
)
def page(browser, base_url, request):
    p = browser.new_page(viewport=request.param)
    p.route(lambda url: not url.startswith(base_url), lambda r: r.fulfill(body=""))
    # Single-item sets make repeated prompts intentional. Each attempt still needs its own row.
    sentence = ["chra tilifun jdid", "شرا تيليفون جديد", "He bought a new phone.", "v", "chra"]
    p.route("**/data/sentences.json", lambda r: r.fulfill(json={"s": [sentence]}))
    p.add_init_script("""
        window.ms = 0;
        performance.now = () => window.ms;
        document.addEventListener('toggle', e => {
          if (e.target.id === 'setup') window.settingsOpen = e.target.open;
        }, true);
        window.background = hidden => {
          Object.defineProperty(document, 'hidden', {value: hidden, configurable: true});
          document.dispatchEvent(new Event('visibilitychange'));
        };
    """)
    yield p
    p.close()


def close_settings(page):
    page.click("#done")
    page.wait_for_function("window.settingsOpen === false")


def submit(page, mode, correct):
    if mode == "choose":
        page.locator(f'.opt[data-ok="{int(correct)}"]').first.press("Enter")
    elif mode == "type":
        page.fill("#response", "  ")
        page.press("#response", "Enter")
        assert page.locator('[data-q="fb"]').is_hidden()
        page.fill("#response", "11" if correct else "12")
        page.press("#response", "Enter")
    else:
        check = page.locator('[data-q="build"]')
        assert check.is_disabled()
        for word in ("chra", "tilifun", "jdid") if correct else ("jdid",):
            page.locator(f'.bank [data-w="{word}"]').first.click()
        check.press("Enter")


@pytest.mark.parametrize("mode", ["choose", "type", "tiles"])
def test_round_modes(page, base_url, mode):
    drill = "order" if mode == "tiles" else "numbers"
    page.goto(f"{base_url}/{drill}.html")
    page.click("#setup > summary")
    if drill == "numbers":
        page.click(f'[data-group="mode"] [data-val="{mode}"]')
        page.click('[data-val="ar-en"]')
        for field in ("#loN", "#hiN"):
            page.fill(field, "11")
            page.locator(field).blur()
    page.click('[data-group="roundSize"] [data-val="10"]')
    close_settings(page)

    # Changing length drops both the graded row and the running clock, but retains the tally.
    page.evaluate("ms += 9100")
    submit(page, mode, False)
    page.click('[data-q="next"]')
    page.evaluate("ms += 7000")
    page.click("#setup > summary")
    page.wait_for_function("window.settingsOpen === true")
    page.click('[data-group="roundSize"] [data-val="5"]')
    close_settings(page)
    assert page.locator(".round").inner_text() == "Question 1 of 5"

    page.evaluate("ms += 300")
    page.click("#setup > summary")
    page.wait_for_function("window.settingsOpen === true")
    page.evaluate("ms += 6000")
    page.click('[data-val="latin"]')
    close_settings(page)
    page.evaluate("ms += 200; background(true); ms += 9000; background(false)")

    expected = []
    for i in range(5):
        page.evaluate("n => ms += n", 1000 * (i + 1))
        prompt = page.locator(".word .lat").text_content()
        good = i != 2
        submit(page, mode, good)
        elapsed = 1000 * (i + 1) + (500 if i == 0 else 0)
        expected.append({"prompt": prompt, "ms": elapsed, "good": good})
        assert page.locator('[data-q="duration"]').inner_text() == f"{elapsed / 1000:.1f}s"
        page.evaluate("ms += 30000")
        # The second Enter advances from feedback without grading again.
        page.keyboard.press("Enter")
        assert page.locator('[data-s="total"]').inner_text() == str(i + 2)

    assert page.locator(".times li").count() == 5
    saved = page.evaluate("name => JSON.parse(localStorage.getItem('darija:' + name))", drill)
    assert saved["all"] == [4, 6]
    assert [r["times"] for r in saved["rounds"]] == [expected]
