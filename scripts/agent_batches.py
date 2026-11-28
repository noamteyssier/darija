"""Example sentences written by parallel Claude subagents instead of `claude -p` (build_examples.py) or Gemini.

usage:
  python3 scripts/agent_batches.py prep   [--level 3] [--ids a,b] [--limit 20] [--group 5] [--dir DIR]
  python3 scripts/agent_batches.py ingest [--dir DIR]

prep:   picks verbs that have no full set yet (not in sonnet-full.json) and writes one task file per group,
        DIR/in/batch-NNN.md (the style rules plus the verbs and their 48 slots), and DIR/manifest.json.
        Each subagent reads one task file and writes DIR/out/batch-NNN.json: {"verbs": [{"id", "sentences"}]}.
ingest: merges every DIR/out/*.json into data/raw/examples/sonnet-full.json, rebuilds data/examples/, and
        reports, per batch, how many sentences survive the same checks build_examples.build applies.
        Prints the ids of verbs that are missing or lost sentences so they can be queued again with --ids.
"""
import argparse
import json
import sys
from pathlib import Path

import build_examples as b

ROOT = b.ROOT
DEFAULT_DIR = Path("/tmp/darija-batches")


def task(group):
    verbs = "\n\n".join(f"id: {v['id']}\n{b.describe(v, True)}" for v in group)
    return (
        b.STYLE
        + "\n\n---\n\nWrite one sentence per slot for each verb below. Return every verb by its id.\n"
        + "Output: a JSON object {\"verbs\": [{\"id\": ..., \"sentences\": [{\"slot\": int, \"lat\": str, \"ar\": str, \"en\": str}]}]}\n"
        + "with one sentence for every slot listed, 48 per verb.\n\n"
        + verbs + "\n"
    )


def prep(a):
    every = json.loads((ROOT / "data/verbs.json").read_text())["verbs"]
    done = b.read(b.RAW_FULL, {})
    verbs = [v for v in every if v["id"] not in done]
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
        (d / "in" / f"{name}.md").write_text(task(group))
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
    b.write(b.RAW_FULL, raw)
    b.build(every)
    if redo:
        print("\nincomplete (rerun with prep --ids):", ",".join(redo))


def main():
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    sub = ap.add_subparsers(dest="cmd", required=True)
    p = sub.add_parser("prep")
    p.add_argument("--level")
    p.add_argument("--ids")
    p.add_argument("--limit", type=int)
    p.add_argument("--group", type=int, default=5, help="verbs per subagent (default 5)")
    p.add_argument("--dir", default=str(DEFAULT_DIR))
    i = sub.add_parser("ingest")
    i.add_argument("--dir", default=str(DEFAULT_DIR))
    a = ap.parse_args()
    {"prep": prep, "ingest": ingest}[a.cmd](a)


if __name__ == "__main__":
    sys.exit(main())
