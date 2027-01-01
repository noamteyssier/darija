# Practice roadmap and agent tasks

All eight tasks are implemented locally on `practice/roadmap`, based on the #83 head `7f2253a`. The changes have not been published. The separate [exercise backlog](exercises.md) covers new lesson content.

## Try the integrated changes

Choose a five-question Numbers round. Miss one answer and finish the round. Include the slowest correct answers in a review and compare the results with the expanded review on Progress. Home shows the most recent completed result for the drill you resume.

To test a later visit, leave a mistake uncorrected and reload. Under Recent misses on Progress, follow the Numbers link. The link takes you to the review button. The timer for saved practice starts only when you press it.

- Numbers keeps the newest 20 distinct misses in this browser. A review takes up to five. Correct answers clear matching entries immediately. Leaving early keeps unanswered items.
- Value and direction identify a question. For example, `42|en-ar` and `f|1/2|ar-en` reconstruct a whole number and a fraction. Ordinary settings stay in place.
- Previous times appear only for timed attempts with matching answer mode and script. A correction still counts when those settings change. Older reviews without recorded correctness retain their previous times.
- The queue travels with progress exports and clears on drill reset. The five most recent completed rounds remain separate from it.

## Starting point

At handoff, these PRs are open in dependency order. Check their live state before branching. Each PR targets the one before it, starting with main.

| PR | Branch | Already implemented |
| --- | --- | --- |
| [#78](https://github.com/noamteyssier/darija/pull/78) | ui/compact-drills | Compact drill settings |
| [#79](https://github.com/noamteyssier/darija/pull/79) | ui/typed-answers | Typed responses |
| [#80](https://github.com/noamteyssier/darija/pull/80) | ui/practice-home | Home and continue practice |
| [#81](https://github.com/noamteyssier/darija/pull/81) | ui/practice-rounds | Finite rounds and mistake review |
| [#82](https://github.com/noamteyssier/darija/pull/82) | ui/answer-timing | Active time per answer and recent rounds |
| [#83](https://github.com/noamteyssier/darija/pull/83) | ui/slow-review | Optional retry of up to three slow correct answers |

## Completed tasks

| ID | Task | Local branch | Commit |
| --- | --- | --- | --- |
| R1 | Validate review outcomes | `agent/r1` | `fb29f94`, `f4bc1ab` |
| R2 | Test timing across answer modes | `agent/r2` | `38eb9b0` |
| H1 | Show the last completed round on Home | `agent/h1` | `2608604` |
| F1 | Filter round history | `agent/f1` | `1619f68` |
| U1 | Improve mobile and keyboard review | `agent/u1` | `b6a243c` |
| S1 | Save missed Numbers questions | `agent/s1` | `377585d` |
| S2 | Practice saved mistakes on a later visit | `agent/s2` | `fbcf1aa` |
| L1 | Link Progress to saved practice | `agent/l1` | `c6b5cd1` |

### Assignment template for future tasks

> Take task [ID] from docs/practice-roadmap.md. If absent in your worktree, read it with `git show docs/practice-roadmap:docs/practice-roadmap.md` in the shared repository. Check its dependencies and claim it before editing. Work in a dedicated worktree. Read the task, shared rules and relevant existing tests. Implement only that scope, run the acceptance checks and commit separately. Return the branch, commit, base, tests run, preview steps and any unresolved risks. Include a mobile screenshot for UI changes. Publish a PR only when requested.

## First wave

### R1 · Validate review outcomes

**Goal** — tell a learner what improved after retrying. Start from `fb29f94` in the shared local repository. If working from a remote clone, obtain that commit from the coordinator first. Review the diff against #83 and keep the feature separate from this document.

- [x] Verify that an incorrect answer followed by a correct one counts as a correction even when slower. A faster wrong answer earns no improvement.
- [x] Compare only previously correct answers for “Faster and still correct”. Ties at displayed precision do not count. Hide groups with zero eligible questions.
- [x] Cover a second retry, a tie and an older saved review without `previousGood`. Older times remain readable without invented outcomes.
- [x] Confirm the review summary and expanded Progress entry agree after reload. Extend `test_slowest_review` or add focused cases. Return a branch ready to target #83.

### R2 · Test timing across answer modes

**Goal** — catch double grading and time lost during UI changes. Use `test_round_active_time` in `test_smoke.py` as the clock example. This is a test-only task.

- [x] Exercise Choose and Type in Numbers and the tile interaction in Word order. Use deterministic prompts and a controlled clock.
- [x] Verify one saved row per graded question. Empty submissions and repeated Enter presses must not grade a question twice.
- [x] Verify a five-question round records five times. Exclude feedback, open Settings and hidden-tab time. Check that changing the round length discards unfinished results.
- [x] Run the new file on mobile and desktop viewports. Hand off any reproducible failure with the smallest steps and expected elapsed milliseconds.

### H1 · Show the last completed round on Home

**Goal** — let returning learners see the result of their last session before continuing. Extend `refreshPractice()` in `index.html` using existing markup and styles.

- [x] Show one compact line for the resumed drill’s latest completed round, including score and average answer time. Label reviews clearly.
- [x] Preserve the existing destination and topic. Never show another drill’s result. Keep the welcome state unchanged for new learners or when history is missing.
- [x] Test fresh storage, two drills with different dates, a review and returning via browser Back. Verify a long topic fits at 360 px. Use text-safe rendering for imported data.

### F1 · Filter round history

**Goal** — find one drill or compare reviews with ordinary rounds. Scope controls to the Round times section of Progress. Reuse existing form styles.

- [x] Offer a drill selector and All / Rounds / Reviews. Derive drill options from available history and keep newest first.
- [x] Combine filters, show a useful empty state and offer a way to clear both. Leave daily totals and drill statistics untouched.
- [x] Test two drills, overlapping dates, old records and no history. Verify keyboard navigation and that opening a result still shows its answer times. Keep filters local to this view.

## Second wave

### U1 · Improve mobile and keyboard review

**Goal** — complete a round and retry it without a mouse. Build on R1 so review outcomes are included.

- [x] Walk through a mixed round, a perfect round and a retry using Tab, Enter and Space. Keep focus visible when the answer controls disappear and when the next question opens.
- [x] Give the optional retry checkbox a clear accessible name. Ensure the retry button announces the selected question count. Keep correctness understandable without color.
- [x] Test long Arabic and Latin prompts at 320 px and desktop width. Check wrapping, reading order and horizontal overflow. Recheck swipe navigation with `test_swipe.py`.

## Later visits · Numbers pilot

These tasks test whether a learner can return to missed questions tomorrow. Keep the pilot limited to Numbers until item identity, settings and reset behavior are verified. Do not infer question identity from displayed text.

### S1 · Save a small queue of missed Numbers questions

**Goal** — define a reliable handoff for S2. Inspect the whole-number and fraction keys in `assets/numbers.js` and document how to reconstruct the same value and direction.

- [x] Persist a versioned list in the Numbers drill record, capped at 20 distinct misses, newest first. Use a stable identifier and minimal reconstruction fields. Keep live objects and rendered HTML out of storage.
- [x] A repeated miss moves to the front. A correct answer removes the same item. Preserve unrelated entries. Ignore invalid or obsolete records.
- [x] Verify reload, reset, export/import and older saves. Keep the existing five-round history independent. Give S2 a sample record, validation rules and a tested reconstruction function.

### S2 · Practice saved mistakes on a later visit

**Goal** — start a short, explicit review from Numbers after reload.

- [x] Show “Review saved mistakes” with the valid count when items exist. Use at most five per session. Preserve ordinary settings and explain when a saved item comes from another set.
- [x] Reuse grading and active timing. Show a previous time only when a comparable attempt exists. Avoid logging twice or clearing unanswered items on exit.
- [x] Test mixed results, early exit, stale entries and clearing the final mistake. Define a safe link for L1 that opens Numbers at the review action without automatically grading or starting a timer for saved practice.

### L1 · Link Progress to saved practice

**Goal** — give learners a next action from Progress once the pilot works.

- [x] Show the available Numbers count and link using S2’s agreed destination. Hide the action for an empty or invalid queue. Keep it independent of history filters.
- [x] Verify the complete flow from a missed question through reload, Progress, retry and returning to Progress. Check that the count updates after browser Back and disappears after reset.

## Verification

The integrated branch includes `898fa5d`, which limits time comparisons to matching answer modes and scripts. All 176 tests passed on the integrated code. Ruff passed for `tests/e2e`. A Chromium smoke test completed a five-question Numbers round and review, then loaded Numbers and the expanded Progress result offline at 360 px.

Run `uv run pytest -q` from the integrated worktree with Playwright Chromium installed. Use a fresh browser profile for manual checks. After the offline cache warms, reload Numbers and Progress without a network connection and check the same review in both places.

## Original branching instructions

Use a dedicated branch per task, for example `agent/h1-home-round`. Start independent tasks from the current head of #83 or its merged successor. R1 uses the local commit above. Dependent work starts from the prerequisite branch. For multiple dependencies, verify both changes are present in the selected base. Keep parallel tasks as siblings until integration order is agreed.

The following example records how to start H1 from scratch. The local H1 branch above already contains the completed work.

```sh
git fetch origin
git worktree add -b agent/h1-home-round ../darija-h1 origin/ui/slow-review
cd ../darija-h1
uv sync
uv run playwright install chromium
uv run pytest -q tests/e2e/test_home_round.py
uv run pytest -q
```

Use the relevant test filename for each task. Serve the worktree with `python3 -m http.server 8765 --bind 127.0.0.1` on an unused port. Use a fresh browser profile or port per worktree to isolate local progress and the offline cache.

- Keep learner data local. Preserve existing imports, resets and Endless mode. Never use a learner’s real history as a test fixture.
- Follow the [offline app instructions](../README.md#offline-app-pwa) when adding runtime assets. Verify offline reload after the cache warms.
- Include test results and any remaining failures in the handoff. Before integration, run the full suite on the combined changes and smoke-test one five-question round through review and Progress.
