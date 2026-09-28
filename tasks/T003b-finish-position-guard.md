Save this whole message as tasks/T003b-finish-position-guard.md on branch task/T003-position-guard, then do it. Work in the main project folder on that branch. Don't push, and don't merge anything into master. Don't edit course JSON or any chess content.

0. Setup
- Copy docs/REJECTION_CODES.md from ../convertchess-redteam into this branch. It's the tech lead's file. Copy that one file only, and read nothing else in that worktree.
- List the commits on local master that aren't on origin/master (git log origin/master..master --oneline). Don't change them.

1. Project legality rules
In verify/legality/, implement these rules exactly as docs/REJECTION_CODES.md defines them:
- KINGS_ADJACENT, reported alongside OPPOSITE_SIDE_IN_CHECK
- IMPOSSIBLE_DOUBLE_CHECK
- PROMOTION_BUDGET_EXCEEDED, counting bishops separately by square colour
Every reason the checker returns must use the exact codes from that file.

2. Fixture run
Write a Vitest test that reads the YAML in verify/fixtures/known_bad/legality/ and known_good/legality/, as they are on this branch (the T002 corpus).
- All 16 known-bad fixtures must be REJECTED, including KB-LEGAL-004, 009 and 010.
- All 5 known-good fixtures must PASS.
- Judge rejected vs passed only, and ignore the code spellings in the fixtures (they're being renamed on another branch).
- Never edit the fixtures.
- "Documented coverage gap" is not an acceptable outcome.

3. Census v2
- Add every Line.variants[].fen and every mainLine fenBefore to the census.
- For each row, record:
  - piece_count
  - tb_coverable (7 pieces or fewer)
  - stm_mismatch (declared sideToMove differs from the FEN's side to move)
  - chain_break (fenBefore differs from the previous position; compare board, side to move, castling and en passant, and ignore clocks)
- Write the output to reports/T003-census-v2.csv.
- In the report, give: counts per flag; per course, the max piece count and the % that are tb_coverable; and a list of every stm mismatch and chain break.

4. Review-flags manifest
Regenerate static/course-review-flags.json so it includes the new reasons. If any shipped position is rejected ONLY by a project rule, stop, list it in the report, and don't add it to the manifest.

5. Runtime guard
- Add validatePosition(fen) in src/lib/trainer/, implementing the same rules in TypeScript.
- Call it before every loadFen in Learn and in Practice (including variants), and after every applied move.
- If it fails, don't render the board. Show "This lesson is temporarily unavailable while we check it."
- It must work independently of the manifest.

6. Differential test
Compare TS validatePosition with the Python checker over every shipped position and every fixture:
- If python-chess flags a position, TS must reject it.
- TS may reject a position python-chess passes as VALID only if every reason is a project rule.
- There must be 0 disagreements.

7. Final checks
The full test suite and svelte-check must be clean, and the CI workflow must still pass.

WHEN DONE
Update reports/T003-position-guard.md and print it in full here. Include a checklist of items 0–7, each marked done / not done with evidence (command + result).
