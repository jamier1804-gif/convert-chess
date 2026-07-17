// Groups diagnosed diagnosis_moments into recurring MistakePattern rows —
// "you often move a piece without checking what it was defending" instead of
// a list of individually-labelled blunders. Pure function over already-loaded
// rows (mirrors timeControlAggregation.ts) so it's usable from an endpoint or
// a future batch job without re-deriving the query.
//
// Only moments with facts_computed_at set (board_event/thinking_error already
// diagnosed — see momentFacts.ts) can be grouped; moments a player has never
// opened in a drill simply aren't counted yet.

export interface PatternMomentRow {
  id: string;
  board_event: string | null;
  board_event_summary: string | null;
  thinking_error: string | null;
  thinking_error_summary: string | null;
  diagnosis_confidence: number | null;
  severity: number | null;
  created_at: string;
}

export interface MistakePattern {
  patternId: string;
  boardEvent: string;
  thinkingError: string;
  thinkingErrorSummary: string;
  occurrenceCount: number;
  totalSeverity: number;
  avgSeverity: number;
  avgConfidence: number;
  weightedPatternScore: number;
  exampleMomentIds: string[];
  lastSeenAt: string;
}

const RECENCY_HALF_LIFE_DAYS = 60;

function recencyFactor(lastSeenAt: string, now: number): number {
  const days = Math.max(0, (now - new Date(lastSeenAt).getTime()) / 86_400_000);
  return Math.max(0.1, Math.min(1, Math.exp((-Math.LN2 * days) / RECENCY_HALF_LIFE_DAYS)));
}

// frequency × average severity × diagnosis confidence × recency, per the
// diagnosis-mode product spec's pattern-score formula.
export function aggregatePatterns(rows: PatternMomentRow[], now: number = Date.now()): MistakePattern[] {
  const groups = new Map<string, PatternMomentRow[]>();
  for (const row of rows) {
    if (!row.board_event || !row.thinking_error) continue;
    const key = `${row.board_event}:${row.thinking_error}`;
    const list = groups.get(key);
    if (list) list.push(row);
    else groups.set(key, [row]);
  }

  const patterns: MistakePattern[] = [];
  for (const [patternId, group] of groups) {
    const severities = group.map((r) => r.severity ?? 0);
    const confidences = group.map((r) => r.diagnosis_confidence ?? 0);
    const totalSeverity = severities.reduce((a, b) => a + b, 0);
    const avgSeverity = totalSeverity / group.length;
    const avgConfidence = confidences.reduce((a, b) => a + b, 0) / group.length;
    const lastSeenAt = group.reduce((latest, r) => (r.created_at > latest ? r.created_at : latest), group[0].created_at);
    const examples = [...group]
      .sort((a, b) => (b.severity ?? 0) - (a.severity ?? 0))
      .slice(0, 3)
      .map((r) => r.id);

    patterns.push({
      patternId,
      boardEvent: group[0].board_event!,
      thinkingError: group[0].thinking_error!,
      thinkingErrorSummary: group[0].thinking_error_summary ?? '',
      occurrenceCount: group.length,
      totalSeverity,
      avgSeverity,
      avgConfidence,
      weightedPatternScore: group.length * avgSeverity * avgConfidence * recencyFactor(lastSeenAt, now),
      exampleMomentIds: examples,
      lastSeenAt
    });
  }

  return patterns.sort((a, b) => b.weightedPatternScore - a.weightedPatternScore);
}
