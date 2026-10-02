export type BuilderResult = 'win' | 'draw';

export interface BuilderStep {
  ply: number;
  mover: 'white' | 'black';
  moveSan: string;
  moveUci: string;
  fenBefore: string;
  fenAfter: string;
  coachText: string;
  coachPrompt: string;
}

export interface CourseBuilderDraft {
  version: 1;
  id: string;
  courseId: string;
  courseTitle: string;
  lessonTitle: string;
  lessonSummary: string;
  expectedResult: BuilderResult;
  startFen: string;
  steps: BuilderStep[];
  completionText: string;
  createdAt: string;
  updatedAt: string;
}

export const BUILDER_DRAFT_PREFIX = 'builder-';
export const BUILDER_LINE_ID = 'draft';
export const BUILDER_FIELD = 'completionText';
export const MAX_BUILDER_DRAFT_BYTES = 100_000;

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function isBuilderDraftId(value: unknown): value is string {
  return typeof value === 'string' && UUID_RE.test(value);
}

export function validateBuilderDraft(value: unknown): value is CourseBuilderDraft {
  if (!value || typeof value !== 'object') return false;
  const draft = value as Partial<CourseBuilderDraft>;
  if (draft.version !== 1 || !isBuilderDraftId(draft.id)) return false;
  if (![draft.courseId, draft.courseTitle, draft.lessonTitle, draft.lessonSummary, draft.startFen, draft.completionText]
    .every((field) => typeof field === 'string')) return false;
  if (draft.expectedResult !== 'win' && draft.expectedResult !== 'draw') return false;
  if (typeof draft.createdAt !== 'string' || typeof draft.updatedAt !== 'string') return false;
  if (!Array.isArray(draft.steps) || draft.steps.length > 300) return false;
  return draft.steps.every((step, index) => {
    if (!step || typeof step !== 'object') return false;
    const candidate = step as Partial<BuilderStep>;
    return candidate.ply === index + 1
      && (candidate.mover === 'white' || candidate.mover === 'black')
      && [candidate.moveSan, candidate.moveUci, candidate.fenBefore, candidate.fenAfter, candidate.coachText, candidate.coachPrompt]
        .every((field) => typeof field === 'string');
  });
}

export function builderStorageCourseId(id: string): string {
  return `${BUILDER_DRAFT_PREFIX}${id}`;
}
