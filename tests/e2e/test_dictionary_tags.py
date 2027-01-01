"""The dictionary is one list of every word: type is a filter and a tag, and words carry their topic tags."""
import pytest
from playwright.sync_api import expect, sync_playwright

# search term -> tags shown on the first hit
CASES = {"hot": ["word", "weather"], "Monday": ["word", "calendar", "week"], "next month": ["word", "calendar", "month"],
         "winter": ["word", "calendar", "season"], "why": ["word", "question"]}


@pytest.fixture(scope="module")
def browser():
    with sync_playwright() as p:
        b = p.chromium.launch()
        yield b
        b.close()


def open_dictionary(browser, base_url, at=""):
    page = browser.new_page()
    page.route(lambda url: not url.startswith(base_url), lambda route: route.fulfill(status=200, body=""))
    page.goto(f"{base_url}/dictionary.html{at}", wait_until="networkidle")
    return page


def types(page):
    return {t.lower() for t in page.locator("#list .badge.type").all_inner_texts()}


@pytest.mark.parametrize("term", CASES)
def test_tags(browser, base_url, term):
    page = open_dictionary(browser, base_url)
    page.click('[data-group="type"] [data-val="words"]')
    page.fill("#search", term)
    first = page.locator("#list .vitem").first
    tags = [t.lower() for t in first.locator(".badge").all_inner_texts()]
    assert tags == CASES[term], (term, tags)
    page.close()


def test_one_list_of_every_type(browser, base_url):
    page = open_dictionary(browser, base_url)
    assert page.locator('[data-group="type"] [data-val="all"]').get_attribute("aria-pressed") == "true"
    total = int(page.locator("#count").inner_text().split(" of ")[1].split()[0])
    counts = {}
    for kind in ["verbs", "nouns", "adjs", "preps", "words", "nums"]:
        page.click(f'[data-group="type"] [data-val="{kind}"]')
        counts[kind] = int(page.locator("#count").inner_text().split()[0])
        assert len(types(page)) == 1
    assert sum(counts.values()) == total and min(counts.values()) > 0

    # one search finds every type
    page.click('[data-group="type"] [data-val="all"]')
    page.fill("#search", "work")
    assert {"verb", "noun"} <= types(page)
    # the level filter covers verbs, nouns and adjectives together
    page.fill("#search", "")
    page.click('[data-group="level"] [data-val="1"]')
    while page.locator("#more").is_visible():
        page.click("#more")
    assert types(page) == {"verb", "noun", "adjective"}
    page.close()


def test_filters_combine(browser, base_url):
    page = open_dictionary(browser, base_url)
    page.locator("#list .star").first.click()
    page.click('[data-group="level"] [data-val="star"]')
    assert page.locator("#list .vitem").count() == 1
    page.click('[data-group="type"] [data-val="nouns"]')  # nouns have no stars, so the star filter goes
    assert page.locator('[data-group="level"] [data-val="all"]').get_attribute("aria-pressed") == "true"
    assert page.locator("#list .vitem").count() == 60
    page.click("#tagBox summary")
    page.click('[data-tag="food"]')
    page.fill("#search", "bread")  # a search keeps the tag
    assert page.locator('[data-tag="food"]').get_attribute("aria-pressed") == "true"
    assert page.locator("#list .vitem").count() >= 1
    page.close()


@pytest.mark.parametrize("key", ["verbs/kteb", "nouns/dar", "words/q-fin", "nums/num-1%2F2"])
def test_links_open_the_entry(browser, base_url, key):
    page = open_dictionary(browser, base_url, "#" + key)
    assert page.locator(".vitem.open .vbody").count() == 1
    box = page.locator(".vitem.open").bounding_box()
    assert -1 <= box["y"] < 720, "scrolled into view"
    page.close()


def test_old_saved_type_is_dropped(browser, base_url):
    """Saves from when verbs, nouns... were separate lists do not hide the rest of the dictionary."""
    page = open_dictionary(browser, base_url)
    page.evaluate("() => localStorage.setItem('darija:dict', JSON.stringify({ what: 'verbs', level: 'all', tense: 'past', tag: '' }))")
    # The filter buttons exist before the dictionary data finishes loading.
    page.reload()
    expect(page.locator('[data-group="type"] [data-val="all"]')).to_have_attribute(
        "aria-pressed", "true"
    )
    page.close()
