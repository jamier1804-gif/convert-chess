/**
 * scripts/courses/coachText.mjs
 *
 * Stage 6: turn verified fact objects into short coach speech-bubble text
 * for Learn mode. The model sees ONLY the fact object for one step — never
 * the raw FEN's evaluation, never asked to judge a position itself — so it
 * has nothing to hallucinate a verdict from. It names the plan step and
 * ends with a move prompt.
 *
 * Not every step gets text — only "key moments" (see selectKeyMoments):
 * the ones where a checkpoint is reached, the opening move, an alternative
 * worth warning about, or the final promoting move.
 */

import Anthropic from '@anthropic-ai/sdk';
import { readFileSync } from 'node:fs';

const CHECKPOINT_LABEL = {
  'cut-off-king': 'Cut off the king',
  'king-out': 'King out',
  'build-bridge': 'Build the bridge',
};

function loadApiKey() {
  if (process.env.ANTHROPIC_API_KEY) return process.env.ANTHROPIC_API_KEY;
  try {
    for (const line of readFileSync('.env', 'utf8').split('\n')) {
      const m = line.match(/^\s*ANTHROPIC_API_KEY\s*=\s*(.+)\s*$/);
      if (m) return m[1].trim().replace(/^["']|["']$/g, '');
    }
  } catch { /* no .env */ }
  throw new Error('ANTHROPIC_API_KEY not found in env or .env');
}

/** Which steps get coach text: checkpoint-achieving moves, the opening
 * move, the promoting move, and any step whose alternatives include a
 * trap worth flagging ("throws the win away" / "only draws"). */
export function selectKeyMoments(facts) {
  const isTrap = (f) => f.alternatives.some((a) => a.verdict === 'throws the win away' || a.verdict === 'only draws');
  const last = facts[facts.length - 1];
  return facts.filter((f) =>
    f.ply === 1 ||
    f.checkpointId ||
    f === last ||
    (f.mover === 'white' && isTrap(f)),
  );
}

const SYSTEM_PROMPT = `You are the ConvertChess endgame coach, writing short speech-bubble
lines for a chess Learn-mode endgame lesson. Voice: friendly,
a little playful, plain short sentences — you're coaching a person, not
writing a textbook. Never mention "the engine", "the tablebase", "facts",
"checkpoints", or any of this system's internal machinery — just talk
chess, the way a strong club player would explain it to a friend over the
board.

You will be given ONE fact object describing a single move in the line:
the position before, the move played, which part of the technique it
serves (if any), and a short list of alternative moves with their verdicts
(these verdicts are ALREADY DECIDED — never re-judge them, never invent a
verdict of your own for a move not listed). Do not state any evaluation,
result, or "only move" claim that isn't directly given to you in the fact
object or its alternatives list.

The "Verified move facts" section is the complete set of concrete tactical
claims you may make. Never infer a pin, skewer, fork, block, capture, forced
king move, promotion, or check directly from the FEN. Name one of those
ideas only when it is explicitly present in that section. In particular,
"king-move" means the king answered a check by moving; it does NOT mean a
different piece blocked the check.

Write one short sentence, then the move prompt. Exception: on ply 1, use two
concise sentences so the player understands the situation and the plan before moving:
- Name the plan step being served, if any, in plain language (e.g. "Now
  we cut the king off" rather than the internal id "cut-off-king").
- Briefly say what the move does and why, in words a club player would use
  (not centipawns or engine jargon). Keep this sentence under 18 words.
- If a listed alternative is a trap, you may mention it briefly ONLY using
  the verdict given.
- ALWAYS end with a short, direct prompt telling the player which move to
  play, in the form "Play <SAN>." using the exact SAN given.

Output ONLY the coach text. No preamble, no markdown, no quotes around it.`;

function factPrompt(fact) {
  const lines = [];
  lines.push(`Ply: ${fact.ply}`);
  lines.push(`Mover: ${fact.mover}`);
  lines.push(`Position before (FEN): ${fact.fenBefore}`);
  lines.push(`Move played: ${fact.san} (${fact.uci})`);
  lines.push(`Position after (FEN): ${fact.fenAfter}`);
  lines.push(`Plan step served: ${fact.checkpointId ? CHECKPOINT_LABEL[fact.checkpointId] : 'none'}`);
  lines.push('Verified move facts (the only tactical claims you may state):');
  lines.push(`  - ${fact.move.piece} moves ${fact.move.from} to ${fact.move.to}`);
  lines.push(`  - gives check: ${fact.move.givesCheck}`);
  lines.push(`  - gives checkmate: ${fact.move.givesCheckmate}`);
  lines.push(`  - captures: ${fact.move.isCapture ? `${fact.move.capturedPiece} on ${fact.move.to}` : 'nothing'}`);
  lines.push(`  - promotes: ${fact.move.isPromotion ? fact.move.promotedTo : 'no'}`);
  if (fact.move.tactic) {
    lines.push(`  - verified tactic: ${fact.move.tactic.type}; king on ${fact.move.tactic.kingSquare}; ${fact.move.tactic.rearPiece} behind it on ${fact.move.tactic.rearPieceSquare}`);
  } else {
    lines.push('  - verified tactic: none');
  }
  if (fact.lineReply) {
    lines.push(`  - recorded reply: ${fact.lineReply.san}; response type: ${fact.lineReply.responseKind ?? 'ordinary move'}`);
  }
  if (fact.lineFollowup) {
    lines.push(`  - recorded same-side follow-up: ${fact.lineFollowup.san}; captures: ${fact.lineFollowup.isCapture ? `${fact.lineFollowup.capturedPiece} on ${fact.lineFollowup.captureSquare}` : 'nothing'}`);
  }
  if (fact.previousSequence) {
    lines.push(`  - previous same-side move: ${fact.previousSequence.moveSan}; verified tactic: ${fact.previousSequence.tactic?.type ?? 'none'}; opponent replied ${fact.previousSequence.replySan} by ${fact.previousSequence.replyKind ?? 'ordinary move'}`);
  }
  if (fact.defenderReasoning) lines.push(`Why this defense: ${fact.defenderReasoning}`);
  if (fact.alternatives.length) {
    lines.push('Alternatives considered (verdict already decided, do not re-judge):');
    for (const a of fact.alternatives) lines.push(`  - ${a.san}: ${a.verdict}`);
  }
  return lines.join('\n');
}

/**
 * Generates coach text for each key-moment fact. Returns a Map from ply to
 * generated text. A failed generation (API error) is simply omitted — the
 * verify stage never sees text that wasn't produced, and the output stage
 * ships that step without a speech bubble rather than with a guess.
 */
export async function generateCoachText(keyMoments, { model = 'claude-sonnet-4-6', log = () => {} } = {}) {
  const client = new Anthropic({ apiKey: loadApiKey() });
  const out = new Map();
  for (const fact of keyMoments) {
    try {
      const message = await client.messages.create({
        model,
        max_tokens: 100,
        system: SYSTEM_PROMPT,
        messages: [{ role: 'user', content: factPrompt(fact) }],
      });
      const block = message.content.find((b) => b.type === 'text');
      const text = (block?.text ?? '').trim();
      if (text) {
        out.set(fact.ply, text);
        log(`  ply ${fact.ply}: ${text.replace(/\n+/g, ' ')}`);
      } else {
        log(`  ply ${fact.ply}: (empty response, skipping)`);
      }
    } catch (e) {
      log(`  ply ${fact.ply}: generation failed — ${e.message}`);
    }
  }
  return out;
}
