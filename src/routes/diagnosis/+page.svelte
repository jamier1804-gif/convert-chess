<script lang="ts">
  // /diagnosis — entry page for the Player Diagnosis Layer.
  //
  // Three states driven entirely by what we find in diagnosis_games:
  //   empty    — no games imported yet → username input + "Analyse my games"
  //   working  — actively fetching from Lichess OR analysing imported games
  //   done     — every imported game has analysed_at set → show summary
  //
  // Analysis orchestration is client-side: we POST /api/diagnosis/import once,
  // then iterate POST /api/diagnosis/analyse for every game where
  // analysed_at IS NULL. The user can reload mid-run and we'll resume
  // automatically by re-querying for unanalysed games.

  import { onMount } from 'svelte';
  import { supabase } from '$lib/supabase';
  import { authedFetch } from '$lib/authedFetch';
  import { currentUser, showSignInModal } from '$lib/stores/auth';
  import Navbar from '$lib/components/Navbar.svelte';
  import CoachNav from '$lib/components/CoachNav.svelte';
  import '$lib/styles/theme.css';

  type Phase = 'loading' | 'empty' | 'working' | 'done' | 'error';
  type WorkStep = 'fetching' | 'analysing';

  interface GameRow {
    id: string;
    platform_game_id: string;
    white_username: string;
    black_username: string;
    player_color: 'white' | 'black';
    total_moves: number;
    result: string;
    analysed_at: string | null;
    accuracy_user: number | null;
    blunder_count_user: number | null;
    mistake_count_user: number | null;
    inaccuracy_count_user: number | null;
    opening_name: string | null;
  }

  let phase: Phase = 'loading';
  let workStep: WorkStep = 'fetching';
  let errorMsg = '';

  let username = '';
  // "Games per time control" — we fetch this many from EACH of bullet,
  // blitz, and rapid on first import, so every tab is populated in one go.
  // The default (50) keeps the round trip under ~5 minutes while still
  // giving enough sample size for a reliable per-TC diagnosis.
  let maxGames = 50;
  // Platform toggle. Both APIs are read-only public endpoints; the server
  // routes the fetch based on this value.
  let platform: 'lichess' | 'chesscom' = 'lichess';

  // progress
  let totalToAnalyse = 0;
  let analysedSoFar = 0;
  let currentGameLabel = '';

  let games: GameRow[] = [];

  interface NarrativeExample {
    id: string;
    game_id: string;
    move_number: number;
    played_move: string;
    best_move: string | null;
    moment_type: string;
    game_phase: string | null;
    position_state: string | null;
    win_change_pct: number;
    tags: string[];
    player_color: 'white' | 'black';
    time_spent_secs: number | null;
    clock_remaining_secs: number | null;
    opening: string | null;
  }
  interface EvidenceItem {
    label: string;
    text: string;
  }
  interface Narrative {
    headline: string;
    summary: string;
    // Server normalises to {label, text}; legacy cached rows arrive as
    // strings and get auto-wrapped server-side so the type holds here.
    evidence: EvidenceItem[];
    sample_warning: string | null;
    next_action: string;
    progress?: string | null;
    // Concrete deltas vs the previous diagnosis snapshot (different signature).
    // Drives the "we analysed another N moves" preamble on the progress
    // callout. Null on the very first diagnosis for this bucket.
    progress_delta?: {
      new_moves_since_previous: number;
      new_games_since_previous: number;
      previous_at: string;
    } | null;
    hero_stat?: { value: string; label: string } | null;
    cached?: boolean;
    generated_at?: string;
    stats?: {
      all_user_errors?: NarrativeExample[];
      by_opening?: Array<{ opening: string; blunder: number; mistake: number; total_games: number }>;
      by_tag?: Record<string, { blunder: number; mistake: number }>;
      totals_user?: Record<string, number>;
    };
  }
  let narrative: Narrative | null = null;
  let narrativeLoading = false;
  let narrativeError = '';

  // Per-time-control panel data + history. Loaded after the games are
  // analysed; auto-snapshots fire when a fresh analysis run completes so the
  // history timeline always picks up the latest state without user action.
  let timeControls: any[] = [];
  let tcHistory: Record<string, any[]> = {};
  let timeControlsLoading = false;
  let timeControlsError = '';

  async function loadTimeControls() {
    if (!userId || timeControlsLoading) return;
    timeControlsLoading = true;
    timeControlsError = '';
    try {
      const res = await fetch(`/api/diagnosis/time-controls?userId=${encodeURIComponent(userId)}`);
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body?.message ?? body?.error ?? `time-controls ${res.status}`);
      }
      const body = await res.json();
      timeControls = body.buckets ?? [];
      tcHistory = body.history ?? {};
    } catch (e: any) {
      console.warn('[diagnosis] time-controls load failed', e);
      timeControlsError = e?.message ?? 'Failed to load time-control breakdown';
    } finally {
      timeControlsLoading = false;
    }
  }

  // Fire-and-forget: record a snapshot per bucket. Server dedups within an
  // hour so re-entering this page multiple times in a row won't pollute the
  // timeline. Only called right after a fresh analysis run finishes.
  async function snapshotTimeControls() {
    if (!userId) return;
    try {
      await fetch('/api/diagnosis/time-controls/snapshot', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId }),
      });
    } catch (e) {
      console.warn('[diagnosis] snapshot failed', e);
    }
  }

  // Staleness: days since the most recent game was analysed. Used to nudge
  // users to re-import after they've played more games. Threshold is 14 days —
  // long enough that a casual player will have new material, short enough that
  // the prompt isn't constant noise.
  const STALE_DAYS = 14;
  $: daysSinceAnalysis = (() => {
    if (games.length === 0) return null;
    const max = games.reduce((acc: number, g) => {
      if (!g.analysed_at) return acc;
      const t = Date.parse(g.analysed_at);
      return t > acc ? t : acc;
    }, 0);
    if (max === 0) return null;
    return Math.floor((Date.now() - max) / 86_400_000);
  })();
  $: inferredUsername = (() => {
    const g = games[0];
    if (!g) return '';
    return g.player_color === 'white' ? g.white_username : g.black_username;
  })();
  $: isStale = daysSinceAnalysis !== null && daysSinceAnalysis >= STALE_DAYS;

  // ── Linked platform account (Lichess or Chess.com) ───────────────────────
  // Persisted on the profile row. For Lichess we also store a games-played
  // watermark so we can detect when the user has played enough new games
  // since their last diagnosis to be worth re-analysing. Chess.com's public
  // API doesn't expose a unified game-count field cheaply, so for now we
  // store the link but skip the watermark / nudge there.
  const NEW_GAMES_THRESHOLD = 10;
  let linkedUsername: string | null = null;
  let linkedPlatform: 'lichess' | 'chesscom' | null = null;
  let linkedGamesAtLink: number | null = null;
  let currentLinkedGameCount: number | null = null;
  let linkedCountLoading = false;
  $: newGamesSinceLink =
    linkedGamesAtLink !== null && currentLinkedGameCount !== null
      ? Math.max(0, currentLinkedGameCount - linkedGamesAtLink)
      : null;
  $: hasNewGamesNudge =
    !!linkedUsername &&
    newGamesSinceLink !== null &&
    newGamesSinceLink >= NEW_GAMES_THRESHOLD;

  // ── Streak ────────────────────────────────────────────────────────────────
  // Maintained by the drill-result endpoint. Surfaced here as a chip below the
  // page title so a returning user immediately sees "you're on a streak".
  let streak: { current_streak: number; longest_streak: number; total_days: number } | null = null;

  // ── Drills due today (spaced-repetition queue) ────────────────────────────
  // Count of pending queue rows whose queued_for_date is on or before today.
  // Drives the "N due today" badge so the user knows there's something
  // waiting before they even click into the drill.
  let drillsDueToday = 0;

  async function loadDrillsDue() {
    if (!userId) return;
    const { count, error } = await supabase
      .from('diagnosis_drill_queue')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', userId)
      .is('completed_at', null)
      .lte('queued_for_date', todayLocalYmd());
    if (error) {
      console.warn('[diagnosis] loadDrillsDue failed', error);
      return;
    }
    drillsDueToday = count ?? 0;
  }

  async function loadStreak() {
    if (!userId) return;
    const { data, error } = await supabase
      .from('diagnosis_streak')
      .select('current_streak, longest_streak, total_days, last_drill_date')
      .eq('user_id', userId)
      .maybeSingle();
    if (error) {
      console.warn('[diagnosis] loadStreak failed', error);
      return;
    }
    if (!data) { streak = null; return; }
    // If the last drill day is older than yesterday, the streak is effectively
    // broken — show 0 so the chip doesn't lie. The DB row stays as-is until
    // the next drill writes a fresh value.
    const stillAlive = data.last_drill_date
      ? daysBetween(data.last_drill_date, todayLocalYmd()) <= 1
      : false;
    streak = {
      current_streak: stillAlive ? (data.current_streak ?? 0) : 0,
      longest_streak: data.longest_streak ?? 0,
      total_days: data.total_days ?? 0,
    };
  }

  function todayLocalYmd(): string {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }
  function daysBetween(fromYmd: string, toYmd: string): number {
    const a = Date.parse(`${fromYmd}T00:00:00Z`);
    const b = Date.parse(`${toYmd}T00:00:00Z`);
    if (Number.isNaN(a) || Number.isNaN(b)) return Infinity;
    return Math.round((b - a) / 86_400_000);
  }

  async function loadLink() {
    if (!userId) return;
    const { data, error } = await supabase
      .from('profiles')
      .select('linked_username, linked_platform, linked_games_at_link')
      .eq('user_id', userId)
      .maybeSingle();
    if (error) {
      console.warn('[diagnosis] loadLink failed', error);
      return;
    }
    linkedUsername  = data?.linked_username ?? null;
    linkedPlatform  = (data?.linked_platform as 'lichess' | 'chesscom' | null) ?? null;
    linkedGamesAtLink = data?.linked_games_at_link ?? null;
  }

  // Persist the link with the current games-played watermark. For Chess.com
  // we pass null because we don't fetch a comparable game-count field —
  // the new-games banner stays inactive for that platform until we add one.
  async function saveLink(
    name: string,
    p: 'lichess' | 'chesscom',
    count: number | null,
  ) {
    if (!userId) return;
    const { error } = await supabase
      .from('profiles')
      .upsert(
        {
          user_id: userId,
          linked_username: name,
          linked_platform: p,
          linked_games_at_link: count,
          linked_at: new Date().toISOString(),
        },
        { onConflict: 'user_id' }
      );
    if (error) {
      console.warn('[diagnosis] saveLink failed', error);
      return;
    }
    linkedUsername = name;
    linkedPlatform = p;
    linkedGamesAtLink = count;
  }

  // Public Lichess endpoint — no auth, CORS-enabled. We just need count.all.
  async function fetchLichessGameCount(name: string): Promise<number | null> {
    try {
      const res = await fetch(`https://lichess.org/api/user/${encodeURIComponent(name)}`);
      if (!res.ok) return null;
      const body = await res.json();
      const total = body?.count?.all;
      return typeof total === 'number' ? total : null;
    } catch (e) {
      console.warn('[diagnosis] lichess count fetch failed', e);
      return null;
    }
  }

  // Refresh the cached current count; only meaningful for Lichess today —
  // Chess.com support skipped pending a cheap game-count endpoint.
  async function refreshLinkedCount() {
    if (!linkedUsername || linkedPlatform !== 'lichess' || linkedCountLoading) return;
    linkedCountLoading = true;
    try {
      currentLinkedGameCount = await fetchLichessGameCount(linkedUsername);
    } finally {
      linkedCountLoading = false;
    }
  }

  async function reanalyse() {
    const u = (username.trim() || inferredUsername).trim();
    if (!u) return;
    username = u;
    await startImport();
  }

  // Stops the analyse loop if the user navigates / clicks cancel.
  let cancelled = false;
  // Set true when refreshState detects unanalysed games and kicks off the
  // analyse loop. Used after the loop finishes to fire a fresh history
  // snapshot exactly once per analysis run.
  let justFinishedAnalysis = false;
  // Guards against double-bootstrap (onMount + auth-resolved reactive block
  // can both fire when user is already signed in at mount, causing parallel
  // analyse loops that double-insert moments).
  let bootstrapped = false;

  $: userId = $currentUser?.id ?? null;

  onMount(() => {
    if (!$currentUser) {
      // Wait for auth to resolve; reactive block below handles the rest.
      return;
    }
    bootstrap();
  });

  // If auth resolves after mount, kick off bootstrap.
  $: if (phase === 'loading' && $currentUser !== undefined && !bootstrapped) {
    if ($currentUser === null) {
      // Not signed in → prompt; we don't auto-render anything.
      phase = 'empty';
    } else if (userId) {
      bootstrap();
    }
  }

  async function bootstrap() {
    if (!userId || bootstrapped) return;
    bootstrapped = true;
    try {
      await refreshState();
    } catch (e: any) {
      errorMsg = e?.message ?? 'Failed to load diagnosis state';
      phase = 'error';
    }
  }

  async function refreshState() {
    if (!userId) return;
    const { data, error } = await supabase
      .from('diagnosis_games')
      .select('id, platform_game_id, white_username, black_username, player_color, total_moves, result, analysed_at, accuracy_user, blunder_count_user, mistake_count_user, inaccuracy_count_user, opening_name')
      .eq('user_id', userId)
      .order('played_at', { ascending: false });

    if (error) throw new Error(error.message);
    games = (data ?? []) as GameRow[];

    if (games.length === 0) {
      phase = 'empty';
      return;
    }

    const unanalysed = games.filter(g => !g.analysed_at);
    if (unanalysed.length > 0) {
      // Auto-resume any pending analysis. Flag so the next refreshState pass
      // (after analyseAll finishes) knows to take a fresh snapshot.
      justFinishedAnalysis = true;
      await analyseAll(unanalysed);
      return;
    }

    await loadLink();
    await loadStreak();
    await loadDrillsDue();
    // Time-control buckets drive the tab strip + default-bucket selection,
    // so wait for them before kicking off the narrative — otherwise the
    // first narrative fetch runs with 'all' and then gets superseded.
    await loadTimeControls();
    narrativeBucket = pickDefaultBucket(timeControls);
    phase = 'done';
    if (selectedBucketHasEnoughGames(narrativeBucket)) {
      loadNarrative();
    }
    // Right after a fresh analysis run, record a snapshot per bucket. The
    // server dedups within an hour so reloads don't pollute history.
    if (justFinishedAnalysis) {
      justFinishedAnalysis = false;
      void snapshotTimeControls().then(() => loadTimeControls());
      // Update the watermark on the linked account so the "you've played N
      // new games" banner resets after a re-run. Lichess gets a count;
      // Chess.com saves null because we don't pull a comparable number yet.
      const linkName = (username.trim() || inferredUsername || linkedUsername || '').trim();
      if (linkName) {
        if (platform === 'lichess') {
          void fetchLichessGameCount(linkName).then(count => {
            if (count !== null) {
              currentLinkedGameCount = count;
              void saveLink(linkName, 'lichess', count);
            }
          });
        } else {
          void saveLink(linkName, 'chesscom', null);
        }
      }
    } else {
      // No fresh analysis this load — just refresh the current count so
      // we can decide whether to show the new-games nudge.
      void refreshLinkedCount();
    }
  }

  // Selected time-control bucket for the diagnosis. Each TC gets its own
  // independent diagnosis — the problems in bullet are different from blitz
  // and rapid, so we no longer support an "all games" combined view.
  type TcBucket = 'bullet' | 'blitz' | 'rapid' | 'classical';
  let narrativeBucket: TcBucket = 'rapid';

  // Buckets with fewer than this many games show a "not enough data" state
  // instead of a diagnosis — small samples produce shaky narratives.
  const MIN_GAMES_PER_BUCKET = 10;

  function pickDefaultBucket(tcs: any[]): TcBucket {
    if (!tcs || tcs.length === 0) return 'rapid';
    // Prefer the bucket with the most games AND at least the minimum sample.
    const withEnough = tcs.filter(t => (t.games_count ?? 0) >= MIN_GAMES_PER_BUCKET);
    const pool = withEnough.length > 0 ? withEnough : tcs;
    const top = [...pool].sort((a, b) => (b.games_count ?? 0) - (a.games_count ?? 0))[0];
    return (top?.bucket as TcBucket) ?? 'rapid';
  }

  $: selectedBucketInfo = timeControls.find(t => t.bucket === narrativeBucket) ?? null;
  $: selectedGameCount  = selectedBucketInfo?.games_count ?? 0;
  $: bucketHasEnoughGames = selectedGameCount >= MIN_GAMES_PER_BUCKET;

  // Pattern-distribution chart for the current bucket. Sourced from
  // narrative.stats.by_tag (which is already scoped to the selected bucket
  // by the narrative endpoint). We sum blunder+mistake per tag, drop tags
  // with zero, and sort by share descending.
  const TAG_LABELS: Record<string, string> = {
    'time-trouble':      'Time trouble',
    'dropped-winning':   'Conversion',
    'forcing-available': 'Missed forcing',
    'equal-error':       'Equal blunder',
    'from-loss':         'Worse-from-lost',
    'hanging-piece':     'Hanging piece',
    'missed-mate':       'Missed mate',
    'bad-trade':         'Bad trade',
    'rushed':            'Rushed',
  };
  // Plain-English description per tag — surfaced as a tap/hover popover on
  // the chart so users understand what each pattern actually means without
  // having to leave the page.
  const TAG_DESCRIPTIONS: Record<string, string> = {
    'time-trouble':      'You played this move with very little time left on the clock. Quality drops once the seconds run out — these blunders are about time management, not chess understanding.',
    'dropped-winning':   'You had a clearly winning position and gave it back in one move. The single biggest "I should have won that" category.',
    'forcing-available': 'The engine wanted a forcing move — a check, capture, or mate threat — and you played something quiet instead. Train yourself to look at every check and capture before considering quiet moves.',
    'equal-error':       'You were roughly level and blundered into a clearly worse position in one move. The "I had it under control and threw it" category — distinct from giving up a winning advantage.',
    'from-loss':         'You were already losing and made the position materially worse instead of fighting for chances. Sometimes a desperate move is needed, but pure capitulation is its own category.',
    'hanging-piece':     'Your move left a piece undefended that the opponent could capture for free. Pure tactical oversight.',
    'missed-mate':       'A forced checkmate was available and you played something else. You had the win — just didn\'t see it.',
    'bad-trade':         'You started a capture sequence that loses material on net — the recapture pulled back more than you took.',
    'rushed':            'You moved much faster than your own per-game average, even though you had plenty of time. Reflex chess instead of thinking chess.',
  };
  // Which tag's popover is currently open. Null = none. Toggled on click,
  // closed when the user clicks anywhere outside a tag row.
  let openTooltipTag: string | null = null;
  function toggleTooltip(tag: string) {
    openTooltipTag = openTooltipTag === tag ? null : tag;
  }
  function handleGlobalClick(e: MouseEvent) {
    if (!openTooltipTag) return;
    const target = e.target as HTMLElement | null;
    if (target && target.closest('.dx-chart-row')) return; // click inside a row
    openTooltipTag = null;
  }
  $: patternChart = (() => {
    const byTag = narrative?.stats?.by_tag;
    if (!byTag) return [];
    return Object.entries(TAG_LABELS)
      .map(([tag, label]) => {
        const counts = byTag[tag] ?? { blunder: 0, mistake: 0 };
        return { tag, label, count: counts.blunder + counts.mistake };
      })
      .filter(row => row.count > 0)
      .sort((a, b) => b.count - a.count);
  })();
  $: patternChartTotal = (() => {
    const totals = narrative?.stats?.totals_user;
    if (!totals) return 0;
    return (totals.blunder ?? 0) + (totals.mistake ?? 0);
  })();

  // Evidence items that AREN'T just a tag restated (those live in the
  // patterns card as bars — showing them twice was the old page's biggest
  // source of clutter). What's left is context: phase, opening, etc.
  $: contextEvidence = (() => {
    const tagLabels = new Set(Object.values(TAG_LABELS));
    return (narrative?.evidence ?? []).filter(item => !tagLabels.has(item.label));
  })();

  // Return-vs-first-time view selector. When the user has a prior diagnosis
  // snapshot AND new material has been analysed since (new_moves > 0), we
  // lead with a "since last time" report card instead of the full diagnosis
  // wall of text. The full diagnosis is still available behind a toggle so
  // they can re-read the "why you suck" copy if they want to.
  $: isReturnView = !!(
    narrative?.progress &&
    narrative?.progress_delta &&
    narrative.progress_delta.new_moves_since_previous > 0
  );
  // Open by default on first-time view; closed by default on return view
  // (the whole point is to surface progress, not the same essay every time).
  let showFullDiagnosis = false;
  $: if (narrative) showFullDiagnosis = !isReturnView;

  // Pretty date label for the "since [date]" header on the return view.
  // Uses local short-month + day so users see "June 2" instead of an ISO.
  function formatPreviousDate(iso: string | undefined): string {
    if (!iso) return '';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '';
    return d.toLocaleDateString(undefined, { month: 'long', day: 'numeric' });
  }
  $: previousDateLabel = formatPreviousDate(narrative?.progress_delta?.previous_at);

  // One-word trend label so the return-view headline can lead with the
  // verdict before the user reads the supporting sentence. We keyword-match
  // the LLM progress text — it's already written to lead with "improved /
  // worsened / same pattern" so this is robust enough without parsing.
  $: trendLabel = (() => {
    const t = (narrative?.progress ?? '').toLowerCase();
    if (/(improv|better|dropped|down|reduced|fewer|lower|progress)/.test(t)) return 'improving';
    if (/(worse|regress|increas|up|more|higher|spike)/.test(t)) return 'regressing';
    return 'holding steady';
  })();

  // ── Long-term trend chart ────────────────────────────────────────────
  // The time-controls snapshot endpoint records per-bucket aggregates
  // every time the user re-diagnoses. We chart blunders+mistakes per game
  // (lower = better) across those snapshots so the user can see whether
  // they're trending down over multiple diagnoses, not just the last one.
  // Minimum of 3 data points before the chart becomes meaningful —
  // anything less is a stub that lies through pattern-matching on noise.
  const MIN_TREND_POINTS = 3;
  $: bucketHistory = ((narrativeBucket && tcHistory[narrativeBucket]) || [])
    .slice()
    .sort((a: any, b: any) => {
      const ka = a.snapshot_at ?? '';
      const kb = b.snapshot_at ?? '';
      return ka < kb ? -1 : ka > kb ? 1 : 0;
    });
  // Points include both the y-value (errors/game) and a date label so the
  // hover tooltip can show context without re-parsing dates in the template.
  $: trendPoints = bucketHistory.map((row: any) => {
    const errors = (row.blunders_per_game ?? 0) + (row.mistakes_per_game ?? 0);
    const d = row.snapshot_at ? new Date(row.snapshot_at) : null;
    const dateLabel = d && !Number.isNaN(d.getTime())
      ? d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
      : '';
    return { value: errors, dateLabel };
  });
  $: hasTrendChart = trendPoints.length >= MIN_TREND_POINTS;
  // Bar-row data for the trend list. Each diagnosis is one row, the bar
  // length is value / max, and the latest row is flagged so it can be
  // rendered with the trend direction colour. We dropped the SVG line
  // chart because a line implies continuous data — discrete diagnosis
  // events read more clearly as bars labelled with their own values.
  $: trendRows = (() => {
    if (trendPoints.length === 0) return [] as Array<{ value: number; dateLabel: string; pct: number; isLatest: boolean }>;
    const rawMax = Math.max(...trendPoints.map((p: { value: number }) => p.value));
    const max = rawMax > 0 ? rawMax : 1;
    // Same-day re-diagnoses used to render as two identical date labels;
    // number the repeats ("2 Jun · 2nd") so every row is distinguishable.
    const seen = new Map<string, number>();
    return trendPoints.map((p: { value: number; dateLabel: string }, i: number) => {
      const n = (seen.get(p.dateLabel) ?? 0) + 1;
      seen.set(p.dateLabel, n);
      const suffix = n === 1 ? '' : ` · ${n}${n === 2 ? 'nd' : n === 3 ? 'rd' : 'th'}`;
      return {
        value: p.value,
        dateLabel: p.dateLabel + suffix,
        pct: Math.max(4, (p.value / max) * 100),   // 4% floor so empty bars still hint at presence
        isLatest: i === trendPoints.length - 1,
      };
    });
  })();

  // Hero figures + trend direction shown above the chart so the user
  // doesn't have to interpret a line graph to understand "am I improving?"
  $: trendSummary = (() => {
    if (trendPoints.length < 2) return null;
    const first = trendPoints[0].value;
    const last  = trendPoints[trendPoints.length - 1].value;
    const delta = last - first;
    // "improving" = errors went down; "worsening" = errors went up.
    const direction: 'improving' | 'worsening' | 'flat' =
      Math.abs(delta) < 0.05 ? 'flat' : delta < 0 ? 'improving' : 'worsening';
    return {
      latest: last,
      delta: Math.abs(delta),
      direction,
    };
  })();

  function selectedBucketHasEnoughGames(b: TcBucket): boolean {
    const info = timeControls.find(t => t.bucket === b);
    return (info?.games_count ?? 0) >= MIN_GAMES_PER_BUCKET;
  }

  async function loadNarrative(opts: { force?: boolean } = {}) {
    if (!userId || narrativeLoading) return;
    narrativeLoading = true;
    narrativeError = '';
    try {
      const res = await authedFetch('/api/diagnosis/narrative', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ bucket: narrativeBucket, force: opts.force === true }),
      });
      if (!res.ok) {
        const b = await res.json().catch(() => ({}));
        throw new Error(b?.message ?? b?.error ?? `Narrative failed (${res.status})`);
      }
      narrative = await res.json();
    } catch (e: any) {
      narrativeError = e?.message ?? 'Narrative generation failed';
    } finally {
      narrativeLoading = false;
    }
  }

  // Forces a re-call to Claude even when a cached row exists for the current
  // signature. Used after prompt/copy changes when the user wants to see the
  // new output without waiting for their data fingerprint to shift.
  async function regenerateNarrative() {
    narrative = null;
    await loadNarrative({ force: true });
  }

  // Tab click handler — switches the active bucket and refetches if the
  // bucket has enough games. Server caches per (user, bucket, signature) so
  // repeat clicks are fast. Below-threshold buckets render an empty state
  // without an API call.
  async function selectBucket(b: TcBucket) {
    if (b === narrativeBucket) return;
    narrativeBucket = b;
    narrative = null;
    if (selectedBucketHasEnoughGames(b)) {
      await loadNarrative();
    }
  }

  async function startImport() {
    if (!userId) {
      showSignInModal();
      return;
    }
    const trimmed = username.trim();
    if (!trimmed) return;

    cancelled = false;
    phase = 'working';
    workStep = 'fetching';
    errorMsg = '';
    analysedSoFar = 0;
    totalToAnalyse = 0;
    currentGameLabel = `Fetching games for ${trimmed}…`;

    // Fan-fetch the three core time controls in parallel. Each call returns
    // up to maxGames for that perfType; collectively this guarantees the
    // diagnosis page has tabs for whichever TCs the user actually plays
    // without making them choose one upfront.
    const PERF_TYPES: Array<'bullet' | 'blitz' | 'rapid'> = ['bullet', 'blitz', 'rapid'];
    try {
      const platformLabel = platform === 'lichess' ? 'Lichess' : 'Chess.com';
      currentGameLabel = `Fetching ${platformLabel} games for ${trimmed} across all time controls…`;
      const results = await Promise.all(
        PERF_TYPES.map(async perfType => {
          const res = await fetch('/api/diagnosis/import', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              userId,
              platform,
              username: trimmed,
              maxGames,
              perfType,
            }),
          });
          if (!res.ok) {
            const body = await res.json().catch(() => ({}));
            throw new Error(body?.message ?? body?.error ?? `Import failed (${res.status})`);
          }
          return { perfType, body: await res.json() };
        }),
      );

      const haveAny = results.some(r => (r.body?.inserted ?? 0) + (r.body?.alreadyHad ?? 0) > 0);
      if (!haveAny) {
        throw new Error(`No games found for "${trimmed}" on ${platformLabel}.`);
      }

      // Pull the now-imported rows and run the analyse loop.
      await refreshState();
    } catch (e: any) {
      errorMsg = e?.message ?? 'Import failed';
      phase = 'error';
    }
  }

  async function analyseAll(toRun: GameRow[]) {
    if (!userId) return;
    phase = 'working';
    workStep = 'analysing';
    totalToAnalyse = toRun.length;
    analysedSoFar = 0;

    // Worker-pool: process games concurrently. Each worker pulls from the
    // shared queue. Concurrency should not exceed the server-side Stockfish
    // pool size (STOCKFISH_POOL_SIZE, default 3) — exceeding it just queues
    // server-side and wastes nothing but doesn't speed up either.
    const CONCURRENCY = 3;
    const queue = [...toRun];

    const runWorker = async () => {
      while (queue.length > 0 && !cancelled) {
        const g = queue.shift();
        if (!g) break;
        const opp = g.player_color === 'white' ? g.black_username : g.white_username;
        currentGameLabel = `Analysing vs ${opp} (${g.total_moves} moves) — ${analysedSoFar + 1}/${totalToAnalyse}`;
        try {
          const res = await fetch('/api/diagnosis/analyse', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ userId, gameId: g.id }),
          });
          if (!res.ok) {
            const body = await res.json().catch(() => ({}));
            console.error('[diagnosis] analyse failed:', body);
            // Skip this game rather than aborting the whole run.
          }
        } catch (e: any) {
          console.error('[diagnosis] analyse network error:', e?.message ?? e);
        }
        analysedSoFar++;
      }
    };

    const workerCount = Math.min(CONCURRENCY, toRun.length);
    await Promise.all(Array.from({ length: workerCount }, runWorker));

    // Refresh local view from DB to get the freshly-computed numbers.
    await refreshState();
  }

  function cancelRun() {
    cancelled = true;
    currentGameLabel = 'Cancelling…';
  }

  async function startOver() {
    if (!userId) return;
    if (!confirm('Delete all imported games and start fresh?')) return;
    const { error } = await supabase.from('diagnosis_games').delete().eq('user_id', userId);
    if (error) {
      errorMsg = error.message;
      phase = 'error';
      return;
    }
    games = [];
    phase = 'empty';
  }

  // Totals exposed to the bucket-pill "All games" badge. Everything else
  // about the games/moments arrays is consumed indirectly via the narrative
  // endpoint, which does its own aggregation server-side.
  $: totalGames = games.length;

  $: progressPct = totalToAnalyse > 0
    ? Math.round((analysedSoFar / totalToAnalyse) * 100)
    : (workStep === 'fetching' ? 5 : 0);

</script>

<svelte:window on:click={handleGlobalClick} />

<Navbar backHref="/" backLabel="Back" centerBrand={true} sticky={true} />

<div class="diag-page">
  <CoachNav />
  <div class="title-row">
    <h1>Diagnosis</h1>
    {#if phase === 'done' && streak && streak.current_streak > 0}
      <a class="streak-chip" href="/diagnosis/drill" title="Drill today to keep your streak alive">
        <span class="streak-flame">🔥</span>
        <strong>{streak.current_streak}</strong>
        <span class="streak-label">day streak</span>
        {#if drillsDueToday > 0}
          <span class="streak-due">· {drillsDueToday} due</span>
        {/if}
      </a>
    {:else if phase === 'done' && drillsDueToday > 0}
      <a class="streak-chip due-chip" href="/diagnosis/drill" title="Drill today to start a streak">
        <strong>{drillsDueToday}</strong>
        <span class="streak-label">drills due today</span>
      </a>
    {/if}
  </div>
  <p class="subtitle">Find the one specific thing holding your chess back.</p>

  {#if phase === 'loading'}
    <div class="card centered">
      <p class="muted">Loading…</p>
    </div>

  {:else if phase === 'empty' && !$currentUser}
    <div class="card centered">
      <p>You need to be signed in to use Diagnosis.</p>
      <button class="btn-primary" on:click={() => showSignInModal()}>Sign in</button>
    </div>

  {:else if phase === 'empty'}
    <div class="card">
      <p class="lead">
        To diagnose what's holding back your chess, we need to look at how you actually play.
        Pick your platform, paste your username, and we'll analyse your recent games.
      </p>

      <div class="field">
        <span class="field-label">Platform</span>
        <div class="platform-toggle">
          <button
            type="button"
            class="platform-btn"
            class:active={platform === 'lichess'}
            on:click={() => (platform = 'lichess')}
          >Lichess</button>
          <button
            type="button"
            class="platform-btn"
            class:active={platform === 'chesscom'}
            on:click={() => (platform = 'chesscom')}
          >Chess.com</button>
        </div>
      </div>

      <label class="field">
        <span class="field-label">
          {platform === 'lichess' ? 'Lichess' : 'Chess.com'} username
        </span>
        <input
          class="text-input"
          type="text"
          bind:value={username}
          placeholder={platform === 'lichess' ? 'e.g. jammy999' : 'e.g. magnuscarlsen'}
          on:keydown={e => e.key === 'Enter' && startImport()}
        />
      </label>

      <label class="field">
        <span class="field-label">Games per time control</span>
        <select class="text-input" bind:value={maxGames}>
          <option value={25}>25 each (~2 min)</option>
          <option value={50}>50 each (~5 min)</option>
          <option value={100}>100 each (~10 min)</option>
        </select>
        <span class="field-hint">
          We'll fetch your latest bullet, blitz, and rapid games so every tab
          on your diagnosis page is populated in one go.
        </span>
      </label>

      <button class="btn-primary" disabled={!username.trim()} on:click={startImport}>
        Analyse my games
      </button>

      <p class="fine-print">
        This only happens once. You can leave this page open and come back — progress is saved
        as each game finishes.
      </p>
    </div>

  {:else if phase === 'working'}
    <div class="card">
      <h2>
        {#if workStep === 'fetching'}
          Fetching your games…
        {:else}
          Analysing games — {analysedSoFar} of {totalToAnalyse} done
        {/if}
      </h2>
      <div class="progress-track">
        <div class="progress-fill" style="width: {progressPct}%"></div>
      </div>
      <p class="muted current-game">{currentGameLabel}</p>
      <p class="fine-print">
        We're walking every move at low engine depth, then re-checking the suspicious ones at
        higher depth. You can leave this page; analysis will resume next time you open it.
      </p>
      <button class="btn-ghost" on:click={cancelRun}>Cancel</button>
    </div>

  {:else if phase === 'done'}
    <!-- Time-control tabs. One tab per TC the user has games in — each one
         shows an independent diagnosis. Below-threshold buckets are still
         clickable so the user sees their distribution; the tab body
         switches to a "not enough data" state in that case. -->
    {#if timeControls.length > 0}
      <div class="tc-tabs">
        {#each timeControls as tc}
          <button
            class="tc-tab"
            class:active={narrativeBucket === tc.bucket}
            on:click={() => selectBucket(tc.bucket)}
          >
            <span class="tc-tab-name">{tc.bucket}</span>
            <span class="tc-tab-count">{tc.games_count} games</span>
          </button>
        {/each}
      </div>
    {/if}

    <!-- Re-engagement banner: surfaces above the diagnosis when there's new
         material to analyse. Doesn't count as a section — it disappears
         entirely the moment they've re-run. -->
    {#if narrative && hasNewGamesNudge}
      <div class="stale-banner fresh-banner">
        <div class="stale-banner-text">
          <strong>You've played {newGamesSinceLink} new games on {linkedPlatform === 'chesscom' ? 'Chess.com' : 'Lichess'}.</strong>
          <span>Re-run your diagnosis to see how your numbers have moved.</span>
        </div>
        <button class="stale-banner-btn" on:click={reanalyse}>
          Re-analyse {linkedUsername}
        </button>
      </div>
    {:else if narrative && isStale && inferredUsername}
      <div class="stale-banner">
        <div class="stale-banner-text">
          <strong>Your diagnosis is {daysSinceAnalysis} days old.</strong>
          <span>Re-run it against your latest games to see how the patterns have shifted.</span>
        </div>
        <button class="stale-banner-btn" on:click={reanalyse}>
          Re-analyse {inferredUsername}
        </button>
      </div>
    {/if}

    <!-- Single dark card wraps the whole diagnosis (headline + evidence +
         chart + fix). Per-TC tabs above swap its contents. -->
    {#if !bucketHasEnoughGames}
      <div class="card dx-card">
        <div class="dx-empty">
          <h2 class="dx-empty-title">Not enough data yet</h2>
          <p class="dx-empty-body">
            You've only played <strong>{selectedGameCount}</strong>
            {selectedBucketInfo?.bucket ?? 'matching'} game{selectedGameCount === 1 ? '' : 's'} so far.
            We need at least {MIN_GAMES_PER_BUCKET} to surface a reliable pattern —
            otherwise the "diagnosis" is just noise from a small sample.
          </p>
          <p class="dx-empty-body muted">
            Play a few more and re-run, or pick a different time control above.
          </p>
        </div>
      </div>
    {:else if narrative}
      <!-- ── RETURN VIEW ───────────────────────────────────────────────
           Shown when there's a prior diagnosis AND new material has been
           analysed since. The user already knows the "why you suck"
           story; what they want now is a report card — am I improving?
           — and the next batch of drills to attack. -->
      {#if isReturnView}
        <div class="card dx-card dx-return">
          <div class="dx-return-label">
            Since your last diagnosis{previousDateLabel ? ` on ${previousDateLabel}` : ''}
          </div>
          <h2 class="dx-return-headline">
            You're <span class="dx-return-trend trend-{trendLabel.replace(/\s+/g, '-')}">{trendLabel}</span>
          </h2>
          {#if narrative.progress_delta}
            <p class="dx-return-meta">
              We analysed another
              <strong>{narrative.progress_delta.new_moves_since_previous.toLocaleString()}</strong>
              {narrative.progress_delta.new_moves_since_previous === 1 ? 'move' : 'moves'}
              {#if narrative.progress_delta.new_games_since_previous > 0}
                across <strong>{narrative.progress_delta.new_games_since_previous}</strong>
                new {narrative.progress_delta.new_games_since_previous === 1 ? 'game' : 'games'}
              {/if}.
            </p>
          {/if}
          <p class="dx-return-body">{narrative.progress}</p>

          <!-- Toggle: re-reading the full diagnosis is a click away for
               anyone who wants it. Default closed on returns. -->
          <button
            type="button"
            class="dx-disclose-btn"
            on:click={() => (showFullDiagnosis = !showFullDiagnosis)}
          >
            {showFullDiagnosis ? '↑ Hide full diagnosis' : '↓ Show full diagnosis'}
          </button>
        </div>
      {/if}



      <!-- ── FIRST-TIME VIEW (also the expanded section for returners) ──
           The full coaching report: headline → evidence → fix advice. The
           drill CTA lives in its own card BELOW this block so it's the
           last thing on the page, matching "at the bottom the link to
           practice your previous detected blunders". -->
      {#if showFullDiagnosis}
        <div class="card dx-card">
          <div class="dx-eyebrow">Your diagnosis · {narrativeBucket} · {selectedGameCount} games</div>
          <h2 class="dx-headline">{narrative.headline}</h2>
          <p class="dx-summary">{narrative.summary}</p>
          {#if narrative.sample_warning}
            <p class="dx-sample-warning">{narrative.sample_warning}</p>
          {/if}

          <!-- Context that isn't a tag (phase, opening) — the tag counts
               themselves live once, as bars, in the patterns card. -->
          {#if contextEvidence.length > 0}
            <ul class="dx-context">
              {#each contextEvidence.slice(0, 2) as item}
                <li class="dx-context-row">
                  <span class="dx-context-label">{item.label}</span>
                  <span class="dx-context-text">{item.text}</span>
                </li>
              {/each}
            </ul>
          {/if}


          <!-- The facts: every error pattern, once, as count + share. -->
          {#if patternChart.length > 0 && patternChartTotal > 0}
            <div class="dx-facts">
              <div class="dx-eyebrow">The facts · {patternChartTotal} serious errors</div>
              <div class="dx-chart">
                {#each patternChart as row}
                  {@const pct = patternChartTotal > 0 ? row.count / patternChartTotal : 0}
                  {@const desc = TAG_DESCRIPTIONS[row.tag]}
                  <div class="dx-chart-row" class:tooltip-open={openTooltipTag === row.tag}>
                    <button
                      type="button"
                      class="dx-chart-label"
                      aria-describedby={desc ? `tip-${row.tag}` : undefined}
                      on:click={() => toggleTooltip(row.tag)}
                    >
                      {row.label}
                      {#if desc}<span class="dx-chart-info" aria-hidden="true">?</span>{/if}
                    </button>
                    <div class="dx-chart-bar">
                      <div
                        class="dx-chart-fill"
                        style="width: {Math.round(pct * 100)}%;"
                      ></div>
                    </div>
                    <span class="dx-chart-pct">{row.count} · {Math.round(pct * 100)}%</span>
                    {#if desc}
                      <div
                        id={`tip-${row.tag}`}
                        role="tooltip"
                        class="dx-chart-tooltip"
                      >{desc}</div>
                    {/if}
                  </div>
                {/each}
              </div>
            </div>
          {/if}

          <div class="dx-fix">
            <div class="dx-eyebrow dx-fix-label">What to fix</div>
            <div class="dx-fix-action">{narrative.next_action}</div>
            <p class="dx-fix-followup">
              After another <strong>{NEW_GAMES_THRESHOLD}+</strong> games, re-run the
              diagnosis to see how the pattern has shifted.
            </p>
          </div>
        </div>
      {/if}


      <!-- The action: one button, right under the diagnosis. -->
      <a class="dx-drill-cta" href="/diagnosis/drill">
        <span class="dx-drill-cta-main">
          Drill your blunders
          {#if drillsDueToday > 0}
            <span class="dx-drill-cta-count">{drillsDueToday} due today</span>
          {/if}
        </span>
        <span class="dx-drill-cta-sub">
          Every position is a mistake from your own games — spaced repetition until you stop making it.
          {#if streak && streak.current_streak > 0}🔥 {streak.current_streak}-day streak.{/if}
        </span>
        <span class="dx-drill-cta-arrow">→</span>
      </a>

      <!-- Long-term progress chart. Renders as a line if there are enough
           snapshots; otherwise as a placeholder explaining when the chart
           will start showing data. Same card in both views — the question
           "am I getting better over time?" is universal. -->
      <div class="card dx-trend-card">
        <div class="dx-trend-head">
          <div>
            <div class="dx-eyebrow">Long-term trend</div>
            <div class="dx-trend-sub">Errors per game · lower is better</div>
          </div>
          <div class="dx-trend-bucket">{narrativeBucket}</div>
        </div>

        {#if hasTrendChart && trendSummary}
          <!-- Hero row: spell out the numeric answer before showing the
               chart, so the user doesn't have to read the line to know
               whether they're improving. -->
          <div class="dx-trend-hero">
            <div class="dx-trend-hero-now">
              <span class="dx-trend-hero-value">{trendSummary.latest.toFixed(2)}</span>
              <span class="dx-trend-hero-unit">errors / game now</span>
            </div>
            <div class="dx-trend-hero-delta dx-trend-{trendSummary.direction}">
              {#if trendSummary.direction === 'improving'}
                ↓ {trendSummary.delta.toFixed(2)} since first diagnosis
              {:else if trendSummary.direction === 'worsening'}
                ↑ {trendSummary.delta.toFixed(2)} since first diagnosis
              {:else}
                Flat vs first diagnosis
              {/if}
            </div>
          </div>

          <!-- Bar list: one row per diagnosis. Date sits in a fixed left
               column so values align; bar grows to the right with the
               value printed at the end. Latest row picks up the trend
               colour so the user reads the verdict at a glance without
               having to compare bar lengths. -->
          <ul class="dx-trend-bars">
            {#each trendRows as row}
              <li
                class="dx-trend-bar-row"
                class:is-latest={row.isLatest}
                class:trend-improving={row.isLatest && trendSummary?.direction === 'improving'}
                class:trend-worsening={row.isLatest && trendSummary?.direction === 'worsening'}
              >
                <span class="dx-trend-bar-date">{row.dateLabel}</span>
                <span class="dx-trend-bar-track">
                  <span class="dx-trend-bar-fill" style="width: {row.pct}%"></span>
                </span>
                <span class="dx-trend-bar-value">{row.value.toFixed(2)}</span>
              </li>
            {/each}
          </ul>
        {:else if !hasTrendChart}
          <div class="dx-trend-placeholder">
            <p class="dx-trend-placeholder-body">
              Your long-term trend chart unlocks after
              <strong>{MIN_TREND_POINTS} diagnoses</strong>.
              {#if trendPoints.length === 0}
                Run your first diagnosis to start the timeline.
              {:else if trendPoints.length === 1}
                You've got <strong>1</strong> snapshot — re-diagnose <strong>{MIN_TREND_POINTS - 1}</strong> more times to fill it in.
              {:else}
                You've got <strong>{trendPoints.length}</strong> snapshots — one more diagnosis and the chart appears.
              {/if}
            </p>
            <p class="dx-trend-placeholder-hint">
              Play <strong>{NEW_GAMES_THRESHOLD}+</strong> more games between diagnoses so each snapshot reflects fresh material.
            </p>
          </div>
        {/if}
      </div>


    {:else if narrativeLoading}
      <div class="card dx-card">
        <p class="muted">Reading your patterns…</p>
      </div>
    {:else if narrativeError}
      {@const isQuota = /quota_exceeded/i.test(narrativeError)}
      <div class="card dx-card">
        {#if isQuota}
          <p class="dx-quota-title">You've used your free diagnosis.</p>
          <p class="muted">Free accounts get one diagnosis. Upgrade to Premium to generate a fresh one whenever your games change.</p>
          <a class="btn-primary" href="/pricing">Upgrade to Premium →</a>
        {:else}
          <p class="muted">Couldn't generate your diagnosis right now. Try again in a moment.</p>
          <button class="btn-ghost" on:click={() => loadNarrative()}>Try again</button>
        {/if}
      </div>
    {/if}

    <!-- Subtle footer links — re-import flow and a "regenerate this
         diagnosis" escape hatch that bypasses the cache. Regenerate only
         shows when a narrative is currently displayed (no point clicking
         it on an empty / errored state). -->
    <div class="dx-footer">
      {#if narrative}
        <button
          type="button"
          class="dx-footer-link"
          on:click={regenerateNarrative}
          disabled={narrativeLoading}
        >
          {narrativeLoading ? 'Regenerating…' : 'Regenerate diagnosis'}
        </button>
        <span class="dx-footer-sep">·</span>
      {/if}
      <button type="button" class="dx-footer-link" on:click={startOver}>
        Import different games
      </button>
    </div>

  {:else if phase === 'error'}
    <div class="card">
      <h2 class="error-title">Something went wrong</h2>
      <p>{errorMsg}</p>
      <button class="btn-primary" on:click={() => { errorMsg = ''; bootstrap(); }}>Try again</button>
    </div>
  {/if}
</div>

<style>
  .diag-page {
    max-width: 720px;
    margin: 0 auto;
    padding: 24px 16px 80px;
    color: #fff;
    font-family: system-ui, -apple-system, sans-serif;
  }
  h1 {
    font-size: 32px;
    margin: 8px 0 4px;
  }
  .title-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
  }
  .streak-chip {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 6px 12px;
    background: rgba(251, 146, 60, 0.08);
    border: 1px solid rgba(251, 146, 60, 0.3);
    border-radius: 999px;
    color: #ddd;
    text-decoration: none;
    font-size: 14px;
    transition: background 0.15s, border-color 0.15s;
  }
  .streak-chip:hover {
    background: rgba(251, 146, 60, 0.16);
    border-color: rgba(251, 146, 60, 0.55);
  }
  .streak-chip strong { color: #fb923c; font-size: 15px; }
  .streak-flame { font-size: 15px; }
  .streak-label { color: #aaa; }
  .streak-due { color: #44cc44; font-weight: 600; }
  /* No-streak variant: same shape, green accent — "you have work waiting"
     without implying a streak the user hasn't earned yet. */
  .streak-chip.due-chip {
    background: rgba(68, 204, 68, 0.08);
    border-color: rgba(68, 204, 68, 0.3);
  }
  .streak-chip.due-chip:hover {
    background: rgba(68, 204, 68, 0.16);
    border-color: rgba(68, 204, 68, 0.55);
  }
  .streak-chip.due-chip strong { color: #44cc44; }
  .subtitle {
    color: #aaa;
    margin: 0 0 24px;
    font-size: 15px;
  }
  .card {
    background: #141413;
    border: 1px solid #2a2a28;
    border-radius: 12px;
    padding: 20px;
    margin-bottom: 16px;
  }
  .card.centered { text-align: center; }
  /* Time-control tabs. Underline-style, one per TC the user has games in.
     Each tab is independently selectable and renders its own diagnosis. */
  .tc-tabs {
    display: flex;
    gap: 4px;
    margin: 0 0 14px;
    border-bottom: 1px solid #1f1f1d;
    overflow-x: auto;
  }
  .tc-tab {
    flex: 1;
    min-width: 110px;
    background: transparent;
    border: none;
    border-bottom: 2px solid transparent;
    padding: 12px 6px 14px;
    color: #6b7280;
    font-family: inherit;
    cursor: pointer;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 2px;
    transition: color 0.15s, border-color 0.15s;
    margin-bottom: -1px;
  }
  .tc-tab:hover { color: #d1d5db; }
  .tc-tab.active {
    color: #fff;
    border-bottom-color: #44cc44;
  }
  .tc-tab-name {
    font-size: 15px;
    font-weight: 600;
    text-transform: capitalize;
  }
  .tc-tab-count {
    font-size: 12px;
    color: #6b7280;
    font-variant-numeric: tabular-nums;
  }
  .tc-tab.active .tc-tab-count { color: #9ca3af; }

  /* Weakness profile head: radar + mastery list combo. */
  /* Diagnosis card: single dark surface that contains the whole report for
     the selected time control. Header → evidence → chart → fix → footnote. */
  .dx-card {
    background: #0f0f0e;
    border-color: #1f1f1d;
    padding: 28px;
  }
  .dx-quota-title {
    font-size: 1.15rem;
    font-weight: 700;
    color: #f0f0ec;
    margin: 0 0 10px;
  }
  .dx-card .btn-primary {
    display: inline-block;
    margin-top: 14px;
    text-decoration: none;
  }
  .dx-headline {
    font-size: 24px;
    line-height: 1.25;
    color: #fff;
    margin: 0 0 10px;
    font-weight: 700;
    letter-spacing: -0.3px;
  }
  .dx-summary {
    font-size: 15px;
    line-height: 1.65;
    color: #e5e7eb;
    margin: 0 0 18px;
    font-weight: 400;
  }

  /* One header voice for every panel. */
  .dx-eyebrow {
    font-size: 10.5px;
    font-weight: 800;
    letter-spacing: 1.4px;
    text-transform: uppercase;
    color: #6b7280;
    margin-bottom: 10px;
  }

  .dx-facts { margin: 0 0 20px; }

  /* The drill CTA: the single action, full width, right under the facts. */
  .dx-drill-cta {
    position: relative;
    display: block;
    margin: 16px 0 0;
    padding: 18px 48px 18px 20px;
    background: linear-gradient(145deg, #16211a, #121a14);
    border: 1px solid rgba(68, 204, 68, 0.3);
    border-radius: 12px;
    text-decoration: none;
    color: inherit;
    transition: border-color 0.2s, transform 0.2s;
  }
  .dx-drill-cta:hover { border-color: rgba(68, 204, 68, 0.6); transform: translateY(-2px); }
  .dx-drill-cta-main {
    display: flex;
    align-items: center;
    gap: 10px;
    font-size: 17px;
    font-weight: 800;
    color: #fff;
  }
  .dx-drill-cta-count {
    font-size: 11px;
    font-weight: 800;
    letter-spacing: 0.4px;
    text-transform: uppercase;
    color: #44cc44;
    background: rgba(68, 204, 68, 0.12);
    border: 1px solid rgba(68, 204, 68, 0.3);
    border-radius: 999px;
    padding: 3px 10px;
  }
  .dx-drill-cta-sub {
    display: block;
    margin-top: 6px;
    font-size: 13px;
    line-height: 1.5;
    color: #9ca3af;
  }
  .dx-drill-cta-arrow {
    position: absolute;
    right: 20px;
    top: 50%;
    transform: translateY(-50%);
    font-size: 20px;
    color: #44cc44;
    font-weight: 800;
  }




  /* Context rows: phase / opening facts, one line each. */
  .dx-context {
    list-style: none;
    margin: 0 0 18px;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  .dx-context-row {
    display: flex;
    gap: 10px;
    align-items: baseline;
    font-size: 13.5px;
    line-height: 1.5;
    color: #d1d5db;
  }
  .dx-context-label {
    flex-shrink: 0;
    font-size: 10.5px;
    font-weight: 800;
    letter-spacing: 1px;
    text-transform: uppercase;
    color: #9ca3af;
  }
  .dx-sample-warning {
    color: #c9a849;
    font-size: 13px;
    font-style: italic;
    margin: -8px 0 16px;
  }


  /* Pattern bar chart: horizontal bars, percentages on the right, all green.
     Sits below the "What to fix" block as supporting reference data. The
     top margin + the heading's own top space gives it breathing room from
     whatever section came before — without that gap the chart head reads
     as part of the previous block. */
  .dx-chart {
    margin: 12px 0 0;
  }
  .dx-chart-row {
    display: grid;
    grid-template-columns: 110px 1fr 64px;
    align-items: center;
    gap: 12px;
    margin-bottom: 10px;
    font-size: 13px;
    position: relative;
  }
  .dx-chart-row:last-child { margin-bottom: 0; }
  /* Label-as-button: looks like text but is interactive. Tap toggles the
     popover; hover shows it too (CSS :hover below) so desktop never needs
     a click. Underline-on-hover signals "this is informational". */
  .dx-chart-label {
    background: none;
    border: none;
    padding: 0;
    color: #e5e7eb;
    font-size: 13px;
    font-family: inherit;
    text-align: left;
    cursor: help;
    display: inline-flex;
    align-items: center;
    gap: 5px;
  }
  .dx-chart-label:hover { color: #fff; }
  .dx-chart-info {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 14px;
    height: 14px;
    border-radius: 999px;
    background: #1f1f1d;
    color: #6b7280;
    font-size: 10px;
    font-weight: 700;
    transition: background 0.15s, color 0.15s;
  }
  .dx-chart-label:hover .dx-chart-info {
    background: #2a2a28;
    color: #e5e7eb;
  }
  /* Tooltip: positioned absolutely so it doesn't push the row layout.
     Hidden by default, visible on row :hover OR when JS adds .tooltip-open
     (mobile tap). */
  .dx-chart-tooltip {
    position: absolute;
    top: calc(100% + 6px);
    left: 0;
    right: 0;
    z-index: 5;
    background: #1a1a18;
    border: 1px solid #2a2a28;
    border-radius: 8px;
    padding: 10px 12px;
    font-size: 12.5px;
    line-height: 1.5;
    color: #d1d5db;
    box-shadow: 0 6px 24px rgba(0, 0, 0, 0.45);
    opacity: 0;
    pointer-events: none;
    transform: translateY(-4px);
    transition: opacity 0.15s, transform 0.15s;
  }
  /* Desktop: hover the row → reveal. Mobile: handled by .tooltip-open. */
  @media (hover: hover) {
    .dx-chart-row:hover .dx-chart-tooltip {
      opacity: 1;
      transform: translateY(0);
    }
  }
  .dx-chart-row.tooltip-open .dx-chart-tooltip {
    opacity: 1;
    transform: translateY(0);
  }
  .dx-chart-bar {
    height: 8px;
    background: #1a1a18;
    border-radius: 999px;
    overflow: hidden;
  }
  .dx-chart-fill {
    height: 100%;
    background: linear-gradient(90deg, #44cc44 0%, #6be36b 100%);
    border-radius: 999px;
    transition: width 0.3s ease;
  }
  .dx-chart-pct {
    color: #44cc44;
    font-weight: 600;
    font-variant-numeric: tabular-nums;
    text-align: right;
  }

  /* Fix card: green-accented, but now informational only — the CTA below
     is the clickable thing. Static (no hover transform) so the user
     doesn't expect the whole card to be a link. */
  .dx-fix {
    display: block;
    padding: 18px 20px;
    background: #161615;
    border: 1px solid rgba(68, 204, 68, 0.3);
    border-left: 3px solid #44cc44;
    border-radius: 10px;
  }
  .dx-fix-label {
    font-size: 11px;
    font-weight: 800;
    letter-spacing: 1.8px;
    text-transform: uppercase;
    color: #44cc44;
    margin-bottom: 8px;
  }
  .dx-fix-action {
    font-size: 16px;
    font-weight: 500;
    line-height: 1.5;
    color: #fff;
  }
  /* Follow-up nudge inside the fix card: closes the diagnosis → play →
     re-diagnose loop. Quieter than the main action above — divider +
     muted colour so it reads as a secondary note. */
  .dx-fix-followup {
    margin: 12px 0 0;
    padding-top: 12px;
    border-top: 1px solid rgba(68, 204, 68, 0.18);
    font-size: 13px;
    line-height: 1.55;
    color: #9ca3af;
  }
  .dx-fix-followup strong {
    color: #44cc44;
    font-variant-numeric: tabular-nums;
    font-weight: 700;
  }
  /* ── Return-view card ────────────────────────────────────────────────
     Shown when a previous diagnosis exists AND new games have been
     analysed since. Replaces the headline + summary stack with a
     report-card frame: tiny date label, big verdict, supporting line,
     LLM-written explanation. */
  .dx-return {
    padding: 24px 28px;
  }
  .dx-return-label {
    font-size: 11px;
    font-weight: 800;
    letter-spacing: 1.6px;
    text-transform: uppercase;
    color: #6b7280;
    margin-bottom: 10px;
  }
  .dx-return-headline {
    margin: 0 0 8px;
    font-size: 28px;
    line-height: 1.2;
    font-weight: 700;
    color: #fff;
    letter-spacing: -0.4px;
  }
  .dx-return-trend.trend-improving    { color: #44cc44; }
  .dx-return-trend.trend-regressing   { color: #ef6b6b; }
  .dx-return-trend.trend-holding-steady { color: #fbbf24; }
  .dx-return-meta {
    margin: 0 0 14px;
    font-size: 13.5px;
    line-height: 1.55;
    color: #9ca3af;
  }
  .dx-return-meta strong {
    color: #e5e7eb;
    font-variant-numeric: tabular-nums;
    font-weight: 700;
  }
  .dx-return-body {
    margin: 0;
    font-size: 15px;
    line-height: 1.65;
    color: #e5e7eb;
  }

  /* Bottom action card — the drill CTA, surfaced as its own block so it's
     the last meaningful thing on the page. Green-accented and large
     enough to read as "the next thing to do". */

  /* Disclosure toggle: tiny, neutral, sits between the return card and
     the (collapsed) full diagnosis. No visual weight — its job is to
     stay out of the way until needed. */
  .dx-disclose-btn {
    background: none;
    border: none;
    color: #6b7280;
    font-size: 13px;
    cursor: pointer;
    font-family: inherit;
    padding: 6px 10px;
    transition: color 0.15s;
  }
  .dx-disclose-btn:hover { color: #e5e7eb; }

  /* ── Long-term trend card ────────────────────────────────────────────
     Visual companion to "am I improving?" — one line, dots at each
     diagnosis snapshot, errors-per-game on the y-axis (lower = better).
     Card style mirrors .dx-card so it sits naturally in the stack. */
  .dx-trend-card {
    margin-top: 12px;
    padding: 20px 24px;
  }
  .dx-trend-head {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    margin-bottom: 16px;
    gap: 12px;
  }
  .dx-trend-sub {
    margin-top: 3px;
    font-size: 11.5px;
    color: #6b7280;
  }
  .dx-trend-bucket {
    font-size: 11px;
    font-weight: 700;
    letter-spacing: 1.2px;
    text-transform: uppercase;
    color: #6b7280;
    padding: 4px 10px;
    border: 1px solid #1f1f1d;
    border-radius: 999px;
  }

  /* Hero row: leads the eye with the numeric answer before the chart.
     Big "X errors / game now" plus a coloured trend delta so the user
     reads the verdict without interpreting the line. */
  .dx-trend-hero {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 16px;
    margin-bottom: 14px;
    padding-bottom: 14px;
    border-bottom: 1px solid #1f1f1d;
    flex-wrap: wrap;
  }
  .dx-trend-hero-value {
    font-size: 30px;
    font-weight: 800;
    color: #fff;
    font-variant-numeric: tabular-nums;
    letter-spacing: -0.5px;
  }
  .dx-trend-hero-unit {
    font-size: 12px;
    color: #9ca3af;
    margin-left: 8px;
    text-transform: lowercase;
  }
  .dx-trend-hero-delta {
    font-size: 13px;
    font-weight: 700;
    font-variant-numeric: tabular-nums;
  }
  .dx-trend-improving { color: #44cc44; }
  .dx-trend-worsening { color: #ef6b6b; }
  .dx-trend-flat      { color: #9ca3af; }

  /* Bar list — each row is one diagnosis. Grid columns line up so dates,
     bars and values stay in tidy vertical columns no matter how many
     rows there are. */
  .dx-trend-bars {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  .dx-trend-bar-row {
    display: grid;
    grid-template-columns: 64px 1fr 56px;
    align-items: center;
    gap: 14px;
    padding: 8px 10px;
    border-radius: 6px;
    transition: background 0.15s;
  }
  .dx-trend-bar-row.is-latest {
    background: rgba(255, 255, 255, 0.02);
    border: 1px solid #1f1f1d;
    padding-top: 9px;
    padding-bottom: 9px;
  }
  .dx-trend-bar-date {
    font-size: 12.5px;
    color: #9ca3af;
    font-variant-numeric: tabular-nums;
  }
  .dx-trend-bar-track {
    position: relative;
    height: 12px;
    background: #1a1a18;
    border-radius: 999px;
    overflow: hidden;
  }
  .dx-trend-bar-fill {
    display: block;
    height: 100%;
    /* Past rows are neutral history — bright green everywhere implied every
       old diagnosis was "good". Only the latest row carries a verdict colour. */
    background: #4b4b45;
    border-radius: 999px;
    transition: width 0.3s ease;
  }
  /* Latest-row colour swap: bar takes the trend direction colour so the
     user reads "worse" / "better" off the row without scanning numbers. */
  .dx-trend-bar-row.is-latest.trend-worsening .dx-trend-bar-fill { background: #ef6b6b; }
  .dx-trend-bar-row.is-latest.trend-improving .dx-trend-bar-fill { background: #44cc44; }
  .dx-trend-bar-value {
    font-size: 13.5px;
    font-weight: 700;
    color: #e5e7eb;
    font-variant-numeric: tabular-nums;
    text-align: right;
  }
  .dx-trend-bar-row.is-latest .dx-trend-bar-value { color: #fff; }
  .dx-trend-bar-row.is-latest.trend-worsening .dx-trend-bar-value { color: #ef6b6b; }
  .dx-trend-bar-row.is-latest.trend-improving .dx-trend-bar-value { color: #44cc44; }

  /* Placeholder shown when the user has fewer than the minimum snapshots.
     Stays inside the same card frame so the eventual chart drops in
     without the layout shifting around it. */
  .dx-trend-placeholder {
    border: 1px dashed #2a2a28;
    border-radius: 8px;
    padding: 18px;
    background: #131311;
  }
  .dx-trend-placeholder-body {
    margin: 0 0 8px;
    font-size: 14px;
    line-height: 1.55;
    color: #e5e7eb;
  }
  .dx-trend-placeholder-body strong {
    color: #44cc44;
    font-variant-numeric: tabular-nums;
    font-weight: 700;
  }
  .dx-trend-placeholder-hint {
    margin: 0;
    font-size: 12.5px;
    line-height: 1.5;
    color: #9ca3af;
  }
  .dx-trend-placeholder-hint strong {
    color: #e5e7eb;
    font-variant-numeric: tabular-nums;
    font-weight: 700;
  }

  /* Below-threshold empty state for a time control with <10 games. */
  .dx-empty { text-align: left; }
  .dx-empty-title {
    margin: 0 0 12px;
    color: #fff;
    font-size: 22px;
  }
  .dx-empty-body {
    margin: 0 0 10px;
    font-size: 15px;
    line-height: 1.6;
    color: #e5e7eb;
  }
  .dx-empty-body.muted { color: #9ca3af; font-size: 14px; }

  /* Footer link: deliberately subtle — the diagnosis is the page, the
     escape hatch is secondary. Centred so it doesn't compete with any
     of the content above. */
  .dx-footer {
    margin: 20px 0 0;
    text-align: center;
  }
  .dx-footer-link {
    background: none;
    border: none;
    color: #6b7280;
    font-size: 13px;
    cursor: pointer;
    font-family: inherit;
    padding: 6px 10px;
    transition: color 0.15s;
  }
  .dx-footer-link:hover { color: #e5e7eb; text-decoration: underline; }
  .dx-footer-link:disabled { opacity: 0.5; cursor: progress; text-decoration: none; }
  .dx-footer-sep { color: #3a3a38; margin: 0 4px; }

  h2 {
    margin: 0 0 12px;
    font-size: 18px;
  }
  .lead {
    font-size: 16px;
    line-height: 1.5;
    margin: 0 0 18px;
    color: #ddd;
  }
  .muted { color: #888; }
  .fine-print {
    color: #777;
    font-size: 13px;
    margin: 12px 0 0;
    line-height: 1.5;
  }
  .field {
    display: block;
    margin: 12px 0;
  }
  .field-label {
    display: block;
    font-size: 13px;
    color: #aaa;
    margin-bottom: 6px;
  }
  .field-hint {
    display: block;
    margin-top: 6px;
    font-size: 12px;
    line-height: 1.5;
    color: #6b7280;
  }
  /* Two-button segmented control for platform selection. Inactive button is
     muted; active picks up the green accent that signals "this is your
     choice". */
  .platform-toggle {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 0;
    background: #0a0a09;
    border: 1px solid #333;
    border-radius: 8px;
    padding: 4px;
  }
  .platform-btn {
    background: transparent;
    border: none;
    color: #888;
    font-size: 14px;
    font-weight: 600;
    font-family: inherit;
    padding: 9px 12px;
    border-radius: 6px;
    cursor: pointer;
    transition: background 0.15s, color 0.15s;
  }
  .platform-btn:hover { color: #ddd; }
  .platform-btn.active {
    background: rgba(68, 204, 68, 0.15);
    color: #44cc44;
  }
  .text-input {
    width: 100%;
    background: #0a0a09;
    border: 1px solid #333;
    border-radius: 8px;
    padding: 10px 12px;
    color: #fff;
    font-size: 15px;
    font-family: inherit;
  }
  .text-input:focus {
    outline: none;
    border-color: #44cc44;
  }
  .btn-primary {
    background: #44cc44;
    color: #0a0a09;
    border: none;
    border-radius: 8px;
    padding: 12px 20px;
    font-size: 15px;
    font-weight: 600;
    cursor: pointer;
    margin-top: 8px;
  }
  .btn-primary:disabled {
    opacity: 0.4;
    cursor: not-allowed;
  }
  .btn-ghost {
    background: transparent;
    color: #aaa;
    border: 1px solid #333;
    border-radius: 8px;
    padding: 8px 14px;
    font-size: 14px;
    cursor: pointer;
  }
  .btn-ghost:hover { color: #fff; border-color: #555; }

  .progress-track {
    background: #2a2a28;
    height: 8px;
    border-radius: 999px;
    overflow: hidden;
    margin: 8px 0;
  }
  .progress-fill {
    background: #44cc44;
    height: 100%;
    transition: width 0.2s ease;
  }
  .current-game {
    font-size: 14px;
    margin: 8px 0 0;
  }

  .error-title { color: #ff6644; }

  /* Stale-diagnosis banner: amber accent because it's an attention nudge,
     not an error. Sits above the action stack so it can't be missed. */
  .stale-banner {
    display: flex; align-items: center; justify-content: space-between;
    gap: 16px; padding: 14px 18px; margin-bottom: 12px;
    background: rgba(251, 191, 36, 0.06);
    border: 1px solid rgba(251, 191, 36, 0.3);
    border-left: 3px solid #fbbf24;
    border-radius: 10px;
  }
  .stale-banner-text { display: flex; flex-direction: column; gap: 3px; font-size: 13px; }
  .stale-banner-text strong { color: #fbbf24; font-size: 12px; letter-spacing: 0.5px; }
  .stale-banner-text span { color: #ccc; }
  .stale-banner-btn {
    background: rgba(251, 191, 36, 0.15);
    border: 1px solid rgba(251, 191, 36, 0.4);
    color: #fbbf24; font-weight: 600; font-size: 13px;
    padding: 8px 14px; border-radius: 8px;
    cursor: pointer; font-family: inherit; flex-shrink: 0;
    transition: background 0.15s, border-color 0.15s;
  }
  .stale-banner-btn:hover {
    background: rgba(251, 191, 36, 0.25);
    border-color: rgba(251, 191, 36, 0.65);
  }
  /* Fresh-games variant: green accent, because it's a positive trigger
     ("you played") rather than a passive time-out. */
  .stale-banner.fresh-banner {
    background: rgba(68, 204, 68, 0.06);
    border-color: rgba(68, 204, 68, 0.3);
    border-left-color: #44cc44;
  }
  .fresh-banner .stale-banner-text strong { color: #44cc44; }
  .fresh-banner .stale-banner-btn {
    background: rgba(68, 204, 68, 0.15);
    border-color: rgba(68, 204, 68, 0.4);
    color: #44cc44;
  }
  .fresh-banner .stale-banner-btn:hover {
    background: rgba(68, 204, 68, 0.25);
    border-color: rgba(68, 204, 68, 0.65);
  }
  @media (max-width: 600px) {
    .stale-banner { flex-direction: column; align-items: flex-start; }
    .stale-banner-btn { align-self: stretch; }
  }

</style>
