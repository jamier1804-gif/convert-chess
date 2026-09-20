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
export function verifyCoachText(text, fact) {
  const issues = [];
  const known = new Map([[fact.san, 'played'], ...fact.alternatives.map((a) => [a.san, a])]);

  const tokens = extractMoveTokens(text);
  for (const tok of tokens) {
    if (!known.has(tok)) {
      issues.push(`unverified move mentioned: "${tok}" is not the played move or a listed alternative`);
      continue;
    }
    const entry = known.get(tok);
    if (entry === 'played') continue;
    // A mentioned alternative must be flagged as not-the-move, unless its
    // own verdict is already a "still wins/loses" non-issue (nothing to
    // warn about) — only bad-verdict alternatives require a downgrade word.
    if (BAD_VERDICTS.has(entry.verdict) && !DOWNGRADE_WORDS.test(text)) {
      issues.push(`alternative "${tok}" (${entry.verdict}) is mentioned but not flagged as wrong`);
    }
  }

  const promptMatch = /Play\s+([A-Za-z0-9+#=\-]+)\.?\s*$/.exec(text.trim());
  if (!promptMatch) {
    issues.push('missing a closing "Play <move>." prompt');
  } else if (promptMatch[1] !== fact.san) {
    issues.push(`closing prompt says "Play ${promptMatch[1]}" but the move played is ${fact.san}`);
  }

  return issues.length ? { ok: false, issues } : { ok: true };
}
