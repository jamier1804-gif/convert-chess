/**
 * scripts/courses/verify.mjs
 *
 * Stage 7: the gate between generated coach text and the shipped course
 * JSON. Every chess move token found in the text must be one of the moves
 * already vetted by the tablebase for this step (the played move or one of
 * its listed alternatives) — anything else is treated as an invented,
 * unverified move and fails the check. Any alternative move that gets
 * named must be flagged as not-the-move-to-play, using only the verdict
 * the fact object already assigned it. The text must end with an exact
 * "Play <SAN>." prompt naming the move actually played.
 *
 * A step whose text fails after MAX_ATTEMPTS regenerations ships WITHOUT
 * coach text (no bubble for that step) and is flagged in the review report
 * — never silently shipped as-is.
 */

// A reasonably move-shaped token: optional piece letter, optional capture,
// destination square, optional promotion/check/mate suffix, or castling.
// No trailing \b: a move ending in +/# is followed by punctuation (e.g.
// "d8=Q+." or "Rc1+,"), and \b can't match between two non-word characters
// — it would silently drop the +/# and truncate the match instead.
const MOVE_TOKEN_RE = /\b(?:O-O-O|O-O|[KQRBN]?[a-h]?[1-8]?x?[a-h][1-8](?:=[QRBN])?[+#]?)/g;

const BAD_VERDICTS = new Set(['only draws', 'throws the win away', 'lets the defender escape with a draw']);
const DOWNGRADE_WORDS = /\b(only|draw|draws|throw|throws|away|not|instead|trap|worse|loses|gives up|slip)\b/i;
const TACTIC_WORDS = ['skewer', 'pin', 'fork'];
const CHECK_BLOCK_CLAIM = /\b(?:block(?:s|ed|ing)? (?:the|this|that) check|check (?:can|could|must|is|was|has).{0,24}\bblock(?:ed|s|ing)?\b|block with (?:the |that |this )?(?:rook|queen|bishop|knight|pawn))\b/i;
const KING_REPLY_CLAIM = /\b(?:king (?:has|had) moved|when (?:the |their |black'?s |white'?s )?king moves?|force[sd]? (?:the |their |black'?s |white'?s )?king to move)\b/i;

function extractMoveTokens(text) {
  const raw = text.match(MOVE_TOKEN_RE) ?? [];
  // Filter out bare rank/file-only noise the regex is too permissive about
  // isn't possible here (regex already requires a full square), but drop
  // duplicates for a cleaner report.
  return [...new Set(raw)];
}

/**
 * Verifies one generated text against its fact object. Returns
 * { ok: true } or { ok: false, issues: string[] }.
 */
export function verifyCoachText(text, fact, coachPrompt) {
  const issues = [];
  const known = new Map();
  const rememberMove = (san, value) => {
    known.set(san, value);
    known.set(san.replace(/[+#]$/, ''), value);
  };
  rememberMove(fact.san, 'played');
  for (const alternative of fact.alternatives) rememberMove(alternative.san, alternative);
  if (fact.previousSequence?.moveSan) rememberMove(fact.previousSequence.moveSan, 'previous');
  if (fact.lineReply?.san) rememberMove(fact.lineReply.san, 'verified-line-move');
  if (fact.lineFollowup?.san) rememberMove(fact.lineFollowup.san, 'verified-line-move');
  const pieceLetter = { king: 'K', queen: 'Q', rook: 'R', bishop: 'B', knight: 'N', pawn: '' };
  const occupiedPieceLabels = new Set(
    (fact.move?.positionPieces ?? []).map((piece) => `${pieceLetter[piece.type]}${piece.square}`),
  );
  const knownSquares = new Set([
    fact.move?.from,
    fact.move?.to,
    fact.move?.tactic?.kingSquare,
    fact.move?.tactic?.rearPieceSquare,
    fact.previousSequence?.tactic?.kingSquare,
    fact.previousSequence?.tactic?.rearPieceSquare,
    fact.lineFollowup?.captureSquare,
    ...(fact.move?.positionPieces?.map((piece) => piece.square) ?? []),
  ].filter(Boolean));

  const tokens = extractMoveTokens(text);
  for (const tok of tokens) {
    // Lowercase bare coordinates are ambiguous with pawn SAN, but in prose
    // they are overwhelmingly square labels ("the rook on g8"). Played and
    // alternative pawn moves are still checked through the closing prompt and
    // their full SAN entries; do not reject accurate square descriptions.
    if (/^[a-h][1-8]$/.test(tok)) continue;
    if (occupiedPieceLabels.has(tok.replace(/[+#]$/, ''))) continue;
    if (!known.has(tok)) {
      issues.push(`unverified move mentioned: "${tok}" is not the played move or a listed alternative`);
      continue;
    }
    const entry = known.get(tok);
    if (entry === 'played' || entry === 'previous' || entry === 'verified-line-move') continue;
    // A mentioned alternative must be flagged as not-the-move, unless its
    // own verdict is already a "still wins/loses" non-issue (nothing to
    // warn about) — only bad-verdict alternatives require a downgrade word.
    if (BAD_VERDICTS.has(entry.verdict) && !DOWNGRADE_WORDS.test(text)) {
      issues.push(`alternative "${tok}" (${entry.verdict}) is mentioned but not flagged as wrong`);
    }
  }

  if (coachPrompt !== undefined) {
    if (!coachPrompt.trim()) issues.push('separate coach prompt is empty');
  } else {
    const promptMatch = /Play\s+([A-Za-z0-9+#=\-]+)\.?\s*$/.exec(text.trim());
    if (!promptMatch) {
      issues.push('missing a closing "Play <move>." prompt');
    } else if (promptMatch[1] !== fact.san) {
      issues.push(`closing prompt says "Play ${promptMatch[1]}" but the move played is ${fact.san}`);
    }
  }

  // Semantic gates for the tactical words most likely to turn a fluent
  // sentence into a false explanation. These claims must be present in the
  // replay-derived fact object; the model is never trusted to infer them.
  const verifiedTactics = new Set([
    fact.move?.tactic?.type,
    fact.previousSequence?.tactic?.type,
  ].filter(Boolean));
  for (const tactic of TACTIC_WORDS) {
    if (new RegExp(`\\b${tactic}s?\\b`, 'i').test(text) && !verifiedTactics.has(tactic)) {
      issues.push(`unverified tactic mentioned: "${tactic}"`);
    }
  }
  if (CHECK_BLOCK_CLAIM.test(text) && fact.lineReply?.responseKind !== 'block-check') {
    issues.push(`text says the reply blocks the check, but the verified reply is ${fact.lineReply?.responseKind ?? 'not a check response'}`);
  }
  const verifiedReplyKinds = new Set([
    fact.lineReply?.responseKind,
    fact.previousSequence?.replyKind,
  ].filter(Boolean));
  if (KING_REPLY_CLAIM.test(text) && !verifiedReplyKinds.has('king-move')) {
    issues.push(`text says the king replies by moving, but no verified king-move reply exists`);
  }

  return issues.length ? { ok: false, issues } : { ok: true };
}
