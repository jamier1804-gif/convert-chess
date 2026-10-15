export interface RunInsight {
  label: string;
  correct: number;
  total: number;
}

export function weakestRunGroup<T>(
  items: readonly T[],
  key: (item: T) => string | null,
  succeeded: (item: T) => boolean,
  label: (key: string) => string,
): RunInsight | null {
  const groups = new Map<string, { correct: number; total: number; firstFailure: number }>();
  items.forEach((item, index) => {
    const id = key(item);
    if (!id) return;
    const group = groups.get(id) ?? { correct: 0, total: 0, firstFailure: Number.MAX_SAFE_INTEGER };
    group.total++;
    if (succeeded(item)) group.correct++;
    else group.firstFailure = Math.min(group.firstFailure, index);
    groups.set(id, group);
  });
  const eligible = [...groups.entries()].filter(([, group]) => group.total >= 2);
  eligible.sort((a, b) =>
    (a[1].correct / a[1].total) - (b[1].correct / b[1].total)
    || b[1].total - a[1].total
    || a[1].firstFailure - b[1].firstFailure,
  );
  const weakest = eligible[0];
  return weakest ? { label: label(weakest[0]), correct: weakest[1].correct, total: weakest[1].total } : null;
}
