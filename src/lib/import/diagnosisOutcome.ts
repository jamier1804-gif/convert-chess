import { diagnoseForensicPattern, type ForensicFinding } from './forensic';
import { diagnoseMechanism, type MechanismBreakdown } from './mechanism';
import type { ReplayableEndgame, UnexplainedLoss } from './types';

export type DiagnosisOutcomeKind =
  | 'recurring_habit'
  | 'verified_turning_points'
  | 'single_turning_point'
  | 'decided_earlier'
  | 'gradual_drift'
  | 'insufficient_evidence';

export interface DiagnosisOutcome {
  kind: DiagnosisOutcomeKind;
  forensic: ForensicFinding | null;
  mechanisms: MechanismBreakdown[];
  /** A full prescribed programme is only honest for repeatable endgame signal. */
  canPrescribe: boolean;
  headline: string;
  explanation: string;
}

/**
 * Turns the sweep evidence into a product outcome. Category loss rate alone
 * cannot justify an endgame prescription: a game can reach a rook ending only
 * after it was already lost. This gate keeps that contradiction out of the UI.
 */
export function diagnosisOutcome(
  positions: readonly ReplayableEndgame[],
  unexplained: readonly UnexplainedLoss[],
  categoryLabel: string,
): DiagnosisOutcome {
  const forensic = diagnoseForensicPattern(positions);
  const mechanisms = diagnoseMechanism(positions, unexplained);
  const lostPositions = positions.filter((p) => p.tier === 'lost');
  const alreadyBehind = mechanisms.find((m) => m.mechanism === 'already_behind')?.count ?? 0;
  const slowBleed = mechanisms.find((m) => m.mechanism === 'slow_bleed')?.count ?? 0;
  const accounted = mechanisms.reduce((sum, m) => sum + m.count, 0);

  if (forensic) {
    return {
      kind: 'recurring_habit', forensic, mechanisms, canPrescribe: true,
      headline: forensic.headline,
      explanation: forensic.summary,
    };
  }

  if (lostPositions.length >= 2) {
    return {
      kind: 'verified_turning_points', forensic: null, mechanisms, canPrescribe: true,
      headline: `${lostPositions.length} costly ${categoryLabel.toLowerCase()} decisions found`,
      explanation: `We verified ${lostPositions.length} moments where one move changed the result. They do not repeat the same observable habit yet, so we will not pretend they do.`,
    };
  }

  if (lostPositions.length === 1) {
    return {
      kind: 'single_turning_point', forensic: null, mechanisms, canPrescribe: false,
      headline: `One costly ${categoryLabel.toLowerCase()} decision — not a pattern yet`,
      explanation: 'We found one verified turning point. Replay it now, but play more games before treating one moment as a recurring weakness.',
    };
  }

  if (accounted >= 2 && alreadyBehind / accounted >= 0.5) {
    return {
      kind: 'decided_earlier', forensic: null, mechanisms, canPrescribe: false,
      headline: `Your ${categoryLabel.toLowerCase()} are not the real problem`,
      explanation: `${alreadyBehind} of these ${accounted} games were already worse when the ending began. We could not verify a recurring ${categoryLabel.toLowerCase()} mistake, so prescribing an endgame programme would be misleading.`,
    };
  }

  if (slowBleed >= 2) {
    return {
      kind: 'gradual_drift', forensic: null, mechanisms, canPrescribe: true,
      headline: `Your ${categoryLabel.toLowerCase()} drift, rather than collapse`,
      explanation: `In ${slowBleed} games the result eroded over several decisions, with no single move to blame. That is a technique signal, but not a tactical blunder pattern.`,
    };
  }

  return {
    kind: 'insufficient_evidence', forensic: null, mechanisms, canPrescribe: false,
    headline: `Not enough evidence to prescribe ${categoryLabel.toLowerCase()} training`,
    explanation: 'We found a statistical signal, but not enough verified endgame evidence to turn it into an honest personalised programme yet.',
  };
}
