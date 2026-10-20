import { authedFetch } from '$lib/authedFetch';
import type { ExamRecord } from './journey';
import type { SkillEvidence } from './mastery';
import type { RatingTestResult } from './estimate';

export interface ServerJourney {
  evidence: SkillEvidence[];
  exams: Map<number, ExamRecord>;
  /** Finished rating tests, newest first. */
  tests: RatingTestResult[];
  /** Some of the server's data couldn't be loaded. */
  partial: boolean;
}

/** The server-owned half of the journey: exam results and graded evidence. */
export async function fetchServerJourney(): Promise<ServerJourney> {
  const response = await authedFetch('/api/journey/progress', { cache: 'no-store' }).catch(() => null);
  if (!response?.ok) return { evidence: [], exams: new Map(), tests: [], partial: true };
  const body = await response.json();
  return {
    evidence: body.evidence ?? [],
    exams: new Map((body.levels ?? []).map((row: ExamRecord & { level: number }) => [row.level, row])),
    tests: body.tests ?? [],
    partial: !!body.partial,
  };
}
