<script lang="ts">
  // /diagnosis/drill — bite-sized trainer built from the user's OWN blunder
  // positions. Each card is a position where they previously blundered; they
  // get one attempt to find the move the engine preferred (best_move).
  //
  // Query params:
  //   ?momentId=<uuid> — start with this specific moment first (deep-link from
  //                      a diagnosis evidence example). Other top moments are
  //                      appended afterwards so the drill has continuity.
  //   ?tag=<name>      — filter to moments carrying that tactical tag
  //   ?state=<name>    — filter to moments where position_state matched
  //   ?limit=<n>       — max drills (default 10)
  //
  // Uses the chessground board directly. No engine call — we're grading against
  // the SAN we already stored in diagnosis_moments.best_move.

  import { onMount, onDestroy, tick } from 'svelte';
  import { page } from '$app/state';
  import { Chess } from 'chess.js';
  import { Chessground } from 'chessground';
  import type { Api } from 'chessground/api';
  import type { Key } from 'chessground/types';
  import { supabase } from '$lib/supabase';
  import { authedFetch } from '$lib/authedFetch';
  import { currentUser } from '$lib/stores/auth';
  import Navbar from '$lib/components/Navbar.svelte';
  import '$lib/styles/theme.css';
  import '$lib/chessground.base.css';
  import '$lib/chessground.cburnett.css';
  import '$lib/chessground.custom.css';
  import '$lib/styles/board-theme.css';  // paints the cg-board square background

  interface MomentGame {
    id: string;
    white_username: string;
    black_username: string;
    white_rating: number | null;
    black_rating: number | null;
    result: string;
    played_at: string | null;
    opening_name: string | null;
    player_color: 'white' | 'black';
    platform: string;
  }
  interface Moment {
    id: string;
    game_id: string;
    move_number: number;
    played_move: string;
    best_move: string;            // we filter rows with non-null best_move
    moment_type: string;
    position_state: string | null;
    game_phase: string | null;
    win_change_pct: number;
    fen_before: string;
    tags: string[] | null;
    game?: MomentGame | null;     // attached by the queue endpoint / attachGames
    // Bonus training-sequence steps injected after a real moment is revealed
    // (spec: contrast position / transfer puzzle) — see maybeInjectBonusDrills().
    // Not a real diagnosis_moments row: no SR bookkeeping, no "Show me why".
    synthetic?: 'contrast' | 'transfer';
    changedFact?: string;
    teachingRule?: string;
  }

  // Which game is this blunder from? Opponent + result + date, from the
  // user's perspective.
  function gameContext(m: Moment): { opponent: string; rating: number | null; outcome: string; date: string; opening: string | null } | null {
    const g = m.game;
    if (!g) return null;
    const userWhite = g.player_color === 'white';
    const opponent = userWhite ? g.black_username : g.white_username;
    const rating = userWhite ? g.black_rating : g.white_rating;
    const outcome =
      g.result === '1/2-1/2' ? 'drew'
      : g.result === '*' ? ''
      : (g.result === '1-0') === userWhite ? 'won' : 'lost';
    const d = g.played_at ? new Date(g.played_at) : null;
    const date = d && !Number.isNaN(d.getTime())
      ? d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
      : '';
    const opening = (g.opening_name ?? '').split(/[:,]/)[0].trim() || null;
    return { opponent, rating, outcome, date, opening };
  }

  // Manual-filter mode bypasses the queue endpoint, so fetch the source
  // games separately and attach them (same shape the endpoint returns).
  async function attachGames(moments: Moment[]): Promise<Moment[]> {
    const ids = [...new Set(moments.map(m => m.game_id))];
    if (ids.length === 0) return moments;
    const { data } = await supabase
      .from('diagnosis_games')
      .select('id, white_username, black_username, white_rating, black_rating, result, played_at, opening_name, player_color, platform')
      .in('id', ids);
    const byId = new Map(((data ?? []) as MomentGame[]).map(g => [g.id, g]));
    return moments.map(m => ({ ...m, game: byId.get(m.game_id) ?? null }));
  }

  // Hoisted up so the cache interface below can reference it without a
  // forward declaration. Same shape as the original definition further down.
  type PvStep = { san: string; fen: string; from: Key; to: Key };

  // Per-moment cache so navigating between drills and back doesn't wipe
  // the user's "Show me why" explanation or attempt result. Lives for the
  // page lifetime — no DB persistence — but that's enough to fix the
  // "switch drill, click back, lose the panel" complaint.
  interface DrillCache {
    attemptSan: string | null;
    isCorrect: boolean;
    revealed: boolean;
    pv: PvStep[];
    eval: { cp?: number; mate?: number } | null;
    explanation: string;
    exploreStepIdx: number;
  }
  const momentCache = new Map<string, DrillCache>();
  // Correct answers needed to retire a card (mirror of srSchedule.ts).
  const SRG = 4;

  type Status = 'loading' | 'ready' | 'graded' | 'done' | 'error' | 'noauth' | 'empty';

  let status: Status = 'loading';
  let errorMsg = '';

  let drills: Moment[] = [];
  let idx = 0;

  let cg: Api | null = null;
  let boardEl: HTMLDivElement | null = null;

  // Per-drill state
  let attemptSan: string | null = null;
  let isCorrect = false;
  let revealed = false;

  // Multi-move continuation: if the user's first correct move starts a forced
  // tactical sequence (opponent's reply is clearly best, then user has another
  // clear best), keep the drill going. The user has to play out the line, not
  // just the first move.
  type ContStep = { byUser: boolean; san: string; from: Key; to: Key; fenAfter: string };
  let continuation: ContStep[] = [];     // ordered moves the line expects after move 1
  let contIdx = 0;                       // how many continuation moves we've played so far
  let contLoading = false;               // engine call in flight to detect forced sequence
  // The board position the user is currently being prompted from. When the
  // sequence advances, we re-enable the board on the right FEN.
  let activeFen: string | null = null;

  // "Show me why" exploration mode — populated after the user requests the
  // engine's analysis of the position. We walk the PV one ply at a time on
  // the same board so the user can see the idea unfold. PvStep is hoisted
  // higher up so the DrillCache interface can reference it.
  let explorePv: PvStep[] = [];
  let exploreStepIdx = -1;          // -1 = back to starting position
  let exploreEval: { cp?: number; mate?: number } | null = null;
  let exploreLoading = false;
  let exploreError = '';
  // AI coaching explanation alongside the raw engine line. Loaded in
  // parallel with the engine analysis when the user clicks "Show me why".
  let exploreExplanation = '';
  let exploreExplanationLoading = false;

  $: current = drills[idx] ?? null;
  $: currentGameCtx = current ? gameContext(current) : null;
  $: currentSchedule = current ? (scheduleByMoment.get(current.id) ?? null) : null;
  $: progressLabel = drills.length > 0 ? `${idx + 1} / ${drills.length}` : '';
  $: filterLabel = buildFilterLabel();

  function buildFilterLabel(): string {
    const params = page.url.searchParams;
    const parts: string[] = [];
    const tag = params.get('tag');
    if (tag) parts.push(`tag: ${tag}`);
    const state = params.get('state');
    if (state) parts.push(`${state} positions`);
    return parts.join(' · ');
  }

  onMount(() => {
    if ($currentUser === null) { status = 'noauth'; return; }
    if (!$currentUser) return; // still loading; reactive will retrigger
    void load();
  });

  $: if (status === 'loading' && $currentUser) void load();

  // Set when the spaced-repetition queue served zero items — used to swap the
  // generic "no matching moments" empty screen for an "all caught up" one.
  let queueExhausted = false;

  async function load() {
    const userId = $currentUser?.id;
    if (!userId) return;
    const params = page.url.searchParams;
    const tag = params.get('tag');
    const state = params.get('state');
    const momentId = params.get('momentId');
    const limit = Math.min(30, Math.max(1, Number(params.get('limit') ?? 10)));
    const isManualFilter = !!(tag || state || momentId);

    try {
      // Default mode: serve today's spaced-repetition queue. The endpoint
      // tops up new "worst" moments to the daily target on first call, so
      // a fresh user still gets drills without any manual seeding.
      if (!isManualFilter) {
        const d = new Date();
        const localDate =
          `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
        const res = await fetch(
          `/api/diagnosis/drill-queue?userId=${encodeURIComponent(userId)}&localDate=${localDate}`
        );
        if (!res.ok) throw new Error(`queue ${res.status}`);
        const body = await res.json();
        drills = (body.moments ?? []) as Moment[];
        if (drills.length === 0) {
          queueExhausted = true;
          status = 'empty';
          return;
        }
        idx = 0;
        resetTurn();
        status = 'ready';
        return;
      }

      // Manual-filter mode (?tag / ?state / ?momentId): bypass the queue,
      // serve the worst moments matching the filter, like before. Useful for
      // ad-hoc deep-dives without disturbing the SR schedule.
      let pinned: Moment | null = null;
      if (momentId) {
        const { data: oneRow } = await supabase
          .from('diagnosis_moments')
          .select('id, game_id, move_number, played_move, best_move, moment_type, position_state, game_phase, win_change_pct, fen_before, tags')
          .eq('user_id', userId)
          .eq('id', momentId)
          .not('best_move', 'is', null)
          .single();
        if (oneRow && oneRow.best_move) pinned = oneRow as Moment;
      }

      let q = supabase
        .from('diagnosis_moments')
        .select('id, game_id, move_number, played_move, best_move, moment_type, position_state, game_phase, win_change_pct, fen_before, tags')
        .eq('user_id', userId)
        .eq('player', 'user')
        .in('moment_type', ['blunder', 'mistake'])
        .not('best_move', 'is', null)
        .order('win_change_pct', { ascending: false })
        .limit(limit);
      if (tag)   q = q.contains('tags', [tag]);
      if (state) q = q.eq('position_state', state);

      const { data, error } = await q;
      if (error) throw new Error(error.message);
      const rest = ((data ?? []) as Moment[]).filter(d => d.best_move && d.id !== pinned?.id);
      drills = await attachGames(pinned ? [pinned, ...rest].slice(0, limit) : rest);
      if (drills.length === 0) { status = 'empty'; return; }
      idx = 0;
      resetTurn();
      status = 'ready';
    } catch (e: any) {
      errorMsg = e?.message ?? 'Failed to load drills';
      status = 'error';
    }
  }

  function resetTurn() {
    attemptSan = null;
    isCorrect = false;
    revealed = false;
    explorePv = [];
    exploreStepIdx = -1;
    exploreEval = null;
    exploreError = '';
    exploreExplanation = '';
    exploreExplanationLoading = false;
    continuation = [];
    contIdx = 0;
    contLoading = false;
    activeFen = null;
  }

  // Snapshot the current drill state into the per-moment cache so the user
  // can navigate away and come back without losing their answer / "Show me
  // why" explanation. Skipped while a forced continuation is mid-sequence —
  // restoring partial sequences is messy and the user can just re-play.
  function saveCacheForCurrent() {
    if (!current || !revealed) return;
    if (continuation.length > 0 && contIdx < continuation.length) return;
    momentCache.set(current.id, {
      attemptSan,
      isCorrect,
      revealed,
      pv: explorePv,
      eval: exploreEval,
      explanation: exploreExplanation,
      exploreStepIdx,
    });
  }

  // After switching drills, repopulate the panel + board from cache if the
  // user has seen this moment before. Falls back to a fresh prompt when
  // there's no cache entry. Awaits a tick first so the board has mounted.
  async function restoreCacheForCurrent() {
    if (!current) return;
    const cached = momentCache.get(current.id);
    if (!cached) return;
    attemptSan = cached.attemptSan;
    isCorrect = cached.isCorrect;
    revealed = cached.revealed;
    explorePv = cached.pv;
    exploreEval = cached.eval;
    exploreExplanation = cached.explanation;
    exploreStepIdx = cached.exploreStepIdx;
    status = 'graded';

    await tick();
    if (!cg) return;
    // Lock the board — drill is already revealed.
    cg.set({ movable: { free: false, color: undefined, dests: new Map() } });
    if (explorePv.length > 0 && exploreStepIdx >= 0) {
      renderExploreStep();
    } else {
      drawResultArrows();
    }
  }

  async function loadExplanation() {
    if (!current || exploreLoading) return;
    exploreLoading = true;
    exploreError = '';
    try {
      const res = await fetch('/api/analyze-fen', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fen: current.fen_before, depth: 18, multiPV: 1, timeoutMs: 6000 }),
      });
      if (!res.ok) throw new Error(`engine returned ${res.status}`);
      const data = await res.json();
      const top = data?.pvs?.[0];
      if (!top?.pv?.length) throw new Error('engine returned no line');

      // Convert UCI ply-by-ply into SAN + post-move FEN so we can step through it.
      const steps: PvStep[] = [];
      const sim = new Chess(current.fen_before);
      for (const uci of top.pv.slice(0, 6)) {
        const from = uci.slice(0, 2) as Key;
        const to = uci.slice(2, 4) as Key;
        const promo = uci[4];
        let mv;
        try {
          mv = sim.move({ from, to, promotion: promo as any });
        } catch { break; }
        if (!mv) break;
        steps.push({ san: mv.san, fen: sim.fen(), from, to });
      }
      if (steps.length === 0) throw new Error('no playable moves in line');
      explorePv = steps;
      exploreStepIdx = 0; // jump straight to showing the first move on the board
      exploreEval = top.mate !== undefined ? { mate: top.mate } : { cp: top.cp ?? 0 };
      renderExploreStep();
      saveCacheForCurrent();

      // Fire the AI coaching explanation in parallel. We pass the UCI list
      // the user actually sees in the panel so the server's facts document
      // mirrors exactly that line — Claude can't cite a different one.
      void loadAiExplanation(top.pv as string[], exploreEval);
    } catch (e: any) {
      exploreError = e?.message ?? 'Could not load explanation';
    } finally {
      exploreLoading = false;
    }
  }

  async function loadAiExplanation(visiblePvUci: string[], visiblePvEval: { cp?: number; mate?: number } | null) {
    if (!current) return;
    exploreExplanationLoading = true;
    try {
      // We pass the SAME PV (UCI list) the user is staring at in the engine
      // panel. The explain endpoint then uses this PV verbatim when building
      // the facts document, so Claude's prose can only reference moves the
      // user can also see — eliminating the "Nd6+ vs Nc7+" mismatch class
      // of hallucinations.
      //
      // player_color is derived from the FEN's side-to-move: every drill
      // moment is a user-played move, so whoever is to move at fen_before
      // IS the user.
      const stm = new Chess(current.fen_before).turn();
      const playerColor: 'white' | 'black' = stm === 'w' ? 'white' : 'black';

      const res = await authedFetch('/api/diagnosis/explain', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          momentId: current.id,
          fen: current.fen_before,
          playedSan: current.played_move,
          bestSan: current.best_move,
          visiblePvUci,
          visiblePvEval: visiblePvEval ?? undefined,
          playerColor,
          momentType: current.moment_type,
        }),
      });
      if (!res.ok) return;
      const data = await res.json();
      if (typeof data?.explanation === 'string') {
        exploreExplanation = data.explanation;
        saveCacheForCurrent();
      }
    } catch {
      // Non-fatal — the engine line on its own is still useful.
    } finally {
      exploreExplanationLoading = false;
    }
  }

  function renderExploreStep() {
    if (!cg || !current) return;
    if (exploreStepIdx < 0) {
      // Back to starting position with just the best-move arrow.
      cg.set({
        fen: current.fen_before,
        lastMove: [],
        drawable: explorePv[0]
          ? { autoShapes: [{ orig: explorePv[0].from, dest: explorePv[0].to, brush: 'green' }], enabled: false, visible: true }
          : { autoShapes: [], enabled: false, visible: true },
      });
      return;
    }
    const step = explorePv[exploreStepIdx];
    const next = explorePv[exploreStepIdx + 1];
    cg.set({
      fen: step.fen,
      lastMove: [step.from, step.to],
      drawable: next
        ? { autoShapes: [{ orig: next.from, dest: next.to, brush: 'blue' }], enabled: false, visible: true }
        : { autoShapes: [], enabled: false, visible: true },
    });
  }

  function exploreNext() {
    if (exploreStepIdx < explorePv.length - 1) {
      exploreStepIdx++;
      renderExploreStep();
    }
  }
  function explorePrev() {
    if (exploreStepIdx > -1) {
      exploreStepIdx--;
      renderExploreStep();
    }
  }
  function exploreReset() {
    exploreStepIdx = -1;
    renderExploreStep();
  }

  // Convert eval object → human label. Beginner vocabulary, no "centipawns".
  function evalLabel(e: { cp?: number; mate?: number } | null, moverColor: 'w' | 'b'): string {
    if (!e) return '';
    if (e.mate !== undefined) {
      const m = e.mate;
      if (m === 0) return 'checkmate delivered';
      return `mate in ${Math.abs(m)}`;
    }
    const cp = e.cp ?? 0;
    // cp is from side-to-move POV (the mover at fen_before)
    const pawns = (cp / 100);
    if (Math.abs(pawns) < 0.3) return 'roughly equal';
    const sign = pawns > 0 ? '+' : '';
    return `${sign}${pawns.toFixed(1)} for the side to move`;
  }

  // Wait for the bind:this to land, then mount chessground.
  $: if (status === 'ready' && boardEl && current && !cg) {
    initBoard();
  }
  $: if (status === 'ready' && cg && current) {
    refreshBoard();
  }

  function initBoard() {
    if (!boardEl || !current) return;
    cg = Chessground(boardEl, {
      animation: { enabled: true, duration: 160 },
      highlight: { lastMove: true, check: true },
      drawable: {
        enabled: false, visible: true,
        brushes: {
          green:  { key: 'g', color: '#15781B', opacity: 1,   lineWidth: 10 },
          red:    { key: 'r', color: '#cc2222', opacity: 0.85, lineWidth: 10 },
          blue:   { key: 'b', color: '#3b82f6', opacity: 0.85, lineWidth: 10 },
          yellow: { key: 'y', color: '#f97316', opacity: 0.85, lineWidth: 10 },
        },
      },
    });
    refreshBoard();
  }

  function refreshBoard() {
    if (!cg || !current) return;
    const c = new Chess(current.fen_before);
    const turn = c.turn();
    cg.set({
      fen: current.fen_before,
      orientation: turn === 'w' ? 'white' : 'black',
      turnColor: turn === 'w' ? 'white' : 'black',
      lastMove: [],
      movable: {
        free: false,
        color: turn === 'w' ? 'white' : 'black',
        dests: buildDests(c),
        events: { after: handleMove },
      },
      drawable: { autoShapes: [], enabled: false },
    });
  }

  function buildDests(c: Chess): Map<Key, Key[]> {
    const dests = new Map<Key, Key[]>();
    for (const mv of c.moves({ verbose: true })) {
      const f = mv.from as Key;
      if (!dests.has(f)) dests.set(f, []);
      dests.get(f)!.push(mv.to as Key);
    }
    return dests;
  }

  function handleMove(orig: Key, dest: Key) {
    if (!current) return;

    // Branch: are we evaluating the user's FIRST move (against stored
    // best_move), or a follow-up move of a forced continuation we've loaded?
    if (continuation.length === 0) {
      handleFirstMove(orig, dest);
    } else {
      handleContinuationMove(orig, dest);
    }
  }

  function handleFirstMove(orig: Key, dest: Key) {
    if (!current || revealed) return;
    const c = new Chess(current.fen_before);
    let mv;
    try {
      mv = c.move({ from: orig, to: dest, promotion: 'q' });
    } catch { return; }
    if (!mv) return;

    attemptSan = mv.san;
    isCorrect = normaliseSan(mv.san) === normaliseSan(current.best_move);
    revealed = true;

    cg?.set({
      movable: { free: false, color: undefined, dests: new Map() },
      lastMove: [orig, dest],
    });

    if (!isCorrect) {
      drawResultArrows();
      status = 'graded';
      saveCacheForCurrent();
      return;
    }

    // Correct first move — try to extend the drill into a forced continuation.
    // If no continuation gets built, snap the board back to the starting
    // position and draw the result arrows so the user sees the two choices.
    activeFen = c.fen();
    status = 'graded';
    void tryBuildContinuation(activeFen).then(() => {
      if (continuation.length === 0) {
        drawResultArrows();
        saveCacheForCurrent();
      }
    });
  }

  // Forced-sequence detection. We call /api/analyze-fen with multiPV=2 to
  // see how much better the best move is than its alternative. A move is
  // "forced enough to require playing it" when EITHER:
  //   - there's only one legal reply (mate threat, forced recapture, etc.)
  //   - top PV scores meaningfully better than 2nd PV (≥100cp gap)
  //   - top PV is a mate score (always force-feed mating sequences)
  // Cap continuation at 2 extra user moves so drills stay focused.
  async function tryBuildContinuation(afterFirstMoveFen: string) {
    if (!current) return;
    contLoading = true;
    try {
      const built: ContStep[] = [];
      let fen = afterFirstMoveFen;

      for (let userMoves = 0; userMoves < 2; userMoves++) {
        // Step 1 in each iteration: opponent's reply.
        const oppMove = await fetchForcedTop(fen);
        if (!oppMove) break;
        const after = applyUci(fen, oppMove.uci);
        if (!after) break;
        built.push({ byUser: false, san: oppMove.san, from: oppMove.from, to: oppMove.to, fenAfter: after });
        fen = after;

        // Step 2: user's next move. Only require it if it's also distinctly best.
        const userMove = await fetchForcedTop(fen);
        if (!userMove) break;
        const afterUser = applyUci(fen, userMove.uci);
        if (!afterUser) break;
        built.push({ byUser: true, san: userMove.san, from: userMove.from, to: userMove.to, fenAfter: afterUser });
        fen = afterUser;
      }

      if (built.length === 0) return;          // no forced sequence → drill ends as before
      continuation = built;
      contIdx = 0;
      // Play opponent's first reply on the board, then prompt the user.
      await playOpponentReply();
    } finally {
      contLoading = false;
    }
  }

  // Ask the engine; return the top move only if the gap to alternatives makes
  // it the obvious play. Returns null if the position is not forced enough.
  async function fetchForcedTop(fen: string): Promise<{ uci: string; san: string; from: Key; to: Key } | null> {
    // Cheap pre-check: only one legal move?
    const c = new Chess(fen);
    const legal = c.moves({ verbose: true });
    if (legal.length === 0) return null;
    if (legal.length === 1) {
      const m = legal[0];
      return { uci: uciOf(m), san: m.san, from: m.from as Key, to: m.to as Key };
    }

    const res = await fetch('/api/analyze-fen', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ fen, depth: 16, multiPV: 2, timeoutMs: 5000 }),
    });
    if (!res.ok) return null;
    const data = await res.json();
    const top = data?.pvs?.[0];
    const alt = data?.pvs?.[1];
    if (!top?.pv?.length) return null;

    const isMate   = typeof top.mate === 'number';
    const topCp    = typeof top.cp === 'number' ? top.cp : 0;
    const altCp    = typeof alt?.cp === 'number' ? alt.cp : 0;
    const hasGap   = !alt || (topCp - altCp) >= 100;
    if (!isMate && !hasGap) return null;

    const uci = top.pv[0];
    const from = uci.slice(0, 2) as Key;
    const to = uci.slice(2, 4) as Key;
    // Resolve to SAN.
    try {
      const sim = new Chess(fen);
      const m = sim.move({ from, to, promotion: uci[4] as any });
      if (!m) return null;
      return { uci, san: m.san, from, to };
    } catch { return null; }
  }

  function applyUci(fen: string, uci: string): string | null {
    try {
      const c = new Chess(fen);
      const m = c.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] as any });
      return m ? c.fen() : null;
    } catch { return null; }
  }

  function uciOf(m: any): string {
    return `${m.from}${m.to}${m.promotion ?? ''}`;
  }

  // Animate the opponent's next forced move onto the board, then prompt
  // the user for their continuation move (if any remains in the line).
  async function playOpponentReply() {
    const step = continuation[contIdx];
    if (!step || step.byUser) return;
    await sleep(420);
    if (!cg) return;
    cg.set({
      fen: step.fenAfter,
      lastMove: [step.from, step.to],
    });
    contIdx++;
    activeFen = step.fenAfter;
    // If next expected move is the user's, re-enable the board for input.
    const nextStep = continuation[contIdx];
    if (nextStep?.byUser) enableBoardFor(step.fenAfter);
  }

  function enableBoardFor(fen: string) {
    if (!cg) return;
    const c = new Chess(fen);
    const turn = c.turn();
    cg.set({
      movable: {
        free: false,
        color: turn === 'w' ? 'white' : 'black',
        dests: buildDests(c),
        events: { after: handleMove },
      },
      drawable: { autoShapes: [], enabled: false },
    });
  }

  async function handleContinuationMove(orig: Key, dest: Key) {
    if (!current || !activeFen) return;
    const expected = continuation[contIdx];
    if (!expected || !expected.byUser) return;

    const c = new Chess(activeFen);
    let mv;
    try {
      mv = c.move({ from: orig, to: dest, promotion: 'q' });
    } catch { return; }
    if (!mv) return;

    const isRight = normaliseSan(mv.san) === normaliseSan(expected.san);
    cg?.set({ lastMove: [orig, dest] });

    if (!isRight) {
      // Stop the sequence at the wrong move. Show the correct expected move,
      // and end the drill at this step.
      attemptSan = mv.san;
      isCorrect = false;
      // Re-render to the position before this attempt and show the correct arrow.
      cg?.set({ fen: activeFen, lastMove: [] });
      try {
        const tmp = new Chess(activeFen);
        const m = tmp.move(expected.san);
        if (m) {
          cg?.set({
            drawable: {
              autoShapes: [{ orig: m.from as Key, dest: m.to as Key, brush: 'green' }],
              enabled: false, visible: true,
            },
          });
        }
      } catch {}
      // Lock the board.
      cg?.set({ movable: { free: false, color: undefined, dests: new Map() } });
      // Force the drill into "wrong" state so the user can press Next.
      continuation = [];
      isCorrect = false;
      revealed = true;
      return;
    }

    // Right move. Advance and either finish or play opponent's reply.
    activeFen = expected.fenAfter;
    contIdx++;
    cg?.set({
      fen: expected.fenAfter,
      movable: { free: false, color: undefined, dests: new Map() },
    });

    const nextStep = continuation[contIdx];
    if (!nextStep) {
      // Sequence complete — congratulate and let them move on.
      return;
    }
    if (!nextStep.byUser) await playOpponentReply();
  }

  function sleep(ms: number): Promise<void> {
    return new Promise(r => setTimeout(r, ms));
  }

  // Draws BOTH the engine's best move (green) and the move the user
  // actually played in the live game (red) over the starting position.
  // Used when the drill is revealed so the user sees the two choices
  // side-by-side without having to read the SAN text.
  function drawResultArrows() {
    if (!cg || !current) return;
    const shapes: Array<{ orig: Key; dest: Key; brush: string }> = [];
    try {
      const sim = new Chess(current.fen_before);
      const best = sim.move(current.best_move);
      if (best) shapes.push({ orig: best.from as Key, dest: best.to as Key, brush: 'green' });
    } catch {}
    try {
      // Re-init the position because chess.js mutates `sim` above.
      const sim = new Chess(current.fen_before);
      const played = sim.move(current.played_move);
      if (played) shapes.push({ orig: played.from as Key, dest: played.to as Key, brush: 'red' });
    } catch {}
    cg.set({
      fen: current.fen_before,
      lastMove: [],
      drawable: { autoShapes: shapes, enabled: false, visible: true },
    });
  }


  // Strip check/mate markers and disambiguation for forgiving SAN comparison.
  function normaliseSan(san: string): string {
    return san.replace(/[+#?!]+$/g, '').replace(/[+#?!]+/g, '');
  }

  async function next() {
    if (idx + 1 >= drills.length) {
      status = 'done';
      return;
    }
    idx += 1;
    resetTurn();
    status = 'ready';
    await restoreCacheForCurrent();
  }

  async function jumpToDrill(i: number) {
    if (i < 0 || i >= drills.length) return;
    if (i === idx) return;
    // Snapshot the drill we're leaving so the user can return to it later
    // without losing their attempt + explanation.
    saveCacheForCurrent();
    idx = i;
    resetTurn();
    status = 'ready';
    await restoreCacheForCurrent();
  }

  function restart() {
    idx = 0;
    resetTurn();
    status = 'ready';
  }

  onDestroy(() => { cg?.destroy(); cg = null; });

  $: correctCount = (() => {
    // Tracking results per session — we don't persist, just count for the wrap-up.
    // Re-computed from the drills already passed (not maintained as a list).
    return correctSoFar;
  })();
  // Maintain a simple counter alongside.
  let correctSoFar = 0;
  $: if (status === 'graded' && isCorrect) {
    // Increment once per drill. Use idx as the trigger key.
  }
  // Persisted streak — populated after the first drill of this session.
  // Surfaced on the "Set complete" screen and broadcast back to /diagnosis
  // via the streak banner the next time that page loads.
  let sessionStreak: { current_streak: number; longest_streak: number; total_days: number } | null = null;
  // Per-moment SR outcome ("see it again in 7 days" / "mastered — retired"),
  // keyed by moment id so navigating between drills keeps each verdict.
  interface MomentSchedule { graduated: boolean; intervalDays: number; nextDate: string | null; momentStreak: number }
  let scheduleByMoment = new Map<string, MomentSchedule>();
  const recordedMoments = new Set<string>();
  // Bonus training-sequence steps (contrast position / transfer puzzle) are
  // fetched once per REAL moment, the first time it reaches its terminal
  // graded state — same trigger shape as the SR recorder below, deliberately
  // separate so a fetch failure there can never affect SR bookkeeping.
  const bonusFetchedFor = new Set<string>();

  $: drillTerminal =
    current && revealed && !contLoading &&
    (!isCorrect || continuation.length === 0 || contIdx >= continuation.length);

  // Record once the outcome is FINAL: wrong at any point, or correct with no
  // (or a completed) forced continuation. Recording here — instead of on the
  // Next button — means sidebar navigation can't skip the SR bookkeeping.
  // Synthetic bonus drills (contrast/transfer) aren't real diagnosis_moments
  // rows, so they never enter the SR queue.
  $: if (current && !current.synthetic && drillTerminal && !recordedMoments.has(current.id)) {
    recordedMoments.add(current.id);
    void recordResult(current.id, isCorrect);
  }

  $: if (current && !current.synthetic && drillTerminal && !bonusFetchedFor.has(current.id)) {
    bonusFetchedFor.add(current.id);
    void maybeInjectBonusDrills(current);
  }

  // Fetch the contrast position + transfer puzzle for a just-finished real
  // moment (spec section 6, steps 4-5) and splice whichever ones came back
  // into the queue right after wherever that moment currently sits — looked
  // up fresh (not the closure's idx) since the user may have navigated away
  // during the fetch. Best-effort: any failure here just means those two
  // steps are skipped, never blocks the core drill loop.
  async function maybeInjectBonusDrills(moment: Moment) {
    const entries: Moment[] = [];
    const [contrastRes, transferRes] = await Promise.allSettled([
      authedFetch('/api/diagnosis/contrast', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ momentId: moment.id }),
      }),
      authedFetch('/api/diagnosis/transfer-puzzle', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ momentId: moment.id }),
      }),
    ]);

    if (contrastRes.status === 'fulfilled' && contrastRes.value.ok) {
      const c = (await contrastRes.value.json())?.contrast;
      if (c?.contrast_fen && c?.candidate_move_san) {
        entries.push({
          id: `contrast:${moment.id}`,
          game_id: moment.game_id,
          move_number: moment.move_number,
          played_move: c.candidate_move_san,
          best_move: c.candidate_move_san,
          moment_type: 'contrast',
          position_state: null,
          game_phase: null,
          win_change_pct: 0,
          fen_before: c.contrast_fen,
          tags: [],
          synthetic: 'contrast',
          changedFact: c.changed_fact,
          teachingRule: c.teaching_rule,
        });
      }
    }
    if (transferRes.status === 'fulfilled' && transferRes.value.ok) {
      const p = (await transferRes.value.json())?.puzzle;
      if (p?.fen && p?.bestMoveSan) {
        entries.push({
          id: `transfer:${moment.id}`,
          game_id: moment.game_id,
          move_number: moment.move_number,
          played_move: p.bestMoveSan,
          best_move: p.bestMoveSan,
          moment_type: 'transfer',
          position_state: null,
          game_phase: null,
          win_change_pct: 0,
          fen_before: p.fen,
          tags: [],
          synthetic: 'transfer',
          teachingRule: p.teachingRule ?? undefined,
        });
      }
    }
    if (entries.length === 0) return;
    const at = drills.findIndex(d => d.id === moment.id);
    if (at === -1) return;
    drills = [...drills.slice(0, at + 1), ...entries, ...drills.slice(at + 1)];
  }

  async function recordResult(momentId: string, wasCorrect: boolean) {
    const userId = $currentUser?.id;
    if (!userId) return;
    // YYYY-MM-DD in the user's local tz — what their "today" actually is.
    const d = new Date();
    const localDate =
      `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

    try {
      const { authedFetch } = await import('$lib/authedFetch');
      const res = await authedFetch('/api/diagnosis/drill-result', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          momentId,
          tags: drills.find(d => d.id === momentId)?.tags ?? [],
          wasCorrect,
          localDate,
        }),
      });
      if (!res.ok) { recordedMoments.delete(momentId); return; }
      const body = await res.json();
      if (body?.streak) sessionStreak = body.streak;
      if (body?.schedule) {
        scheduleByMoment = new Map(scheduleByMoment).set(momentId, body.schedule as MomentSchedule);
      }
    } catch (e) {
      recordedMoments.delete(momentId);
      console.warn('[drill] result record failed', e);
    }
  }

  function markCorrectAndNext() {
    if (isCorrect) correctSoFar += 1;
    next();
  }
</script>

<Navbar backHref="/diagnosis" backLabel="Back" centerBrand={true} sticky={true} />

<div class="page-root" class:page-drill={status === 'ready' || status === 'graded'}>
  {#if status === 'loading'}
    <div class="centered-card"><p class="muted">Loading drills…</p></div>

  {:else if status === 'noauth'}
    <div class="centered-card"><p>You need to be signed in.</p></div>

  {:else if status === 'empty'}
    <div class="centered-card">
      {#if queueExhausted}
        <h2>All caught up</h2>
        <p class="muted">You've cleared today's review queue. Come back tomorrow — your scheduled drills will be waiting.</p>
      {:else}
        <p>No matching moments yet. Try removing the filter or running diagnosis on more games.</p>
      {/if}
      <a class="btn-ghost" href="/diagnosis">Back to diagnosis</a>
    </div>

  {:else if status === 'error'}
    <div class="centered-card"><p>{errorMsg}</p></div>

  {:else if status === 'done'}
    <div class="centered-card">
      <h2>Set complete</h2>
      <p class="muted">You got <strong>{correctSoFar}</strong> of <strong>{drills.length}</strong> right.</p>
      {#if sessionStreak}
        <p class="streak-line">
          <span class="streak-flame">🔥</span>
          <strong>{sessionStreak.current_streak}-day streak</strong>
          {#if sessionStreak.current_streak === sessionStreak.longest_streak && sessionStreak.current_streak > 1}
            <span class="streak-best">— new best</span>
          {/if}
        </p>
      {/if}
      <div class="actions">
        <button class="btn-primary" on:click={restart}>Try again</button>
        <a class="btn-ghost" href="/diagnosis">Back to diagnosis</a>
      </div>
    </div>

  {:else if current}
    <!-- ── 3-column drill view ───────────────────────────────────────── -->
    <div class="drill-layout">

      <!-- LEFT: drill queue -->
      <div class="drill-sidebar">
        <div class="drill-sidebar-header">
          <a class="drill-back" href="/diagnosis">← Diagnosis</a>
          <p class="drill-sidebar-title">Diagnosis training</p>
          <p class="drill-sidebar-progress">{progressLabel} · {filterLabel || 'your worst moments'}</p>
        </div>
        <div class="drill-list">
          {#each drills as d, i (d.id)}
            <button
              type="button"
              class="drill-item"
              class:active={i === idx}
              on:click={() => jumpToDrill(i)}
            >
              <span class="drill-item-num">{i + 1}</span>
              <span class="move-annot annot-{d.moment_type}">{d.moment_type === 'blunder' ? '??' : (d.moment_type === 'mistake' ? '?' : (d.moment_type === 'contrast' || d.moment_type === 'transfer' ? '·' : '?!'))}</span>
              <span class="drill-item-label">
                <span class="drill-item-move">{d.played_move}</span>
                <span class="drill-item-sub">
                  Move {d.move_number}{#if d.game}
                    · vs {d.game.player_color === 'white' ? d.game.black_username : d.game.white_username}{/if}
                </span>
              </span>
            </button>
          {/each}
        </div>
      </div>

      <!-- CENTER: board -->
      <div class="drill-board-col">
        <div class="drill-board-wrap" bind:this={boardEl}></div>
      </div>

      <!-- RIGHT: status, AI explanation, engine line, controls -->
      <div class="drill-info">
        <div class="drill-info-header">
          <span class="info-progress">{progressLabel}</span>
          <span class="info-badge badge-{current.moment_type}">{current.moment_type}</span>
          {#if current.position_state}<span class="info-ctx">{current.position_state}</span>{/if}
          {#if current.game_phase}<span class="info-ctx">{current.game_phase}</span>{/if}
        </div>

        {#if current.synthetic === 'contrast'}
          <div class="drill-game-meta drill-bonus-meta">
            Contrast: same move you just looked at{#if current.changedFact} — but {current.changedFact}{/if}. Is it safe now?
          </div>
        {:else if current.synthetic === 'transfer'}
          <div class="drill-game-meta drill-bonus-meta">
            Different position, same idea. Find the move.
          </div>
        {:else if currentGameCtx}
          <div class="drill-game-meta">
            From your game vs <strong>{currentGameCtx.opponent}</strong>{#if currentGameCtx.rating}&nbsp;({currentGameCtx.rating}){/if}{#if currentGameCtx.outcome}&nbsp;— you {currentGameCtx.outcome}{/if}{#if currentGameCtx.date}, {currentGameCtx.date}{/if}{#if currentGameCtx.opening} · {currentGameCtx.opening}{/if}
          </div>
        {/if}

        <div class="drill-info-content">
          <!-- Prompt / result line -->
          <div class="drill-prompt">
            {#if !revealed}
              <p>It's <strong>your move</strong>. What should you have played?</p>
            {:else if !isCorrect}
              <p class="result wrong">You played <strong>{attemptSan}</strong>. The best move was <strong>{current.best_move}</strong>.</p>
              <p class="muted">In the game you played {current.played_move}.</p>
            {:else if contLoading}
              <p class="result correct">✓ Correct — <strong>{current.best_move}</strong>.</p>
              <p class="muted">Checking if there's a forced follow-up…</p>
            {:else if continuation.length === 0}
              <p class="result correct">✓ Correct — you found <strong>{current.best_move}</strong>.</p>
              <p class="muted">In the game you played {current.played_move} and lost {current.win_change_pct.toFixed(0)}% win chance.</p>
            {:else if contIdx < continuation.length}
              {@const userMovesLeft = continuation.slice(contIdx).filter(s => s.byUser).length}
              <p class="result correct">✓ {current.best_move} — the line continues. Now play your next move.</p>
              <p class="muted">{userMovesLeft} {userMovesLeft === 1 ? 'move' : 'moves'} left in the forced sequence.</p>
            {:else}
              <p class="result correct">✓ Sequence complete — you played the whole line.</p>
              <p class="muted">In the game you played {current.played_move} on move {current.move_number}.</p>
            {/if}
            {#if revealed && current.synthetic && current.teachingRule}
              <p class="drill-sched">Rule: {current.teachingRule}</p>
            {/if}
            {#if revealed && currentSchedule}
              {#if currentSchedule.graduated}
                <p class="drill-sched drill-sched-mastered">Mastered — {SRG} in a row. This one's retired from your queue.</p>
              {:else if currentSchedule.momentStreak > 0}
                <p class="drill-sched">Streak {currentSchedule.momentStreak}/{SRG} — you'll see this again in {currentSchedule.intervalDays} {currentSchedule.intervalDays === 1 ? 'day' : 'days'}.</p>
              {:else}
                <p class="drill-sched">Streak reset — this one's back tomorrow.</p>
              {/if}
            {/if}
          </div>

          <!-- AI coach explanation (shows after "Show me why") -->
          {#if revealed && (exploreExplanation || exploreExplanationLoading)}
            <div class="info-section">
              <div class="info-section-label">Coach</div>
              {#if exploreExplanationLoading}
                <p class="explore-explanation muted">Reading the position…</p>
              {:else}
                <p class="explore-explanation">{exploreExplanation}</p>
              {/if}
            </div>
          {/if}

          <!-- Engine line panel (shows after "Show me why") -->
          {#if revealed && explorePv.length > 0}
            <div class="info-section">
              <div class="info-section-label">
                Engine line
                {#if exploreEval}<span class="explore-eval">{evalLabel(exploreEval, new Chess(current.fen_before).turn())}</span>{/if}
              </div>
              <div class="explore-moves">
                {#each explorePv as step, i}
                  <button
                    type="button"
                    class="explore-move"
                    class:active={i === exploreStepIdx}
                    on:click={() => { exploreStepIdx = i; renderExploreStep(); }}
                  >{i % 2 === 0 ? `${Math.floor(i / 2) + 1}.` : ''} {step.san}</button>
                {/each}
              </div>
              <div class="explore-controls">
                <button class="btn-ghost btn-sm" on:click={exploreReset} disabled={exploreStepIdx === -1}>Reset</button>
                <button class="btn-ghost btn-sm" on:click={explorePrev} disabled={exploreStepIdx === -1}>← Prev</button>
                <button class="btn-ghost btn-sm" on:click={exploreNext} disabled={exploreStepIdx >= explorePv.length - 1}>Next →</button>
              </div>
            </div>
          {/if}

          {#if exploreError}
            <p class="muted error-text">{exploreError}</p>
          {/if}
        </div>

        <div class="drill-info-footer">
          {#if revealed && !contLoading && !(isCorrect && continuation.length > 0 && contIdx < continuation.length)}
            {#if explorePv.length === 0 && !current.synthetic}
              <button class="btn-ghost" on:click={loadExplanation} disabled={exploreLoading}>
                {exploreLoading ? 'Thinking…' : 'Show me why'}
              </button>
            {/if}
            <button class="btn-primary" on:click={markCorrectAndNext}>
              {idx + 1 >= drills.length ? 'Finish' : 'Next →'}
            </button>
          {/if}
          <a class="footer-link" href={`/my-blunders?diagnosisGameId=${current.game_id}`}>Review full game</a>
        </div>
      </div>

    </div>
  {/if}
</div>

<style>
  :global(body) {
    color: #fff;
    font-family: system-ui, -apple-system, sans-serif;
  }
  .page-root {
    min-height: 100vh;
    padding: 24px 16px;
    display: flex;
    align-items: flex-start;
    justify-content: center;
  }
  /* When a drill is active, centre the 3-column block on the page instead
     of stretching it to the viewport. The sidebars then match the board's
     height rather than extending top-to-bottom of the screen. */
  .page-root.page-drill {
    padding: 16px;
    align-items: center;
  }

  .centered-card {
    background: #141413;
    border: 1px solid #2a2a28;
    border-radius: 12px;
    padding: 22px;
    text-align: center;
    max-width: 480px;
    color: #fff;
    margin-top: 60px;
  }
  .muted { color: #888; }
  h2 { margin: 0 0 8px; font-size: 20px; }
  .streak-line {
    margin: 14px 0 0;
    font-size: 15px;
    color: #ddd;
    display: inline-flex;
    align-items: center;
    gap: 8px;
    padding: 8px 14px;
    background: rgba(251, 146, 60, 0.08);
    border: 1px solid rgba(251, 146, 60, 0.3);
    border-radius: 999px;
  }
  .streak-line strong { color: #fb923c; }
  .streak-flame { font-size: 16px; }
  .streak-best { color: #44cc44; font-size: 13px; font-weight: 600; }

  .actions { display: flex; gap: 10px; justify-content: center; margin-top: 16px; }

  /* ── 3-column drill layout ────────────────────────────────────────── */
  /* Height is pinned to the board (~78vh after accounting for the navbar
     and outer padding). Center column is sized to be a perfect square at
     that height — sidebars inherit the same height because they're grid
     cells. Whole block centres on the page. */
  .drill-layout {
    display: grid;
    grid-template-columns: 260px 78vh 380px;
    height: 78vh;
    background: #1a1816;
    border-radius: 8px;
    border: 1px solid #1e1e1c;
    overflow: hidden;
  }

  /* LEFT — drill queue */
  .drill-sidebar {
    background: #0d0d0c;
    border-right: 1px solid #1e1e1c;
    display: flex;
    flex-direction: column;
    overflow: hidden;
  }
  .drill-sidebar-header {
    padding: 14px 16px 12px;
    border-bottom: 1px solid #181816;
    flex-shrink: 0;
  }
  .drill-back {
    display: inline-block;
    background: none;
    border: none;
    color: #555;
    font-size: 0.75rem;
    font-weight: 700;
    text-decoration: none;
    margin-bottom: 6px;
    transition: color 0.15s;
  }
  .drill-back:hover { color: #ccc; }
  .drill-sidebar-title {
    margin: 0;
    font-size: 0.88rem;
    font-weight: 800;
    color: #ccc;
  }
  .drill-sidebar-progress {
    margin: 4px 0 0;
    font-size: 0.68rem;
    font-weight: 700;
    color: #555;
    text-transform: uppercase;
    letter-spacing: 0.5px;
  }
  .drill-list { overflow-y: auto; flex: 1; padding: 4px 0; }
  .drill-item {
    width: 100%;
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 10px 14px;
    background: transparent;
    border: none;
    border-left: 2px solid transparent;
    border-bottom: 1px solid #0f0f0e;
    cursor: pointer;
    text-align: left;
    transition: background 0.12s, border-color 0.12s;
    font-family: inherit;
  }
  .drill-item:hover { background: #141412; }
  .drill-item.active {
    background: rgba(68, 204, 68, 0.06);
    border-left-color: #44cc44;
  }
  .drill-item-num {
    font-size: 0.7rem;
    color: #555;
    font-family: monospace;
    width: 18px;
    flex-shrink: 0;
  }
  .move-annot {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-width: 26px;
    height: 18px;
    border-radius: 4px;
    flex-shrink: 0;
    font-size: 0.65rem;
    font-weight: 900;
    font-family: monospace;
  }
  .annot-blunder    { background: rgba(224, 82, 82, 0.18);  color: #e05252; }
  .annot-mistake    { background: rgba(232, 113, 26, 0.18); color: #e8711a; }
  .annot-inaccuracy { background: rgba(230, 200, 60, 0.12); color: #e6c83c; }
  .annot-miss       { background: rgba(255, 165, 0, 0.15);  color: #ffa500; }
  .annot-contrast   { background: rgba(59, 130, 246, 0.15); color: #3b82f6; }
  .annot-transfer   { background: rgba(168, 85, 247, 0.15); color: #a855f7; }
  .drill-item-label {
    display: flex;
    flex-direction: column;
    gap: 1px;
    min-width: 0;
  }
  .drill-item-move {
    font-size: 0.92rem;
    font-weight: 800;
    color: #fff;
    font-family: monospace;
  }
  .drill-item.active .drill-item-move { color: #44cc44; }
  .drill-item-sub {
    font-size: 0.68rem;
    color: #555;
    text-transform: capitalize;
  }

  /* CENTER — board fills its column completely (the column itself is
     already sized as a square via grid-template-columns: ... 78vh ...). */
  .drill-board-col {
    background: #0a0a09;
    overflow: hidden;
    position: relative;
  }
  .drill-board-wrap {
    width: 100%;
    height: 100%;
    position: relative;
  }
  .drill-board-wrap :global(cg-container) { width: 100%; height: 100%; }
  .drill-board-wrap :global(cg-board)     { width: 100%; height: 100%; }

  /* RIGHT — info panel */
  .drill-info {
    background: #131211;
    border-left: 1px solid #1e1e1c;
    display: flex;
    flex-direction: column;
    overflow: hidden;
  }
  .drill-info-header {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 14px 18px;
    border-bottom: 1px solid #1e1e1c;
    flex-shrink: 0;
  }
  .drill-game-meta {
    padding: 10px 18px;
    border-bottom: 1px solid #1e1e1c;
    font-size: 12.5px;
    line-height: 1.5;
    color: #9ca3af;
    flex-shrink: 0;
  }
  .drill-game-meta strong { color: #e5e7eb; font-weight: 700; }
  .info-progress {
    color: #666;
    font-size: 12px;
    font-family: monospace;
  }
  .info-badge {
    font-size: 10px;
    letter-spacing: 1px;
    text-transform: uppercase;
    font-weight: 700;
    padding: 2px 7px;
    border-radius: 4px;
  }
  .badge-blunder    { color: #ff6644; background: rgba(255, 102, 68, 0.1); }
  .badge-mistake    { color: #f5c542; background: rgba(245, 197, 66, 0.1); }
  .badge-inaccuracy { color: #888;    background: rgba(255, 255, 255, 0.04); }
  .badge-miss       { color: #ffa500; background: rgba(255, 165, 0, 0.1); }
  .badge-contrast   { color: #3b82f6; background: rgba(59, 130, 246, 0.1); }
  .badge-transfer   { color: #a855f7; background: rgba(168, 85, 247, 0.1); }
  .drill-bonus-meta { color: #9aa0a6; }
  .info-ctx {
    color: #888;
    font-size: 11px;
    padding: 2px 7px;
    background: #0a0a09;
    border-radius: 4px;
    text-transform: capitalize;
  }

  .drill-info-content {
    flex: 1;
    overflow-y: auto;
    padding: 16px 18px;
    display: flex;
    flex-direction: column;
    gap: 18px;
  }
  .drill-sched { margin: 8px 0 0; font-size: 12px; color: #8a8a82; }
  .drill-sched-mastered { color: #44cc44; font-weight: 700; }
  .drill-prompt p {
    margin: 4px 0;
    font-size: 14px;
    line-height: 1.5;
  }
  .result.correct { color: #44cc44; font-weight: 600; }
  .result.wrong   { color: #ff6644; font-weight: 600; }

  .info-section { display: flex; flex-direction: column; gap: 8px; }
  .info-section-label {
    font-size: 10px;
    letter-spacing: 1.5px;
    text-transform: uppercase;
    color: #60a5fa;
    font-weight: 700;
    display: flex;
    align-items: baseline;
    gap: 8px;
  }
  .explore-eval { color: #aaa; font-size: 11px; letter-spacing: normal; text-transform: none; font-weight: 500; }
  .explore-explanation {
    font-size: 13px;
    line-height: 1.55;
    color: #ddd;
    margin: 0;
    padding-left: 12px;
    border-left: 2px solid rgba(96, 165, 250, 0.3);
  }
  .explore-explanation.muted { color: #888; font-style: italic; }

  .explore-moves {
    display: flex;
    flex-wrap: wrap;
    gap: 4px;
  }
  .explore-move {
    background: transparent;
    border: 1px solid #2a2a28;
    color: #ddd;
    border-radius: 5px;
    padding: 4px 8px;
    font-size: 13px;
    font-family: inherit;
    cursor: pointer;
    transition: border-color 0.12s, background 0.12s;
  }
  .explore-move:hover { border-color: #60a5fa; }
  .explore-move.active {
    background: rgba(96, 165, 250, 0.15);
    border-color: #60a5fa;
    color: #fff;
  }
  .explore-controls { display: flex; gap: 6px; }
  .error-text { color: #ff6644; margin: 0; font-size: 12px; }

  .drill-info-footer {
    padding: 14px 18px;
    border-top: 1px solid #1e1e1c;
    display: flex;
    flex-direction: column;
    gap: 8px;
    flex-shrink: 0;
  }
  .footer-link {
    color: #555;
    font-size: 12px;
    text-decoration: none;
    text-align: center;
    margin-top: 4px;
  }
  .footer-link:hover { color: #aaa; }

  /* Buttons */
  .btn-primary {
    background: #44cc44;
    color: #0a0a09;
    border: none;
    border-radius: 8px;
    padding: 10px 16px;
    font-size: 14px;
    font-weight: 700;
    cursor: pointer;
    font-family: inherit;
  }
  .btn-primary:hover { background: #55dd55; }
  .btn-ghost {
    background: transparent;
    color: #aaa;
    border: 1px solid #333;
    border-radius: 8px;
    padding: 9px 14px;
    font-size: 14px;
    cursor: pointer;
    text-decoration: none;
    font-family: inherit;
  }
  .btn-ghost:hover { color: #fff; border-color: #555; }
  .btn-sm { padding: 5px 10px; font-size: 12px; }

  /* Narrow viewports: stack the 3 columns vertically, board first. */
  @media (max-width: 900px) {
    .drill-layout {
      grid-template-columns: 1fr;
      grid-template-rows: auto auto 1fr;
      height: auto;
      min-height: 100vh;
    }
    .drill-sidebar {
      max-height: 200px;
      border-right: none;
      border-bottom: 1px solid #1e1e1c;
      order: 2;
    }
    .drill-board-col { order: 1; padding: 8px; }
    .drill-info { order: 3; border-left: none; border-top: 1px solid #1e1e1c; }
    .drill-board-wrap { width: min(100vw, 100%); }
  }
</style>
