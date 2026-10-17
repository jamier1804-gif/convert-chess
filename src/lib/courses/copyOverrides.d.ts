import type { Course } from './types';

export interface CopyOverrideRow {
  course_id?: string;
  line_id: string;
  ply: number;
  field: string;
  value: string;
}

export type CopyOverrideReason =
  | 'unknown-course'
  | 'unknown-line'
  | 'invalid-field'
  | 'unknown-ply'
  | 'non-learner-ply';

export type ValidationResult = { ok: true } | { ok: false; reason: CopyOverrideReason };

export interface CopyOverrideCheckEntry {
  row: CopyOverrideRow;
  ok: boolean;
  reason: CopyOverrideReason | null;
  flags: string[];
}

export function validateCopyOverride(row: CopyOverrideRow, course: Course | null | undefined): ValidationResult;

export function filterCopyOverrides(
  rows: CopyOverrideRow[],
  course: Course | null | undefined,
): { kept: CopyOverrideRow[]; dropped: { row: CopyOverrideRow; reason: CopyOverrideReason }[] };

export function checkCopyOverrides(
  rows: CopyOverrideRow[],
  coursesById: Record<string, Course | null | undefined>,
): CopyOverrideCheckEntry[];
