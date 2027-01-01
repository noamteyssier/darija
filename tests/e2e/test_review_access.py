"""Complete a round and review using the keyboard alone."""
import pytest
from playwright.sync_api import expect, sync_playwright


@pytest.mark.parametrize("width", [320, 1280])
@pytest.mark.parametrize("perfect", [False, True])
def test_review_keyboard(base_url, width, perfect):
    with sync_playwright() as pw:
        browser = pw.chromium.launch()
        page = browser.new_page(viewport={"width": width, "height": 800})
        page.route(lambda url: not url.startswith(base_url), lambda r: r.fulfill(body=""))
        page.add_init_script("localStorage['darija:prefs'] = JSON.stringify({roundSize:'5'})")
        page.goto(base_url + "/numbers.html")
        page.wait_for_selector(".opt")
        press = page.keyboard.press

        def answer(good):
            target = f'.opt[data-ok="{int(good)}"]'
            for _ in range(30):
                press("Tab")
                if page.locator(target + ":focus-visible").count():
                    break
            else:
                pytest.fail("Could not reach answer by Tab")
            press("Enter")
            expect(page.locator('[data-q="next"]')).to_be_focused()
            assert ("Correct" if good else "Incorrect") in page.inner_text(".verdict")
            press("Space")

        for i in range(5):
            if i < 2:
                page.locator(".word .lat").evaluate(
                    "(el, text) => el.textContent = text", ("طويل" if i else "long") * 20
                )
                assert page.evaluate("document.body.scrollWidth <= innerWidth")
            answer(perfect or i != 0)
        assert page.locator('[data-q="score"]:focus-visible').count()
        assert page.locator(".timed-prompt").first.get_attribute("dir") == "auto"
        assert page.evaluate("document.body.scrollWidth <= innerWidth")
        press("Tab")
        if not perfect:
            expect(page.get_by_role("checkbox", name="Include the 3 slowest correct answers")).to_be_focused()
            press("Space")
            press("Tab")
        count = 3 if perfect else 4
        retry = page.locator('[data-q="retry"]')
        expect(retry).to_be_focused()
        assert str(count) in retry.inner_text()
        press("Enter")
        for _ in range(count):
            expect(page.locator(".word")).to_be_focused()
            answer(True)
        expect(page.locator('[data-q="score"]')).to_be_focused()
        assert page.locator(".review-results").is_visible()
        assert page.evaluate("document.body.scrollWidth <= innerWidth")
        browser.close()


@pytest.mark.parametrize("drill", ["adjectives", "blank", "prepositions"])
def test_keyboard_focus_on_sentence(base_url, drill):
    with sync_playwright() as pw:
        browser = pw.chromium.launch()
        page = browser.new_page(viewport={"width": 320, "height": 720})
        page.route(lambda url: not url.startswith(base_url), lambda r: r.fulfill(body=""))
        page.add_init_script("localStorage['darija:prefs'] = JSON.stringify({script:'arabic'})")
        page.goto(f"{base_url}/{drill}.html")
        page.locator(".opt").first.press("Enter")
        page.keyboard.press("Enter")
        prompt = page.locator(".ask:focus-visible")
        expect(prompt).to_be_visible()
        expect(prompt).to_be_in_viewport()
        page.keyboard.press("Tab")
        expect(page.locator(".opt").first).to_be_focused()
        browser.close()
