import { authedFetch } from '$lib/authedFetch';
import type { ExamRecord } from './journey';
import type { SkillEvidence } from './mastery';
import type { RatingTestResult } from './estimate';
import type { PlayerRating } from './playerRating';
import type { CommunityStats } from './community';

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

/** The player's one level and its history, or null when the server cannot say. */
export async function fetchPlayerRating(): Promise<PlayerRating | null> {
  const response = await authedFetch('/api/journey/level', { cache: 'no-store' }).catch(() => null);
  if (!response?.ok) return null;
  const body = await response.json().catch(() => null);
  return body?.level && typeof body.level === 'object' ? body.level : null;
}

/** How everyone's first rating test went; null when the server cannot say. */
export async function fetchCommunity(): Promise<CommunityStats | null> {
  const response = await fetch('/api/journey/community').catch(() => null);
  if (!response?.ok) return null;
  const body = await response.json().catch(() => null);
  return body?.stats && typeof body.stats === 'object' ? body.stats : null;
}
