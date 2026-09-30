# T006 report (v3: full 23-line rebuild from a user-supplied draft)

## What I changed

- The tech lead (owner, in chat) supplied a 23-position draft
  (`opposition_key_squares_23_levels.json`, not committed anywhere — pasted
  directly) and asked for the live course to be replaced with it, with coach
  text added. Per AGENTS.md rule 1 (chess facts come from oracles only, never
  from an author's own judgement or an external file's self-reported
  checks), I did not trust that file's own `"legality-checked": true` claim.
  Every FEN and move was independently re-derived and re-verified here.
- Wrote `scripts/courses/build-opposition-key-squares-v3.py`. It queries the
  live Lichess tablebase (`https://tablebase.lichess.ovh`, cached to
  `scratch/opposition-v3/tablebase-cache.json`) for every position in all 23
  lines and fails closed on: an invalid/game-over start position, a wrong
  root result, an illegal move, a move that changes the declared result, a
  falsely-claimed "only move" (checked against every legal alternative, not
  just the ones the draft expected), or a coach-text word-budget/"Play
  `<SAN>`." violation.
- Extended the schema: `MainLineStep` in `src/lib/courses/types.ts` gained an
  optional `alternatives?: AlternativeMove[]` field (`{san, uci, category,
  checkmate?}`), and `scripts/courses/course-explanations.test.ts`'s
  `generatorSteps()` now reads `step.alternatives ?? []` from the shipped
  JSON instead of hardcoding `[]`. This was requested explicitly: the v2
  build had to reword around any coach text that named a losing alternative
  move by SAN, because the shipped schema had nowhere to persist the
  oracle-verified data that would let `verify.mjs` accept it. `facts.mjs`
  and `verify.mjs` already supported reading `step.alternatives` (comments
  in `mainline.mjs` confirmed the convention); only the schema and the one
  test helper that read from the JSON needed the change. One line in this
  course (`key-square-first-opposition-second`) now names a specific losing
  alternative by SAN ("grabbing the opposition with Ke4 only draws") and is
  fact-checked, not just narrated.
- Replaced `static/courses/opposition-key-squares.json` (23 lines, 6 levels)
  and synced `static/tracks.json` (`startFen`, `description`, `lineIds`).
  Regenerated `static/course-review-flags.json` and
  `verify/legality/differential_dataset.json`.
- Did **not** touch `content/legacy/`, any other course, or
  `proposals/opposition-key-squares-v2.proposal.{json,md}` /
  `scripts/courses/verify-opposition-key-squares-v2.py` (left as history).

## Two source corruptions found and fixed (reported, not silently patched)

- OKS-01/02's FEN in the draft (`5k3/8/8/8/8/8/5P3/5K3 w - - 0 1`) does not
  parse: two rank strings sum to 9 squares, not 8, and — as given — would
  put White's king on the wrong file relative to its own move list (`Ke2`
  first). Reconstructed as `5k2/8/8/8/8/8/5P2/4K3 w - - 0 1` (White Ke1/Pf2,
  Black Kf8) to match the move list, then independently verified.
- OKS-20's final move UCI (`e5e5`) is not a legal move (same square twice).
  The move list's own pattern (a repeated mirroring cycle) makes the
  intended move unambiguous; corrected to `d5e5`.
- Everything else in the 23-position draft (FENs, move legality, claimed
  results) checked out against the live tablebase once these two were fixed
  — I want to be clear this was not a wholesale rewrite of the source data,
  just these two specific corrections.

## Schema-fit problem found and how I resolved it

- `LineResult` (`src/lib/courses/types.ts`) is `'win' | 'draw'`, always from
  White's perspective — every other line in every course in this repo is
  framed as "White wins or draws." Two draft positions (OKS-18, OKS-21) were
  "White loses" (`0-1`) teaching points, told from the losing side's
  perspective on purpose (a "recognise the defender's key squares" and a
  real Maróczy–Marshall game where Black wins).
- I did not invent a `'loss'` result or bend the schema. I recoloured both
  positions instead: swap every piece's colour AND mirror the board
  vertically (rank 1↔8), then flip side-to-move — a relabelling of which
  side is called "White," not a new chess claim. (A colour swap alone would
  leave pawns pointing the wrong way; the vertical mirror restores a
  consistent "forward" direction for the newly-relabelled colours.) I got
  this wrong on the first attempt — colour-swap only, no mirror — and the
  build script correctly failed closed with an illegal-move error, which is
  what caught it. After the fix, both recoloured positions were
  independently re-verified against the live tablebase, not assumed correct
  from the transform.
- These are `key-squares-belong-to-the-attacking-pawn` (Level 4) and
  `maroczy-marshall-1903` (Level 6).

## Historical attributions — one confirmed, one softened

- I ran a live web search against the two other named "real game" citations
  in the draft before shipping them as historical claims:
  - **Maróczy–Marshall, Monte Carlo 1903**: confirmed. The search result's
    quoted continuation (`1...Kg4! 2.Kh2 Kf3 3.Kh3 g4+ 4.Kh2 Kf2! 5.Kh1 Kg3
    6.Kg1 Kh3!`) matches the draft's move list move-for-move.
  - **Gligorić–Fischer, Yugoslavia 1959**: confirmed. The cited drawing idea
    (`1...Kb8`, then `2.Kc5 Kc7!` or `2.Kb5 Kb7!` draws) matches the draft.
  - **"Kamsky–Kramnik, 2009"**: I could only confirm that a Kamsky–Kramnik
    2009 king-and-pawn stalemate endgame of this general type is referenced
    in endgame literature — I could not independently confirm the exact
    moves or which player had which colour. Per the prime directive (report
    concerns, don't invent chess-content claims), I did not ship this as a
    verified game attribution: the line is retitled "Level 6 — A Modern
    Stalemate Save" and its coach text no longer names either player. The
    position and moves themselves are still fully oracle-verified — only the
    specific "this is that exact game" claim was removed.

## Content re-scoping: shortened every full-game line

- Several draft lines played a complete game to promotion/stalemate/
  repetition (up to 28 plies). Every *other* line in this course (and every
  line in every other shipped course) caps at 1–3 plies, because each White
  move needs its own individually fact-checked coach-text string. Playing
  every draft line to its natural end would have needed roughly 110 such
  strings for this course alone, all describing repetitive "king walks one
  square closer" moments.
- I truncated 13 of the 23 lines to a verified *prefix* of the same
  oracle-checked move sequence (never a different sequence), stopping once
  the technique being taught is secured — typically the moment the king
  reaches a key square, or (for `maroczy-marshall-1903`) after the position
  is clearly winning. This is a real re-scoping decision, not just a bug
  fix, so flagging it explicitly: the full games are still teachable
  material if the owner wants a "full game replay" feature at some point,
  but that is not what this course's per-move coaching format is built for.

## How I verified it (commands run, results)

- `verify/legality/.venv/bin/python scripts/courses/build-opposition-key-squares-v3.py`
  — clean run. Every line's root position, every move's legality, every
  move's result-preservation, and every claimed "only move" (checked against
  the full legal-move list, not assumed) passed against the live tablebase.
  Also self-checks that no coach text claims "only move" for a step that
  isn't actually unique (this caught nothing wrong in the final version, but
  would fail closed if it had).
- `npx vitest run` (full suite): **32 test files passed, 265 tests passed**
  — the same 265 as this branch's pre-task baseline (this session added no
  new test files, only the one-line `alternatives ?? []` change to an
  existing helper in `course-explanations.test.ts`).
- `npm exec svelte-check -- --tsconfig ./tsconfig.json`: **0 errors, 0
  warnings.**
- `npm run build`: succeeded.
- `verify/legality/.venv/bin/python verify/legality/generate_review_flags.py`:
  "Checked 459 lines (6125 variants) across 27 courses. Flagged 85 lines
  across 13 courses." Confirmed programmatically that none of the 85 flagged
  lines belong to `opposition-key-squares`.
- `verify/legality/.venv/bin/python verify/legality/export_differential_dataset.py`:
  "Wrote 13163 unique FENs."
- Visuals: reused the prior session's standalone checker
  (`node scratch/opposition-visuals/verify.mjs`), which re-implements
  `keySquareVisuals()`'s extraction logic and checks it against the real
  published JSON: **42 highlighted squares checked, 0 invented; 64 arrows
  checked, 0 illegal.** `keySquareVisuals()` itself was not modified — it
  already generalizes across any line in this course (no line-id
  hardcoding), so it picked up the new content with no code change.
- Historical attributions: `WebSearch` for each of the three cited games
  (see above).

## What I did NOT verify

- I did not visually screenshot the rendered app for this course (no dev
  server driven, no browser screenshot this session) — verification here is
  mechanical (oracle + the app's own contract tests + the visuals-checker
  script), not a human/visual pass.
- I did not confirm the exact moves or colours of the "Kamsky–Kramnik 2009"
  game beyond a general web search; I removed the specific attribution
  rather than resolve the uncertainty (see above).
- I did not audit this course's 23 positions against every other course's
  positions for overlap beyond reading the draft's own stated exclusions
  (no rook pawns, no triangulation/outflanking as the teaching point) and
  spot-checking that they hold in the shipped FENs.
- I did not re-verify the draft's own `why_here` pedagogical framing beyond
  what's needed to write accurate coach text — I did not evaluate whether
  this is the best possible 23-position curriculum, only whether the
  content shown is factually correct.

## Chess content concerns found (reported only, nothing fixed beyond what's noted above)

- The "Kamsky–Kramnik 2009" attribution issue above.
- The two FEN/move corruptions above — I fixed them because they were
  objectively broken (unparseable FEN, illegal move), not judgement calls,
  but flagging that the source draft should not be treated as reliable
  without independent verification if it's reused for other courses.

## Open questions for tech lead / owner

- Are the 13 shortened lines acceptable, or should any of them (especially
  the two full "textbook conversion" lines in Level 1, or the three real
  master games in Level 6) be extended back toward their full length in a
  follow-up task? That would mean authoring roughly 45 more individually
  fact-checked coach-text strings.
- Should `scripts/courses/verify-opposition-key-squares-v2.py` and
  `proposals/opposition-key-squares-v2.proposal.{json,md}` be deleted now
  that v3 supersedes v2 (matching the earlier "remove superseded v1
  proposal/build scripts" cleanup), or kept as history? I left them
  untouched, out of scope for this task.
- The new `alternatives` schema field is currently only populated for this
  course. Should other courses' generator scripts be updated to populate it
  too (letting their coach text name specific alternative moves the way
  `key-square-first-opposition-second` now does), or should that stay
  opt-in per course?

## Suggestions (out of scope)

- A "full game replay" mode (distinct from the per-move coaching format)
  would be a better home for the two full textbook conversions and three
  real games than trying to force them into this course's step-by-step
  format.

## Not committed

Nothing has been committed. `git status --short`:
```
 M scripts/courses/course-explanations.test.ts
 M src/lib/courses/types.ts
 M static/course-review-flags.json
 M static/courses/opposition-key-squares.json
 M static/tracks.json
 M verify/legality/differential_dataset.json
?? scratch/opposition-v3/
?? scripts/courses/build-opposition-key-squares-v3.py
```
