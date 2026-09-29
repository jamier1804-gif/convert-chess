# Proposal: Opposition and Key Squares rewrite

**Artifact:** `proposals/opposition-key-squares.proposal.json`

**Status:** Approved by the owner in chat and published to `static/courses/` on the T006 branch. `content/legacy/` remains unchanged.

## Course shape

This is a seven-level replacement built from scratch. The order is deliberate:

1. protect the promotion square;
2. stop a king from blockading an advanced pawn;
3. take direct opposition;
4. spend a pawn move as a spare tempo;
5. choose the far-side route to a verified key square;
6. use opposition from the defending side to hold a draw;
7. combine the approach and opposition in a two-decision final test.

The course contains nine learner decisions. At every decision, the taught move
is the **only** legal move that preserves the level's stated win or draw. This
avoids the current Learn-mode problem where an equally correct move can be
rejected because the UI accepts only one hard-coded continuation.

## Oracle verification

- Legality and move replay: `chess==1.11.2` plus the repository legality
  checker; all 20 unique FENs pass.
- Outcomes and accepted move sets: local Syzygy 3–5-man WDL tables. All seven
  starting outcomes and every continuation were probed exactly.
- Defender replies: Stockfish 18, `Threads=1`, fixed 100,000-node searches.
  Every automated reply in the proposal is Stockfish's first-ranked move and
  preserves the Syzygy result.
- The Level 5 statement about c6 was checked with either side to move in the
  exact piece placement described by the lesson.
- Regeneration is deterministic: the proposal and published course both have
  SHA-256 `28cd076507789a5ff12776b76badeeb26160042efc822d080e199e876539f073`.

## Deliberate limitations

- There are no Practice variants yet. Mirrored or shifted positions should be
  generated and independently oracle-checked only after the owner approves the
  seven lesson concepts and their order.
- Lines stop once the level's teaching decision is demonstrated. They do not
  pad every winning example out to promotion, because later positions often
  have several equally winning moves and Learn mode would reject those
  alternatives arbitrarily.

## Owner approval

The owner explicitly instructed that this proposal replace the old live course.
The published JSON is byte-for-byte identical to this proposal. Deployment of
the branch remains subject to the repository's normal merge/deploy process.
