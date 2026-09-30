# Hold the Draw integrity audit

Date: 2026-09-30

## Scope

Audited the shipped pool, offline generator, live round setup, move grading,
attacker replies, scoring, failure paths, analysis display, and existing tests.

Evidence used:

- all 125 shipped root FENs and 107 predecessor records checked against the
  live Lichess standard tablebase API;
- stored saving moves compared with the live per-move WDL results;
- all unique roots evaluated with native Stockfish 18 at depth 10;
- every predecessor-to-root transition reconstructed with chess.js;
- generator cache and checkpoint behavior inspected;
- runtime state transitions traced through `hold-the-draw/+page.svelte`.

## Findings

### Critical: live setup could replace the verified drawn root

The pool verified `fen`, but the live mode loaded `preFen` and asked Stockfish
to choose a new opening move. The resulting board was therefore not necessarily
the verified pool position.

Four records (two duplicated position pairs) had predecessor positions that the
live tablebase classifies as wins for Black, while the stale generator cache
classified them as draws:

- `pawn_ending_opposition-37` / `pawn_ending_opposition-104`
- `pawn_ending_opposition-69` / `pawn_ending_opposition-120`

From those predecessors, Stockfish could preserve Black's win and hand White a
genuinely lost position. This directly violated the mode's contract.

### High: pool duplication

The 125 records contained 16 duplicate root positions. There were only 109
unique roots. IDs were unique, so the existing uniqueness test did not detect
this.

### High: the shallow-evaluation claim was false

The generator stores the worse of the real shallow evaluation and a synthetic
material-deficit value. The UI copy described that field as a literal shallow
engine evaluation.

Stockfish 18 at depth 10 evaluated all 109 unique roots inside the drawish
`(-1.00, +1.00)` band. None evaluated at or below `-1.00`, despite stored
values as low as `-9.00`. The positions can look grim to a human because of
material or pattern, but “the engine says lost” was not true for this pool.

### Medium: drawing alternatives were penalized

The runtime treated the first drawing move returned by the tablebase API as
best and counted any other drawing move as an inaccuracy. API ordering is not a
quality grade between moves with the same WDL result. Every move that preserves
the draw must be accepted equally.

### Medium: attacker was not constrained by exact WDL

After a correct defensive move, attacker selection used only a shallow
Stockfish heuristic. An attacker blunder cannot turn an exact draw into a loss
for the defender, but it can turn it into a defender win, making the challenge
easier and invalidating the pool's difficulty assumptions.

### Medium: engine failure could hand the player the wrong colour

If attacker search threw or returned no applicable move, the runtime could
unlock the board while it was still Black to move. A technical failure should
end the round safely, not transfer control of the attacker to the player.

### Low: unsupported copy and test gaps

- Copy promised only 1–3 drawing moves, while nine records allow 4–5.
- A failed tablebase lookup in the four-piece shortcut counted as a hold.
- Tests checked unique IDs, not unique positions or exact opening transitions.
- Old tablebase caches and checkpoints had no schema version, so stale exact
  verdicts survived generator fixes.

## Verified facts about the original pool

- All 125 stored **root** positions were live-tablebase draws.
- Every stored root saving-move list matched the live tablebase exactly.
- All roots were legal, White-to-move positions.
- The false-draw symptom came from runtime predecessor handling, not from the
  stored root FENs themselves.

## Corrections made

- Deduplicated the shipped pool to 109 unique roots.
- Removed the two unique winning predecessors from live setup.
- Added an exact `opening_move` to every retained predecessor record.
- Live setup now replays only that verified transition and checks that it lands
  on the stored root; otherwise it loads the verified root directly.
- Attacker engine preference is now constrained to tablebase-drawing moves
  whenever exact data is available.
- Removed the false inaccuracy penalty and related result statistic.
- Corrected copy to describe materially/visually difficult drawn positions,
  not fabricated losing engine evaluations.
- Removed the tablebase-failure-equals-success shortcut.
- Added cache/checkpoint schema versions and position-level duplicate/opening
  regression tests.

## Remaining limitation

The browser still depends on the public tablebase API for exact grading after
each move. If that lookup is unavailable, the existing exact-first evaluation
fallback retries and then uses Stockfish. A legal attacker move from a verified
draw cannot worsen the defender's game-theoretic result, but an outage can make
the challenge easier. A future local/browser tablebase bundle would remove
that network dependency completely.
