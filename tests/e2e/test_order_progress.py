"""Word order drill and the Progress page."""
import pytest
from playwright.sync_api import sync_playwright


@pytest.fixture(scope="module")
def browser():
    with sync_playwright() as p:
        b = p.chromium.launch()
        yield b
        b.close()


def open_page(browser, base_url, name):
    page = browser.new_page()
    page.route(lambda url: not url.startswith(base_url), lambda route: route.fulfill(status=200, body=""))
    page.goto(f"{base_url}/{name}", wait_until="networkidle")
    return page


# The shown sentence's words in order, looked up in the data by its English and its tiles.
SOLVE = """async () => {
  const { s } = await (await fetch('data/sentences.json')).json();
  const en = document.querySelector('.word .lat').textContent;
  const bank = [...document.querySelectorAll('.bank .wtile')].map(t => t.dataset.w);
  const row = s.find(r => r[2] === en && r[0].split(/\\s+/).every(w => bank.includes(w)));
  return row[0].split(/\\s+/);
}"""


def test_order_drill(browser, base_url):
    page = open_page(browser, base_url, "order.html")
    page.click("#setup > summary")
    page.click('.seg[data-group="script"] button[data-val="latin"]')
    for i in range(10):
        n = page.locator(".bank .wtile").count()
        assert n >= 3
        assert page.locator('[data-q="build"]').is_disabled()
        words = page.evaluate(SOLVE)
        assert n - len(words) in (0, 1), "at most one extra word"
        if i % 2:  # right: the sentence in order, leaving the extra word in the bank
            for w in words:
                page.locator(f'.bank .wtile[data-w="{w}"]').first.click()
        else:  # wrong: every tile in bank order (with the extra word that can never be right)
            for _ in range(n):
                page.locator(".bank .wtile").first.click()
        page.click('[data-q="build"]')
        fb = page.locator('[data-q="fb"]')
        if i % 2:
            assert "Correct" in fb.inner_text()
            assert page.locator(".built .wtile.wrong").count() == 0
        page.click('[data-q="next"]')
    page.close()


def test_order_no_extra_and_arabic(browser, base_url):
    page = open_page(browser, base_url, "order.html")
    page.click("#setup > summary")
    page.click('.seg[data-group="extra"] button[data-val="off"]')
    page.click('.seg[data-group="script"] button[data-val="latin"]')
    for _ in range(3):
        assert sorted(page.evaluate(SOLVE)) == sorted(page.evaluate("() => [...document.querySelectorAll('.bank .wtile')].map(t => t.dataset.w)"))
        page.locator(".bank .wtile").first.click()
        page.click('[data-q="build"]')
        page.click('[data-q="next"]')
    page.click('.seg[data-group="script"] button[data-val="arabic"]')
    assert page.locator('.bank[dir="rtl"] .wtile.ar').count() >= 3
    page.close()


def test_progress_counts(browser, base_url):
    """Answers are counted per day across reloads and show on the Progress page."""
    page = open_page(browser, base_url, "numbers.html")
    page.evaluate("() => localStorage.clear()")
    page.reload(wait_until="networkidle")
    for _ in range(3):
        page.locator(".opt").first.click()
        page.click('[data-q="next"]')
    assert page.locator('[data-s="total"]').inner_text() == "3"
    page.reload(wait_until="networkidle")
    assert page.locator('[data-s="total"]').inner_text() == "3", "today's count survives a reload"
    assert page.locator('[data-s="all"]').inner_text() == "3"

    page.goto(f"{base_url}/progress.html", wait_until="networkidle")
    assert page.locator(".kpi b").first.inner_text() == "3"
    assert page.locator("#chart .bar").count() == 1
    assert page.locator("#drills tbody tr").count() == 1
    assert page.locator("#drills tbody tr td").nth(2).inner_text() == "3"
    page.locator("#chart .hit").last.hover()
    assert "3 answered" in page.locator("#chart .tip").inner_text()
    page.close()


def test_progress_empty(browser, base_url):
    page = open_page(browser, base_url, "progress.html")
    page.evaluate("() => localStorage.clear()")
    page.reload(wait_until="networkidle")
    assert "No answers yet" in page.locator("#drills").inner_text()
    assert page.locator("#chart .bar").count() == 0
    page.close()
