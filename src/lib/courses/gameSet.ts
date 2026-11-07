// A course game plays the course's whole set of positions, not a short run:
// the player works through every position they haven't solved yet, a miss
// goes back to the end of the queue, and each solve is saved as it happens
// (see gameProgress.ts), so leaving at any point loses nothing.

/** The positions still to solve, in random order. `solved` holds ids already done. */
export function unsolvedQueue<T extends { id: string | number }>(
  entries: readonly T[],
  solved: ReadonlySet<string>,
  random: () => number = Math.random,
): T[] {
  const left = entries.filter((entry) => !solved.has(String(entry.id)));
  for (let i = left.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [left[i], left[j]] = [left[j], left[i]];
  }
  return left;
}

/**
 * Where "back to the course" goes: the lesson the player came from, when the
 * link carries one. Only a lesson page of this site is accepted, so the link
 * can't be made to send anyone elsewhere.
 */
export function courseBackHref(search: URLSearchParams): string {
  const back = search.get('back');
  return back && /^\/courses\/[\w-]+\/[\w-]+\/learn$/.test(back) ? back : '/';
}
