# T002: Known-bad corpus v1 (red-team fixtures)

**Assignee:** Codex
**Branch:** `task/T002-known-bad`
**Depends on:** nothing. The fixtures in this task are deliberately independent of the level format.
**Read first:** `AGENTS.md`

## Goal

Build a set of deliberately broken examples that every future version of the verification pipeline must reject, plus a small set of clean examples it must pass. These are what stop our tests from simply repeating our own assumptions.

## Independence rule

Do not read or depend on any code in `verify/` outside `verify/fixtures/`, or on Claude Code's branches. Build the fixtures from the rules of chess and the documented incidents only.

## Fixture format

Write one YAML file per fixture, in `verify/fixtures/known_bad/<category>/`:

```yaml
id: KB-LEGAL-001
category: legality     # legality | solution_set | opponent_reply | tree | concept | text | annotation
origin: synthetic      # synthetic | legacy_incident
legacy_ref: null       # original file path + level id, if origin is legacy_incident
fen: "..."
context: {}            # anything else the case needs: scripted moves, claimed text, concept tag, arrows
expected_rejection: OPPOSITE_SIDE_IN_CHECK
why_this_is_bad: >
  A plain-English reason that the owner can verify in under a minute.
```

Known-good fixtures use the same format in `verify/fixtures/known_good/`, with `expected_rejection: null`.

Keep the positions as simple as possible, with few pieces, so the owner can verify each one by eye.

## Part A: Synthetic legality cases

Create at least one fixture for each case below, and at least 15 legality fixtures in total:

- the non-moving side is in check
- the kings are adjacent
- the side to move is in check from three or more pieces
- a double check that no single previous move could have produced
- a pawn on the 1st or 8th rank
- more than 8 pawns on one side
- more promoted pieces than that side's missing pawns allow
- a king is missing
- one side has two kings
- castling rights are set while the king or rook is off its home square
- an en passant square is set, but no pawn could have just made the double move
- an en passant square is set, but the squares the pawn passed through are occupied

Then run each fixture through python-chess `Board.status()` in `scratch/` only, and record the results in a table in your report.

**If python-chess does not flag a case that you believe is illegal, do not change the fixture.** Record it in the report as a *coverage gap*. Finding those gaps is one of the main purposes of this task.

## Part B: Real legacy incidents

Search the existing course content, read-only and in its original location, for the incidents the owner reported:

1. the Short-Side Defence level where the non-moving king was already in check
2. the level that expects `Kg1`, where the owner reports that 17 moves preserve the draw
3. the levels where the owner reports that 4 or 11 moves achieve the required result, while the explanation presents one move as uniquely necessary
4. the material that confuses a skewer with a piece blocking a check

Turn each one into a fixture with `origin: legacy_incident` and a `legacy_ref`.

- **Do not compute solution counts yourself.** Put the owner's numbers in `why_this_is_bad` and mark them "reported by owner, not yet verified". The pipeline will verify them later.
- If you can't find an incident with confidence, list everything you searched and ask. **Never fabricate an incident fixture.**

## Part C: Structural cases

These are simple and use the `context` field. Create at least one fixture for each case:

- an accepted learner move that has no continuation and no terminal state
- a scripted opponent reply that is illegal in its position
- a scripted line that passes through an illegal position
- an arrow drawn from an empty square
- a highlight on a square that no text or claim refers to
- explanation text that says "the only move" when the context lists several accepted moves

## Part D: Known-good cases

Create at least 5 plainly valid fixtures, for example the initial position, a simple K+P v K position, and a position with valid castling rights and a valid en passant square. These catch false positives.

## Acceptance criteria

- There are at least 15 Part A fixtures covering every listed case, at least 6 in Part C and at least 5 in Part D.
- Every Part B incident is either captured as a fixture or documented as not found, with the search you did.
- `reports/T002-known-bad.md` uses the standard format and includes the python-chess results table, with coverage gaps called out.
- `git diff main` shows changes only under `verify/fixtures/`, `reports/` and `scratch/`.
