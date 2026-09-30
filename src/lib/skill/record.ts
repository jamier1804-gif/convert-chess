// Client helper: record ONE skill attempt to the authoritative log.
//
// Fire-and-forget and safe to call from any game: it no-ops when the visitor
// is signed out (no bearer token) and never throws into game logic.
//
// SECURITY: for table-backed modes we send only the position id and the
// player's RAW answer — the server looks up ground truth and derives
// correctness / difficulty / category. The client-graded pool mode (countdown)
// additionally sends `difficulty` and `category` from its static pool entry,
// since there is no server row to read them from.

import { browser } from '$app/environment';
import type { GameKey } from '$lib/data/skills';
import type { EndgameCategory } from '$lib/endgame/categories';
import type { EndgameConcept } from '$lib/endgame/concepts';
import { recordLocalDiagnosticAttempt } from './diagnostics';
import { recordReviewOutcome } from '$lib/training/spacedRepetition';

export interface SkillAttemptInput {
  gameKey: GameKey;
  /** Numeric primary key of the position in its drill table (dedupe key). */
  contentId: string | number;
  /** The player's raw answer, graded server-side:
   *   safe-or-blunder   → boolean (guessed safe?)
   *   countdown         → boolean (solved cleanly first try? — client-graded) */
  answer: boolean | string;
  /** Client-known correctness, used only for the guest/local diagnosis. */
  correct?: boolean;
  /** Known puzzle difficulty (Lichess rating). Only used by client-graded
   *  games like Countdown, where the server can't derive it from a drill row. */
  difficulty?: number | null;
  /** Endgame category of the position. Only sent by client-graded modes;
   *  table-backed modes get it from the drill row. */
  category?: EndgameCategory | null;
  /** Specific course technique represented by this position, when known. */
  concept?: EndgameConcept | null;
  responseMs?: number | null;
  /** Review packs update their cadence once at pack completion, not once per drill. */
  updateReviewSchedule?: boolean;
}

export async function recordSkillAttempt(input: SkillAttemptInput): Promise<void> {
  if (!browser) return;
  const { updateReviewSchedule = true, ...payload } = input;
  const correct = input.correct ?? (typeof input.answer === 'boolean' ? input.answer : undefined);
  recordLocalDiagnosticAttempt({
    gameKey: input.gameKey,
    contentId: input.contentId,
    category: input.category,
    concept: input.concept,
    correct,
  });
  if (updateReviewSchedule && input.concept && typeof correct === 'boolean') {
    recordReviewOutcome(input.concept, correct);
  }
  try {
    const { supabase } = await import('$lib/supabase');
    const { data } = await supabase.auth.getSession();
    const token = data.session?.access_token;
    if (!token) return; // signed out — localStorage stats still track arcade progress

    await fetch('/api/skill-attempts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify(payload),
      keepalive: true,
    });
  } catch {
    // Never let progress logging break a game.
  }
}
