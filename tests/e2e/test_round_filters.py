"""Round history filters stay local to the Progress view."""

import pytest
from playwright.sync_api import expect, sync_playwright


@pytest.fixture(params=[360, 1280])
def page(request, base_url):
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch()
        page = browser.new_page(viewport={"width": request.param, "height": 800})
        page.route(
            lambda url: not url.startswith(base_url),
            lambda route: route.fulfill(status=200, body=""),
        )
        page.goto(f"{base_url}/progress.html")
        yield page
        browser.close()


def test_no_rounds(page):
    expect(page.locator("#roundFilters")).to_be_hidden()
    expect(page.locator("#roundTimes")).to_contain_text("Choose 5, 10 or 25")


def test_round_filters(page):
    page.evaluate("""() => {
        const at = Date.now();
        const save = (key, data) => localStorage.setItem('darija:' + key, JSON.stringify(data));
        const times = [{prompt: 'seven', good: true, ms: 1200}];
        save('verbs', {label: 'Verbs', all: [2, 3]}); // Before timing was recorded.
        save('numbers', {label: 'Numbers', all: [5, 6], rounds: [
          {at, review: true, times},
          {at: at - 120000, times},
        ]});
        save('order', {label: 'Word order', all: [4, 5], rounds: [
          {at: at - 60000, review: false, times},
        ]});
    }""")
    page.reload()
    stats = page.locator("#kpis, #dayTable, #drills")
    totals = stats.all_text_contents()
    drill = page.get_by_role("combobox", name="Drill")
    expect(drill.locator("option")).to_have_text(["All drills", "Numbers", "Word order"])
    summaries = page.locator("#roundTimes summary")
    expect(summaries).to_contain_text(["Numbers · Review", "Word order", "Numbers"])
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")

    drill.select_option("numbers")
    expect(summaries).to_have_count(2)
    drill.press("Tab")
    expect(page.get_by_role("button", name="All", exact=True)).to_be_focused()
    page.keyboard.press("Tab")
    page.keyboard.press("Space")
    expect(summaries).to_have_count(1)
    expect(summaries).not_to_contain_text("Review")
    page.keyboard.press("Tab")
    page.keyboard.press("Enter")
    expect(summaries).to_have_count(1)
    expect(summaries).to_contain_text("Numbers · Review")
    page.keyboard.press("Tab")
    clear = page.get_by_role("button", name="Clear filters")
    expect(clear).to_be_focused()
    page.keyboard.press("Tab")
    page.keyboard.press("Enter")
    row = page.locator("#roundTimes details[open] li")
    expect(row).to_contain_text("seven")
    expect(row).to_contain_text("1.2s")

    drill.select_option("order")
    expect(summaries).to_have_count(0)
    expect(page.locator("#roundTimes")).to_contain_text("No results")
    assert stats.all_text_contents() == totals
    clear.click()
    expect(drill).to_be_focused()
    expect(drill).to_have_value("")
    expect(summaries).to_have_count(3)
    drill.select_option("order")
    page.reload()
    expect(summaries).to_have_count(3)
    expect(drill).to_have_value("")
