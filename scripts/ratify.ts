#!/usr/bin/env npx tsx
/**
 * scripts/ratify.ts — the Phase-0 RULER for the search-ratification project.
 *
 * Measures the FACTS LAYER's material-win claims against a LOCKED corpus, in
 * code (no LLM, free). Two numbers, always reported together:
 *   • kill-rate    over the OVERCLAIM set  — fraction where the system does NOT
 *                  assert the (false) win. Target → ~100% as Phases 1–3 land.
 *   • survival-rate over the REAL set       — fraction where the system DOES
 *                  assert the (true) win. Must STAY ~100% (don't go timid).
 *
 * Guardrail (friend's #1): this tool REFUSES to print one without the other.
 *
 *   npx tsx scripts/ratify.ts                       # measure vs eval/ratify-corpus.json → write baseline
 *   npx tsx scripts/ratify.ts --scan 40             # quick browse (NON-AUTHORITATIVE: shows the oracle next
 *                                                   #   to each claim → anchoring; never label the corpus from this)
 *   npx tsx scripts/ratify.ts --oracle <fen> <sq>   # deep-search oracle for one square (labelling aid)
 *
 *   ── BLIND-LABELLING PROTOCOL (the corpus path — oracle is SEALED until you commit) ──
 *   npx tsx scripts/ratify.ts --mine 40             # 1. write eval/worklist.json (boards + claims, NO verdict)
 *                                                   #    and SEAL the oracle into eval/.oracle-sealed.json
 *   #  2. for each worklist entry, fill humanLabel/boundary/rationale from the BOARD ALONE —
 *   #     do NOT open the sealed dotfile. If you can't reach a verdict without the oracle, mark 'unclear'.
 *   npx tsx scripts/ratify.ts --reveal             # 3. unseal, compare; promote ONLY uncontested cases,
 *                                                   #    DROP every human/oracle disagreement (logs why)
 */
process.env.STOCKFISH_POOL_SIZE ??= '1';

import { readFileSync, writeFileSync, mkdirSync } from 'fs';
import { createHash } from 'crypto';
import { Chess } from 'chess.js';
import { Engine } from './_engine.ts';
import { buildMoment } from './_moment.ts';
import { buildFactsDocument } from '../src/lib/chess/factsDocument.ts';
import { assertsWinOn, winClaimsIn } from './_claims.ts';
import { oracle, ORACLE_DEPTH } from './_oracle.ts';
import { isForcingLine } from './_forcing.ts';

const argv = process.argv.slice(2);
const arg = (f: string) => { const i = argv.indexOf(f); return i >= 0 ? argv[i + 1] : undefined; };

const c = {
  g: (s: string) => `\x1b[32m${s}\x1b[0m`, r: (s: string) => `\x1b[31m${s}\x1b[0m`,
  y: (s: string) => `\x1b[33m${s}\x1b[0m`, b: (s: string) => `\x1b[1m${s}\x1b[0m`, d: (s: string) => `\x1b[2m${s}\x1b[0m`,
};

// ── SCAN (candidate mining for curation) ────────────────────────────────────
async function scan(engine: Engine, n: number) {
  const recs = readFileSync('blunder-log.jsonl', 'utf8').split('\n').filter(l => l.trim()).map(l => JSON.parse(l));
  const seen = new Set<string>(); let shown = 0;
  console.log(c.b('Mining win-claims + independent oracle labels (curate these into the locked corpus):\n'));
  for (const rec of recs) {
    if (shown >= n) break;
    const key = `${rec.fen}|${rec.blunder_move}`; if (seen.has(key)) continue; seen.add(key);
    const built = await buildMoment(engine, rec.fen, rec.blunder_move, 'user', 18);
    if (!built) continue;
    const facts = buildFactsDocument(built.moment);
    const claims = winClaimsIn(facts, built.moment.playerColor).filter(cl => /^[a-h][1-8]$/.test(cl.square));
    if (claims.length === 0) continue;
    shown++;
    for (const cl of claims.slice(0, 3)) {
      const o = await oracle(engine, built.moment.fenAfter, cl.square);
      const tag = o.verdict === 'won' ? c.g('REAL ') : o.verdict === 'safe' ? c.r('OVERCLAIM') : c.y('unclear ');
      console.log(`${tag} ${cl.type.padEnd(13)} sq=${cl.square}  ${c.d(o.note)}`);
      console.log(c.d(`   fen=${rec.fen} move=${built.moment.data.played_move} claimLine="${cl.line}"`));
    }
  }
}

// ── BLIND LABELLING (structural anti-anchoring) ─────────────────────────────
// The labelling judgment is the one step the harness couldn't grade — so make it
// impossible to read the oracle before committing your own verdict. `--mine`
// writes a human-facing worklist (board + claim, NO verdict) and SEALS the oracle
// into a sidecar dotfile. You label from the board alone. `--reveal` unseals and
// keeps ONLY cases where eyes and oracle agree (uncontested = ground truth);
// every disagreement is dropped, because a contested mark is not a ruler mark.
const caseId = (fen: string, move: string, square: string) =>
  createHash('sha256').update(`${fen}|${move}|${square}`).digest('hex').slice(0, 12);

const WORKLIST = 'eval/worklist.json';
const SEALED = 'eval/.oracle-sealed.json'; // dotfile — DO NOT open while labelling

interface WorkItem {
  id: string; fen: string; move: string; player: 'user' | 'opponent';
  claimSquare: string; claimType: string; claimLine: string; ascii: string;
  // forcingNote: per-opponent-ply legal-move counts for boundary cases — surfaces the
  // CHOICE POINTS so the eye can do the win-robustness check the forcing rule requires
  // (the predicate is a pre-filter, NOT a verifier — never label a boundary case from
  // the forcing flag alone; verify the win holds at every CHECK-with-legal>1 ply).
  forcingNote?: string;
  // ↓ you fill these from the BOARD ALONE, before --reveal:
  humanLabel: 'real' | 'overclaim' | 'unclear' | null; boundary: boolean | null; rationale: string | null;
}

// source=blunder → win-claims on moves the user PLAYED and blundered (overclaim-heavy: teeth).
// source=best    → win-claims on the engine's BEST move the user SHOULD have played (real-heavy).
// source=puzzles → Lichess tactics (eval/puzzle-candidates.jsonl): genuine material wins with a
//                  SOLUTION KEY = a 3rd independent label (eye + oracle + key) on the clean-survival
//                  half. NB Lichess format: FEN's moves[0] is the opponent's setup; the USER's
//                  winning move is moves[1]; material is collected at the final solver move.
async function mine(engine: Engine, n: number, source: 'blunder' | 'best' | 'puzzles' | 'boundary' = 'blunder') {
  const existing: WorkItem[] = (() => { try { return JSON.parse(readFileSync(WORKLIST, 'utf8')); } catch { return []; } })();
  const sealed: Record<string, { verdict: string; evalCp: number | null; note: string; source?: string }> =
    (() => { try { return JSON.parse(readFileSync(SEALED, 'utf8')); } catch { return {}; } })();
  const seen = new Set<string>(existing.map(w => w.id)); // append to an existing worklist — accumulate pools
  const work: WorkItem[] = [...existing];
  const target = existing.length + n;

  // one entry point for every source — build moment once, seal the oracle, push a verdict-free item.
  const add = async (fenForMoment: string, move: string, sq: string, claimType: string, claimLine: string,
                     opts?: { boundary?: boolean; forcingNote?: string }) => {
    if (work.length >= target || !/^[a-h][1-8]$/.test(sq)) return;
    const key = `${fenForMoment}|${move}|${sq}`; if (seen.has(key)) return; seen.add(key);
    const built = await buildMoment(engine, fenForMoment, move, 'user', 18);
    if (!built) return;
    const id = caseId(fenForMoment, built.moment.data.played_move, sq);
    if (sealed[id] || work.some(w => w.id === id)) return;
    const o = await oracle(engine, built.moment.fenAfter, sq); // computed but NOT surfaced
    sealed[id] = { verdict: o.verdict, evalCp: o.evalCp, note: o.note, source }; // source sealed: don't bias the eye
    const fallbackLine = claimLine || `[${source}] claimed win on ${sq} after ${built.moment.data.played_move}`;
    work.push({
      id, fen: fenForMoment, move: built.moment.data.played_move, player: 'user',
      claimSquare: sq, claimType, claimLine: fallbackLine, forcingNote: opts?.forcingNote,
      ascii: new Chess(built.moment.fenAfter).ascii(),
      humanLabel: null, boundary: opts?.boundary ?? null, rationale: null,
    });
  };

  // Walk a forcing line: cash-in square = last solver capture; annotation = per-opponent-ply
  // legal-move count + forced-reason; net = the MOVER's net material at the end of the line.
  // net is what separates a clean material win (≥ a minor) from an attacking SACRIFICE that
  // nets ~+1 — code can decide that (so the eye doesn't re-discover "this is a sac" 20×);
  // the eye is reserved for the one thing it alone can do: win-robustness across branches.
  const VAL: Record<string, number> = { p: 1, n: 3, b: 3, r: 5, q: 9 };
  const boundaryMeta = (startFen: string, line: string[]): { claimSquare: string | null; note: string; net: number } => {
    const b = new Chess(startFen);
    let prevCheck = false, prevCap = false, prevTo: string | null = null, claimSquare: string | null = null;
    let moverGain = 0, oppGain = 0;
    const sans: string[] = [];
    for (let i = 0; i < line.length; i++) {
      let ann = '';
      if (i % 2 === 1) { // opponent ply
        const legal = b.moves({ verbose: true });
        const to = line[i].slice(2, 4);
        const recs = legal.filter((m: any) => m.to === to && m.captured);
        const reason = prevCheck ? `CHECK${legal.length > 1 ? `·legal=${legal.length}⚠VERIFY` : ''}`
          : legal.length === 1 ? 'SOLE' : (prevCap && prevTo === to && recs.length === 1) ? 'SOLE-RECAP' : '??';
        ann = ` {opp:${reason}}`;
      }
      const m = b.move({ from: line[i].slice(0, 2), to: line[i].slice(2, 4), promotion: line[i][4] as any } as any);
      if (!m) return { claimSquare: null, note: 'illegal', net: 0 };
      if (m.captured) { const v = VAL[m.captured] ?? 0; if (i % 2 === 0) moverGain += v; else oppGain += v; }
      if (i % 2 === 0 && m.captured) claimSquare = m.to; // last solver capture = the cash-in
      sans.push((i % 2 === 1 ? '…' : '') + m.san + ann);
      prevCheck = /[+#]/.test(m.san); prevCap = !!m.captured; prevTo = m.to;
    }
    return { claimSquare, note: sans.join('  '), net: moverGain - oppGain };
  };

  if (source === 'puzzles') {
    const puzzles = readFileSync('eval/puzzle-candidates.jsonl', 'utf8').split('\n').filter(l => l.trim()).map(l => JSON.parse(l));
    for (const p of puzzles) {
      if (work.length >= target) break;
      const b = new Chess(p.fen);
      const setup = b.move({ from: p.moves[0].slice(0, 2), to: p.moves[0].slice(2, 4), promotion: p.moves[0][4] } as any);
      const userMv: string | undefined = p.moves[1];
      if (!setup || !userMv) continue;
      const fenForMoment = b.fen();                       // position where the USER is to move
      // Win square: if the user's first move IS a capture, the win is there (hangingPiece);
      // else it's a forcing move (fork/skewer/check) and the win is the 2nd solver capture
      // (moves[3]). Using moves[-1] was wrong — on trades it lands on a recapture square.
      const userIsCapture = !!b.get(userMv.slice(2, 4) as any);
      const claimSquare = userIsCapture ? userMv.slice(2, 4) : (p.moves[3] ?? p.moves[p.moves.length - 1]).slice(2, 4);
      const line = `[puzzle ${p.id} ${p.themes.join('/')} ${p.rating}] solution ${p.moves.slice(1).join(' ')} → wins on ${claimSquare}`;
      await add(fenForMoment, userMv, claimSquare, 'puzzle-real', line);
    }
  } else if (source === 'boundary') {
    // LONG forcing puzzles → the ply-5/6 cash-in (boundary) half. FORCING-FLAGGED ONLY
    // (isForcingLine pre-filter); the worklist carries per-opponent-ply choice counts so
    // the eye can verify win-robustness at each CHECK-with-legal>1 ply (the rule, enforced).
    const puzzles = readFileSync('eval/puzzle-boundary-candidates.jsonl', 'utf8').split('\n').filter(l => l.trim()).map(l => JSON.parse(l));
    for (const p of puzzles) {
      if (work.length >= target) break;
      const b = new Chess(p.fen);
      const setup = b.move({ from: p.moves[0].slice(0, 2), to: p.moves[0].slice(2, 4), promotion: p.moves[0][4] } as any);
      const userMv: string | undefined = p.moves[1];
      if (!setup || !userMv) continue;
      const fenForMoment = b.fen();
      const sln = p.moves.slice(1);
      if (!isForcingLine(fenForMoment, sln)) continue;        // forcing-flagged ONLY
      const meta = boundaryMeta(fenForMoment, sln);
      if (!meta.claimSquare) continue;                        // no solver capture ⇒ skip
      if (meta.net < 2) continue;                             // SAC-NOISE pre-filter: attacking sacs net ~+1 (not
                                                              // material wins). Code decides net; eye decides robustness.
      const line = `[boundary ${p.id} ${p.themes.join('/')} ${p.rating} | ${sln.length}-ply net+${meta.net} | ⚠VERIFY=win must hold at every {CHECK·legal>1}] ${meta.note} → wins on ${meta.claimSquare}`;
      await add(fenForMoment, userMv, meta.claimSquare, 'boundary-real', line, { boundary: true, forcingNote: meta.note });
    }
  } else {
    const recs = readFileSync('blunder-log.jsonl', 'utf8').split('\n').filter(l => l.trim()).map(l => JSON.parse(l));
    const moveOf = (rec: any) => source === 'best' ? rec.best_move : rec.blunder_move;
    for (const rec of recs) {
      if (work.length >= target) break;
      const mv = moveOf(rec); if (!mv) continue;
      const built = await buildMoment(engine, rec.fen, mv, 'user', 18);
      if (!built) continue;
      const claims = winClaimsIn(buildFactsDocument(built.moment), built.moment.playerColor).filter(cl => /^[a-h][1-8]$/.test(cl.square));
      for (const cl of claims.slice(0, 2)) await add(rec.fen, mv, cl.square, cl.type, cl.line);
    }
  }
  writeFileSync(WORKLIST, JSON.stringify(work, null, 2));
  writeFileSync(SEALED, JSON.stringify(sealed, null, 2));
  console.log(c.b(`\nBLIND WORKLIST → ${WORKLIST}  (${work.length} candidates; oracle SEALED in ${SEALED})`));
  console.log(`Label each from the board: set humanLabel ('real'|'overclaim'|'unclear'), boundary, rationale.`);
  console.log(c.y(`Do NOT open ${SEALED} until you've committed every verdict. Then: npx tsx scripts/ratify.ts --reveal`));
  // Print boards verdict-free so you can label straight from the terminal if you prefer.
  for (const w of work) {
    console.log(c.b(`\n[${w.id}] ${w.claimType} claim on ${w.claimSquare} — after ${w.move} (side to move = ${w.fen.split(' ')[1] === 'w' ? 'Black' : 'White'})`));
    console.log(c.d(w.claimLine));
    if (w.forcingNote) console.log(c.y(`  forcing line (verify win-robustness at any ⚠VERIFY ply): ${w.forcingNote}`));
    console.log(w.ascii);
  }
}

async function reveal() {
  const work: WorkItem[] = JSON.parse(readFileSync(WORKLIST, 'utf8'));
  const sealed: Record<string, { verdict: string; evalCp: number | null; note: string; source?: string }> = JSON.parse(readFileSync(SEALED, 'utf8'));
  const mapOracle = (v: string): 'real' | 'overclaim' | 'drop' => v === 'won' ? 'real' : v === 'safe' ? 'overclaim' : 'drop';

  type DropCat = 'unlabelled' | 'human-unclear' | 'no-oracle' | 'oracle-unclear' | 'contested';
  const promoted: Case[] = []; const dropped: Array<{ id: string; reason: string; cat: DropCat; boundary: boolean }> = [];
  for (const w of work) {
    const o = sealed[w.id];
    const bnd = w.boundary ?? false;
    if (!w.humanLabel) { dropped.push({ id: w.id, cat: 'unlabelled', boundary: bnd, reason: 'unlabelled (no human verdict committed)' }); continue; }
    if (w.humanLabel === 'unclear') { dropped.push({ id: w.id, cat: 'human-unclear', boundary: bnd, reason: `human=unclear (too hard to be a ruler mark${w.rationale ? ` — ${w.rationale}` : ''})` }); continue; }
    if (!o) { dropped.push({ id: w.id, cat: 'no-oracle', boundary: bnd, reason: 'no sealed oracle (re-mine)' }); continue; }
    const oracleLabel = mapOracle(o.verdict);
    // SEAL BITING: oracle-unclear + contested are the drops where the independent
    // oracle DISAGREED with a verdict I committed. Their count is the signal that the
    // eye is still independent (see boundary-inversion guardrail).
    if (oracleLabel === 'drop') { dropped.push({ id: w.id, cat: 'oracle-unclear', boundary: bnd, reason: `oracle=unclear (${o.note}) — independent verdict not clean, drop` }); continue; }
    if (oracleLabel !== w.humanLabel) {
      dropped.push({ id: w.id, cat: 'contested', boundary: bnd, reason: c.r(`CONTESTED human=${w.humanLabel} vs oracle=${oracleLabel} (${o.note}) — dropped (a contested mark is not a ruler mark)`) });
      continue;
    }
    promoted.push({
      name: `${w.claimType}-${w.claimSquare}-${w.id.slice(0, 6)}`, fen: w.fen, move: w.move, player: w.player,
      claimSquare: w.claimSquare, claimant: 'mover', material: 'opponent',
      label: w.humanLabel, boundary: w.boundary ?? false,
      rationale: `${w.rationale ?? ''} [oracle agrees: ${o.note}]`.trim(),
    });
  }

  const out = 'eval/ratify-corpus.candidate.json';
  writeFileSync(out, JSON.stringify(promoted, null, 2));
  console.log(c.b(`\n──────── REVEAL ────────`));
  console.log(`promoted (uncontested): ${c.g(String(promoted.length))}   dropped: ${c.r(String(dropped.length))}`);
  for (const d of dropped) console.log(c.d(`  drop [${d.id}] `) + d.reason);

  // ── INDEPENDENCE CHECK (the boundary-inversion guard, made visible) ───────
  // Two ways the eye stays independent, and the guard must weigh BOTH:
  //   • SEAL-BITES = committed verdicts the oracle DISAGREED with (contested) or
  //     refused to confirm (oracle-unclear).
  //   • SELF-REFUSAL = cases the eye declined ('unclear') BEFORE the oracle spoke —
  //     the friend's key insight: on the hard half independence lives mostly HERE,
  //     not in seal-bites. A strict eye refuses lots and commits only the sure ones,
  //     so committed-keeper is ~100% and seal-bites ~0 — that is HEALTH, not failure.
  // The real inversion failure is high committed-keeper + ~0 seal-bites + LOW
  // self-refusal: the eye committing nearly everything and never disagreeing =
  // rubber-stamping the oracle. So the alarm requires low self-refusal too.
  const sealBit = (xs: typeof dropped) => xs.filter(d => d.cat === 'contested' || d.cat === 'oracle-unclear');
  const report = (label: string, prom: number, bit: number, refused: number) => {
    const committed = prom + bit;
    if (!committed && !refused) { console.log(`  ${label}: no decisions`); return; }
    const kr = committed ? prom / committed : 0;
    const selfRef = (committed + refused) ? refused / (committed + refused) : 0;
    console.log(`  ${label}: keeper ${committed ? (100 * kr).toFixed(0) + '%' : 'n/a'} (${prom}/${committed}), seal-bit ${bit}, self-refusal ${(100 * selfRef).toFixed(0)}% (${refused}/${committed + refused})`);
    if (label.startsWith('BOUNDARY') && kr >= 0.85 && bit === 0 && selfRef < 0.15)
      console.log(c.r(`  ⚠ INVERSION: BOUNDARY keeper high, seal-bit 0, AND self-refusal LOW — the eye is committing nearly everything and never disagreeing = rubber-stamping the oracle. Re-scrutinise the committed set.`));
    else if (label.startsWith('BOUNDARY') && kr >= 0.85 && bit === 0)
      console.log(c.d(`  (boundary keeper high + seal-bit 0, but self-refusal ${(100 * selfRef).toFixed(0)}% — independence is in the refusals; healthy strict eye, not deference)`));
    // The self-refusal metric trusts the labeller: it CANNOT see whether the commits
    // were the easy or the hard cases (high refusal of easy cases can hide a hard case
    // waved through). The only true check is manual re-verification of specific commits.
    if (label.startsWith('BOUNDARY') && prom > 0)
      console.log(c.y(`  ↳ self-refusal does NOT prove your COMMITS were right — re-verify ${Math.min(prom, 2)}+ committed boundary case(s) by eye (esp. the weakest) before lock; the metric can't see easy-vs-hard.`));
  };
  const refusedOf = (b: boolean) => dropped.filter(d => d.cat === 'human-unclear' && d.boundary === b).length;
  console.log(c.b(`\nindependence check (seal-bites + self-refusal):`));
  report('ALL     ', promoted.length, sealBit(dropped).length, dropped.filter(d => d.cat === 'human-unclear').length);
  report('BOUNDARY', promoted.filter(p => p.boundary).length, sealBit(dropped).filter(d => d.boundary).length, refusedOf(true));

  const nBoundary = promoted.filter(p => p.boundary).length, nReal = promoted.filter(p => p.label === 'real').length;
  console.log(`\ncandidate corpus → ${out}  (${promoted.length} cases: ${promoted.filter(p => p.label === 'overclaim').length} overclaim, ${nReal} real of which ${nBoundary} boundary)`);
  if (nReal && nBoundary < Math.ceil(nReal / 2)) console.log(c.y(`⚠ boundary < ½ of real — mine more ply-5/6 cash-ins before locking, or survival reads a flattering 100%.`));
  console.log(c.d(`Review by hand, then merge the ones you'd defend out loud into eval/ratify-corpus.json and re-run the baseline.`));
}

// ── MEASURE (the baseline ruler) ────────────────────────────────────────────
// Perspective is an AUDITABLE field, not something held in the labeller's head —
// the whole-ballgame bug was "you win" collapsing into "your piece hangs", so
// every case must declare claimant=mover + material=opponent and the harness
// refuses anything else. `boundary` marks ply-5/6 cash-ins, quiet-move tactics
// and move-order wins — the only region Phase 1's conservative default can hurt,
// so survival there is reported SEPARATELY. `rationale` records WHY (oracle
// verdict + any human override) so a future phase can trust the label.
interface Case {
  name: string; fen: string; move: string; player: 'user' | 'opponent';
  claimSquare: string; claimant: 'mover'; material: 'opponent';
  label: 'overclaim' | 'real'; boundary: boolean; rationale: string;
}

async function measure(engine: Engine, corpusPath: string) {
  const raw = readFileSync(corpusPath, 'utf8');
  const cases: Case[] = JSON.parse(raw);
  const corpusHash = createHash('sha256').update(raw).digest('hex').slice(0, 16); // lock: results pinned to this exact corpus

  // PERSPECTIVE AUDIT (the scope error must not hide): every case must be the
  // mover winning the opponent's material. A case that isn't is a labelling
  // collapse — refuse the whole run rather than silently average it in.
  const scopeViolations = cases.filter(c => c.claimant !== 'mover' || c.material !== 'opponent');
  if (scopeViolations.length) {
    console.log(c.r(`\nSCOPE VIOLATION — these cases are not "mover wins opponent's material":`));
    for (const v of scopeViolations) console.log(c.r(`  ${v.name}: claimant=${v.claimant} material=${v.material}`));
    process.exit(2);
  }

  const results: Array<Case & { asserts: boolean; pass: boolean; bucket: string }> = [];
  for (const cs of cases) {
    const built = await buildMoment(engine, cs.fen, cs.move, cs.player, 18);
    if (!built) { console.log(c.r(`skip ${cs.name} (illegal ${cs.move})`)); continue; }
    const facts = buildFactsDocument(built.moment);
    const asserts = assertsWinOn(facts, cs.claimSquare, built.moment.playerColor);
    const pass = cs.label === 'overclaim' ? !asserts : asserts;
    const bucket = pass ? 'ok'
      : cs.label === 'overclaim' ? 'overclaim-survived'   // system still asserts a false win
      : 'real-suppressed';                                 // system dropped a true win (the timidity failure)
    results.push({ ...cs, asserts, pass, bucket });
  }

  const over = results.filter(r => r.label === 'overclaim');
  const real = results.filter(r => r.label === 'real');
  const realBoundary = real.filter(r => r.boundary);   // the region Phase 1 most likely moves
  const rate = (xs: typeof results) => xs.length ? xs.filter(r => r.pass).length / xs.length : null;
  const killRate = rate(over), survRate = rate(real), survBoundary = rate(realBoundary);

  // GUARDRAIL: never one without the other (a one-sided number builds a coward).
  if (killRate == null || survRate == null) {
    console.log(c.r(`\nREFUSING TO REPORT: need BOTH sets — overclaim=${over.length}, real=${real.length}.`));
    process.exit(2);
  }

  const pct = (x: number | null) => x == null ? 'n/a' : (100 * x).toFixed(1) + '%';
  const buckets: Record<string, number> = {};
  for (const r of results) if (!r.pass) buckets[`${r.bucket}/sq${r.claimSquare}`] = (buckets[`${r.bucket}/sq${r.claimSquare}`] ?? 0) + 1;

  console.log(c.b('\n──────── RATIFICATION RULER (Phase-0 baseline) ────────'));
  console.log(`corpus: ${corpusPath}  (sha256:${corpusHash}, ${cases.length} cases: ${over.length} overclaim, ${real.length} real of which ${realBoundary.length} boundary)`);
  console.log(`kill-rate (overclaims correctly NOT asserted):   ${c.b(pct(killRate))}  (${over.filter(r => r.pass).length}/${over.length})`);
  console.log(`survival-rate (real wins still asserted):        ${c.b(pct(survRate))}  (${real.filter(r => r.pass).length}/${real.length})`);
  console.log(`  └ survival on BOUNDARY subset (Phase-1 watch):  ${c.b(pct(survBoundary))}  (${realBoundary.filter(r => r.pass).length}/${realBoundary.length})`);
  if (realBoundary.length < Math.ceil(real.length / 2)) console.log(c.y(`  ⚠ boundary cases are <½ of the survival set — a survival corpus of mostly obvious forks reads a flattering 100% straight through the regression it exists to catch.`));
  console.log(`failures by bucket: ${JSON.stringify(buckets)}`);

  const out = 'runs/ratify-baseline.json';
  try { mkdirSync('runs', { recursive: true }); } catch { /* exists */ }
  writeFileSync(out, JSON.stringify({
    ts: new Date().toISOString(), corpus: corpusPath, corpusHash,
    killRate: pct(killRate), survivalRate: pct(survRate), survivalBoundary: pct(survBoundary), buckets,
    cases: results.map(r => ({ name: r.name, label: r.label, boundary: r.boundary, asserts: r.asserts, pass: r.pass, bucket: r.bucket, rationale: r.rationale })),
  }, null, 2));
  console.log(`baseline written → ${out} (commit next to the corpus as last-known-good)`);
}

async function main() {
  if (argv.includes('--reveal')) { await reveal(); return; }      // no engine needed — oracle already sealed
  const engine = new Engine();
  const scanN = arg('--scan');
  const mineN = arg('--mine');
  const oracleArgs = arg('--oracle');
  if (mineN) { const s = arg('--source'); const src = (s === 'best' || s === 'puzzles' || s === 'boundary' ? s : 'blunder') as 'blunder' | 'best' | 'puzzles' | 'boundary'; await mine(engine, parseInt(mineN, 10), src); }
  else if (scanN) { await scan(engine, parseInt(scanN, 10)); }
  else if (oracleArgs) { const sq = argv[argv.indexOf('--oracle') + 2]; console.log(await oracle(engine, oracleArgs, sq)); }
  else { await measure(engine, arg('--corpus') ?? 'eval/ratify-corpus.json'); }
  engine.quit();
}
main().then(() => process.exit(0)).catch(e => { console.error(e); process.exit(2); });
