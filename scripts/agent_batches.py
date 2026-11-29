"""Example sentences written by parallel Claude subagents instead of `claude -p` (build_examples.py) or Gemini.

usage:
  python3 scripts/agent_batches.py prep   [--level 3] [--ids a,b] [--limit 20] [--group 5] [--dir DIR]
  python3 scripts/agent_batches.py ingest [--dir DIR]
  python3 scripts/agent_batches.py review-prep   --dir DIR [--src examples|BATCH_DIR] [--ids a,b] [--group 6]
  python3 scripts/agent_batches.py review-ingest --dir DIR [--out FILE]

prep:   picks verbs that have no full set yet (not in sonnet-full.json) and writes one task file per group,
        DIR/in/batch-NNN.md (the style rules plus the verbs and their 48 slots), and DIR/manifest.json.
        Each subagent reads one task file and writes DIR/out/batch-NNN.json: {"verbs": [{"id", "sentences"}]}.
ingest: merges every DIR/out/*.json into data/raw/examples/sonnet-full.json, rebuilds data/examples/, and
        reports, per batch, how many sentences survive the same checks build_examples.build applies.
        Prints the ids of verbs that are missing or lost sentences so they can be queued again with --ids.
review-prep:   task files for reviewer subagents. --src examples reviews the built sentences of every verb with a
        full set (data/examples); --src BATCH_DIR reviews the outputs of a generation run. A reviewer lists only
        the sentences that fail (with a fix, or empty to drop); anything it does not list counts as ok.
review-ingest: turns DIR/out/*.json into verdicts in the shape of gemini-reviewed.json and writes them to --out
        (default data/raw/examples/opus-reviewed.json, which build_examples.build applies on top of every source).
"""
import argparse
import json
import sys
from pathlib import Path

import build_examples as b
import review_examples as r

ROOT = b.ROOT
DEFAULT_DIR = Path("/tmp/darija-batches")


VARIETY = """Variety: one verb gets 48 sentences, so do not lean on the same few nouns, objects or time words. Across
one verb's sentences use many different objects, places and situations, and do not end more than a handful of
them with the same word (bezzaf, daba, l-yum). Everyday spoken Darija only: avoid formal Modern Standard
Arabic words that people do not say aloud."""


def task(group, out):
    verbs = "\n\n".join(f"id: {v['id']}\n{b.describe(v, True)}" for v in group)
    return (
        b.STYLE + "\n" + VARIETY
        + "\n\n---\n\nWrite one sentence per slot for each verb below. Return every verb by its id.\n"
        + "Output: use the Write tool to save one JSON object to " + str(out) + "\n"
        + "{\"verbs\": [{\"id\": ..., \"sentences\": [{\"slot\": int, \"lat\": str, \"ar\": str, \"en\": str}]}]}\n"
        + "with one sentence for every slot listed, 48 per verb, valid JSON. Do not run scripts or touch other files.\n"
        + "Reread each sentence against the rules before you write the file. Your final reply is one line: done and the count.\n\n"
        + verbs + "\n"
    )


def prep(a):
    every = json.loads((ROOT / "data/verbs.json").read_text())["verbs"]
    done = set(b.read(b.RAW_FULL, {})) | set(b.read(b.RAW_GEMINI, {}))  # a verb with a full set from either run
    verbs = [v for v in every if a.redo or v["id"] not in done]
    if a.level:
        verbs = [v for v in verbs if str(v["level"]) == a.level]
    if a.ids:
        want = set(a.ids.split(","))
        verbs = [v for v in verbs if v["id"] in want]
    verbs = verbs[:a.limit]
    d = Path(a.dir)
    (d / "in").mkdir(parents=True, exist_ok=True)
    (d / "out").mkdir(exist_ok=True)
    manifest = []
    for n, i in enumerate(range(0, len(verbs), a.group)):
        group = verbs[i:i + a.group]
        name = f"batch-{n:03d}"
        (d / "in" / f"{name}.md").write_text(task(group, (d / "out" / f"{name}.json").resolve()))
        manifest.append({"batch": name, "ids": [v["id"] for v in group]})
    (d / "manifest.json").write_text(json.dumps(manifest, indent=1) + "\n")
    print(f"{len(verbs)} verbs in {len(manifest)} batches -> {d}/in")


def ingest(a):
    d = Path(a.dir)
    manifest = json.loads((d / "manifest.json").read_text())
    every = json.loads((ROOT / "data/verbs.json").read_text())["verbs"]
    by_id = {v["id"]: v for v in every}
    raw = b.read(b.RAW_FULL, {})
    redo = []
    for m in manifest:
        path = d / "out" / f"{m['batch']}.json"
        if not path.exists():
            print(f"{m['batch']}: no output")
            redo += m["ids"]
            continue
        try:
            got = {x["id"]: x["sentences"] for x in json.loads(path.read_text())["verbs"]}
        except (json.JSONDecodeError, KeyError, TypeError) as e:
            print(f"{m['batch']}: unreadable ({e})")
            redo += m["ids"]
            continue
        total = ok = 0
        for k in m["ids"]:
            if k not in by_id:  # excluded from the app (data/raw/verb_notes.json): never merge its sentences
                continue
            if k not in got:
                print(f"{m['batch']}: {k} missing")
                redo.append(k)
                continue
            raw[k] = got[k]
            by_slot = {x["slot"]: x for x in got[k]}
            for s in b.slots(by_id[k], True):
                total += 1
                r = by_slot.get(s["slot"])
                if r and b.has_form(r, s) and not b.bad_script(r):
                    ok += 1
                elif k not in redo:
                    redo.append(k)
        print(f"{m['batch']}: {ok}/{total} slots pass the form and script checks")
    if a.check_only:
        print("check only: nothing merged")
    else:
        b.write(b.RAW_FULL, raw)
        b.build(every)
    if redo:
        print("\nincomplete (rerun with prep --ids):", ",".join(redo))


def slot_of(x):
    """Slot number of a built sentence {t, p, neg}: the order of build_examples.slots(full=True)."""
    return b.TENSES.index(x["t"]) * 16 + x["p"] * 2 + (1 if x.get("neg") else 0)


def review_source(spec, every):
    """{id: [sentence with slot]} from the built data/examples, or from the outputs of a generation run."""
    if spec == "examples":
        full = set(b.read(b.RAW_FULL, {})) | set(b.read(b.RAW_GEMINI, {}))
        out = {}
        for v in every:
            f = ROOT / "data/examples" / f"{v['id']}.json"
            if v["id"] in full and f.exists():
                out[v["id"]] = [{**x, "slot": slot_of(x)} for x in json.loads(f.read_text())]
        return out
    out = {}
    for f in sorted((Path(spec) / "out").glob("*.json")):
        for x in json.loads(f.read_text())["verbs"]:
            out[x["id"]] = x["sentences"]
    return out


REVIEW_OUT = """
---

Review every sentence below. Return every verb by its id.
Output: use the Write tool to save one JSON object to {out}
{{"verbs": [{{"id": ..., "issues": [{{"slot": int, "why": str, "lat": str, "ar": str, "en": str}}]}}]}}
List ONLY the sentences that fail, one entry each, with why (a few words naming the defect) and either the
corrected lat, ar and en or three empty strings to drop the sentence. A sentence you do not list counts as ok, so
check all of them, one by one. Every verb id must appear, with an empty issues list if all its sentences are fine.
Valid JSON. Do not run scripts or touch other files. Your final reply is one line: done, and how many you flagged.

"""


def review_prep(a):
    every = json.loads((ROOT / "data/verbs.json").read_text())["verbs"]
    src = review_source(a.src, every)
    verbs = [v for v in every if v["id"] in src]
    if a.ids:
        want = set(a.ids.split(","))
        verbs = [v for v in verbs if v["id"] in want]
    verbs = verbs[:a.limit]
    d = Path(a.dir)
    (d / "in").mkdir(parents=True, exist_ok=True)
    (d / "out").mkdir(exist_ok=True)
    manifest = []
    for n, i in enumerate(range(0, len(verbs), a.group)):
        group = verbs[i:i + a.group]
        name = f"review-{n:03d}"
        text = r.SYSTEM + REVIEW_OUT.format(out=(d / "out" / f"{name}.json").resolve()) + \
            "\n\n".join(r.block(v, src[v["id"]]) for v in group) + "\n"
        (d / "in" / f"{name}.md").write_text(text)
        manifest.append({"batch": name, "ids": [v["id"] for v in group]})
    (d / "manifest.json").write_text(json.dumps(manifest, indent=1) + "\n")
    (d / "source.json").write_text(json.dumps({k: src[v["id"]] for v in verbs for k in [v["id"]]}, ensure_ascii=False))
    print(f"{len(verbs)} verbs in {len(manifest)} review batches -> {d}/in")


def review_ingest(a):
    d = Path(a.dir)
    manifest = json.loads((d / "manifest.json").read_text())
    src = json.loads((d / "source.json").read_text())
    by_id = {v["id"]: v for v in json.loads((ROOT / "data/verbs.json").read_text())["verbs"]}
    out_path = Path(a.out) if a.out else ROOT / "data/raw/examples/opus-reviewed.json"
    done = b.read(out_path, {})
    redo, flagged, total = [], 0, 0
    for m in manifest:
        path = d / "out" / f"{m['batch']}.json"
        try:
            got = {x["id"]: x["issues"] for x in json.loads(path.read_text())["verbs"]}
        except (OSError, json.JSONDecodeError, KeyError, TypeError) as e:
            print(f"{m['batch']}: no usable output ({e.__class__.__name__})")
            redo += m["ids"]
            continue
        for k in m["ids"]:
            if k not in by_id:  # excluded from the app: no review needed
                continue
            if k not in got:
                print(f"{m['batch']}: {k} missing")
                redo.append(k)
                continue
            bad = {x["slot"]: x for x in got[k]}
            verdicts = [{"slot": x["slot"], "ok": x["slot"] not in bad, "why": bad[x["slot"]]["why"] if x["slot"] in bad else "",
                         **{f: (bad[x["slot"]][f] if x["slot"] in bad else "") for f in ("lat", "ar", "en")}}
                        for x in src[k]]
            done[k] = r.settle(by_id[k], src[k], verdicts)
            total += len(src[k])
            flagged += len(bad)
    b.write(out_path, done)
    print(f"{flagged} of {total} sentences flagged ({flagged / max(total, 1):.1%}) -> {out_path}")
    if redo:
        print("incomplete:", ",".join(redo))


def main():
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    sub = ap.add_subparsers(dest="cmd", required=True)
    p = sub.add_parser("prep")
    p.add_argument("--level")
    p.add_argument("--ids")
    p.add_argument("--limit", type=int)
    p.add_argument("--redo", action="store_true", help="also verbs that already have a full set (for comparison runs)")
    p.add_argument("--group", type=int, default=5, help="verbs per subagent (default 5)")
    p.add_argument("--dir", default=str(DEFAULT_DIR))
    i = sub.add_parser("ingest")
    i.add_argument("--dir", default=str(DEFAULT_DIR))
    i.add_argument("--check-only", action="store_true", help="report pass rates, merge nothing")
    rp = sub.add_parser("review-prep")
    rp.add_argument("--dir", required=True)
    rp.add_argument("--src", default="examples", help="'examples' or a generation run's directory")
    rp.add_argument("--ids")
    rp.add_argument("--limit", type=int)
    rp.add_argument("--group", type=int, default=6, help="verbs per reviewer (default 6)")
    ri = sub.add_parser("review-ingest")
    ri.add_argument("--dir", required=True)
    ri.add_argument("--out")
    a = ap.parse_args()
    {"prep": prep, "ingest": ingest, "review-prep": review_prep, "review-ingest": review_ingest}[a.cmd](a)


if __name__ == "__main__":
    sys.exit(main())
