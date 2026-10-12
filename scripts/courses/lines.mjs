/**
 * scripts/courses/lines.mjs
 *
 * Line-planning stage: searches a space of candidate Lucena-family starting
 * positions (varying pawn file, how many files the defending king is cut
 * off by, which side it's cut off toward, and — most importantly — where
 * the defending rook starts, which determines whether it ends up checking
 * from behind the pawn or from the side) and keeps only the candidates
 * that are BOTH:
 *
 *   1. Tablebase-verified — every candidate's true result (win/draw/loss)
 *      comes from a real lookup, never assumed. A candidate that doesn't
 *      resolve to a clean, non-trivial result is rejected.
 *   2. Genuinely distinct — a short tablebase-driven probe (the same
 *      attacker/defender move-selection logic the full generator uses,
 *      just truncated) is run for each win candidate, and a signature is
 *      computed from which checkpoints already hold at the start, the
 *      order/timing they're achieved in, and which direction (file vs
 *      rank) the defender's checks come from. A candidate whose signature
 *      matches an already-accepted line is rejected as "just a variant" —
 *      exactly what file-shift/mirror/nudge variants already cover.
 *
 * This stage does NOT generate full main lines, coach text, or practice
 * variants for the accepted candidates — that's deliberately deferred
 * (scripts/courses/generate-lucena.mjs does that per-line, one at a time,
 * once the proposed list here has been reviewed by a human).
 *
 * Output: a JSON manifest of accepted line proposals
 * (scripts/courses/reports/lucena-lines-proposal.json) and a markdown
 * review report (scripts/courses/reports/lucena-lines-review.md) listing
 * every accepted line (why it's distinct) and every rejected candidate
 * (why it was rejected).
 */

import { Chess } from 'chess.js';
import { writeFileSync, mkdirSync, readFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { tablebase, saveTbCache, tbStats } from './lib/tablebase.mjs';
import { makeRanker } from './lib/stockfish.mjs';
import { CHECKPOINTS, evaluateCheckpoints } from './lib/checkpoints.mjs';
import { buildMainLine } from './mainline.mjs';

const FILES = 'abcdefgh';
const PROBE_PLIES = 10; // 5 White decisions + up to 5 Black replies — enough to see the opening technique, cheap enough to try many candidates

function log(...a) { process.stderr.write(a.join(' ') + '\n'); }

// ── FEN construction ────────────────────────────────────────────────────

function buildFen({ pawnFile, bkFile, bkRank, wrSq, brSq }) {
  const pawnSq = FILES[pawnFile] + '7';
  const wkSq = FILES[pawnFile] + '8';
  const bkSq = FILES[bkFile] + bkRank;
  const squares = new Set([pawnSq, wkSq, bkSq, wrSq, brSq]);
  if (squares.size !== 5) return null; // collision

  const grid = Object.create(null);
  grid[pawnSq] = 'P';
  grid[wkSq] = 'K';
  grid[bkSq] = 'k';
  grid[wrSq] = 'R';
  grid[brSq] = 'r';

  const rows = [];
  for (let r = 8; r >= 1; r--) {
    let row = '';
    let empty = 0;
    for (let f = 0; f < 8; f++) {
      const sq = FILES[f] + r;
      const p = grid[sq];
      if (p) { if (empty) { row += empty; empty = 0; } row += p; } else empty++;
    }
    if (empty) row += empty;
    rows.push(row);
  }
  return `${rows.join('/')} w - - 0 1`;
}

// ── Candidate search space ──────────────────────────────────────────────
// pawnFile: 0=a .. 7=h, center files tried first (more likely to yield a
// clean, well-defined win with room to maneuver).
const PAWN_FILES = [3, 4, 2, 5, 1, 6, 0, 7]; // d, e, c, f, b, g, a, h
const GAPS = [2, 3, 4];
const DIRS = [1, -1];

// Rook starting-square styles — the main lever for "different defensive
// try". Each returns a square string or null if it collides/doesn't apply
// for this pawn file.
function rookStyles(pawnFile, bkFile, bkRank) {
  const styles = [];
  const clamp = (f) => Math.max(0, Math.min(7, f));
  // Behind the pawn, along its file — the baseline "checks from behind" shape.
  styles.push({ id: 'behind-file', sq: FILES[pawnFile] + '2' });
  // Off to one side at a low rank, away from the pawn's file entirely —
  // has no choice but to check along a rank once the king comes out.
  for (const side of [-1, 1]) {
    const f = clamp(pawnFile + side * 3);
    if (f !== pawnFile) styles.push({ id: `side-rank-${side > 0 ? 'k' : 'q'}`, sq: FILES[f] + '3' });
  }
  // On the same rank as the defending king, one file removed — checks are
  // available along that rank as soon as the attacking king approaches it.
  for (const side of [-1, 1]) {
    const f = clamp(bkFile + side);
    if (f !== bkFile && f !== pawnFile) styles.push({ id: `beside-king-${side > 0 ? 'k' : 'q'}`, sq: FILES[f] + bkRank });
  }
  // Far corner — the most passive placement, needs several moves to get
  // into the game at all.
  styles.push({ id: 'far-corner', sq: (pawnFile < 4 ? 'h' : 'a') + '1' });
  return styles;
}

function* candidates() {
  for (const pawnFile of PAWN_FILES) {
    for (const gap of GAPS) {
      for (const dir of DIRS) {
        const bkFile = pawnFile + dir * gap;
        if (bkFile < 0 || bkFile > 7) continue;
        const bkRank = 7;
        for (const wrFileGuess of [0, 7]) { // white rook starts on the back rank, either corner
          if (wrFileGuess === pawnFile) continue;
          const wrSq = FILES[wrFileGuess] + '1';
          for (const style of rookStyles(pawnFile, bkFile, bkRank)) {
            if (style.sq === wrSq) continue;
            const fen = buildFen({ pawnFile, bkFile, bkRank, wrSq, brSq: style.sq });
            if (fen) yield { fen, pawnFile, gap, dir, rookStyle: style.id, wrSq, brSq: style.sq };
          }
        }
      }
    }
  }
}

// ── Signature + distinctness ────────────────────────────────────────────

/** Classifies one defender check (a black rook move landing in check) as
 * 'file' (rook shares a file with the white king) or 'rank' (shares a
 * rank), or null if it's not actually a check. */
function classifyCheck(step, pawnFile) {
  if (!step.san.includes('+')) return null;
  const chess = new Chess(step.fenAfter);
  const board = chess.board();
  let wk = null;
  for (let r = 0; r < 8; r++) for (let f = 0; f < 8; f++) {
    const sq = board[r][f];
    if (sq && sq.color === 'w' && sq.type === 'k') wk = { f, r: 7 - r };
  }
  if (!wk) return null;
  const toFile = step.uci ? FILES.indexOf(step.uci.slice(2, 3)) : null;
  const toRank = step.uci ? +step.uci[3] - 1 : null;
  if (toFile === wk.f) return 'file';
  if (toRank === wk.r) return 'rank';
  return 'discovered-or-other';
}

/** Builds a comparable signature from a short probe's steps. */
function buildSignature(startFen, pawnFile, steps) {
  const startCps = evaluateCheckpoints(startFen, pawnFile);
  const preAchieved = CHECKPOINTS.filter((cp) => startCps[cp.id]).map((cp) => cp.id);

  const checkpointOrder = [];
  for (const s of steps) {
    if (s.checkpointId && !checkpointOrder.includes(s.checkpointId)) checkpointOrder.push(s.checkpointId);
  }
  const firstWhiteMoveIsKing = steps.find((s) => s.mover === 'white')?.san.startsWith('K') ?? false;

  const checkDirections = [];
  for (const s of steps) {
    if (s.mover !== 'black') continue;
    const dir = classifyCheck(s, pawnFile);
    if (dir) checkDirections.push(dir);
  }

  return {
    preAchieved,
    checkpointOrder,
    firstWhiteMoveIsKing,
    checkDirections,
    // A compact string for quick equality/near-equality comparisons.
    key: `${preAchieved.join(',')}|${checkpointOrder.join(',')}|${firstWhiteMoveIsKing}|${checkDirections.slice(0, 4).join(',')}`,
  };
}

function signaturesMatch(a, b) {
  return a.key === b.key;
}

// ── Exact geometric mirror check ────────────────────────────────────────
// Stockfish's tie-break among equally-good tablebase moves isn't
// guaranteed to be mirror-symmetric, so two positions that are exact
// horizontal mirrors of each other can end up with slightly different
// probe signatures and both slip past signaturesMatch(). File-mirroring
// is a Practice VARIANT, not a distinct line (see variants.mjs's own
// mirror-files transform) — so this is checked directly on the FEN,
// before spending any tablebase/probe work, catching every mirror pair
// with certainty rather than hoping the probe-based signature notices.
function placementOf(fen) { return fen.split(' ')[0]; }

function mirrorPlacement(fen) {
  const rows = placementOf(fen).split('/');
  return rows
    .map((row) => {
      const cells = [];
      for (const ch of row) {
        if (/\d/.test(ch)) { for (let i = 0; i < +ch; i++) cells.push(''); }
        else cells.push(ch);
      }
      cells.reverse();
      let out = '';
      let empty = 0;
      for (const c of cells) {
        if (c === '') { empty++; continue; }
        if (empty) { out += empty; empty = 0; }
        out += c;
      }
      if (empty) out += empty;
      return out;
    })
    .join('/');
}

// ── Main search ──────────────────────────────────────────────────────────

const MAX_ACCEPTED = 20; // upper bound so a broad search space can't run away; real count will likely land well under this
const MAX_CANDIDATES_TRIED = 400;

async function main(baselineFens = []) {
  const ranker = makeRanker('/opt/homebrew/bin/stockfish', { multiPv: 16, depth: 12 });
  await ranker.ready;
  log('Stockfish ranker ready.');

  const accepted = []; // { id, name, startFen, pawnFile, expectedResult, tb, signature, params }
  const rejected = []; // { params, reason }
  const seenPlacements = new Set(); // original AND mirrored placement of every accepted/baseline FEN
  for (const fen of baselineFens) {
    seenPlacements.add(placementOf(fen));
    seenPlacements.add(mirrorPlacement(fen));
  }
  let tried = 0;

  for (const cand of candidates()) {
    if (accepted.length >= MAX_ACCEPTED || tried >= MAX_CANDIDATES_TRIED) break;
    tried++;

    let chess;
    try { chess = new Chess(cand.fen); } catch { rejected.push({ params: cand, reason: 'illegal FEN' }); continue; }
    if (chess.isCheckmate() || chess.isStalemate() || chess.inCheck()) {
      rejected.push({ params: cand, reason: 'terminal or check at the start' });
      continue;
    }

    const placement = placementOf(cand.fen);
    if (seenPlacements.has(placement)) {
      rejected.push({ params: cand, reason: 'exact mirror (or duplicate) of an already-accepted line — that\'s a Practice variant, not a new line' });
      continue;
    }

    const tb = await tablebase(cand.fen);
    if (!tb) { rejected.push({ params: cand, reason: 'tablebase lookup failed' }); continue; }

    if (tb.category !== 'win' && tb.category !== 'draw') {
      rejected.push({ params: cand, reason: `not a clean result for White (category=${tb.category})` });
      continue;
    }
    if (tb.category === 'win' && tb.dtz != null && Math.abs(tb.dtz) < 4) {
      rejected.push({ params: cand, reason: `too trivial (dtz=${tb.dtz})` });
      continue;
    }

    let signature = null;
    if (tb.category === 'win') {
      let probe;
      try {
        probe = await buildMainLine(cand.fen, cand.pawnFile, ranker, () => {}, PROBE_PLIES);
      } catch (e) {
        rejected.push({ params: cand, reason: `probe failed: ${e.message}` });
        continue;
      }
      signature = buildSignature(cand.fen, cand.pawnFile, probe.steps);
    } else {
      // A draw result is automatically maximally distinct from every win
      // line by expected result alone — no move-sequence probe needed.
      signature = { key: `draw|${cand.pawnFile}`, preAchieved: [], checkpointOrder: [], checkDirections: [], drawResult: true };
    }

    const dup = accepted.find((a) => signaturesMatch(a.signature, signature));
    if (dup) {
      rejected.push({ params: cand, reason: `duplicate of "${dup.name}" (same signature: ${signature.key})` });
      continue;
    }

    const name = describeCandidate(cand, tb, signature);
    accepted.push({
      id: `line-${accepted.length + 2}`, // +2 since "checks-from-behind" is line 1, already shipped
      name,
      startFen: cand.fen,
      pawnFile: cand.pawnFile,
      expectedResult: tb.category === 'draw' ? 'draw' : 'win',
      tb: { category: tb.category, dtz: tb.dtz },
      signature,
      params: cand,
    });
    seenPlacements.add(placement);
    seenPlacements.add(mirrorPlacement(cand.fen));
    log(`  ACCEPT [${accepted.length}] ${name} — ${cand.fen} (${tb.category}, dtz=${tb.dtz})`);
  }

  ranker.quit();
  saveTbCache();
  log(`\nTried ${tried} candidates. Accepted ${accepted.length}. Tablebase: ${JSON.stringify(tbStats())}`);

  writeManifest(accepted);
  writeReport(accepted, rejected, tried);
  log('\nWrote scripts/courses/reports/lucena-lines-proposal.json and lucena-lines-review.md');
}

function describeCandidate(cand, tb, sig) {
  const fileLetter = FILES[cand.pawnFile];
  const rookDesc = {
    'behind-file': 'checks from behind, along the pawn\'s file',
    'side-rank-k': 'checks from the side (rook toward the kingside), along a rank',
    'side-rank-q': 'checks from the side (rook toward the queenside), along a rank',
    'beside-king-k': 'checks from beside its own king (rook toward the kingside)',
    'beside-king-q': 'checks from beside its own king (rook toward the queenside)',
    'far-corner': 'starts passively, in a far corner',
  }[cand.rookStyle] ?? cand.rookStyle;

  if (tb.category === 'draw') {
    return `${fileLetter}-file pawn — does not win (${['a', 'h'].includes(fileLetter) ? 'rook-pawn exception' : 'drawn result'})`;
  }
  const cutoffSide = cand.dir > 0 ? 'kingside' : 'queenside';
  const preTag = sig.preAchieved.length ? ` [starts with ${sig.preAchieved.join(', ')} already true]` : '';
  return `${fileLetter}-file pawn, king cut off ${cand.gap} files toward the ${cutoffSide}, defender ${rookDesc}${preTag}`;
}

function writeManifest(accepted) {
  const path = 'scripts/courses/reports/lucena-lines-proposal.json';
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, JSON.stringify(accepted.map((a) => ({
    id: a.id, name: a.name, startFen: a.startFen, pawnFile: a.pawnFile,
    expectedResult: a.expectedResult, tablebase: a.tb, signature: a.signature.key,
  })), null, 2));
}

function writeReport(accepted, rejected, tried) {
  const lines = [];
  lines.push('# Lucena course — proposed line list');
  lines.push('');
  lines.push(`Generated ${new Date().toISOString()}. Searched ${tried} candidate positions.`);
  lines.push('');
  lines.push('**This is a proposal only — no main lines, coach text, or variants have been generated');
  lines.push('for any of these yet.** Line 1 ("Checks From Behind") already exists and is not re-listed here.');
  lines.push('');
  lines.push('## Proposed lines');
  lines.push('');
  lines.push('| # | Name | Start FEN | Result | DTZ | Pre-achieved | Checkpoint order (first 10 plies) | Check directions seen |');
  lines.push('|---|---|---|---|---|---|---|---|');
  for (const a of accepted) {
    lines.push(
      `| ${a.id} | ${a.name} | \`${a.startFen}\` | ${a.tb.category} | ${a.tb.dtz ?? '—'} | ` +
      `${a.signature.preAchieved.join(', ') || '—'} | ${a.signature.checkpointOrder.join(' → ') || '—'} | ` +
      `${a.signature.checkDirections.join(', ') || '—'} |`,
    );
  }
  lines.push('');
  lines.push('## Rejected candidates');
  lines.push('');
  const grouped = {};
  for (const r of rejected) {
    const key = r.reason.replace(/"[^"]+"/g, '"..."'); // collapse per-line dup messages for grouping
    grouped[key] = (grouped[key] ?? 0) + 1;
  }
  lines.push('| Reason | Count |');
  lines.push('|---|---|');
  for (const [reason, count] of Object.entries(grouped).sort((a, b) => b[1] - a[1])) {
    lines.push(`| ${reason} | ${count} |`);
  }
  lines.push('');
  lines.push('Full per-candidate rejection list:');
  lines.push('');
  for (const r of rejected) {
    lines.push(`- \`${r.params.fen}\` (pawn ${FILES[r.params.pawnFile]}, gap ${r.params.gap}, rook ${r.params.rookStyle}) — ${r.reason}`);
  }
  lines.push('');

  const path = 'scripts/courses/reports/lucena-lines-review.md';
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, lines.join('\n'));
}

function loadBaselineFens() {
  try {
    const course = JSON.parse(readFileSync('content/courses/lucena-position.json', 'utf-8'));
    return course.lines.map((l) => l.startFen);
  } catch {
    return [];
  }
}

main(loadBaselineFens()).catch((e) => {
  log('FATAL', e && e.stack ? e.stack : String(e));
  process.exit(1);
});
