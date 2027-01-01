"""The home card summarizes only the resumed drill's last completed round."""
from playwright.sync_api import expect, sync_playwright


def save(page, drill, record):
    page.evaluate(
        "([name, data]) => localStorage.setItem('darija:' + name, JSON.stringify(data))",
        [drill, record],
    )


def test_home_round(base_url):
    with sync_playwright() as p:
        browser = p.chromium.launch()
        page = browser.new_page(viewport={"width": 360, "height": 800})
        page.route(lambda url: not url.startswith(base_url), lambda r: r.fulfill(body=""))
        page.goto(base_url)
        result = page.locator("#lastRound")
        expect(result).to_be_hidden()
        expect(page.locator("#resume")).to_have_text("Start matching")

        # Numbers was practiced most recently, but Match has a newer completed round.
        review = {"at": 300, "review": True, "times": [{"good": True, "ms": 1200}]}
        save(page, "match", {"page": "match.html", "all": [1, 1], "last": 300, "rounds": [review]})
        topic = "Whole numbers · <b>Darija</b> · " + "1234567890" * 6
        numbers = {"page": "numbers.html", "all": [5, 7], "last": 400, "topic": topic}
        save(page, "numbers", numbers)
        page.reload()
        expect(page.locator("#lesson")).to_have_text("Numbers")
        expect(result).to_be_hidden()

        times = [{"good": i > 0, "ms": 1000 * i} for i in range(5)]
        numbers["rounds"] = [{"at": 200, "times": times}, {**review, "at": 100}]
        save(page, "numbers", numbers)
        page.reload()
        expect(result).to_have_text("Last round · 4/5 correct · 2.0s average")
        expect(page.locator("#topic")).to_have_text(topic)
        for selector in ("#topic", "#lastRound", "html"):
            assert page.locator(selector).evaluate("el => el.scrollWidth <= el.clientWidth")

        page.click("#resume")
        assert page.url.endswith("/numbers.html")
        numbers["rounds"].insert(0, {**review, "at": 500})
        save(page, "numbers", {**numbers, "last": 500})
        page.go_back()
        expect(result).to_have_text("Last review · 1/1 correct · 1.2s average")
        expect(page.locator("#topic")).to_have_text(topic)
        browser.close()
