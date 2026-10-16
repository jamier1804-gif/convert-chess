import { authedFetch } from '$lib/authedFetch';
import type { ExamRecord } from './journey';
import type { SkillEvidence } from './mastery';

export interface ServerJourney {
  evidence: SkillEvidence[];
  exams: Map<number, ExamRecord>;
  /** Some of the server's data couldn't be loaded. */
  partial: boolean;
}

/** The server-owned half of the journey: exam results and graded evidence. */
export async function fetchServerJourney(): Promise<ServerJourney> {
  const response = await authedFetch('/api/journey/progress', { cache: 'no-store' }).catch(() => null);
  if (!response?.ok) return { evidence: [], exams: new Map(), partial: true };
  const body = await response.json();
  return {
    evidence: body.evidence ?? [],
    exams: new Map((body.levels ?? []).map((row: ExamRecord & { level: number }) => [row.level, row])),
    partial: !!body.partial,
  };
}
