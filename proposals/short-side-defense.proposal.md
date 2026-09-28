# Proposal: Short-Side Defence rewrite

**File:** `proposals/short-side-defense.proposal.json`
**Status:** Draft proposal, not approved. Does not touch `static/courses/short-side-defense.json`.

## What this replaces

The live course had a known bug: Level 1 asked the learner to play `Kg1`
while 17 different moves preserved the draw (reported by the owner, recorded
in `reports/T002-known-bad.md`), and other levels had similar non-unique
"correct move" problems. This proposal is a full 8-line rewrite sourced from
real, citable material instead.

## Sourcing

Positions came from ChatGPT search output (see conversation), cross-checked
against Grok's independent output for the same topic. ChatGPT's output was
used because, unlike Grok's, it committed to full FENs and move sequences
that I could actually verify — see the comparison earlier in this
conversation for why. One external claim (the Ward–Arkell game) was
independently confirmed via web search: Round 3 of the 1994 British
Championship, Ward with White, draw — matching the citation exactly.

## Verification performed (this session)

- Every FEN (93 unique, 85 plies across 8 lines) checked against
  `python-chess Board.status()` — all VALID.
- Every FEN also checked against this project's own checker
  (`verify/legality/checker.py`, the T003b rules: KINGS_ADJACENT,
  IMPOSSIBLE_DOUBLE_CHECK, PROMOTION_BUDGET_EXCEEDED) — all clean, 0
  rejections.
- Every move chain replayed independently: each `moveUci` verified legal in
  its `fenBefore`, and verified to actually produce the claimed `fenAfter`.
  0 mismatches.
- `fenBefore` of each step verified to equal `fenAfter` of the previous
  step — no broken chains.
- `sideToMove` verified to match each starting FEN's own side-to-move
  token — this was a real bug class found in the live content by T003b
  (16 lines with mismatched metadata); this proposal doesn't repeat it.

**What I did NOT verify:** the exact page numbers and whether these are
verbatim the diagrams printed in the cited books (Emms, Keres, Matanović) —
I don't have the books themselves. I also did not independently confirm the
Ward–Arkell game's exact move list beyond the round/colours/result (which
did check out). Four positions carry ChatGPT's own citations without a
second independent source; I did not attempt to verify those separately.

## Design decision: who plays which side

The app hardcodes `mover === 'white'` as the learner's move, regardless of
which side is conceptually attacking or defending
(`src/routes/courses/[courseId]/[lineId]/learn/+page.svelte`). Since this
course is about learning to *defend*, most lines are colour-flipped
(`Board.mirror()` — swap piece colours, mirror ranks; a standard,
legality-preserving chess symmetry, not a content judgement) so White is
always the defender when that's the point being taught. Three lines
(3, 4, 5, 7) deliberately keep the learner on the attacking side instead —
these teach recognising and punishing a defence that's failed, which only
makes sense from that side. This is flagged as a design choice for review,
not a default I'd assume without saying so.

## Known limitation

Lines with `expectedResult: "win"` (3, 4, 5, 7) end at the point where the
source material stops — the win is clearly established but the line doesn't
play out to an actual checkmate. Continuing to mate would require moves
beyond what I verified from the sourced material, which I didn't want to
invent myself.

## Open questions for the owner

1. Does the role-switching design (learner sometimes defends, sometimes
   attacks) fit the course as intended, or should this stay
   defender-only and drop lines 3/4/5/7?
2. Are the four single-sourced positions (Emms pp.21-23 continuations,
   Keres diagram 152) acceptable without a second corroborating source, or
   should those get pulled from the book directly before this proceeds?
3. This is 8 lines against the type schema's suggested 10-15 — is 8
   sufficient for this topic, or should more be sourced?
