# T006 report

## What I changed

- Created a from-scratch seven-level Opposition and Key Squares proposal at
  `proposals/opposition-key-squares.proposal.json`.
- Ordered the levels from near-promotion king support through direct
  opposition, spare tempos, a longer key-square route, defensive opposition,
  and a final combined exercise.
- Required every learner move to be the sole Syzygy move that preserves the
  stated result. The proposal has nine learner decisions; all nine have exactly
  one result-preserving move.
- Added concise, position-specific explanations for every learner move. Each
  opening explains the level goal; later prompts explain the defender's reply
  and the purpose of the response.
- Added `scripts/courses/propose-opposition-key-squares-v2.py`. It fails closed
  on an illegal position, missing tablebase result, result drift, non-unique
  learner move, non-top-ranked Stockfish reply, oracle-version drift, or coach
  text that violates the app's length/instruction contract.
- Added pinned oracle settings in `config/oracles.yaml` and the fixed Stockfish
  node budget, with a comment, in `config/thresholds.yaml`.
- Added the owner-facing review note at
  `proposals/opposition-key-squares.proposal.md`.
- After explicit owner approval in chat, replaced
  `static/courses/opposition-key-squares.json` with the proposal, synced
  `static/tracks.json`, regenerated the legality manifest and differential
  dataset, and updated the key-square overlay for the exact verified Level 5
  square. `content/legacy/` remains unchanged.

## How I verified it (commands run, results)

`verify/legality/.venv/bin/python scripts/courses/propose-opposition-key-squares-v2.py`

- Passed using `chess==1.11.2`, local Syzygy WDL tables, and Stockfish 18.
- Seven starting positions retained their declared result.
- Nine learner moves were each the only result-preserving legal move.
- Three automated defender replies were Stockfish rank 1 at 100,000 nodes;
  one of those replies was also the defender's only legal move.
- The exact Level 5 c6 key-square claim passed with either side to move.

`PYTHONPATH=verify/legality verify/legality/.venv/bin/python -c '<proposal FEN checker>'`

- 20 unique FENs checked with the repository checker: 20 valid, 0 invalid.

`verify/legality/.venv/bin/python -m py_compile scripts/courses/propose-opposition-key-squares-v2.py`

- Passed.

`npm test -- --run src/lib/courses/courseCoachText.test.ts src/lib/courses/reviewFlags.test.ts`

- 2 test files passed; 10 tests passed.

`npm test` (proposal stage)

- 32 test files passed; 262 tests passed.

`npm test` (published-course stage, after adding the required course introduction)

- 32 test files passed; 263 tests passed.

`npm exec svelte-check -- --tsconfig ./tsconfig.json`

- Passed with 0 errors and 0 warnings.

`npm run build`

- Production client and server builds passed.

`verify/legality/.venv/bin/python verify/legality/generate_review_flags.py`

- Checked 443 live lines and 6,125 variants across 27 courses.
- Regenerated `static/course-review-flags.json`; none of the seven new
  Opposition and Key Squares levels is flagged.

`verify/legality/.venv/bin/python verify/legality/export_differential_dataset.py`

- Regenerated 13,042 unique FEN oracle results.

`shasum -a 256 proposals/opposition-key-squares.proposal.json`

- Proposal and published live course:
  `28cd076507789a5ff12776b76badeeb26160042efc822d080e199e876539f073`.

`git diff --check`

- Passed with no whitespace errors.

## What I did NOT verify

- I did not generate Practice variants.
- I did not deploy the branch to Render or visually test the production URL;
  the new course will appear there only after the branch is merged/deployed.
- No tech-lead task brief exists at `tasks/T006-*.md`; the owner's chat request
  was the implementation brief. Therefore the repository's task-file portion
  of the formal definition of done cannot be checked yet.

## Chess content concerns found (reported only, nothing fixed)

- During generation, an initial broad statement that c6/d6/e6 always form a
  winning key-square band failed Syzygy for defender placements where the pawn
  could be captured. I removed that overclaim. The final text makes only the
  narrower c6 claim for Level 5's exact defender placement, which Syzygy verifies
  with either side to move.
- The current Learn UI accepts one exact move rather than a set of equivalent
  correct moves. To avoid teaching arbitrary engine preferences, every learner
  decision in this proposal was restricted to a position with one preserving
  move.

## Open questions for tech lead / owner

- Should a later task generate an independently verified Practice-variant set?
- The tech lead should add or confirm the T006 task brief before this is treated
  as formally complete under the repository definition of done.

## Suggestions (out of scope)

- Extend the course schema and Learn UI to support a set of accepted moves.
  That would allow future lessons to accept every oracle-equivalent move instead
  of restricting course design to unique-move positions.
