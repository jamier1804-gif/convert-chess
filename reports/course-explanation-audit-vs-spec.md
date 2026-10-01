# Course content vs. your written curriculum spec

Audited: 2026-10-01. Read every level's `techniqueSummary` and full `coachText`
for all 19 courses against the course-by-course spec you pasted (what it should
teach, why it exists, what the student should leave thinking).

## Bottom line

Your instinct was right — several courses don't actually deliver what their own
spec promises, and I found real bugs along the way, not just prose-quality
opinions. Three categories, in order of how bad they are:

1. **Mechanical bugs**: coachText that tells the student to do something other
   than the move they're actually being asked to play. Found and fixed 5
   instances across 4 courses.
2. **Missing halves of the stated syllabus**: a course's own spec lists 4-5
   things it should teach, and the actual 8 levels only cover 2-3 of them —
   usually the "it works" half, never the "here's the exception/failure" half.
3. **One course that's almost pure mechanical template**: Bishop and Knight
   Mate never explains the big-picture plan your own spec asks for.

## 1. Bugs fixed this session

These aren't opinions — the instructional sentence named a square the actual
move doesn't go to. A student reading the text and playing what it describes
would play the wrong move.

| Course | Level(s) | What was wrong |
|---|---|---|
| Opposite-Coloured Bishops | 1, 2 | Every move from the 4th ply onward described the **previous** move, not the one being played (off-by-one shift). 10 moves affected. |
| Cutting Off the King | 5 ("Wider Gap, More Room") | Same off-by-one shift, 6 moves affected. |
| The Vancura Position | 1, 2 | One stray sentence per level described a rook move to a square (`a3`, `e5`) that doesn't exist anywhere in that line at all — looks like leftover text from an earlier draft of the position. |
| The Wrong-Coloured Bishop | 8 (Final Test) | Every one of the 9 non-opening sentences described a different piece/move than the one played — same stale-draft pattern as Vancura, just more pervasive. |
| Queen vs Pawn on the 7th | 4 | "Play Qe6+." appeared twice in the same sentence (hand-written text included the instruction, then the generator appended it again). |

All five are rebuilt, legality-checked (0 issues), and the course test suite
(62 tests) still passes.

**I found these by writing a detector**: for every White move, check whether
the sentence giving the instruction names the correct destination square.
Flagged 148 candidates; most were false positives (legitimately describing
Black's *previous* move, e.g. "the king runs to d4" with no literal word
"Black"). The 23 real ones are the table above. Worth keeping that script
(`scratch/` — ask if you want it formalized) as a regression check after any
future hand-edit of coachText, since this exact bug class is invisible to the
legality/FEN tests — it only breaks the *explanation*, not the chess.

## 2. Courses missing half their own stated syllabus

Your spec document is specific about what each course "should teach." For
these courses, I checked every bullet against the actual 8 levels and several
bullets simply have no level behind them.

**Rook Behind the Passed Pawn** — your spec: *"Behind your own passed pawn...
Behind an enemy pawn, the rook can attack it from the rear while maintaining
maximum checking distance."* The actual course is 8/8 levels about your OWN
pawn. Not one level shows the rook posted behind an **enemy** passed pawn,
attacking it. Half the course's own definition is simply absent.

**Knight vs Pawns** — spec: *"...stopping connected pawns..."* All 8 levels
are a single pawn vs. the knight. No connected-pawn position exists anywhere
in the course.

**Bishop vs Pawns** — spec: *"...stopping connected pawns... when the bishop
must sacrifice itself..."* Same gap: no connected pawns, and no level where
the bishop deliberately sacrifices itself (every level either blockades
passively or gets captured for free — never a *chosen* sacrifice).

**Cutting Off the King** — spec: *"...when maintaining the wall is more
important than checking or capturing."* Every level in the course reaches a
point where checking/capturing IS the winning move. None of them show the
tempting trap — check or capture available, wall breaks if you take it, hold
the wall instead.

**The Philidor Position** — my earlier audit already named this one:
*"common failure"* is listed in the intended syllabus (what happens if the
defender leaves the third rank too soon) but no level demonstrates it; every
level succeeds.

**Side-Check Defence** (now folded into Vancura) — spec: *"...when checking
from the side stops being effective."* Same shape: every level holds the
draw; none shows the defence failing from insufficient distance, the way
Short-Side Defence's own "One File Too Close" level does for its sibling
technique.

Short-Side Defence, by contrast, explicitly includes failure cases (Level 4
"One File Too Close," Level 5 "Keres's One-Square Exception," Level 7 "The
Near Miss" — composed to lose). That's exactly the pattern the other courses
above are missing, and proof the catalogue *can* do this well when it does.

## 3. Bishop and Knight Mate: mechanical template, not explanation

This is the largest course (8 levels, 212 lines of text) and the worst
offender for "doesn't explain the position." Nearly every single move across
all 8 levels uses one of three interchangeable templates:

- *"Shift the bishop to X and reshape the barrier on the route to h1."*
- *"Bring the king to X; it must help the bishop and knight shrink the box."*
- *"Reroute the knight to X, covering squares the bishop cannot."*

Your own spec says the course should teach *"piece coordination, restricting
the enemy king, pushing it toward the correct edge, transferring it from the
wrong corner to the right corner, and finally executing the mating pattern."*
None of that ever appears. The text names which squares are newly covered,
move after move, but never once says which **phase** of the technique is
happening — it reads like a position log, not a lesson. A student could
finish all 8 levels and still not be able to explain the method in their own
words, which is the opposite of what the spec asks for.

## What I didn't fix yet

The structural gaps (section 2) and the Bishop-and-Knight-Mate rewrite
(section 3) both need new tablebase-verified content, not text edits — the
same scope as the Rook-Behind-the-Passed-Pawn fix from earlier this session,
just bigger. I didn't start any of that without checking with you first,
since it's real engineering work per course and worth prioritizing rather
than doing all at once.
