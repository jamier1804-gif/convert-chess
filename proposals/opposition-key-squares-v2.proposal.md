# Proposal: Opposition and Key Squares — full 10-level rebuild (v2)

**Artifact:** `proposals/opposition-key-squares-v2.proposal.json`

**Status:** Awaiting owner review. Not published. `static/courses/opposition-key-squares.json`
(the live 7-level course from the first T006 rewrite) is untouched, and so is
`content/legacy/`.

## What this replaces

The owner asked for a full replacement of the live "Opposition and Key
Squares" course with a much more detailed 10-level spec, verified against the
**live** Lichess tablebase HTTP endpoint
(`https://tablebase.lichess.ovh/standard?fen=<FEN>`) rather than local Syzygy
tables. This proposal is that rebuild. It does not touch the currently-live
course — that only happens if and when the owner approves this proposal and a
publish step is run separately.

## Course shape

22 lines across the 10 required levels (target was 22–25):

| Level | Title | Lines |
|---|---|---|
| 1 | Walk to the Key Square | 2 |
| 2 | The King Leads, the Pawn Follows | 2 |
| 3 | Take Direct Opposition | 2 |
| 4 | Key Squares First, Opposition Second | 2 |
| 5 | Distant Opposition | 2 |
| 6 | Diagonal Opposition | 2 |
| 7 | Spend a Spare Pawn Tempo | 3 |
| 8 | Defend From In Front | 2 |
| 9 | Blocked Pawns: Race for the Key Squares | 2 |
| 10 | Final Test: Win or Draw? | 3 |

Every line's coach text ties back to one of the course's two anchor sentences
("key squares tell you WHERE... opposition tells you HOW...") and, from Level
6 on, explicitly calls back to the earlier level whose idea it reuses (e.g.
"the exact idea from Level 3").

## Scope discipline

Per the brief, nothing in this course depends on: the square of the pawn (the
defending king is always close enough to contest, never chasing a runner),
outflanking (every line ends at a key square or a settled draw, longest line
is 5 plies), triangulation (the only spare-tempo tool is a pawn move, taught
explicitly in Level 7), the rook pawn exception (no a- or h-file pawns
anywhere — enforced programmatically in the verification script, not just by
eye), or breakthrough (no sacrifices, and only one blocked-pawn pair, in
Level 9, as specified).

## Oracle verification

- **Legality**: `chess==1.11.2` (the same pinned version used elsewhere in
  this repo) validates every FEN in every line.
- **Results and "only move" claims**: the **live** Lichess tablebase endpoint,
  queried fresh for every position and cached locally so re-runs don't re-hit
  the API. 22/22 lines verified; every stated win/draw holds at every ply, and
  every place the coach text says a move is the only one that preserves the
  result is checked against every legal alternative.
- **Alternative-move cautions**: several lines' coach text mentions a specific
  tempting alternative that fails (e.g. "pushing the pawn now only draws").
  Every one of these claims is backed by its own live tablebase check in the
  script (`altChecks`), not asserted from memory — 6 such checks, all passed.
- **Defender replies**: chosen to be tablebase-best (never a move that
  concedes more than the position already requires) and, among ties, the most
  instructive/stubborn try, per the brief.

## Known deviation from the literal brief

The brief's coach-explanation section asks for a per-move **hint** field, a
**wrong-move feedback** message, and a **completion message** stating the
line's principle. The actual `Line`/`MainLineStep` schema in this repo
(`src/lib/courses/types.ts`) has none of these fields — only a single
`coachText` string per White move, word-capped (70 words for the opening
move, 55 for later moves) and required to end in "Play `<SAN>`." This is
enforced by the existing `courseCoachText.test.ts`, which this proposal was
verified against (see the report). I did not invent new schema fields, since
that would require app changes outside this course-content task's scope and
would break every other course's JSON. Instead, everything that fits has been
folded into the single `coachText` string within the word budget: the "why"
of the move, the defender's plan, and the tempting-alternative caution where
one exists. Hints, distinct wrong-move copy, and a stated completion
principle are not present as separate fields — flagged for the tech lead
below.

## Deliberate limitations

- No Practice variants were generated (matching the scope of the original
  T006 rewrite's proposal note).
- Lines stop once the level's teaching point is demonstrated (typically 1–5
  plies), not padded out to promotion, since many of these positions have
  several equally winning continuations and the Learn UI accepts only one
  scripted line.
- Level 10 states its verdict in the intro coach text of each line (per the
  brief's own fallback instruction — "if not, ask in the intro text"), since
  there is no multiple-choice UI component in this course today.
