# ConvertChess Rebuild: Roadmap

Nothing moves past a step marked **[OWNER GATE]** until the owner signs off. The tech lead issues task files one phase at a time, after reading the reports from the previous phase.

## Phase 0: Reconnaissance and freeze (current)

- **T001 (Claude Code) — done:** mapped the codebase and content format, traced the king-capture mechanism, froze the legacy content and ran a legality census. `reports/T001-recon.md`, branch `task/T001-recon`. Found 29 illegal starting positions (`OPPOSITE_CHECK`) across 11 of the 27 courses, none of which the existing test suite catches.
- **T002 (Codex) — done:** built the known-bad corpus v1, covering synthetic legality cases and the real legacy incidents. `reports/T002-known-bad.md`, branch `task/T002-known-bad`.
- **T003 (Claude Code):** build the position-legality guard the pipeline will use, prove it against T002's fixtures, and run it over the frozen legacy content so the owner has a concrete list to act on.
- **[OWNER GATE]:** the owner reads all three reports, and the tech lead issues the Phase 1 tasks.

## Phase 1: Level specification v1

- **Claude Code:** write the JSON Schema for the level spec, with documentation. It must cover:
  - `level_type`
  - the acceptance mode for each decision point
  - `max_goal_set_size`
  - the opponent reply policy
  - which claims are checked automatically and which by a human
  - annotation justifications
  - `source` and licence
  - the content-hash canonicalisation
  - a documented mapping from the legacy format to v1
- **[OWNER GATE]:** the owner approves the schema.

## Phase 2: Core verification pipeline

- **Claude Code** builds the core checks:
  - strict legality at every position in the move tree
  - classification of every legal move, using Syzygy for 6 pieces or fewer locally and the Lichess API for 7-piece positions, otherwise Stockfish MultiPV at fixed nodes and two depths
  - comparison of spec against oracle: the accepted set must equal the goal-preserving set, the set must not exceed its maximum size, and there must be a clear gap to the best rejected move
  - validation of opponent replies
  - completeness of the move tree
- **Codex**, working in parallel:
  - makes the website runtime fail closed, so it rejects invalid positions and can never offer a king capture
  - builds a mutation tester that perturbs valid levels and confirms the pipeline catches each change
- **Exit criteria:**
  - 100% of known-bad fixtures are rejected.
  - 100% of known-good fixtures pass.
  - The mutation catch rate meets the target set in `config/thresholds.yaml`.

## Phase 3: Legacy triage

- An agent writes a mechanical converter from legacy to v1. It must make no content changes, and any field it cannot map is marked unknown.
- The full pipeline runs over the whole legacy catalogue. The output is a triage report that places each level in one of three groups: hard fail, soft fail or machine pass.
- **[OWNER GATE]:** the owner decides which live levels to unpublish immediately.

## Phase 4: Concept and text checks

- Concept predicates for the launch courses, such as skewer, pin, fork, short side versus long side, checking distance and opposition.
- A text linter, which checks piece-on-square references, "only" and "forced" wording, and win/draw claims against the move classification.
- Annotation checks.
- An LLM claim extractor, which can only flag claims and never approves anything.

## Phase 5: Owner review tool

The review tool is built in this order:

1. A blind-solve mode: the owner sees only the position and prompt, and plays an answer before seeing the solution.
2. An evidence view, showing the classification of every legal move, the refutation lines, predicate results and lint results.
3. A checklist of human-verified claims.
4. Approve, reject and request-changes actions, with each approval bound to the content hash.

## Phase 6: Launch course production

1. **[OWNER GATE]:** the owner chooses the launch courses and approves each course outline.
2. Agents produce candidate positions from three sources:
   - the Lichess puzzle database (CC0)
   - positions constructed from concept templates and verified by tablebase
   - legacy positions that passed triage
3. The owner selects positions and writes a one-to-two-sentence teaching intent for each level.
4. Agents draft explanations from verified fact bundles only.
5. The pipeline runs, then the owner blind-solves and signs off each level.
6. A playtest with target-level players.

## Phase 7: Publish and monitor

- An in-app "report a problem" button.
- Telemetry that flags failure-rate outliers and clusters of rejected moves.
- A nightly full-catalogue pipeline run.

## Proposed launch set (owner decides in Phase 6)

These are the courses where machine verification is strongest:

- two or three tablebase endgame courses, for example K+P basics and opposition, Lucena and Philidor, and a rebuilt Short-Side Defence
- two or three tactics courses built on Lichess puzzles, for example forks, pins and skewers, and discovered attacks
- one checkmate-patterns course

Strategy and middlegame-planning courses are deferred until after launch.
