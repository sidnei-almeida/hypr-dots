---
name: review-loop
description: Code review in rounds with several agents at once - find, prove, fix, and look again with fresh eyes until a full round finds nothing. Use when the user asks for a review "até não sobrar nada", "buscando e arrumando", a review loop, a deep review with fixes, or types /review-loop. For a single look without fixes, use /code-review.
---

# Review loop

Rounds of **find → prove → fix**, repeated with new agents until a whole round proves nothing new.
Agents only look. The main session is the only one that proves and edits, so two agents never fight over a file.

The arguments may name a target (branch, commit range, PR, path). Without one, use the current branch
against main, or the uncommitted changes, or the last piece of work in this conversation. Say which.

## 1. Set up, once

- Work on a `wip/` branch. Never deploy or publish from this skill.
- In the scratchpad, make a folder for this review with `scope.diff` and `ledger.md`.
- The ledger has one line per finding, across all rounds: `id | file:line | claim | status | evidence`.
  Status is `proved`, `refuted`, `fixed` or `left` (real, but the user's decision or not worth it; say why).
- Write the **ground rules** that every agent gets: what the code is for, how to run its checks, where
  local data is, and what is off limits (production databases, deploys, paid or rate-limited services, git).

## 2. Find

Launch 4 agents in one message, each with one lens and nothing else to worry about. Pick the four that
fit the change, and rotate them between rounds so that nobody reviews with the same eyes twice:

| Lens | Question |
|:--|:--|
| Numbers | Recompute from the raw source, by another path. Does what the screen says match? |
| Failure | What if the network, a file, a job or the database fails halfway, is late, or repeats? |
| Time and edges | First and last item, empty, one, zero, null, the turn of the year, a new category |
| Contracts | Do both sides of each boundary (file, API, type, URL, table) agree, old versions included? |
| Use | Click, keyboard, phone, slow network, two languages, going back, changing things fast |
| Words | Does each sentence, on screen and in the docs, say only what the data supports? |
| Safety | Input, secrets, permissions, personal data, what a stranger could make it do |
| Weight | Duplicate or dead code, needless work, tests that would pass with the bug in |

Each agent gets: the ground rules, the path of `scope.diff`, its lens, the ledger (so that it does not
repeat what is known) and these orders:

- Read whole files, not only the diff. Do not edit anything in the repository.
- Report only defects with a concrete case: this input or state → this wrong result. Run something to
  show it whenever possible. No style, no "consider", no praise.
- At most 8, worst first, as `file:line | claim | case | how to reproduce`. "Nothing found" is a good
  answer; then list what was checked.

## 3. Prove

For each finding, reproduce it yourself: run it, or follow the exact path in the code. An agent's word is
not proof. Merge duplicates. What does not reproduce is `refuted`, with the reason, and stays in the ledger.

## 4. Fix

- The cause, not the symptom, and look for the same mistake elsewhere.
- When it can be tested, first a test that fails, then the fix.
- Run every check of the project after the round's fixes, and look at the screen if it changed.
- One commit per round. Then tell the user, in a line or two, what the round found and fixed.

## 5. Again, or stop

- Each new round has **new agents**, never a continued one, and covers the whole scope plus the fixes:
  a fix is new code, and new code has new bugs.
- Stop after a round that proves nothing new, and never before the second round.
- Stop at 5 rounds even if they still find something. Then the code has a deeper problem: say what it is
  instead of going on patching.
- If a round only brings trifles, fix them and stop.

## 6. Report

Short: rounds, how many were proved, refuted and fixed, the ones that mattered in plain words, and what
was `left` for the user to decide. A clean round means that these agents found nothing more, not that
there is nothing. Do not claim more than that.
