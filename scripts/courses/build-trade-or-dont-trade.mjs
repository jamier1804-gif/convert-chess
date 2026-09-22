#!/usr/bin/env node
/**
 * scripts/courses/build-trade-or-dont-trade.mjs
 *
 * Trade or Don't Trade: K+R+P vs K+R positions where the decision is
 * whether to trade rooks into the pawn ending. Every position's own
 * root result is 'win' for White either way — the distinction
 * (propose-trade-or-dont-trade.mjs's two categories) is about whether
 * the SPECIFIC trade move preserves that win or throws it away, which
 * is exactly why the win-preserving-move filter in buildGenericLine
 * naturally plays the trade for the "trade wins" lines and naturally
 * avoids it for the "throws it away" ones.
 */

import { buildFromReport } from './build-from-report.mjs';
import { setTablebaseBackend } from './lib/tablebase.mjs';

setTablebaseBackend('local');

const techniqueSummary = "Calculate the pawn ending before swapping rooks, because the same trade can win or throw the win away.";

await buildFromReport({
  reportSlug: 'trade-or-dont-trade',
  expectedResult: 'win',
  courseSpec: {
    id: 'trade-or-dont-trade',
    trackId: 'pawn-endgame-foundations',
    title: "Trade or Don't Trade",
    description: 'When trading rooks into the pawn ending wins — and when it throws the win away.',
  },
  techniqueSummary: () => techniqueSummary,
  maxPlies: 20,
});
