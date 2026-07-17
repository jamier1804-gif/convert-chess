// Shared helpers for the per-time-control diagnosis view. Lives in
// $lib/server because:
//  - SvelteKit +server.ts files only allow specific named exports (GET,
//    POST, ...), so the bucket helpers can't live alongside the endpoint
//  - this is server-only logic (no client bundling needed)
//
// Used by /api/diagnosis/time-controls (read) and
// /api/diagnosis/time-controls/snapshot (write).

export type TcBucket = 'bullet' | 'blitz' | 'rapid' | 'classical';

export const TC_BUCKETS: TcBucket[] = ['bullet', 'blitz', 'rapid', 'classical'];

const TAG_LABELS: Record<string, string> = {
  'hanging-piece':   'Hanging pieces',
  'bad-trade':       'Bad trades',
  'missed-mate':     'Missed mates',
  'dropped-winning': 'Dropping winning positions',
  'time-trouble':    'Time-trouble blunders',
  'rushed':          'Rushed moves',
};

// Lichess's classification: estimated game seconds = base + 40 * increment.
// <180 = bullet, <480 = blitz, <1500 = rapid, else classical.
// Games without parseable time control fall into 'rapid' as a neutral default.
export function bucketForGame(startSecs: number | null, incSecs: number | null): TcBucket {
  if (startSecs === null) return 'rapid';
  const est = startSecs + 40 * (incSecs ?? 0);
  if (est < 180)  return 'bullet';
  if (est < 480)  return 'blitz';
  if (est < 1500) return 'rapid';
  return 'classical';
}

export type TcGameRow = {
  id: string;
  start_time_secs: number | null;
  increment_secs: number | null;
  opening_name: string | null;
  result: string;
  player_color: 'white' | 'black';
  accuracy_user: number | null;
  blunder_count_user: number | null;
  mistake_count_user: number | null;
  inaccuracy_count_user: number | null;
  total_moves: number;
  played_at: string | null;
};

export type TcMomentRow = {
  game_id: string;
  player: 'user' | 'opponent';
  moment_type: string;
  game_phase: string | null;
  position_state: string | null;
  tags: string[] | null;
  time_spent_secs: number | null;
};

// Single-bucket aggregation. Builds the object the UI renders for one tab.
export function aggregateBucket(bucket: TcBucket, games: TcGameRow[], moments: TcMomentRow[]) {
  const n = games.length;

  const sum = <T>(arr: T[], pick: (x: T) => number | null | undefined) =>
    arr.reduce((acc, x) => acc + (pick(x) ?? 0), 0);

  const blunders = sum(games, g => g.blunder_count_user);
  const mistakes = sum(games, g => g.mistake_count_user);
  const inaccuracies = sum(games, g => g.inaccuracy_count_user);

  const accuracyVals = games.map(g => g.accuracy_user).filter((v): v is number => v !== null);
  const accuracyAvg = accuracyVals.length > 0
    ? accuracyVals.reduce((a, b) => a + b, 0) / accuracyVals.length
    : null;

  let wins = 0, draws = 0, losses = 0;
  for (const g of games) {
    if (g.result === '1/2-1/2') { draws++; continue; }
    if (g.result === '*') continue;
    const userWon =
      (g.player_color === 'white' && g.result === '1-0') ||
      (g.player_color === 'black' && g.result === '0-1');
    if (userWon) wins++; else losses++;
  }
  const decisive = wins + draws + losses;

  const openingCounts = new Map<string, { games: number; wins: number; draws: number; losses: number; accuracy_sum: number; accuracy_n: number; blunders: number }>();
  for (const g of games) {
    const op = (g.opening_name ?? '').split(/[:,]/)[0].trim() || 'Unknown';
    const e = openingCounts.get(op) ?? { games: 0, wins: 0, draws: 0, losses: 0, accuracy_sum: 0, accuracy_n: 0, blunders: 0 };
    e.games += 1;
    e.blunders += g.blunder_count_user ?? 0;
    if (g.accuracy_user !== null) { e.accuracy_sum += g.accuracy_user; e.accuracy_n += 1; }
    if (g.result === '1/2-1/2') e.draws++;
    else if (g.result !== '*') {
      const userWon = (g.player_color === 'white' && g.result === '1-0') || (g.player_color === 'black' && g.result === '0-1');
      if (userWon) e.wins++; else e.losses++;
    }
    openingCounts.set(op, e);
  }
  const openings = [...openingCounts.entries()].sort((a, b) => b[1].games - a[1].games);
  const topOpening = openings[0] ? {
    name: openings[0][0],
    games: openings[0][1].games,
    win_rate: openings[0][1].games > 0 ? openings[0][1].wins / openings[0][1].games : 0,
    accuracy_avg: openings[0][1].accuracy_n > 0 ? openings[0][1].accuracy_sum / openings[0][1].accuracy_n : null,
    blunders: openings[0][1].blunders,
  } : null;

  const userBadMoments = moments.filter(m => m.player === 'user' && (m.moment_type === 'blunder' || m.moment_type === 'mistake'));
  const tagCounts = new Map<string, number>();
  for (const m of userBadMoments) {
    for (const t of (m.tags ?? [])) tagCounts.set(t, (tagCounts.get(t) ?? 0) + 1);
  }
  const tagList = [...tagCounts.entries()]
    .map(([tag, count]) => ({ tag, label: TAG_LABELS[tag] ?? tag, count, per_game: count / n }))
    .sort((a, b) => b.count - a.count);

  const phaseCounts: Record<string, number> = { opening: 0, middlegame: 0, endgame: 0 };
  for (const m of userBadMoments) {
    if (m.game_phase && phaseCounts[m.game_phase] !== undefined) phaseCounts[m.game_phase]++;
  }
  const topPhase = Object.entries(phaseCounts).sort((a, b) => b[1] - a[1])[0];

  const stateCounts: Record<string, number> = { winning: 0, equal: 0, losing: 0 };
  for (const m of userBadMoments) {
    if (m.position_state && stateCounts[m.position_state] !== undefined) stateCounts[m.position_state]++;
  }

  const thinkTimes = moments.filter(m => m.player === 'user' && typeof m.time_spent_secs === 'number').map(m => m.time_spent_secs as number);
  const avgThinkSecs = thinkTimes.length > 0 ? thinkTimes.reduce((a, b) => a + b, 0) / thinkTimes.length : null;

  const playstyle = classifyPlaystyle({
    bucket,
    blundersPerGame: blunders / n,
    timeTroublePct: (tagCounts.get('time-trouble') ?? 0) / Math.max(1, userBadMoments.length),
    rushedPct:      (tagCounts.get('rushed')       ?? 0) / Math.max(1, userBadMoments.length),
    droppedWinPct:  (tagCounts.get('dropped-winning') ?? 0) / Math.max(1, userBadMoments.length),
    hangingPct:     (tagCounts.get('hanging-piece') ?? 0) / Math.max(1, userBadMoments.length),
    accuracyAvg,
    winRate: decisive > 0 ? wins / decisive : null,
    topOpeningName: topOpening?.name ?? null,
  });

  const strengths: string[] = [];
  if (accuracyAvg !== null && accuracyAvg >= 75) strengths.push(`${accuracyAvg.toFixed(0)}% average accuracy — well above the typical range for this time control`);
  if (blunders / n < 0.5 && n >= 5) strengths.push(`Low blunder rate: ${(blunders / n).toFixed(2)} per game`);
  if (stateCounts.losing > 0 && (tagCounts.get('hanging-piece') ?? 0) / stateCounts.losing < 0.2) strengths.push('You stay solid in losing positions — few hanging pieces when under pressure');
  if (decisive > 0 && wins / decisive >= 0.55) strengths.push(`Strong overall win rate (${Math.round(100 * wins / decisive)}%)`);
  if (topOpening && topOpening.win_rate >= 0.55 && topOpening.games >= 3) strengths.push(`${topOpening.name} is a reliable weapon — ${Math.round(100 * topOpening.win_rate)}% win rate across ${topOpening.games} games`);

  const weaknesses: string[] = [];
  for (const t of tagList.slice(0, 2)) {
    weaknesses.push(`${t.label}: ${t.count} in ${n} games (${t.per_game.toFixed(2)}/game)`);
  }
  if (topPhase && topPhase[1] >= Math.max(3, userBadMoments.length * 0.4)) {
    weaknesses.push(`Most errors happen in the ${topPhase[0]} — ${topPhase[1]} of your ${userBadMoments.length} bad moments`);
  }
  if (stateCounts.winning >= 3 && stateCounts.winning / Math.max(1, userBadMoments.length) >= 0.35) {
    weaknesses.push(`${stateCounts.winning} blunders/mistakes came in already-winning positions — finishing is leaking points`);
  }

  return {
    bucket,
    games_count: n,
    blunders_per_game: blunders / n,
    mistakes_per_game: mistakes / n,
    inaccuracies_per_game: inaccuracies / n,
    accuracy_avg: accuracyAvg,
    win_rate:  decisive > 0 ? wins / decisive : null,
    draw_rate: decisive > 0 ? draws / decisive : null,
    loss_rate: decisive > 0 ? losses / decisive : null,
    top_opening: topOpening,
    top_weakness_tag: tagList[0]?.tag ?? null,
    playstyle,
    avg_think_secs: avgThinkSecs,
    tag_breakdown: tagList,
    phase_breakdown: phaseCounts,
    state_breakdown: stateCounts,
    strengths,
    weaknesses,
  };
}

function classifyPlaystyle(args: {
  bucket: TcBucket;
  blundersPerGame: number;
  timeTroublePct: number;
  rushedPct: number;
  droppedWinPct: number;
  hangingPct: number;
  accuracyAvg: number | null;
  winRate: number | null;
  topOpeningName: string | null;
}): { label: string; summary: string } {
  const { bucket, blundersPerGame, timeTroublePct, rushedPct, droppedWinPct, hangingPct, accuracyAvg, winRate, topOpeningName } = args;

  if (timeTroublePct >= 0.25) return {
    label: 'Time-trouble prone',
    summary: `A meaningful share of your ${bucket} blunders come on the clock. The chess is fine until time pressure hits — then it falls apart.`,
  };
  if (rushedPct >= 0.25) return {
    label: 'Impulsive',
    summary: `You play noticeably faster than your own average on the moves you get wrong. The mistakes aren't from being out of time — they're from not slowing down.`,
  };
  if (droppedWinPct >= 0.2) return {
    label: 'Conversion gap',
    summary: `You earn winning positions but give them back. The improvement here is in finishing, not in opening preparation.`,
  };
  if (hangingPct >= 0.3) return {
    label: 'Piece-safety issues',
    summary: `Most of your worst ${bucket} moments are hanging a piece on the move you just made. Board vision before commitment is the lever.`,
  };
  if (accuracyAvg !== null && accuracyAvg >= 75 && blundersPerGame < 0.5) return {
    label: 'Solid',
    summary: `Clean games in ${bucket}: high accuracy, few blunders. Your ceiling here is opening preparation and endgame technique, not error reduction.`,
  };
  if (winRate !== null && winRate >= 0.55 && blundersPerGame >= 0.7) return {
    label: 'Tactical brawler',
    summary: `You win more than you lose in ${bucket} despite a high blunder rate. You out-tactic opponents but leak chances both ways.`,
  };
  return {
    label: 'Developing',
    summary: `${bucket[0].toUpperCase() + bucket.slice(1)} games show a mix of patterns rather than one dominant weakness — keep playing and the picture sharpens.${topOpeningName ? ` Your most-played opening is the ${topOpeningName}.` : ''}`,
  };
}
