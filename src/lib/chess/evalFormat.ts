// Centipawn formatting helpers used wherever an engine eval is shown.
// Pure functions — no Svelte / chess.js dependencies — so they're safe to
// import from both client components and server endpoints.

// Engine scores can spike to ±100k for forced mates. Clamp those into a
// finite "very winning / very losing" band so downstream arithmetic
// (averaging, win%, deltas) doesn't blow up.
export function toUnifiedCp(rawScore: number): number {
  if (rawScore > 90000) return 10000;
  if (rawScore < -90000) return -10000;
  return rawScore;
}

// Lichess-style win% sigmoid: maps centipawns (from the mover's POV) onto a
// 0–100 win probability. Mirrors the curve used in liteScan.ts.
export function winChance(cp: number): number {
  return 50 + 50 * (2 / (1 + Math.exp(-0.00368208 * cp)) - 1);
}

// Pretty-print a centipawn score. Mates render as "#N" / "#-N" using the
// same ±100k convention the rest of the codebase uses.
export function formatEval(cp: number): string {
  if (Math.abs(cp) > 90000) {
    return cp > 0 ? `#${100000 - cp}` : `#-${100000 + cp}`;
  }
  const v = cp / 100;
  return v >= 0 ? `+${v.toFixed(1)}` : v.toFixed(1);
}
