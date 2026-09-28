# T002 report

## What I changed

- Added 16 independent synthetic legality fixtures under
  `verify/fixtures/known_bad/legality/`, covering every case listed in Part A.
- Added five legacy-incident fixtures:
  - `KB-LEGACY-001` captures the Short-Side Defence position where the
    non-moving black king is already in check.
  - `KB-LEGACY-002` captures the `Kg1` level and records the owner's report
    that 17 moves preserve the draw.
  - `KB-LEGACY-003` and `KB-LEGACY-004` capture the owner's reports that four
    and 11 moves respectively achieve the required result despite uniqueness
    claims in the lesson text.
  - `KB-LEGACY-005` captures the earlier Cutting Off the King explanation that
    described a rook blocking a check even though the scripted move was a king
    move and the mechanism was a skewer.
- Added six structural fixtures under the relevant category directories for:
  an accepted move with no outcome, an illegal opponent reply, an illegal
  intermediate position, an arrow from an empty square, an unreferenced
  highlight, and an "only move" claim with multiple accepted moves.
- Added five plainly valid controls under `verify/fixtures/known_good/legality/`:
  the initial position, K+P versus K, valid castling rights, valid en passant,
  and a legal position in which the side to move is in check.
- Added `scratch/check_legality_status.py`, which reads only the Part A fixture
  files and prints deterministic `python-chess` `Board.status()` results.

The legacy search used the current read-only course JSON and repository history.
I searched `static/courses/` for `Kg1`, `skewer`, uniqueness language, blocking
language, and Short-Side Defence references; enumerated the Short-Side Defence
line ids, start FENs, distinctness notes, moves, and coach text; checked every
start/before/after FEN in both `f8671dd^` and `f8671dd`; reviewed the history of
`static/courses/short-side-defense.json`; and inspected the
`791dbb6^..791dbb6` text correction in
`static/courses/cutting-off-the-king.json`. All four reported incident groups
were found, so none are documented as not found.

## How I verified it (commands run, results)

Command:

```text
python3 scratch/check_legality_status.py
```

Result with `python-chess 1.11.2`:

| Fixture | Board.status() integer | Flags |
|---|---:|---|
| KB-LEGAL-001 | 1024 | OPPOSITE_CHECK |
| KB-LEGAL-002 | 1024 | OPPOSITE_CHECK |
| KB-LEGAL-003 | 98304 | TOO_MANY_CHECKERS \| IMPOSSIBLE_CHECK |
| KB-LEGAL-004 | 0 | VALID |
| KB-LEGAL-005 | 32 | PAWNS_ON_BACKRANK |
| KB-LEGAL-006 | 32 | PAWNS_ON_BACKRANK |
| KB-LEGAL-007 | 8 | TOO_MANY_WHITE_PAWNS |
| KB-LEGAL-008 | 16 | TOO_MANY_BLACK_PAWNS |
| KB-LEGAL-009 | 0 | VALID |
| KB-LEGAL-010 | 0 | VALID |
| KB-LEGAL-011 | 1 | NO_WHITE_KING |
| KB-LEGAL-012 | 4 | TOO_MANY_KINGS |
| KB-LEGAL-013 | 256 | BAD_CASTLING_RIGHTS |
| KB-LEGAL-014 | 256 | BAD_CASTLING_RIGHTS |
| KB-LEGAL-015 | 512 | INVALID_EP_SQUARE |
| KB-LEGAL-016 | 512 | INVALID_EP_SQUARE |

Coverage gaps found:

- `KB-LEGAL-004`: `Board.status()` returns `VALID` for two knights
  simultaneously checking the king even though no single preceding move could
  have put both knights on their checking squares.
- `KB-LEGAL-009` and `KB-LEGAL-010`: `Board.status()` returns `VALID` when a
  side has all eight pawns and two queens. The extra queen requires a promotion,
  but no pawn is missing.
- `KB-LEGAL-002` is rejected, but only as `OPPOSITE_CHECK`; `Board.status()`
  does not distinguish adjacent kings with a dedicated flag.

Per the task instruction, I did not alter the fixtures to accommodate these
gaps.

Command:

```text
ruby -ryaml -e 'ARGV.each { |path| data = YAML.load_file(path); raise "bad id #{path}" unless data["id"]; raise "bad category #{path}" unless data["category"]; raise "missing fen #{path}" unless data["fen"]; }; puts "parsed #{ARGV.length} YAML fixtures"' $(find verify/fixtures -type f -name '*.yaml' | sort)
```

Result: `parsed 32 YAML fixtures`.

Commands:

```text
find verify/fixtures/known_bad/legality -maxdepth 1 -name 'KB-LEGAL-*.yaml' | wc -l
find verify/fixtures/known_bad -maxdepth 2 -name 'KB-STRUCT-*.yaml' | wc -l
find verify/fixtures/known_good -maxdepth 2 -name '*.yaml' | wc -l
```

Results: 16 Part A fixtures, six Part C fixtures, and five Part D fixtures.

Command:

```text
python3 - <<'PY'
from pathlib import Path
import re
import chess
paths=sorted(Path('verify/fixtures').glob('**/*.yaml'))
ids=[]
for path in paths:
    text=path.read_text()
    fixture_id=re.search(r'^id: ([A-Z0-9-]+)$', text, re.M).group(1)
    fen=re.search(r'^fen: "([^"]+)"$', text, re.M).group(1)
    chess.Board(fen)
    ids.append(fixture_id)
assert len(ids)==len(set(ids)), 'duplicate fixture ids'
for path in Path('verify/fixtures/known_good').glob('**/*.yaml'):
    text=path.read_text()
    fen=re.search(r'^fen: "([^"]+)"$', text, re.M).group(1)
    assert chess.Board(fen).status()==chess.STATUS_VALID, path
print(f'parsed {len(paths)} FENs; {len(ids)} unique ids; all known-good Board.status() values VALID')
PY
```

Result: `parsed 32 FENs; 32 unique ids; all known-good Board.status() values VALID`.

Command: `git diff --check`. Result: no whitespace errors.

The repository has a `master` ref but no `main` ref, so the acceptance check's
literal `git diff main` command is unavailable. I used `git diff master` as the
equivalent baseline check; T002 changes are confined to `verify/fixtures/`,
`reports/`, and `scratch/`.

## What I did NOT verify

- I did not compute any tablebase solution count. The numbers 17, four, and 11
  are recorded exactly as owner reports and marked "reported by owner, not yet
  verified" in their fixtures.
- I did not run these fixtures through a verification pipeline. The task's
  independence rule forbids reading or depending on verifier code outside
  `verify/fixtures/`, and these fixtures deliberately predate that integration.
- I did not use an engine to assess instructional quality, best moves, or
  outcomes. No fixture depends on my own chess evaluation for those claims.
- I did not exhaustively audit legacy course content beyond the searches needed
  to locate the four reported incident groups.

## Chess content concerns found (reported only, nothing fixed)

- `static/courses/short-side-defense.json#three-file-rule` currently starts
  with Black's king on e4 already attacked by White's rook on c4 while it is
  White's turn. `python-chess` reports `OPPOSITE_CHECK`.
- The Short-Side Defence levels `two-sides-two-jobs`,
  `start-the-side-checks`, and `three-file-rule` have the solution-set concerns
  recorded by the owner (17, four, and 11 result-preserving moves respectively).
  Those counts remain unverified in this task.
- Before commit `791dbb6`,
  `static/courses/cutting-off-the-king.json#file-cutoff-e-file-pawn-on-rank-3-gap-2--12`
  said the rook blocked the check, although the scripted reply moved the king.
  The legacy content now calls the mechanism a skewer; I made no content change.

## Open questions for tech lead / owner

- Should the future legality verifier add reachability/material accounting on
  top of `Board.status()` for impossible double checks and promotion budgets?
  The Part A corpus demonstrates that `Board.status()` alone does not reject
  those cases.
- Should adjacent kings receive a project-specific rejection code even though
  `python-chess` exposes the position through `OPPOSITE_CHECK` rather than a
  dedicated adjacency status?

## Suggestions (out of scope)

- When the verifier format is established, add a fixture-schema check that
  validates allowed categories, required context fields per category, unique
  ids, and rejection-code spelling before running chess oracles.
