import json
import unittest
from pathlib import Path

D = json.loads((Path(__file__).resolve().parent.parent / "data/nouns.json").read_text())
N = {n["id"]: n for n in D["nouns"]}
A = {a["id"]: a for a in D["adjectives"]}


class Nouns(unittest.TestCase):
    def test_possessives(self):
        self.assertEqual(N["ktab"]["mine"]["lat"], ["ktabi", "ktabek", "ktabu", "ktabha", "ktabna", "ktabkum", "ktabhum"])
        self.assertEqual(N["magana"]["mine"]["lat"][0], "maganti")
        self.assertEqual(N["magana"]["mine"]["ar"][0], "ماڭانتي")
        self.assertEqual(N["khu"]["mine"]["lat"][0], "khuya")
        self.assertEqual(N["bent"]["mine"]["lat"][3], "bentha")

    def test_dyal(self):
        self.assertEqual(N["dar"]["dyal"]["lat"][0], "d-dar dyali")
        self.assertEqual(N["ktab"]["dyal"]["ar"][6], "الكتاب ديالهم")
        self.assertNotIn("dyal", N["bba"])

    def test_definite(self):
        self.assertEqual(N["chems"]["def"]["lat"], "ch-chems")
        self.assertEqual(N["kelb"]["def"]["lat"], "l-kelb")
        self.assertEqual(A["kbir"]["def"]["lat"], ["l-kbir", "l-kbira", "l-kbar"])

    def test_shape(self):
        for n in N.values():
            self.assertIn(n["g"], "mf")
            if "mine" in n:
                self.assertEqual(len(n["mine"]["lat"]), 7)
                self.assertEqual(len(n["mine"]["ar"]), 7)
        for a in A.values():
            self.assertEqual(len(a["lat"]), 3)
            self.assertEqual(len(a["ar"]), 3)

    def test_tags(self):
        topics = {"family", "people", "body", "home", "clothes", "things", "food", "places", "transport", "nature", "animal", "work", "time", "abstract"}
        groups = {"size", "quality", "condition", "state", "feeling", "character", "taste", "color", "origin", "place"}
        self.assertEqual(D["levels"], {"1": "Starter", "2": "Everyday", "3": "Extended"})
        self.assertEqual(len(N), len(D["nouns"]))
        self.assertEqual(len(A), len(D["adjectives"]))
        for n in N.values():
            self.assertIn(n["topic"], topics, n["id"])
            self.assertIn(n["level"], (1, 2, 3), n["id"])
        for a in A.values():
            self.assertIn(a["group"], groups, a["id"])
            self.assertIn(a["level"], (1, 2, 3), a["id"])
        self.assertEqual(N["tumubil"]["topic"], "transport")
        self.assertEqual(N["muchkil"]["level"], 1)
        self.assertEqual(A["meghribi"]["lat"], ["meghribi", "meghribiya", "mgharba"])

    def test_stem_before_ending(self):
        self.assertEqual(N["3mer"]["mine"]["lat"][:3], ["3mri", "3mrek", "3mru"])
        self.assertEqual(N["sder"]["mine"]["lat"][:3], ["sedri", "sedrek", "sedru"])
        self.assertEqual(N["reqba"]["mine"]["lat"][0], "rqebti")

    def test_every_topic_has_enough_words(self):
        counts = {}
        for n in N.values():
            counts[n["topic"]] = counts.get(n["topic"], 0) + 1
        for t, c in counts.items():
            self.assertGreaterEqual(c, 18, t)

    def test_plural_only(self):
        self.assertEqual(N["waldin"]["mine"]["lat"][0], "waldiya")
        self.assertNotIn("dyal", N["waldin"])
        self.assertNotIn("pl", N["nwader"])
        self.assertEqual(N["druj"]["def"]["lat"], "d-druj")

    def test_ids_unique(self):
        ids = [n["id"] for n in D["nouns"]]
        self.assertEqual(len(ids), len(set(ids)))


if __name__ == "__main__":
    unittest.main()
