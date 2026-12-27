"""Progress saved under an old id shows up under the new one (RENAMED in assets/common.js)."""
import json

from playwright.sync_api import sync_playwright


def test_old_progress_migrates(base_url):
    old = {"stars": ["shaf", "kteb"], "weights": {"shaf|pres|1": 3, "chaf|pres|2": 2, "mine|shems|0": 4, "c|8|khaf|men": 5, "7echchem|past|0": 6, "mine|meshsh|1": 7},
           "traits": {"a7echchumi": 4, "k1": 2}, "words": {"verbs/7echchem": {"match": [1, 2]}, "verbs/kteb": {"match": [3, 3]}}}
    with sync_playwright() as p:
        b = p.chromium.launch()
        page = b.new_page()
        page.goto(f"{base_url}/index.html")
        page.evaluate("s => localStorage.setItem('darija:test', s)", json.dumps(old))
        got = page.evaluate("async () => { const m = await import('./assets/common.js'); const d = m.load('test', {}); return { stars: d.stars, weights: d.weights, traits: d.traits, words: d.words }; }")
        b.close()
    assert got["words"] == {"verbs/7echem": {"match": [1, 2]}, "verbs/kteb": {"match": [3, 3]}}
    assert got["traits"] == {"a7echumi": 4, "k1": 2}
    assert got["stars"] == ["chaf", "kteb"]
    assert got["weights"] == {"chaf|pres|1": 3, "chaf|pres|2": 2, "mine|chems|0": 4, "c|8|khaf|mn": 5, "7echem|past|0": 6, "mine|mech|1": 7}


def test_doubled_ch(base_url):
    """One ch everywhere: the negative of a verb ending in ch takes no second one, and typing it doubled is still right."""
    with sync_playwright() as p:
        b = p.chromium.launch()
        page = b.new_page()
        page.goto(f"{base_url}/index.html")
        got = page.evaluate("""async () => {
          const { norm } = await import('./assets/common.js'), { negate } = await import('./assets/verbs-data.js');
          return [negate({ lat: '3ach', ar: 'عاش' }, 'past'), negate({ lat: 'ktebt', ar: 'كتبت' }, 'past').lat,
            norm('mechch') === norm('mech'), norm('ma 3achch') === norm('ma 3ach')];
        }""")
        b.close()
    assert got == [{"lat": "ma 3ach", "ar": "ما عاشش"}, "ma ktebtch", True, True]
