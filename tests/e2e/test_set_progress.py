"""Each drill shows how the words in the current set are going: average score, how many practiced, weakest first."""
import json

import pytest
from playwright.sync_api import sync_playwright


@pytest.fixture(scope="module")
def browser():
    with sync_playwright() as p:
        b = p.chromium.launch()
        yield b
        b.close()


def match_page(ctx, base_url, stats):
    page = ctx.new_page()
    page.route(lambda url: not url.startswith(base_url), lambda route: route.fulfill(status=200, body=""))
    page.goto(f"{base_url}/match.html", wait_until="networkidle")
    page.evaluate("s => localStorage.setItem('darija:wordstats', s)", json.dumps({"words": stats}))
    page.reload(wait_until="networkidle")
    return page


def text(page):
    return page.locator('[data-q="settext"]').inner_text()


def test_average_follows_the_filters(browser, base_url):
    """Words weigh the same however often they came up, other drills and words outside the set do not count."""
    ctx = browser.new_context()
    stats = {"verbs/mcha": {"match": [9, 10], "verbs": [0, 50]}, "verbs/ja": {"match": [1, 2]}, "verbs/kla": {"match": [0, 1]}}
    page = match_page(ctx, base_url, stats)
    assert text(page).startswith("This set: 47% average · 3 of ")  # (90 + 50 + 0) / 3
    page.click("details.more:has(#topics) > summary")
    page.click('#topics button:has-text("Moving around")')
    n = page.locator('#topics button:has-text("Moving around") small').inner_text()
    assert text(page).startswith("This set: 70% average · 2 of ")  # mcha and ja; kla is food
    assert int(text(page).split(" of ")[1].split()[0]) < int(n)  # only the Starter ones
    page.click('#levels button:has-text("Everyday")')
    page.click('#levels button:has-text("Extended")')
    assert text(page) == f"This set: 70% average · 2 of {n} practiced"

    page.click('[data-q="set"] summary')
    page.wait_for_selector(".setlist .row")
    rows = page.locator(".setlist .row")
    assert rows.count() == int(n)
    assert "ja" in rows.nth(0).inner_text() and "50%" in rows.nth(0).inner_text()
    assert "mcha" in rows.nth(1).inner_text() and "9 of 10" in rows.nth(1).inner_text()
    assert "not yet" in rows.nth(2).inner_text()
    rows.nth(1).locator("a").click()
    page.wait_for_selector(".vitem.open")
    assert page.locator(".vitem.open").get_attribute("data-key") == "verbs/mcha"
    ctx.close()


def test_updates_after_each_answer(browser, base_url):
    ctx = browser.new_context()
    page = match_page(ctx, base_url, {})
    assert text(page).startswith("This set: 0 of "), "no average before the first answer"
    page.locator('.opt[data-ok="1"]').click()
    assert text(page).startswith("This set: 100% average · 1 of ")
    ctx.close()


def test_hidden_without_words(browser, base_url):
    ctx = browser.new_context()
    page = ctx.new_page()
    page.route(lambda url: not url.startswith(base_url), lambda route: route.fulfill(status=200, body=""))
    page.goto(f"{base_url}/prepositions.html", wait_until="networkidle")
    assert page.locator('[data-q="set"]').is_visible()
    page.click('.module[data-id="idioms"]')
    assert page.locator('[data-q="set"]').is_hidden()
    ctx.close()
