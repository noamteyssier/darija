"""Typed English matching, verb tips for near-identical forms, and timing with Settings left open."""
import json

import pytest
from playwright.sync_api import sync_playwright


@pytest.fixture
def page(base_url):
    with sync_playwright() as p:
        browser = p.chromium.launch()
        page = browser.new_page()
        page.route(lambda url: not url.startswith(base_url), lambda r: r.fulfill(body=""))
        yield page
        browser.close()


def test_typed_english(page, base_url):
    page.goto(f"{base_url}/numbers.html")
    cases = [
        ("it's cold", "its cold", True),
        ("it's cold", "it’s cold", True),
        ("T-shirt", "t shirt", True),
        ("T-shirt", "tshirt", True),
        ("used / second-hand", "second hand", True),
        ("get to know (each other)", "get to know", True),
        ("get to know (each other)", "get to know each other", True),
        ("1000", "1,000", True),
        ("10000", "10,000", True),
        ("1000", "1,00", False),
        ("11", "1", False),
        ("11", "1 1", False),
        ("11", "-11", False),
        ("1/2", "1 / 2", True),
        ("1/2", "12", False),
        ("3:00 pm", "3:00 P.M.", True),
        ("3:00 pm", "3:00pm", True),
        ("3:00 pm", "3:00 am", False),
        ("3:00 pm", "300 pm", False),
        ("cold", "?!", False),
    ]
    got = page.evaluate(
        """async cases => {
            const { matchesTyped } = await import('./assets/quiz.js');
            return cases.map(([lat, typed]) => matchesTyped({ plain: true, answer: { lat, ar: '' } }, typed));
        }""",
        cases,
    )
    assert got == [want for *_, want in cases]


def test_verb_tip_names_another_person(page, base_url):
    """mchet (he) and mchett (I) match loosely; the tip must not say mchet goes with ana."""
    saved = {
        "prefs": {"script": "latin", "mode": "choose", "stars": ["mchet"]},
        "verbs-set": {"tense": "past", "prons": [0], "levels": [], "starred": True, "polarity": "pos"},
    }
    page.goto(f"{base_url}/progress.html")
    for key, value in saved.items():
        page.evaluate("([k, v]) => localStorage.setItem('darija:' + k, v)", [key, json.dumps(value)])
    # Wrong options are shuffled: keep the order so that huwa is offered.
    page.add_init_script("Math.random = () => 0.999")
    page.goto(f"{base_url}/verbs.html")
    page.wait_for_selector(".opt")
    for _ in range(3):
        if page.locator('.opt[data-lat="mchet"]').count():
            break
        page.reload()
    page.click('.opt[data-lat="mchet"]')
    assert page.locator(".why").inner_text() == "That form goes with huwa. Here you need ana (I)."


def test_time_with_settings_left_open(page, base_url):
    page.add_init_script("window.ms = 0; performance.now = () => window.ms")
    page.goto(f"{base_url}/numbers.html")
    page.click("#setup > summary")
    page.evaluate("ms += 4000")
    page.click('[data-group="roundSize"] [data-val="5"]')
    page.evaluate("ms += 3000")
    page.click('[data-group="script"] [data-val="latin"]')
    for i in range(5):
        page.evaluate("n => ms += n", 1000 * (i + 1))
        page.locator('.opt[data-ok="1"]').click()
        page.evaluate("ms += 9000")
        page.click('[data-q="next"]')
    times = page.evaluate("JSON.parse(localStorage['darija:numbers']).rounds[0].times.map(t => t.ms)")
    assert times == [1000, 2000, 3000, 4000, 5000]
