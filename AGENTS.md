# ConvertChess: Standing Orders for Coding Agents

Read this whole file before starting any task. It applies to every agent working in this repository, including Claude Code and Codex.

## Team

- **Tech lead (Claude, in chat):** writes task briefs in `tasks/`, reviews your reports and sets direction. The tech lead does not commit code.
- **Engineers (Claude Code, Codex):** implement tasks exactly as briefed.
- **Owner (human):** the product owner. The owner is the only person who can approve chess content or change the project's direction.

## Why this project exists

AI generated the original ConvertChess courses, and those courses contained several kinds of error:

- illegal positions, including one where the non-moving king was already in check
- arbitrary "correct" moves, where many moves achieved the goal but only one was accepted
- explanations that described things that were not on the board

The tests were written by the same process, so they repeated the same mistakes.

Our job is to build a system in which plausible-looking but wrong chess instruction cannot reach users.

## The prime directive

**You are not a chess authority.**

You do not invent, alter or "fix" chess content. Chess content means FENs, moves, accepted move sets, opponent replies, explanations, hints, feedback, arrows and highlights.

You may produce chess content only when a task explicitly tells you to. Even then, your output goes into `proposals/` as a proposal for the owner to review. It never changes approved or legacy content directly.

If you believe some chess content is wrong, report it. Do not correct it.

## Rules

1. **Chess facts come from oracles only.**
   - Legality comes from python-chess.
   - Endgame outcomes come from Syzygy tablebases.
   - All other evaluations come from Stockfish, with the version pinned in config.

   Never hard-code a chess judgement from your own reasoning into code, tests, comments or content. If no oracle can answer a question, the result is `UNKNOWN`, and `UNKNOWN` never counts as a pass.
2. **Fail closed.** An error, timeout, missing tablebase or unparseable input is a failure, never a skip. Do not use `try/except: pass` or anything equivalent. Never drop a level silently.
3. **Never write approvals.** Only the owner's sign-off tool may write `approval` records. Each approval is bound to a content hash, so any change to approved content invalidates it. Do not work around this, including in fixtures, migrations or scripts.
4. **Legacy content is read-only.** `content/legacy/` is a frozen snapshot of the original 27 courses. Never edit it. Conversions must write to new locations.
5. **Checks and their tests must be written independently.**
   - The agent that implements a check must not author the known-bad fixtures that prove the check works.
   - Every check needs at least one known-bad fixture that it rejects and at least one known-good fixture that it passes.
6. **No hidden thresholds.** Every numeric threshold lives in `config/thresholds.yaml`, with a comment explaining it. This covers engine node counts, win-probability gaps and maximum solution-set sizes, among others. If you change a threshold, say so in your report.
7. **Results must be deterministic.** Pin every dependency version. Run Stockfish with a fixed node count and `Threads=1` rather than time limits, so that results reproduce exactly.
8. **Stay in scope.** Do only what the task says. Do not refactor unrelated code, rename things or "improve" content. Put any other ideas in your report under *Suggestions*.
9. **When unsure, stop and ask.** Write the question in your report rather than guessing. This matters most for anything about chess meaning, teaching or product behaviour.
10. **Keep git clean.**
    - Use one branch per task, named `task/T00X-short-name`.
    - Make small commits.
    - Never force-push.
    - Never commit directly to `master`.
    - Never touch another agent's branch.

## Default ownership

| Area | Owner |
|---|---|
| `verify/` pipeline code, `schema/` | Claude Code |
| `verify/fixtures/known_bad/`, `verify/fixtures/known_good/`, mutation testing | Codex |
| Website runtime (client/server chess handling) | Assigned per task |
| `content/legacy/` | Nobody (read-only) |
| `approval` records | Owner only |

## Target repository layout

This layout is provisional. T001 will confirm or adjust it.

```
content/legacy/        frozen original courses + MANIFEST.sha256 (read-only)
content/levels/        new-spec levels, one file per level
proposals/             agent-produced drafts awaiting owner review
schema/                level spec schema + docs
verify/                verification pipeline (Python, python-chess)
verify/fixtures/       known_bad/ and known_good/
config/thresholds.yaml every numeric threshold, commented
reports/               one report per task
scratch/               throwaway scripts, never imported by real code
tasks/                 task briefs from the tech lead
docs/                  roadmap and design docs
```

## Definition of done

A task is done only when all of the following are true:

- Every acceptance criterion in the task file is met.
- Tests pass locally, and your report includes the exact commands and a summary of their output.
- The report has been written.

## Report format

Write your report to `reports/T00X-short-name.md`, using this structure:

```
# T00X report
## What I changed
## How I verified it (commands run, results)
## What I did NOT verify
## Chess content concerns found (reported only, nothing fixed)
## Open questions for tech lead / owner
## Suggestions (out of scope)
```

Be blunt about limitations. A report that overclaims is worse than one that admits gaps.
