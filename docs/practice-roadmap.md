# Practice roadmap and agent tasks

The next goal is to help learners decide what to practice after a round. Start with trustworthy review results, make recent practice easy to find, then add a way to practice missed questions on a later visit.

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

**Local preview only.** Commit `fb29f94` on `preview/review-results` adds review outcomes. Task R1 starts with that implementation. The remaining tasks are proposals. The separate [exercise backlog](exercises.md) covers new lesson content.

## Dispatch board

Claim one ID in the shared task tracker or coordinating chat. Record the owner, branch and status there so agents in different worktrees can see assignments. Use **Ready → Claimed → In review → Done**. Mark a blocker with the dependency and what is missing.

| ID | Priority | Task | Start after | Primary files |
| --- | --- | --- | --- | --- |
| R1 | P0 | Validate review outcomes | Ready locally | common.js, quiz.js, style.css, test_smoke.py |
| R2 | P0 | Test timing across answer modes | Ready | new test_round_modes.py |
| H1 | P1 | Show the last completed round on Home | Ready | index.html, new test_home_round.py |
| F1 | P1 | Filter round history | Ready | progress.html, progress.js, new test_round_filters.py |
| U1 | P1 | Improve mobile and keyboard review | R1 | quiz.js, style.css, new test_review_access.py |
| S1 | P2 | Save a small queue of missed Numbers questions | U1 | numbers.js, quiz.js, new test_saved_misses.py |
| S2 | P2 | Practice saved mistakes on a later visit | S1 | numbers.html, numbers.js, quiz.js, new test_revisit.py |
| L1 | P2 | Link Progress to saved practice | S2 and F1 | progress.html, progress.js, new test_progress_revisit.py |

**First wave** — run R1, R2, H1 and F1 in parallel. With two agents, prioritize R1 and R2. JS and CSS paths above are under `assets/`. Test paths are under `tests/e2e/`. Keep first-wave changes in the listed files. If a test exposes a shared engine defect, report the failing case to the engine owner before editing the same code.

### Copyable assignment

> Take task [ID] from docs/practice-roadmap.md. If absent in your worktree, read it with `git show docs/practice-roadmap:docs/practice-roadmap.md` in the shared repository. Check its dependencies and claim it before editing. Work in a dedicated worktree. Read the task, shared rules and relevant existing tests. Implement only that scope, run the acceptance checks and commit separately. Return the branch, commit, base, tests run, preview steps and any unresolved risks. Include a mobile screenshot for UI changes. Publish a PR only when requested.

## First wave

### R1 · Validate review outcomes

**Goal** — tell a learner what improved after retrying. Start from `fb29f94` in the shared local repository. If working from a remote clone, obtain that commit from the coordinator first. Review the diff against #83 and keep the feature separate from this document.

- [ ] Verify that an incorrect answer followed by a correct one counts as a correction even when slower. A faster wrong answer earns no improvement.
- [ ] Compare only previously correct answers for “Faster and still correct”. Ties at displayed precision do not count. Hide groups with zero eligible questions.
- [ ] Cover a second retry, a tie and an older saved review without `previousGood`. Older times remain readable without invented outcomes.
- [ ] Confirm the review summary and expanded Progress entry agree after reload. Extend `test_slowest_review` or add focused cases. Return a branch ready to target #83.

### R2 · Test timing across answer modes

**Goal** — catch double grading and time lost during UI changes. Use `test_round_active_time` in `test_smoke.py` as the clock example. This is a test-only task.

- [ ] Exercise Choose and Type in Numbers and the tile interaction in Word order. Use deterministic prompts and a controlled clock.
- [ ] Verify one saved row per graded question. Empty submissions and repeated Enter presses must not grade a question twice.
- [ ] Verify a five-question round records five times. Exclude feedback, open Settings and hidden-tab time. Check that changing the round length discards unfinished results.
- [ ] Run the new file on mobile and desktop viewports. Hand off any reproducible failure with the smallest steps and expected elapsed milliseconds.

### H1 · Show the last completed round on Home

**Goal** — let returning learners see the result of their last session before continuing. Extend `refreshPractice()` in `index.html` using existing markup and styles.

- [ ] Show one compact line for the resumed drill’s latest completed round, including score and average answer time. Label reviews clearly.
- [ ] Preserve the existing destination and topic. Never show another drill’s result. Keep the welcome state unchanged for new learners or when history is missing.
- [ ] Test fresh storage, two drills with different dates, a review and returning via browser Back. Verify a long topic fits at 360 px. Use text-safe rendering for imported data.

### F1 · Filter round history

**Goal** — find one drill or compare reviews with ordinary rounds. Scope controls to the Round times section of Progress. Reuse existing form styles.

- [ ] Offer a drill selector and All / Rounds / Reviews. Derive drill options from available history and keep newest first.
- [ ] Combine filters, show a useful empty state and offer a way to clear both. Leave daily totals and drill statistics untouched.
- [ ] Test two drills, overlapping dates, old records and no history. Verify keyboard navigation and that opening a result still shows its answer times. Keep filters local to this view.

## Second wave

### U1 · Improve mobile and keyboard review

**Goal** — complete a round and retry it without a mouse. Build on R1 so review outcomes are included.

- [ ] Walk through a mixed round, a perfect round and a retry using Tab, Enter and Space. Keep focus visible when the answer controls disappear and when the next question opens.
- [ ] Give the optional retry checkbox a clear accessible name. Ensure the retry button announces the selected question count. Keep correctness understandable without color.
- [ ] Test long Arabic and Latin prompts at 320 px and desktop width. Check wrapping, reading order and horizontal overflow. Recheck swipe navigation with `test_swipe.py`.

## Later visits · Numbers pilot

These tasks test whether a learner can return to missed questions tomorrow. Keep the pilot limited to Numbers until item identity, settings and reset behavior are verified. Do not infer question identity from displayed text.

### S1 · Save a small queue of missed Numbers questions

**Goal** — define a reliable handoff for S2. Inspect the whole-number and fraction keys in `assets/numbers.js` and document how to reconstruct the same value and direction.

- [ ] Persist a versioned list in the Numbers drill record, capped at 20 distinct misses, newest first. Use a stable identifier and minimal reconstruction fields. Keep live objects and rendered HTML out of storage.
- [ ] A repeated miss moves to the front. A correct answer removes the same item. Preserve unrelated entries. Ignore invalid or obsolete records.
- [ ] Verify reload, reset, export/import and older saves. Keep the existing five-round history independent. Give S2 a sample record, validation rules and a tested reconstruction function.

### S2 · Practice saved mistakes on a later visit

**Goal** — start a short, explicit review from Numbers after reload.

- [ ] Show “Review saved mistakes” with the valid count when items exist. Use at most five per session. Preserve ordinary settings and explain when a saved item comes from another set.
- [ ] Reuse grading and active timing. Show a previous time only when a comparable attempt exists. Avoid logging twice or clearing unanswered items on exit.
- [ ] Test mixed results, early exit, stale entries and clearing the final mistake. Define a safe link for L1 that opens Numbers at the review action without automatically grading or starting a timer for saved practice.

### L1 · Link Progress to saved practice

**Goal** — give learners a next action from Progress once the pilot works.

- [ ] Show the available Numbers count and link using S2’s agreed destination. Hide the action for an empty or invalid queue. Keep it independent of history filters.
- [ ] Verify the complete flow from a missed question through reload, Progress, retry and returning to Progress. Check that the count updates after browser Back and disappears after reset.

## Branching and verification

Use a dedicated branch per task, for example `agent/h1-home-round`. Start independent tasks from the current head of #83 or its merged successor. R1 uses the local commit above. Dependent work starts from the prerequisite branch. For multiple dependencies, verify both changes are present in the selected base. Keep parallel tasks as siblings until integration order is agreed.

Example for H1 while #83 is open, from the repository root. Run the focused test after adding it.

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
