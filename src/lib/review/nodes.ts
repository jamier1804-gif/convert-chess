// How hard the review's engine looks at each position, in nodes rather than
// time so every device grades a game the same way: a quick search of every
// position, a deeper one around every big swing (grade.ts refineSwings), with
// Stockfish's neural network on. The browser half of peers.json was built at
// these budgets with the browser's analysis engine; change either and it must be
// rebuilt (scripts/review/build-peers-browser.ts sample, then grade-peers.mjs).
export const REVIEW_NODES = { quick: 10_000, deep: 60_000 } as const;
