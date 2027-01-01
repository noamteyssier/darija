"""Progress links to saved Numbers practice, independently of completed rounds."""

import pytest
from playwright.sync_api import expect, sync_playwright


@pytest.fixture
def page(base_url):
    with sync_playwright() as p:
        browser = p.chromium.launch()
        page = browser.new_page(viewport={"width": 360, "height": 800})
        page.route(lambda url: not url.startswith(base_url), lambda r: r.fulfill(body=""))
        yield page
        browser.close()


def test_revisit_from_progress(page, base_url):
    # Endless practice creates saved questions without completing any rounds.
    page.goto(f"{base_url}/numbers.html")
    wrong = page.locator('.opt[data-ok="0"]').first
    wrong.click()
    page.click('[data-q="next"]')
    latest = page.locator(".word .lat").inner_text()
    wrong.click()
    page.reload()
    page.goto(f"{base_url}/progress.html")
    link = page.locator("#savedNumbers")
    expect(link).to_be_visible()
    expect(link).to_contain_text("2")
    expect(link).to_have_attribute("href", "numbers.html#saved-mistakes")
    expect(page.locator("#roundFilters")).to_be_hidden()

    link.click()
    expect(page).to_have_url(f"{base_url}/numbers.html#saved-mistakes")
    start = page.locator("#saved-mistakes")
    expect(start).to_be_visible()
    assert page.evaluate("JSON.parse(localStorage.getItem('darija:numbers')).all") == [0, 2]
    start.click()
    expect(page.locator(".word .lat")).to_have_text(latest)
    page.click('.opt[data-ok="1"]')
    page.go_back()
    expect(link).to_be_visible()
    expect(link).to_contain_text("1")

    link.click()
    page.click("#practiceHelp > summary")
    page.click('[data-q="reset"]')
    page.click('[data-q="reset"]')
    page.go_back()
    expect(page).to_have_url(f"{base_url}/progress.html")
    expect(link).to_be_hidden()


def test_saved_numbers_validation_and_filters(page, base_url):
    page.goto(f"{base_url}/progress.html")
    link = page.locator("#savedNumbers")
    expect(link).to_be_hidden()

    def save_queue(version, keys):
        page.evaluate(
            """queue => {
            localStorage.setItem('darija:numbers', JSON.stringify({
                all: [0, 2], label: 'Numbers', savedMisses: queue
            }));
        }""",
            {"version": version, "items": [{"key": k} for k in keys]},
        )
        page.reload()

    save_queue(99, ["42|en-ar"])
    expect(link).to_be_hidden()
    save_queue(1, ["10001|en-ar", "42|unknown"])
    expect(link).to_be_hidden()
    page.evaluate("""() => {
        const times = [{prompt: 'seven', ms: 900, good: true}];
        localStorage.setItem('darija:order', JSON.stringify({
            all: [1, 1], label: 'Word order', rounds: [{at: Date.now(), times}]
        }));
    }""")
    save_queue(1, ["42|en-ar", "42|en-ar", "10001|en-ar"])
    expect(link).to_contain_text("1")
    page.select_option("#roundDrill", "order")
    page.get_by_role("button", name="Reviews", exact=True).click()
    expect(page.locator("#roundTimes")).to_contain_text("No results")
    expect(link).to_be_visible()
    expect(link).to_contain_text("1")
