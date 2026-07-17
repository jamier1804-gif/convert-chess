# Search-ratification project — design notes

## The invariant (one rule that closes the whole category)
**Geometry is static-true; consequence is search-true.** A geometric fact ("Nf3
attacks e5") may be asserted from the board. A *consequence* claim ("Nxe5 wins a
pawn", "this forks the rook", "the pin wins the queen", "trapped, +9", "free")
may enter the FACTS DOCUMENT **only if a fresh engine line ratifies it**.

### Pass-criterion (the whole game — get this right, not an eval threshold)
`youAfter >= 150` is the WEAK version (eval clears for unrelated reasons; it just
relocates the problem). The STRONG version is **PV-collects-the-net-material**:
the claimed piece is captured by the mover in the engine's PV, the net material
across that exchange (recaptures included, to quiescence) favours the mover by
~the claimed value, **and the pattern still holds at the moment of capture**
(e.g. the pin wasn't already broken by an interposition). Eval is a cheap backstop,
demoted from arbiter. **Net to quiescence on the contested square — never across
the whole PV** (unrelated swings 10 moves later poison it). When the PV is too
short, the exchange is unresolved at the window edge, or the engine's best line
sidesteps the tactic → **do not ratify** (conservative default; fail honest).

## The chokepoint problem (what the ruler proved by demonstration)
The Rh7 "wins the queen" overclaim leaked from **five independent emitters**, and
gating two of them still left it shipping via a third (Section 4c). There is
currently **no single place a consequence-claim must pass through.** The emitters:
1. `boardFacts.ts` → `describeMoveTargets` (fork / "winnable" / double-attack labels)
2. `motifTagger.ts` → `detectLineMotifs` ("MOTIF — verified … wins it")
3. `factsDocument.ts` → `section4cTrappedPieces` ("trapped … you can WIN +N")
4. `factsDocument.ts` → `section5bWhyStrong` ("this move is tactical … wins")
5. `factsDocument.ts` → `section7Threats` ("HANGING … captured for free")

**Phase-3 deliverable is NOT "wire ratification into all five."** It is to make it
*structurally impossible* for a consequence-claim to reach the facts except through
**one `ratify()` chokepoint** — so emitter #6, added later, ships guarded by
default. Scattered enforcement is how the leaks happened; one gate is the fix.

## Phased plan (each lands and is measured ALONE — attribution over taste)
- **Phase 0 — freeze the ruler.** `scripts/ratify.ts` + `eval/ratify-corpus.json`
  (hash-locked). Two metrics, always together: **kill-rate** (overclaims correctly
  not asserted → ~100% target) and **survival-rate** (real wins still asserted →
  must STAY ~100%). The harness refuses to print one without the other. Corpus
  scope is audited (`claimant=mover, material=opponent`); boundary survival is
  reported separately (the only region Phase 1 can hurt). **Corpus is the one
  artifact you can't cheaply rebuild — label by deep oracle + manual; drop any
  case where oracle and eyes disagree (uncontested or it isn't ground truth);
  record rationale next to every label.** Target ≥½ the survival set near the
  window edge (ply-5/6 cash-ins, quiet-move, move-order wins).
  - **Label BLIND — the one guardrail that lives in your hands, made structural.**
    The labelling judgment is the step the harness can't grade, and its failure
    mode is anchoring: read the oracle's verdict, then talk yourself into seeing
    it on the board. That's not agreement, it's the oracle labelling alone — which
    collapses the independence the whole ruler depends on. So the oracle is SEALED
    until you commit: `--mine` writes `eval/worklist.json` (board + claim, **no
    verdict**) and seals the oracle into `eval/.oracle-sealed.json` (a dotfile —
    don't open it while labelling). Form your own verdict from the board first;
    `--reveal` then keeps ONLY uncontested cases and **drops every disagreement**
    (a contested mark is not a ruler mark) and every `unclear` (if you needed the
    oracle to reach a verdict, the case is too hard to be ground truth). The oracle
    is there to CATCH cases where you're confidently wrong, never to SUPPLY the
    answer. `--scan` (oracle shown inline) is browse-only — never label from it.
  - **Mine toward the deep, non-obvious tactical blunders — not the clean hangers.**
    The deep ones are where the old system is most confidently wrong (sharpest
    teeth on the overclaim side) AND where boundary survival actually gets tested
    (deep tactics ARE the ply-5/6 cash-ins the conservative default is most likely
    to wrongly suppress). The cases that produce the worst fake narratives are the
    most valuable cases in the corpus — the thing that's been frustrating is the
    thing the corpus most needs. Caveat the tool can't enforce: blind labelling
    kills anchoring but can't make a deep tactic easy to read by eye — when you
    can't reach a confident verdict from the board alone, that's the `unclear`
    drop working, not a failure. Don't let the pressure to hit 30 push a case you'd
    waffle on. Fewer-but-uncontested is a BETTER ruler; the count was never the target.
  - **The corpus is a definition, not data entry.** Each case is a precise claim
    about what the product should say; twenty you'd defend out loud beat thirty
    with three you'd waffle on — the whole value is that nobody, including
    future-you, can dispute a mark. Couldn't label one cleanly? That uncertainty
    is itself a finding about where the product's notion of "wins material" is
    genuinely ambiguous — drop it and note why.
- **Phase 1 — net `replayForCashIn` to quiescence — ✅ DONE + measured.** When the
  attacker captures a tracked target, net the exchange on THAT square via SEE: cash-in
  only if `value(target) − max(0, defender_recapture_SEE) > 0`. Net on the contested
  square only (never the whole PV). The replay has already played the line forward, so
  the SEE sees the real position at capture time (a forced king move has already freed
  the piece). RESULTS: 101 existing motif tests pass (real motifs net positive — no
  regression); a new test (`Phase 1: NO fork … even trade`) proves a defended-target fork
  flips to REFUTED (the "known-bad" half); **boundary survival held at 50% (no real win
  dropped)**. HONEST CAVEAT: kill-rate stayed 0/1 because the locked corpus's ONE teeth
  (Rh7) is a §4c trapped claim, not a motif — `replayForCashIn` gates MOTIF claims, so the
  corpus can't measure its kill effect (validated via the unit test instead). Killing Rh7
  needs Phase 3 (route §4c + the other emitters through the one chokepoint).
- **Phase 2 — pattern-holds-at-capture** as a *separate* gate (catches true-material
  / wrong-mechanism, e.g. pin already broken). Land + measure alone.
- **Phase 3 — universalize to the single chokepoint — 🟡 IN PROGRESS (emitter by emitter).**
  - **PIN emitter ✅ (kills Rh7 — the original bug).** The Rh7 "pin wins the queen +9"
    overclaim came from the PIN motif's STATIC-SEE fallback, not §4c: `if (see<=0 && !cash)
    continue; proof = cash ? "engine line wins it" : "wins material (net +N)"`. Phase 1
    fixed `cash` (null for Rh7) but the static `see` fallback was a SECOND unratified path.
    Fix: with no cash-in, report the pin GEOMETRY but explicitly NOT a win (the line carries
    its own negation). RESULT: kill-rate 0/3 → **1/3**, survival 76.7% & boundary 50% HELD,
    102 tests pass. The bug that started the project is now fixed at the SOURCE, not caveated.
  - **§4c trapped ✅ hook added** (`lineConvertsTrapped` — ratify the trapped claim against
    the continuation; catches "saved by defence not by moving"). Correct + tests pass.
  - **MOTIF CHOKEPOINT VERIFIED CLOSED.** Checked all four motif emitters: fork (`if(!cash)
    return null`), pin (now fixed), skewer (`if(!cash) continue`), discovered (`if(!cash ||
    capturedType==null) continue`) — ALL require a search-ratified cash-in (Phase-1 netted).
    The pin's static-SEE fallback was the ONLY leak (= the Rh7 bug), now fixed. So the motif
    side of the chokepoint is provably done — no other motif emitter can ship a static
    consequence-claim. Remaining un-ratified consequence paths are NON-motif: §4c (hooked),
    double-attack magnitude (deferred), §7 hanging / §5b why-strong (eval-gated earlier).
  - **DOUBLE-ATTACK emitter — the "teeth" were MISLABELLED (important correction).** I had
    added Rd2 "double-attack" overclaim teeth using the oracle's GLOBAL eval (−10, mover
    losing) to call them false. But a move in a LOSING line can still win LOCAL material:
    `Qf6` double-attacks two pawns; the opponent saves one, you take the other — it genuinely
    wins a pawn. Oracle-global-eval ≠ the local material claim being false. So those weren't
    clean overclaims — **removed them** (kept only Rh7). The only real flaw in the
    double-attack line is the MAGNITUDE ("N winnable at once" — you win ONE, not N), not
    "wins material". Two fix attempts BOTH dropped boundary survival 50%→25% + broke the
    "genuine double attack when both undefended" test: (a) static `targetCanEscape` tempo,
    (b) `lineConvertsTargets` 6-ply line-ratification — because a double-attack on two
    UNDEFENDED pieces wins one *regardless* of whether a 6-ply window shows it, so both
    over-suppressed real wins. Correct fix ✅ DONE: KEEP "a genuine double attack" (the
    win-assertion — so `assertsWinOn` still detects it, survival held) and only correct the
    COUNT — "you win ONE of these N (opponent saves the rest), NOT all N at once". RESULT:
    kill 1/1, survival 76.7%, boundary 50% — all HELD (no regression), 102 tests; locked by a
    test assertion (`win ONE`, not `winnable at once`). The earlier attempts failed because
    they REMOVED the win-assertion; magnitude was the only real flaw, and that is what this
    fixes. A tempo correction, not full search-ratification (still static), so the eval-gate
    still backstops the global "wins-one-in-a-losing-position" framing.
  - **TEETH LESSON + SCAN RESULT.** Built the position-scan with the LOCAL signal (facts
    assert win on sq AND the deep PV never captures that piece: `pieceSurvives && !captured`).
    Scanned the blunder log (both moves) → 10 candidates, but on curation **NONE are clean
    robust teeth:** (1) deep-forecast-noisy (ply-6..10 PV-tail claims, hash-order-sensitive);
    (2) DETECTOR ARTIFACTS — `assertsWinOn` over-counts squares a fork LINE merely mentions
    (`Qa5+` wins b5 but the line names a3/e1 too; the system is right, the detector
    mis-attributes); (3) §5 colour mis-scope (`fxg6→g5` eval −10000 = the opponent's fork
    after a blunder). ⇒ the blunder log is genuinely teeth-poor; real shallow overclaim teeth
    need a different source (immediate failing tactics — the "middle bucket" — not blunder
    continuations). **Kill-rate stays honest at n=1 (Rh7).** Two detector refinements noted:
    fork-line square over-counting, and the §5 colour-less-motif gap.
  - the cash-in check must accept a *freshly-searched* PV — that's where the two tools become one.
- **Phase 4 — payoff (only once ratification is trusted):** demote the
  `youAfter >= 150` backstop; lighten/skip the strong-model verifier on the
  ratified subset (buys back the ~3× cost + latency). NOT before.

### Alongside, OFF the critical path — promote the middle bucket to a coaching output
"You'd think `Qxc8+` forks the knight, but Black blocks with `Rf7` and it's only a
trade" — the line where a tempting move *doesn't* work, made first-class. This is
the most teachable output in the product and the direct fix for the failure that
started this whole project: the fake narrative on deep tactics becomes an honest
"here's why it doesn't work." Ratification produces exactly this signal as a
by-product (the "unresolved / refuted" verdict carries the refuting line) — so it's
cheap once Phases 1–3 land, and independent of them otherwise.

### What NO plan closes (ongoing, NOT blockers)
Strategic/positional depth stays capped (the narrator can't out-understand the
facts layer), and the under-tested corners — good moves, losing positions,
multi-turn threads — get widened as real usage surfaces them. These are continuous,
not gates. The finite part (corpus → Phases 1–4) terminates; this is the part that
doesn't, and that's fine — it runs in the background of normal use.

## Phase-0 first bench pass — findings (40 mined → 1 uncontested → 0 NEW)
The first blind-labelling pass did NOT yield the 20–30 corpus. It yielded two
findings that matter more, and one proof-of-method:
- **PROOF THE GATE BITES.** Labeller (me) confidently called `Qxc8+`/Nb8-trapped
  an *overclaim* (shallow read: "Ra8 defends b8, Black trades queens"). The d24
  oracle said *real* (eval +5.18, knight does not survive). Blind-labelling +
  independent oracle caught a **confidently-wrong** label and dropped it instead
  of poisoning the corpus. Un-blind, I'd have read "real" and rationalised it.
  The independence the whole ruler depends on is real and load-bearing — verified.
- **WRONG CANDIDATE SOURCE.** Win-claims mined from the blunder log are dominated
  by two unusable classes: (1) **deep-PV double-attack FORECASTS** ("9. Black plays
  Rd2…") — predicting a fork several plies ahead, which is *exactly* the claim that
  needs search-ratification and which a human cannot eyeball (correct verdict:
  `unclear`); (2) **opponent-refutation motifs mis-scoped as mover-wins** — e.g.
  `Qxg2+` forking the *user's* king after the user's blunder, surfaced as if the
  user wins. Only **immediate "trapped"-on-the-user's-own-move** claims are cleanly
  scoped AND eyeball-labelable — and most of those sampled were overclaims.
- **SCOPING LEAK is in the GRADER ONLY — the live facts are CORRECT (verified, NOT
  assumed).** Dumped the real `buildFactsDocument` output for a motif case
  (`Bxg2`→`Qxg2+`): the fork sits under "## 5. … THE OPPONENT'S REFUTATION" and
  reads "in the engine line **Black wins** the rook" — i.e. the product correctly
  tells the user *their* move was refuted. **There is no live wrong-narrative here;
  the friend's "almost certainly mis-scoped in the live facts too" was wrong.** The
  leak is only in `_claims.ts` `inlineWin()`, which matches "MOTIF … FORK … wins"
  regardless of section, so the RULER miscounts an opponent refutation as a
  mover-win. Impact: **mining noise** (junk candidates in `winClaimsIn`), and a
  curated-case risk only if a case's claimSquare lands on a refutation square —
  avoidable by curation. NOT user-facing, NOT urgent, NOT a product fix.
- **POSITIVE PRODUCT MEASUREMENT (bank this, not just "grader needs fixing").** Both
  §5-refutation-forks and §6-genuine-user-wins are filed under the *right* section
  with the *right* attribution in the live facts — i.e. the facts document's
  section-attribution is correct on exactly the motif class the flat grader regex
  can't see. **The product is more correct than the grader here** — the better
  failure direction. Concretely: the live wrong-narrative rate on this motif class
  is LOWER than the harness implied, which claws a small, real piece back from the
  "~90% grounded" pessimism (that number came from facts-overclaim worry; this class
  is verified clean). Section attribution is the axis the whole facts doc turns on,
  and on this sample it holds.
- **REUSABLE LESSON (why the "shipping bug" inference failed):** a claim about layer A
  (live facts) inferred from evidence about layer B (the grader) is NOT actionable
  until you have direct evidence from layer A. `_dumpfacts.ts` produces exactly that
  — when a clean-sounding rationale forms, dump the facts and look. Twice now a
  confident frame was corrected by going to the actual position (my `0151` overclaim,
  the friend's "live mis-scope") — the same check works whoever is confidently wrong.
- **"clean by claim-type" was OVERSTATED (a by-type bulk-label shortcut, my error).**
  motif-wins is actually MIXED: §5 opponent-refutation forks (grader miscounts) AND
  §6 genuine deep user-wins (`Qa5+` wins Bb5, correctly framed). Can't separate the
  two by eye — same needs-search problem. So the only firm structural claim is:
  **all double-attack candidates here are deep-PV forecasts** (the needs-search pile).
- **REDIRECT (corrected):** there is no product fix to ship first. (a) The `_claims.ts`
  section/attribution fix is grader hygiene for cleaner MINING — bundle it with (b),
  don't rush it solo at a session edge. (b) Get a candidate source of IMMEDIATE,
  eyeball-verifiable user-wins for the real/boundary set — tactics-puzzle FENs
  (bonus: a known solution = a 3rd independent label, but skews clean/non-boundary)
  PLUS deep best-move lines for the boundary cases (high drop rate, label with care).
  The 22 double-attack forecasts are preserved in `eval/needs-search-phase1.json` as
  the Phase-1 regression set — the cases `replayForCashIn` must get right at depth.
  Evidence kept in `eval/worklist.json` + `eval/.oracle-sealed.json` (not merged).

## Second pass — survival pipeline built + first keepers (grader fix bundled)
- **GRADER FIX SHIPPED (`_claims.ts`, the §5 leak, verified):** `inlineWin` is now
  colour-aware — reads "in the engine line {Colour} wins" / "N. {Colour} plays" off
  the line and counts a claim only when the acting colour IS the mover. §5
  opponent-refutation forks → no longer counted; §6 genuine user-wins → still
  counted. Locked baseline unchanged (kill 0% via §4c, survival 100%) — no regression.
- **SURVIVAL SOURCE = Lichess puzzles** (user chose it for the solution-key 3rd label).
  Streamed + filtered the public DB → `eval/puzzle-candidates.jsonl` (500 clean
  material-win tactics: fork/hangingPiece/skewer/winningExchange/trapped, short,
  rated 800–2200, mates excluded). `ratify.ts --mine N --source puzzles` handles the
  Lichess offset (FEN's moves[0] = opponent setup; user's move = moves[1]).
- **TWO PIPELINE BUGS found + fixed while labelling the first 6:** (1) oracle dropped
  mate lines (cp=null) as "unclear" → now treats mate-for-mover as a winning eval;
  (2) claimSquare used moves[-1] (a recapture square on trades) → now: user's first
  move is a capture ⇒ win is there (hangingPiece), else it's the 2nd solver capture
  (moves[3]) (fork/skewer). Yield went 3/6 → **5/6 keepers** after the fixes.
- **FIRST KEEPERS:** `eval/survival-pool.json` — 5 clean-survival cases (Ne2+→c3,
  Bc7+→d8, Rh1+→a1, Qxc8+→c8, Qc5+→c4), each eye+oracle+key agreed. All CLEAN /
  non-boundary (that's what puzzles give). The survival LOOP works (vs 0/40 from the
  blunder log). NOT yet merged into the locked corpus — lock ONCE when balanced with
  teeth + boundary.
- **KEEPER-RATE BASELINE = 5/6 (~83%)**, the one drop = `Kxd6`→d6 (oracle conservative:
  the mover's own king sits on the capture square, so its piece-survival probe can't
  confirm even at eval +4.6). Write this down as the **decay detector**: when the
  survival pool is mined to full size, a keeper rate holding ~83% across 50 puzzles =
  pipeline sound; a keeper rate that DECAYS = the claimSquare heuristic hitting cases
  it wasn't derived for. NB 6/6 would WORRY more than 5/6 — it would mean the oracle
  stopped disagreeing, and the disagreement is the whole value.
- **THE claimSquare HEURISTIC IS A NEW STATIC-CONSEQUENCE SURFACE** (derived from 6,
  applied to 500 un-eyeballed). Quiet winning moves whose payoff is at moves[5], a
  capturing-check that isn't the material win, underpromotions → will land the square
  wrong silently, turning real wins into unclear drops (or worse, pointing the oracle
  at the wrong square). Detector = the oracle-unclear rate (`scripts/_audit-puzzles.ts`,
  splits moverOnSquare conservatism from genuine misses). Watch it like boundary survival.
  - **AUDIT RESULT (40 puzzles): heuristic GENERALISES — safe to scale.** won 34/40
    (85%), unclear 6/40 (15%, in line with the ~17% baseline), 0 "safe". Of the 6
    unclears, **5 are moverOnSquare** (immediate hangingPiece/trapped captures the
    oracle probe can't read, all clearly winning eval +2.3…+4.7) and **1 is a marginal
    +1.5 fork** (claim square CORRECT, just below the 250cp bar). **Zero wrong-square
    mislabels across 40.** Bonus: the moverOnSquare drops are LOW-VALUE survival cases
    anyway (a direct capture is trivially asserted by the facts layer → no suppression
    risk to catch); the survival cases that matter (deferred fork/skewer wins) pass
    clean. ⇒ a moverOnSquare oracle refinement is OPTIONAL/deferred — chasing 6/6 is the
    "oracle stopped disagreeing" failure the seal exists to avoid.
- **ENGINE-CONSENSUS CIRCULARITY (keep the eye load-bearing).** Lichess puzzles are
  engine-AUTHORED, so the "solution key" and the deep oracle are NOT independent — both
  are engine lines. "oracle agrees with key" ≈ "two engine runs agree", not two
  independent oracles. The genuinely independent third leg is the **blind human eye** —
  which is why blind labelling matters MORE on puzzles, not less. Never skip the eye
  because "key + oracle already agree": that's the moment the corpus quietly becomes
  engine-labels-checking-engine-labels, the exact circularity the sealed oracle exists
  to prevent.
- **SCALED to 20 clean-survival cases** (`eval/survival-pool.json`): a 20-puzzle blind
  batch → 15 promoted, eye self-dropped 5 (25%) as unclear. Keeper of committed = 15/15.
  Findings: (1) **trappedPiece is NOT eye-verifiable** (4/5 of the drops — proving a
  piece has NO escape needs exhaustive flight-square calc) → filtered out of candidates
  (468 fork/skewer/hangingPiece remain). (2) **seal-bit went to 0 on this batch and
  that's EXPECTED, not the alarm** — clean deferred forks are unambiguous, and the
  deferred-ranking removed the moverOnSquare cases that were the oracle's only source of
  disagreement; the eye's independence shows in the 25% self-drop, not in oracle
  contests. The inversion alarm stays correctly scoped to the BOUNDARY subset (`reveal`
  only red-flags BOUNDARY keeper≥85% + seal-bit 0). (3) No oracle-drops this batch ⇒ no
  heuristic decay; the claimSquare heuristic holds at scale.
- **BOUNDARY INDEPENDENCE RULE — decided cold, encoded in `scripts/_forcing.ts`:**
  boundary cases enter the pool ONLY if the line is FORCING (every opponent reply is in
  check, sole legal move, or a recapture). WHY: a deep boundary win-claim ("opponent has
  no defense across the intervening plies") is prove-a-negative — NOT eye-certifiable,
  the same shape as the trappedPiece theme we pulled from the clean half. Forcing replies
  turn it into "follow the ONE determined line to the material" = verify-a-positive =
  eye-certifiable. This keeps the eye genuinely load-bearing on the half where
  engine-consensus circularity is most dangerous; non-forcing boundary lines are REFUSED
  as a CLASS, never labelled by the oracle alone. Rejected option: eye-veto (oracle
  labels, eye only vetoes) — makes the oracle sole authority on the hardest half =
  oracle-agrees-with-oracle. A smaller boundary pool I can vouch for > a larger one the
  oracle vouches for alone; the integrity of boundary-survival (THE number) depends on it.
  Validated: 78% of the clean-short pool is forcing, and all 20 already-verified survival
  cases are in the forcing set — forcing-line IS the boundary of eye-verifiability, not an
  arbitrary cut. Source for boundary: apply `isForcingLine` to LONG puzzles + deep
  best-move lines (depth + key + eye-verifiable because forcing).
  - **RECAPTURE EDGE (pre-decided, encoded):** a recapture is forcing ONLY if it's the
    SOLE legal recapture of just-taken material on that square — two recapturers = a real
    choice in recapture costume. `isForcingLine` checks `recaptures.length===1`.
  - **DEPTH-AUDIT FINDING — the predicate is a CANDIDATE PRE-FILTER, not a verifier.**
    Hand-walked 8 forcing-flagged LONG (5-ply) lines: flags are mechanically honest
    (every CHECK follows a checking move, every SOLE-RECAP has recaps=1), but the
    false-positive vector is **"CHECK with legal>1"** — being in check forces a response,
    not a specific move, so the opponent has a real choice among king moves (e.g.
    `0047P …Kd1 legal=7`). Certifying the win then needs it robust to ALL of them =
    prove-a-negative creeping back through the check clause. Resolution (NOT a tighten —
    that would gut the pool): the predicate narrows to the eye-verifiable CLASS; the EYE
    still verifies, per multi-response ply, that the win is robust to the opponent's
    BOUNDED choices (a few king moves — a positive bounded check, unlike trappedPiece's
    unbounded one). **Never treat forcing=true as verified.** Boundary worklist MUST
    surface per-opponent-ply legal-move counts so the eye knows where to spend the check.
    Measured: 58% of the LONG pool is forcing-flagged (vs 78% short — longer lines, more
    plies that can break forcing, as expected).
- **BOUNDARY HALF BUILT → 8 eye-verified cases (`eval/boundary-pool.json`).** Mined 20
  forcing-flagged LONG candidates with per-ply choice-count annotations; blind-labelled
  under the forcing rule (verify win-robustness at every CHECK·legal>1 ply). Result:
  **8 real, 12 refused (60% self-refusal)** — exactly the small-but-vouched boundary half
  the rule is meant to produce. Refusal classes: attacking SACRIFICES that net only ~+1
  (not material wins — the forcing filter doesn't catch these; the eye's net-material
  check does), NON-ROBUST wins (opponent has a dodge the puzzle didn't show — #1's …b5
  defends c4, #4's Rxb2 trades instead of allowing …Rxa2), and too-deep-to-vouch (11-ply).
- **INVERSION ALARM FIRED → was a FALSE POSITIVE → guard hardened.** reveal flagged
  BOUNDARY keeper 100% + seal-bit 0. Taken seriously (re-verified the 2 cases — #9, #15 —
  where I'd leaned on the oracle; both held by eye). Diagnosis: the guard computed
  keeper-of-COMMITTED (8/8) and never weighed SELF-REFUSAL (60%) — but the friend's
  insight is that on the hard half independence lives in self-refusal, not seal-bites.
  Fixed: the inversion alarm now fires only on high-keeper + 0-seal-bit + LOW-self-refusal
  (rubber-stamping); high-keeper + 0-bit + HIGH-self-refusal prints "healthy strict eye".
  A guard that cries wolf every strict session is worse than none.
- **SAC-NOISE FINDING CORRECTED (the code caught ME).** Encoded a net-material pre-filter
  (`boundaryMeta.net`, require ≥2) so code decides net and the eye is reserved for
  robustness. Running it revealed my manual net-counting this session was UNRELIABLE:
  I refused ~6 cases as "sac, nets ~+1" that actually net **+3 to +9** (`Ne2+→d2` nets
  +9!). Only 1/20 truly nets +1; sac-noise is RARE (3/173 forcing cases), not a "permanent
  structural property" — that earlier claim was downstream of my miscounting. The friend's
  "let code do net, eye does robustness" is vindicated by my own error. The net filter
  removes only 3/173 (it's a cheap safety net, not the main filter).
- **GUARD GAP NOTED (not fixed tonight):** the self-refusal metric trusts the labeller —
  it CANNOT see whether the commits were the easy or the hard cases (refusing many easy
  cases can hide a hard one waved through). Only manual re-verification of specific commits
  closes that. `reveal` now PRINTS that reminder on any boundary commit; the habit must not
  be retired by a green metric.
- **REVISIT next boundary session (fresh, robustness-only):** the ~6 cases refused on
  faulty-net grounds (`Qxg5→g5`, `Qxg7+→e7`, `Rxb2→b2`, `Rxg3+→g3`, `Rxg7+→d8`, `Ne2+→d2`)
  net fine (+3..+9); their open question is robustness (the eye's job), which I never did
  cleanly. Re-examine on robustness alone — some may be real boundary cases I lost.
  (Robustness/depth refusals — `#1 …b5`, `#4 Rxb2`, `#12 11-ply` — stand.) Boundary-pool
  stays at 8 (safe) until that re-exam. Also re-confirm `#15` (Na7+→g8) cold at lock — it
  wins by "both branches lose material" (a different shape), the weakest of the 8.
- **STILL NEEDED before the lock:** overclaim TEETH (re-mine blunder log — now cleaner with
  the §5 fix — curate the immediate trapped-on-own-move overclaims). Then merge
  survival-pool (20) + boundary-pool (8, maybe more after re-exam) + teeth, lock once,
  baseline, read boundary-survival alone.

## LOCKED BASELINE (31-case corpus — the number the project was built to read)
`eval/ratify-corpus.json` (sha lock): 31 cases = 1 overclaim (Rh7) + 30 real (20 clean
survival + 8 boundary + 2 skeleton forks). `runs/ratify-baseline.json`:
- **kill-rate 0% (0/1)** — the Rh7 overclaim still ships (pre-Phase-1, expected). Teeth
  axis is THIN (1 case): the blunder log is teeth-exhausted (its win-claims are deep-PV
  forecasts / continuation motifs = the needs-search class, not immediate overclaims).
  Kill-rate is n=1 until a richer teeth source is built (scan positions for static-asserts
  + oracle-refutes). NOT a §5 problem — §5 is fixed; the blunder log just lacks them.
- **survival-rate 76.7% (23/30).**
- **BOUNDARY survival 50% (4/8) — THE number.** Validated, not assumed: spot-checking
  found the first read (12.5%) was a RULER DETECTION BUG (below) — true value is 50%. The
  4 suppressions are GENUINE coverage gaps (deep combinations the static layer can't see —
  e.g. `Qe5+…Bd5+`-clears-the-e-file-then-`Qxe1`: the facts frame the e-file as a pin
  LIABILITY and assert a different win). This is exactly the gap search-ratification closes:
  a freshly-searched PV confirms these deep wins. Story: the static layer both OVER-asserts
  (kill 0%) and UNDER-asserts deep real wins (boundary 50%); search fixes both directions.

## Teeth enrichment (kill-rate made measurable) + a robustness lesson
The locked corpus started with ONE teeth (Rh7 §4c). To measure the motif/double-attack
phases, mined overclaim teeth from the teeth-mine's sealed oracle: **facts-assert-win +
oracle-says-SAFE = overclaim** (for overclaims the eye is NOT the independent leg — facts
STATIC vs oracle SEARCH is the non-circular comparison; eye spot-checks). Found 8 live
candidates (mover losing −1.6 to −12 while facts claim a win). Kept the **color-VERIFIED
double-attacks** (passed §5's `N. {Colour} plays` check); excluded the **color-LESS motifs**
(PIN/DISCOVERED) — those are a residual §5 gap (e.g. `Bxh5→c6` is White's `Qa4` pin but the
mover is Black = a colour-attribution mis-scope, not a consequence-overclaim; worth fixing
`actingColor` to parse motif subjects later).
- **ROBUSTNESS LESSON — deep-forecast teeth are HASH-ORDER-SENSITIVE.** A claim asserted via
  a ply-10 PV tail (`Ne5`'s double-attack) flipped between runs because the engine's
  accumulated hash state depends on analysis ORDER. A ply-2 forecast (`Rd2`) and static
  claims (§4c Rh7) are robust. ⇒ only SHALLOW/STATIC overclaims make stable teeth; dropped
  the 2 ply-10 Ne5 teeth. Final: **3 robust overclaim teeth (Rh7 + Rd2 g6/f6), kill-rate a
  STABLE 0/3.** Teeth is still thin (blunder log's overclaims are mostly noisy deep
  forecasts) — a richer source (position-scan for shallow static-asserts + oracle-refutes)
  is the enrichment path if kill-rate needs more n.

## Two bugs fixed building the baseline (a good corpus surfaces real bugs)
- **PRODUCT bug — SEE crash on in-check positions** (`pieceMoveContext`, `factsDocument.ts`).
  It flipped the side-to-move to compute a piece's moves; when the original side-to-move was
  in CHECK, the flip yields a position whose king is capturable, and a simulated king-capture
  produced an illegal kingless board → `staticExchangeEval` threw "missing black king". This
  would crash the LIVE coach on any in-check position. Fix: `if (board.inCheck()) return null`
  before the flip (conservative — stay silent). Surfaced by boundary case `Qxe8+` (Kf8 in check).
- **RULER bug — `assertsWinOn` false-negative** (`_claims.ts`). The `NEGATION.test(line+next)`
  window negated a SELF-CONTAINED inline win (SALIENT fork / motif) when the NEXT numbered PV
  line carried an unrelated tempo caveat ("PRESSURE, not a free win"). This depressed boundary
  survival to a false 12.5%. Fix: inline wins negate on their OWN line only; line+next stays
  for hanging/trapped (where a caption spills). Re-measure → 50%.

## Guardrails (every phase)
- Never report kill-rate without survival-rate — the tool enforces it.
- Watch **boundary survival** specifically — a corpus of obvious forks reads a
  flattering 100% straight through the regression it exists to catch.
- Conservative default everywhere: unresolved/too-short/sidestepped ⇒ don't ratify.
- **The boundary keeper-rate INVERSION (write it down before the clean number misleads
  you).** Clean-tactic keeper rate is ~83–85% and it is HIGH *because the cases are easy*.
  That number will NOT survive contact with the boundary half (ply-5/6 deferred cash-ins
  from deep best-move lines), where the eye is least reliable and the oracle wobbles at
  depth — and a boundary keeper rate LOWER than the clean rate is the EXPECTED shape, not
  a regression. The failure mode to guard is the INVERSE: a boundary keeper rate that
  stays as high as the clean rate almost certainly means strictness slipped and
  unverifiable wins are being waved through. **On the boundary half, a HIGH keeper rate is
  the warning sign, not the low one.** Don't reach for a "fix" when the boundary number
  falls; reach for one when it doesn't.
  - **The UNFOOLABLE version: high keeper rate alone isn't the alarm — high keeper rate +
    near-zero SEAL-BITES is.** Two ways to keep a lot of boundary cases: (a) you labelled
    strictly, oracle agreed, genuinely clean (rare, fine); (b) you stopped forming
    independent verdicts and deferred to what the oracle implied, so nothing ever
    contests — engine-checking-engine through the back door of fatigue. Both show a high
    keeper rate; what separates them is whether the seal is still CATCHING you. So watch
    keeper rate *alongside* the seal-bit count (contested + oracle-unclear drops). Healthy
    boundary half = low keepers + visible seal-bites. Failure = high keepers + zero
    seal-bites. `reveal` now prints both per-subset and fires the red flag on BOUNDARY
    when keeper ≥85% and seal-bit = 0.
- **Prefer DEFERRED-tactic puzzles when scaling the survival pool** (already re-ranked
  in `eval/puzzle-candidates.jsonl`, deferred-first). Deferred = user's `moves[1]` is a
  non-capturing forcing move (fork/skewer/check, win at `moves[3]`); these BOTH keep
  better (pass the oracle) AND exercise real wrong-suppression risk. Immediate
  hangingPiece captures (`moves[1]` is the capture) are low-value (facts trivially assert
  a direct capture) and the oracle conservatively drops them — same searches, less signal.

## Don't fine-tune the narrator (yet)
The bleeding is in the FACTS layer; the verifier checks narrator-vs-facts, so a
better narrator faithfully repeats a wrong fact and the verifier waves it through.
The only fine-tune worth doing later is a narrow *faithfulness* one on
verifier-passed transcripts (data we already generate) — an optimization, not the move.
