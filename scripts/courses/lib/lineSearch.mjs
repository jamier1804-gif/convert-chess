/**
 * scripts/courses/lib/lineSearch.mjs
 *
 * Generic (non-Lucena) line-planning search: the same idea as
 * scripts/courses/lines.mjs (search a parameterized space of candidate
 * starting positions, keep only the ones that are tablebase-verified AND
 * genuinely distinct from every already-accepted candidate), generalized
 * to work for any checkpoint-free technique — Philidor, Vancura,
 * Short-Side Defense, Rook Behind the Passed Pawn, Cutting Off the King —
 * instead of being hardwired to Lucena's cut-off/king-out/build-bridge
 * vocabulary.
 *
 * Distinctness here can't lean on checkpoint ids (those don't exist
 * outside Lucena), so it's judged from a short tablebase-driven probe
 * instead: which piece each side's first couple of moves are, which
 * direction (file/rank) any checks come from, and whether an early
 * capture happens. Two candidates that probe out to the same signature
 * are the same underlying idea wearing different coordinates — exactly
 * what file-shift/mirror/nudge Practice variants already cover.
 */

import { Chess } from 'chess.js';
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { tablebase, saveTbCache, tbStats } from './tablebase.mjs';
import { buildGenericLine, buildDrawLine } from '../mainline.mjs';

const FILES = 'abcdefgh';

export function placementOf(fen) {
  return fen.split(' ')[0];
}

export function mirrorPlacement(fen) {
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

/** Classifies one check (any mover) as 'file' or 'rank' relative to the
 * king now in check, or null if the step isn't a check. Color-agnostic —
 * unlike Lucena's search this doesn't assume White is the attacker. */
function classifyCheck(step) {
  if (!step.san.includes('+') && !step.san.includes('#')) return null;
  const chess = new Chess(step.fenAfter);
  const inCheckColor = chess.turn(); // side to move now is the side in check
  const board = chess.board();
  let kingSq = null;
  for (let r = 0; r < 8; r++) {
    for (let f = 0; f < 8; f++) {
      const sq = board[r][f];
      if (sq && sq.type === 'k' && sq.color === inCheckColor) kingSq = { f, r: 7 - r };
    }
  }
  if (!kingSq || !step.uci) return null;
  const toFile = FILES.indexOf(step.uci.slice(2, 3));
  const toRank = +step.uci[3] - 1;
  if (toFile === kingSq.f) return 'file';
  if (toRank === kingSq.r) return 'rank';
  return 'other';
}

function buildSignature(steps) {
  const firstMoveTypes = steps.slice(0, 4).map((s) => {
    const piece = s.san.replace(/[+#]/g, '').match(/^[KQRBN]/);
    return piece ? piece[0] : 'P'; // pawn moves have no letter prefix
  });
  const checkDirs = [];
  for (const s of steps) {
    const d = classifyCheck(s);
    if (d) checkDirs.push(d);
  }
  const hasEarlyCapture = steps.slice(0, 4).some((s) => s.san.includes('x'));
  return {
    firstMoveTypes,
    checkDirs,
    hasEarlyCapture,
    key: `${firstMoveTypes.join(',')}|${checkDirs.slice(0, 4).join(',')}|cap:${hasEarlyCapture}`,
  };
}

function signaturesMatch(a, b) {
  return a.key === b.key;
}

/**
 * candidates: generator/iterable yielding { fen, meta } — meta is opaque,
 *   carried through to the accepted/rejected records and `describeCandidate`.
 * expectedResult: 'win' | 'draw' — the target result for White (the
 *   convention side) that every candidate must verify against.
 * describeCandidate(meta, tb, signature) => human-readable name string.
 */
export async function searchLines({
  candidates,
  expectedResult,
  ranker,
  probePlies = 12,
  maxAccepted = 20,
  maxCandidatesTried = 300,
  baselineFens = [],
  minDtzForWin = 3,
  describeCandidate,
  courseTitle = 'course',
  reportSlug = 'course',
  log = (...a) => process.stderr.write(a.join(' ') + '\n'),
}) {
  const accepted = [];
  const rejected = [];
  const seenPlacements = new Set();
  for (const fen of baselineFens) {
    seenPlacements.add(placementOf(fen));
    seenPlacements.add(mirrorPlacement(fen));
  }
  let tried = 0;

  for (const cand of candidates) {
    if (accepted.length >= maxAccepted || tried >= maxCandidatesTried) break;
    tried++;

    let chess;
    try { chess = new Chess(cand.fen); } catch { rejected.push({ meta: cand.meta, fen: cand.fen, reason: 'illegal FEN' }); continue; }
    if (chess.isCheckmate() || chess.isStalemate() || chess.inCheck()) {
      rejected.push({ meta: cand.meta, fen: cand.fen, reason: 'terminal or check at the start' });
      continue;
    }

    const placement = placementOf(cand.fen);
    if (seenPlacements.has(placement)) {
      rejected.push({ meta: cand.meta, fen: cand.fen, reason: 'exact mirror (or duplicate) of an already-accepted line — that\'s a Practice variant, not a new line' });
      continue;
    }

    const tb = await tablebase(cand.fen);
    if (!tb) { rejected.push({ meta: cand.meta, fen: cand.fen, reason: 'tablebase lookup failed' }); continue; }

    if (tb.category !== expectedResult) {
      rejected.push({ meta: cand.meta, fen: cand.fen, reason: `not a ${expectedResult} for White (category=${tb.category})` });
      continue;
    }
    if (expectedResult === 'win' && tb.dtz != null && Math.abs(tb.dtz) < minDtzForWin) {
      rejected.push({ meta: cand.meta, fen: cand.fen, reason: `too trivial (dtz=${tb.dtz})` });
      continue;
    }

    let probe;
    try {
      probe = expectedResult === 'draw'
        ? await buildDrawLine(cand.fen, ranker, () => {}, probePlies)
        : await buildGenericLine(cand.fen, 'win', ranker, () => {}, probePlies);
    } catch (e) {
      rejected.push({ meta: cand.meta, fen: cand.fen, reason: `probe failed: ${e.message}` });
      continue;
    }
    if (probe.steps.length < 2) {
      rejected.push({ meta: cand.meta, fen: cand.fen, reason: 'probe produced too few moves to judge distinctness' });
      continue;
    }

    const signature = buildSignature(probe.steps);
    const dup = accepted.find((a) => signaturesMatch(a.signature, signature));
    if (dup) {
      rejected.push({ meta: cand.meta, fen: cand.fen, reason: `duplicate of "${dup.name}" (same signature: ${signature.key})` });
      continue;
    }

    const name = describeCandidate(cand.meta, tb, signature);
    accepted.push({
      name,
      startFen: cand.fen,
      meta: cand.meta,
      expectedResult,
      tb: { category: tb.category, dtz: tb.dtz },
      signature,
    });
    seenPlacements.add(placement);
    seenPlacements.add(mirrorPlacement(cand.fen));
    log(`  ACCEPT [${accepted.length}] ${name} — ${cand.fen} (${tb.category}, dtz=${tb.dtz})`);
  }

  saveTbCache();
  log(`\nTried ${tried} candidates. Accepted ${accepted.length}. Tablebase: ${JSON.stringify(tbStats())}`);

  writeReport({ accepted, rejected, tried, courseTitle, reportSlug });
  return { accepted, rejected, tried };
}

function writeReport({ accepted, rejected, tried, courseTitle, reportSlug }) {
  const lines = [];
  lines.push(`# ${courseTitle} — proposed line list`);
  lines.push('');
  lines.push(`Generated ${new Date().toISOString()}. Searched ${tried} candidate positions.`);
  lines.push('');
  lines.push('## Accepted candidates');
  lines.push('');
  lines.push('| # | Name | Start FEN | Result | DTZ | First moves | Check directions |');
  lines.push('|---|---|---|---|---|---|---|');
  accepted.forEach((a, i) => {
    lines.push(
      `| ${i + 1} | ${a.name} | \`${a.startFen}\` | ${a.tb.category} | ${a.tb.dtz ?? '—'} | ` +
      `${a.signature.firstMoveTypes.join(',') || '—'} | ${a.signature.checkDirs.join(', ') || '—'} |`,
    );
  });
  lines.push('');
  lines.push('## Rejected candidates');
  lines.push('');
  const grouped = {};
  for (const r of rejected) {
    const key = r.reason.replace(/"[^"]+"/g, '"..."');
    grouped[key] = (grouped[key] ?? 0) + 1;
  }
  lines.push('| Reason | Count |');
  lines.push('|---|---|');
  for (const [reason, count] of Object.entries(grouped).sort((a, b) => b[1] - a[1])) {
    lines.push(`| ${reason} | ${count} |`);
  }
  lines.push('');

  const path = `scripts/courses/reports/${reportSlug}-lines-review.md`;
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, lines.join('\n'));
}
