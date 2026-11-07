// The opponent shouldn't answer instantly: a reply that lands in the same
// instant as the player's move can't be seen. Hold it back to a natural pace,
// counting the time the engine already spent thinking.

/** How long an opponent reply takes in all, a little different each time. */
export function opponentThinkMs(random: () => number = Math.random): number {
  return 800 + Math.round(random() * 600);
}

/** Wait until `startedAt` (performance.now()) is a natural thinking time ago. */
export async function pauseLikeAHuman(startedAt: number, totalMs: number = opponentThinkMs()): Promise<void> {
  const wait = totalMs - (performance.now() - startedAt);
  if (wait > 0) await new Promise((resolve) => setTimeout(resolve, wait));
}
