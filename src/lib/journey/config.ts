// Tunable rules for the Endgame Journey. Every threshold the journey uses
// lives here so it can be changed in one place.

export const MASTERY_RULES = {
  /**
   * Distinct validated positions (exam or practice, graded on the server)
   * a player must solve before a skill can count as mastered. Solving the
   * same position twice counts once.
   */
  distinctPositionsToMaster: 3,
  /** How many of the most recent graded attempts decide current form. */
  recentWindow: 5,
  /** Accuracy over that window needed to stay mastered (below = needs review). */
  minRecentAccuracy: 0.7,
} as const;
