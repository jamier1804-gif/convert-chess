# Course audit v2 — excluding Pawn Endgame Foundations

Audited: 2026-09-30 (re-run after the courses were rebuilt per the v1 audit's recommendations)

Scope: all 14 courses outside `pawn-endgame-foundations`: 110 guided levels, 1,701 total steps.
Previous audit (v1, same day): 14 courses, 227 levels, 1,870 steps.

## Bottom line

This is a genuine rebuild, not a patch. Every major complaint from the v1 audit was acted on:

- **Level bloat is gone.** Every course now runs 8 levels (basic-checkmates: 6), replacing wild
  over-generation — Philidor 22→8, Knight vs Pawns 26→8, Rook Behind the Passed Pawn 22→8,
  Bishop vs Pawns 22→8, Opposite-Coloured Bishops 20→8, Queen vs Pawn 7th 20→8, Wrong-Coloured
  Bishop 16→8, Cutting Off the King 20→8. Total level count landed at 110, inside the 100–120
  range v1 recommended.
- **Oracle language and generic filler are essentially eliminated.** v1 found "N moves preserve
  the win/draw" in 62% of explanations and the stock reset phrase in 60%. In v2, both are at
  **0%** across 878 explanation strings (one stray "activate the rook" in short-side-defense).
- **Level names now describe decisions, not geometry.** Old names like Straight, Cross-Counter,
  Quiet, Patient are gone, replaced with things like "Switch the Wall to Win the Rook,"
  "Recognise the Exception," "One File Too Close," "Keres's One-Square Exception."
- **A new course, Vancura Position, was added** (8 levels), effectively formalizing what was
  previously the scattered "Side-Check Defence" course — its first level is literally titled
  "The Side-Check Defence."
- Chess correctness remains clean: 0 legality/FEN-continuity failures across all 1,701 steps
  (all start positions valid, every mainline move legal, every `fenAfter` matches the position
  after the move).

One recommendation from v1 was **not** acted on: three courses still ship with zero practice
variants.

## Evidence

- Legality + FEN-continuity check (python-chess) over every line/step in all 14 courses:
  **0 issues** out of 1,701 steps (start-position validity, move legality, fenAfter integrity).
- Stockfish check (6,000 nodes/position) on all 875 White-to-move learner steps:
  **359/875 (41%)** were Stockfish's exact top choice (v1: 39%, comparable). 45 positions flagged
  with a large score gap or missed forced mate.
- Explanation-text scan for the v1 stock phrases across 878 non-empty coach-text strings:
  **0** contain "N moves preserve...", **0** contain "reassess the same plan," **1** contains
  "activate the rook" (short-side-defense). This is the single biggest measured improvement.
- Practice-variant count per course: 11 of 14 courses now carry 30–152 variants. **Bishop and
  Knight Mate, Short-Side Defence, and Stalemate and Perpetual Resources still have 0** — the
  same gap v1 flagged (v1 also listed Basic Checkmates here; that one is fixed, now at 6).

## What the Stockfish flags actually mean

Almost every one of the 45 flagged positions is the same category v1 already identified as
non-error: a forced-technique demonstration (driving the king to the right corner in Bishop and
Knight Mate, a ladder mate in Basic Checkmates, converting a won rook-up position in Cutting Off
the King) where Stockfish finds a faster tactical mate that isn't the technique being taught.
Spot-checked several of the largest gaps (e.g. `bishop-knight-mate: dark-squared-bishop-king-g8`,
`basic-checkmates: queen-rook-ladder`, `cutting-off-the-king: level-4-switch-the-wall-to-win-the-rook`)
and the coach text is teaching the systematic method on purpose. Not a bug.

One flag looks like a genuine leftover from v1's "postpones promotion" complaint:

- **`rook-behind-the-passed-pawn: level-6-the-technique-holds-on-the-rook-file-too`, ply 9** — pawn
  is already on a7 with the rook safely behind it and the black king nowhere near; `a7a8=Q` wins
  on the spot, but the taught move is `Kf2` ("bring the king up to help finish the job"), adding
  four needless moves before promoting. The core technique (rook-behind, then reposition twice
  under king pressure) is already fully demonstrated by ply 7 — this delay teaches nothing new.

Everything else flagged is small-gap noise in already-drawn positions (Philidor, Vancura,
Queen vs Pawn 7th) where cp differences under ~20 are meaningless — tablebase status, not
Stockfish's cp score, is authoritative there.

## Course-by-course verdict

| Course | Levels | Verdict |
|---|---:|---|
| Basic Checkmating Techniques | 6 | **Good, and now has practice variants (6).** Unchanged core content, closed the one v1 gap it had. |
| Bishop and Knight Mate | 8 | **Much tighter — but still 0 practice variants.** Culled from 12/289 moves to 8, each level now a distinct start square rather than near-duplicates. Coach text explains the net-driving idea, though still describes squares covered rather than restating the big-picture phase (centralise → drive to edge → force wrong corner → mate) at each step. |
| Bishop vs Pawns | 8 | **Fixed.** The old "12 blockades + 10 captures glued together" problem is gone; 8 distinct levels, 43 practice variants. |
| Cutting Off the King | 8 | **Fixed.** Down from 20; each level is now a different idea (the wall, improving the king, the exception, switching the wall to win material) rather than file-shift repeats. |
| Knight vs Pawns | 8 | **Fixed.** Down from 26; genuinely distinct levels including the "hanging defender isn't a fortress" trap case. |
| The Lucena Position | 8 | **Still one of the best**, and now has 152 practice variants — by far the deepest replay bank in the catalogue. |
| Opposite-Coloured Bishops | 8 | **Fixed.** Down from 20; fortress-vs-hanging-bishop contrast now reads as a real lesson pair. |
| The Philidor Position | 8 | **Fixed.** Down from 22 to the exact syllabus v1 asked for: third-rank rule, critical moment, new file, rook-pawn corner case. |
| Queen vs Pawn on the 7th | 8 | **Fixed.** Down from 20; win/draw split now reads as a real syllabus rather than 18 near-duplicate races. |
| Rook Behind the Passed Pawn | 8 | **Mostly fixed, one leftover flaw.** Down from 22 to 8 well-chosen levels, but level 6 still delays an available immediate promotion for no pedagogical reason — the exact pattern v1 flagged as a hotspot. |
| Short-Side Defence | 8 | **Still the best course in the set** — unchanged, every level earns its place. **Still 0 practice variants**, the one v1 ask that wasn't done. |
| Stalemate and Perpetual Resources | 8 | **Better syllabus, still 0 practice variants.** Now includes an actual stalemate trick level (v1's complaint that "only one line ends in stalemate" is addressed), but replay value is still nil. |
| Vancura Position | 8 | **New, and solid.** Clear progression from the side-check idea through pawn-about-to-queen variations to a final test; 48 practice variants. |
| The Wrong-Coloured Bishop | 8 | **Fixed.** Down from 16; the draw/win contrast is now a tight 8-level arc instead of 16 near-repeats. |

## Remaining work

1. **Add practice variants to Bishop and Knight Mate, Short-Side Defence, and Stalemate and
   Perpetual Resources.** This was asked for in v1 and is the one recommendation not carried
   through.
2. **Fix `rook-behind-the-passed-pawn` level 6** — either cut the line at the point promotion
   becomes available, or replace the trailing king-march moves with the actual promotion.
3. **Bishop and Knight Mate coach text** could periodically name the phase ("centralise the king,"
   "drive to the wrong corner," "force the choice," "execute the W-manoeuvre") rather than only
   listing which squares are currently covered — this is a polish item, not a correctness issue.

## Overall judgement

This is the redesign v1 asked for, delivered almost exactly to spec: level counts landed in the
recommended range, the oracle-language/generic-filler problem that touched 60%+ of explanations
is gone, and levels are now named and structured around decisions rather than board coordinates.
The catalogue is meaningfully better to learn from today than it was this morning. The two open
items — three courses with no practice variants, and one course with a leftover promotion-delay
line — are small, targeted fixes, not another rebuild.
