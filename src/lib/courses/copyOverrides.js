// Pure validation/filtering logic for the `course_copy_overrides` table (see
// supabase/20261002_course_copy_overrides.sql). Kept as plain ESM JS, not
// TypeScript, so the exact same code runs both inside the SvelteKit server
// route (src/routes/api/course-copy-overrides/+server.ts) and under plain
// Node in scripts/courses/check-copy-overrides.mjs, with no build step
// between the two.
//
// A row only ever targets a step the learner actually plays. `ply = 0` is
// the sentinel for a line's `completionText`; every other ply must match a
// `mainLine` step whose `mover` equals the line's `sideToMove` — NOT a fixed
// odd/even parity. `sideToMove` is the LEARNER's side, not necessarily the
// side that moves first in `startFen`, so which plies belong to the learner
// depends on who moves first: in pawn-endgame-fundamentals's
// opposition-black-to-move, the learner is White but Black moves first, so
// the learner's steps are the even plies (2, 4, 6), not the odd ones.

/**
 * @typedef {Object} CopyOverrideRow
 * @property {string} [course_id]
 * @property {string} line_id
 * @property {number} ply
 * @property {string} field
 * @property {string} value
 */

/**
 * @typedef {{ ok: true } | { ok: false, reason: string }} ValidationResult
 */

const VALID_FIELDS = new Set(['coachText', 'coachPrompt', 'completionText']);

/**
 * @param {CopyOverrideRow} row
 * @param {import('./types').Course | null | undefined} course
 * @returns {ValidationResult}
 */
export function validateCopyOverride(row, course) {
  if (!course) return { ok: false, reason: 'unknown-course' };

  const line = course.lines.find((candidate) => candidate.id === row.line_id);
  if (!line) return { ok: false, reason: 'unknown-line' };

  if (!VALID_FIELDS.has(row.field)) return { ok: false, reason: 'invalid-field' };
  if (row.field === 'completionText' && row.ply !== 0) return { ok: false, reason: 'invalid-field' };
  if (row.field !== 'completionText' && row.ply === 0) return { ok: false, reason: 'invalid-field' };

  if (row.ply === 0) return { ok: true };

  const step = line.mainLine.find((candidate) => candidate.ply === row.ply);
  if (!step) return { ok: false, reason: 'unknown-ply' };
  if (step.mover !== line.sideToMove) return { ok: false, reason: 'non-learner-ply' };

  return { ok: true };
}

/**
 * @param {CopyOverrideRow[]} rows
 * @param {import('./types').Course | null | undefined} course
 * @returns {{ kept: CopyOverrideRow[], dropped: { row: CopyOverrideRow, reason: string }[] }}
 */
export function filterCopyOverrides(rows, course) {
  /** @type {CopyOverrideRow[]} */
  const kept = [];
  /** @type {{ row: CopyOverrideRow, reason: string }[]} */
  const dropped = [];

  for (const row of rows) {
    const result = validateCopyOverride(row, course);
    if (result.ok) {
      kept.push(row);
    } else {
      dropped.push({ row, reason: result.reason });
    }
  }

  return { kept, dropped };
}

// A trailing "Play <SAN>." instruction, the convention every coachText in
// this codebase uses to name the move the step actually plays.
const PLAY_INSTRUCTION_RE = /Play\s+([^\s.]+)\.\s*$/;

/**
 * @typedef {Object} CopyOverrideCheckEntry
 * @property {CopyOverrideRow} row
 * @property {boolean} ok
 * @property {string | null} reason
 * @property {string[]} flags
 */

/**
 * Validates every row, then layers on advisory-only flags for rows that
 * pass validation:
 * - 'redundant': the value is byte-identical to the course file's current
 *   text for that field/step, so the override is doing nothing.
 * - 'move-mismatch': the value ends with a "Play <SAN>." instruction whose
 *   SAN differs from the step's actual `moveSan` — possibly stale copy left
 *   over from before the line was edited.
 * Neither heuristic can tell whether the *content* of valid, non-redundant
 * text is chess-accurate; that still needs human review.
 *
 * @param {CopyOverrideRow[]} rows
 * @param {Record<string, import('./types').Course | null | undefined>} coursesById
 * @returns {CopyOverrideCheckEntry[]}
 */
export function checkCopyOverrides(rows, coursesById) {
  return rows.map((row) => {
    const course = row.course_id != null ? coursesById[row.course_id] ?? null : null;
    const result = validateCopyOverride(row, course);
    if (!result.ok) {
      return { row, ok: false, reason: result.reason, flags: [] };
    }

    /** @type {string[]} */
    const flags = [];
    const line = course.lines.find((candidate) => candidate.id === row.line_id);

    if (row.ply === 0) {
      if (line.completionText === row.value) flags.push('redundant');
    } else {
      const step = line.mainLine.find((candidate) => candidate.ply === row.ply);
      if (step[row.field] === row.value) flags.push('redundant');

      const playMatch = PLAY_INSTRUCTION_RE.exec(row.value ?? '');
      if (playMatch && playMatch[1] !== step.moveSan) flags.push('move-mismatch');
    }

    return { row, ok: true, reason: null, flags };
  });
}
