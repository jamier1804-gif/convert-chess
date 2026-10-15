export interface PracticeAttemptRow {
  position_id: string;
  created_at: string;
}

/** A position is mastered after successful attempts on two UTC dates. */
export function masteredPositionIds(rows: PracticeAttemptRow[]): Set<string> {
  const dates = new Map<string, Set<string>>();
  for (const row of rows) {
    const day = row.created_at.slice(0, 10);
    if (!day) continue;
    const positionDates = dates.get(row.position_id) ?? new Set<string>();
    positionDates.add(day);
    dates.set(row.position_id, positionDates);
  }
  return new Set([...dates].filter(([, days]) => days.size >= 2).map(([positionId]) => positionId));
}
