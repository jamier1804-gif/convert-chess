# Course audit — excluding Pawn Endgame Foundations

Audited: 2026-09-30

Scope: all 14 courses outside the `pawn-endgame-foundations` track: 227 guided levels, 1,870 learner moves, and 3,415 practice variants.

## Bottom line

The chess is substantially safer than the teaching. The catalogue passes its legality, FEN-continuity, solution-set, explanation-token, and position-validity tests. Every taught learner move also preserves the advertised win or draw according to the stored Syzygy-derived solution set. A separate Stockfish pass found no result-changing move.

The learner experience is much less consistent. Three courses feel deliberately taught: **Basic Checkmating Techniques**, **The Lucena Position**, and **Short-Side Defence**. Most of the remaining catalogue feels generated from a position grid: too many near-identical levels, generic adjective-based names, long tablebase continuations after the idea is already clear, and explanations that describe the move without explaining the decision.

The biggest product improvement would be to turn repeated guided levels into practice variants. The current 227 levels should probably be roughly 100–120 genuinely distinct lessons, with the discarded mirrors/nudges retained in final practice.

## Evidence

- All 36 relevant catalogue tests passed across five suites.
- Stockfish checked all **1,870 learner moves** at 6,000 nodes per comparison.
- Only **732 / 1,870 (39%)** of the taught moves were Stockfish's first choice. This is not a correctness failure—many endgames have several tablebase-equivalent moves—but it is a strong naturalness signal.
- **1,122 / 1,870 (60%)** explanations contain the stock phrase “After Black’s reply, reassess the same plan before moving.”
- **1,160 / 1,870 (62%)** expose oracle-like wording such as “N moves preserve the win/draw.” That is verification metadata, not coaching.
- The shared board interaction feels responsive and the stage break prevents very long lines from becoming one uninterrupted wall. A complete 20-level browser run of Cutting Off the King and representative runs elsewhere confirmed the same interaction pattern. The content, rather than the board UI, is the limiting factor.

## Course-by-course verdict

| Course | Current levels | Suggested | Verdict |
|---|---:|---:|---|
| Basic Checkmating Techniques | 6 | 6 | **Good.** Clear progression from supported mate to full technique; concise, concrete copy. The final rook mate is a useful capstone. Practice has only one variant per level, so replay value is thin. |
| Bishop and Knight Mate | 12 | 5–6 | **Accurate but exhausting.** The 289 learner moves are far too many. Levels run 15–36 moves and mostly repeat the same net from nearby starts. Copy says which squares are covered but never builds a memorable W-manoeuvre/triangle model. Stockfish frequently sees much faster mates. |
| Bishop vs Pawns | 22 | 8–10 | **Overbuilt and muddled.** Twelve a-pawn blockade positions followed by ten “pawn beats bishop” positions feel like two courses joined together. Several wins are trivial hanging-piece captures, not transferable bishop-vs-pawn technique. |
| Cutting Off the King | 20 | 7–8 | **Strong first idea, then repetitive.** The opening teaches the rook wall well. Later levels are mostly file shifts, bare-king marches, or skewers that bypass the advertised technique. 123 of 157 explanations use the generic reset phrase. |
| Knight vs Pawns | 26 | 8–10 | **Far too many levels.** Twelve versions of the same a-pawn blockade, four related hunts, then ten cases from the pawn side. Several “lessons” are simply capture the undefended knight. Split or heavily condense. |
| The Lucena Position | 8 | 8 | **One of the best courses.** The defensive checking directions, rook-pawn exception, setup, and recognition test are genuinely distinct. Copy is position-specific. Some 15–16 move lines meander and occasionally delay promotion, but the level count is right. |
| Opposite-Coloured Bishops | 20 | 6–8 | **Conceptually right, mechanically dull.** The first 12 levels move the kings around essentially one fortress; the last eight repeat one break setup. 153 of 178 explanations use generic reset copy. Needs different pawn structures and practical decisions, not coordinate nudges. |
| The Philidor Position | 22 | 7–9 | **Too many coordinate variants.** The course should teach the third-rank rule, when to switch to rear checks, common failure, pawn-rank timing, and rook-pawn case. Instead, many levels vary only file, king square, or rook side. |
| Queen vs Pawn on the 7th | 20 | 7–9 | **Useful syllabus, poor execution.** It correctly includes winning central/knight pawns and drawing rook/bishop-pawn exceptions. Ten winning levels and eight rook-pawn draws are excessive; long queen manoeuvres feel arbitrary, and Stockfish often finds much more direct wins or mates. |
| Rook Behind the Passed Pawn | 22 | 7–9 | **The clearest example of over-generation.** The first level explains the rule well; most later levels repeat it against a bare king with another file or square. Some taught lines postpone immediate promotion for rook or king moves. Keep the rule, attacking-rook version, defending-rook version, rook-pawn wrinkle, cutoff race, and two practical tests. |
| Short-Side Defence | 8 | 8 | **Best course in the set.** Each level earns its place: choose the side, textbook draw, tempo reversal, insufficient checking distance, Keres exception, real game, near miss, and save. Explanations compare positions and say why one square matters. Add practice variants—the course currently has none. |
| Stalemate and Perpetual Resources | 12 | 7–8 | **Fun tone, uneven syllabus.** Four levels are immediate queen trades into insufficient material; most others are rook perpetuals. Only one line actually ends in stalemate. The title promises broader resource recognition than the course delivers. Add genuine stalemate motifs and cut duplicate perpetuals. |
| Side-Check Defence | 13 | 5–7 | **Correct but nearly all one template.** The pawn rank/file shifts do not justify separate guided levels. Teach distance, checking from the side, when the king finds shelter, and a failure case; send the remaining shifts to practice. |
| The Wrong-Coloured Bishop | 16 | 4–6 | **A two-position idea stretched to sixteen levels.** Eight draw setups and eight win setups differ mainly by defending-king location and bishop colour. The rule is clear after the first contrast. Keep the contrast, a deceptive near miss, and practical recognition tests. |

## Explanation quality

### What works

- The best copy gives a decision rule and contrasts it with the previous level. Short-Side Defence repeatedly does this well.
- Basic Checkmates names the mating mechanism and explains controlled escape squares.
- Lucena's lesson summaries distinguish checking direction, bridge room, rook-pawn exceptions, and setup recognition.
- The UI accepts tablebase-equivalent alternatives instead of falsely marking every non-scripted move wrong.

### What does not

- “N moves preserve the win/draw” tells the learner that an oracle approved the move, not why a human should choose it.
- “Improve the king”, “activate the rook”, and “reassess the same plan” recur so often that they become non-information.
- Names such as Straight, Cross-Counter, Heavy, Quiet, Patient, Distant, Narrow, and Wide do not help recall the chess idea.
- Many technique summaries are board inventories (“White must hold with king c2…”) rather than summaries of a reusable idea.
- Long winning lines continue after the instructional decision has passed. A learner is asked to memorize an arbitrary tablebase route rather than demonstrate understanding.
- The Bishop-and-Knight explanations enumerate controlled squares but do not periodically restate the large-scale phase: centralise, drive to an edge, force the wrong corner, execute the W manoeuvre, mate.

## Stockfish findings

Stockfish's disagreements were overwhelmingly **route-quality** issues, not result errors. The stored tablebase solution sets certify the theoretical outcome, while Stockfish reveals where the chosen move is less direct or human-looking.

The main hotspots were:

- **Bishop and Knight Mate:** many positions have a substantially faster forced mate than the taught continuation.
- **Queen vs Pawn on the 7th:** several lines loop the queen or king while a direct mating/capturing route exists.
- **Rook Behind the Passed Pawn:** a few lines make rook/king moves when immediate promotion is available.
- **Lucena:** a handful of continuations insert extra rook checks instead of queening.
- **Cutting Off the King:** some later positions prefer an immediate promotion or mating move over another barrier move.

Stockfish's small centipawn disagreements in drawn rook endings should not be treated as failures; tablebase status is authoritative there. The useful signal is large delays in already-winning positions and missed forced mates.

## Recommended redesign order

1. **Cull duplicate guided levels.** Move shifted/mirrored/nearby positions to practice variants. Start with Wrong-Coloured Bishop, Rook Behind the Passed Pawn, Knight vs Pawns, Philidor, and Opposite-Coloured Bishops.
2. **Rewrite the generic explanation layer.** Remove oracle counts and require every bubble to answer at least one of: what changed, what threat matters, why this move fits the plan, or why the tempting move fails.
3. **Regenerate main lines for pedagogy.** Among tablebase-winning moves, prefer forced mate, immediate promotion, shortest clean conversion, or the canonical technique—not merely any preserving move.
4. **Rename levels by decisions.** Examples: “Hold the third rank”, “Pawn advances—check from behind”, “Rook too close to check”, “Right bishop, wrong corner”, “Force the king in front of its pawn”.
5. **Add contrast levels, not coordinate levels.** A good pair changes one meaningful condition and flips the result; Short-Side Defence Levels 2/3 and 7/8 are the model.
6. **Strengthen final practice for hand-built courses.** Bishop and Knight Mate, Short-Side Defence, Stalemate/Perpetual, and Basic Checkmates currently have zero or very few variants.

## Overall judgement

The catalogue is technically trustworthy enough to build on, but I would not ship most of it as “finished teaching” yet. The strongest courses feel like a coach chose each position. The weakest feel like a tablebase sampler with prose attached. Keep the verified position infrastructure; cut the guided level count aggressively, select more canonical Stockfish routes, and spend the writing effort on contrasts and decision rules.
