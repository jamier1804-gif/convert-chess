<script lang="ts">
  import { onMount, onDestroy, tick } from 'svelte';
  import { page } from '$app/state';
  import CoachNav from '$lib/components/CoachNav.svelte';
  import { Chess, type Move } from 'chess.js';
  import { Chessground } from 'chessground';
  import type { Api } from 'chessground/api';
  import type { Key } from 'chessground/types';
  import Navbar from '$lib/components/Navbar.svelte';
  import { supabase } from '$lib/supabase';
  import { authedFetch } from '$lib/authedFetch';
  import { pieceSet, boardTheme } from '$lib/stores/progress';
  import { walkChipsAgainstLine, type ChipToken } from '$lib/chess/chipLineWalk';
  import {
    isMoveSacrifice,
    type PvMove,
    type MomentData,
  } from '$lib/chess/factsDocument';
  import { toUnifiedCp, winChance, formatEval } from '$lib/chess/evalFormat';
  import {
    moverPovCp, moverPovToWhitePov, sideToMoveCp, sideToMoveToWhitePov,
    whitePovCp, whitePovToMoverPov,
    type MoverPovCp, type SideToMoveCp, type WhitePovCp,
  } from '$lib/chess/evalPerspective';
  import { momentIndexForStep } from '$lib/chess/reviewIdentity';
  import {
    fetchVerifiedExplanation, verifiedExplanationText, type VerifiedExplanation,
  } from '$lib/review/verifiedExplanation';
  import {
    askCoachQuestion, buildEvidenceChips, confidenceLabel, formatKeyLine,
    keyLineFrom, normalizeCoachResponse,
    type CoachReport, type EvidenceChip,
  } from '$lib/review/coachExperience';
  import { narrationDebugLines } from '$lib/review/narrationDebug';
  import {
    splitPgns, parseGameHeader, ratingMultiplier,
    formatTimeControl, formatDate, timeControlType,
    type GameListItem,
  } from '$lib/chess/gameMeta';
  import '$lib/styles/theme.css';
  import '$lib/chessground.base.css';
  import '$lib/chessground.cburnett.css';
  import '$lib/chessground.custom.css';
  import '$lib/styles/board-theme.css';

  // ── Types ──────────────────────────────────────────────────────────────────

  type Phase = 'idle' | 'fetching' | 'gamelist' | 'analysing' | 'reportcard' | 'results';
  type FetchPlatform = 'lichess' | 'chesscom';
  type PlaySpeed = 'slow' | 'normal' | 'fast';

  interface Moment {
    stepIndex: number; color: 'white' | 'black'; uci: string;
    fen: string; fenAfter: string; bestMoveUci: string;
    moveNumber: number; playerColor: 'white' | 'black';
    moverEvalBeforeCp: MoverPovCp; moverEvalAfterCp: MoverPovCp; moverEvalDropCp: number;
    winChangePct: number;
    momentType: 'blunder' | 'mistake' | 'inaccuracy' | 'good' | 'excellent' | 'best' | 'great' | 'brilliant' | 'miss';
    player: 'user' | 'opponent';
    data: MomentData; tag: string | null; refutation: string | null;
    forkedPieces: string | null;
    explanation: string | null;
    baseComment: string | null;
    hook: string | null;
    outcomeFor: 'user' | 'opponent' | null;
    positionAnalysis: Record<string, unknown> | null;
    confidence?: number;                          // 0-100, Claude's self-rated confidence (diagnostic)
    lowConfidenceReason?: string | null;          // enum reason when confidence < 70
  }

  interface HistoryStep {
    stepIndex: number;
    ply: number;       // one-based half-move index
    color: 'white' | 'black';
    fen: string;       // position BEFORE this move
    fenAfter: string;  // position AFTER this move
    san: string;
    uci: string;       // e.g. "e2e4"
    moveNumber: number;
    playerColor: 'white' | 'black';
  }

  interface MomentCommentary { stepIndex: number; moveNumber: number; type: string; moveNotation: string; commentary: string; player: 'user' | 'opponent'; bestMoveSan?: string; explanation?: string; baseComment?: string; hook?: string; outcomeFor?: string; positionAnalysis?: Record<string, unknown>; confidence?: number; lowConfidenceReason?: string | null; }

  interface PlayerStats {
    accuracy: number;
    brilliant: number; great: number; best: number;
    mistake: number; miss: number; blunder: number; inaccuracy: number;
    openingGrade: 'good' | 'ok' | 'poor';
    middlegameGrade: 'good' | 'ok' | 'poor';
    endgameGrade: 'good' | 'ok' | 'poor';
    totalMoves: number;
  }

  interface GameStats {
    user: PlayerStats;
    opponent: PlayerStats;
    openingName: string | null;
  }

  // ── State ──────────────────────────────────────────────────────────────────

  let phase: Phase = 'idle';
  let fetchUsername = '';
  let fetchPlatform: FetchPlatform = 'lichess';
  let fetchError = '';
  let gameList: GameListItem[] = [];
  let gameHashes: string[] = [];                       // parallel to gameList; computed on fetch
  let analyzedHashes: Set<string> = new Set();         // set of hashes the user has already analyzed
  let selectedGame: GameListItem | null = null;

  // PGN-paste alternative entry: lets a user review any specific game
  // (OTB, a friend's game, a missing-from-history game) without us needing
  // to bulk-fetch their whole archive.
  let showPgnPaste = false;
  let pastedPgn = '';
  let pgnError = '';

  // Analysis output
  let moments: Moment[] = [];
  let gameStats: GameStats | null = null;
  let fullHistory: HistoryStep[] = [];
  let evalHistory: number[] = [];   // [playbackIdx] → eval from white's POV at that board position
  let preMovesBestSan: string[] = []; // [stepIdx] → best move SAN available BEFORE that step's move
  let bestMoveStepIndices = new Set<number>(); // step indices where the user played the engine's top move
  let analysisRatingMult = 0.8;    // rating multiplier for classification thresholds
  let openingName: string | null = null;
  let boardOrientation: 'white' | 'black' = 'white';
  let analysisStatus = '';
  let analysisProgress = 0;
  let currentGameTotalMoves = 0;
  let cg: Api | null = null;
  let sfWorker: Worker | null = null;

  // Playback engine
  let playbackIdx = 0;           // 0 = starting pos; n = after fullHistory[n-1] was played
  let isPlaying = false;
  let playSpeed: PlaySpeed = 'normal';
  let playbackTimer: ReturnType<typeof setTimeout> | null = null;
  let activeMomentIdx: number | null = null;  // null = watching; number = paused at moment
  let gameEnded = false;

  const SPEED_MS: Record<PlaySpeed, number> = { slow: 1000, normal: 600, fast: 300 };

  // Signed-in user id — passed to Claude endpoints so llm_usage rows
  // can be attributed per-user. Resolved once on mount; null when
  // anonymous (RLS-protected reads will fail gracefully elsewhere).
  let currentUserId: string | null = null;

  // Per-moment chat
  interface ChatVariant {
    model: string;
    label: string;
    answer: string;
    latencyMs: number;
    error: string | null;
  }
  // An engine-verified line the user can replay on the board ("watch this line").
  // Every SAN is legal from startFen by construction (built via chess.js).
  interface PlayableLine {
    id: string;
    label: string;
    startFen: string;
    sans: string[];
    kind?: 'best' | 'played' | 'proposed' | 'board' | 'described';
  }
  // The exact board a clickable token refers to: a legal SAN path from startFen.
  // 'move' → snap to AFTER the path (arrow on the last move); 'sq' → snap to the end
  // of the path and mark the square. Built + validated server-side (see buildChipAnchors).
  interface ChipAnchor {
    kind: 'move' | 'sq';
    token: string;
    startFen: string;
    sans: string[];
  }
  interface ChatMessage {
    role: 'user' | 'assistant';
    content: string;
    // Which key moment this turn belongs to. The thread is continuous across the
    // whole review, so we tag every turn to (a) group history per-moment for
    // grounding and (b) draw a divider when the moment changes in the transcript.
    momentKey?: string;
    momentLabel?: string;
    // Suggested follow-up questions (assistant turns only) — rendered as
    // clickable chips under the latest reply, Grok-style.
    suggestions?: string[];
    report?: CoachReport;
    analysisReport?: CoachReport | null;
    evidenceChips?: EvidenceChip[];
    keyLine?: string[];
    turningPoint?: string | null;
    confidence?: number;
    bestMove?: string | null;
    evalChange?: string | null;
    // Narration/cost metadata from the backend (debug display only).
    narration?: CoachReport | null;
    // When present, render this assistant turn as a side-by-side A/B
    // comparison instead of a single bubble.
    variants?: ChatVariant[];
    // Engine-verified lines this turn referenced, replayable on the board.
    playableLines?: PlayableLine[];
    // The exact board each clickable move/square points to — a validated SAN path
    // from a known FEN. Clicking resolves against THIS first (no guessing/matching).
    chipAnchors?: ChipAnchor[];
    // Developer-only evidence trace shown in an expandable panel. This is not
    // hidden model chain-of-thought; it is the inspectable input/output contract:
    // resolved intent, engine branches, material ledger, verifier verdict and
    // final answer.
    debug?: {
      question: string;
      interpretation: any;
      engineFacts: string;
      payload?: any;
    };
  }
  let chatMessages: ChatMessage[] = [];
  let currentAnalysisReportByStep = new Map<number, CoachReport>();
  let currentQuestionReportByStep = new Map<number, CoachReport>();
  const coachDebugEnabled = import.meta.env.DEV;
  // Narration/cost observability panel (Milestone 16): dev-only unless the
  // VITE_COACH_DEBUG_NARRATION flag is explicitly enabled. Never shown to
  // normal users in production builds.
  const narrationDebugEnabled =
    import.meta.env.VITE_COACH_DEBUG_NARRATION === 'true' || import.meta.env.DEV;

  // Fetched once per analysed game; each critical moment carries the deep
  // AnalysisReport, so clicking one seeds the existing coach panel directly.

  // ── Line preview ("watch this line" board playback) ────────────────────────
  let previewLine: PlayableLine | null = null;
  let previewPly = 0;                                  // 0 = start FEN; 1..N after applying that many SANs
  let previewChess: InstanceType<typeof Chess> | null = null;
  let previewCaption = '';
  // An arrow drawn on the previewed position when you snap to it from a chip: the
  // move that just happened, or (for a threatened-square chip) the attacker→target.
  // Cleared on manual step so it doesn't linger on the wrong move.
  let previewArrow: { orig: Key; dest?: Key; brush: string } | null = null;
  // A coach chip that only NAMES a square in the position under discussion ("your
  // pawn on g4 attacks the knight on f3") just highlights that square on the board —
  // no piece moves, no line preview. Cleared when an action chip snaps a real move.
  let chipHighlightSq: string | null = null;
  // The last MOVE chip the user resolved, so clicking the coach's NEXT narrated move
  // extends the line from the current board (Rxd3 → Qxd3 plays the recapture as YOUR
  // queen, not White's) instead of re-resolving it in a wrong-sided server line.
  let lastMoveChipEl: HTMLElement | null = null;
  let chatInput = '';
  let chatLoading = false;
  let chatLoadingLabel = 'Checking that idea…';
  let chatMessagesEl: HTMLElement | null = null;
  let chatThreadEl: HTMLElement | null = null;
  let explanationSquares: string[] = []; // squares mentioned in current explanation/chat — highlighted on board
  // Interpretation trace of the LAST coach question (intent, grounding, gate). Kept
  // for console diagnostics in handleSend; no longer surfaced in an on-page panel.
  let lastInterpretation: any = null;

  // Explanation mode: 'funny' uses Claude roast/coach commentary, 'educational' uses raw engine explanation
  let explanationMode: 'funny' | 'educational' = 'funny';

  // Live analysis panel (multi-PV, separate worker from main analysis)
  type LiveLine = { whitePovScoreCp: WhitePovCp; sanMoves: string[] };
  let liveWorker: Worker | null = null;
  let liveSf: { analyseMulti: (fen: string, ms: number, n?: number) => Promise<Array<{ score: number; pv: string[] }>> } | null = null;
  let liveLines: LiveLine[] = [];
  let liveLinesFen: string | null = null; // the FEN liveLines was computed for
  let liveBestByFen = new Map<string, string>(); // FEN → best move SAN from 900ms live analysis
  let liveAnalysing = false;
  let verifiedByStep = new Map<number, VerifiedExplanation>();
  let verifiedLoadingStep: number | null = null;
  let verifiedErrorByStep = new Map<number, string>();
  // Explanations are chat-like: nothing is generated (or shown) until the user
  // asks via the "Why was this move bad?" button for that step.
  let explanationRequestedSteps = new Set<number>();
  // Progressive reveal: the review opens right after the quick scan while
  // deep verification streams moments in behind it.
  let deepVerifying = false;
  let deepDone = 0;
  let deepTotal = 0;
  let liveDebounce: ReturnType<typeof setTimeout> | null = null;

  // Explore mode: user can make moves / click engine lines off the game position
  interface SavedVariation { anchorPlaybackIdx: number; moves: string[]; annotation: { san: string; cls: string } | null; }
  let exploreChess: InstanceType<typeof Chess> | null = null;
  let exploreAnchorIdx: number | null = null;      // playbackIdx when exploration started
  let exploreAnnotation: { san: string; cls: string } | null = null;
  let pendingExploreEvalBefore: number | null = null;
  let pendingTopSan: string | null = null;
  let savedVariations = new Map<number, SavedVariation>(); // keyed by anchorPlaybackIdx
  $: exploreHistory = exploreChess ? exploreChess.history() : [];
  $: exploreLastMoveInfo = (() => {
    if (!exploreChess) return null;
    const hist = exploreChess.history({ verbose: true });
    return hist.length > 0 ? hist[hist.length - 1] : null;
  })();

  // Derived: full-move number for display
  $: currentMoveDisplay = playbackIdx > 0
    ? fullHistory[playbackIdx - 1]?.moveNumber ?? 0
    : 0;
  $: totalMovesDisplay = Math.ceil(fullHistory.length / 2);

  // ── Analyzed-game tracking ─────────────────────────────────────────────────
  // Stable hash of a game so we can badge ones the user has already analyzed.
  // Uses the few PGN header fields we already parse + the first chunk of the
  // moves text, hashed with SHA-256. Same game on re-import → same hash; two
  // genuinely different games colliding is astronomically unlikely.
  async function computeGameHash(g: GameListItem): Promise<string> {
    const movesStart = g.pgn.indexOf('\n\n');
    const moveSlice = movesStart > 0 ? g.pgn.slice(movesStart, movesStart + 80) : '';
    const text = `${g.white}|${g.black}|${g.date}|${g.result}|${g.timeControl}|${moveSlice}`;
    const buf = new TextEncoder().encode(text);
    const digest = await crypto.subtle.digest('SHA-256', buf);
    return Array.from(new Uint8Array(digest))
      .map(b => b.toString(16).padStart(2, '0'))
      .join('')
      .slice(0, 32);
  }

  // Pull the user's existing analyzed-game hashes once the gamelist is built.
  // Silent if signed-out or the request fails — badges just won't render.
  async function refreshAnalyzedHashes() {
    try {
      const { authedFetch } = await import('$lib/authedFetch');
      const res = await authedFetch('/api/my-blunders/analyzed');
      if (!res.ok) return;
      const body = await res.json();
      if (Array.isArray(body?.hashes)) analyzedHashes = new Set(body.hashes);
    } catch { /* non-critical */ }
  }

  // Version stamped onto cached analysis blobs. Bump whenever the
  // analysis pipeline changes shape (new Moment fields, different
  // bestMoveStepIndices semantics, etc.) — old blobs are ignored on read
  // and overwritten on next analyse run, so cached state stays consistent.
  // v2: forced-move classification fix (only-legal moves no longer "great").
  // v3: SEE rewrite (undefended pieces no longer NaN), recapture/free-piece
  //     netting, walkPv fork-suppression — old blobs predate all of these, so
  //     bump to force fresh analysis (also makes [after-multi] diagnostics fire).
  // v4: best_move_opponent_replies (the "why not just take the sac?" data).
  // v5: deep analysis is authoritative; new played-vs-best causal diagnosis.
  // v6: stable step identity + explicit mover/White eval perspectives.
  const ANALYSIS_VERSION = 6;

  interface AnalysisCacheBlob {
    moments: Moment[];
    fullHistory: HistoryStep[];
    evalHistory: number[];
    preMovesBestSan: string[];
    bestMoveStepIndices: number[];   // Set → array for JSON
    gameStats: GameStats;
  }

  // Fire-and-forget: mark a game as analyzed on the server and (optionally)
  // upload the analysis blob for instant restore on next open. Local set
  // updates synchronously so the badge appears immediately.
  async function markGameAnalyzed(hash: string, blob?: AnalysisCacheBlob) {
    analyzedHashes = new Set(analyzedHashes).add(hash);
    try {
      const { authedFetch } = await import('$lib/authedFetch');
      await authedFetch('/api/my-blunders/analyzed', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          gameHash: hash,
          ...(blob ? { analysisBlob: blob, analysisVersion: ANALYSIS_VERSION } : {}),
        }),
      });
    } catch { /* non-critical — local Set already reflects it */ }
  }

  // Try to pull a cached analysis blob for the given hash. Returns null on
  // any failure (network, 401, version mismatch, no row). Callers fall
  // through to the slow Stockfish path on null.
  async function fetchAnalysisCache(hash: string): Promise<AnalysisCacheBlob | null> {
    try {
      const { authedFetch } = await import('$lib/authedFetch');
      const res = await authedFetch(`/api/my-blunders/analyzed?hash=${encodeURIComponent(hash)}&v=${ANALYSIS_VERSION}`);
      if (!res.ok) return null;
      const body = await res.json();
      return (body?.blob ?? null) as AnalysisCacheBlob | null;
    } catch { return null; }
  }

  // ── Board ──────────────────────────────────────────────────────────────────

  function boardAction(node: HTMLDivElement) {
    cg = Chessground(node, {
      animation: { enabled: true, duration: 180 },
      movable: { free: false, color: undefined },
      draggable: { enabled: false },
      selectable: { enabled: true },
      highlight: { lastMove: true, check: true },
      drawable: {
        enabled: false, visible: true,
        brushes: {
          green:  { key: 'g', color: '#15781B', opacity: 0.9,  lineWidth: 7 },
          red:    { key: 'r', color: '#cc2222', opacity: 0.85, lineWidth: 7 },
          blue:   { key: 'b', color: '#3b82f6', opacity: 0.7,  lineWidth: 6 },
          yellow: { key: 'y', color: '#f97316', opacity: 0.85, lineWidth: 7 },
        },
      },
    });
    showCurrentPosition();
    return { destroy() { cg?.destroy(); cg = null; } };
  }

  // Build a destinations map for the given chess instance (for interactive board)
  function buildDests(chess: InstanceType<typeof Chess>): Map<Key, Key[]> {
    const dests = new Map<Key, Key[]>();
    for (const mv of chess.moves({ verbose: true })) {
      const f = mv.from as Key;
      if (!dests.has(f)) dests.set(f, []);
      dests.get(f)!.push(mv.to as Key);
    }
    return dests;
  }

  // Renders the board at the current playbackIdx, with arrows if paused at a moment
  function showCurrentPosition() {
    if (!cg) return;
    chipHighlightSq = null; // navigating the board clears any coach-chip square marker

    const interactive = liveSf !== null; // enable board moves when engine is ready

    if (playbackIdx === 0 || fullHistory.length === 0) {
      const startFen = fullHistory[0]?.fen ?? 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
      const chess = new Chess(startFen);
      cg.set({
        fen: startFen,
        orientation: boardOrientation,
        turnColor: chess.turn() === 'w' ? 'white' : 'black',
        check: false,
        lastMove: [],
        drawable: { autoShapes: [], enabled: false },
        movable: interactive
          ? { free: false, color: chess.turn() === 'w' ? 'white' : 'black', dests: buildDests(chess) }
          : { free: false, color: undefined, dests: new Map() },
        draggable: { enabled: interactive },
        selectable: { enabled: interactive },
        events: interactive ? { move: startExploreFromBoard } : { move: undefined },
      });
      return;
    }

    const step = fullHistory[playbackIdx - 1];
    const chess = new Chess(step.fenAfter);
    const autoShapes: any[] = [];

    if (activeMomentIdx !== null) {
      const momentIdx = momentIndexForStep(moments.map(momentIdentity), stepIdentity(step));
      const moment = momentIdx >= 0 ? moments[momentIdx] : null;
      if (moment) {
        if (moment.momentType === 'great' || moment.momentType === 'brilliant') {
          autoShapes.push({ orig: step.uci.slice(0, 2) as Key, dest: step.uci.slice(2, 4) as Key, brush: 'green' });
        } else {
          if (moment.bestMoveUci.length >= 4) {
            autoShapes.push({ orig: moment.bestMoveUci.slice(0, 2) as Key, dest: moment.bestMoveUci.slice(2, 4) as Key, brush: 'green' });
          }
        }
      }
    }

    // Highlight squares mentioned in explanation or chat
    for (const sq of explanationSquares) {
      autoShapes.push({ orig: sq as Key, brush: 'blue' });
    }

    cg.set({
      fen: step.fenAfter,
      orientation: boardOrientation,
      turnColor: chess.turn() === 'w' ? 'white' : 'black',
      check: chess.inCheck() ? (chess.turn() === 'w' ? 'white' : 'black') : false,
      lastMove: [step.uci.slice(0, 2) as Key, step.uci.slice(2, 4) as Key],
      drawable: { autoShapes, enabled: false },
      movable: interactive
        ? { free: false, color: chess.turn() === 'w' ? 'white' : 'black', dests: buildDests(chess) }
        : { free: false, color: undefined, dests: new Map() },
      draggable: { enabled: interactive },
      selectable: { enabled: interactive },
      events: interactive ? { move: startExploreFromBoard } : { move: undefined },
    });
  }

  // ── Playback engine ────────────────────────────────────────────────────────

  function clearPlaybackTimer() {
    if (playbackTimer !== null) { clearTimeout(playbackTimer); playbackTimer = null; }
  }

  function findFlaggedIdx(step: HistoryStep): number | null {
    const i = momentIndexForStep(moments.map(momentIdentity), stepIdentity(step));
    return i >= 0 ? i : null;
  }

  function stepIdentity(step: HistoryStep) {
    return { stepIndex: step.stepIndex, ply: step.ply, color: step.color, uci: step.uci, fenBefore: step.fen };
  }

  function momentIdentity(moment: Moment) {
    return { stepIndex: moment.stepIndex, color: moment.color, uci: moment.uci, fenBefore: moment.fen };
  }

  async function ensureVerifiedExplanation(moment: Moment) {
    if (verifiedByStep.has(moment.stepIndex) || verifiedLoadingStep === moment.stepIndex) return;
    verifiedLoadingStep = moment.stepIndex;
    try {
      const explanation = await fetchVerifiedExplanation({
        fenBefore: moment.fen,
        playedUci: moment.uci,
        playerRating: selectedGame
          ? (moment.color === 'white' ? selectedGame.whiteRating : selectedGame.blackRating) ?? 1200
          : 1200,
        tone: explanationMode === 'funny' ? 'roast' : 'serious',
        mover: moment.player, // 'user' | 'opponent' — the coach must know whose move it is
      });
      verifiedByStep = new Map(verifiedByStep).set(moment.stepIndex, explanation);
      if (explanation.analysis_report) {
        currentAnalysisReportByStep = new Map(currentAnalysisReportByStep).set(moment.stepIndex, explanation.analysis_report);
      }
    } catch {
      verifiedErrorByStep = new Map(verifiedErrorByStep).set(moment.stepIndex, 'Verified explanation unavailable.');
    } finally {
      if (verifiedLoadingStep === moment.stepIndex) verifiedLoadingStep = null;
    }
  }

  function requestVerifiedExplanation(moment: Moment) {
    explanationRequestedSteps = new Set(explanationRequestedSteps).add(moment.stepIndex);
    void ensureVerifiedExplanation(moment);
  }

  // ── "Train these blunders" — push the reviewed game into the drill queue ──
  let trainState: 'idle' | 'saving' | 'done' | 'already' | 'error' = 'idle';
  let trainMessage = '';
  async function trainTheseBlunders() {
    if (!selectedGame?.pgn || trainState === 'saving') return;
    trainState = 'saving';
    trainMessage = '';
    try {
      const res = await authedFetch('/api/diagnosis/train-game', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          pgn: selectedGame.pgn,
          username: fetchUsername,
          platform: fetchPlatform,
          playerColor: boardOrientation,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.status === 401) {
        trainState = 'error';
        trainMessage = 'Sign in to add games to your training queue.';
        return;
      }
      if (!res.ok) {
        trainState = 'error';
        trainMessage = data?.message ?? 'Could not add this game — try again.';
        return;
      }
      if (data.alreadyTrained) {
        trainState = 'already';
        trainMessage = 'Already in your training queue.';
      } else {
        trainState = 'done';
        const bad = (data.blunders ?? 0) + (data.mistakes ?? 0);
        trainMessage = bad > 0
          ? `${bad} ${bad === 1 ? 'mistake' : 'mistakes'} added to your drills.`
          : 'Clean game — nothing worth drilling!';
      }
    } catch {
      trainState = 'error';
      trainMessage = 'Could not add this game — try again.';
    }
  }

  // ── Staged full-game review ────────────────────────────────────────────────



  // Switching mode drops the current review (the cache distinguishes modes,
  // so a previously fetched mode comes back instantly) and refetches. The
  // selected game and all playback/coach state stay intact.

  function criticalClassToMomentType(cls: string): Moment['momentType'] {
    if (cls === 'blunder' || cls === 'allowed_mate') return 'blunder';
    if (cls === 'missed_mate') return 'miss';
    if (cls === 'mistake') return 'mistake';
    return 'inaccuracy';
  }


  function scheduleNext() {
    clearPlaybackTimer();
    playbackTimer = setTimeout(advance, SPEED_MS[playSpeed]);
  }

  function advance() {
    if (playbackIdx >= fullHistory.length) {
      isPlaying = false;
      gameEnded = true;
      return;
    }
    const step = fullHistory[playbackIdx];
    playbackIdx += 1;
    const flagged = findFlaggedIdx(step);
    activeMomentIdx = flagged;
    showCurrentPosition();

    if (flagged !== null) {
      isPlaying = false; // pause — user must click Continue
    } else if (isPlaying) {
      scheduleNext();
    }
  }

  function startPlayback() {
    if (fullHistory.length === 0) return;
    isPlaying = true;
    gameEnded = false;
    scheduleNext();
  }

  function togglePlayPause() {
    if (gameEnded) {
      playbackIdx = 0; activeMomentIdx = null; gameEnded = false;
      showCurrentPosition();
      startPlayback();
      return;
    }
    if (isPlaying) {
      isPlaying = false;
      clearPlaybackTimer();
    } else {
      isPlaying = true;
      scheduleNext();
    }
  }

  function continueFromMoment() {
    saveCurrentVariation(); exploreChess = null; exploreAnchorIdx = null;
    activeMomentIdx = null;
    isPlaying = true;
    scheduleNext();
  }

  function jumpToMoment(idx: number) {
    clearPlaybackTimer();
    isPlaying = false;
    gameEnded = false;
    const m = moments[idx];
    if (!m) return;
    const stepIdx = m.stepIndex;
    if (stepIdx < 0) return;
    playbackIdx = stepIdx + 1;
    activeMomentIdx = idx;
    showCurrentPosition();
  }

  function stepForward() {
    saveCurrentVariation(); exploreChess = null; exploreAnchorIdx = null;
    clearPlaybackTimer();
    isPlaying = false;
    if (playbackIdx >= fullHistory.length) { gameEnded = true; return; }
    const step = fullHistory[playbackIdx];
    playbackIdx += 1;
    activeMomentIdx = findFlaggedIdx(step);
    showCurrentPosition();
    if (playbackIdx >= fullHistory.length) gameEnded = true;
  }

  function stepBackward() {
    saveCurrentVariation(); exploreChess = null; exploreAnchorIdx = null;
    if (playbackIdx <= 0) return;
    clearPlaybackTimer();
    isPlaying = false;
    gameEnded = false;
    playbackIdx -= 1;
    activeMomentIdx = playbackIdx > 0 ? findFlaggedIdx(fullHistory[playbackIdx - 1]) : null;
    showCurrentPosition();
  }

  function setSpeed(s: PlaySpeed) {
    playSpeed = s;
    if (isPlaying) { clearPlaybackTimer(); scheduleNext(); }
  }

  // ── Data helpers ───────────────────────────────────────────────────────────

  const PIECE_CP: Record<string, number>    = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
  const PIECE_NAMES: Record<string, string> = { p: 'pawn', n: 'knight', b: 'bishop', r: 'rook', q: 'queen', k: 'king' };
  const PIECE_VALUES: Record<string, number>= { q: 9, r: 5, b: 3, n: 3, p: 1, k: 0 };

  function findKingSquare(chess: InstanceType<typeof Chess>, color: 'white' | 'black'): string {
    const c = color === 'white' ? 'w' : 'b';
    for (const sq of chess.board().flat()) {
      if (sq?.color === c && sq.type === 'k') return sq.square;
    }
    return '?';
  }

  function findKingsidePawns(chess: InstanceType<typeof Chess>, color: 'white' | 'black'): string[] {
    const c = color === 'white' ? 'w' : 'b';
    return chess.board().flat()
      .filter(sq => sq?.color === c && sq.type === 'p' && ['f','g','h'].includes(sq.square[0]))
      .map(sq => sq!.square).sort();
  }

  // PV depth cap. Was 5 — too short for depth-20 server PVs, which often
  // see captures 6–8 plies out. The outcome.userGains/userLoses summary
  // only counts captures within these plies, so anything beyond was lost
  // to the LLM even though the eval reflected it. 10 captures the
  // overwhelming majority of "leaf material" cases.
  function buildPvData(startFen: string, uciMoves: string[]): PvMove[] {
    const chess = new Chess(startFen);
    const result: PvMove[] = [];
    for (const uci of uciMoves.slice(0, 10)) {
      try {
        const cap = chess.get(uci.slice(2, 4) as any);
        const mat = cap ? PIECE_CP[cap.type] ?? 0 : 0;
        const mv  = chess.move({ from: uci.slice(0, 2) as any, to: uci.slice(2, 4) as any, promotion: uci[4] ?? 'q' });
        if (!mv) break;
        result.push({ move: mv.san, eval: '—', material_delta: mat > 0 ? `+${mat}` : '0', in_check: chess.inCheck(), captured_piece: cap ? (PIECE_NAMES[cap.type] ?? null) : null });
        if (chess.isGameOver()) break;
      } catch { break; }
    }
    return result;
  }

  function opponentRating(g: GameListItem): number | null {
    return g.white.toLowerCase() === fetchUsername.toLowerCase() ? (g.blackRating ?? null) : (g.whiteRating ?? null);
  }

  function gameResultForPlayer(g: GameListItem): 'win' | 'loss' | 'draw' {
    const isWhite = g.white.toLowerCase() === fetchUsername.toLowerCase();
    if (g.result === '1/2-1/2' || g.result === '*') return 'draw';
    if (g.result === '1-0') return isWhite ? 'win' : 'loss';
    return isWhite ? 'loss' : 'win';
  }

  function opponentName(g: GameListItem): string {
    return g.white.toLowerCase() === fetchUsername.toLowerCase() ? g.black : g.white;
  }

  // ── Fetch game list ────────────────────────────────────────────────────────

  async function fetchGameList() {
    const uname = fetchUsername.trim();
    if (!uname) return;
    phase = 'fetching';
    fetchError = '';
    gameList = [];

    try {
      let items: GameListItem[] = [];

      if (fetchPlatform === 'lichess') {
        const res = await fetch(
          `https://lichess.org/api/games/user/${encodeURIComponent(uname)}?max=50&rated=true&opening=true`,
          { headers: { Accept: 'application/x-chess-pgn' } },
        );
        if (!res.ok) throw new Error(`Lichess returned ${res.status}. Check the username.`);
        items = splitPgns(await res.text()).map(parseGameHeader);
      } else {
        const archRes = await fetch(`https://api.chess.com/pub/player/${encodeURIComponent(uname)}/games/archives`);
        if (!archRes.ok) throw new Error(`Chess.com returned ${archRes.status}. Check the username.`);
        // Walk back up to 6 monthly archives so light players still surface
        // a reasonable list (Chess.com archives are bucketed per month).
        const archives: string[] = ((await archRes.json()).archives ?? []).slice(-6).reverse();
        for (const url of archives) {
          const gData = await fetch(url).then(r => r.json()).catch(() => ({ games: [] }));
          for (const g of ((gData.games ?? []).reverse())) {
            if (g.pgn) items.push(parseGameHeader(g.pgn));
            if (items.length >= 50) break;
          }
          if (items.length >= 50) break;
        }
      }

      if (items.length === 0) { fetchError = 'No games found for that username.'; phase = 'idle'; return; }
      gameList = items.slice(0, 50);
      phase = 'gamelist';

      // Compute per-game hashes for the analyzed-badge lookup, and refresh
      // the user's analyzed set in parallel. Both are best-effort — the page
      // works fine if either fails.
      gameHashes = await Promise.all(gameList.map(computeGameHash));
      void refreshAnalyzedHashes();
    } catch (e: any) {
      fetchError = e.message ?? 'Failed to fetch games.';
      phase = 'idle';
    }
  }

  // ── Analyse a pasted PGN ───────────────────────────────────────────────────
  // Validates the PGN by running it through chess.js once, builds the same
  // GameListItem shape the gamelist flow produces, and jumps straight into
  // analyseSelectedGame. Skips the username/fetchGameList steps entirely.
  function analysePastedPgn() {
    const raw = pastedPgn.trim();
    if (!raw) { pgnError = 'Paste a PGN first.'; return; }
    pgnError = '';
    try {
      const probe = new Chess();
      probe.loadPgn(raw);
      if (probe.history().length === 0) {
        pgnError = 'No moves found in that PGN.';
        return;
      }
    } catch (e: any) {
      pgnError = `Invalid PGN: ${e?.message ?? 'could not parse'}`;
      return;
    }
    const item = parseGameHeader(raw);
    // Pasted games may have no [White]/[Black] tags — give them a default
    // so the rest of the UI ("vs Opponent", result badge) doesn't choke.
    if (item.white === '?') item.white = 'White';
    if (item.black === '?') item.black = 'Black';
    // Use whichever side has a real username; if neither, default to white
    // so the report card has a stable "player" perspective.
    if (!fetchUsername) {
      fetchUsername = item.white !== 'White' ? item.white : (item.black !== 'Black' ? item.black : 'White');
    }
    analyseSelectedGame(item);
  }

  // ── Stockfish init ─────────────────────────────────────────────────────────

  async function initStockfish(worker: Worker) {
    await new Promise<void>((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('timeout')), 20000);
      let gotUciOk = false;
      const h = (e: MessageEvent) => {
        const line = e.data as string;
        if (line === 'uciok') { gotUciOk = true; worker.postMessage('isready'); }
        else if (line === 'readyok' && gotUciOk) { clearTimeout(timer); worker.removeEventListener('message', h); resolve(); }
      };
      worker.addEventListener('message', h);
      worker.postMessage('uci');
    });

    // The single worker handles both single-PV (`analyse`) and multi-PV (`analyseMulti`)
    // requests, switching mode per call. The active mode is tracked so the onmessage
    // handler routes lines + the bestmove callback to the right pending promise.
    let mode: 'single' | 'multi' = 'single';
    let pending: ((r: { bestmove: string; score: number; pv: string[] }) => void) | null = null;
    let pendingMulti: ((r: Array<{ score: number; pv: string[] }>) => void) | null = null;
    let lastScore = 0; let lastPv: string[] = [];
    const pvBuf: Record<number, { score: number; pv: string[] }> = {};
    let numPVs = 1;

    worker.onmessage = (e: MessageEvent) => {
      const line = e.data as string;

      if (mode === 'single') {
        // Pre-existing single-PV path. Ignore secondary multipv lines if MultiPV was previously set.
        if (line.match(/\bmultipv\s+(\d+)\b/)?.[1] && parseInt(line.match(/\bmultipv\s+(\d+)\b/)![1]) > 1) return;
        const cpM = line.match(/\bscore cp (-?\d+)/); if (cpM) lastScore = parseInt(cpM[1]);
        const mM  = line.match(/\bscore mate (-?\d+)/);
        if (mM) { const n = parseInt(mM[1]); lastScore = n > 0 ? 100000 - n : -100000 - n; }
        const pvM = line.match(/\bpv\s+((?:[a-h][1-8][a-h][1-8][qrbn]?\s*)+)/);
        if (pvM) lastPv = pvM[1].trim().split(/\s+/).filter(Boolean);
        if (line.startsWith('bestmove')) {
          const bm = line.split(' ')[1] ?? '';
          pending?.({ bestmove: bm, score: lastScore, pv: lastPv });
          pending = null; lastPv = [];
        }
        return;
      }

      // Multi-PV path: buffer each multipv index, emit array on bestmove.
      const mpvM = line.match(/\bmultipv\s+(\d+)\b/);
      const pvIdx = mpvM ? parseInt(mpvM[1]) : 1;
      if (pvIdx <= numPVs) {
        let score = pvBuf[pvIdx]?.score ?? 0;
        const cpM = line.match(/\bscore cp (-?\d+)/);
        const mM  = line.match(/\bscore mate (-?\d+)/);
        if (cpM) score = parseInt(cpM[1]);
        if (mM) { const n = parseInt(mM[1]); score = n > 0 ? 100000 - n : -100000 - n; }
        const pvM = line.match(/\bpv\s+((?:[a-h][1-8][a-h][1-8][qrbn]?\s*)+)/);
        if (pvM) pvBuf[pvIdx] = { score, pv: pvM[1].trim().split(/\s+/).filter(Boolean) };
        else if (cpM || mM) pvBuf[pvIdx] = { score, pv: pvBuf[pvIdx]?.pv ?? [] };
      }
      if (line.startsWith('bestmove')) {
        // CRITICAL: sort by score descending (side-to-move POV) before returning.
        // Do NOT trust Stockfish's multipv label order — at low depth + multipv≥2,
        // pruning can leave the labels out of step with the actual evaluations.
        // We've been burned by this: pvBuf[1] labeled as "top" while pvBuf[2]
        // held the genuinely-better move. Trust the numbers, not the labels.
        const result = Array.from({ length: numPVs }, (_, i) => pvBuf[i + 1] ?? { score: 0, pv: [] })
          .filter(r => r.pv.length > 0)
          .sort((a, b) => b.score - a.score);
        pendingMulti?.(result); pendingMulti = null;
        (Object.keys(pvBuf) as unknown as number[]).forEach(k => delete pvBuf[k]);
      }
    };

    // Unified serialisation queue. The worker has ONE state machine (mode +
    // pending + pendingMulti) but two entry points (analyse, analyseMulti)
    // and three concurrent callers (deep workers, null-move-threat probes,
    // server-fallback multi probes). Without this queue any overlap can
    // clobber the other caller's pending callback — the orphaned promise
    // then never resolves and the deep-worker awaiting it hangs forever,
    // stalling progress near the end of analysis.
    let chain: Promise<unknown> = Promise.resolve();
    function serialise<T>(fn: () => Promise<T>): Promise<T> {
      const next = chain.then(fn, fn);
      chain = next.then(() => undefined, () => undefined);
      return next;
    }

    return {
      analyse(fen: string, movetime: number): Promise<{ bestmove: string; score: number; pv: string[] }> {
        return serialise(() => new Promise(res => {
          // WATCHDOG. The promise only resolves on `bestmove`; if that message is
          // ever LOST or the worker is suspended (Safari throttles/suspends a
          // backgrounded tab's worker and can drop messages), this would hang
          // FOREVER — and because calls are serialised, one stuck position freezes
          // every position after it (the "stuck at 94%" bug). So: if no bestmove
          // arrives long after the movetime, nudge with `stop` (makes SF emit its
          // current best), then hard-resolve best-effort so the chain continues.
          // Margins are huge vs movetime (≤900ms), so a healthy foreground search
          // is never cut short — this only fires on a genuinely lost result.
          let settled = false;
          let hard: ReturnType<typeof setTimeout>;
          const finish = (r: { bestmove: string; score: number; pv: string[] }) => {
            if (settled) return; settled = true;
            clearTimeout(nudge); clearTimeout(hard); pending = null; res(r);
          };
          // Only force-resolve while the tab is VISIBLE — a backgrounded worker may
          // be legitimately suspended (Safari, Low Power Mode), so re-check shortly
          // instead of resolving with empty data. On return to foreground it fires.
          const armHard = () => { hard = setTimeout(() => {
            if (settled) return;
            if (typeof document !== 'undefined' && document.hidden) { armHard(); return; }
            finish({ bestmove: lastPv[0] ?? '', score: lastScore, pv: lastPv });
          }, (typeof document !== 'undefined' && document.hidden) ? 2000 : movetime + 10000); };
          const nudge = setTimeout(() => { try { worker.postMessage('stop'); } catch { /* worker gone */ } }, movetime + 5000);
          armHard();
          worker.postMessage('stop'); lastScore = 0; lastPv = [];
          mode = 'single'; pending = finish;
          // Reset to single-PV in case a previous call set it higher.
          worker.postMessage('setoption name MultiPV value 1');
          worker.postMessage(`position fen ${fen}`);
          worker.postMessage(`go movetime ${movetime}`);
        }));
      },
      analyseMulti(fen: string, movetime: number, n = 3): Promise<Array<{ score: number; pv: string[] }>> {
        return serialise(() => new Promise(res => {
          // Same watchdog as analyse() — see that comment.
          let settled = false;
          let hard: ReturnType<typeof setTimeout>;
          const bestEffort = () => Array.from({ length: numPVs }, (_, i) => pvBuf[i + 1] ?? { score: 0, pv: [] })
            .filter(r => r.pv.length > 0).sort((a, b) => b.score - a.score);
          const finish = (r: Array<{ score: number; pv: string[] }>) => {
            if (settled) return; settled = true;
            clearTimeout(nudge); clearTimeout(hard); pendingMulti = null;
            (Object.keys(pvBuf) as unknown as number[]).forEach(k => delete pvBuf[k]);
            res(r);
          };
          // Visibility-aware force-resolve — see analyse() above.
          const armHard = () => { hard = setTimeout(() => {
            if (settled) return;
            if (typeof document !== 'undefined' && document.hidden) { armHard(); return; }
            finish(bestEffort());
          }, (typeof document !== 'undefined' && document.hidden) ? 2000 : movetime + 10000); };
          const nudge = setTimeout(() => { try { worker.postMessage('stop'); } catch { /* worker gone */ } }, movetime + 5000);
          armHard();
          worker.postMessage('stop');
          numPVs = n; mode = 'multi'; pendingMulti = finish;
          worker.postMessage(`setoption name MultiPV value ${n}`);
          worker.postMessage(`position fen ${fen}`);
          worker.postMessage(`go movetime ${movetime}`);
        }));
      },
    };
  }

  // ── Live analysis (multi-PV, second worker) ───────────────────────────────

  async function initLiveSf(worker: Worker) {
    await new Promise<void>((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('timeout')), 10000);
      let gotUciOk = false;
      const h = (e: MessageEvent) => {
        const line = e.data as string;
        if (line === 'uciok') { gotUciOk = true; worker.postMessage('isready'); }
        else if (line === 'readyok' && gotUciOk) { clearTimeout(timer); worker.removeEventListener('message', h); resolve(); }
      };
      worker.addEventListener('message', h);
      worker.postMessage('uci');
    });
    const pvBuf: Record<number, { score: number; pv: string[] }> = {};
    let numPVs = 3;
    let pendingMulti: ((r: Array<{ score: number; pv: string[] }>) => void) | null = null;
    worker.onmessage = (e: MessageEvent) => {
      const line = e.data as string;
      const mpvM = line.match(/\bmultipv\s+(\d+)\b/);
      const pvIdx = mpvM ? parseInt(mpvM[1]) : 1;
      if (pvIdx <= numPVs) {
        let score = pvBuf[pvIdx]?.score ?? 0;
        const cpM = line.match(/\bscore cp (-?\d+)/);
        const mM  = line.match(/\bscore mate (-?\d+)/);
        if (cpM) score = parseInt(cpM[1]);
        if (mM) { const n = parseInt(mM[1]); score = n > 0 ? 100000 - n : -100000 - n; }
        const pvM = line.match(/\bpv\s+((?:[a-h][1-8][a-h][1-8][qrbn]?\s*)+)/);
        if (pvM) pvBuf[pvIdx] = { score, pv: pvM[1].trim().split(/\s+/).filter(Boolean) };
        else if (cpM || mM) pvBuf[pvIdx] = { score, pv: pvBuf[pvIdx]?.pv ?? [] };
      }
      if (line.startsWith('bestmove')) {
        // Same sort-by-score policy as the deepAnalyse worker — see the comment
        // there. Trust the cp/mate scores, not the multipv labels.
        const result = Array.from({ length: numPVs }, (_, i) => pvBuf[i + 1] ?? { score: 0, pv: [] })
          .filter(r => r.pv.length > 0)
          .sort((a, b) => b.score - a.score);
        pendingMulti?.(result); pendingMulti = null;
        (Object.keys(pvBuf) as unknown as number[]).forEach(k => delete pvBuf[k]);
      }
    };
    return {
      analyseMulti(fen: string, movetime: number, n = 3) {
        numPVs = n;
        return new Promise<Array<{ score: number; pv: string[] }>>(res => {
          // WATCHDOG (same idea as the deep worker). This panel has NO serialise
          // queue, so on top of recovering a LOST bestmove (backgrounded-tab
          // throttling), `finish` only touches shared state (pendingMulti, pvBuf)
          // if it is still the CURRENT call — a superseded call resolves ONLY its
          // own promise and never wipes the newer call's accumulating data.
          let settled = false;
          let hard: ReturnType<typeof setTimeout>;
          const bestEffort = () => Array.from({ length: numPVs }, (_, i) => pvBuf[i + 1] ?? { score: 0, pv: [] })
            .filter(r => r.pv.length > 0).sort((a, b) => b.score - a.score);
          const finish = (r: Array<{ score: number; pv: string[] }>) => {
            if (settled) return; settled = true;
            clearTimeout(nudge); clearTimeout(hard);
            if (pendingMulti === finish) {
              pendingMulti = null;
              (Object.keys(pvBuf) as unknown as number[]).forEach(k => delete pvBuf[k]);
            }
            res(r);
          };
          // Only force-resolve while the tab is VISIBLE; otherwise re-check shortly.
          const armHard = () => { hard = setTimeout(() => {
            if (settled) return;
            if (typeof document !== 'undefined' && document.hidden) { armHard(); return; }
            finish(bestEffort());
          }, (typeof document !== 'undefined' && document.hidden) ? 2000 : movetime + 10000); };
          const nudge = setTimeout(() => { try { worker.postMessage('stop'); } catch { /* worker gone */ } }, movetime + 5000);
          armHard();
          pendingMulti = finish;
          worker.postMessage('stop');
          worker.postMessage(`setoption name MultiPV value ${n}`);
          worker.postMessage(`position fen ${fen}`);
          worker.postMessage(`go movetime ${movetime}`);
        });
      }
    };
  }

  function pvToSan(fen: string, pv: string[], max = 6): string[] {
    const chess = new Chess(fen);
    const sans: string[] = [];
    for (const uci of pv.slice(0, max)) {
      try {
        const mv = chess.move({ from: uci.slice(0, 2) as any, to: uci.slice(2, 4) as any, promotion: (uci[4] ?? undefined) as any });
        if (!mv) break;
        sans.push(mv.san);
      } catch { break; }
    }
    return sans;
  }

  function formatLiveEval(cpWhitePov: number): string {
    if (cpWhitePov > 90000) return `#${100000 - cpWhitePov}`;
    if (cpWhitePov < -90000) return `#${cpWhitePov + 100000}`;
    const v = cpWhitePov / 100;
    return (v >= 0 ? '+' : '') + v.toFixed(2);
  }

  function currentAnalysisFen(): string | null {
    if (exploreChess) return exploreChess.fen();
    if (playbackIdx === 0) return 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
    return fullHistory[playbackIdx - 1]?.fenAfter ?? null;
  }

  // Engine source for the live ENGINE LINES panel. Uses the SAME server-native
  // Stockfish at the SAME depth (15) as the game review (deepAnalyse) and the
  // coach's position analysis — so the panel, the review facts, and the coach
  // can never disagree about a position. Falls back to the in-browser WASM only
  // if the server is unavailable, so the panel still works offline/degraded.
  // Returns the WASM-shape Array<{score, pv}> (cp from side-to-move POV; mate as
  // ±(100000-N)) so it's a drop-in for liveSf.analyseMulti.
  const LIVE_SERVER_DEPTH = 15;
  async function fetchLiveMultiPV(fen: string, n = 3): Promise<Array<{ score: number; pv: string[] }>> {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 8000);
    try {
      const res = await fetch('/api/analyze-fen', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ fen, depth: LIVE_SERVER_DEPTH, multiPV: n, timeoutMs: 7500 }),
        signal: ctrl.signal,
      });
      clearTimeout(t);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      const pvs = Array.isArray(data?.pvs) ? data.pvs : [];
      if (pvs.length === 0) throw new Error('empty pvs');
      return pvs.map((p: any) => {
        const score = typeof p.mate === 'number'
          ? (p.mate > 0 ? 100000 - p.mate : -100000 - p.mate)
          : (typeof p.cp === 'number' ? p.cp : 0);
        return { score, pv: Array.isArray(p.pv) ? p.pv : [] };
      });
    } catch {
      clearTimeout(t);
      return liveSf ? liveSf.analyseMulti(fen, 900, n) : []; // server down → local WASM fallback
    }
  }

  function scheduleLiveAnalysis() {
    if (liveDebounce) clearTimeout(liveDebounce);
    liveDebounce = setTimeout(async () => {
      if (!liveSf) return;
      const fen = currentAnalysisFen();
      if (!fen) return;

      // Single source of truth: if the current displayed position equals a moment's
      // post-move fen, serve the ENGINE LINES panel from that moment's cached server-deep
      // multi-PV (depth ~20). Otherwise fall through to a 900ms client-side WASM run.
      //
      // Moment evals are mover-relative; live-line scores are always White-relative.
      // MomentCommentary in momentByStepIdx — the commentary map deliberately omits engine
      // payload. Comparing only the position portion of the fen (pieces + stm + castling + ep)
      // because halfmove/fullmove counters can drift between reconstruction paths.
      const fenPos = (s: string) => s.split(' ').slice(0, 4).join(' ');
      const fenKey = fenPos(fen);
      const parkedMoment = moments.find(mm => fenPos(mm.fenAfter) === fenKey) ?? null;
      if (parkedMoment && parkedMoment.data) {
        const topPlies = ((parkedMoment.data as any).played_move_continuation ?? []) as Array<{ move: string }>;
        const altSlots = (parkedMoment.data as any).opponent_response_alternatives ?? [];
        const topLine: LiveLine = {
          whitePovScoreCp: moverPovToWhitePov(parkedMoment.moverEvalAfterCp, parkedMoment.color),
          sanMoves: topPlies.map((p: any) => p.move).slice(0, 6),
        };
        const altLines: LiveLine[] = altSlots
          .map((a: any) => ({ whitePovScoreCp: whitePovCp(a.white_pov_score_cp ?? 0), sanMoves: (a.pv ?? []).map((p: any) => p.move).slice(0, 6) }))
          .filter((l: LiveLine) => l.sanMoves.length > 0);
        liveLines = [topLine, ...altLines].filter(l => l.sanMoves.length > 0);
        liveLinesFen = fen;
        liveAnalysing = false;
        return;
      }

      liveAnalysing = true; liveLines = [];
      try {
        // Server-native engine (depth 15) — SAME source as the review + coach,
        // so the panel never disagrees with them. WASM is the fallback inside.
        const results = await fetchLiveMultiPV(fen, 3);
        const stm = fen.split(' ')[1];
        liveLines = results
          .filter(r => r.pv.length > 0)
          .map(r => ({ whitePovScoreCp: sideToMoveToWhitePov(sideToMoveCp(r.score), fen), sanMoves: pvToSan(fen, r.pv, 6) }));
        liveLinesFen = fen;
        // Cache the best move SAN for this position (used as "best was" when navigating away)
        if (liveLines[0]?.sanMoves[0]) liveBestByFen.set(fen, liveLines[0].sanMoves[0]);
        // Classify the explore move if we have the before-eval
        if (pendingExploreEvalBefore !== null && exploreChess && liveLines.length > 0) {
          const evalBefore = pendingExploreEvalBefore; // white's POV
          const sideToMoveAfterCp = sideToMoveCp(results[0]?.score ?? 0);
          const evalAfter = sideToMoveToWhitePov(sideToMoveAfterCp, fen);
          const moverWasWhite = stm === 'b'; // stm is AFTER the move, so mover was opposite
          const moverColor = moverWasWhite ? 'white' : 'black';
          const eB = whitePovToMoverPov(whitePovCp(evalBefore), moverColor);
          const eA = whitePovToMoverPov(evalAfter, moverColor);
          const wc = winChance(eB) - winChance(eA); // positive = mover lost win%
          let cls = wc >= 20 ? 'blunder' : wc >= 10 ? 'mistake' : wc >= 5 ? 'inaccuracy'
                  : wc >= 2 ? 'good' : wc >= -3 ? 'excellent' : 'best';
          const hist = exploreChess.history();
          const lastSan = hist[hist.length - 1] ?? '';
          // If the played move IS the engine's own #1 recommendation for the
          // position, it cannot be a mistake/blunder — any negative win-% swing
          // here is shallow live-eval noise (the 900ms WASM eval disagreeing
          // with itself across plies), not a real error. Cap at 'best'
          // unconditionally. (Previously this only upgraded excellent/good, so a
          // noisy eval could flag the engine's own top move as a "mistake".)
          if (pendingTopSan && lastSan === pendingTopSan) {
            cls = 'best';
          }
          exploreAnnotation = { san: lastSan, cls };
          pendingExploreEvalBefore = null;
          pendingTopSan = null;
        }
      } catch { /* worker terminated during navigation */ }
      liveAnalysing = false;
    }, 380);
  }

  // ── Explore mode (interactive variations) ─────────────────────────────────

  function showExplorePosition() {
    if (!cg || !exploreChess) return;
    chipHighlightSq = null; // navigating the board clears any coach-chip square marker
    const chess = exploreChess;
    const dests = new Map<Key, Key[]>();
    for (const mv of chess.moves({ verbose: true })) {
      const f = mv.from as Key;
      if (!dests.has(f)) dests.set(f, []);
      dests.get(f)!.push(mv.to as Key);
    }
    const hist = chess.history({ verbose: true });
    const last = hist.length > 0 ? hist[hist.length - 1] : null;
    cg.set({
      fen: chess.fen(),
      orientation: boardOrientation,
      turnColor: chess.turn() === 'w' ? 'white' : 'black',
      check: chess.inCheck() ? (chess.turn() === 'w' ? 'white' : 'black') : false,
      lastMove: last ? [last.from as Key, last.to as Key] : [],
      drawable: { autoShapes: [], enabled: false },
      movable: { free: false, color: chess.turn() === 'w' ? 'white' : 'black', dests },
      draggable: { enabled: true },
      selectable: { enabled: true },
      events: { move: handleBoardExploreMove },
    });
  }

  function saveCurrentVariation() {
    if (exploreChess && exploreAnchorIdx !== null) {
      const hist = exploreChess.history();
      if (hist.length > 0) {
        const updated = new Map(savedVariations);
        updated.set(exploreAnchorIdx, { anchorPlaybackIdx: exploreAnchorIdx, moves: [...hist], annotation: exploreAnnotation });
        savedVariations = updated;
      }
    }
  }

  function captureEvalBeforeMove() {
    // Capture current eval and top SAN (white's POV) right before an explore move is applied
    const fen = currentAnalysisFen();
    if (liveLines.length > 0 && liveLinesFen === fen) {
      pendingExploreEvalBefore = liveLines[0].whitePovScoreCp;
      pendingTopSan = liveLines[0].sanMoves[0] ?? null;
    } else {
      pendingExploreEvalBefore = null;
      pendingTopSan = null;
    }
  }

  function handleBoardExploreMove(orig: Key, dest: Key) {
    if (!exploreChess) return;
    try {
      captureEvalBeforeMove();
      exploreAnnotation = null;
      exploreChess.move({ from: orig as any, to: dest as any, promotion: 'q' });
      exploreChess = exploreChess;
      showExplorePosition();
      scheduleLiveAnalysis();
    } catch { /* illegal move */ }
  }

  // Called when user drags a piece directly on the game board (not yet in explore mode)
  function startExploreFromBoard(orig: Key, dest: Key) {
    const fen = playbackIdx === 0
      ? (fullHistory[0]?.fen ?? 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1')
      : (fullHistory[playbackIdx - 1]?.fenAfter ?? null);
    if (!fen) return;
    captureEvalBeforeMove();
    exploreAnnotation = null;
    exploreAnchorIdx = playbackIdx;
    exploreChess = new Chess(fen);
    try {
      exploreChess.move({ from: orig as any, to: dest as any, promotion: 'q' });
      exploreChess = exploreChess;
      showExplorePosition();
      scheduleLiveAnalysis();
    } catch { exploreChess = null; exploreAnchorIdx = null; pendingExploreEvalBefore = null; pendingTopSan = null; }
  }

  function clickLineMove(san: string) {
    if (!san) return;
    if (!exploreChess) {
      const fen = currentAnalysisFen();
      if (!fen) return;
      captureEvalBeforeMove();
      exploreAnnotation = null;
      exploreAnchorIdx = playbackIdx;
      exploreChess = new Chess(fen);
    } else {
      captureEvalBeforeMove();
      exploreAnnotation = null;
    }
    try {
      exploreChess.move(san);
      exploreChess = exploreChess;
      showExplorePosition();
      scheduleLiveAnalysis();
    } catch { /* invalid SAN for this position */ }
  }

  function exitExploration() {
    saveCurrentVariation();
    exploreChess = null; exploreAnchorIdx = null;
    exploreAnnotation = null; pendingExploreEvalBefore = null; pendingTopSan = null;
    liveLines = [];
    showCurrentPosition();
    scheduleLiveAnalysis();
  }

  // Trigger live analysis on every position change
  $: if (phase === 'results' && liveSf) { playbackIdx; scheduleLiveAnalysis(); }

  // ── Analyse selected game ──────────────────────────────────────────────────

  async function analyseSelectedGame(game: GameListItem) {
    sfWorker?.terminate(); sfWorker = null;
    selectedGame = game;
    phase = 'analysing';
    moments = []; fullHistory = []; evalHistory = []; preMovesBestSan = [];
    verifiedByStep = new Map(); verifiedErrorByStep = new Map(); verifiedLoadingStep = null;
    explanationRequestedSteps = new Set();
    trainState = 'idle'; trainMessage = '';
    deepVerifying = false; deepDone = 0; deepTotal = 0;
    chatMessages = []; chatInput = ''; currentAnalysisReportByStep = new Map(); currentQuestionReportByStep = new Map(); // fresh review → fresh coach state
    previewLine = null; previewChess = null; previewPly = 0;  // drop any line preview
    liveBestByFen = new Map(); bestMoveStepIndices = new Set();
    exploreChess = null; exploreAnchorIdx = null; savedVariations = new Map();
    isPlaying = false; playbackIdx = 0; activeMomentIdx = null; gameEnded = false;
    analysisProgress = 0; analysisStatus = 'Checking cache…';

    // Cache short-circuit: if this game has been analyzed before and the
    // blob is the current version, restore state directly and skip the
    // 1–3 minute Stockfish pass entirely.
    const gameHash = await computeGameHash(game);
    const cached = await fetchAnalysisCache(gameHash);
    if (cached) {
      moments              = cached.moments;
      fullHistory          = cached.fullHistory;
      evalHistory          = cached.evalHistory;
      preMovesBestSan      = cached.preMovesBestSan;
      bestMoveStepIndices  = new Set(cached.bestMoveStepIndices);
      gameStats            = cached.gameStats;
      // The fresh-analysis path below sets board orientation from the user's
      // colour, but the cache short-circuit returns before it — so a restored
      // game was always drawn White-side-up. Set it here too, using the same
      // canonical rule (game's player names vs the fetched username) as the
      // labels/report. Opening name isn't in the cache blob, so re-derive it.
      boardOrientation = (game.white ?? '').toLowerCase() === fetchUsername.toLowerCase() ? 'white' : 'black';
      try {
        const c = new Chess();
        c.loadPgn(game.pgn.trim());
        const rawOpening = c.header()['Opening'] ?? null;
        openingName = (rawOpening && rawOpening !== 'Standard') ? rawOpening : null;
      } catch { openingName = null; }
      // The fresh-analysis path starts the live engine (which makes the board
      // movable for exploring lines) at the very end — but the cache
      // short-circuit returns before that, so restored games were read-only.
      // Start it here too so exploration works on cached reviews.
      try {
        liveWorker?.terminate(); liveWorker = null; liveSf = null;
        liveWorker = new Worker('/engines/stockfish-nnue-16-single.js');
        liveSf = await initLiveSf(liveWorker);
      } catch { liveWorker = null; liveSf = null; }
      analysisProgress     = 100;
      analysisStatus       = 'Restored from cache';
      if (currentUserId && trainState === 'idle') void trainTheseBlunders();
      phase                = 'reportcard';
      await tick();
      return;
    }
    analysisStatus = 'Starting engine…';

    try { sfWorker = new Worker('/engines/stockfish-nnue-16-single.js'); }
    catch { phase = 'gamelist'; return; }

    let sf: Awaited<ReturnType<typeof initStockfish>>;
    try { sf = await initStockfish(sfWorker); }
    catch { sfWorker?.terminate(); sfWorker = null; phase = 'gamelist'; return; }

    // ── Deep analysis fetcher with WASM fallback ─────────────────────────────
    // Calls the server-side native Stockfish at depth 20 via /api/analyze-fen.
    // Falls back to the in-browser WASM at 900ms if the server times out, fails,
    // or returns malformed data. Returns the same shape as sf.analyseMulti so
    // it's a drop-in replacement: Array<{ score: number; pv: string[] }>.
    //
    // Score encoding matches the WASM convention: integer centipawns from
    // side-to-move POV, with mate encoded as ±(100000-N) for mate-in-N.
    // Depth 15 is where top moves converge for blunder-finding; the coach
    // proxy (/api/review/explain) analyses at the SAME depth so its best
    // move never disagrees with the header's. Timeout needs to absorb queue
    // backlog: with DEEP_CONCURRENCY client workers each firing 2 parallel
    // fetches across a 3-engine server pool, the second request in each
    // engine queue waits for the first to finish — a too-tight cap thrashes
    // everything onto the slow WASM fallback chain.
    const DEEP_SERVER_DEPTH = 15;
    const DEEP_SERVER_TIMEOUT_MS = 8000;
    let deepServerDisabled = false; // sticky flag: once we hit a non-recoverable error, stop trying
    // Diagnostic counters — printed at end of analyseSelectedGame so we can see
    // how often the fast server path is actually hit vs the slow WASM fallback.
    let deepStatHits = 0;
    let deepStatFallbacks = 0;
    let deepStatTotal = 0;

    // Note: the shared WASM worker is now internally serialised inside
    // initStockfish — any analyse/analyseMulti calls (including null-move
    // probes and fallbacks from concurrent deep workers) queue safely
    // without clobbering each other's pending callbacks. No extra chain
    // needed at this layer.

    async function fetchDeepAnalysis(fen: string, n = 3): Promise<Array<{ score: number; pv: string[] }>> {
      deepStatTotal++;
      // Skip server entirely if it's already proven unavailable this session.
      if (deepServerDisabled) { deepStatFallbacks++; return sf.analyseMulti(fen, DEEP_MS, n); }

      const ctrl = new AbortController();
      const abortTimer = setTimeout(() => ctrl.abort(), DEEP_SERVER_TIMEOUT_MS);
      try {
        const res = await fetch('/api/analyze-fen', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ fen, depth: DEEP_SERVER_DEPTH, multiPV: n, timeoutMs: DEEP_SERVER_TIMEOUT_MS - 500 }),
          signal: ctrl.signal,
        });
        clearTimeout(abortTimer);
        if (!res.ok) {
          // 5xx, 4xx — fall back, but don't permanently disable for transient errors.
          console.warn(`[deep-server] HTTP ${res.status}, falling back to WASM`);
          deepStatFallbacks++;
          return sf.analyseMulti(fen, DEEP_MS, n);
        }
        const data = await res.json();
        const pvs = Array.isArray(data?.pvs) ? data.pvs : [];
        if (pvs.length === 0) {
          console.warn('[deep-server] empty pvs, falling back to WASM');
          deepStatFallbacks++;
          return sf.analyseMulti(fen, DEEP_MS, n);
        }
        // Convert server PV shape → WASM shape.
        const converted = pvs.map((p: any) => {
          let score: number;
          if (typeof p.mate === 'number') {
            score = p.mate > 0 ? 100000 - p.mate : -100000 - p.mate;
          } else {
            score = typeof p.cp === 'number' ? p.cp : 0;
          }
          return { score, pv: Array.isArray(p.pv) ? p.pv : [] };
        }).filter((x: any) => x.pv.length > 0);
        if (converted.length === 0) { deepStatFallbacks++; return sf.analyseMulti(fen, DEEP_MS, n); }
        deepStatHits++;
        return converted as Array<{ score: number; pv: string[] }>;
      } catch (e: any) {
        clearTimeout(abortTimer);
        // AbortError or network failure. Stickily disable IF the binary
        // is unreachable; let transient timeouts retry next call.
        if (e?.message?.includes('Stockfish binary not found')) {
          console.warn('[deep-server] binary missing, disabling for rest of session');
          deepServerDisabled = true;
        } else if (e?.name === 'AbortError') {
          console.warn('[deep-server] timed out, falling back to WASM');
        } else {
          console.warn('[deep-server] error, falling back to WASM:', e?.message ?? e);
        }
        deepStatFallbacks++;
        return sf.analyseMulti(fen, DEEP_MS, n);
      }
    }

    // DEEP_MS is the WASM fallback budget — only used when the server fetcher fails.
    const SKIP_HALF_MOVES = 8, QUICK_MS = 25, DEEP_MS = 900;
    const QUICK_THRESHOLD = 5, SUPPLEMENTAL_THRESHOLD = 2;
    const MIN_MOMENTS = 5, BACKFILL_THRESHOLD = 2;

    // Parse PGN
    let history: Move[] = [];
    let userColor: 'white' | 'black' = 'white';
    let knownColor = false;
    try {
      const chess = new Chess();
      chess.loadPgn(game.pgn.trim());
      history = chess.history({ verbose: true });
      currentGameTotalMoves = Math.ceil(history.length / 2);
      const h = chess.header();
      const uL = fetchUsername.toLowerCase();
      const wL = (h['White'] ?? '').toLowerCase(), bL = (h['Black'] ?? '').toLowerCase();
      // Derive the user's colour from the game-list player names — the app's
      // canonical source, the same one the labels/ratings/report use — with the
      // PGN headers only as a fallback. The old logic used PGN headers alone and
      // defaulted to White when they were absent/mismatched, which flipped the
      // board (and disagreed with the labels) for Black players whose stored PGN
      // had no White/Black tags. Default to Black here too, matching the labels.
      const giW = (game.white ?? '').toLowerCase();
      const giB = (game.black ?? '').toLowerCase();
      knownColor = !!uL && (giW === uL || giB === uL || wL === uL || bL === uL);
      userColor = (giW === uL || wL === uL) ? 'white' : 'black';
      const rawOpening = h['Opening'] ?? null;
      openingName = (rawOpening && rawOpening !== 'Standard') ? rawOpening : null;
    } catch { sfWorker?.terminate(); sfWorker = null; phase = 'gamelist'; return; }

    boardOrientation = userColor;

    // Rating-adjusted classification thresholds (userColor now known)
    const playerRatingRaw = userColor === 'white' ? (game.whiteRating ?? 1400) : (game.blackRating ?? 1400);
    const ratM = ratingMultiplier(playerRatingRaw);
    analysisRatingMult = ratM;
    const BLUNDER_THRESHOLD   = 22 * ratM;
    const MISTAKE_THRESHOLD   = 12 * ratM;
    const EP_INACCURACY       = 6  * ratM;
    const EP_GOOD             = 3  * ratM;
    const GREAT_THRESHOLD     = 4  * ratM;  // was 5 — too restrictive in practice
    // Was 10 — almost no move ever hit this because the engine's eval already
    // accounted for the best move. 6 means "the move was meaningfully better
    // than what was expected" — actually achievable on real finds.
    const BRILLIANT_THRESHOLD = 6  * ratM;
    const BEST_MOVE_FALLBACK  = 3  * ratM;

    // Build full move history (needed for playback regardless of analysis)
    const histChess = new Chess();
    const builtHistory: HistoryStep[] = [];
    for (const [stepIndex, m] of history.entries()) {
      const fen = histChess.fen();
      const turn: 'white' | 'black' = histChess.turn() === 'w' ? 'white' : 'black';
      const moveNum = histChess.moveNumber();
      try {
        const mv = histChess.move(m.san);
        if (!mv) break;
        builtHistory.push({
          stepIndex,
          ply: stepIndex + 1,
          color: turn,
          fen,
          fenAfter: histChess.fen(),
          san: m.san,
          uci: mv.from + mv.to + (mv.promotion ?? ''),
          moveNumber: moveNum,
          playerColor: turn,
        });
      } catch { break; }
    }
    fullHistory = builtHistory;

    // Pass 1: quick scan — primary candidates + supplemental (for backfill) + opponent swings
    type Candidate = { fen: string; fenAfter: string; m: Move; moveNum: number; turn: 'white' | 'black'; isUserMove: boolean; quickWinChange: number; wasQuickBest?: boolean; stepIdx: number; isSac?: boolean };
    const candidates: Candidate[] = [];
    const positiveHunt: Candidate[] = [];
    const supplementalCandidates: Candidate[] = [];
    // Cap for the great/brilliant/best hunt: sacs always make the cut (only
    // road to a brilliant), plus the K most-improving other moves.
    const POSITIVE_HUNT_CAP = 10;
    const scanChess = new Chess();
    // evalHist[playbackIdx] = eval from white's POV at that board position (0 = start)
    const evalHist: number[] = new Array(fullHistory.length + 1).fill(0);
    // Accumulators for report card accuracy
    let userWinLossTotal = 0, userMoveTotal = 0;
    let oppWinLossTotal = 0, oppMoveTotal = 0;

    // Carry the previous iteration's "after" analysis forward to use as the
    // current iteration's "before" — they're literally the same position at the
    // same QUICK_MS budget, so analysing twice was pure waste. Halves quick-scan
    // engine calls with zero quality cost.
    let carriedScore: number | null = null;
    let carriedBestmove: string | null = null;

    for (let i = 0; i < history.length; i++) {
      const m = history[i];
      const turn: 'white' | 'black' = scanChess.turn() === 'w' ? 'white' : 'black';
      const fen = scanChess.fen();
      const moveNum = scanChess.moveNumber();
      const isUserMove = !knownColor || turn === userColor;
      if (i >= SKIP_HALF_MOVES) {
        analysisStatus = `Scanning move ${moveNum}…`;
        // The quick scan is the whole visible loading phase (deep
        // verification streams behind the report card) — run the bar to 100.
        analysisProgress = Math.round((i / history.length) * 100);
        let sideToMoveBeforeCp: number, quickBest: string;
        if (carriedScore !== null) {
          sideToMoveBeforeCp = carriedScore;
          quickBest = carriedBestmove ?? '';
        } else {
          const r = await sf.analyse(fen, QUICK_MS);
          sideToMoveBeforeCp = r.score; quickBest = r.bestmove;
        }
        const evalB = toUnifiedCp(sideToMoveBeforeCp);
        // Store raw (unclipped) white's-POV score so mate distance is preserved for display
        evalHist[i] = sideToMoveToWhitePov(sideToMoveCp(sideToMoveBeforeCp), fen);
        // Store best move SAN for this position (before the move) for "best was" display
        if (quickBest && quickBest !== '(none)') {
          const bms = pvToSan(fen, [quickBest], 1);
          preMovesBestSan[i] = bms[0] ?? '';
        }
        try { scanChess.move(m.san); } catch { break; }
        const fenAfter = scanChess.fen();
        const afterAnalysis = await sf.analyse(fenAfter, QUICK_MS);
        const sideToMoveAfterCp = afterAnalysis.score;
        // Cache for next iteration: fenAfter is the next iteration's "fen".
        carriedScore = sideToMoveAfterCp;
        carriedBestmove = afterAnalysis.bestmove;
        const winChange = winChance(evalB) - winChance(-toUnifiedCp(sideToMoveAfterCp));
        // Store raw (unclipped) white's-POV score after the move
        evalHist[i + 1] = sideToMoveToWhitePov(sideToMoveCp(sideToMoveAfterCp), fenAfter);
        // Accumulate win% loss for accuracy calculation
        if (isUserMove) { userWinLossTotal += Math.max(0, winChange); userMoveTotal++; }
        else             { oppWinLossTotal  += Math.max(0, winChange); oppMoveTotal++;  }

        if (isUserMove) {
          const playedBestQuick = quickBest && quickBest !== '(none)' && quickBest === m.from + m.to;
          // A material sacrifice is the ONLY road to a 'brilliant', and the quick scan
          // often rates a sound sac as merely "fine" (tiny win% change) — which would keep
          // it out of the candidate set and make brilliants impossible. So force every
          // sacrifice into deep analysis, where soundSac decides if it's brilliant.
          let isSac = false;
          try { isSac = isMoveSacrifice(fen, m.san).isSacrifice; } catch { /* not a sac */ }
          // Mistake-shaped swings are always verified. Improving moves and
          // best-move matches go into a separate "positive hunt" pool that is
          // CAPPED after the scan — deep-analysing every slightly-improving
          // move doubled the deep pass for no visible gain (they only feed
          // great/best labels, not mistakes).
          if (winChange >= EP_INACCURACY)
            candidates.push({ fen, fenAfter, m, moveNum, turn, isUserMove: true, quickWinChange: winChange, wasQuickBest: playedBestQuick || false, stepIdx: i });
          else if (winChange < 0 || playedBestQuick || isSac)
            positiveHunt.push({ fen, fenAfter, m, moveNum, turn, isUserMove: true, quickWinChange: winChange, wasQuickBest: playedBestQuick || false, stepIdx: i, isSac });
          else if (winChange >= SUPPLEMENTAL_THRESHOLD)
            supplementalCandidates.push({ fen, fenAfter, m, moveNum, turn, isUserMove: true, quickWinChange: winChange, stepIdx: i });
        } else {
          // Same logic for opponent: shallow eval undersells brilliants too
          if (winChange >= EP_INACCURACY || winChange <= -EP_GOOD / 2)
            candidates.push({ fen, fenAfter, m, moveNum, turn, isUserMove: false, quickWinChange: winChange, stepIdx: i });
        }
      } else {
        try { scanChess.move(m.san); } catch { break; }
      }
    }
    evalHistory = evalHist; // single reactive assignment after scan

    // Apply the positive-hunt cap: mistakes were queued first (streamed to
    // the user soonest), then sacs, then the best of the improvers.
    {
      const sacs = positiveHunt.filter(c => c.isSac);
      const others = positiveHunt
        .filter(c => !c.isSac)
        .sort((a, b) => a.quickWinChange - b.quickWinChange)
        .slice(0, POSITIVE_HUNT_CAP);
      candidates.push(...sacs, ...others.filter(c => !sacs.includes(c)));
    }

    // The one place the sidebar list is assembled from raw results — used
    // both while streaming (below) and for the final assignment, so a moment
    // never appears during analysis only to vanish at the end.
    const assembleMoments = (): Moment[] => {
      const userGood = allMoments
        .filter(m => m.player === 'user' && (m.momentType === 'great' || m.momentType === 'brilliant'))
        .sort((a, b) => a.winChangePct - b.winChangePct)
        .slice(0, 3);
      const rest = allMoments.filter(
        m => !(m.player === 'user' && (m.momentType === 'great' || m.momentType === 'brilliant')),
      );
      return [...rest, ...userGood].sort((a, b) => a.moveNumber - b.moveNumber);
    };
    // Report-card stats. Callable at any point: accuracy is exact from the
    // quick scan; moment counts reflect whatever has been verified so far
    // and are recomputed as moments stream in.
    const lichessAccuracy = (avgLoss: number) =>
      Math.round(Math.max(0, Math.min(100, 103.1668 * Math.exp(-0.04354 * avgLoss) - 3.1669)) * 10) / 10;

    function phaseGrade(player: 'user' | 'opponent', fromMove: number, toMove: number): 'good' | 'ok' | 'poor' {
      const phaseMs = moments.filter(m => m.player === player && m.moveNumber >= fromMove && m.moveNumber <= toMove);
      const blunders  = phaseMs.filter(m => m.momentType === 'blunder').length;
      const mistakes  = phaseMs.filter(m => m.momentType === 'mistake').length;
      if (blunders >= 1 || mistakes >= 2) return 'poor';
      if (mistakes >= 1) return 'ok';
      return 'good';
    }

    function buildPlayerStats(player: 'user' | 'opponent', avgLoss: number, total: number): PlayerStats {
      const pms = moments.filter(m => m.player === player);
      const count = (t: string) => pms.filter(m => m.momentType === t).length;
      const classified = count('blunder') + count('mistake') + count('inaccuracy') + count('miss') + count('great') + count('brilliant') + count('good');
      return {
        accuracy:        lichessAccuracy(total > 0 ? avgLoss / total : 0),
        brilliant:       count('brilliant'),
        great:           count('great'),
        best:            Math.max(0, total - classified),
        mistake:         count('mistake'),
        miss:            count('miss'),
        blunder:         count('blunder'),
        inaccuracy:      count('inaccuracy'),
        openingGrade:    phaseGrade(player, 1, 10),
        middlegameGrade: phaseGrade(player, 11, 30),
        endgameGrade:    phaseGrade(player, 31, 999),
        totalMoves:      total,
      };
    }

    const computeGameStats = () => {
      gameStats = {
        user:     buildPlayerStats('user',     userWinLossTotal, userMoveTotal),
        opponent: buildPlayerStats('opponent', oppWinLossTotal,  oppMoveTotal),
        openingName,
      };
    };

    // Publish the streamed list and keep the active moment pinned to its STEP
    // (indexes shift as earlier moments arrive).
    const streamMoments = () => {
      const activeStep = activeMomentIdx !== null ? moments[activeMomentIdx]?.stepIndex : null;
      moments = assembleMoments();
      if (activeStep != null) {
        const i = moments.findIndex(m => m.stepIndex === activeStep);
        activeMomentIdx = i >= 0 ? i : null;
      }
      computeGameStats();
    };

    // ── Progressive reveal ── the quick scan is enough to watch the game:
    // full move list, eval history, board. Flip to the review straight away
    // and let deep verification stream key moments in behind the playback
    // (candidates are roughly chronological, so moments usually land ahead
    // of the playback cursor). The report card appears as a sidebar button
    // when everything is verified — never yanking the user off the board.
    try {
      liveWorker?.terminate(); liveWorker = null; liveSf = null;
      liveWorker = new Worker('/engines/stockfish-nnue-16-single.js');
      liveSf = await initLiveSf(liveWorker);
    } catch { liveWorker = null; liveSf = null; }

    computeGameStats();
    deepVerifying = true;
    deepDone = 0;
    deepTotal = candidates.length;
    analysisProgress = 100;
    phase = 'reportcard';
    await tick();

    // Helper: deep-analyse one candidate.
    // Always builds the Moment for user moves so the caller can cache it without re-running.
    // Returns { moment, winChange, isKeyMoment }:
    //   isKeyMoment = should appear in the sidebar (blunder/mistake/inaccuracy/great/brilliant)
    //   moment is null only for opponent moves that aren't a blunder/brilliant
    async function deepAnalyse(c: Candidate, inaccuracyFloor: number): Promise<{ moment: Moment | null; winChange: number; isKeyMoment: boolean }> {
      const { fen, fenAfter, m, moveNum, turn, isUserMove } = c;
      // Pre-move and post-move analysis are independent — fire them in
      // parallel and await both. Cuts the per-candidate latency roughly
      // in half (was sequential before).
      //
      // Multi-PV: top 3 lines. multi[0] is the best; multi[1..] are
      // alternatives within ~50cp typically — used to tell Claude when
      // several moves are roughly equivalent (kills "this was THE move"
      // overclaim). The post-move runner-ups become
      // `opponent_response_alternatives` shown in the UI's ENGINE LINES panel.
      // Before-position needs 3 lines (best + alternatives for "roughly equal
      // moves" context). After-position only feeds the best reply plus ONE
      // runner-up for the ENGINE LINES panel — MultiPV divides the search, so
      // 2 instead of 3 is a straight speedup on half our deep calls.
      const [multi, afterMulti] = await Promise.all([
        fetchDeepAnalysis(fen, 3),
        fetchDeepAnalysis(fenAfter, 2),
      ]);
      const top = multi[0] ?? { score: 0, pv: [] };
      const sideToMoveBeforeCp = top.score;
      const bestPv = top.pv;
      const bestmove = top.pv[0] ?? '';
      const alternatives = multi.slice(1).filter(x => x.pv.length > 0);
      const evalB = toUnifiedCp(sideToMoveBeforeCp);
      const afterTop = afterMulti[0] ?? { score: 0, pv: [] };
      const sideToMoveAfterCp = afterTop.score;
      const contPv = afterTop.pv;
      const afterAlts = afterMulti.slice(1).filter(x => x.pv.length > 0);
      const evalA = -toUnifiedCp(sideToMoveAfterCp);
      // White's-POV cp for each alt (used by the UI sort/display).
      const stmAfter = fenAfter.split(' ')[1]; // 'w' or 'b' — side to move at fenAfter
      const afterAltsForUI = afterAlts.map(alt => ({
        white_pov_score_cp: stmAfter === 'w' ? alt.score : -alt.score,
        eval: formatEval(stmAfter === 'w' ? alt.score : -alt.score),
        pv: buildPvData(fenAfter, alt.pv),
      }));

      // TEMP DIAGNOSTIC — raw post-move multi-PV exactly as returned (before any
      // sign/perspective handling), so we can see whether afterMulti[0] is truly
      // the best reply and which sign convention each line carries. Resolves the
      // "refutation says hxg5 (-4.48) but Qxg5 (+2.6) is better" inconsistency.
      try {
        const firstSan = (uciPv: string[]): string => {
          try { const b = new Chess(fenAfter); const mv = b.move({ from: uciPv[0]?.slice(0,2) as any, to: uciPv[0]?.slice(2,4) as any, promotion: uciPv[0]?.[4] as any }); return mv?.san ?? uciPv[0] ?? '?'; } catch { return uciPv[0] ?? '?'; }
        };
        console.log(`[after-multi] move=${m.san} stmAfter=${stmAfter} sideToMoveAfterCp=${sideToMoveAfterCp} moverEvalAfterCp=${evalA} ::`,
          afterMulti.map(x => `${firstSan(x.pv)}=${x.score}`).join('  '));
      } catch {}

      // Best-move opponent replies — the "why not just take it?" data. When the
      // best move offers a piece (its landing square is capturable by the
      // opponent), the engine's main line usually shows the opponent NOT taking;
      // we additionally compute the opponent's options so the coach can explain
      // why grabbing the piece is worse. Gated to a capturable best move so the
      // extra engine call only fires on sacrifices/capturable checks.
      let bestMoveOppReplies: Array<{ eval: string; pv: PvMove[]; is_capture_of_best_piece: boolean }> = [];
      try {
        if (bestPv.length > 0) {
          const afterBest = new Chess(fen);
          const bestMv = afterBest.move({ from: bestPv[0].slice(0, 2) as any, to: bestPv[0].slice(2, 4) as any, promotion: bestPv[0][4] as any ?? undefined });
          if (bestMv) {
            const destSq = bestMv.to;
            const afterBestFen = afterBest.fen();
            const replyLegal = afterBest.moves({ verbose: true }) as Move[];
            const captureOfBest = replyLegal.some(lm => lm.to === destSq && (lm.flags.includes('c') || lm.flags.includes('e')));
            if (captureOfBest) {
              const bestReplyMulti = await fetchDeepAnalysis(afterBestFen, 3);
              // After the best move it is always the OPPONENT to move, so each
              // reply's side-to-move score is opponent-POV; negate to render it
              // from the best-mover's perspective (matches Section 6's framing).
              bestMoveOppReplies = bestReplyMulti
                .filter(r => r.pv.length > 0)
                .slice(0, 3)
                .map(r => ({
                  eval: formatEval(-r.score),
                  pv: buildPvData(afterBestFen, r.pv),
                  is_capture_of_best_piece: (r.pv[0]?.slice(2, 4) === destSq),
                }));
            }
          }
        }
      } catch (e) { /* best-move-reply analysis is best-effort; never break the moment */ }

      // Null-move threat: what does the opponent do if the user passes? Reveals the
      // threat the best move is addressing. Only meaningful for user moves. Short
      // movetime (200ms) — we only need the direction, not deep accuracy.
      let nullMoveThreat: { opponent_best_move: string; eval_if_passed: string; captures: string[] } | null = null;
      if (isUserMove) {
        try {
          const passedFen = swapTurnInFen(fen);
          const { pv: passedPv, score: sideToMovePassedCp } = await sf.analyse(passedFen, 200);
          if (passedPv.length > 0) {
            const passedLine = buildPvData(passedFen, passedPv);
            nullMoveThreat = {
              opponent_best_move: passedLine[0]?.move ?? '',
              eval_if_passed: formatEval(-toUnifiedCp(sideToMovePassedCp)),
              captures: passedLine.filter(p => p.captured_piece).map(p => p.captured_piece!),
            };
          }
        } catch {}
      }
      const evalDrop = evalB - evalA;
      const winChange = winChance(evalB) - winChance(evalA);
      const player: 'user' | 'opponent' = isUserMove ? 'user' : 'opponent';

      let momentType: 'blunder' | 'mistake' | 'inaccuracy' | 'good' | 'excellent' | 'best' | 'great' | 'brilliant' | 'miss' | null = null;
      // Deep analysis is authoritative. The 25ms scan only nominates positions
      // for this pass; it must never decide the final label or coaching claim.
      // Also: delivering checkmate is always 'best' regardless of which mating line the engine suggests.
      const deliveredMate = new Chess(fenAfter).isCheckmate();
      // Convert bestmove UCI → SAN for a reliable comparison (UCI match misses promotions where
      // bestmove="e7e8q" but m.from+m.to="e7e8", and also handles engine non-determinism edge cases).
      const bestMoveSan = (() => {
        try {
          if (bestmove && bestmove !== '(none)') {
            const tmp = new Chess(fen);
            const mv = tmp.move({ from: bestmove.slice(0,2) as any, to: bestmove.slice(2,4) as any, promotion: bestmove[4] as any ?? undefined });
            return mv?.san ?? null;
          }
        } catch {}
        return null;
      })();
      const playedBest = deliveredMate ||
        (!!bestmove && bestmove !== '(none)' && (bestmove === m.from + m.to || bestMoveSan === m.san));
      // cp-based floors: when the position is already lopsided, win% is insensitive to large
      // eval swings (the sigmoid is flat at extremes). A move that drops ≥150cp should never
      // be classified better than 'mistake'; ≥80cp never better than 'inaccuracy'.
      // The `winChange >= EP_GOOD` guard ensures we don't penalise genuinely improving moves
      // (evalDrop is negative for those, so the guard never fires in that direction anyway).
      const CP_MISTAKE_FLOOR    = 150; // ~bishop/knight
      const CP_INACCURACY_FLOOR = 80;  // ~full pawn

      if (isUserMove) {
        // Brilliant-move detection: a sound sacrifice — the move gives up ≥2 pawns of
        // material (SEE) yet the position stays non-losing AND it didn't bleed win%.
        // This NO LONGER requires the move to be the engine's literal #1: a human can
        // find a brilliant sac the engine ranks a hair below its top pick, and the old
        // "must be best AND eval ≥ 0" gate made brilliants effectively never fire.
        // `evalA` = resulting eval from the player's POV; `top.score` = best-line eval,
        // player's POV. Forced-only-move positives are downgraded to 'best' below.
        let soundSac = false;
        try {
          const sacInfo = isMoveSacrifice(fen, m.san);
          const stillOk = evalA >= -60 && top.score >= -60; // not throwing the game
          soundSac = sacInfo.isSacrifice && stillOk && winChange <= EP_GOOD;
        } catch (e) {
          console.warn(`[brilliant-check] failed for move ${moveNum} ${m.san}:`, e);
        }
        if      (soundSac)                                                                                momentType = 'brilliant';
        else if (playedBest)                                                                             momentType = 'best';
        else if (winChange >= BLUNDER_THRESHOLD)                                                          momentType = 'blunder';
        else if (winChange >= MISTAKE_THRESHOLD    || (evalDrop >= CP_MISTAKE_FLOOR    && winChange >= EP_INACCURACY)) momentType = 'mistake';
        else if (winChange >= EP_INACCURACY        || (evalDrop >= CP_INACCURACY_FLOOR && winChange >= EP_GOOD))       momentType = 'inaccuracy';
        else if (winChange >= EP_GOOD)                                                                    momentType = 'good';
        else if (winChange <= -BRILLIANT_THRESHOLD && bestmove !== '(none)')                              momentType = 'brilliant';
        else if (winChange <= -GREAT_THRESHOLD     && bestmove !== '(none)')                              momentType = 'great';
        else                                                                                              momentType = 'excellent';
      } else {
        if      (deliveredMate)                                                                              momentType = 'best';
        else if (winChange >= BLUNDER_THRESHOLD)                                                             momentType = 'blunder';
        else if (winChange >= MISTAKE_THRESHOLD    || (evalDrop >= CP_MISTAKE_FLOOR    && winChange >= EP_INACCURACY)) momentType = 'mistake';
        else if (winChange >= EP_INACCURACY        || (evalDrop >= CP_INACCURACY_FLOOR && winChange >= EP_GOOD))       momentType = 'inaccuracy';
        else if (winChange <= -BRILLIANT_THRESHOLD)                                                          momentType = 'brilliant';
        else if (winChange <= -GREAT_THRESHOLD)                                                              momentType = 'great';
      }
      // A move that was the ONLY legal option is never "great" or "brilliant" —
      // there was no choice to find, so it can't be a skill highlight (a forced
      // king move out of check is the classic case). Downgrade forced positives
      // to 'best', which is accurate and (for a user move) drops it from the
      // positive key-moment set.
      if (momentType === 'great' || momentType === 'brilliant') {
        let onlyLegalMove = false;
        try { onlyLegalMove = new Chess(fen).moves().length === 1; } catch { /* keep as-is on parse failure */ }
        if (onlyLegalMove) momentType = 'best';
      }
      // [CLASSIFY] log — fires only for sidebar-visible moment types so you can filter on this tag
      // to see across runs whether the numbers are stable or the threshold logic is wrong.
      if (momentType && momentType !== 'good' && momentType !== 'excellent') {
        const reason =
          momentType === 'best'      ? `playedBest (bestMoveSan=${bestMoveSan ?? bestmove})` :
          momentType === 'blunder'   ? `winChange ${winChange.toFixed(2)}% ≥ blunder ${BLUNDER_THRESHOLD.toFixed(2)}%` :
          momentType === 'mistake'   ? (winChange >= MISTAKE_THRESHOLD ? `winChange ${winChange.toFixed(2)}% ≥ mistake ${MISTAKE_THRESHOLD.toFixed(2)}%` : `evalDrop ${evalDrop}cp ≥ ${CP_MISTAKE_FLOOR}cp + winChange ${winChange.toFixed(2)}% ≥ inaccuracy`) :
          momentType === 'inaccuracy'? (winChange >= EP_INACCURACY ? `winChange ${winChange.toFixed(2)}% ≥ inaccuracy ${EP_INACCURACY.toFixed(2)}%` : `evalDrop ${evalDrop}cp ≥ ${CP_INACCURACY_FLOOR}cp + winChange ${winChange.toFixed(2)}% ≥ good`) :
          momentType === 'brilliant' ? `winChange ${winChange.toFixed(2)}% ≤ -${BRILLIANT_THRESHOLD.toFixed(2)}%` :
          momentType === 'great'     ? `winChange ${winChange.toFixed(2)}% ≤ -${GREAT_THRESHOLD.toFixed(2)}%` :
          momentType === 'miss'      ? 'miss (missed a clearly stronger move)' : momentType;
      }

      const isPositiveMoment = momentType === 'brilliant' || momentType === 'great';
      const isNegativeMoment = momentType === 'blunder' || momentType === 'mistake' || momentType === 'inaccuracy';

      // Opponent moves: only build moment for key annotations
      if (!isUserMove) {
        // A quick-scan candidate that deep analysis clears is not a key moment.
        if (!isPositiveMoment && !isNegativeMoment && momentType !== 'best') {
          return { moment: null, winChange, isKeyMoment: false };
        }
        const cB = new Chess(fen), cA = new Chess(fenAfter);
        const cap = cB.get(m.to as any);
        return {
          moment: {
            stepIndex: c.stepIdx, color: turn, uci: fullHistory[c.stepIdx]?.uci ?? (m.from + m.to + (m.promotion ?? '')),
            fen, fenAfter, bestMoveUci: bestmove ?? '',
            moveNumber: moveNum, playerColor: turn, player,
            moverEvalBeforeCp: moverPovCp(evalB), moverEvalAfterCp: moverPovCp(evalA), moverEvalDropCp: evalDrop, winChangePct: winChange,
            momentType: momentType!,
            data: {
              position_eval_before: formatEval(evalB), played_move: m.san,
              played_move_captured_piece: cap ? (PIECE_NAMES[cap.type] ?? null) : null,
              position_eval_after: formatEval(evalA),
              best_move_pv: buildPvData(fen, bestPv),
              best_move_alternatives: alternatives.map(alt => ({
                eval: formatEval(toUnifiedCp(alt.score)),
                pv: buildPvData(fen, alt.pv),
              })),
              played_move_continuation: buildPvData(fenAfter, contPv),
              opponent_response_alternatives: afterAltsForUI,
              best_move_opponent_replies: bestMoveOppReplies,
              null_move_threat: nullMoveThreat,
              king_position: findKingSquare(cB, turn),
              kingside_pawns_before: findKingsidePawns(cB, turn),
              kingside_pawns_after: findKingsidePawns(cA, turn),
            },
            tag: null, refutation: null, forkedPieces: null, explanation: null, baseComment: null, hook: null, outcomeFor: null, positionAnalysis: null,
          },
          winChange, isKeyMoment: true,
        };
      }

      // User moves: always build the moment so the caller can cache it for the guarantee
      if (!momentType) return { moment: null, winChange, isKeyMoment: false }; // shouldn't happen
      // Inaccuracies are included now (with a brief one-liner explanation
      // produced deterministically via the LLM short-circuit). Users were
      // hitting empty panels when navigating to inaccuracy moments.
      const isKeyMoment = momentType === 'blunder' || momentType === 'mistake' || momentType === 'inaccuracy'
        || momentType === 'brilliant' || momentType === 'great';

      const cB = new Chess(fen), cA = new Chess(fenAfter);
      const cap = cB.get(m.to as any);
      const moment: Moment = {
        stepIndex: c.stepIdx, color: turn, uci: fullHistory[c.stepIdx]?.uci ?? (m.from + m.to + (m.promotion ?? '')),
        fen, fenAfter,
        bestMoveUci: isPositiveMoment ? (m.from + m.to) : (bestmove && bestmove !== '(none)' && bestmove !== m.from + m.to ? bestmove : ''),
        moveNumber: moveNum, playerColor: turn, player,
        moverEvalBeforeCp: moverPovCp(evalB), moverEvalAfterCp: moverPovCp(evalA), moverEvalDropCp: evalDrop, winChangePct: winChange,
        momentType,
        data: {
          position_eval_before: formatEval(evalB), played_move: m.san,
          // UCI of the move actually played (from+to+promotion). The reviewed
          // moment's `fen` is the position BEFORE this move, so (fen, uci) is a
          // self-contained request for the backend's /coach/explain-move.
          played_move_uci: m.from + m.to + (m.promotion ?? ''),
          played_move_captured_piece: cap ? (PIECE_NAMES[cap.type] ?? null) : null,
          position_eval_after: formatEval(evalA),
          best_move_pv: buildPvData(fen, bestPv),
          best_move_alternatives: alternatives.map(alt => ({
            eval: formatEval(toUnifiedCp(alt.score)),
            pv: buildPvData(fen, alt.pv),
          })),
          played_move_continuation: buildPvData(fenAfter, contPv),
          opponent_response_alternatives: afterAltsForUI,
          best_move_opponent_replies: bestMoveOppReplies,
          null_move_threat: nullMoveThreat,
          king_position: findKingSquare(cB, turn),
          kingside_pawns_before: findKingsidePawns(cB, turn),
          kingside_pawns_after:  findKingsidePawns(cA, turn),
        },
        tag: null, refutation: null, forkedPieces: null, explanation: null, baseComment: null, hook: null, outcomeFor: null, positionAnalysis: null,
      };
      return { moment, winChange, isKeyMoment };
    }

    // Pass 2: deep analysis on primary candidates
    const allMoments: Moment[] = [];
    // Cache the best improving user move (by deep winChange) for the guarantee — no re-run needed
    let bestUserImprovement: { moment: Moment; winChange: number } | null = null;
    // Worker-pool draining: N workers each pull the next candidate as soon
    // as they finish the previous one, and progress updates per-completion
    // instead of per-batch. No more stalling at e.g. 66% while one slow
    // candidate in a 3-wide batch finishes. JS is single-threaded so the
    // shared accumulators (allMoments, bestUserImprovement,
    // bestMoveStepIndices) don't race — they just interleave deterministically.
    const DEEP_CONCURRENCY = 3;
    let nextIdx = 0;
    let completed = 0;
    async function deepWorker() {
      while (true) {
        const ci = nextIdx++;
        if (ci >= candidates.length) return;
        const cand = candidates[ci];
        try {
          const { moment, winChange: deepWC, isKeyMoment } = await deepAnalyse(cand, EP_INACCURACY);
          if (moment?.momentType === 'best' && cand.isUserMove) {
            bestMoveStepIndices = new Set([...bestMoveStepIndices, cand.stepIdx]);
          }
          if (moment && isKeyMoment) {
            allMoments.push(moment);
            streamMoments();
          } else if (cand.isUserMove && moment && deepWC < 0) {
            if (!bestUserImprovement || deepWC < bestUserImprovement.winChange) {
              bestUserImprovement = { moment, winChange: deepWC };
            }
          }
        } catch (e) {
          console.error(`[analysis] deepAnalyse failed for candidate ${ci} (move ${cand.moveNum} ${cand.m.san}):`, e);
        }
        completed++;
        deepDone = completed;
      }
    }
    await Promise.all(Array.from({ length: DEEP_CONCURRENCY }, () => deepWorker()));

    // Backfill to MIN_MOMENTS from supplemental candidates if needed
    if (allMoments.length < MIN_MOMENTS && supplementalCandidates.length > 0) {
      const existingNums = new Set(allMoments.map(m => m.moveNumber));
      const toProcess = supplementalCandidates
        .filter(c => !existingNums.has(c.moveNum))
        .sort((a, b) => Math.abs(b.quickWinChange) - Math.abs(a.quickWinChange));
      for (let ci = 0; ci < toProcess.length && allMoments.length < MIN_MOMENTS; ci++) {
        analysisStatus = `Backfilling moment ${allMoments.length + 1} of ${MIN_MOMENTS}…`;
        try {
          const { moment: mo, isKeyMoment } = await deepAnalyse(toProcess[ci], BACKFILL_THRESHOLD);
          if (mo && isKeyMoment) { allMoments.push(mo); streamMoments(); }
        } catch (e) {
          console.error(`[analysis] backfill deepAnalyse failed for move ${toProcess[ci].moveNum}:`, e);
        }
      }
    }

    // Badge-consistency mop-up: any step whose quick-scan badge shows inaccuracy/mistake/blunder
    // but has no moment yet gets one more deep-analysis pass so the explanation is never missing.
    {
      const alreadyCovered = new Set(allMoments.map(m => `${m.moveNumber}_${m.data.played_move}`));
      const mopupCandidates: typeof candidates = [];
      for (let i = SKIP_HALF_MOVES; i < fullHistory.length; i++) {
        const step = fullHistory[i];
        const eB_w = toUnifiedCp(evalHist[i] ?? 0);
        const eA_w = toUnifiedCp(evalHist[i + 1] ?? 0);
        const qWC = step.playerColor === 'white'
          ? winChance(eB_w) - winChance(eA_w)
          : winChance(eA_w) - winChance(eB_w);
        if (qWC < EP_INACCURACY) continue;
        if (alreadyCovered.has(`${step.moveNumber}_${step.san}`)) continue;
        // Step has an inaccuracy+ badge but no moment — rebuild candidate from history data
        const tempChess = new Chess(step.fen);
        let mv: Move | null = null;
        try { mv = tempChess.move(step.san); } catch { continue; }
        if (!mv) continue;
        const isUserMove = !knownColor || step.playerColor === userColor;
        mopupCandidates.push({ fen: step.fen, fenAfter: step.fenAfter, m: mv, moveNum: step.moveNumber, turn: step.playerColor, isUserMove, quickWinChange: qWC, wasQuickBest: false, stepIdx: i });
      }
      if (mopupCandidates.length > 0) {
        let mi = 0;
        const mopWorker = async () => {
          while (true) {
            const c = mopupCandidates[mi++];
            if (!c) return;
            try {
              const { moment, isKeyMoment } = await deepAnalyse(c, EP_INACCURACY);
              if (moment && isKeyMoment) {
                allMoments.push(moment);
                streamMoments();
              }
            } catch (e) {
              console.error(`[INACCURACY-DEBUG] mop-up deepAnalyse failed for move ${c.moveNum}:`, e);
            }
          }
        };
        await Promise.all(Array.from({ length: 3 }, () => mopWorker()));
      }
    }

    // ── DEBUG: log all moments after deep-analysis pass ──────────────────────
    console.group('[DEBUG] allMoments after deep analysis');
    for (const mo of allMoments) {
    }
    console.groupEnd();

    // Best-move-of-game guarantee: if no positive user moment exists yet, force-include the
    // most improving user move (at least -BEST_MOVE_FALLBACK%) as a 'great' moment.
    const hasUserPositive = allMoments.some(
      m => m.player === 'user' && (m.momentType === 'great' || m.momentType === 'brilliant'),
    );
    if (!hasUserPositive && bestUserImprovement) {
      // Capture locally so TS narrows it through the spread; the value was
      // assigned inside the worker-pool closure which confuses flow analysis.
      const improvement = bestUserImprovement as { moment: Moment; winChange: number };
      // Don't manufacture a "great" out of a forced move — if the best the user
      // had was the only legal move, the game simply has no great moment, and
      // that's the honest result (better than calling a forced king move great).
      let forced = false;
      try { forced = new Chess(improvement.moment.fen).moves().length === 1; } catch { /* treat as not forced */ }
      if (!forced) allMoments.push({ ...improvement.moment, momentType: 'great' });
    }

    // Miss detection: you were winning and let a clearly stronger move slip — the
    // classic "you had a winning move and didn't play it," independent of whether the
    // opponent erred first. These hide from the main pass because win% is flat at the
    // extremes (you stay winning, so winChange is tiny) even when you gave up a big
    // chunk of centipawn advantage. A cheap pre-filter on the quick-scan evalHist picks
    // the suspects; we cap the extra deep-analysis to the worst few per game.
    {
      const coveredMiss = new Set(
        allMoments.filter(m => m.player === 'user').map(m => m.moveNumber),
      );
      const missPicks: Array<{ c: Candidate; gap: number }> = [];
      // A genuine "miss" gives up a big chunk of advantage while you STAY winning, so its
      // win% change is tiny — which means it never qualified as a `candidate` (those are
      // selected BY win% change). It lands in `supplementalCandidates` (or neither), so we
      // MUST scan both here, or the miss pass structurally never sees the moves it targets.
      for (const c of [...candidates, ...supplementalCandidates]) {
        if (!c.isUserMove) continue;
        if (coveredMiss.has(c.moveNum)) continue; // already a key moment — don't double-label
        // Quick evals are white's POV — flip to the mover's POV.
        const eB_w = toUnifiedCp(evalHist[c.stepIdx] ?? 0);
        const eA_w = toUnifiedCp(evalHist[c.stepIdx + 1] ?? 0);
        const eB = c.turn === 'white' ? eB_w : -eB_w; // best available, before the move
        const eA = c.turn === 'white' ? eA_w : -eA_w; // after the played move
        // Was clearly winning, still clearly better afterwards, but gave up a real chunk.
        if (eB >= 250 && eA >= 80 && (eB - eA) >= 200) missPicks.push({ c, gap: eB - eA });
      }
      missPicks.sort((a, b) => b.gap - a.gap);
      for (const { c } of missPicks.slice(0, 4)) {
        {
          // Deep-analyse to confirm and build moment data
          const multi = await fetchDeepAnalysis(c.fen, 3);
          const top = multi[0] ?? { score: 0, pv: [] };
          const sideToMoveBeforeCp = top.score;
          const bestPv = top.pv;
          const bestmove = top.pv[0] ?? '';
          const missAlternatives = multi.slice(1).filter(x => x.pv.length > 0);
          const evalB = toUnifiedCp(sideToMoveBeforeCp);
          // Multi-PV the post-move position (same reasoning as deepAnalyse — single source of truth).
          const missAfterMulti = await fetchDeepAnalysis(c.fenAfter, 3);
          const missAfterTop = missAfterMulti[0] ?? { score: 0, pv: [] };
          const sideToMoveAfterCp = missAfterTop.score;
          const contPv = missAfterTop.pv;
          const missAfterAlts = missAfterMulti.slice(1).filter(x => x.pv.length > 0);
          const evalA = -toUnifiedCp(sideToMoveAfterCp);
          const missStmAfter = c.fenAfter.split(' ')[1];
          const missAfterAltsForUI = missAfterAlts.map(alt => ({
            white_pov_score_cp: missStmAfter === 'w' ? alt.score : -alt.score,
            eval: formatEval(missStmAfter === 'w' ? alt.score : -alt.score),
            pv: buildPvData(c.fenAfter, alt.pv),
          }));
          let missNullMoveThreat: { opponent_best_move: string; eval_if_passed: string; captures: string[] } | null = null;
          try {
            const passedFen = swapTurnInFen(c.fen);
            const { pv: passedPv, score: sideToMovePassedCp } = await sf.analyse(passedFen, 200);
            if (passedPv.length > 0) {
              const passedLine = buildPvData(passedFen, passedPv);
              missNullMoveThreat = {
                opponent_best_move: passedLine[0]?.move ?? '',
                eval_if_passed: formatEval(-toUnifiedCp(sideToMovePassedCp)),
                captures: passedLine.filter(p => p.captured_piece).map(p => p.captured_piece!),
              };
            }
          } catch {}
          const missWinChange = winChance(evalB) - winChance(evalA);
          // Deep confirm: best line was clearly winning, you stayed at least better,
          // but a different move would have kept a much larger advantage.
          const missConfirmed = !!bestmove && bestmove !== '(none)' && bestmove !== c.m.from + c.m.to
            && evalB >= 250 && evalA >= 60 && (evalB - evalA) >= 200;
          if (missConfirmed) {
            const cB = new Chess(c.fen), cA = new Chess(c.fenAfter);
            const cap = cB.get(c.m.to as any);
            allMoments.push({
              stepIndex: c.stepIdx, color: c.turn, uci: fullHistory[c.stepIdx]?.uci ?? (c.m.from + c.m.to + (c.m.promotion ?? '')),
              fen: c.fen, fenAfter: c.fenAfter,
              bestMoveUci: bestmove,
              moveNumber: c.moveNum, playerColor: c.turn, player: 'user',
              moverEvalBeforeCp: moverPovCp(evalB), moverEvalAfterCp: moverPovCp(evalA), moverEvalDropCp: evalB - evalA,
              winChangePct: missWinChange,
              momentType: 'miss',
              data: {
                position_eval_before: formatEval(evalB), played_move: c.m.san,
                played_move_captured_piece: cap ? (PIECE_NAMES[cap.type] ?? null) : null,
                position_eval_after: formatEval(evalA),
                best_move_pv: buildPvData(c.fen, bestPv),
                best_move_alternatives: missAlternatives.map(alt => ({
                  eval: formatEval(toUnifiedCp(alt.score)),
                  pv: buildPvData(c.fen, alt.pv),
                })),
                played_move_continuation: buildPvData(c.fenAfter, contPv),
                opponent_response_alternatives: missAfterAltsForUI,
                null_move_threat: missNullMoveThreat,
                king_position: findKingSquare(cB, c.turn),
                kingside_pawns_before: findKingsidePawns(cB, c.turn),
                kingside_pawns_after:  findKingsidePawns(cA, c.turn),
              },
              tag: null, refutation: null, forkedPieces: null, explanation: null, baseComment: null, hook: null, outcomeFor: null, positionAnalysis: null,
            });
          }
        }
      }
    }

    sfWorker?.terminate(); sfWorker = null;

    // ── DEBUG: final allMoments snapshot before sidebar assignment ────────────
    console.group('[DEBUG] allMoments FINAL (before sidebar assignment)');
    for (const mo of allMoments) {
    }
    console.groupEnd();

    streamMoments();

    analysisProgress = 100;
    analysisStatus = 'Done!';

    // Deep-server hit/miss diagnostic. If fallback rate is high (>20%), the
    // slow WASM path is eating most of the analysis time and the server is the
    // bottleneck to investigate.
    {
      const pct = deepStatTotal > 0 ? Math.round((deepStatHits / deepStatTotal) * 100) : 0;
    }

    computeGameStats();

    deepVerifying = false;
    // Auto-deposit into the blunder bank (diagnosis_moments) so the drill
    // queue always reflects the latest reviewed games. Dedup by platform
    // game id makes re-analysis a no-op; signed-out users keep the manual
    // button as a sign-in nudge.
    if (currentUserId && trainState === 'idle') void trainTheseBlunders();
    await tick();

    // Mark the game as analyzed AND cache the analysis blob so the next
    // open on this game restores instantly. Fire-and-forget — the local
    // Set update is already done.
    const blob: AnalysisCacheBlob = {
      moments,
      fullHistory,
      evalHistory,
      preMovesBestSan,
      bestMoveStepIndices: Array.from(bestMoveStepIndices),
      gameStats: gameStats!,
    };
    void markGameAnalyzed(gameHash, blob);

  }

  // ── Highlight rendering ────────────────────────────────────────────────────
  // Parses [sq:e4] and [move:Qa4+] markers from AI output into styled spans.
  // All text content is HTML-escaped first so Claude can never inject raw HTML.
  // Which side owns the piece on `sq` / makes move `san`, looked up against the
  // board the user is viewing. Used to colour chips: YOUR pieces green, the
  // OPPONENT's red. Best-effort — a reference deep in a line is coloured by the
  // current board's occupant, which is the position the reader is looking at.
  function sideOnSquare(fen: string, sq: string): 'w' | 'b' | null {
    try { const p = new Chess(fen).get(sq as any); return p ? p.color : null; } catch { return null; }
  }
  function sideOfMove(fen: string, san: string): 'w' | 'b' | null {
    try {
      const b = new Chess(fen);
      const moves = b.moves({ verbose: true }) as Array<{ san: string; color: 'w' | 'b' }>;
      const bare = san.replace(/[+#]$/, '');
      const m = moves.find(mv => mv.san === san || mv.san.replace(/[+#]$/, '') === bare);
      return m ? m.color : null;
    } catch { return null; }
  }

  // Decide what CLICKING a bare square should do, from the words around it:
  //   'capture'— a CAPTURE happens on this square ("captures on d3", "takes on e5")
  //              → snap to the capturing move, not an earlier push that also landed here.
  //   'move'   — a piece is played ONTO this square ("missed e5", "pushes to d3",
  //              "strike with g5") → snap to the position AFTER that move.
  //   'target' — a piece SITS here and is being hit ("queen on f4", "the h6 pawn",
  //              "hits f6") → snap to the threat and draw a RED attacker→square arrow.
  //   'auto'   — no strong signal → fall back to the move-then-threat heuristic.
  function classifySquareRole(full: string, offset: number, len: number): 'capture' | 'move' | 'attacker' | 'target' | 'auto' {
    const before = full.slice(Math.max(0, offset - 28), offset).toLowerCase();
    const after = full.slice(offset + len, offset + len + 22).toLowerCase();
    const PIECE = '(?:pawn|knight|bishop|rook|queen|king)';
    // "the c2 pawn captures it", "the f4 knight takes" — the square is the piece DOING
    // the capturing; its victim is the square named just before (resolved on click).
    if (new RegExp(`^\\s*${PIECE}\\s+(?:can\\s+)?(?:capture|captures|captured|take|takes|took|grab|grabs|attack|attacks|hit|hits)\\b`).test(after)) return 'attacker';
    // "h6 pawn", "f6 knight" — the square names a piece standing there.
    if (new RegExp(`^\\s*${PIECE}\\b`).test(after)) return 'target';
    // "queen on f4", "the pawn on d4" — a located (attacked) piece.
    if (new RegExp(`${PIECE}\\s+on\\s+$`).test(before)) return 'target';
    // capture / exchange verbs ("captures on d3", "takes on e5", "swapped off on e5")
    // — resolve to the CAPTURING move, not an earlier push onto the same square.
    if (/(?:take|takes|taken|took|capture|captures|captured|recapture|recaptures|recaptured|grab|grabs|grabbed|swap|swaps|swapped|trade|trades|traded|exchange|exchanges|exchanged)\s+(?:back\s+|off\s+)?(?:on\s+)?$/.test(before)) return 'capture';
    // push / play / retreat verbs (optionally + on|to|with) — a (non-capturing) move lands here.
    if (/(?:play|plays|played|push|pushes|pushed|strike|strikes|advance|advances|jump|jumps|miss|misses|missed|went|goes|retreat|retreats|retreated|drop|drops|dropped|return|returns|returned)\s+(?:on\s+|to\s+|with\s+|back\s+to\s+)?$/.test(before)) return 'move';
    // attack verbs — the square is the thing being hit.
    if (/(?:hit|hits|hitting|attack|attacks|attacking|fork|forks|forking|target|targets|pressure|pressures|threaten|threatens|threatening)\s+$/.test(before)) return 'target';
    // bare "on f4" with no capture verb in front — a location.
    if (/\bon\s+$/.test(before)) return 'target';
    return 'auto';
  }

  function renderHighlights(text: string, ctx?: { fen: string; userColor: 'w' | 'b' }, clickable?: Set<string> | null): string {
    if (!text) return '';
    const escaped = text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const sideClass = (side: 'w' | 'b' | null, neutral: string) =>
      !ctx || side == null ? neutral : side === ctx.userColor ? 'hl-mine' : 'hl-theirs';
    // When the message has a server-built anchor table, a coordinate is CLICKABLE only
    // if it's in it (we're sure where it points). Anything else renders as plain text —
    // a click is never wrong, at worst a word just isn't a link. Older messages with no
    // anchor table (clickable == null) keep every coordinate clickable (legacy walk).
    const isClickable = (tok: string) => clickable == null || clickable.has(tok.replace(/[+#]$/, ''));
    const sqChip = (sq: string, role: 'capture' | 'move' | 'attacker' | 'target' | 'auto') =>
      isClickable(sq)
        ? `<span class="${sideClass(ctx ? sideOnSquare(ctx.fen, sq) : null, 'hl-sq')}" data-hlsq="${sq}" data-hlrole="${role}">${sq}</span>`
        : sq;
    const moveChip = (mv: string) =>
      isClickable(mv)
        ? `<span class="${sideClass(ctx ? sideOfMove(ctx.fen, mv) : null, 'hl-move')}" data-hlmove="${mv}">${mv}</span>`
        : mv;
    // Highlight BOTH the explicit [sq:]/[move:] chips AND bare squares/moves the
    // model left as plain text (the prompt tells it to chip sparingly), so EVERY
    // coordinate is consistently highlighted. One combined left-to-right pass so a
    // token is styled once: explicit markers first, then bare move SAN (longer),
    // then bare square. The bare patterns require a real square ending ([a-h][1-8])
    // and word boundaries, so ordinary words ("Nice", "Bad", "2024") never match.
    const CHIP_RE = /\[sq:([a-h][1-8])\]|\[move:([A-Za-z0-9+#=x\-]{1,12})\]|\b(O-O-O|O-O|[KQRBN][a-h]?[1-8]?x?[a-h][1-8](?:=[QRBN])?[+#]?|[a-h]x[a-h][1-8](?:=[QRBN])?[+#]?)|\b([a-h][1-8])\b/g;
    return escaped
      .replace(CHIP_RE, (_m: string, sqExp: string, mvExp: string, mvBare: string, sqBare: string, offset: number, full: string) => {
        if (mvExp || mvBare) return moveChip(mvExp || mvBare);
        const sq = sqExp || sqBare;
        return sqChip(sq, classifySquareRole(full, offset, _m.length));
      })
      .replace(/\*\*([^*\n]+)\*\*/g, '<strong>$1</strong>')
      // Preserve paragraph breaks: two+ newlines → paragraph gap, single newline → soft break.
      .replace(/\n{2,}/g, '<br><br>')
      .replace(/\n/g, '<br>');
  }

  // Board + your colour for chip colouring (your pieces green, opponent's red),
  // resolved for the moment the chat is about.
  $: chatHlCtx = ((): { fen: string; userColor: 'w' | 'b' } | undefined => {
    const m = activeMomentIdx !== null ? moments[activeMomentIdx] : null;
    if (!m?.fen) return undefined;
    const col = m.player === 'user'
      ? m.playerColor
      : (m.playerColor === 'white' ? 'black' : 'white');
    return { fen: m.fen, userColor: col === 'white' ? 'w' : 'b' };
  })();

  function extractSqTags(text: string | null | undefined): string[] {
    if (!text) return [];
    return [...new Set([...text.matchAll(/\[sq:([a-h][1-8])\]/g)].map(m => m[1]))];
  }

  function extractMoveTags(text: string | null | undefined): string[] {
    if (!text) return [];
    return [...new Set([...text.matchAll(/\[move:([A-Za-z0-9+#=\-]{1,12})\]/g)].map(m => m[1]))];
  }

  // Walk every PV attached to a moment and produce a SAN → {from,to} map so we can
  // render any [move:X] tag from Claude as a board arrow. First match wins, so the
  // primary line takes precedence over alternatives when SANs collide.
  function buildMomentMoveMap(m: Moment | null): Map<string, { from: string; to: string }> {
    const map = new Map<string, { from: string; to: string }>();
    if (!m) return map;
    const walk = (startFen: string, plies: Array<{ move: string }>) => {
      try {
        const b = new Chess(startFen);
        for (const ply of plies) {
          const mv = b.move(ply.move);
          if (!mv) break;
          if (!map.has(ply.move)) map.set(ply.move, { from: mv.from, to: mv.to });
        }
      } catch {}
    };
    walk(m.fen, m.data.best_move_pv ?? []);
    walk(m.fenAfter, m.data.played_move_continuation ?? []);
    const bestAlts = (m.data as any).best_move_alternatives ?? [];
    for (const alt of bestAlts) walk(m.fen, alt.pv ?? []);
    const oppAlts = (m.data as any).opponent_response_alternatives ?? [];
    for (const alt of oppAlts) walk(m.fenAfter, alt.pv ?? []);
    // The opponent's actually-played move (e.g. d5) lives on the prior position.
    try {
      const b = new Chess(m.fen);
      const mv = b.move(m.data.played_move);
      if (mv && !map.has(m.data.played_move)) map.set(m.data.played_move, { from: mv.from, to: mv.to });
    } catch {}
    return map;
  }

  function extractSquareFromSan(san: string): string | null {
    const m = san.match(/([a-h][1-8])[+#=]?(?:=[QRBN])?[+#]?$/);
    return m ? m[1] : null;
  }

  // ── Playable lines ("watch this line") ──────────────────────────────────────
  // Validate a SAN ply list against chess.js from a start FEN, returning only the
  // legal prefix. Defense-in-depth: never let an unplayable move reach the board.
  function legalPrefixSans(startFen: string, sans: string[]): string[] {
    let b: InstanceType<typeof Chess>;
    try { b = new Chess(startFen); } catch { return []; }
    const out: string[] = [];
    for (const s of sans) {
      // chess.js THROWS on an illegal/malformed SAN, so guard per-move: an odd
      // move truncates the line at the legal prefix instead of discarding it all.
      try { const mv = b.move(s); if (!mv) break; out.push(mv.san); }
      catch { break; }
    }
    return out;
  }

  // Lines we can always offer for the reviewed moment, built from its structured
  // PVs (no server needed): the engine's best line, and the move actually played
  // with its continuation. Both validated.
  function buildMomentPlayableLines(m: Moment | null): PlayableLine[] {
    if (!m) return [];
    const out: PlayableLine[] = [];
    const best = legalPrefixSans(m.fen, (m.data.best_move_pv ?? []).map(p => p.move));
    if (best.length >= 1) out.push({ id: 'best', label: `Best: ${best[0]}`, startFen: m.fen, sans: best, kind: 'best' });
    const played = legalPrefixSans(m.fen, [m.data.played_move, ...((m.data.played_move_continuation ?? []).map(p => p.move))]);
    if (played.length >= 2) out.push({ id: 'played', label: `Played: ${played[0]}`, startFen: m.fen, sans: played, kind: 'played' });
    return out;
  }

  // Merge server lines (proposed moves + board engine line) with the moment lines,
  // dropping duplicates and anything that doesn't validate.
  function mergePlayableLines(serverLines: unknown, m: Moment | null): PlayableLine[] {
    const raw: PlayableLine[] = Array.isArray(serverLines)
      ? (serverLines as any[]).filter(l => l && typeof l.startFen === 'string' && Array.isArray(l.sans) && typeof l.label === 'string')
          .map(l => ({ id: String(l.id ?? l.label), label: String(l.label), startFen: l.startFen, sans: l.sans.map(String), kind: (String(l.id ?? '').startsWith('desc-') ? 'described' : 'proposed') as PlayableLine['kind'] }))
      : [];
    const all = [...raw, ...buildMomentPlayableLines(m)];
    const seen = new Set<string>();
    const result: PlayableLine[] = [];
    for (const ln of all) {
      const sans = legalPrefixSans(ln.startFen, ln.sans);
      if (sans.length < 1) continue;
      const key = `${ln.startFen}|${sans.join(',')}`;
      if (seen.has(key)) continue;
      seen.add(key);
      result.push({ ...ln, sans });
    }
    return result.slice(0, 6); // keep the chip row tidy
  }

  function renderPreview() {
    if (!cg || !previewChess || !previewLine) return;
    const hist = previewChess.history({ verbose: true });
    const last = hist.length ? hist[hist.length - 1] : null;
    cg.set({
      fen: previewChess.fen(),
      orientation: boardOrientation,
      turnColor: previewChess.turn() === 'w' ? 'white' : 'black',
      check: previewChess.inCheck() ? (previewChess.turn() === 'w' ? 'white' : 'black') : false,
      lastMove: last ? [last.from as Key, last.to as Key] : [],
      drawable: { autoShapes: [
        ...(previewArrow ? [previewArrow] : []),
        ...(chipHighlightSq ? [chipMarkerShape(chipHighlightSq, previewChess.fen())] : []),
      ], enabled: false },
      movable: { free: false, color: undefined, dests: new Map() },
      draggable: { enabled: false },
      selectable: { enabled: false },
      events: { move: undefined },
    });
    const n = previewLine.sans.length;
    previewCaption = previewPly === 0
      ? `Start position — ${n} move${n === 1 ? '' : 's'} to follow`
      : `Move ${previewPly} of ${n}: ${previewLine.sans[previewPly - 1]}`;
  }

  function enterLinePreview(line: PlayableLine) {
    if (!cg) return;
    lastMoveChipEl = null; // a "watch this line" click breaks any chip-continuation chain
    previewStopPlay();  // a new line cancels any running auto-play
    let base: InstanceType<typeof Chess>;
    try { base = new Chess(line.startFen); } catch { return; }
    previewLine = line;
    previewChess = base;
    previewPly = 0;
    renderPreview();
  }

  function previewNext() {
    if (!previewChess || !previewLine || previewPly >= previewLine.sans.length) return;
    try { previewChess.move(previewLine.sans[previewPly]); } catch { return; }
    previewPly++;
    previewArrow = null;  // stepping away from the snapped move clears its arrow
    chipHighlightSq = null;
    renderPreview();
  }

  function previewPrev() {
    if (!previewLine || previewPly <= 0) return;
    previewArrow = null;
    chipHighlightSq = null;
    previewPly--;
    try {
      const b = new Chess(previewLine.startFen);
      for (let i = 0; i < previewPly; i++) b.move(previewLine.sans[i]);
      previewChess = b;
    } catch { return; }
    renderPreview();
  }

  function previewRestart() {
    if (!previewLine) return;
    try { previewChess = new Chess(previewLine.startFen); } catch { return; }
    previewPly = 0;
    previewArrow = null;
    chipHighlightSq = null;
    renderPreview();
  }

  // Auto-play: walk the whole line on the board, one move every ~850ms.
  let previewPlaying = false;
  let previewPlayTimer: ReturnType<typeof setTimeout> | null = null;
  function previewStopPlay() {
    if (previewPlayTimer) { clearTimeout(previewPlayTimer); previewPlayTimer = null; }
    previewPlaying = false;
  }
  function previewTogglePlay() {
    if (previewPlaying) { previewStopPlay(); return; }
    if (!previewLine) return;
    if (previewPly >= previewLine.sans.length) previewRestart();  // at the end → replay from start
    previewPlaying = true;
    const tick = () => {
      if (!previewLine || previewPly >= previewLine.sans.length) { previewStopPlay(); return; }
      previewNext();
      if (previewPly >= previewLine.sans.length) { previewStopPlay(); return; }
      previewPlayTimer = setTimeout(tick, 850);
    };
    previewPlayTimer = setTimeout(tick, 450);
  }

  function exitLinePreview() {
    previewStopPlay();
    lastMoveChipEl = null;
    previewLine = null;
    previewChess = null;
    previewPly = 0;
    previewCaption = '';
    previewArrow = null;
    if (exploreChess) showExplorePosition();
    else showCurrentPosition();
  }

  // ── Classification ─────────────────────────────────────────────────────────

  function swapTurnInFen(fen: string): string {
    const p = fen.split(' '); p[1] = p[1] === 'w' ? 'b' : 'w'; p[3] = '-'; return p.join(' ');
  }

  // Per-square map of pieces that can legally capture there, for both colors.
  // sideToMove captures come from standard legal moves; the other side uses per-piece
  // swapTurnInFen to avoid invalid whole-board positions that confuse chess.js.
  type PieceRef = { piece: string; type: string; square: string; value: number };
  function computeSquareMap(fen: string): Record<string, { w: PieceRef[]; b: PieceRef[] }> {
    try {
      const board = new Chess(fen);
      const stm = board.turn() as 'w' | 'b';
      const other: 'w' | 'b' = stm === 'w' ? 'b' : 'w';
      const flat = board.board().flat().filter(Boolean) as Array<{ type: string; color: string; square: string }>;
      const result: Record<string, { w: PieceRef[]; b: PieceRef[] }> = {};
      const ensure = (sq: string) => { if (!result[sq]) result[sq] = { w: [], b: [] }; };
      for (const p of flat) ensure(p.square);
      // Side-to-move: standard legal captures
      for (const m of board.moves({ verbose: true }) as any[]) {
        if (!m.captured) continue;
        ensure(m.to);
        const fp = flat.find(p => p.square === m.from);
        if (!fp) continue;
        if (!result[m.to][stm].some(r => r.square === m.from))
          result[m.to][stm].push({ piece: PIECE_NAMES[fp.type] ?? fp.type, type: fp.type, square: m.from, value: PIECE_VALUES[fp.type] ?? 0 });
      }
      // Defenders: for each square attacked by stm, simulate the cheapest stm capture and then
      // enumerate other's legal recaptures in the resulting position. This is necessary because
      // in the original FEN, other's pieces cannot legally capture on a square occupied by their
      // own piece — only after stm takes does the square hold a stm-colored piece they can retake.
      for (const sq of Object.keys(result)) {
        if (result[sq][stm].length === 0) continue; // nothing attacks this square
        const targetPiece = flat.find(p => p.square === sq);
        if (!targetPiece || targetPiece.color !== other) continue; // sq doesn't hold an other-colored piece
        // Use cheapest stm attacker for the simulation
        const cheapest = result[sq][stm].reduce((a, b) => a.value <= b.value ? a : b);
        try {
          const simBoard = new Chess(fen);
          simBoard.move({ from: cheapest.square as any, to: sq as any });
          // Now other is to move and sq holds a stm-colored piece — other can legally recapture
          for (const m of simBoard.moves({ verbose: true }) as any[]) {
            if (!m.captured || m.to !== sq) continue;
            const fromP = flat.find(p => p.square === m.from && p.color === other);
            if (!fromP) continue;
            if (!result[sq][other].some(r => r.square === m.from))
              result[sq][other].push({ piece: PIECE_NAMES[fromP.type] ?? fromP.type, type: fromP.type, square: m.from, value: PIECE_VALUES[fromP.type] ?? 0 });
          }
        } catch {}
      }
      return result;
    } catch { return {}; }
  }

  // A piece of `pieceSide` on `sq` is hanging if the opponent can capture it and either
  // there is no recapture available or the cheapest attacker is worth less than the piece.
  function isHangingByMap(sq: string, pieceSide: 'w' | 'b', squareMap: Record<string, { w: PieceRef[]; b: PieceRef[] }>, pieceValue: number): boolean {
    const opp: 'w' | 'b' = pieceSide === 'w' ? 'b' : 'w';
    const info = squareMap[sq];
    if (!info || info[opp].length === 0) return false;
    if (info[pieceSide].length === 0) return true;
    return Math.min(...info[opp].map(r => r.value)) < pieceValue;
  }

  // Pre-computes what a given move SAN achieves from a given FEN.
  // Returns verified facts so the LLM never has to reason about move geometry from notation alone.
  function computeBestMoveAnalysis(fen: string, moveSan: string): {
    captures: string | null;
    givesCheck: boolean;
    landingSquare: string;
    pieceMoved: string;
    attacksAfter: Array<{ piece: string; square: string; isHanging: boolean }>;
    defendsAfter: Array<{ piece: string; square: string }>;
    realThreats: Array<{ piece: string; square: string }>;
    fork: boolean;
    forkedPieces: Array<{ piece: string; square: string }>;
    forkerAttackedBy: string[];
    forkerDefendedBy: string[];
    forkerIsHanging: boolean;
    effectiveFork: boolean;
  } | null {
    try {
      const board = new Chess(fen);
      const result = board.move(moveSan);
      if (!result) return null;

      const movingColor = result.color;
      const enemyColor: 'w' | 'b' = movingColor === 'w' ? 'b' : 'w';
      const landingSquare = result.to;
      const pieceMoved = PIECE_NAMES[result.piece] ?? result.piece;
      const captures = result.captured ? (PIECE_NAMES[result.captured] ?? result.captured) : null;
      const givesCheck = result.san.includes('+') || result.san.includes('#');

      // Snapshot after the move to resolve piece names at attacked squares
      const boardFlat = board.board().flat().filter(Boolean) as Array<{ type: string; color: string; square: string }>;
      const postFen = board.fen();

      // squareMapPost (stm = enemyColor after mover's move):
      //   [sq][enemyColor] = enemyColor attackers of sq (direct captures)
      //   [sq][movingColor] = movingColor recapturers after enemyColor captures = movingColor defenders
      // squareMapPostSwapped (stm = movingColor):
      //   [sq][movingColor] = movingColor attackers of sq (the moved piece and friends attacking enemy pieces)
      //   [sq][enemyColor]  = enemyColor recapturers after movingColor captures = enemyColor defenders of their own pieces
      const squareMapPost        = computeSquareMap(postFen);
      const squareMapPostSwapped = computeSquareMap(swapTurnInFen(postFen));

      // What does the landing piece attack? Swap turn so mover is STM and we get captures from landingSquare.
      const fenForAttacks = board.turn() === movingColor ? postFen : swapTurnInFen(postFen);
      const attackMoves = (new Chess(fenForAttacks).moves({ verbose: true }) as any[])
        .filter((m: any) => m.from === landingSquare && m.captured);

      const seen = new Set<string>();
      const attacksAfter: Array<{ piece: string; square: string; isHanging: boolean }> = [];
      for (const m of attackMoves) {
        if (seen.has(m.to)) continue;
        seen.add(m.to);
        const target = boardFlat.find(p => p.square === m.to);
        const colorName = target?.color === 'w' ? 'White' : 'Black';
        // isHanging: the target piece has no recapturers if the moved piece takes it.
        // squareMapPostSwapped[sq][enemyColor] = enemyColor pieces that can recapture on sq
        // after movingColor captures there — those are the target's defenders.
        const targetDefenders = (squareMapPostSwapped[m.to]?.[enemyColor] ?? []) as any[];
        attacksAfter.push({
          piece: target ? `${colorName} ${PIECE_NAMES[target.type] ?? target.type}` : m.captured,
          square: m.to,
          isHanging: targetDefenders.length === 0,
        });
      }

      // Forker survival: is the landing piece itself immediately capturable?
      const enemyColorName  = enemyColor  === 'w' ? 'White' : 'Black';
      const movingColorName = movingColor === 'w' ? 'White' : 'Black';
      const forkerInfo      = squareMapPost[landingSquare];
      const forkerAttackedBy = (forkerInfo?.[enemyColor]  ?? []).map((r: any) => `${enemyColorName}  ${r.piece} on ${r.square}`);
      const forkerDefendedBy = (forkerInfo?.[movingColor] ?? []).map((r: any) => `${movingColorName} ${r.piece} on ${r.square}`);
      const forkerIsHanging  = forkerAttackedBy.length > 0 && forkerDefendedBy.length === 0;

      // Friendly pieces the moved piece now shields (can recapture for if enemy takes).
      const defendsAfter: Array<{ piece: string; square: string }> = [];
      for (const p of boardFlat) {
        if (p.color !== movingColor || p.square === landingSquare) continue;
        const recapturers = (squareMapPost[p.square]?.[movingColor] ?? []) as any[];
        if (recapturers.some((r: any) => r.square === landingSquare))
          defendsAfter.push({ piece: `${movingColorName} ${PIECE_NAMES[p.type] ?? p.type}`, square: p.square });
      }

      // realThreats: attacked pieces that are genuinely undefended (winning captures).
      const realThreats = attacksAfter.filter(a => a.isHanging);
      const isFork = realThreats.length >= 2;

      return {
        captures,
        givesCheck,
        landingSquare,
        pieceMoved,
        attacksAfter,
        defendsAfter,
        realThreats,
        fork: isFork,
        forkedPieces: isFork ? realThreats : [],
        forkerAttackedBy,
        forkerDefendedBy,
        forkerIsHanging,
        effectiveFork: isFork && !forkerIsHanging,
      };
    } catch { return null; }
  }


  // ── Navigation ─────────────────────────────────────────────────────────────

  function goBackToGameList() {
    clearPlaybackTimer();
    isPlaying = false; playbackIdx = 0; activeMomentIdx = null; gameEnded = false;
    sfWorker?.terminate(); sfWorker = null;
    if (liveDebounce) clearTimeout(liveDebounce);
    liveWorker?.terminate(); liveWorker = null; liveSf = null; liveLines = [];
    exploreChess = null; exploreAnchorIdx = null; savedVariations = new Map();
    phase = 'gamelist';
    moments = []; fullHistory = []; gameStats = null;
    chatMessages = []; chatInput = ''; currentAnalysisReportByStep = new Map(); currentQuestionReportByStep = new Map(); // leaving the review → reset coach state
    previewLine = null; previewChess = null; previewPly = 0;  // drop any line preview
    selectedGame = null; openingName = null;
  }

  // ── Per-moment chat ────────────────────────────────────────────────────────

  // Scroll the latest chat bubble to the TOP of the visible area so the user
  // reads from the beginning of long assistant messages. Falls back to scrolling
  // the panel-content container if the thread element isn't mounted yet.
  function scrollLatestBubbleIntoView() {
    // Put the most recent QUESTION at the top of the chat view, so the coach's
    // reply flows in below it and reads top-to-bottom. Previously we scrolled
    // the LAST element to the top — which, now that follow-up chips render after
    // the reply, pushed the start of the answer above the fold and forced a
    // scroll back up.
    const userBubbles = chatThreadEl?.querySelectorAll('.chat-bubble-user');
    const lastUser = userBubbles && (userBubbles[userBubbles.length - 1] as HTMLElement | undefined);
    if (lastUser && typeof lastUser.scrollIntoView === 'function') {
      lastUser.scrollIntoView({ block: 'start', behavior: 'smooth' });
      return;
    }
    chatMessagesEl?.scrollTo({ top: chatMessagesEl.scrollHeight, behavior: 'smooth' });
  }

  function pgnHistoryUpTo(moment: Moment): string[] {
    const idx = moment.stepIndex;
    if (idx < 0) return [];
    return fullHistory.slice(0, idx + 1).map(s => s.san);
  }

  // Turns a non-OK chat fetch into a sentence the user can act on. Quota
  // exhaustion is the common case worth distinguishing — every other error
  // collapses to the generic fallback.
  function formatChatError(status: number, payload: any): string {
    if (status === 429 && payload?.error === 'quota_exceeded') {
      const limit = payload.limit;
      const kind  = payload.limit_kind;
      const upgrade = payload.upgrade_to === 'premium';
      if (kind === 'lifetime') {
        return upgrade
          ? `You've used all ${limit} of your free chat messages. Upgrade to Premium for unlimited coaching.`
          : `You've reached your chat limit (${limit}).`;
      }
      const period = kind === 'daily' ? 'daily' : kind === 'monthly' ? 'monthly' : '';
      const resets = payload.reset_at
        ? ` Resets ${new Date(payload.reset_at).toLocaleString()}.`
        : '';
      const head = period
        ? `You've hit your ${period} chat limit (${payload.used}/${limit}).`
        : `You've hit your chat limit.`;
      return upgrade ? `${head}${resets} Upgrade to Premium for unlimited.` : `${head}${resets}`;
    }
    if (status === 400 && /illegal/i.test(String(payload?.detail ?? payload?.message ?? ''))) {
      return 'That move is illegal in this position.';
    }
    if (status === 503 || payload?.error === 'coach_offline') {
      return 'I couldn’t complete the engine analysis for this position.';
    }
    return 'Something went wrong — try again.';
  }

  // Positions reachable from this moment — the engine's recommended line and
  // the line that actually occurred — so the server can ground questions about
  // moves that only become legal later (e.g. "what if they reply fxe6 after
  // e6?"). Without these, such a move is illegal in the root position and the
  // coach can't verify it.
  function buildContinuationPositions(m: Moment): Array<{ fen: string; label: string }> {
    const out: Array<{ fen: string; label: string }> = [];
    // The engine's recommended line (what the coaching is steering toward).
    try {
      const b = new Chess(m.fen);
      const sans: string[] = [];
      for (const ply of (m.data.best_move_pv ?? []).slice(0, 5)) {
        if (!b.move(ply.move)) break;
        sans.push(ply.move);
        out.push({ fen: b.fen(), label: `the engine's recommended line, after ${sans.join(' ')}` });
      }
    } catch { /* skip recommended line on parse failure */ }
    // The line that actually occurred after the played move.
    try {
      const p = new Chess(m.fenAfter);
      out.push({ fen: m.fenAfter, label: `the position right after the actual move ${m.data.played_move}` });
      const sans: string[] = [m.data.played_move];
      for (const ply of (m.data.played_move_continuation ?? []).slice(0, 5)) {
        if (!p.move(ply.move)) break;
        sans.push(ply.move);
        out.push({ fen: p.fen(), label: `the line after the actual move, after ${sans.join(' ')}` });
      }
    } catch { /* skip played line on parse failure */ }
    // The engine's OTHER candidate moves (alternatives start from the root),
    // so questions like "what if I play the other move instead?" stay grounded.
    try {
      for (const alt of (m.data.best_move_alternatives ?? []).slice(0, 2)) {
        const b = new Chess(m.fen);
        const sans: string[] = [];
        for (const ply of (alt.pv ?? []).slice(0, 4)) {
          if (!b.move(ply.move)) break;
          sans.push(ply.move);
          out.push({ fen: b.fen(), label: `an alternative line you could play, after ${sans.join(' ')}` });
        }
      }
    } catch { /* skip alt lines on parse failure */ }
    // The opponent's OTHER replies (these start from the position after the
    // played move), so "what if they defend differently?" stays grounded.
    try {
      for (const alt of (m.data.opponent_response_alternatives ?? []).slice(0, 2)) {
        const o = new Chess(m.fenAfter);
        const sans: string[] = [];
        for (const ply of (alt.pv ?? []).slice(0, 4)) {
          if (!o.move(ply.move)) break;
          sans.push(ply.move);
          out.push({ fen: o.fen(), label: `an alternative reply your opponent could make, after ${m.data.played_move} ${sans.join(' ')}` });
        }
      }
    } catch { /* skip opponent alt lines on parse failure */ }
    return out.slice(0, 16);
  }

  async function sendChatMessage(message: string) {
    const trimmed = message.trim();
    if (!trimmed || chatLoading) return;

    const currentMoment = activeMomentIdx !== null ? moments[activeMomentIdx] : null;
    if (!currentMoment) return;
    if (!verifiedByStep.has(currentMoment.stepIndex)) return;

    const momentKey = `step:${currentMoment.stepIndex}`;
    const momentLabel = `Move ${currentMoment.moveNumber} · ${currentMoment.data.played_move}`;

    // The thread stays on screen for the whole review, but each question is
    // grounded in ITS OWN moment: send only the prior turns about this same
    // moment as conversation history. This keeps grounding tight (the facts
    // document describes this moment) and the facts-document prompt cache valid.
    chatInput = '';
    chatLoadingLabel = chatMessages.some(message => message.role === 'assistant' && message.momentKey === momentKey)
      ? 'Checking that idea…'
      : 'Analyzing with Stockfish…';
    chatMessages = [...chatMessages, { role: 'user', content: trimmed, momentKey, momentLabel }];
    chatLoading = true;
    await tick();
    scrollLatestBubbleIntoView();

    // The board position to analyse INSTEAD of the reviewed moment — but only when
    // it's a genuinely EXPLORED variation. It must be undefined when the board is
    // parked at the reviewed move's own before/after position (plain playback, or
    // the user replaying the played move onto the board): those are the reviewed
    // position, and sending them as boardFen flips the server off it, drops
    // played_move, and leaves the coach unable to name what you played
    // ("I don't know which move you played…").
    const exploredFen: string | undefined = (() => {
      if (!exploreChess) return undefined;
      const viewed = currentAnalysisFen();
      if (!viewed || viewed === currentMoment.fen || viewed === currentMoment.fenAfter) {
        return undefined;
      }
      return viewed;
    })();

    try {
      const data = await askCoachQuestion({
        fen: exploredFen ?? currentMoment.fen,
        movePlayed: exploredFen ? undefined : currentMoment.uci,
        userQuestion: trimmed,
        previousAnalysisReport: exploredFen ? null : currentAnalysisReportByStep.get(currentMoment.stepIndex),
        gameContext: {
          openingName,
          pgnHistory: pgnHistoryUpTo(currentMoment),
          previous_question_report: currentQuestionReportByStep.get(currentMoment.stepIndex),
        },
        level: 'intermediate',
        maxWords: 160,
      }, authedFetch as typeof fetch);
      const normalized = normalizeCoachResponse(data);
      if (normalized.analysisReport) {
        currentAnalysisReportByStep = new Map(currentAnalysisReportByStep).set(currentMoment.stepIndex, normalized.analysisReport);
      }
      currentQuestionReportByStep = new Map(currentQuestionReportByStep).set(currentMoment.stepIndex, normalized.report);
      const illegal = normalized.report?.classification === 'illegal';
      chatMessages = [...chatMessages, {
        role: 'assistant',
        content: illegal ? 'That move is illegal in this position.' : normalized.answer,
        suggestions: normalized.suggestions,
        report: normalized.report,
        analysisReport: normalized.analysisReport,
        evidenceChips: normalized.chips,
        keyLine: normalized.keyLine,
        turningPoint: normalized.turningPoint,
        confidence: normalized.confidence,
        bestMove: normalized.bestMove,
        evalChange: normalized.evalChange,
        narration: normalized.narration,
        momentKey,
        momentLabel,
      }];
    } catch (e: any) {
      console.error('[chat] request failed:', e);
      chatMessages = [...chatMessages, {
        role: 'assistant',
        content: formatChatError(e?.status ?? 0, e?.payload ?? null),
        momentKey,
        momentLabel,
      }];
    }

    chatLoading = false;
    await tick();
    scrollLatestBubbleIntoView();
  }

  // ── Keyboard ───────────────────────────────────────────────────────────────

  function handleKeydown(e: KeyboardEvent) {
    if (phase !== 'results') return;
    if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
    // While watching a coach line, the arrows drive the PREVIEW (not the game),
    // and Escape exits — so navigation never happens "underneath" the preview.
    if (previewLine) {
      if (e.code === 'ArrowRight')     { e.preventDefault(); previewNext(); }
      else if (e.code === 'ArrowLeft') { e.preventDefault(); previewPrev(); }
      else if (e.code === 'Escape')    { e.preventDefault(); exitLinePreview(); }
      return;
    }
    if (e.code === 'Space')       { e.preventDefault(); togglePlayPause(); }
    else if (e.code === 'ArrowRight') { e.preventDefault(); stepForward(); }
    else if (e.code === 'ArrowLeft')  { e.preventDefault(); stepBackward(); }
  }

  // ── Report card face SVG helper ────────────────────────────────────────────

  // Phase grades as goofy faces drawn in the site's flat stroke style —
  // currentColor picks up the rc-phase-good/ok/poor colours. Cruised it
  // (sunglasses grin) / survived it (gritted teeth) / got KO'd (X-eyes).
  function rcFaceSvg(grade: 'good' | 'ok' | 'poor'): string {
    if (grade === 'good') {
      return `<svg viewBox="0 0 32 32" width="30" height="30">
        <circle cx="16" cy="16" r="13" fill="currentColor" opacity="0.12"/>
        <circle cx="16" cy="16" r="13" stroke="currentColor" stroke-width="1.5" fill="none"/>
        <rect x="6.8" y="10.6" width="8" height="5.4" rx="2.2" fill="currentColor"/>
        <rect x="17.2" y="10.6" width="8" height="5.4" rx="2.2" fill="currentColor"/>
        <line x1="14.8" y1="12" x2="17.2" y2="12" stroke="currentColor" stroke-width="1.6"/>
        <line x1="4" y1="11" x2="6.8" y2="11.6" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/>
        <line x1="28" y1="11" x2="25.2" y2="11.6" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/>
        <path d="M10 20 Q16 26 22 20" stroke="currentColor" stroke-width="2" stroke-linecap="round" fill="none"/>
        <line x1="13" y1="22.4" x2="19" y2="22.4" stroke="currentColor" stroke-width="1.2" opacity="0.5"/>
      </svg>`;
    }
    if (grade === 'ok') {
      // "Shaky": one raised brow, uneven eyes, wobbly mouth.
      return `<svg viewBox="0 0 32 32" width="30" height="30">
        <circle cx="16" cy="16" r="13" fill="currentColor" opacity="0.12"/>
        <circle cx="16" cy="16" r="13" stroke="currentColor" stroke-width="1.5" fill="none"/>
        <path d="M8.4 9.2 Q10.4 7.6 12.4 8.8" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" fill="none"/>
        <circle cx="10.8" cy="13.4" r="2.2" fill="currentColor"/>
        <circle cx="21.4" cy="12.4" r="1.6" fill="currentColor"/>
        <path d="M9.5 20.6 Q11.5 18.8 13.5 20.6 T17.5 20.6 T21.5 20.6" stroke="currentColor" stroke-width="2" stroke-linecap="round" fill="none"/>
      </svg>`;
    }
    // Goofy skull: uneven hollow eye sockets, crooked teeth.
    return `<svg viewBox="0 0 32 32" width="30" height="30">
      <path d="M16 3 C7.5 3 3.5 8.5 3.5 14 C3.5 19 6.8 22.4 10 23.4 L10 26 C10 27.1 10.9 28 12 28 L20 28 C21.1 28 22 27.1 22 26 L22 23.4 C25.2 22.4 28.5 19 28.5 14 C28.5 8.5 24.5 3 16 3 Z" fill="currentColor"/>
      <ellipse cx="11" cy="13.8" rx="3.7" ry="4.5" fill="#141412"/>
      <circle cx="21.4" cy="13.2" r="2.7" fill="#141412"/>
      <path d="M14.4 20.8 L16 23.4 L17.6 20.8 Q16.8 19.2 16 19.2 Q15.2 19.2 14.4 20.8 Z" fill="#141412"/>
      <line x1="12.8" y1="28" x2="12.8" y2="24.6" stroke="#141412" stroke-width="2"/>
      <line x1="15.6" y1="28" x2="15.6" y2="23.8" stroke="#141412" stroke-width="2"/>
      <line x1="18.4" y1="28" x2="18.4" y2="24.8" stroke="#141412" stroke-width="2"/>
    </svg>`;
  }

  // ── Moment display helpers ─────────────────────────────────────────────────

  $: activeMomentType = activeMomentIdx !== null
    ? (moments[activeMomentIdx]?.momentType ?? null)
    : null;

  // Opening a mistake moment no longer auto-generates an explanation. Instead we
  // leave the starter prompts ("Why was this bad?", "What should I have played?")
  // in place so the player chooses what to ask — clicking one runs the same
  // grounded chat flow as any other question.

  // The chat thread is CONTINUOUS for the whole review session — navigating to a
  // different key moment no longer wipes it (each turn is tagged with its moment
  // in sendChatMessage). The thread is reset only when the review is reloaded
  // (a new game is analysed, or the user leaves to the game list).

  // Derive board highlight squares + move arrows from the chat thread only.
  // The moment panel is chat-first (no auto-explanation paragraph), so there's no
  // moment text on screen to mirror — deriving highlights from a hidden commentary
  // string would draw arrows with nothing explaining them.
  let explanationMoves: string[] = [];
  $: {
    const lastAiMsg = [...chatMessages].reverse().find(m => m.role === 'assistant');
    if (lastAiMsg) {
      explanationSquares = extractSqTags(lastAiMsg.content);
      explanationMoves = extractMoveTags(lastAiMsg.content);
    } else {
      explanationSquares = [];
      explanationMoves = [];
    }
  }

  // A chessground shape for a coach chip, colour-matched to its side (your
  // pieces/moves GREEN, the opponent's RED). A move only draws if it's legal on
  // the board shown (so we never draw a misleading arrow for a deep-line move).
  let hoverShape: any = null;
  function chipShape(kind: 'sq' | 'move', value: string): any {
    const ctx = chatHlCtx;
    if (!ctx) return null;
    if (kind === 'sq') {
      const side = sideOnSquare(ctx.fen, value);
      return { orig: value as Key, brush: side === ctx.userColor ? 'green' : side ? 'red' : 'blue' };
    }
    try {
      const moves = new Chess(ctx.fen).moves({ verbose: true }) as Array<{ san: string; from: string; to: string; color: 'w' | 'b' }>;
      const bare = value.replace(/[+#]$/, '');
      const m = moves.find(x => x.san === value || x.san.replace(/[+#]$/, '') === bare);
      if (m) return { orig: m.from as Key, dest: m.to as Key, brush: m.color === ctx.userColor ? 'green' : 'red' };
    } catch { /* unresolvable on this board */ }
    return null;
  }

  // Draw board annotations. Hovering a chip shows ONLY that chip's shape; the
  // calm DEFAULT is the best-move arrow (at a moment) plus at most the ONE main
  // move the answer leads with — no more square spam / five overlapping arrows.
  function drawBoardShapes() {
    if (!cg) return;
    if (previewLine) return; // a line preview owns the board (incl. its chip marker) via renderPreview
    if (hoverShape) { cg.set({ drawable: { autoShapes: [hoverShape], enabled: false } }); return; }
    const _shapes: any[] = [];
    if (playbackIdx > 0 && fullHistory.length > 0) {
      const _step = fullHistory[playbackIdx - 1];
      if (activeMomentIdx !== null && _step) {
        const _momentIdx = momentIndexForStep(moments.map(momentIdentity), stepIdentity(_step));
        const _m = _momentIdx >= 0 ? moments[_momentIdx] : null;
        if (_m) {
          if (_m.momentType === 'great' || _m.momentType === 'brilliant') {
            _shapes.push({ orig: _step.uci.slice(0, 2) as Key, dest: _step.uci.slice(2, 4) as Key, brush: 'green' });
          } else if (_m.bestMoveUci.length >= 4) {
            _shapes.push({ orig: _m.bestMoveUci.slice(0, 2) as Key, dest: _m.bestMoveUci.slice(2, 4) as Key, brush: 'green' });
          }
        }
      }
      // Colour-matched, ONE arrow: the first move the answer mentions, if it's
      // legal on the board being shown. Everything else is on hover.
      if (explanationMoves.length > 0) {
        const s = chipShape('move', explanationMoves[0]);
        if (s) _shapes.push(s);
      }
    }
    // A clicked "descriptive" chip just marks its square on the current board.
    if (chipHighlightSq) _shapes.push(chipMarkerShape(chipHighlightSq));
    cg.set({ drawable: { autoShapes: _shapes, enabled: false } });
  }
  $: { void explanationSquares; void explanationMoves; void hoverShape; void chatHlCtx; void chipHighlightSq; drawBoardShapes(); }

  // Chips in the coach's text are CLICK-only (see onChipClick) — no hover board
  // movement, which felt laggy/snappy. The board's calm default arrows stay put
  // until a click snaps to a specific position.
  // Snap the board STRAIGHT to `ply` of `line` in ONE render (no stepping through
  // intermediate moves — that was the laggy feel), with an optional highlight ARROW
  // for the move/threat the clicked chip is about. The ◀ ▶ controls walk on from here.
  function snapPreview(line: PlayableLine, ply: number, arrow: { orig: Key; dest?: Key; brush: string } | null = null) {
    previewStopPlay();
    try {
      const b = new Chess(line.startFen);
      const p = Math.max(0, Math.min(ply, line.sans.length));
      for (let i = 0; i < p; i++) b.move(line.sans[i]);
      previewLine = line; previewChess = b; previewPly = p; previewArrow = arrow;
      hoverShape = null;
      chipHighlightSq = null;  // an action chip overrides any descriptive marker
      renderPreview();
    } catch { /* bad line — leave the board alone */ }
  }

  // Your moves/pieces draw GREEN, the opponent's RED (matches the chip colours).
  const arrowBrush = (color: 'w' | 'b') => (chatHlCtx && color === chatHlCtx.userColor ? 'green' : 'red');

  // The move object at index `idx` of a line (its from/to + colour), via replay.
  function moveAtIndex(line: PlayableLine, idx: number): { from: string; to: string; color: 'w' | 'b' } | null {
    try { const b = new Chess(line.startFen); let m: any = null; for (let i = 0; i <= idx; i++) m = b.move(line.sans[i]); return m ? { from: m.from, to: m.to, color: m.color } : null; }
    catch { return null; }
  }

  function eachLine(): PlayableLine[] {
    const out: PlayableLine[] = [];
    for (const msg of [...chatMessages].reverse()) for (const ln of (msg.playableLines ?? [])) out.push(ln);
    return out;
  }

  // Click a [move] chip → snap to the position right AFTER that move, arrow on it.
  function previewToMove(mv: string): boolean {
    const bare = mv.replace(/[+#]$/, '');
    for (const ln of eachLine()) {
      const idx = ln.sans.findIndex(s => s === mv || s.replace(/[+#]$/, '') === bare);
      if (idx >= 0) {
        const m = moveAtIndex(ln, idx);
        snapPreview(ln, idx + 1, m ? { orig: m.from as Key, dest: m.to as Key, brush: arrowBrush(m.color) } : null);
        return true;
      }
    }
    return false;
  }

  // Lines to search, most-specific first: the lines the coach EXPLICITLY described
  // this turn ('described'), then the PLAYED move's line (a square in "why was this
  // bad" is usually about the played move), then everything else.
  function searchLines(): PlayableLine[] {
    const all = eachLine();
    return [
      ...all.filter(l => l.kind === 'described'),
      ...all.filter(l => l.kind === 'played'),
      ...all.filter(l => l.kind !== 'described' && l.kind !== 'played'),
    ];
  }

  // MOVE role: find the move that LANDS on the square ("missed e5", "pushes to d3")
  // and snap to the position AFTER it, with an arrow on that move.
  function previewMoveLandingOn(sq: string): boolean {
    for (const ln of searchLines()) {
      try {
        const b = new Chess(ln.startFen);
        for (let i = 0; i < ln.sans.length; i++) {
          const m = b.move(ln.sans[i]); if (!m) break;
          if (m.to === sq) { snapPreview(ln, i + 1, { orig: m.from as Key, dest: m.to as Key, brush: arrowBrush(m.color) }); return true; }
        }
      } catch { continue; }
    }
    return false;
  }

  // CAPTURE role: find the move that CAPTURES on the square ("captures on d3 with the
  // rook" = Rxd3), skipping any earlier non-capturing move that also landed there
  // (the played pawn-push to d3). Snap to right after the capture.
  function previewCaptureLandingOn(sq: string): boolean {
    for (const ln of searchLines()) {
      try {
        const b = new Chess(ln.startFen);
        for (let i = 0; i < ln.sans.length; i++) {
          const m = b.move(ln.sans[i]); if (!m) break;
          if (m.to === sq && m.captured) { snapPreview(ln, i + 1, { orig: m.from as Key, dest: m.to as Key, brush: arrowBrush(m.color) }); return true; }
        }
      } catch { continue; }
    }
    return false;
  }

  // Resolve a clicked chip by WALKING the lines available for ITS message (deterministic;
  // see chipLineWalk.ts). An answer can discuss more than one line (the "a6 kicks the
  // knight" idea AND the "e6 forcing line"), so we walk EVERY line the turn has — the
  // coach's described line(s) plus the best/played lines we already hold — and keep the
  // placement with the highest confidence for the clicked chip (a move consumed in the
  // line, or a square hit by the piece that just moved, beats a vague marker). This is
  // what stops a chip jumping to an unrelated position from some other line.
  const CONF_RANK: Record<string, number> = { move: 5, land: 4, attack: 3, relate: 2, weak: 1 };
  // `movesOnly` restricts the walk to chips that CONSUMED a real move in a line
  // (confidence 'move'). Descriptive squares — a piece's location, a thing it
  // attacks — resolve to 'attack'/'relate'/'weak' and are left for the caller to
  // simply highlight, never snapped to another position or given an arrow.
  function resolveByWalkingLines(el: HTMLElement, movesOnly = false): boolean {
    const bubble = el.closest('.chat-bubble-text[data-msgidx]') as HTMLElement | null;
    if (!bubble) return false;
    const msg = chatMessages[Number(bubble.dataset.msgidx)];
    const lines = msg?.playableLines ?? [];
    if (!lines.length) return false;
    const chips = Array.from(bubble.querySelectorAll('[data-hlsq],[data-hlmove]')) as HTMLElement[];
    const i = chips.indexOf(el);
    if (i < 0) return false;
    const tokens: ChipToken[] = chips.map(c => ({
      kind: c.dataset.hlmove ? 'move' : 'sq',
      value: c.dataset.hlmove ?? c.dataset.hlsq ?? '',
      role: c.dataset.hlrole,
    }));
    const userColor = chatHlCtx?.userColor ?? 'w';
    // Order lines so ties prefer the coach's explicitly-described line, then the played
    // line (the move under review), then best/proposed.
    const rankLine = (k?: string) => (k === 'described' ? 0 : k === 'played' ? 1 : k === 'best' ? 2 : 3);
    const ordered = [...lines].sort((a, b) => rankLine(a.kind) - rankLine(b.kind));
    let pick: { line: PlayableLine; ply: number; arrow: { orig: Key; dest?: Key; brush: string } | null; conf: string } | null = null;
    let bestRank = 0;
    for (const line of ordered) {
      const res = walkChipsAgainstLine(tokens, line.startFen, line.sans, userColor)[i];
      if (!res) continue;
      const rank = CONF_RANK[res.confidence] ?? 0;
      if (rank > bestRank) { bestRank = rank; pick = { line, ply: res.ply, arrow: res.arrow as any, conf: res.confidence }; }
    }
    if (!pick) return false;
    // 'move' (exact SAN) and 'land' (a move that ends on the named square) are both real
    // move resolutions; the descriptive square confidences are not.
    if (movesOnly && pick.conf !== 'move' && pick.conf !== 'land') return false;
    snapPreview(pick.line, pick.ply, pick.arrow);
    return true;
  }

  // Snap a SINGLE move played from the position the chat is about — used when the
  // coach names a move (e.g. "Qa4+") that isn't part of any stored line. Builds a
  // one-move line from the moment FEN so the piece visibly moves, check shown.
  function previewSingleMove(san: string): boolean {
    const ctx = chatHlCtx;
    if (!ctx) return false;
    const legal = legalPrefixSans(ctx.fen, [san]);
    if (legal.length < 1) return false;
    const line: PlayableLine = { id: 'chip-move', label: legal[0], startFen: ctx.fen, sans: legal, kind: 'proposed' };
    const m = moveAtIndex(line, 0);
    snapPreview(line, 1, m ? { orig: m.from as Key, dest: m.to as Key, brush: arrowBrush(m.color) } : null);
    return true;
  }

  // The coach is just NAMING a square in the position under discussion (a piece's
  // location, the thing it attacks/defends) — no move happens. So DON'T change the
  // board position at all: overlay a marker on whatever is currently shown. If the
  // user just snapped a move ("d5"), the narrative has moved on to that position, so
  // a following "c6" marks the knight RIGHT THERE — it must not reset back to before d5.
  function highlightSquareOnly(sq: string) {
    chipHighlightSq = sq;
    if (previewLine && previewChess) {
      previewArrow = null;   // the prior move arrow is stale; the marker is the subject now
      renderPreview();       // keep the position + ply, just add the marker
    } else {
      drawBoardShapes();     // overlay the marker on the reviewed (moment) board
    }
  }

  // A chessground circle marking a coach-chip square, coloured by whose piece sits on
  // it in `fen` (yours green, theirs red, empty blue).
  function chipMarkerShape(sq: string, fen?: string): { orig: Key; brush: string } {
    const f = fen ?? chatHlCtx?.fen;
    const side = f ? sideOnSquare(f, sq) : null;
    const brush = side ? (side === chatHlCtx?.userColor ? 'green' : 'red') : 'blue';
    return { orig: sq as Key, brush };
  }

  // Play `san` as the NEXT move from the position currently previewed — used to walk
  // the coach's narrated line forward one click at a time (so the side-to-move is
  // whoever's turn it really is on that board: Black's queen recaptures, not White's).
  function extendPreview(san: string): boolean {
    if (!previewLine || !previewChess) return false;
    let m: any;
    try { m = new Chess(previewChess.fen()).move(san); } catch { return false; }
    if (!m) return false;
    const sans = [...previewLine.sans.slice(0, previewPly), m.san];
    const line: PlayableLine = { id: `${previewLine.id}+`, label: sans.join(' '), startFen: previewLine.startFen, sans, kind: previewLine.kind };
    snapPreview(line, sans.length, { orig: m.from as Key, dest: m.to as Key, brush: arrowBrush(m.color) });
    return true;
  }

  // Is `cur` the move chip IMMEDIATELY following `last` in this bubble (ignoring any
  // square chips between them)? Gates the continuation-extend so clicking a move from
  // a DIFFERENT idea ("the better plan was a6") doesn't get appended to the live line.
  function isNextMoveChip(bubble: HTMLElement, last: HTMLElement, cur: HTMLElement): boolean {
    const moveChips = Array.from(bubble.querySelectorAll('[data-hlmove]')) as HTMLElement[];
    const li = moveChips.indexOf(last), ci = moveChips.indexOf(cur);
    return li >= 0 && ci === li + 1;
  }

  // Snap straight to a server-pinned anchor: the EXACT board this token refers to,
  // given as a validated SAN path. 'move' lands after the path (arrow on the last
  // move); 'sq' lands at the end of the path and marks the square. No guessing.
  function snapToAnchor(a: ChipAnchor): boolean {
    try {
      const line: PlayableLine = { id: 'anchor', label: a.token, startFen: a.startFen, sans: a.sans, kind: 'proposed' };
      if (a.kind === 'move') {
        const m = a.sans.length ? moveAtIndex(line, a.sans.length - 1) : null;
        snapPreview(line, a.sans.length, m ? { orig: m.from as Key, dest: m.to as Key, brush: arrowBrush(m.color) } : null);
      } else if (a.sans.length) {
        snapPreview(line, a.sans.length, null);   // walk to the discussed board (clears the marker)…
        chipHighlightSq = a.token;                // …then mark the square there.
        renderPreview();
      } else {
        highlightSquareOnly(a.token);             // the square on the reviewed/moment board itself
      }
      return true;
    } catch { return false; }
  }

  // Resolve a clicked chip against the message's server-built anchor table (keyed by
  // bare token — a pawn-push square "d5" and a move "d5" both resolve via the same
  // anchor; its kind decides snap-vs-highlight). This is the PRIMARY path now.
  function resolveByAnchor(el: HTMLElement): boolean {
    const bubble = el.closest('.chat-bubble-text[data-msgidx]') as HTMLElement | null;
    if (!bubble) return false;
    const anchors = chatMessages[Number(bubble.dataset.msgidx)]?.chipAnchors ?? [];
    if (!anchors.length) return false;
    const key = (el.dataset.hlmove ?? el.dataset.hlsq ?? '').replace(/[+#]$/, '');
    const a = anchors.find(x => x.token.replace(/[+#]$/, '') === key);
    return a ? snapToAnchor(a) : false;
  }

  // Click a chip in the coach's text.
  //   PRIMARY — the server pinned this token to an exact board (anchor) → snap there.
  //   ACTION  — a move/capture happens → snap the board to that move in its line.
  //   STATE   — the coach just names a square ("your pawn on g4 attacks f3") → highlight it.
  function onChipClick(e: MouseEvent) {
    const el = (e.target as HTMLElement)?.closest?.('[data-hlsq],[data-hlmove]') as HTMLElement | null;
    if (!el) return;

    // PRIMARY: the server pinned this exact token to an exact board — use it.
    if (resolveByAnchor(el)) { if (el.dataset.hlmove) lastMoveChipEl = el; return; }

    // A SAN move chip is always an ACTION — show the move.
    if (el.dataset.hlmove) {
      const mv = el.dataset.hlmove;
      const bubble = el.closest('.chat-bubble-text[data-msgidx]') as HTMLElement | null;
      // CONTINUATION first: if we're previewing a line and this is the coach's very
      // next narrated move, play it FROM THE CURRENT BOARD so the right side moves.
      const resolved =
        (previewLine && bubble && lastMoveChipEl && isNextMoveChip(bubble, lastMoveChipEl, el) && extendPreview(mv)) ||
        resolveByWalkingLines(el, true) ||             // place it in the right stored line
        previewToMove(mv) ||                           // any line across the thread
        previewSingleMove(mv);                         // play it from the reviewed position
      if (!resolved) {
        const dest = extractSquareFromSan(mv);         // can't show the move → mark its square
        if (dest) highlightSquareOnly(dest);
      }
      lastMoveChipEl = el;
      return;
    }

    const sq = el.dataset.hlsq;
    if (!sq) return;
    const role = el.dataset.hlrole;

    // ACTION squares — a move/capture lands HERE ("missed g5", "captures on d3").
    if (role === 'move' || role === 'capture') {
      if (resolveByWalkingLines(el, true)) return;
      if (role === 'capture' && previewCaptureLandingOn(sq)) return;
      if (previewMoveLandingOn(sq)) return;
      highlightSquareOnly(sq);                       // no such move found → just mark it
      return;
    }

    // 'auto' — no phrasing signal. If a move in some line actually lands here ("e5 is
    // crushing"), show it; otherwise it's just a named square → highlight.
    if (role !== 'target' && role !== 'attacker') {
      if (resolveByWalkingLines(el, true)) return;
      if (previewMoveLandingOn(sq)) return;
      highlightSquareOnly(sq);
      return;
    }

    // STATE squares ('target'/'attacker') — the coach is naming a piece/square in the
    // position under discussion, not making a move. Just highlight the square.
    highlightSquareOnly(sq);
  }

  // Precomputed map: step index → MomentCommentary, built from the engine-backed
  // moments. Per-move coaching is requested interactively; there is no separate
  // whole-game LLM report to merge into this map.
  $: momentByStepIdx = (() => {
    const map = new Map<number, MomentCommentary>();
    for (let i = 0; i < fullHistory.length; i++) {
      const step = fullHistory[i];
      const rawMomentIdx = momentIndexForStep(moments.map(momentIdentity), stepIdentity(step));
      const rawM = rawMomentIdx >= 0 ? moments[rawMomentIdx] : null;
      if (!rawM) continue;
      map.set(i, {
        stepIndex:     rawM.stepIndex,
        moveNumber:   rawM.moveNumber,
        type:         rawM.momentType,
        moveNotation: rawM.data.played_move,
        commentary:   rawM.explanation || '',
        player:       rawM.player,
        bestMoveSan:  rawM.data.best_move_pv[0]?.move ?? undefined,
        explanation:      rawM.explanation ?? undefined,
        baseComment:      rawM.baseComment ?? undefined,
        hook:             rawM.hook ?? undefined,
        outcomeFor:       rawM.outcomeFor ?? undefined,
        positionAnalysis: rawM.positionAnalysis ?? undefined,
        confidence:           rawM.confidence,
        lowConfidenceReason:  rawM.lowConfidenceReason ?? null,
      });
    }
    return map;
  })();

  // Classification for every move (quick-scan derived), used for board badges.
  // Key moments from deep analysis take priority; opening moves get 'book'.
  $: moveClassByStep = (() => {
    const map = new Map<number, string>();
    if (!fullHistory.length) return map;
    const M = analysisRatingMult;
    const BL = 22 * M, MI = 12 * M, IN = 6 * M, GD = 3 * M;
    for (let i = 0; i < fullHistory.length; i++) {
      const keyM = momentByStepIdx.get(i);
      if (keyM && keyM.type !== 'opening') { map.set(i, keyM.type); continue; }
      if (bestMoveStepIndices.has(i)) { map.set(i, 'best'); continue; }
      if (i < 8) { map.set(i, 'book'); continue; } // first 4 full moves = opening
      const step = fullHistory[i];
      // Delivering checkmate is always 'best' regardless of win-change (already-won positions
      // show ~0% win-change delta, so checkmate would otherwise fall through to 'excellent').
      if (step.fenAfter && new Chess(step.fenAfter).isCheckmate()) { map.set(i, 'best'); continue; }
      const eB = toUnifiedCp(evalHistory[i]  ?? 0); // white's POV before move (clamp for math)
      const eA = toUnifiedCp(evalHistory[i + 1] ?? 0); // white's POV after move (clamp for math)
      // winChange from the mover's perspective: positive = lost, negative = gained
      const wc = step.playerColor === 'white'
        ? winChance(eB) - winChance(eA)
        : winChance(eA) - winChance(eB);
      let cls: string;
      if      (wc >= BL)  cls = 'blunder';
      else if (wc >= MI)  cls = 'mistake';
      else if (wc >= IN)  cls = 'inaccuracy';
      else if (wc >= GD)  cls = 'good';
      else if (wc >= -GD) cls = 'excellent';
      else                cls = 'best';
      map.set(i, cls);
    }
    return map;
  })();

  $: evalBarWhitePct = (() => {
    const raw = (exploreChess && liveLines.length > 0)
      ? liveLines[0].whitePovScoreCp
      : (evalHistory.length > 0 ? (evalHistory[playbackIdx] ?? 0) : null);
    if (raw === null) return 50;
    return Math.min(Math.max(winChance(toUnifiedCp(raw)), 4), 96);
  })();

  $: evalBarLabel = (() => {
    const raw = (exploreChess && liveLines.length > 0)
      ? liveLines[0].whitePovScoreCp
      : (evalHistory.length > 0 ? (evalHistory[playbackIdx] ?? 0) : null);
    if (raw === null) return '';
    if (Math.abs(raw) > 90000) {
      const mateIn = 100000 - Math.abs(raw);
      return `M${mateIn}`;
    }
    const v = Math.abs(raw / 100);
    return v < 0.1 ? '' : v.toFixed(1);
  })();


  function badgeIcon(cls: string): string {
    switch (cls) {
      case 'brilliant':  return '!!';
      case 'great':      return '!';
      case 'miss':       return '✕';
      case 'best':       return '★';
      case 'excellent':  return ''; // rendered as inline SVG in template
      case 'good':       return '✓';
      case 'inaccuracy': return '?!';
      case 'mistake':    return '?';
      case 'blunder':    return '??';
      case 'book':       return '📖';
      default:           return '';
    }
  }

  function momentAnnotClass(m: MomentCommentary): string {
    if (m.type === 'opening')    return 'opening';
    if (m.type === 'brilliant')  return 'brilliant';
    if (m.type === 'great')      return 'great';
    if (m.type === 'blunder')    return 'blunder';
    if (m.type === 'miss')       return 'miss';
    if (m.type === 'inaccuracy') return 'inaccuracy';
    if (m.player === 'opponent') return 'opp-mistake';
    return m.type;
  }

  function momentSymbol(m: MomentCommentary): string {
    if (m.type === 'opening')    return '⊙';
    if (m.type === 'brilliant')  return '!!';
    if (m.type === 'great')      return '!';
    if (m.type === 'best')       return '★';
    if (m.type === 'blunder')    return '??';
    if (m.type === 'mistake')    return '?';
    if (m.type === 'inaccuracy') return '?!';
    if (m.type === 'miss')       return '✕';
    return '·';
  }

  function momentLabel(m: MomentCommentary): string {
    if (m.type === 'opening')    return 'OPENING';
    if (m.type === 'brilliant')  return 'BRILLIANT';
    if (m.type === 'great')      return 'GREAT';
    if (m.type === 'best')       return 'BEST MOVE';
    if (m.type === 'miss')       return 'MISS';
    if (m.type === 'inaccuracy') return 'INACCURACY';
    if (m.type === 'blunder')    return m.player === 'opponent' ? 'THEIR BLUNDER' : 'BLUNDER';
    if (m.type === 'mistake')    return m.player === 'opponent' ? 'THEIR MISTAKE' : 'MISTAKE';
    return m.type.toUpperCase();
  }

  // Suggested chat prompts driven by moment type + who played. Three per
  // moment, tailored to the context. Label = short chip text; prompt = the
  // actual message sent to the chat API.
  function getSuggestedPrompts(m: MomentCommentary): Array<{ label: string; prompt: string }> {
    const isUser = m.player === 'user';
    const t = m.type;

    // User's positive moments — celebrate, then dig in.
    if (isUser && (t === 'brilliant' || t === 'great' || t === 'best')) {
      return [
        { label: 'Why is this strong?',           prompt: 'Why is this move strong?' },
        { label: 'What did this set up?',          prompt: 'What does this move set up tactically or positionally?' },
        { label: 'Were there other good moves?',   prompt: 'Were there other strong alternatives I could have played?' },
      ];
    }

    // User mistakes — explain the loss, the better move, and the immediate threat.
    if (isUser && (t === 'blunder' || t === 'mistake')) {
      return [
        { label: 'Why was this bad?',              prompt: 'Why was this move bad?' },
        { label: 'What should I have played?',     prompt: 'What should I have played instead and why?' },
        { label: 'What are they threatening?',     prompt: 'What is my opponent now threatening?' },
      ];
    }

    // User inaccuracies — light touch, no big tactical narrative.
    if (isUser && t === 'inaccuracy') {
      return [
        { label: 'Why is this off?',               prompt: 'Why is this move slightly inaccurate?' },
        { label: 'What was better?',                prompt: 'What was the better move?' },
        { label: 'Does it matter much?',            prompt: 'How much does this inaccuracy actually matter?' },
      ];
    }

    // User missed an opportunity (opponent blundered, user didn't capitalize).
    if (isUser && t === 'miss') {
      return [
        { label: 'What did I miss?',                prompt: 'What did I miss here?' },
        { label: 'How would it have ended?',        prompt: 'How would the game have gone if I had found the winning move?' },
        { label: 'How do I spot these next time?',  prompt: 'How can I spot this kind of opportunity in future games?' },
      ];
    }

    // Opponent's mistakes — frame as opportunity.
    if (!isUser && (t === 'blunder' || t === 'mistake')) {
      return [
        { label: 'How do I punish this?',           prompt: 'How do I punish my opponent’s mistake?' },
        { label: 'What did they miss?',             prompt: 'What did my opponent miss when they played this move?' },
        { label: 'What’s my best response?',     prompt: 'What is my best response here?' },
      ];
    }

    // Opponent's inaccuracy — softer punishment.
    if (!isUser && t === 'inaccuracy') {
      return [
        { label: 'How do I capitalize?',            prompt: 'How do I take advantage of this slight inaccuracy?' },
        { label: 'What was better for them?',       prompt: 'What should my opponent have played instead?' },
        { label: 'What’s my plan?',              prompt: 'What is my best plan from this position?' },
      ];
    }

    // Fallback — generic position questions.
    return [
      { label: 'What’s happening here?',         prompt: 'What is happening in this position?' },
      { label: 'What’s my best move?',           prompt: 'What is my best move here?' },
      { label: 'Key threats and ideas?',           prompt: 'What are the key threats and ideas for both sides?' },
    ];
  }

  function moveVerdict(cls: string): string {
    switch (cls) {
      case 'brilliant':  return 'was brilliant !!';
      case 'great':      return 'was great !';
      case 'best':       return 'was the best move';
      case 'excellent':  return 'was excellent';
      case 'good':       return 'was good';
      case 'inaccuracy': return 'was an inaccuracy ?!';
      case 'mistake':    return 'was a mistake ?';
      case 'blunder':    return 'was a blunder ??';
      case 'miss':       return 'was a miss ✕';
      case 'book':       return 'is a book move';
      default:           return '';
    }
  }

  function movelistMomentClass(m: MomentCommentary | null): string {
    if (!m) return '';
    if (m.type === 'blunder')    return 'ml-blunder';
    if (m.type === 'brilliant')  return 'ml-brilliant';
    if (m.type === 'great')      return 'ml-great';
    if (m.type === 'best')       return 'ml-best';
    if (m.type === 'miss')       return 'ml-miss';
    if (m.type === 'inaccuracy') return 'ml-inaccuracy';
    if (m.player === 'opponent') return 'ml-opp';
    if (m.type === 'mistake')    return 'ml-mistake';
    return 'ml-inaccuracy';
  }

  // Unified annotation for a step index: key moments take priority, falls back to moveClassByStep
  function movelistAnnotForStep(stepIdx: number): { cls: string; annotCls: string; sym: string } | null {
    const moment = momentByStepIdx.get(stepIdx) ?? null;
    if (moment) {
      if (moment.type === 'best') return null; // best moves are undecorated in move list
      return { cls: movelistMomentClass(moment), annotCls: momentAnnotClass(moment), sym: momentSymbol(moment) };
    }
    const mcls = moveClassByStep.get(stepIdx);
    if (!mcls) return null;
    const step = fullHistory[stepIdx];
    const isUser = step?.playerColor === boardOrientation;
    switch (mcls) {
      case 'blunder':
        return { cls: 'ml-blunder', annotCls: 'blunder', sym: '??' };
      case 'mistake':
        return { cls: isUser ? 'ml-mistake' : 'ml-opp', annotCls: isUser ? 'mistake' : 'opp-mistake', sym: '?' };
      case 'inaccuracy':
        return { cls: 'ml-inaccuracy', annotCls: isUser ? 'inaccuracy' : 'opp-mistake', sym: '?!' };
      default:
        return null;
    }
  }

  // ── Move list helpers ──────────────────────────────────────────────────────

  let sidebarListEl: HTMLDivElement | null = null;

  function squareToAnnotPos(sq: string, orientation: 'white' | 'black'): { left: number; top: number } {
    const file = sq.charCodeAt(0) - 97;
    const rank = parseInt(sq[1]) - 1;
    let col: number, row: number;
    if (orientation === 'white') { col = file; row = 7 - rank; }
    else { col = 7 - file; row = rank; }
    // Top-right corner, slightly inset so the badge always stays within the board
    return { left: col * 12.5 + 10.8, top: row * 12.5 + 1.8 };
  }

  function jumpToVariationMove(anchor: number, varMoves: string[], targetIdx: number) {
    saveCurrentVariation();
    clearPlaybackTimer(); isPlaying = false; gameEnded = false;
    // anchor is a playbackIdx (1-based), so the FEN after that position is fullHistory[anchor-1].fenAfter
    const anchorStep = fullHistory[anchor - 1];
    if (!anchorStep) return;
    playbackIdx = anchor;
    activeMomentIdx = findFlaggedIdx(anchorStep);
    showCurrentPosition();
    exploreChess = new Chess(anchorStep.fenAfter);
    exploreAnchorIdx = anchor;
    for (let i = 0; i <= targetIdx; i++) {
      try { exploreChess.move(varMoves[i]); } catch { break; }
    }
    showExplorePosition();
    scheduleLiveAnalysis();
  }

  function jumpToStep(stepIdx: number) {
    saveCurrentVariation(); exploreChess = null; exploreAnchorIdx = null;
    clearPlaybackTimer();
    isPlaying = false;
    gameEnded = false;
    playbackIdx = stepIdx + 1;
    if (stepIdx >= 0 && stepIdx < fullHistory.length) {
      activeMomentIdx = findFlaggedIdx(fullHistory[stepIdx]);
      } else {
      activeMomentIdx = null;
    }
    showCurrentPosition();
  }

  $: if (sidebarListEl && playbackIdx >= 0) {
    const el: HTMLDivElement = sidebarListEl;
    tick().then(() => {
      const cur = el.querySelector('.ml-current');
      if (cur) cur.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    });
  }

  onMount(() => {
    window.addEventListener('keydown', handleKeydown);

    const params = page.url.searchParams;
    const u = params.get('username');
    const p = params.get('platform');
    if (u) {
      fetchUsername = u;
      if (p === 'lichess' || p === 'chesscom') fetchPlatform = p;
      fetchGameList();
    }

    // Resolve auth, then — if there's no URL override and no diagnosis
    // deep-link — pre-fill the username from the user's linked chess
    // account. Matches the home page's My Games card so signed-in users
    // never have to retype their handle.
    supabase.auth.getUser().then(async ({ data }) => {
      currentUserId = data.user?.id ?? null;
      if (!currentUserId) return;
      if (fetchUsername) return; // URL param or diagnosis deep-link already set it
      const { data: prof } = await supabase
        .from('profiles')
        .select('linked_username, linked_platform')
        .eq('user_id', currentUserId)
        .maybeSingle();
      if (!prof?.linked_username || fetchUsername) return;
      fetchUsername = prof.linked_username;
      if (prof.linked_platform === 'lichess' || prof.linked_platform === 'chesscom') {
        fetchPlatform = prof.linked_platform;
      }
      fetchGameList();
    });

    // Diagnosis deep-link: open a single game straight from diagnosis_games
    // and start analysing it. Used by clickable "evidence" links on the
    // diagnosis page. RLS scopes the read to the signed-in user.
    const diagGameId = params.get('diagnosisGameId');
    if (diagGameId) {
      (async () => {
        const { data, error: dErr } = await supabase
          .from('diagnosis_games')
          .select('pgn, white_username, black_username, white_rating, black_rating, result, time_control, played_at')
          .eq('id', diagGameId)
          .single();
        if (dErr || !data?.pgn) {
          console.warn('[my-blunders] diagnosis deep-link failed:', dErr?.message ?? 'no row');
          return;
        }
        if (!fetchUsername) fetchUsername = data.white_username;
        const item: GameListItem = {
          pgn: data.pgn,
          white: data.white_username,
          black: data.black_username,
          whiteRating: data.white_rating ?? undefined,
          blackRating: data.black_rating ?? undefined,
          result: data.result,
          date: (data.played_at ?? '').slice(0, 10),
          timeControl: data.time_control ?? '',
        };
        await analyseSelectedGame(item);
      })();
    }
  });

  onDestroy(() => {
    if (typeof window !== 'undefined') window.removeEventListener('keydown', handleKeydown);
    clearPlaybackTimer();
    cg?.destroy();
    sfWorker?.terminate();
  });
</script>

{#if phase !== 'results'}
<Navbar />
{/if}
<div class="page-root" class:page-train={phase === 'results'}>

  {#if phase !== 'results' && phase !== 'reportcard'}
  <CoachNav />
  <div class="header">
    <div class="eyebrow">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" width="13" height="13"
        stroke-linecap="round" stroke-linejoin="round">
        <circle cx="12" cy="12" r="10"/>
        <line x1="12" y1="8" x2="12" y2="12"/>
        <line x1="12" y1="16" x2="12.01" y2="16"/>
      </svg>
      GAME REVIEW
    </div>
    <h1 class="title">Your game, explained.</h1>
    <p class="subtitle">Pick a game. Watch it play out. Pause on every key moment.</p>
  </div>
  {/if}

  <!-- ── Idle ── -->
  {#if phase === 'idle'}
    <div class="input-card">
      {#if !showPgnPaste}
        <div class="platform-tabs">
          <button class="platform-tab" class:active={fetchPlatform === 'lichess'}
            on:click={() => fetchPlatform = 'lichess'}>Lichess</button>
          <button class="platform-tab" class:active={fetchPlatform === 'chesscom'}
            on:click={() => fetchPlatform = 'chesscom'}>Chess.com</button>
        </div>
        <input class="username-input" type="text" bind:value={fetchUsername}
          placeholder="Enter your username…" spellcheck="false"
          on:keydown={e => e.key === 'Enter' && fetchGameList()} />
        {#if fetchError}<p class="error-msg">{fetchError}</p>{/if}
        <button class="analyse-btn" on:click={fetchGameList} disabled={!fetchUsername.trim()}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" width="17" height="17"
            stroke-linecap="round" stroke-linejoin="round">
            <polyline points="23 4 23 10 17 10"/><polyline points="1 20 1 14 7 14"/>
            <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/>
          </svg>
          Load games
        </button>
        <button class="entry-toggle" on:click={() => { showPgnPaste = true; pgnError = ''; }}>
          or paste a PGN instead
        </button>
      {:else}
        <textarea
          class="pgn-input"
          bind:value={pastedPgn}
          placeholder={'Paste the full PGN of any game here…\n\n[Event "..."]\n[White "..."]\n[Black "..."]\n1. e4 e5 2. Nf3 ...'}
          spellcheck="false"
          rows="8"
        ></textarea>
        {#if pgnError}<p class="error-msg">{pgnError}</p>{/if}
        <button class="analyse-btn" on:click={analysePastedPgn} disabled={!pastedPgn.trim()}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" width="17" height="17"
            stroke-linecap="round" stroke-linejoin="round">
            <polyline points="23 4 23 10 17 10"/><polyline points="1 20 1 14 7 14"/>
            <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/>
          </svg>
          Review this game
        </button>
        <button class="entry-toggle" on:click={() => { showPgnPaste = false; pgnError = ''; pastedPgn = ''; }}>
          ← back to username fetch
        </button>
      {/if}
    </div>
  {/if}

  <!-- ── Fetching ── -->
  {#if phase === 'fetching'}
    <div class="progress-card">
      <div class="progress-header">
        <span class="progress-label">Loading games for {fetchUsername}…</span>
      </div>
      <div class="progress-track">
        <div class="progress-fill fetch-pulse"></div>
      </div>
    </div>
  {/if}

  <!-- ── Game list ── -->
  {#if phase === 'gamelist'}
    <div class="gamelist-header">
      <button class="gamelist-back" on:click={() => phase = 'idle'}>← Back</button>
      <span class="gamelist-meta">
        {gameList.length} recent games ·
        <button class="username-switch" on:click={() => phase = 'idle'} title="Switch user">{fetchUsername}</button>
      </span>
    </div>

    <div class="mode-selector">
      <button
        class="mode-btn"
        class:mode-active={explanationMode === 'funny'}
        on:click={() => explanationMode = 'funny'}
      >
        <span class="mode-icon">
          <!-- neon flame -->
          <svg width="28" height="32" viewBox="0 0 28 32" fill="none" xmlns="http://www.w3.org/2000/svg">
            <defs>
              <radialGradient id="flame-glow" cx="50%" cy="80%" r="60%">
                <stop offset="0%" stop-color="#ff6a00" stop-opacity="0.5"/>
                <stop offset="100%" stop-color="#ff6a00" stop-opacity="0"/>
              </radialGradient>
            </defs>
            <ellipse cx="14" cy="29" rx="10" ry="3" fill="url(#flame-glow)"/>
            <path d="M14 2 C14 2 20 8 20 14 C20 16 19 17.5 18 18.5 C18.5 16 17 13 15 12 C16 15 14.5 17 13 18 C11 16 10 13 11 10 C9 12 8 15 8 18 C6.5 16.5 6 14 6 12 C6 7 14 2 14 2Z" fill="#ff6a00" filter="url(#f-blur)"/>
            <path d="M14 2 C14 2 20 8 20 14 C20 16 19 17.5 18 18.5 C18.5 16 17 13 15 12 C16 15 14.5 17 13 18 C11 16 10 13 11 10 C9 12 8 15 8 18 C6.5 16.5 6 14 6 12 C6 7 14 2 14 2Z" fill="#ff9d00"/>
            <path d="M14 8 C14 8 17.5 12 17.5 16 C17.5 17.5 16.5 18.5 15.5 19 C15.8 17 14.5 15 13.5 14 C14 16 13 17.5 12 18.5 C10.5 17 10 15 10.5 13 C9.5 14.5 9 16 9 18 C8 16.5 8 14.5 8 13 C8 9.5 14 8 14 8Z" fill="#ffe044"/>
            <path d="M14 13 C14 13 15.8 15.5 15.8 17.5 C15.8 19 15 20 14 20.5 C13 20 12.2 19 12.2 17.5 C12.2 15.5 14 13 14 13Z" fill="#fff" opacity="0.9"/>
            <filter id="f-blur"><feGaussianBlur stdDeviation="0.8"/></filter>
          </svg>
        </span>
        <span class="mode-label">Roast</span>
        <span class="mode-desc">Funny coach</span>
      </button>
      <button
        class="mode-btn"
        class:mode-active={explanationMode === 'educational'}
        on:click={() => explanationMode = 'educational'}
      >
        <span class="mode-icon">
          <!-- neon book -->
          <svg width="30" height="32" viewBox="0 0 30 32" fill="none" xmlns="http://www.w3.org/2000/svg">
            <defs>
              <radialGradient id="book-glow" cx="50%" cy="90%" r="60%">
                <stop offset="0%" stop-color="#44eeff" stop-opacity="0.4"/>
                <stop offset="100%" stop-color="#44eeff" stop-opacity="0"/>
              </radialGradient>
            </defs>
            <ellipse cx="15" cy="30" rx="10" ry="2.2" fill="url(#book-glow)"/>
            <!-- spine -->
            <rect x="6" y="4" width="3.5" height="22" rx="1" fill="#44eeff" opacity="0.95"/>
            <!-- cover back -->
            <rect x="8" y="5" width="16" height="20" rx="1.5" fill="#0a2a2e"/>
            <!-- pages -->
            <rect x="9.5" y="6.5" width="13" height="17" rx="0.5" fill="#d0f8ff" opacity="0.07"/>
            <!-- cover front outline -->
            <rect x="8" y="5" width="16" height="20" rx="1.5" fill="none" stroke="#44eeff" stroke-width="1.2" opacity="0.85"/>
            <!-- page lines -->
            <line x1="11.5" y1="10" x2="22" y2="10" stroke="#44eeff" stroke-width="0.7" opacity="0.35"/>
            <line x1="11.5" y1="13" x2="22" y2="13" stroke="#44eeff" stroke-width="0.7" opacity="0.35"/>
            <line x1="11.5" y1="16" x2="22" y2="16" stroke="#44eeff" stroke-width="0.7" opacity="0.35"/>
            <line x1="11.5" y1="19" x2="19" y2="19" stroke="#44eeff" stroke-width="0.7" opacity="0.35"/>
            <!-- spine highlight -->
            <rect x="6" y="4" width="3.5" height="22" rx="1" fill="none" stroke="#44eeff" stroke-width="0.5" opacity="0.5"/>
          </svg>
        </span>
        <span class="mode-label">Analysis</span>
        <span class="mode-desc">Educational coach</span>
      </button>
    </div>

    <div class="game-list-wrap">
      {#each gameList as g, i}
        {@const res = gameResultForPlayer(g)}
        {@const alreadyAnalyzed = !!gameHashes[i] && analyzedHashes.has(gameHashes[i])}
        <button class="game-list-item" class:already-analyzed={alreadyAnalyzed} on:click={() => analyseSelectedGame(g)}>
          <span class="result-badge badge-{res}">{res === 'draw' ? '½' : res === 'win' ? 'W' : 'L'}</span>
          <span class="game-vs">vs <strong>{opponentName(g)}</strong>{#if opponentRating(g)}<span class="game-opp-rating">({opponentRating(g)})</span>{/if}</span>
          <span class="analyzed-slot">
            {#if alreadyAnalyzed}<span class="analyzed-badge" title="You've already reviewed this game">✓ Reviewed</span>{/if}
          </span>
          {#if timeControlType(g.timeControl) === 'bullet'}
            <span class="game-tc">
              <svg class="tc-icon tc-bullet" viewBox="0 0 16 20" fill="none" xmlns="http://www.w3.org/2000/svg">
                <!-- tip -->
                <path d="M8 1 C5.5 1 4 4 4 7 L4 12 L12 12 L12 7 C12 4 10.5 1 8 1 Z" fill="#ff4444"/>
                <!-- casing -->
                <rect x="4.5" y="12" width="7" height="5" rx="1" fill="#cc2222"/>
                <!-- groove -->
                <line x1="4.5" y1="14" x2="11.5" y2="14" stroke="#ff2222" stroke-width="0.8" opacity="0.6"/>
                <!-- highlight -->
                <ellipse cx="6.5" cy="5.5" rx="1.2" ry="2" fill="#ff9999" opacity="0.4"/>
              </svg>
              {formatTimeControl(g.timeControl)}
            </span>
          {:else if timeControlType(g.timeControl) === 'blitz'}
            <span class="game-tc">
              <svg class="tc-icon tc-blitz" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
                <polygon points="9,1 4,9 8,9 7,15 12,7 8,7" fill="#ffe044"/>
              </svg>
              {formatTimeControl(g.timeControl)}
            </span>
          {:else if timeControlType(g.timeControl) === 'rapid'}
            <span class="game-tc">
              <svg class="tc-icon tc-rapid" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
                <circle cx="8" cy="8" r="6" stroke="#44ff99" stroke-width="1.5" fill="none"/>
                <line x1="8" y1="8" x2="8" y2="4" stroke="#44ff99" stroke-width="1.5" stroke-linecap="round"/>
                <line x1="8" y1="8" x2="11" y2="9.5" stroke="#44ff99" stroke-width="1.2" stroke-linecap="round"/>
                <circle cx="8" cy="8" r="1" fill="#44ff99"/>
              </svg>
              {formatTimeControl(g.timeControl)}
            </span>
          {:else}
            <span class="game-tc">{formatTimeControl(g.timeControl)}</span>
          {/if}
          <span class="game-date">{formatDate(g.date)}</span>
          <span class="game-arrow">→</span>
        </button>
      {/each}
    </div>
  {/if}

  <!-- ── Analysing ── -->
  {#if phase === 'analysing'}
    <div class="progress-card">
      <div class="progress-header">
        <span class="progress-label">{analysisStatus || 'Analysing…'}</span>
        <span class="progress-pct">{analysisProgress}%</span>
      </div>
      <div class="progress-track">
        <div class="progress-fill" style="width:{analysisProgress}%"></div>
      </div>
      <p class="progress-sub">Keep this tab open — Stockfish runs locally in your browser.</p>
    </div>
  {/if}

  <!-- ── Report Card ── -->
  {#if phase === 'reportcard' && gameStats}
    {@const gs = gameStats}
    {@const uL = fetchUsername.toLowerCase()}
    {@const playerColor = (selectedGame?.white ?? '').toLowerCase() === uL ? 'white' : 'black'}
    {@const userName = fetchUsername}
    {@const oppName = playerColor === 'white' ? (selectedGame?.black ?? 'Opponent') : (selectedGame?.white ?? 'Opponent')}
    {@const tc = selectedGame?.timeControl ?? ''}
    {@const tcType = timeControlType(tc)}
    {@const tcLabel = formatTimeControl(tc)}

    <div class="rc-card">
      <!-- Header: eyebrow + time control -->
      <div class="rc-header">
        <span class="rc-eyebrow">GAME REPORT</span>
        <div class="rc-tc">
          {#if tcType === 'bullet'}
            <svg viewBox="0 0 16 16" fill="none" width="13" height="13"><rect x="4.5" y="1" width="7" height="8" rx="2" fill="#e05252"/><rect x="4.5" y="12" width="7" height="5" rx="1" fill="#cc2222"/><line x1="4.5" y1="14" x2="11.5" y2="14" stroke="#ff2222" stroke-width="0.8" opacity="0.6"/></svg>
          {:else if tcType === 'blitz'}
            <svg viewBox="0 0 16 16" fill="none" width="13" height="13"><polygon points="9,1 4,9 8,9 7,15 12,7 8,7" fill="#ffe044"/></svg>
          {:else if tcType === 'rapid'}
            <svg viewBox="0 0 16 16" fill="none" width="13" height="13"><circle cx="8" cy="8" r="6" stroke="#44ff99" stroke-width="1.5" fill="none"/><line x1="8" y1="8" x2="8" y2="4" stroke="#44ff99" stroke-width="1.5" stroke-linecap="round"/><line x1="8" y1="8" x2="11" y2="8" stroke="#44ff99" stroke-width="1.5" stroke-linecap="round"/></svg>
          {/if}
          <span>{tcLabel}</span>
        </div>
      </div>

      <!-- Player names + pawns -->
      <div class="rc-players">
        <div class="rc-player-left">
          <div class="rc-pawn rc-pawn-user">
            <svg viewBox="0 0 45 45" width="26" height="26"><circle cx="22" cy="9" r="4" fill="currentColor"/><path d="M15 37h15l-3-12h-9z" fill="currentColor"/><rect x="12" y="37" width="21" height="3" rx="1.5" fill="currentColor"/></svg>
          </div>
          <span class="rc-name">{userName}</span>
        </div>
        <div class="rc-player-right">
          <span class="rc-name">{oppName}</span>
          <div class="rc-pawn rc-pawn-opp">
            <svg viewBox="0 0 45 45" width="26" height="26"><circle cx="22" cy="9" r="4" fill="currentColor"/><path d="M15 37h15l-3-12h-9z" fill="currentColor"/><rect x="12" y="37" width="21" height="3" rx="1.5" fill="currentColor"/></svg>
          </div>
        </div>
      </div>

      <!-- Accuracy -->
      <div class="rc-accuracy-row">
        <span class="rc-acc-num rc-acc-user">{gs.user.accuracy}<span class="rc-acc-pct">%</span></span>
        <span class="rc-acc-label">Accuracy</span>
        <span class="rc-acc-num rc-acc-opp">{gs.opponent.accuracy}<span class="rc-acc-pct">%</span></span>
      </div>

      <div class="rc-divider"></div>

      <!-- Move type rows -->
      {#each [
        { key: 'brilliant', icon: '!!', iconCls: 'rc-icon-brilliant', cntCls: 'rc-cnt-brilliant' },
        { key: 'great',     icon: '!',  iconCls: 'rc-icon-great',     cntCls: 'rc-cnt-great'     },
        { key: 'best',      icon: '★',  iconCls: 'rc-icon-best',      cntCls: 'rc-cnt-best'      },
        { key: 'inaccuracy',icon: '?!', iconCls: 'rc-icon-inaccuracy',cntCls: 'rc-cnt-inaccuracy'},
        { key: 'mistake',   icon: '?',  iconCls: 'rc-icon-mistake',   cntCls: 'rc-cnt-mistake'   },
        { key: 'miss',      icon: '✕',  iconCls: 'rc-icon-miss',      cntCls: 'rc-cnt-miss'      },
        { key: 'blunder',   icon: '??', iconCls: 'rc-icon-blunder',   cntCls: 'rc-cnt-blunder'   },
      ] as rows}
        <div class="rc-row rc-row-move">
          <span class="rc-count {(gs.user[rows.key as keyof PlayerStats] as number) > 0 ? rows.cntCls : 'rc-zero'}">{gs.user[rows.key as keyof PlayerStats]}</span>
          <span class="rc-type-icon {rows.iconCls}">{rows.icon}</span>
          <span class="rc-count {(gs.opponent[rows.key as keyof PlayerStats] as number) > 0 ? rows.cntCls : 'rc-zero'}">{gs.opponent[rows.key as keyof PlayerStats]}</span>
        </div>
      {/each}

      <div class="rc-divider"></div>

      <!-- Phase performance — custom SVG faces -->
      {#each [
        { label: 'Opening',    uGrade: gs.user.openingGrade,    oGrade: gs.opponent.openingGrade    },
        { label: 'Middlegame', uGrade: gs.user.middlegameGrade, oGrade: gs.opponent.middlegameGrade },
        { label: 'Endgame',    uGrade: gs.user.endgameGrade,    oGrade: gs.opponent.endgameGrade    },
      ] as p}
        <div class="rc-row rc-row-phase">
          {#if deepVerifying}
            <span class="rc-phase-face"><span class="rc-face-spinner"></span></span>
          {:else}
            <span class="rc-phase-face rc-phase-{p.uGrade}">{@html rcFaceSvg(p.uGrade)}</span>
          {/if}
          <span class="rc-row-label">{p.label}</span>
          <span class="rc-phase-spacer"></span>
          {#if deepVerifying}
            <span class="rc-phase-face"><span class="rc-face-spinner"></span></span>
          {:else}
            <span class="rc-phase-face rc-phase-{p.oGrade}">{@html rcFaceSvg(p.oGrade)}</span>
          {/if}
        </div>
      {/each}

      {#if deepVerifying}
        <div class="rc-verifying">
          <span class="deep-verify-spinner"></span>
          Verifying key moments… {deepDone}/{deepTotal} — counts update as they land
        </div>
      {/if}
      <button class="rc-cta" on:click={() => {
        clearPlaybackTimer();
        isPlaying = false;
        playbackIdx = 0;
        activeMomentIdx = null;
        gameEnded = false;
        phase = 'results';
        tick().then(() => { showCurrentPosition(); startPlayback(); });
      }}>Start Review</button>
    </div>
  {/if}

  <!-- ── Results: 3-column playback view ── -->
  {#if phase === 'results'}
    <div class="train-layout">

      <!-- Left sidebar: flagged moments list -->
      <div class="train-sidebar">
        <div class="train-sidebar-header">
          <button class="train-back" on:click={goBackToGameList}>← Games</button>
          <p class="train-sidebar-progress">{moments.length} KEY MOMENTS</p>
        </div>

        {#if deepVerifying}
          <div class="deep-verify-chip" role="status">
            <span class="deep-verify-spinner"></span>
            Verifying moments… {deepDone}/{deepTotal}
          </div>
        {/if}

        <div class="train-blunders-row">
          {#if trainState === 'idle' || trainState === 'saving'}
            <button class="train-blunders-btn" disabled={trainState === 'saving'} on:click={trainTheseBlunders}>
              {trainState === 'saving' ? 'Adding to drills…' : 'Train these blunders'}
            </button>
          {:else if trainState === 'done' || trainState === 'already'}
            <span class="train-blunders-done">{trainMessage}</span>
            <a class="train-blunders-link" href="/diagnosis/drill">Train now →</a>
          {:else}
            <span class="train-blunders-error">{trainMessage}</span>
            <button class="train-blunders-btn" on:click={trainTheseBlunders}>Retry</button>
          {/if}
        </div>

        {#if fullHistory.length > 0}
          <div class="movelist" bind:this={sidebarListEl}>
            {#each Array.from({length: Math.ceil(fullHistory.length / 2)}, (_, i) => i) as rowIdx}
              {@const a0 = movelistAnnotForStep(rowIdx * 2)}
              {@const a1 = fullHistory[rowIdx * 2 + 1] ? movelistAnnotForStep(rowIdx * 2 + 1) : null}
              <div class="movelist-row">
                <span class="movelist-num">{rowIdx + 1}.</span>
                <button
                  class="movelist-move {a0?.cls ?? ''}"
                  class:ml-current={playbackIdx === rowIdx * 2 + 1}
                  on:click={() => jumpToStep(rowIdx * 2)}
                >{fullHistory[rowIdx * 2].san}{#if a0}<span class="ml-sym annot-{a0.annotCls}">{a0.sym}</span>{/if}</button>
                {#if fullHistory[rowIdx * 2 + 1]}
                  <button
                    class="movelist-move {a1?.cls ?? ''}"
                    class:ml-current={playbackIdx === rowIdx * 2 + 2}
                    on:click={() => jumpToStep(rowIdx * 2 + 1)}
                  >{fullHistory[rowIdx * 2 + 1].san}{#if a1}<span class="ml-sym annot-{a1.annotCls}">{a1.sym}</span>{/if}</button>
                {:else}
                  <span class="movelist-move"></span>
                {/if}
              </div>
              <!-- Variation tangents anchored to this row (live or saved) -->
              {#each [rowIdx * 2 + 1, rowIdx * 2 + 2] as anchor}
                {@const isLive = exploreAnchorIdx === anchor && exploreHistory.length > 0}
                {@const v = isLive
                  ? { moves: exploreHistory, annotation: exploreAnnotation }
                  : (savedVariations.get(anchor) ?? null)}
                {#if v}
                  <div class="var-line">
                    <span class="var-bracket">(</span>
                    {#each v.moves as san, vi}
                      {#if vi > 0}<span class="var-sep"> </span>{/if}
                      <button class="var-move var-move-{v.annotation && vi === v.moves.length - 1 ? v.annotation.cls : ''}"
                        on:click={() => jumpToVariationMove(anchor, v.moves, vi)}>{san}</button>
                    {/each}
                    <span class="var-bracket">)</span>
                  </div>
                {/if}
              {/each}
            {/each}
          </div>
        {/if}

      </div>

      <!-- Center: board -->
      <div class="train-board-col">
        <div class="board-row">
        <!-- Eval bar -->
        <div class="eval-bar">
          <div class="eval-bar-body">
            {#if boardOrientation === 'white'}
              <div class="eval-bar-seg eval-seg-black" style="flex:{100 - evalBarWhitePct}"></div>
              <div class="eval-bar-seg eval-seg-white" style="flex:{evalBarWhitePct}"></div>
            {:else}
              <div class="eval-bar-seg eval-seg-white" style="flex:{evalBarWhitePct}"></div>
              <div class="eval-bar-seg eval-seg-black" style="flex:{100 - evalBarWhitePct}"></div>
            {/if}
            <div class="eval-bar-label"
              style="color:{boardOrientation === 'white' ? '#111' : '#eee'}">{evalBarLabel || '='}</div>
          </div>
        </div>
        <div class="train-board-wrap"
          class:pieces-custom={$pieceSet === 'custom'}
          class:board-brown={$boardTheme === 'brown'}
          class:board-blue={$boardTheme === 'blue'}
          class:board-pink={$boardTheme === 'pink'}
          class:move-cls-book={playbackIdx > 0 && moveClassByStep.get(playbackIdx-1) === 'book'}
          class:move-cls-best={playbackIdx > 0 && moveClassByStep.get(playbackIdx-1) === 'best'}
          class:move-cls-excellent={playbackIdx > 0 && moveClassByStep.get(playbackIdx-1) === 'excellent'}
          class:move-cls-good={playbackIdx > 0 && moveClassByStep.get(playbackIdx-1) === 'good'}
          class:move-cls-inaccuracy={playbackIdx > 0 && moveClassByStep.get(playbackIdx-1) === 'inaccuracy'}
          class:move-cls-mistake={playbackIdx > 0 && moveClassByStep.get(playbackIdx-1) === 'mistake'}
          class:move-cls-blunder={playbackIdx > 0 && moveClassByStep.get(playbackIdx-1) === 'blunder'}
          class:move-cls-great={playbackIdx > 0 && moveClassByStep.get(playbackIdx-1) === 'great'}
          class:move-cls-brilliant={playbackIdx > 0 && moveClassByStep.get(playbackIdx-1) === 'brilliant'}
          class:move-cls-miss={playbackIdx > 0 && moveClassByStep.get(playbackIdx-1) === 'miss'}
        >
          <div use:boardAction class="board"></div>
          {#if playbackIdx > 0 && fullHistory.length > 0 && !exploreChess && !previewLine}
            {@const stepI = playbackIdx - 1}
            {@const cls = moveClassByStep.get(stepI) ?? ''}
            {@const destSq = fullHistory[stepI]?.uci.slice(2, 4) ?? ''}
            {#if cls && destSq.length === 2}
              {@const pos = squareToAnnotPos(destSq, boardOrientation)}
              {#key playbackIdx}
                <div class="board-annot-overlay">
                  <div class="board-annot-wrap" style="left:{pos.left}%; top:{pos.top}%">
                    <span class="board-badge badge-{cls}" class:badge-autofade={isPlaying}>
                      {#if cls === 'excellent'}
                        <svg viewBox="0 0 24 24" width="12" height="12" fill="currentColor" style="display:block"><path d="M2 20h2c.55 0 1-.45 1-1v-9c0-.55-.45-1-1-1H2v11zm19.83-7.12c.11-.25.17-.52.17-.8V11c0-1.1-.9-2-2-2h-5.5l.92-4.65c.05-.22.02-.46-.08-.66-.23-.45-.52-.86-.88-1.22L14 2 7.59 8.41C7.21 8.79 7 9.3 7 9.83V19c0 1.1.9 2 2 2h9c.69 0 1.32-.4 1.63-1.03l2.2-5.09z"/></svg>
                      {:else}
                        {badgeIcon(cls)}
                      {/if}
                    </span>
                  </div>
                </div>
              {/key}
            {/if}
          {/if}
          <!-- Explore move badge: shown when in explore mode with a classified move -->
          {#if exploreAnnotation && exploreLastMoveInfo}
            {@const cls = exploreAnnotation.cls}
            {@const pos = squareToAnnotPos(exploreLastMoveInfo.to, boardOrientation)}
            {#key exploreAnnotation.san}
              <div class="board-annot-overlay">
                <div class="board-annot-wrap" style="left:{pos.left}%; top:{pos.top}%">
                  <span class="board-badge badge-{cls}">
                    {#if cls === 'excellent'}
                      <svg viewBox="0 0 24 24" width="12" height="12" fill="currentColor" style="display:block"><path d="M2 20h2c.55 0 1-.45 1-1v-9c0-.55-.45-1-1-1H2v11zm19.83-7.12c.11-.25.17-.52.17-.8V11c0-1.1-.9-2-2-2h-5.5l.92-4.65c.05-.22.02-.46-.08-.66-.23-.45-.52-.86-.88-1.22L14 2 7.59 8.41C7.21 8.79 7 9.3 7 9.83V19c0 1.1.9 2 2 2h9c.69 0 1.32-.4 1.63-1.03l2.2-5.09z"/></svg>
                    {:else}
                      {badgeIcon(cls)}
                    {/if}
                  </span>
                </div>
              </div>
            {/key}
          {/if}
        </div><!-- train-board-wrap -->
        </div><!-- board-row -->

        <!-- Line-preview controls sit in a permanently-reserved slot below the board,
             so the board never changes size when a preview starts/stops. -->
        <div class="line-preview-slot">
          {#if previewLine}
            <div class="line-preview-bar">
              <div class="line-preview-caption">{previewCaption}</div>
              <div class="line-preview-controls">
                <button class="lp-btn" on:click={previewRestart} title="Back to start" aria-label="Restart">⟲</button>
                <button class="lp-btn" on:click={() => { previewStopPlay(); previewPrev(); }} disabled={previewPly <= 0} title="Previous move" aria-label="Previous">◀</button>
                <button class="lp-btn lp-btn-play" on:click={previewTogglePlay} title={previewPlaying ? 'Pause' : 'Play the whole line'} aria-label={previewPlaying ? 'Pause' : 'Play'}>{previewPlaying ? '⏸' : '▶▶'}</button>
                <button class="lp-btn" on:click={() => { previewStopPlay(); previewNext(); }} disabled={previewPly >= previewLine.sans.length} title="Next move" aria-label="Next">▶</button>
                <button class="lp-btn lp-btn-exit" on:click={exitLinePreview} title="Exit preview" aria-label="Exit">✕</button>
              </div>
            </div>
          {/if}
        </div>
      </div>

      <!-- Right: commentary panel -->
      <div class="train-info">
        <!-- Opponent nameplate -->
        {#if selectedGame}
          {@const topName   = boardOrientation === 'white' ? selectedGame.black : selectedGame.white}
          {@const topColor  = boardOrientation === 'white' ? 'black' : 'white'}
          {@const topRating = boardOrientation === 'white' ? selectedGame.blackRating : selectedGame.whiteRating}
          <div class="panel-player">
            <span class="pp-dot pp-dot-{topColor}"></span>
            <span class="pp-name">{topName}</span>
            {#if topRating}<span class="pp-rating">({topRating})</span>{/if}
          </div>
        {/if}
        <div class="panel-content" bind:this={chatMessagesEl}>
        <!-- Staged full-game review: summary, critical moments, theme cards.
             Hidden while a moment is open so the coach panel keeps the space. -->
        {#if gameEnded}
          <div class="train-spacer"></div>
          <div class="train-nav">
            <button class="train-nav-btn" on:click={togglePlayPause}>↺ Watch again</button>
            <button class="train-nav-btn primary" on:click={goBackToGameList}>Review another game →</button>
          </div>

        {:else if activeMomentIdx !== null}
          {@const idx = activeMomentIdx}
          {@const m = momentByStepIdx.get(playbackIdx - 1) ?? null}
          {#if m}
            {@const curMomentKey = `step:${m.stepIndex}`}
            {@const curMomentHasChat = chatMessages.some(msg => msg.momentKey === curMomentKey)}
            {@const verified = verifiedByStep.get(m.stepIndex) ?? null}
            <p class="train-eyebrow">
              {#if m.player === 'opponent'}THEIR MOVE {m.moveNumber}
              {:else}MOVE {m.moveNumber}{/if}
            </p>
            <div class="expl-move-badge">
              <span class="expl-badge-played">{m.moveNotation}</span>
              <span class="report-type-badge type-{m.type}"><span class="badge-symbol">{momentSymbol(m)}</span> {momentLabel(m)}</span>
            </div>
            {#if m.type !== 'best' && m.type !== 'book' && m.type !== 'brilliant' && m.type !== 'great'}
              {@const preFen = fullHistory[playbackIdx - 1]?.fen ?? ''}
              {@const bestWas = liveBestByFen.get(preFen) || m.bestMoveSan || ''}
              {#if bestWas && bestWas !== m.moveNotation}
                <div class="live-best-move" style="margin-top:2px">
                  <span class="live-best-label">best was</span>
                  <span class="live-best-san">{bestWas}</span>
                </div>
              {/if}
            {/if}
            <section class="verified-explanation" aria-live="polite">
              {#if !explanationRequestedSteps.has(m.stepIndex)}
                {@const fullMoment = idx !== null ? (moments[idx] ?? null) : null}
                <button
                  class="explain-request-btn"
                  disabled={!fullMoment}
                  on:click={() => { if (fullMoment) requestVerifiedExplanation(fullMoment); }}
                >
                  {m.type === 'best' || m.type === 'book' || m.type === 'brilliant' || m.type === 'great'
                    ? 'Explain this move'
                    : 'Why was this move bad?'}
                </button>
              {:else if verified}
                {@const initialReport = verified.analysis_report ?? {}}
                {@const initialChips = buildEvidenceChips(initialReport)}
                {@const initialLine = keyLineFrom(initialReport)}
                <div class="verified-explanation-title">Verified explanation</div>
                <p>{@html renderHighlights(verifiedExplanationText(verified), chatHlCtx)}</p>
                {#if Number(initialReport?.validated_cause?.confidence ?? 1) < .55}
                  <div class="coach-uncertainty">The engine preference is subtle here.</div>
                {/if}
                {#if initialChips.length > 0 || initialLine.length > 0 || initialReport?.best_move}
                  <details class="explanation-debug">
                    <summary>Details</summary>
                    {#if initialChips.length > 0}
                      <div class="coach-evidence-chips" aria-label="Engine evidence">
                        {#each initialChips as chip}<span class="coach-evidence-chip chip-{chip.kind}">{chip.label}</span>{/each}
                      </div>
                    {/if}
                    {#if initialLine.length > 0}
                      <div class="coach-key-line"><span>Key line</span> {formatKeyLine(initialLine, initialReport?.side === 'black')}</div>
                    {/if}
                    {#if initialReport?.best_move}
                      <div class="coach-better"><span>Better</span> {initialReport.best_move}</div>
                    {/if}
                    {#if narrationDebugEnabled && narrationDebugLines(verified.narration).length > 0}
                      <ul class="narration-debug-lines">{#each narrationDebugLines(verified.narration) as line}<li>{line}</li>{/each}</ul>
                    {/if}
                  </details>
                {/if}
              {:else if verifiedLoadingStep === m.stepIndex}
                <p>Checking this move against the engine…</p>
              {:else}
                <p>{verifiedErrorByStep.get(m.stepIndex) ?? 'Loading verified explanation…'}</p>
              {/if}
            </section>

            <!-- Chat thread -->
            <div class="chat-section">
              <div class="follow-up-chat-title">Follow-up chat</div>
              {#if chatMessages.length > 0}
                <!-- svelte-ignore a11y_click_events_have_key_events a11y_no_static_element_interactions -->
                <div class="chat-thread" bind:this={chatThreadEl} on:click={onChipClick}>
                  {#each chatMessages as msg, i}
                    {#if msg.momentLabel && (i === 0 || chatMessages[i - 1].momentKey !== msg.momentKey)}
                      <div class="chat-moment-divider"><span>{msg.momentLabel}</span></div>
                    {/if}
                    {#if msg.role === 'assistant' && msg.variants && msg.variants.length > 1}
                      <div class="chat-ab-row">
                        {#each msg.variants as v}
                          <div class="chat-ab-card" class:chat-ab-error={!!v.error}>
                            <div class="chat-ab-header">
                              <span class="chat-ab-label">{v.label}</span>
                              <span class="chat-ab-meta">
                                {v.latencyMs}ms
                              </span>
                            </div>
                            <p class="chat-bubble-text">{@html renderHighlights(v.answer, chatHlCtx)}</p>
                          </div>
                        {/each}
                      </div>
                    {:else}
                      <div class="chat-bubble chat-bubble-{msg.role}">
                        {#if msg.role === 'assistant'}
                          <div class="chat-coach-header">
                            <span class="chat-coach-avatar">
                              <!-- Bust / torso silhouette (the coach) -->
                              <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true">
                                <circle cx="12" cy="8" r="3.6" fill="currentColor"/>
                                <path d="M4.5 20.5c0-4.1 3.4-6.8 7.5-6.8s7.5 2.7 7.5 6.8z" fill="currentColor"/>
                              </svg>
                            </span>
                            <span class="chat-coach-name">Coach</span>
                          </div>
                          <p class="chat-bubble-text" data-msgidx={i}>{@html renderHighlights(msg.content, chatHlCtx, msg.chipAnchors ? new Set(msg.chipAnchors.map(a => a.token.replace(/[+#]$/, ''))) : null)}</p>
                          {#if typeof msg.confidence === 'number' && msg.confidence < .55}
                            <div class="coach-uncertainty">This looks like a subtle engine preference.</div>
                          {/if}
                          {#if (msg.evidenceChips && msg.evidenceChips.length > 0) || (msg.keyLine && msg.keyLine.length > 0) || msg.turningPoint || msg.bestMove}
                            <details class="explanation-debug">
                              <summary>Details</summary>
                              {#if msg.evidenceChips && msg.evidenceChips.length > 0}
                                <div class="coach-evidence-chips" aria-label="Engine evidence">
                                  {#each msg.evidenceChips as chip}
                                    <span class="coach-evidence-chip chip-{chip.kind}">{chip.label}</span>
                                  {/each}
                                </div>
                              {/if}
                              {#if msg.keyLine && msg.keyLine.length > 0}
                                <div class="coach-key-line">
                                  <span>Key line</span>
                                  {formatKeyLine(msg.keyLine, (msg.analysisReport ?? msg.report)?.side === 'black')}
                                </div>
                              {/if}
                              {#if msg.turningPoint}
                                <div class="coach-key-moment"><span>Key moment</span> {msg.turningPoint}</div>
                              {/if}
                              {#if msg.bestMove}
                                <div class="coach-better"><span>Better</span> {msg.bestMove}</div>
                              {/if}
                              {#if typeof msg.confidence === 'number'}
                                <div class="coach-confidence">{confidenceLabel(msg.confidence)}</div>
                              {/if}
                            </details>
                          {/if}
                          {@const visibleLines = (msg.playableLines ?? []).filter(l => l.kind !== 'described')}
                          {#if visibleLines.length > 0}
                            <div class="line-chips">
                              {#each visibleLines as ln}
                                <button
                                  class="line-chip"
                                  class:line-chip-active={previewLine?.id === ln.id && previewLine?.startFen === ln.startFen}
                                  on:click={() => enterLinePreview(ln)}
                                  title="Watch this line play out on the board"
                                >▶ {ln.label}</button>
                              {/each}
                            </div>
                          {/if}
                          {#if narrationDebugEnabled && narrationDebugLines(msg.narration).length > 0}
                            <details class="narration-debug">
                              <summary>Narration debug</summary>
                              <ul>{#each narrationDebugLines(msg.narration) as line}<li>{line}</li>{/each}</ul>
                            </details>
                          {/if}
                          {#if msg.debug}
                            <details class="coach-debug">
                              <summary>Debug trace</summary>
                              <div class="coach-debug-body">
                                <div class="coach-debug-label">Question</div>
                                <pre>{msg.debug.question}</pre>
                                <div class="coach-debug-label">Interpretation · evidence · gate</div>
                                <pre>{JSON.stringify(msg.debug.interpretation, null, 2)}</pre>
                                <div class="coach-debug-label">Engine facts supplied</div>
                                <pre>{msg.debug.engineFacts}</pre>
                                {#if msg.debug.payload}
                                  <details class="coach-debug-payload">
                                    <summary>Exact model payload</summary>
                                    <pre>{JSON.stringify(msg.debug.payload, null, 2)}</pre>
                                  </details>
                                {/if}
                              </div>
                            </details>
                          {/if}
                        {:else}
                          <p class="chat-bubble-text">{msg.content}</p>
                        {/if}
                      </div>
                    {/if}
                    {#if msg.role === 'assistant' && i === chatMessages.length - 1 && msg.momentKey === curMomentKey && msg.suggestions && msg.suggestions.length > 0 && !chatLoading}
                      <div class="chat-followups">
                        {#each msg.suggestions as s}
                          <button class="chat-followup" on:click={() => sendChatMessage(s)}>
                            <span class="chat-followup-arrow">↳</span>{s}
                          </button>
                        {/each}
                      </div>
                    {/if}
                  {/each}
                  {#if chatLoading}
                    <div class="chat-bubble chat-bubble-assistant">
                      <div class="chat-coach-header">
                        <span class="chat-coach-avatar">
                          <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true">
                            <circle cx="12" cy="8" r="3.6" fill="currentColor"/>
                            <path d="M4.5 20.5c0-4.1 3.4-6.8 7.5-6.8s7.5 2.7 7.5 6.8z" fill="currentColor"/>
                          </svg>
                        </span>
                        <span class="chat-coach-name">Coach</span>
                      </div>
                      <span class="chat-loading-label">{chatLoadingLabel}</span>
                      <span class="chat-typing">···</span>
                    </div>
                  {/if}
                </div>
              {/if}

              <!-- Starter prompts for THIS moment — shown whenever the current
                   moment has no chat yet, so they refresh every time a different
                   key move is opened (even mid-conversation). -->
              {#if verified && !chatLoading && !curMomentHasChat}
                <div class="chat-suggestions">
                  {#each getSuggestedPrompts(m) as s}
                    <button class="chat-sugg" on:click={() => sendChatMessage(s.prompt)}>{s.label}</button>
                  {/each}
                </div>
              {/if}

              <div class="chat-input-row">
                <input
                  class="chat-input"
                  type="text"
                  placeholder="Ask about this position..."
                  bind:value={chatInput}
                  on:keydown={(e) => { if (e.key === 'Enter' && chatInput.trim()) sendChatMessage(chatInput); }}
                  disabled={chatLoading || !verified}
                />
                <button
                  class="chat-send"
                  on:click={() => sendChatMessage(chatInput)}
                  disabled={chatLoading || !verified || !chatInput.trim()}
                >→</button>
              </div>
            </div>

            <!-- Live engine lines while paused at a moment -->
            {#if liveLines.length > 0 || exploreChess !== null}
              <div class="live-panel live-panel-compact">
                {#if exploreChess}
                  <div class="live-explore-header">
                    <span class="live-explore-label">EXPLORING VARIATION</span>
                    <button class="live-exit-btn" on:click={exitExploration}>✕ game line</button>
                  </div>
                  {#if exploreAnnotation}
                    <div class="live-assessment">
                      <div class="live-assessment-row">
                        <span class="live-san">{exploreAnnotation.san}</span>
                        <span class="live-verdict live-vrd-{exploreAnnotation.cls}">{moveVerdict(exploreAnnotation.cls)}</span>
                      </div>
                    </div>
                  {/if}
                {:else}
                  <div class="live-lines-header">
                    <span class="live-lines-label">ENGINE LINES</span>
                    {#if liveAnalysing}<span class="live-thinking-dot"></span>{/if}
                  </div>
                {/if}
                {#each liveLines as line}
                  <button class="live-line" on:click={() => clickLineMove(line.sanMoves[0])}>
                    <span class="live-eval" class:live-eval-pos={line.whitePovScoreCp >= 0} class:live-eval-neg={line.whitePovScoreCp < 0}>{formatLiveEval(line.whitePovScoreCp)}</span>
                    <span class="live-line-moves">{line.sanMoves.join(' ')}</span>
                  </button>
                {/each}
                {#if liveLines.length === 0 && liveAnalysing}
                  <div class="live-calculating">calculating…</div>
                {/if}
              </div>
            {/if}

            <div class="train-spacer"></div>
            <div class="train-nav">
              {#if idx > 0}
                <button class="train-nav-btn icon" on:click={() => jumpToMoment(idx - 1)}>←</button>
              {/if}
              <button class="train-nav-btn primary" on:click={continueFromMoment}>Continue →</button>
            </div>
          {/if}

        {:else if moments.length === 0}
          <h2 class="train-title" style="color:#44cc44">Clean game!</h2>
          <p class="train-sub">No significant mistakes detected.</p>
          <div class="train-spacer"></div>
          <div class="train-nav">
            <button class="train-nav-btn primary" on:click={goBackToGameList}>← Try another</button>
          </div>

        {:else}
          <!-- Watching: board is playing, no moment active -->
          <div class="watching-state">
            <div class="watching-dot" class:dot-playing={isPlaying}></div>
            <p class="watching-label">{isPlaying ? 'Watching…' : 'Paused'}</p>
          </div>
          <p class="watching-hint">The board will pause on key moments</p>

          <!-- Live engine analysis panel -->
          {#if liveSf !== null || liveLines.length > 0 || exploreChess !== null}
            <div class="live-panel">
              {#if exploreChess}
                <div class="live-explore-header">
                  <span class="live-explore-label">EXPLORING VARIATION</span>
                  <button class="live-exit-btn" on:click={exitExploration}>✕ game line</button>
                </div>
                {#if exploreAnnotation}
                  <div class="live-assessment">
                    <div class="live-assessment-row">
                      <span class="live-san">{exploreAnnotation.san}</span>
                      <span class="live-verdict live-vrd-{exploreAnnotation.cls}">{moveVerdict(exploreAnnotation.cls)}</span>
                    </div>
                  </div>
                {/if}
              {:else if playbackIdx > 0 && fullHistory.length > 0}
                {@const stepI = playbackIdx - 1}
                {@const step = fullHistory[stepI]}
                {@const cls = moveClassByStep.get(stepI) ?? ''}
                {@const bestMove = liveBestByFen.get(step.fen) || preMovesBestSan[stepI] || ''}
                {@const keyM = momentByStepIdx.get(stepI) ?? null}
                {#if cls}
                  <div class="live-assessment">
                    <div class="live-assessment-row">
                      <span class="live-san">{step.san}</span>
                      <span class="live-verdict live-vrd-{cls}">{moveVerdict(cls)}</span>
                    </div>
                    {#if bestMove && bestMove !== step.san && cls !== 'best' && cls !== 'book'}
                      <div class="live-best-move">
                        <span class="live-best-label">best was</span>
                        <span class="live-best-san">{bestMove}</span>
                      </div>
                    {/if}
                  </div>
                {/if}
              {/if}
              <div class="live-lines-header">
                <span class="live-lines-label">TOP ENGINE LINES</span>
                {#if liveAnalysing}<span class="live-thinking-dot"></span>{/if}
              </div>
              {#if liveLines.length > 0}
                {#each liveLines as line}
                  <button class="live-line" on:click={() => clickLineMove(line.sanMoves[0])}>
                    <span class="live-eval" class:live-eval-pos={line.whitePovScoreCp >= 0} class:live-eval-neg={line.whitePovScoreCp < 0}>{formatLiveEval(line.whitePovScoreCp)}</span>
                    <span class="live-line-moves">{line.sanMoves.join(' ')}</span>
                  </button>
                {/each}
              {:else if liveAnalysing}
                <div class="live-calculating">calculating…</div>
              {/if}
            </div>
          {/if}
        {/if}
        </div><!-- panel-content -->

        <!-- Playback controls -->
        <div class="panel-controls">
          <button class="play-btn" class:is-playing={isPlaying}
            on:click={togglePlayPause}
            title={isPlaying ? 'Pause (Space)' : 'Play (Space)'}>
            {#if isPlaying}⏸{:else}▶{/if}
          </button>
          <button class="step-btn" on:click={stepBackward} title="Step back (←)" disabled={playbackIdx === 0}>‹</button>
          <button class="step-btn" on:click={stepForward}  title="Step forward (→)" disabled={gameEnded && playbackIdx >= fullHistory.length}>›</button>
          <div class="speed-btns">
            <button class="speed-btn" class:active={playSpeed === 'slow'}   on:click={() => setSpeed('slow')}>0.5×</button>
            <button class="speed-btn" class:active={playSpeed === 'normal'} on:click={() => setSpeed('normal')}>1×</button>
            <button class="speed-btn" class:active={playSpeed === 'fast'}   on:click={() => setSpeed('fast')}>2×</button>
          </div>
          <span class="move-counter">
            {#if currentMoveDisplay > 0}{currentMoveDisplay} / {totalMovesDisplay}{:else}—{/if}
          </span>
        </div>

        <!-- User nameplate -->
        {#if selectedGame}
          {@const bottomName   = boardOrientation === 'white' ? selectedGame.white : selectedGame.black}
          {@const bottomColor  = boardOrientation === 'white' ? 'white' : 'black'}
          {@const bottomRating = boardOrientation === 'white' ? selectedGame.whiteRating : selectedGame.blackRating}
          <div class="panel-player">
            <span class="pp-dot pp-dot-{bottomColor}"></span>
            <span class="pp-name">{bottomName}</span>
            {#if bottomRating}<span class="pp-rating">({bottomRating})</span>{/if}
            <span class="pp-you">You</span>
          </div>
        {/if}
      </div>

    </div>
  {/if}

</div>

<style>
  .page-root {
    max-width: 1000px; margin: 0 auto; padding: 40px 24px 80px;
  }
  .page-root.page-train {
    max-width: none; padding: 0; background: #0a0a09;
    min-height: 100vh; display: flex; align-items: center; justify-content: center;
  }

  /* ── Header ── */
  .header { margin-bottom: 36px; }
  .eyebrow {
    display: flex; align-items: center; gap: 6px;
    font-size: 0.7rem; font-weight: 800; letter-spacing: 1.5px;
    color: #44cc44; text-transform: uppercase; margin-bottom: 12px;
  }
  .title { font-size: 2.6rem; font-weight: 900; letter-spacing: -1.5px; line-height: 1.1; color: #fff; margin: 0 0 12px; }
  .subtitle { font-size: 1rem; color: #666; margin: 0; }

  /* ── Input card ── */
  .input-card {
    background: #111; border: 1px solid #1e1e1c; border-radius: 14px;
    padding: 24px; display: flex; flex-direction: column; gap: 16px;
  }
  .platform-tabs { display: flex; border: 1px solid #2a2a28; border-radius: 6px; overflow: hidden; align-self: flex-start; }
  .platform-tab { padding: 7px 18px; background: transparent; border: none; color: #555; font-size: 0.82rem; font-weight: 700; cursor: pointer; transition: background 0.15s, color 0.15s; }
  .platform-tab.active { background: #1e1e1c; color: #ccc; }
  .platform-tab:hover:not(.active) { color: #888; }
  .username-input { width: 100%; background: #0a0a09; border: 1px solid #2a2a28; border-radius: 8px; padding: 10px 14px; color: #fff; font-size: 0.9rem; outline: none; transition: border-color 0.15s; box-sizing: border-box; }
  .username-input:focus { border-color: #44cc44; }
  .username-input::placeholder { color: #3a3a38; }
  .error-msg { margin: 0; font-size: 0.875rem; color: #e05252; }
  .analyse-btn { display: flex; align-items: center; justify-content: center; gap: 8px; padding: 12px 20px; background: #44cc44; border: none; border-radius: 8px; color: #0a0a09; font-size: 0.95rem; font-weight: 700; cursor: pointer; transition: background 0.15s, transform 0.1s; }
  .analyse-btn:hover:not(:disabled) { background: #33bb33; transform: translateY(-1px); }
  .analyse-btn:disabled { opacity: 0.4; cursor: not-allowed; }
  .pgn-input {
    width: 100%; background: #0a0a09; border: 1px solid #2a2a28;
    border-radius: 8px; padding: 12px 14px; color: #fff;
    font-size: 0.82rem; font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    line-height: 1.5; outline: none; resize: vertical;
    box-sizing: border-box; min-height: 160px;
    transition: border-color 0.15s;
  }
  .pgn-input:focus { border-color: #44cc44; }
  .pgn-input::placeholder { color: #3a3a38; }
  .entry-toggle {
    background: none; border: none; padding: 4px 0;
    color: #555; font-size: 0.82rem; cursor: pointer;
    text-decoration: underline; text-decoration-style: dotted;
    text-decoration-color: rgba(255,255,255,0.18);
    align-self: center;
    transition: color 0.15s;
  }
  .entry-toggle:hover { color: #aaa; }

  /* ── Progress ── */
  .progress-card { background: #111; border: 1px solid #1e1e1c; border-radius: 14px; padding: 28px 24px; display: flex; flex-direction: column; gap: 12px; }
  .progress-header { display: flex; justify-content: space-between; align-items: baseline; }
  .progress-label { font-size: 0.9rem; color: #ccc; font-weight: 600; }
  .progress-pct { font-size: 0.8rem; color: #666; font-weight: 700; }
  .progress-track { height: 6px; background: #1e1e1c; border-radius: 3px; overflow: hidden; }
  .progress-fill { height: 100%; background: #44cc44; border-radius: 3px; transition: width 0.3s ease; }
  .progress-sub { margin: 0; font-size: 0.78rem; color: #444; }
  .fetch-pulse { width: 45%; animation: fetch-anim 1.4s ease-in-out infinite; }
  @keyframes fetch-anim { 0%,100% { opacity: 0.6; width: 35%; } 50% { opacity: 1; width: 55%; } }
  @keyframes spin { to { transform: rotate(360deg); } }

  /* ── Game list ── */
  .gamelist-header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 16px; }
  .gamelist-back { background: none; border: none; color: #555; font-size: 0.82rem; font-weight: 700; cursor: pointer; padding: 0; transition: color 0.15s; }
  .gamelist-back:hover { color: #ccc; }
  .gamelist-meta { font-size: 0.78rem; color: #444; }
  .username-switch {
    background: none; border: none; padding: 0;
    color: inherit; font: inherit; cursor: pointer;
    text-decoration: underline; text-decoration-style: dotted;
    text-decoration-color: rgba(255,255,255,0.18);
    transition: color 0.15s, text-decoration-color 0.15s;
  }
  .username-switch:hover { color: #44cc44; text-decoration-color: #44cc44; }

  .mode-selector { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-bottom: 18px; }
  .mode-btn { display: flex; flex-direction: column; align-items: center; gap: 5px; padding: 18px 12px; background: #0d0d0d; border: 1.5px solid #1e1e1c; border-radius: 12px; cursor: pointer; transition: border-color 0.15s, background 0.12s, box-shadow 0.15s; text-align: center; }
  .mode-btn:hover { border-color: #333; background: #121210; }
  .mode-icon { display: flex; align-items: center; justify-content: center; height: 36px; }
  .mode-label { font-size: 0.88rem; font-weight: 700; color: #bbb; letter-spacing: 0.02em; }
  .mode-desc { font-size: 0.71rem; color: #444; }
  /* Roast (funny) active — orange/flame */
  .mode-btn:first-child.mode-active { border-color: #ff6a00; background: #150e05; box-shadow: 0 0 14px rgba(255,106,0,0.15); }
  .mode-btn:first-child.mode-active .mode-label { color: #ff9d00; }
  .mode-btn:first-child.mode-active .mode-desc { color: #7a4a10; }
  /* Analysis (educational) active — cyan */
  .mode-btn:last-child.mode-active { border-color: #44eeff; background: #04151a; box-shadow: 0 0 14px rgba(68,238,255,0.12); }
  .mode-btn:last-child.mode-active .mode-label { color: #44eeff; }
  .mode-btn:last-child.mode-active .mode-desc { color: #1a6a7a; }

  .game-list-wrap { display: flex; flex-direction: column; gap: 6px; }
  .game-list-item { display: grid; grid-template-columns: 28px 1fr auto auto auto 20px; align-items: center; gap: 12px; padding: 14px 16px; background: #111; border: 1px solid #1e1e1c; border-radius: 10px; cursor: pointer; text-align: left; transition: border-color 0.15s, background 0.12s; }
  .game-list-item:hover { border-color: #333; background: #141412; }
  .game-list-item.already-analyzed { background: #0e120e; }
  .game-list-item.already-analyzed:hover { background: #11170f; }
  .analyzed-slot { display: inline-flex; min-width: 0; }
  .analyzed-badge {
    font-size: 0.7rem; font-weight: 700; letter-spacing: 0.02em;
    color: #4ade80;
    background: rgba(74,222,128,0.08); border: 1px solid rgba(74,222,128,0.28);
    padding: 3px 8px; border-radius: 999px;
    white-space: nowrap;
  }
  .result-badge { font-size: 0.72rem; font-weight: 900; text-align: center; border-radius: 4px; min-width: 18px; }
  .badge-win  { color: #44cc44; }
  .badge-loss { color: #e05252; }
  .badge-draw { color: #555; }
  .game-vs { font-size: 0.9rem; color: #ccc; }
  .game-vs strong { color: #fff; font-weight: 700; }
  .game-opp-rating { font-size: 0.78rem; color: #888; margin-left: 2px; }
  .game-tc { font-size: 0.78rem; color: #555; font-weight: 600; display: inline-flex; align-items: center; gap: 4px; }
  .tc-icon { width: 16px; height: 16px; flex-shrink: 0; }
  .tc-bullet { height: 20px; }
  .game-date { font-size: 0.78rem; color: #444; }
  .game-arrow { color: #333; font-size: 0.8rem; transition: color 0.15s; }
  .game-list-item:hover .game-arrow { color: #888; }

  /* ── 3-column layout ── */
  .train-layout { display: grid; grid-template-columns: 240px auto 460px; gap: 0; background: #1a1816; border-radius: 4px; overflow: hidden; }

  /* Sidebar */
  .train-sidebar { background: #0d0d0c; border-right: 1px solid #1e1e1c; display: flex; flex-direction: column; overflow-y: auto; height: 85vh; }
  .train-sidebar-header { padding: 14px 16px 12px; border-bottom: 1px solid #181816; display: flex; flex-direction: column; gap: 4px; flex-shrink: 0; }
  .train-back { background: none; border: none; color: #555; font-size: 0.75rem; font-weight: 700; cursor: pointer; padding: 0; text-align: left; transition: color 0.15s; margin-bottom: 6px; }
  .train-back:hover { color: #ccc; }
  .train-sidebar-title { margin: 0; font-size: 0.88rem; font-weight: 800; color: #ccc; }
  .train-sidebar-progress { margin: 0; font-size: 0.68rem; font-weight: 700; color: #555; text-transform: uppercase; letter-spacing: 0.5px; }
  .train-item { display: flex; align-items: center; gap: 10px; padding: 10px 14px; background: transparent; border: none; border-bottom: 1px solid #0f0f0e; cursor: pointer; text-align: left; transition: background 0.12s; }
  .train-item:hover { background: #141412; }
  .train-item.active { background: rgba(68,204,68,0.06); border-left: 2px solid #44cc44; }
  .train-item.skeleton { cursor: default; opacity: 0.35; pointer-events: none; }
  /* Skeleton placeholder dot — only used in loading state */
  .train-dot { width: 8px; height: 8px; border-radius: 50%; flex-shrink: 0; background: #2a2a28; border: 1.5px solid #3a3a38; }

  /* Annotation badges — replace dot in live items */
  .move-annot {
    display: flex; align-items: center; justify-content: center;
    min-width: 26px; height: 18px; border-radius: 4px; flex-shrink: 0;
    font-size: 0.65rem; font-weight: 900; letter-spacing: -0.3px; font-family: monospace;
  }
  .annot-blunder    { background: rgba(224,82,82,0.18);   color: #e05252; }
  .annot-mistake    { background: rgba(232,113,26,0.18);   color: #e8711a; }
  .annot-inaccuracy { background: rgba(230,200,60,0.12);  color: #e6c83c; }
  .annot-good       { background: rgba(68,204,68,0.18);   color: #44cc44; }
  .annot-brilliant  { background: rgba(201,122,248,0.18); color: #c97af8; }
  .annot-great      { background: rgba(77,159,255,0.18);  color: #4d9fff; }
  .annot-best       { background: rgba(102,204,136,0.18); color: #66cc88; }
  .annot-miss       { background: rgba(255,165,0,0.15);   color: #ffa500; }
  .annot-opp-mistake { background: rgba(232,113,26,0.18); color: #e8711a; }
  .annot-opening    { background: rgba(102,136,170,0.14); color: #6688aa; }
  .train-item-label { display: flex; flex-direction: column; gap: 1px; min-width: 0; }
  .train-item-move  { font-size: 0.92rem; font-weight: 800; color: #fff; font-family: monospace; }
  .train-item-sub   { font-size: 0.68rem; color: #555; }
  .skeleton-line { display: block; height: 8px; background: #1e1e1c; border-radius: 4px; }
  .w60 { width: 60%; margin-bottom: 4px; }
  .w40 { width: 40%; }
  .train-new-game { margin-top: auto; padding: 12px 14px; background: transparent; border: none; border-top: 1px solid #1e1e1c; color: #444; font-size: 0.75rem; font-weight: 600; cursor: pointer; text-align: left; transition: color 0.15s; }
  .train-new-game:hover { color: #aaa; }

  /* Full move list */
  .movelist { overflow-y: auto; flex: 1; padding: 4px 0; }
  .movelist-row { display: grid; grid-template-columns: 28px 1fr 1fr; align-items: center; padding: 1px 6px; }
  .movelist-num { font-size: 0.65rem; color: #3a3a38; font-family: monospace; text-align: right; padding-right: 4px; user-select: none; }
  .movelist-move {
    display: flex; align-items: center; gap: 3px;
    background: transparent; border: none; padding: 3px 6px;
    font-size: 0.82rem; font-weight: 600; color: #888; font-family: monospace;
    cursor: pointer; border-radius: 4px; text-align: left;
    transition: background 0.1s, color 0.1s; white-space: nowrap;
  }
  .movelist-move:hover { background: #1a1a18; color: #ccc; }
  .movelist-move.ml-current { background: rgba(68,204,68,0.1); color: #fff; }
  .ml-sym {
    display: inline-flex; align-items: center; justify-content: center;
    min-width: 20px; height: 16px; border-radius: 3px; flex-shrink: 0;
    font-size: 0.62rem; font-weight: 900; font-family: monospace;
  }

  /* Move text color for flagged moves — ml-current always wins via specificity */
  .movelist-move.ml-blunder    { color: #e05252; }
  .movelist-move.ml-mistake    { color: #e8711a; }
  .movelist-move.ml-inaccuracy { color: #e6c83c; }
  .movelist-move.ml-good       { color: #44cc44; }
  .movelist-move.ml-brilliant  { color: #c97af8; }
  .movelist-move.ml-great      { color: #4d9fff; }
  .movelist-move.ml-best       { color: #66cc88; }
  .movelist-move.ml-miss       { color: #ffa500; }
  .movelist-move.ml-opp        { color: #e8711a; }
  .movelist-move.ml-current    { background: rgba(68,204,68,0.1); color: #fff !important; }

  /* Center board + controls */
  .train-board-col { background: #0a0a09; width: 85vh; height: 85vh; display: flex; flex-direction: column; }
  .board-row { flex: 1; display: flex; flex-direction: row; overflow: hidden; min-height: 0; gap: 5px; }
  .eval-bar {
    width: 28px; flex-shrink: 0; display: flex; flex-direction: column;
    background: #0d0d0b; border-radius: 3px; overflow: hidden;
  }
  .eval-bar-body { flex: 1; display: flex; flex-direction: column; position: relative; overflow: hidden; }
  .eval-bar-seg { transition: flex 0.6s ease; }
  .eval-seg-white { background: #d8d0c4; }
  .eval-seg-black { background: #1e1c1a; }
  .eval-bar-label {
    position: absolute; bottom: 4px; left: 0; right: 0;
    text-align: center;
    font-size: 0.58rem; font-weight: 800; font-family: monospace;
    letter-spacing: -0.5px; user-select: none; pointer-events: none;
  }
  .train-board-wrap { flex: 1; overflow: hidden; position: relative; }
  .board { width: 100%; height: 100%; }

  /* Board annotation overlay */
  .board-annot-overlay { position: absolute; inset: 0; pointer-events: none; z-index: 10; }
  .board-annot-wrap { position: absolute; transform: translate(-50%, -50%); }
  .board-annot {
    display: flex; align-items: center; justify-content: center;
    width: 26px; height: 26px; border-radius: 50%;
    font-size: 0.68rem; font-weight: 900; font-family: monospace;
    box-shadow: 0 2px 8px rgba(0,0,0,0.8);
    border: 1.5px solid rgba(0,0,0,0.5);
  }

  /* Per-move board badges (show on every move during playback) */
  .board-badge {
    display: flex; align-items: center; justify-content: center;
    border-radius: 50%; font-weight: 900;
    font-family: 'Courier New', Courier, monospace;
    letter-spacing: -0.5px;
    width: 22px; height: 22px; font-size: 0.6rem;
    box-shadow: 0 2px 8px rgba(0,0,0,0.85);
    border: 1.5px solid rgba(0,0,0,0.3);
  }
  /* Significant moments — larger */
  .badge-blunder, .badge-mistake, .badge-inaccuracy,
  .badge-great, .badge-brilliant, .badge-miss {
    width: 26px; height: 26px; font-size: 0.68rem;
  }
  /* Neon colors + glow per type */
  .badge-brilliant  {
    background: #0d2a2d; color: #1ee6f0; border-color: #1ee6f0;
    text-shadow: 0 0 6px #1ee6f0, 0 0 12px #1ee6f0;
    box-shadow: 0 0 8px rgba(30,230,240,0.6), inset 0 0 4px rgba(30,230,240,0.15);
  }
  .badge-great {
    background: #0d1a2d; color: #4d9fff; border-color: #4d9fff;
    text-shadow: 0 0 6px #4d9fff, 0 0 12px #4d9fff;
    box-shadow: 0 0 8px rgba(77,159,255,0.6), inset 0 0 4px rgba(77,159,255,0.15);
  }
  .badge-miss {
    background: #200808; color: #ff6666; border-color: #ff6666;
    text-shadow: 0 0 6px #ff6666, 0 0 10px #ff6666;
    box-shadow: 0 0 8px rgba(255,100,100,0.55), inset 0 0 4px rgba(255,100,100,0.1);
    font-size: 0.8rem; font-weight: 900;
  }
  .badge-best {
    background: #0a2014; color: #2ecc71; border-color: #2ecc71;
    text-shadow: 0 0 6px #2ecc71, 0 0 10px #2ecc71;
    box-shadow: 0 0 8px rgba(46,204,113,0.55), inset 0 0 4px rgba(46,204,113,0.1);
    font-size: 0.72rem;
  }
  /* Emoji badges — neon glow via drop-shadow filter on the badge itself */
  .badge-excellent {
    background: #0c1f10; color: #44dd66; border-color: #44dd66;
    box-shadow: 0 0 8px rgba(68,221,102,0.5), inset 0 0 3px rgba(68,221,102,0.1);
    text-shadow: 0 0 5px #44dd66;
  }
  .badge-good {
    background: #0e1c10; color: #5aaa5a; border-color: #5aaa5a;
    text-shadow: 0 0 4px #5aaa5a;
    box-shadow: 0 0 5px rgba(90,170,90,0.35);
    font-size: 0.65rem;
  }
  .badge-inaccuracy {
    background: #1e1800; color: #e6c83c; border-color: #e6c83c;
    text-shadow: 0 0 5px #e6c83c;
    box-shadow: 0 0 7px rgba(230,200,60,0.5), inset 0 0 3px rgba(230,200,60,0.1);
  }
  .badge-mistake {
    background: #1e0e00; color: #e8711a; border-color: #e8711a;
    text-shadow: 0 0 5px #e8711a;
    box-shadow: 0 0 7px rgba(230,124,42,0.5), inset 0 0 3px rgba(230,124,42,0.1);
  }
  .badge-blunder {
    background: #1e0000; color: #ff4444; border-color: #ff4444;
    text-shadow: 0 0 6px #ff4444, 0 0 12px #ff4444;
    box-shadow: 0 0 10px rgba(255,68,68,0.65), inset 0 0 4px rgba(255,68,68,0.15);
  }
  .badge-book {
    background: #1a1008; border-color: #8a6030;
    box-shadow: 0 0 7px rgba(180,120,50,0.5), inset 0 0 3px rgba(180,120,50,0.1);
    filter: drop-shadow(0 0 5px rgba(200,140,60,0.75));
    font-size: 0.75rem; letter-spacing: 0;
  }
  /* Auto-fade during playback: start fading after 0.9s */
  @keyframes badge-fade { from { opacity: 1; } to { opacity: 0; } }
  .badge-autofade { animation: badge-fade 0.35s 0.9s forwards; }

  /* Square last-move highlight — matches badge color for every classification */
  .move-cls-brilliant  :global(square.last-move) { background: rgba( 30,230,240, 0.55) !important; }
  .move-cls-great      :global(square.last-move) { background: rgba( 77,159,255, 0.55) !important; }
  .move-cls-best       :global(square.last-move) { background: rgba( 46,204, 84, 0.45) !important; }
  .move-cls-excellent  :global(square.last-move) { background: rgba( 68,204, 68, 0.4)  !important; }
  .move-cls-good       :global(square.last-move) { background: rgba(125,168,125, 0.4)  !important; }
  .move-cls-inaccuracy :global(square.last-move) { background: rgba(230,200, 60, 0.5)  !important; }
  .move-cls-mistake    :global(square.last-move) { background: rgba(230,124, 42, 0.5)  !important; }
  .move-cls-blunder    :global(square.last-move) { background: rgba(224, 82, 82, 0.55) !important; }
  .move-cls-miss       :global(square.last-move) { background: rgba(255,165,  0, 0.5)  !important; }
  .move-cls-book       :global(square.last-move) { background: rgba(140,100, 55, 0.45) !important; }

  /* Right panel */
  .train-info {
    background: #0d0d0c; border-left: 1px solid #1e1e1c;
    display: flex; flex-direction: column;
    height: 85vh; overflow: hidden;
  }
  .panel-player {
    display: flex; align-items: center; gap: 8px;
    padding: 7px 16px; flex-shrink: 0;
    border-bottom: 1px solid #141412;
  }
  .panel-player:last-child { border-bottom: none; border-top: 1px solid #141412; }
  .pp-dot { width: 13px; height: 13px; border-radius: 50%; flex-shrink: 0; }
  .pp-dot-white { background: #e8e8e6; border: 1px solid #555; }
  .pp-dot-black { background: #1a1a18; border: 1px solid #555; }
  .pp-name { font-size: 0.85rem; color: #c8c8c5; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .pp-rating { font-size: 0.78rem; color: #666; font-weight: 500; flex-shrink: 0; }
  .pp-you { font-size: 0.72rem; color: #555; margin-left: 2px; flex-shrink: 0; }
  .panel-content {
    flex: 1; overflow-y: auto; padding: 16px 18px;
    display: flex; flex-direction: column; gap: 12px;
  }
  .panel-controls {
    flex-shrink: 0;
    display: flex; align-items: center; gap: 10px;
    padding: 10px 16px;
    background: #0d0d0b; border-top: 1px solid #1a1a18;
  }
  .play-btn {
    width: 36px; height: 36px; border-radius: 50%;
    background: rgba(255,255,255,0.06); border: 1px solid #2a2a28;
    color: #aaa; font-size: 0.9rem; cursor: pointer; flex-shrink: 0;
    display: flex; align-items: center; justify-content: center;
    transition: background 0.15s, color 0.15s;
  }
  .play-btn:hover { background: rgba(255,255,255,0.12); color: #fff; }
  .play-btn.is-playing { color: #44cc44; border-color: rgba(68,204,68,0.4); }
  .step-btn {
    background: transparent; border: none; color: #555; font-size: 1.4rem;
    cursor: pointer; padding: 0 3px; line-height: 1; transition: color 0.15s;
  }
  .step-btn:hover:not(:disabled) { color: #aaa; }
  .step-btn:disabled { opacity: 0.25; cursor: default; }
  .speed-btns { display: flex; gap: 3px; margin-left: 4px; }
  .speed-btn {
    background: transparent; border: 1px solid #222; border-radius: 4px;
    padding: 3px 9px; font-size: 0.72rem; font-weight: 700; color: #3a3a38;
    cursor: pointer; transition: all 0.15s;
  }
  .speed-btn.active { background: rgba(255,255,255,0.07); color: #888; border-color: #3a3a38; }
  .speed-btn:hover:not(.active) { color: #555; border-color: #333; }
  .move-counter { margin-left: auto; font-size: 0.72rem; color: #444; font-family: monospace; font-weight: 700; }
  .train-eyebrow { font-size: 0.65rem; font-weight: 800; letter-spacing: 1.5px; color: #444; text-transform: uppercase; margin: 0; }
  .train-title { margin: 0; font-size: 1.3rem; font-weight: 900; color: #fff; line-height: 1.2; }
  .train-sub { margin: 0; font-size: 0.85rem; color: #555; font-style: italic; line-height: 1.5; }
  .train-spacer { flex: 1; }
  .train-nav { display: flex; gap: 8px; flex-wrap: wrap; align-items: center; }
  .train-nav-btn { padding: 7px 16px; background: rgba(255,255,255,0.04); border: 1px solid #2a2a28; border-radius: 7px; color: #aaa; font-size: 0.82rem; font-weight: 700; cursor: pointer; transition: background 0.15s, color 0.15s; }
  .train-nav-btn:hover { background: rgba(255,255,255,0.09); color: #fff; }
  .train-nav-btn.primary { background: rgba(68,204,68,0.12); border-color: rgba(68,204,68,0.3); color: #44cc44; }
  .train-nav-btn.primary:hover { background: rgba(68,204,68,0.22); }
  .train-nav-btn.icon { padding: 7px 12px; }
  .expl-move-badge { display: flex; align-items: baseline; gap: 10px; flex-wrap: wrap; }
  .expl-badge-played { font-size: 1.3rem; font-weight: 900; color: #fff; font-family: monospace; }
  .report-type-badge { display: inline-flex; align-items: center; gap: 4px; font-size: 0.6rem; font-weight: 800; letter-spacing: 1px; text-transform: uppercase; border-radius: 4px; padding: 3px 7px; align-self: center; }
  .badge-symbol { font-family: monospace; letter-spacing: -0.5px; font-size: 0.72rem; }
  .type-blunder    { background: rgba(224,82,82,0.15);  color: #e05252; }
  .type-mistake    { background: rgba(232,113,26,0.15);  color: #e8711a; }
  .type-inaccuracy { background: rgba(230,200,60,0.12); color: #e6c83c; }
  .type-good       { background: rgba(68,204,68,0.15);  color: #44cc44; }
  .type-best       { background: rgba(102,204,136,0.15); color: #66cc88; }
  .type-brilliant  { background: rgba(201,122,248,0.15); color: #c97af8; }
  .type-great      { background: rgba(77,159,255,0.15);  color: #4d9fff; }
  .type-miss       { background: rgba(255,165,0,0.12);   color: #ffa500; }
  .type-opening    { background: rgba(102,136,170,0.15); color: #6688aa; }

  @keyframes slide-in {
    from { opacity: 0; transform: translateY(8px); }
    to   { opacity: 1; transform: none; }
  }
  .report-commentary {
    margin: 16px 0 0; font-size: 1.05rem; color: #e8e8e6;
    line-height: 1.6; font-weight: 400;
    animation: slide-in 0.3s ease forwards;
  }
  .confidence-row {
    margin: 10px 0 0; display: flex; align-items: center; gap: 8px;
    font-size: 0.78rem;
  }
  .confidence-pill {
    display: inline-block; padding: 2px 8px; border-radius: 999px;
    font-weight: 600; letter-spacing: 0.02em; text-transform: uppercase;
    font-size: 0.7rem;
  }
  .conf-high { background: rgba(68, 204, 68, 0.18); color: #6fd16f; border: 1px solid rgba(68, 204, 68, 0.35); }
  .conf-med  { background: rgba(230, 180, 60, 0.18); color: #e6b43c; border: 1px solid rgba(230, 180, 60, 0.35); }
  .conf-low  { background: rgba(220, 80, 80, 0.18); color: #e07a7a; border: 1px solid rgba(220, 80, 80, 0.35); }
  .confidence-reason {
    color: #999; font-style: italic; font-size: 0.78rem;
  }
  :global(.hl-sq) {
    display: inline-block;
    font-family: monospace; font-size: 0.85em; font-weight: 700;
    padding: 1px 5px; border-radius: 4px;
    background: #b58863; color: #fff;
    vertical-align: baseline; letter-spacing: 0.02em;
  }
  :global(.hl-move) {
    display: inline-block;
    font-family: monospace; font-size: 0.85em; font-weight: 700;
    padding: 1px 5px; border-radius: 4px;
    background: #3a7d44; color: #fff;
    vertical-align: baseline; letter-spacing: 0.02em;
  }
  /* Side-coloured chips: YOUR pieces/moves green, the OPPONENT's red. */
  :global(.hl-mine), :global(.hl-theirs) {
    display: inline-block;
    font-family: monospace; font-size: 0.85em; font-weight: 700;
    padding: 1px 5px; border-radius: 4px; color: #fff;
    vertical-align: baseline; letter-spacing: 0.02em;
  }
  :global(.hl-mine)   { background: #3a7d44; }
  :global(.hl-theirs) { background: #b0413a; }
  /* Chips are CLICK-only: a move plays out, a square snaps to its move or threat. */
  :global([data-hlsq]), :global([data-hlmove]) { transition: filter 0.1s; cursor: pointer; }
  :global([data-hlsq]:hover), :global([data-hlmove]:hover) { filter: brightness(1.2); }

  .debug-base-comment {
    margin: 6px 0 0; font-size: 0.72rem; color: #555;
    font-family: monospace; font-style: italic;
  }
  /* Verdict */
  .verdict-card {
    padding: 16px 18px; background: #0f0f0e; border: 1px solid #2a2a28;
    border-radius: 10px; animation: slide-in 0.4s ease forwards;
  }
  .verdict-label { display: block; font-size: 0.6rem; font-weight: 800; letter-spacing: 1.5px; text-transform: uppercase; color: #444; margin-bottom: 8px; }
  .verdict-text { margin: 0; font-size: 1rem; font-style: italic; color: #bbb; line-height: 1.55; }
  .verdict-opening { margin: 0; font-size: 0.8rem; color: #444; line-height: 1.55; font-style: italic; }

  /* Watching state */
  .watching-state { display: flex; align-items: center; gap: 10px; }
  .watching-dot { width: 8px; height: 8px; border-radius: 50%; background: #2a2a28; border: 1.5px solid #3a3a38; transition: background 0.3s, border-color 0.3s; }
  .watching-dot.dot-playing { background: #44cc44; border-color: #44cc44; animation: pulse-dot 1.2s ease-in-out infinite; }
  @keyframes pulse-dot { 0%,100% { opacity: 1; } 50% { opacity: 0.5; } }
  .watching-label { font-size: 0.8rem; color: #555; font-weight: 600; }
  .watching-hint { margin: 0; font-size: 0.75rem; color: #333; font-style: italic; }
  .report-game-summary { margin: 0; font-size: 0.8rem; color: #3a3a38; line-height: 1.55; font-style: italic; border-top: 1px solid #1a1a18; padding-top: 12px; }

  /* Loading / error */
  .report-generating { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 14px; flex: 1; }
  .report-spinner { display: inline-block; width: 22px; height: 22px; border: 2px solid rgba(68,204,68,0.2); border-top-color: #44cc44; border-radius: 50%; animation: spin 0.7s linear infinite; }
  .generating-label { margin: 0; font-size: 0.85rem; color: #444; }
  .report-error-msg { margin: 0; font-size: 0.88rem; color: #e05252; line-height: 1.5; }

  /* ── Variation line in move list ── */
  .var-line {
    grid-column: 1 / -1;
    padding: 2px 6px 3px 34px;
    font-size: 0.72rem; font-family: monospace; font-style: italic;
    color: #555; line-height: 1.5; flex-wrap: wrap;
    border-left: 2px solid #2a2a28; margin: 0 6px 2px;
  }
  .var-bracket { color: #2a2a28; }
  .var-sep, .var-dots { color: #333; }
  .var-move {
    color: #777; background: none; border: none; padding: 0; margin: 0;
    font: inherit; cursor: pointer; display: inline;
  }
  .var-move:hover { color: #bbb; }
  .var-move-brilliant  { color: #1ee6f0; }
  .var-move-great      { color: #4d9fff; }
  .var-move-best       { color: #2ecc71; }
  .var-move-excellent  { color: #44dd66; }
  .var-move-good       { color: #5aaa5a; }
  .var-move-inaccuracy { color: #e6c83c; }
  .var-move-mistake    { color: #e8711a; }
  .var-move-blunder    { color: #ff4444; }

  /* ── Live analysis panel ── */
  .live-panel {
    margin-top: 8px;
    background: #0f0f0e;
    border: 1px solid #1e1e1c;
    border-radius: 8px;
    padding: 12px 14px;
    display: flex; flex-direction: column; gap: 8px;
    animation: slide-in 0.25s ease forwards;
  }
  .live-panel-compact { margin-top: 0; }

  .live-assessment {
    display: flex; flex-direction: column; gap: 4px;
    padding-bottom: 8px; border-bottom: 1px solid #1a1a18;
  }
  .live-assessment-row { display: flex; align-items: baseline; gap: 7px; flex-wrap: wrap; }
  .live-san {
    font-size: 1rem; font-weight: 900; color: #fff; font-family: monospace;
  }
  .live-verdict {
    font-size: 0.72rem; font-weight: 700; font-style: italic; color: #555;
  }
  .live-best-move { display: flex; align-items: baseline; gap: 5px; }
  .live-best-label { font-size: 0.68rem; color: #3a3a38; font-style: italic; }
  .live-best-san { font-size: 0.8rem; font-weight: 800; color: #2ecc71; font-family: monospace; }
  .live-vrd-brilliant  { color: #1ee6f0; }
  .live-vrd-great      { color: #4d9fff; }
  .live-vrd-best       { color: #2ecc71; }
  .live-vrd-excellent  { color: #44dd66; }
  .live-vrd-good       { color: #5aaa5a; }
  .live-vrd-inaccuracy { color: #e6c83c; }
  .live-vrd-mistake    { color: #e8711a; }
  .live-vrd-blunder    { color: #ff4444; }
  .live-vrd-miss       { color: #ffa500; }
  .live-vrd-book       { color: #8a6030; }

  .live-lines-header {
    display: flex; align-items: center; justify-content: space-between;
  }
  .live-lines-label {
    font-size: 0.58rem; font-weight: 800; letter-spacing: 1.2px;
    text-transform: uppercase; color: #3a3a38;
  }
  .live-thinking-dot {
    width: 6px; height: 6px; border-radius: 50%;
    background: #44cc44;
    animation: pulse-dot 0.9s ease-in-out infinite;
  }

  .live-explore-header {
    display: flex; align-items: center; justify-content: space-between;
    padding-bottom: 8px; border-bottom: 1px solid #1a1a18;
  }
  .live-explore-label {
    font-size: 0.58rem; font-weight: 800; letter-spacing: 1.2px;
    text-transform: uppercase; color: #4d9fff;
  }
  .live-exit-btn {
    background: transparent; border: 1px solid #2a2a28; border-radius: 4px;
    color: #555; font-size: 0.62rem; font-weight: 700; padding: 2px 7px;
    cursor: pointer; transition: color 0.15s, border-color 0.15s;
  }
  .live-exit-btn:hover { color: #ccc; border-color: #555; }

  .live-line {
    display: flex; align-items: baseline; gap: 8px;
    font-family: monospace; font-size: 0.75rem; line-height: 1.4;
    background: transparent; border: none; width: 100%; text-align: left;
    cursor: pointer; border-radius: 4px; padding: 3px 4px; margin: 0 -4px;
    transition: background 0.12s;
  }
  .live-line:hover { background: rgba(255,255,255,0.05); }
  .live-eval {
    flex-shrink: 0; font-weight: 800; font-size: 0.7rem;
    min-width: 38px; text-align: right;
  }
  .live-eval-pos { color: #d8d0c4; }
  .live-eval-neg { color: #888; }
  .live-line-moves { color: #666; font-size: 0.72rem; line-height: 1.4; }

  .live-calculating {
    font-size: 0.72rem; color: #333; font-style: italic; font-family: monospace;
  }

  /* ── Responsive ── */
  @media (max-width: 800px) {
    .train-layout { grid-template-columns: 1fr; border-radius: 0; }
    .train-sidebar { border-right: none; border-bottom: 1px solid #1e1e1c; height: auto; max-height: 200px; }
    .train-board-col { width: 100vw; height: auto; }
    .train-board-wrap { width: 100vw; height: 100vw; flex: none; }
    .train-info { border-left: none; border-top: 1px solid #1e1e1c; height: auto; }
    .title { font-size: 1.9rem; }
  }

  /* ── Report Card ─────────────────────────────────────────────────────────── */
  .rc-card {
    background: #111;
    border: 1px solid #1e1e1c;
    border-radius: 16px;
    padding: 24px 20px 20px;
    display: flex;
    flex-direction: column;
    gap: 0;
    max-width: 480px;
    margin: 0 auto;
    width: 100%;
  }

  /* Header */
  .rc-header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 18px; }
  .rc-eyebrow { font-size: 0.65rem; font-weight: 800; letter-spacing: 1.5px; color: #555; text-transform: uppercase; }
  .rc-tc { display: flex; align-items: center; gap: 5px; font-size: 0.75rem; font-weight: 700; color: #666; }

  /* Player names */
  .rc-players { display: flex; align-items: center; justify-content: space-between; margin-bottom: 14px; gap: 8px; }
  .rc-player-left  { display: flex; align-items: center; gap: 8px; flex: 1; min-width: 0; }
  .rc-player-right { display: flex; align-items: center; gap: 8px; flex: 1; min-width: 0; justify-content: flex-end; }
  .rc-pawn { display: flex; align-items: center; justify-content: center; width: 40px; height: 40px; border-radius: 10px; flex-shrink: 0; }
  .rc-pawn-user { background: #e8e6e0; color: #1a1a18; }
  .rc-pawn-opp  { background: #2a2a28; color: #e8e6e0; }
  .rc-name { font-size: 0.8rem; font-weight: 700; color: #ccc; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }

  /* Accuracy */
  .rc-accuracy-row {
    display: flex; align-items: baseline; justify-content: space-between;
    padding: 8px 0 14px; border-bottom: 1px solid #1e1e1c;
  }
  .rc-acc-num { font-size: 2.2rem; font-weight: 900; letter-spacing: -1px; line-height: 1; }
  .rc-acc-pct { font-size: 1.05rem; font-weight: 700; opacity: 0.65; margin-left: 1px; }
  .rc-acc-label { font-size: 0.7rem; font-weight: 700; color: #555; text-transform: uppercase; letter-spacing: 1px; }
  .rc-acc-user { color: #e8e6e0; }
  .rc-acc-opp  { color: #888; }

  /* Move type rows: [user count] [icon] [opp count] — no label */
  .rc-row { border-bottom: 1px solid #161616; }
  .rc-row:last-of-type { border-bottom: none; }
  .rc-row-move {
    display: grid;
    grid-template-columns: 1fr 44px 1fr;
    align-items: center;
    padding: 7px 0;
  }
  .rc-row-move .rc-count:first-child { text-align: right; padding-right: 14px; }
  .rc-row-move .rc-count:last-child  { text-align: left;  padding-left: 14px;  }

  /* Phase rows: [face] [label] [spacer] [face] */
  .rc-row-phase {
    display: grid;
    grid-template-columns: 44px 1fr 44px 44px;
    align-items: center;
    padding: 6px 0;
  }
  .rc-row-label { font-size: 0.78rem; font-weight: 600; color: #666; text-align: center; }
  .rc-count { font-size: 1.1rem; font-weight: 800; }
  .rc-zero  { color: #2e2e2c; }
  .rc-phase-spacer { display: block; width: 44px; }

  /* Icon circles */
  .rc-type-icon {
    display: flex; align-items: center; justify-content: center;
    width: 34px; height: 34px; border-radius: 50%; margin: 0 auto;
    font-size: 0.7rem; font-weight: 900; line-height: 1; text-align: center;
  }

  /* Icon circle colors (background + foreground for the circle badge only) */
  .rc-icon-brilliant { background: #1a3d4a; color: #4ecdc4; }
  .rc-icon-great     { background: #1e2d4a; color: #6699ff; }
  .rc-icon-best      { background: #1a3a22; color: #44cc44; }
  .rc-icon-inaccuracy{ background: #3a3020; color: #e6c83c; }
  .rc-icon-mistake   { background: #3a2c18; color: #e8711a; }
  .rc-icon-miss      { background: #3a1e1e; color: #e05252; }
  .rc-icon-blunder   { background: #3a1010; color: #cc2222; }

  /* Count number colors — text only, no background */
  .rc-cnt-brilliant { color: #4ecdc4; }
  .rc-cnt-great     { color: #6699ff; }
  .rc-cnt-best      { color: #44cc44; }
  .rc-cnt-inaccuracy{ color: #e6c83c; }
  .rc-cnt-mistake   { color: #e8711a; }
  .rc-cnt-miss      { color: #e05252; }
  .rc-cnt-blunder   { color: #cc2222; }

  /* Phase face icons */
  .rc-phase-face { display: flex; align-items: center; justify-content: center; width: 44px; height: 36px; font-size: 24px; line-height: 1; }
  .rc-face-spinner { width: 16px; height: 16px; border: 2.5px solid #2b2b27; border-top-color: #8a8a82; border-radius: 50%; animation: deep-spin 0.9s linear infinite; }
  .rc-phase-good { color: #44cc44; }
  .rc-phase-ok   { color: #ffcc44; }
  .rc-phase-poor { color: #e05252; }

  /* AI summary section */
  .rc-summary {
    min-height: 44px;
    padding: 14px 0 12px;
    border-bottom: 1px solid #1e1e1c;
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  .rc-opening-label {
    margin: 0;
    font-size: 0.6rem;
    font-weight: 800;
    letter-spacing: 1.5px;
    color: #444;
    text-transform: uppercase;
  }
  .rc-phase-block { margin-bottom: 10px; }
  .rc-phase-block:last-child { margin-bottom: 0; }
  .rc-phase-label {
    display: block;
    font-size: 0.65rem;
    font-weight: 700;
    letter-spacing: 0.08em;
    color: #555;
    text-transform: uppercase;
    margin-bottom: 3px;
  }
  .rc-narrative {
    margin: 0;
    font-size: 0.88rem;
    color: #c8c5be;
    line-height: 1.7;
  }
  .rc-verdict {
    margin: 0;
    font-size: 0.88rem;
    font-weight: 700;
    color: #e8e6e0;
    line-height: 1.5;
    padding-top: 4px;
    border-top: 1px solid #1e1e1c;
  }
  .rc-summary-loading {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 4px 0;
  }
  .rc-summary-spinner {
    display: inline-block;
    width: 14px; height: 14px;
    border: 1.5px solid rgba(68,204,68,0.2);
    border-top-color: #44cc44;
    border-radius: 50%;
    animation: spin 0.7s linear infinite;
    flex-shrink: 0;
  }
  .rc-summary-hint { font-size: 0.75rem; color: #444; font-style: italic; }
  .rc-summary-error { font-size: 0.75rem; color: #cc4444; margin: 0; }

  .rc-divider { height: 1px; background: #1e1e1c; margin: 8px 0; }

  .rc-cta {
    margin-top: 20px;
    width: 100%;
    padding: 16px;
    background: #44cc44;
    color: #0a0a09;
    font-size: 0.95rem;
    font-weight: 800;
    letter-spacing: 0.5px;
    border: none;
    border-radius: 10px;
    cursor: pointer;
    transition: background 0.15s;
  }
  .rc-cta:hover { background: #55dd55; }

  /* Chat */
  .verified-explanation { margin-top: 14px; }
  .verified-explanation-title, .follow-up-chat-title { color: #8b8b84; font-size: 11px; font-weight: 800; letter-spacing: .08em; text-transform: uppercase; }
  .verified-explanation p { margin: 8px 0 0; line-height: 1.55; background: #141412; border: 1px solid #23231f; border-radius: 14px 14px 14px 4px; padding: 10px 14px; font-size: 0.9rem; }
  .deep-verify-chip { display: flex; align-items: center; gap: 8px; padding: 8px 12px; border-bottom: 1px solid #252520; color: #9a9a90; font-size: 0.72rem; }
  .rc-verifying { display: flex; align-items: center; justify-content: center; gap: 8px; color: #8a8a82; font-size: 12px; margin: 10px 0 2px; }
  .deep-verify-spinner { width: 10px; height: 10px; border: 2px solid #3a3a34; border-top-color: #9fcba9; border-radius: 50%; animation: deep-spin 0.9s linear infinite; }
  @keyframes deep-spin { to { transform: rotate(360deg); } }
  .train-blunders-row { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; padding: 8px 12px; border-bottom: 1px solid #252520; }
  .train-blunders-btn { background: #1a1a18; border: 1px solid #2b2b27; color: #d8d8d4; border-radius: 999px; padding: 5px 12px; font-size: 0.75rem; font-weight: 600; cursor: pointer; transition: background .15s ease; }
  .train-blunders-btn:hover:not(:disabled) { background: #22221f; }
  .train-blunders-btn:disabled { opacity: .6; cursor: default; }
  .train-blunders-done { color: #9fcba9; font-size: 0.72rem; }
  .train-blunders-error { color: #c1ad7b; font-size: 0.72rem; }
  .train-blunders-link { color: #d8d8d4; font-size: 0.75rem; font-weight: 700; text-decoration: none; }
  .train-blunders-link:hover { text-decoration: underline; }
  .explain-request-btn { background: #1a1a18; border: 1px solid #2b2b27; color: #d8d8d4; border-radius: 999px; padding: 8px 16px; font-size: 0.85rem; cursor: pointer; transition: background .15s ease, border-color .15s ease; }
  .explain-request-btn:hover { background: #22221f; border-color: #3a3a34; }
  .explanation-debug { margin-top: 8px; font-size: 0.72rem; color: #8a8a82; }
  .explanation-debug summary { cursor: pointer; color: #6e6e66; letter-spacing: .04em; text-transform: uppercase; font-weight: 700; font-size: 0.62rem; }
  .narration-debug-lines { margin: 5px 0 0; padding-left: 14px; line-height: 1.5; }
  .narration-debug-lines li { list-style: square; }
  .chat-section { margin-top: 14px; padding-top: 14px; border-top: 1px solid #252520; display: flex; flex-direction: column; gap: 12px; }
  .chat-thread { display: flex; flex-direction: column; gap: 12px; }
  /* Separator marking where the transcript moves to a different key moment, so a
     continuous review-long chat stays readable. */
  .chat-moment-divider { display: flex; align-items: center; gap: 8px; margin: 4px 0 0; color: #6a7d4d; font-size: 0.66rem; letter-spacing: 0.6px; text-transform: uppercase; }
  .chat-moment-divider::before, .chat-moment-divider::after { content: ''; flex: 1; height: 1px; background: #2a3d15; }
  .chat-moment-divider span { white-space: nowrap; }
  /* Grok-style suggested follow-up questions under the latest coach reply. */
  .chat-followups { display: flex; flex-direction: column; align-items: flex-start; gap: 2px; margin-top: 4px; }
  .chat-followup { display: flex; align-items: baseline; gap: 8px; width: 100%; text-align: left; background: none; border: none; padding: 7px 4px; color: #9fb37e; font: inherit; font-size: 0.85rem; cursor: pointer; border-top: 1px solid #20300f; transition: color 0.12s; }
  .chat-followup:hover { color: #d4e6b0; }
  .chat-followup-arrow { color: #5a6d3d; flex: none; }

  .coach-evidence-chips { display: flex; flex-wrap: wrap; gap: 5px; margin-top: 9px; }
  .coach-evidence-chip { border: 1px solid #354127; background: #182012; color: #b8c99a; border-radius: 999px; padding: 3px 8px; font-size: 0.7rem; line-height: 1.25; }
  .coach-evidence-chip.chip-verdict { border-color: #65402b; background: #271912; color: #efb58d; }
  .coach-evidence-chip.chip-eval { color: #d7d4cd; background: #1c1c1a; border-color: #393936; font-variant-numeric: tabular-nums; }
  .coach-evidence-chip.chip-confidence { color: #9eb48a; }
  .coach-evidence-chip.chip-knowledge { border-color: #2c4a5c; background: #101d26; color: #8fc3e0; }
  /* Dev-only narration/cost debug (VITE_COACH_DEBUG_NARRATION) */
  .narration-debug { margin-top: 8px; font-size: 0.68rem; color: #7d8a72; }
  .narration-debug summary { cursor: pointer; color: #6a7860; letter-spacing: .04em; text-transform: uppercase; font-weight: 700; font-size: 0.62rem; }
  .narration-debug ul { margin: 5px 0 0; padding-left: 14px; line-height: 1.5; }
  .narration-debug li { list-style: square; }
  .coach-key-line, .coach-key-moment, .coach-better { margin-top: 8px; padding: 8px 10px; border-left: 2px solid #4d672e; background: #11150e; color: #d8decf; font-size: 0.78rem; line-height: 1.5; }
  .coach-key-line span, .coach-key-moment span, .coach-better span { color: #819565; font-size: 0.65rem; font-weight: 800; letter-spacing: .06em; text-transform: uppercase; margin-right: 6px; }
  .coach-confidence { margin-top: 7px; color: #93a77c; font-size: 0.7rem; }
  .coach-confidence small { display: block; margin-top: 2px; color: #a89e7e; font-size: 0.72rem; }
  .coach-confidence.low-confidence, .coach-uncertainty { color: #c1ad7b; }
  .coach-uncertainty { margin-top: 7px; font-size: 0.75rem; font-style: italic; }
  .chat-loading-label { color: #727d61; font-size: 0.76rem; margin-right: 6px; }

  /* "Watch this line" chips under a coach reply */
  .line-chips { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 8px; }
  .line-chip { background: rgba(120,170,90,0.12); border: 1px solid #3a5220; color: #b6d68a; font: inherit; font-size: 0.78rem; padding: 3px 9px; border-radius: 999px; cursor: pointer; transition: background 0.12s, border-color 0.12s; white-space: nowrap; }
  .line-chip:hover { background: rgba(120,170,90,0.22); border-color: #5a7d30; }
  .line-chip-active { background: #4a6d22; border-color: #7aa840; color: #eaf6d4; }

  /* Developer evidence panel for coach debugging. Native <details> keeps a long
     facts payload out of the way until explicitly opened. */
  .coach-debug { margin-top: 8px; width: 100%; border: 1px solid #2c3523; border-radius: 8px; background: #0e110c; color: #869474; overflow: hidden; }
  .coach-debug > summary, .coach-debug-payload > summary { cursor: pointer; user-select: none; list-style-position: inside; padding: 7px 9px; font-size: 0.7rem; font-weight: 700; letter-spacing: 0.45px; text-transform: uppercase; color: #8fa676; }
  .coach-debug[open] > summary { border-bottom: 1px solid #25301d; }
  .coach-debug-body { display: flex; flex-direction: column; gap: 5px; padding: 8px; max-height: 420px; overflow: auto; }
  .coach-debug-label { margin-top: 4px; color: #a8bc8c; font-size: 0.65rem; font-weight: 800; letter-spacing: 0.35px; text-transform: uppercase; }
  .coach-debug pre { margin: 0; padding: 7px; border-radius: 5px; background: #080a07; color: #aeb7a3; font: 0.68rem/1.45 ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace; white-space: pre-wrap; overflow-wrap: anywhere; }
  .coach-debug-payload { border-top: 1px solid #20281a; margin-top: 4px; }

  /* Board overlay control bar shown while watching a line */
  /* Reserved, fixed-height row under the board — present whether or not a preview is
     active, so the board above it never resizes. */
  .line-preview-slot { flex: none; height: 48px; display: flex; align-items: center; }
  .line-preview-bar { flex: 1; display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 7px 10px; background: rgba(12,20,6,0.92); border: 1px solid #3a5220; border-radius: 7px; }
  .line-preview-caption { color: #d4e6b0; font-size: 0.82rem; font-weight: 600; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .line-preview-controls { display: flex; gap: 5px; flex: none; }
  .lp-btn { width: 30px; height: 30px; display: flex; align-items: center; justify-content: center; background: rgba(120,170,90,0.14); border: 1px solid #3a5220; color: #c7e29a; border-radius: 6px; cursor: pointer; font-size: 0.9rem; transition: background 0.12s; }
  .lp-btn:hover:not(:disabled) { background: rgba(120,170,90,0.28); }
  .lp-btn:disabled { opacity: 0.35; cursor: default; }
  .lp-btn-exit { color: #e0a0a0; border-color: #5a2828; background: rgba(170,90,90,0.12); }
  .lp-btn-exit:hover { background: rgba(170,90,90,0.24); }
  /* Bubbles now stretch to 92% (was 88%) and have a touch more padding so
     text doesn't wrap every 4-5 words in the wider 460px right column. */
  .chat-bubble { max-width: 92%; display: flex; flex-direction: column; }
  .chat-bubble-user { align-self: flex-end; }
  .chat-bubble-assistant { align-self: flex-start; }
  .chat-bubble-user { scroll-margin-top: 10px; }
  .chat-bubble-user .chat-bubble-text { background: #1c2a10; color: #c8d8a0; border-radius: 14px 14px 4px 14px; padding: 9px 14px; margin: 0; font-size: 0.9rem; line-height: 1.5; }
  .chat-bubble-assistant .chat-bubble-text { background: #141412; color: #e8e8e6; border-radius: 14px 14px 14px 4px; padding: 9px 14px; margin: 0; font-size: 0.9rem; line-height: 1.5; }

  /* Coach persona header — sits above each assistant bubble. Knight icon
     + name "Coach". Subtle, doesn't compete with the message itself. */
  .chat-coach-header {
    display: flex; align-items: center; gap: 6px;
    margin: 0 0 4px 2px;
  }
  .chat-coach-avatar {
    width: 20px; height: 20px; border-radius: 50%;
    display: inline-flex; align-items: center; justify-content: center;
    background: linear-gradient(135deg, #2a3d15, #1c2a10);
    border: 1px solid #3a4d20;
    color: #c8d8a0;
    flex-shrink: 0;
  }
  .chat-coach-name {
    font-size: 0.72rem; font-weight: 800; color: #c8d8a0;
    letter-spacing: 0.4px; text-transform: uppercase;
  }
  .chat-suggestions { display: flex; flex-direction: column; gap: 8px; }
  .chat-sugg { font-size: 0.82rem; color: #555; background: transparent; border: 1px solid #222; border-radius: 7px; padding: 8px 12px; cursor: pointer; transition: color 0.15s, border-color 0.15s; text-align: left; width: 100%; }
  .chat-sugg:hover { color: #999; border-color: #333; }
  .chat-typing { font-size: 1.1rem; color: #444; letter-spacing: 2px; animation: chat-blink 1.2s ease-in-out infinite; display: block; margin: 2px 0; }

  .chat-ab-row { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; align-self: stretch; }
  .chat-ab-card { background: #141412; border: 1px solid #2a2a26; border-radius: 14px 14px 14px 4px; padding: 9px 13px; display: flex; flex-direction: column; gap: 4px; }
  .chat-ab-card.chat-ab-error { border-color: #4a2020; background: #1a1010; }
  .chat-ab-header { display: flex; justify-content: space-between; align-items: baseline; gap: 8px; }
  .chat-ab-label { font-size: 0.72rem; font-weight: 700; color: #c8d8a0; letter-spacing: 0.6px; text-transform: uppercase; }
  .chat-ab-meta { font-size: 0.65rem; color: #6a7d4d; letter-spacing: 0.4px; }
  .chat-ab-card .chat-bubble-text { background: none; padding: 0; margin: 0; font-size: 1.0rem; line-height: 1.55; color: #e8e8e6; }
  @media (max-width: 800px) {
    .chat-ab-row { grid-template-columns: 1fr; }
  }
  @keyframes chat-blink { 0%, 100% { opacity: 0.2; } 50% { opacity: 1; } }
  .chat-input-row {
    display: flex; gap: 8px;
    position: sticky; bottom: -16px; /* pulls into panel-content's bottom padding */
    background: #0d0d0c;
    padding: 10px 0 16px;
    z-index: 3;
    margin-top: 4px;
    border-top: 1px solid #1a1a18;
  }
  .chat-input { flex: 1; background: #111; border: 1px solid #222; border-radius: 8px; color: #ccc; font-size: 0.88rem; padding: 10px 14px; outline: none; transition: border-color 0.15s; }
  .chat-input:focus { border-color: #333; }
  .chat-input:disabled { opacity: 0.5; }
  .chat-send { background: #1a1a18; border: 1px solid #2a2a28; border-radius: 8px; color: #888; font-size: 0.9rem; padding: 10px 14px; cursor: pointer; transition: color 0.15s, border-color 0.15s; }
  .chat-send:hover:not(:disabled) { color: #c8f04a; border-color: #3a4a20; }
  .chat-send:disabled { opacity: 0.35; cursor: default; }
</style>
