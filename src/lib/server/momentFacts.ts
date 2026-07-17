// Persists the Layer A/B diagnosis taxonomy (chess-coach /coach/diagnose-move)
// onto a diagnosis_moments row. Computed once, on demand, the first time a
// moment is opened — see /api/diagnosis/moment-facts and /api/diagnosis/explain
// — never during the bulk lite-scan (that stays cheap; see liteScan.ts).
//
// extractMomentFacts() reads the shape chess-coach's AnalysisReport.to_dict()
// produces (validated_cause / thinking_error / severity). The final severity
// score multiplies chess-coach's three 0-1 components by the lite-scan's own
// WDL-swing (win_change_pct, already stored on the moment) — chess-coach has
// no eval timeline of its own, so it can't compute that term.

import { createClient } from '@supabase/supabase-js';
import { PUBLIC_SUPABASE_URL } from '$env/static/public';
import { SUPABASE_SERVICE_ROLE_KEY } from '$env/static/private';

const supabase = createClient(PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false }
});

export interface MomentFacts {
  board_event: string | null;
  board_event_summary: string | null;
  thinking_error: string | null;
  thinking_error_summary: string | null;
  diagnosis_confidence: number | null;
  severity: number | null;
  severity_components: Record<string, number> | null;
  evidence: string[];
  verified_refutation: string[];
}

export function extractMomentFacts(
  analysisReport: Record<string, any> | null | undefined,
  winChangePct: number
): MomentFacts {
  const cause = analysisReport?.validated_cause ?? null;
  const thinking = analysisReport?.thinking_error ?? null;
  const components: Record<string, number> | null = analysisReport?.severity ?? null;

  const wdlSwing = Math.max(0, Math.min(1, winChangePct / 100));
  const severity = components
    ? wdlSwing *
      (components.tactical_clarity ?? 0.5) *
      (components.trainability ?? 0.5) *
      (components.position_relevance ?? 0.5)
    : null;

  return {
    board_event: cause?.type ?? null,
    board_event_summary: cause?.summary ?? null,
    thinking_error: thinking?.type ?? null,
    thinking_error_summary: thinking?.summary ?? null,
    diagnosis_confidence: thinking?.confidence ?? null,
    severity,
    severity_components: components,
    evidence: thinking?.evidence ?? [],
    verified_refutation: analysisReport?.played_refutation ?? []
  };
}

export async function persistMomentFacts(momentId: string, facts: MomentFacts): Promise<void> {
  const { error } = await supabase
    .from('diagnosis_moments')
    .update({ ...facts, facts_computed_at: new Date().toISOString() })
    .eq('id', momentId);
  if (error) throw new Error(`moment facts persist: ${error.message}`);
}
