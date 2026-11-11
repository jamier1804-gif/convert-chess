<script lang="ts">
  // One graded game, on an analysis board the way Chess.com shows one: the board with the players, their clocks and
  // the evaluation bar; beside it a live engine (three lines, any move of which can be played out on the board), our
  // comment on every move with the better one and a retry, the moves with their marks and the time each took, and the
  // report card in a tab of its own. The board can be moved freely to try other ideas. Used by Game review and by
  // Guess the Elo, so both look the same.
  import { onDestroy, onMount } from 'svelte';
  import { countStep } from '$lib/funnelCount';
  import { Chess } from 'chess.js';
  import { Chessground } from 'chessground';
  import type { Api } from 'chessground/api';
  import type { Key } from 'chessground/types';
  import type { DrawShape } from 'chessground/draw';
  import Board from '$lib/components/Board.svelte';
  import MiniBoard from '$lib/components/MiniBoard.svelte';
  import '$lib/chessground.base.css';
  import '$lib/chessground.cburnett.css';
  import '$lib/chessground.custom.css';
  import '$lib/styles/board-theme.css';
  import MoveIcon from './MoveIcon.svelte';
  import ShellIcon from '$lib/components/redesign/ShellIcon.svelte';
  import Flag from './Flag.svelte';
  import { pieceSet, boardTheme } from '$lib/stores/progress';
  import { CLASS_META, boardBadge } from '$lib/review/classMeta';
  import { CLASSES } from '$lib/review/insights';
  import { accuracy, counts, keyMoments, winPercent } from '$lib/review/grade';
  import { missedPointer } from '$lib/review/missed';
  import { baseSeconds, clocksOf, pgnHeader } from '$lib/review/skills';
  import { openingFullName } from '$lib/review/openings';
  import { lineMoves, moveNumber, moveTimes, scoreWords, type LineMove } from '$lib/review/lines';
  import { createStockfishClient, type StockfishClient, type StockfishLine } from '$lib/engine/stockfishClient';
  import type { ReviewResult } from '$lib/review/analyze';
  import type { MoveClass, ReviewedMove } from '$lib/review/types';

  export interface Player { name: string; rating?: number | null; flag?: string | null }

  let { result, white, black, me = null, pgn = '' }: {
    result: ReviewResult;
    white: Player;
    black: Player;
    /** The side that is the viewer, for "You" and the board's orientation; null when watching someone else's game. */
    me?: 'w' | 'b' | null;
    /** The game's PGN, for the clocks, the time each move took and the opening's name. */
    pgn?: string;
  } = $props();

  const SIDES = ['w', 'b'] as const;
  const moves = $derived(result.moves);
  const bottom = $derived<'w' | 'b'>(me ?? 'w');
  let tab = $state<'analysis' | 'report'>('analysis');
  let cur = $state(0);
  /** Showing the better move on the board, or letting the player try the move again. */
  let showing = $state(false);
  let retry = $state<null | 'trying' | 'right' | 'wrong'>(null);
  /** A line being explored off the game: from the game position after `base` plies, the moves tried, and how far along. */
  let variation = $state<{ base: number; moves: LineMove[]; at: number } | null>(null);

  const move = $derived(cur > 0 ? moves[cur - 1] : null);
  const gameFen = (ply: number) => (ply === 0 ? result.startFen : moves[ply - 1].fen);
  const fenBefore = $derived(cur <= 1 ? result.startFen : moves[cur - 2].fen);
  const flawed = (m: ReviewedMove | null) => !!m && !!m.bestUci && ['inaccuracy', 'mistake', 'blunder', 'missedwin'].includes(m.cls);
  function fenAfterBest(): string {
    const chess = new Chess(fenBefore);
    const u = move!.bestUci!;
    chess.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });
    return chess.fen();
  }
  /** The position on the board. */
  const viewFen = $derived(variation ? (variation.at ? variation.moves[variation.at - 1].fen : gameFen(variation.base)) : retry === 'right' ? fenAfterBest() : gameFen(cur));
  const missed = $derived(move && me && move.color === me && ['mistake', 'blunder', 'missedwin'].includes(move.cls) ? missedPointer(fenBefore, move.bestUci, move.phase) : null);

  const acc = $derived({ w: accuracy(moves, 'w'), b: accuracy(moves, 'b') });
  const tally = $derived({ w: counts(moves, 'w'), b: counts(moves, 'b') });
  const moments = $derived(me ? keyMoments(moves, me) : [...keyMoments(moves, 'w', 2), ...keyMoments(moves, 'b', 2)].sort((a, b) => a.ply - b.ply));
  const clocks = $derived(pgn ? clocksOf(pgn, moves.length) : null);
  const times = $derived(pgn ? moveTimes(pgn, clocks) : null);
  const startSeconds = $derived(pgn ? baseSeconds(pgnHeader(pgn, 'TimeControl')) : null);
  const maxTime = $derived(times ? Math.max(1, ...times) : 1);
  const opening = $derived(pgn ? openingFullName(pgn) : null);
  const nameOf = (side: 'w' | 'b') => (me === side ? 'You' : (side === 'w' ? white : black).name);
  const player = (side: 'w' | 'b') => (side === 'w' ? white : black);
  /** A side's clock at the game position shown: after its last move so far. */
  function clockAt(side: 'w' | 'b'): string | null {
    if (!clocks) return null;
    let i = (variation ? variation.base : cur) - 1;
    while (i >= 0 && moves[i].color !== side) i--;
    // Before a side's first move its clock shows the starting time.
    const s = Math.max(0, i < 0 ? startSeconds ?? 0 : clocks[i]);
    if (i < 0 && !startSeconds) return null;
    return s >= 3600 ? `${Math.floor(s / 3600)}:${String(Math.floor((s % 3600) / 60)).padStart(2, '0')}:${String(Math.floor(s % 60)).padStart(2, '0')}`
      : `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}${s < 20 ? `.${Math.floor((s % 1) * 10)}` : ''}`;
  }

  const pairs = $derived.by(() => {
    const out: Array<{ n: number; w?: ReviewedMove; b?: ReviewedMove }> = [];
    for (const m of moves) {
      const n = Math.ceil(m.ply / 2);
      out[n - 1] ??= { n };
      out[n - 1][m.color] = m;
    }
    return out.filter(Boolean);
  });
  /** Marks shown in the move list, as on Chess.com: only the moves worth a second look. */
  const GLYPH: Partial<Record<MoveClass, string>> = { brilliant: '!!', inaccuracy: '?!', mistake: '?', blunder: '??' };
  const marked = (c: MoveClass) => c === 'brilliant' || c === 'inaccuracy' || c === 'mistake' || c === 'blunder' || c === 'missedwin';

  /** The coach's line on a move, in Chess.com's words: "Re8 is best", "Qxb2 is a blunder". */
  function headline(m: ReviewedMove): string {
    const label = CLASS_META[m.cls].label.toLowerCase();
    if (m.cls === 'best') return `${m.san} is best`;
    if (m.cls === 'book') return `${m.san} is a book move`;
    if (m.cls === 'missedwin') return `${m.san} misses a win`;
    return `${m.san} is ${/^[aeiou]/.test(label) ? 'an' : 'a'} ${label}`;
  }
  function detail(m: ReviewedMove): string {
    const blurb = CLASS_META[m.cls].blurb;
    const text = blurb.charAt(0).toUpperCase() + blurb.slice(1) + '.';
    return flawed(m) && m.bestSan ? `${text} The best move was ${m.bestSan}.` : text;
  }

  // ── The live engine ──
  let engine = $state.raw<StockfishClient | null>(null);
  let engineOn = $state(true);
  let live = $state<{ fen: string; lines: StockfishLine[]; depth: number } | null>(null);
  let searchToken = 0;
  // On a computer the review fills the window from where it starts to the bottom, with no page scroll: the space is
  // measured, and the board and the panel are sized from it.
  let reviewEl = $state<HTMLElement | null>(null);
  let avail = $state(0);
  /** The board's side: as big as the height allows (less the two player rows) and the width beside the panel allows. */
  let boardPx = $state(0);
  /** Phones: the board's side, as wide as the screen unless that would push its bottom under the toolbar. */
  let phoneBoard = $state(0);
  let rowEl = $state<HTMLElement | null>(null);
  let toolEl = $state<HTMLElement | null>(null);
  function measure() {
    if (!reviewEl) return;
    if (window.innerWidth <= 640) {
      const top = (rowEl?.getBoundingClientRect().top ?? 0) + window.scrollY;
      const tool = toolEl?.getBoundingClientRect().height ?? 72;
      phoneBoard = Math.max(220, Math.floor(Math.min(window.innerWidth, window.innerHeight - top - tool - 4)));
      return;
    }
    phoneBoard = 0;
    const top = reviewEl.getBoundingClientRect().top + window.scrollY;
    avail = Math.max(420, Math.floor(window.innerHeight - top - 12));
    const panel = Math.min(440, Math.max(340, window.innerWidth * 0.3));
    boardPx = Math.max(280, Math.floor(Math.min(avail - 94, reviewEl.clientWidth - panel - 18 - 36)));
  }
  onMount(() => {
    measure();
    const again = () => measure();
    window.addEventListener('resize', again);
    const late = setTimeout(measure, 300);
    const watch = new ResizeObserver(again);
    if (reviewEl) watch.observe(reviewEl);
    onDestroy(() => { window.removeEventListener('resize', again); clearTimeout(late); watch.disconnect(); });
    // On a phone the review has its own toolbar at the bottom, in place of the app's tabs (see AppShell).
    document.body.classList.add('game-reviewing');
    countStep('game_review_opened');
    const client = createStockfishClient({ nnue: true });
    client.init().then(() => { engine = client; }).catch(() => client.destroy());
  });
  /** Search the position in passes that get deeper, each one replacing the lines shown, until the position changes. */
  async function analyse(fen: string, token: number) {
    if (!engine) return;
    if (new Chess(fen).isGameOver()) { live = { fen, lines: [], depth: 0 }; return; }
    // Quick lines at once, then ever deeper ones while the position stays on screen, like Chess.com's engine.
    for (const ms of [250, 1200, 4000, 10000, 20000]) {
      try {
        const lines = await engine.analyze(fen, { movetimeMs: ms, multipv: 3 });
        if (token !== searchToken) return;
        live = { fen, lines, depth: Math.max(0, ...lines.map((l) => l.depth ?? 0)) };
      } catch { return; }
    }
  }
  $effect(() => {
    const fen = viewFen;
    const token = ++searchToken;
    if (!engine || !engineOn || tab !== 'analysis') return;
    engine.stop();
    void analyse(fen, token);
  });
  onDestroy(() => { searchToken++; engine?.destroy(); cg?.destroy(); if (typeof document !== 'undefined') document.body.classList.remove('game-reviewing'); });
  const liveHere = $derived(live && live.fen === viewFen ? live : null);
  const shownLines = $derived(liveHere ? liveHere.lines.map((l) => ({ line: l, moves: lineMoves(viewFen, l.pv ?? [l.uci]) })) : []);
  /** The evaluation on the bar: the engine's when it has the position, otherwise the game's graded score. */
  const barScore = $derived.by(() => {
    const top = liveHere?.lines[0];
    if (top && (top.cp !== null || top.mate !== null)) return { cp: top.mate ? (top.mate > 0 ? 10000 : -10000) : top.cp!, mate: top.mate };
    if (variation) return null;
    return cur === 0 ? { cp: result.startCp, mate: null } : { cp: moves[cur - 1].cp, mate: moves[cur - 1].mate };
  });
  const whitePct = $derived(barScore ? winPercent(barScore.cp) : 50);

  // ── The board ──
  let boardEl = $state<HTMLDivElement | null>(null);
  let cg = $state.raw<Api | null>(null);
  $effect(() => {
    if (!boardEl || cg) return;
    cg = Chessground(boardEl, {
      fen: result.startFen,
      orientation: bottom === 'w' ? 'white' : 'black',
      animation: { enabled: true, duration: 180 },
      coordinates: true,
      highlight: { lastMove: true, check: true },
      movable: { free: false, showDests: true },
      draggable: { enabled: true },
    });
  });
  function dests(fen: string): Map<Key, Key[]> {
    const chess = new Chess(fen);
    const out = new Map<Key, Key[]>();
    for (const m of chess.moves({ verbose: true })) out.set(m.from as Key, [...(out.get(m.from as Key) ?? []), m.to as Key]);
    return out;
  }
  // Keep the board on the position shown: its last move, the badge on a game move, the better move when asked for.
  $effect(() => {
    if (!cg) return;
    const fen = retry === 'trying' ? fenBefore : viewFen;
    const turn = fen.split(' ')[1] === 'w' ? 'white' : 'black';
    const shapes: DrawShape[] = [];
    let last: [Key, Key] | undefined;
    if (variation) {
      const vm = variation.at ? variation.moves[variation.at - 1] : null;
      if (vm) last = [vm.uci.slice(0, 2) as Key, vm.uci.slice(2, 4) as Key];
      else if (variation.base) last = [moves[variation.base - 1].uci.slice(0, 2) as Key, moves[variation.base - 1].uci.slice(2, 4) as Key];
    } else if (move && retry !== 'trying') {
      last = [move.uci.slice(0, 2) as Key, move.uci.slice(2, 4) as Key];
      if (retry !== 'right') shapes.push({ orig: move.uci.slice(2, 4) as Key, customSvg: { html: boardBadge(move.cls) } });
      if (flawed(move) && showing) shapes.push({ orig: move.bestUci!.slice(0, 2) as Key, dest: move.bestUci!.slice(2, 4) as Key, brush: 'green' });
    }
    cg.set({
      fen, turnColor: turn, lastMove: last,
      movable: { color: turn, dests: dests(fen), events: { after: (from, to) => played(fen, from, to) } },
      drawable: { autoShapes: shapes },
    });
  });

  /** A move made on the board: the retry's answer, the game's next move, or the start (or next step) of a line to explore. */
  function played(fen: string, from: string, to: string) {
    const chess = new Chess(fen);
    let m;
    try { m = chess.move({ from, to, promotion: 'q' }); } catch { return; }
    const uci = m.from + m.to + (m.promotion ?? '');
    if (retry === 'trying') { retry = uci === move?.bestUci ? 'right' : 'wrong'; return; }
    retry = null; showing = false;
    if (!variation && cur < moves.length && moves[cur].uci === uci) { cur++; return; }
    const lm: LineMove = { uci, san: m.san, fen: chess.fen(), color: m.color, ply: 0 };
    if (!variation) { variation = { base: cur, moves: [{ ...lm, ply: cur + 1 }], at: 1 }; return; }
    if (variation.moves[variation.at]?.uci === uci) { variation = { ...variation, at: variation.at + 1 }; return; }
    const kept = variation.moves.slice(0, variation.at);
    variation = { base: variation.base, moves: [...kept, { ...lm, ply: variation.base + kept.length + 1 }], at: kept.length + 1 };
  }

  /** Play an engine line out on the board, up to the move clicked. */
  function playLine(line: LineMove[], upTo: number) {
    retry = null; showing = false;
    if (variation) {
      const base = variation.base;
      const kept = variation.moves.slice(0, variation.at);
      variation = { base, moves: [...kept, ...line.map((m, i) => ({ ...m, ply: base + kept.length + i + 1 }))], at: kept.length + upTo + 1 };
    } else variation = { base: cur, moves: line.map((m, i) => ({ ...m, ply: cur + i + 1 })), at: upTo + 1 };
  }

  function go(ply: number) {
    variation = null;
    cur = Math.max(0, Math.min(moves.length, ply));
    showing = false;
    retry = null;
  }
  function step(by: number) {
    if (variation) {
      const at = variation.at + by;
      if (at < 0) { go(variation.base); return; }
      variation = { ...variation, at: Math.min(variation.moves.length, at) };
      return;
    }
    go(cur + by);
  }
  function backToGame() { if (variation) go(variation.base); }

  function onKey(e: KeyboardEvent) {
    if ((e.target as HTMLElement)?.tagName === 'INPUT') return;
    if (e.key === 'ArrowRight') { step(1); e.preventDefault(); }
    else if (e.key === 'ArrowLeft') { step(-1); e.preventDefault(); }
    else if (e.key === 'Home') go(0);
    else if (e.key === 'End') go(moves.length);
  }

  // Keep the current move in view in the move list, scrolling the list itself, never the page.
  let listEl = $state<HTMLElement | null>(null);
  $effect(() => {
    void cur;
    const el = listEl?.querySelector<HTMLElement>('.active');
    if (!listEl || !el) return;
    const top = el.offsetTop;
    if (top < listEl.scrollTop) listEl.scrollTop = top - 8;
    else if (top + el.offsetHeight > listEl.scrollTop + listEl.clientHeight) listEl.scrollTop = top + el.offsetHeight - listEl.clientHeight + 8;
  });

  // A small board under an engine line, showing the position after the move the pointer is on.
  let preview = $state<{ fen: string; line: number; left: number } | null>(null);
  function hover(e: MouseEvent, fen: string, line: number) {
    const target = e.currentTarget as HTMLElement;
    const host = target.closest('.lines') as HTMLElement;
    const left = target.getBoundingClientRect().left - host.getBoundingClientRect().left;
    preview = { fen, line, left: Math.max(0, Math.min(left, host.clientWidth - 190)) };
  }

  // ── The graph, for the report: White's winning chances through the game ──
  const GW = 600, GH = 90;
  const graph = $derived.by(() => {
    const pts = [result.startCp, ...moves.map((m) => m.cp)].map((cp, i, a) => [(i / Math.max(1, a.length - 1)) * GW, GH - (winPercent(cp) / 100) * GH]);
    const line = pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join(' ');
    const DOT: MoveClass[] = ['brilliant', 'inaccuracy', 'mistake', 'blunder', 'missedwin'];
    const dots = moves.flatMap((m, i) => (DOT.includes(m.cls) ? [{ x: pts[i + 1][0], y: pts[i + 1][1], color: CLASS_META[m.cls].color, ply: m.ply }] : []));
    return { area: `${line} L${GW} ${GH} L0 ${GH} Z`, dots };
  });
  /** Into the moves from the report, with the board brought back into view on a phone (the report is below it). */
  let boardCol = $state<HTMLElement | null>(null);
  function walk(ply: number) {
    tab = 'analysis';
    go(ply);
    if ((boardCol?.getBoundingClientRect().top ?? 0) < 0) boardCol?.scrollIntoView({ block: 'start', behavior: 'smooth' });
  }
  function graphClick(e: MouseEvent) {
    const rect = (e.currentTarget as SVGElement).getBoundingClientRect();
    walk(Math.round(((e.clientX - rect.left) / rect.width) * moves.length));
  }
</script>

<svelte:window onkeydown={onKey} />

<!-- A move in SAN with its piece drawn as the board's own piece, the way Chess.com writes moves (light pieces for both
     sides, which read on the dark panel; the move number says whose move it is). -->
{#snippet san(text: string, _color: 'w' | 'b')}
  {@const piece = 'KQRBN'.includes(text[0]) ? text[0] : null}
  {@const promo = /=([QRBN])/.exec(text)}
  <span class="san" aria-label={text}>{#if piece}<img src="/pieces/cburnett/w{piece}.svg" alt="" />{/if}{(piece ? text.slice(1) : text).replace(/=[QRBN]/, '=')}{#if promo}<img src="/pieces/cburnett/w{promo[1]}.svg" alt="" />{/if}</span>
{/snippet}

{#snippet bar(side: 'w' | 'b')}
  {@const p = player(side)}
  {@const clock = clockAt(side)}
  <div class="pbar">
    <span class="who">{#if p.flag}<Flag code={p.flag} />{/if}<b>{nameOf(side)}</b>{#if me === side && p.name !== 'You'}<small>{p.name}</small>{/if}{#if p.rating}<small>({p.rating})</small>{/if}</span>
    {#if clock}<span class="clock" class:on={(variation ? variation.base : cur) % 2 === (side === 'w' ? 0 : 1)}>{clock}</span>{/if}
  </div>
{/snippet}

<div class="review" class:on-report={tab === 'report'} bind:this={reviewEl} style:--avail={avail ? `${avail}px` : null} style:--board={boardPx ? `${boardPx}px` : null} style:--phone-board={phoneBoard ? `${phoneBoard}px` : null}>
  <div class="boardcol" bind:this={boardCol}>
    <div class="hbar" aria-hidden="true"><i style:width="{whitePct}%"></i><b>{barScore ? scoreWords(barScore.cp, barScore.mate) : ''}</b></div>
    {@render bar(bottom === 'w' ? 'b' : 'w')}
    <div class="boardrow" bind:this={rowEl}>
      <div class="evalbar" aria-label="Evaluation {barScore ? scoreWords(barScore.cp, barScore.mate) : ''}" class:flip={bottom === 'b'}>
        <div class="white" style:height="{whitePct}%"></div>
        {#if barScore}<span class="lbl" class:top={(whitePct >= 50) === (bottom === 'b')} class:on-white={whitePct >= 50}>{barScore.mate ? `M${Math.abs(barScore.mate)}` : (Math.abs(barScore.cp) / 100).toFixed(1)}</span>{/if}
      </div>
      <div class="boardwrap" class:pieces-custom={$pieceSet === 'custom'} class:board-brown={$boardTheme === 'brown'} class:board-blue={$boardTheme === 'blue'} class:board-pink={$boardTheme === 'pink'}><Board bind:el={boardEl} /></div>
    </div>
    {@render bar(bottom)}
  </div>

  <aside class="panel">
    <div class="tabs" role="tablist">
      <button role="tab" aria-selected={tab === 'analysis'} class:on={tab === 'analysis'} onclick={() => (tab = 'analysis')}>Analysis</button>
      <button role="tab" aria-selected={tab === 'report'} class:on={tab === 'report'} onclick={() => (tab = 'report')}>Report</button>
    </div>

    {#if tab === 'report'}
      <div class="sum">
        <div class="bubble"><img src="/logo-knight.png" alt="" /><p>{moments.length ? "Let's look at the key moments of this game." : 'A clean game. Step through it to see every move graded.'}</p></div>
        <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions (the arrow keys already step through moves) -->
        <svg class="graph" viewBox="0 0 {GW} {GH}" preserveAspectRatio="none" role="img" aria-label="Who was winning through the game" onclick={graphClick}>
          <rect width={GW} height={GH} fill="#2a3b30" />
          <path d={graph.area} fill="#eef3ea" />
          <line x1="0" x2={GW} y1={GH / 2} y2={GH / 2} stroke="#7a8f7f" stroke-width="1" vector-effect="non-scaling-stroke" />
        </svg>
        <div class="dots" aria-hidden="true">
          {#each graph.dots as d (d.ply)}<i style:left="{(d.x / GW) * 100}%" style:top="{(d.y / GH) * 100}%" style:background={d.color}></i>{/each}
        </div>
        <table class="card">
          <tbody>
            <tr class="players"><th>Players</th><td>{nameOf('w')}{#if white.rating}<small>{white.rating}</small>{/if}</td><td></td><td>{nameOf('b')}{#if black.rating}<small>{black.rating}</small>{/if}</td></tr>
            <tr class="acc-row"><th>Accuracy</th><td><span class="acc w">{acc.w === null ? '—' : acc.w.toFixed(1)}</span></td><td></td><td><span class="acc b">{acc.b === null ? '—' : acc.b.toFixed(1)}</span></td></tr>
            {#each CLASSES as c (c)}
              <tr class="cls" style:--c={CLASS_META[c].color}><th>{CLASS_META[c].label}</th><td class:zero={!tally.w[c]}>{tally.w[c]}</td><td><MoveIcon cls={c} size={24} /></td><td class:zero={!tally.b[c]}>{tally.b[c]}</td></tr>
            {/each}
          </tbody>
        </table>
        {#if moments.length}
          <div class="moments">
            <h3>{me ? 'Your costliest moves' : 'The turning points'}</h3>
            {#each moments as m (m.ply)}
              <button onclick={() => walk(m.ply)}><MoveIcon cls={m.cls} size={18} /><span>{Math.ceil(m.ply / 2)}{m.color === 'w' ? '.' : '...'} {m.san}</span><small>best was {m.bestSan ?? '—'}</small></button>
            {/each}
          </div>
        {/if}
        <button class="ui-btn start" onclick={() => { countStep('game_review_started'); walk(0); }}>Start review</button>
      </div>
    {:else}
      <div class="engine-head">
        <label class="toggle"><input type="checkbox" bind:checked={engineOn} /> <span>Engine</span></label>
        <small>{engineOn ? (liveHere?.depth ? `depth=${liveHere.depth} · Stockfish` : 'Stockfish is thinking…') : 'Engine off'}</small>
      </div>

      <div class="coach" aria-live="polite">
        {#if variation}
          <div class="say"><strong>Exploring a line</strong></div>
          <p>Try any move on the board, or play out an engine line. <button class="link" onclick={backToGame}>Back to the game</button></p>
        {:else if move}
          <div class="say">
            <span class="chip" class:neg={(move.mate ?? 0) < 0 || (!move.mate && move.cp < 0)}>{scoreWords(move.cp, move.mate)}</span>
            <MoveIcon cls={move.cls} size={24} />
            <strong style:color={CLASS_META[move.cls].color}>{headline(move)}</strong>
          </div>
          {#if retry === 'trying'}
            <p>Find a better move for {move.color === 'w' ? 'White' : 'Black'}.</p>
          {:else if retry === 'right'}
            <p class="ok">Correct. {move.bestSan} is best.</p>
          {:else if retry === 'wrong'}
            <p class="bad">Not that one. Try again, or see the best move.</p>
          {:else}
            <p>{detail(move)}</p>
            {#if missed}<p class="learn">{missed.note} <a href={missed.href}>Learn {missed.topic} →</a></p>{/if}
          {/if}
          {#if flawed(move)}
            <div class="acts">
              <button class="ui-btn ghost" onclick={() => { retry = null; showing = !showing; }}>{showing ? 'Hide best move' : 'Best move'}</button>
              <button class="ui-btn ghost" onclick={() => { showing = false; retry = 'trying'; }}>{retry === 'wrong' ? 'Try again' : 'Retry'}</button>
            </div>
          {/if}
        {:else}
          <div class="say"><strong>Start of the game</strong></div>
          <p>Step through with the arrows or the arrow keys, play out an engine line, or move the pieces yourself.</p>
        {/if}
      </div>

      {#if engineOn}
        <div class="lines" role="list" onmouseleave={() => (preview = null)}>
          {#each shownLines as l, i (i)}
            <div class="line" role="listitem">
              <span class="chip" class:neg={(l.line.mate ?? 0) < 0 || (!l.line.mate && (l.line.cp ?? 0) < 0)}>{scoreWords(l.line.cp, l.line.mate)}</span>
              <span class="pv">
                {#each l.moves as m, k (k)}
                  <button type="button" onclick={() => playLine(l.moves, k)} onmouseenter={(e) => hover(e, m.fen, i)}>
                    {#if moveNumber(m, k === 0)}<i>{moveNumber(m, k === 0)}</i>{/if}{@render san(m.san, m.color)}
                  </button>
                {/each}
              </span>
            </div>
          {:else}
            {#each [0, 1, 2] as k (k)}<div class="line ghost-line"><span class="chip">…</span><span class="pv"></span></div>{/each}
          {/each}
          {#if preview}
            <div class="preview" style:top="{preview.line * 34 + 34}px" style:left="{preview.left}px">
              <MiniBoard fen={preview.fen} size={180} orientation={bottom === 'w' ? 'white' : 'black'} />
            </div>
          {/if}
        </div>
      {/if}

      {#if opening}<p class="opening">{opening}</p>{/if}

      {#if variation}
        <div class="variation">
          {#each variation.moves as m, k (k)}
            <button class:active={variation.at === k + 1} onclick={() => (variation = { ...variation!, at: k + 1 })}>{#if moveNumber(m, k === 0)}<i>{moveNumber(m, k === 0)}</i>{/if}{@render san(m.san, m.color)}</button>
          {/each}
          <button class="link back" onclick={backToGame}>× Back to the game</button>
        </div>
      {/if}

      <div class="moves" bind:this={listEl} aria-label="Moves">
        {#each pairs as p (p.n)}
          <span class="n">{p.n}.</span>
          {#each [p.w, p.b] as m, i (i)}
            {#if m}
              <button class:active={!variation && cur === m.ply} class:base={variation?.base === m.ply} onclick={() => go(m.ply)} style:color={marked(m.cls) ? CLASS_META[m.cls].color : null}>
                {#if marked(m.cls)}<MoveIcon cls={m.cls} size={15} />{/if}{@render san(m.san, m.color)}{GLYPH[m.cls] ?? ''}
              </button>
            {:else}<span></span>{/if}
          {/each}
          <span class="times">
            {#if times}
              {#each [p.w, p.b] as m, i (i)}
                {#if m}<span class="t {i ? 'b' : 'w'}"><i style:width="{(times[m.ply - 1] / maxTime) * 100}%"></i><small>{times[m.ply - 1]}s</small></span>{/if}
              {/each}
            {/if}
          </span>
        {/each}
      </div>

      <!-- Phones: one toolbar along the bottom, like Chess.com's. -->
      <div class="mtool" bind:this={toolEl}>
        <button type="button" class:off={!engineOn} onclick={() => (engineOn = !engineOn)}><ShellIcon name="bolt" size={22} /><small>{engineOn ? 'Engine on' : 'Engine off'}</small></button>
        <button type="button" onclick={() => (tab = 'report')}><ShellIcon name="report" size={22} /><small>Report</small></button>
        <button type="button" onclick={() => step(-1)}><ShellIcon name="back" size={24} /><small>Back</small></button>
        <button type="button" onclick={() => step(1)}><span class="fwd"><ShellIcon name="back" size={24} /></span><small>Forward</small></button>
      </div>
      <div class="controls">
        <button class="ui-btn ghost" onclick={() => go(0)} aria-label="Start">|‹</button>
        <button class="ui-btn ghost" onclick={() => step(-1)} aria-label="Previous move">‹</button>
        <button class="ui-btn ghost" onclick={() => step(1)} aria-label="Next move">›</button>
        <button class="ui-btn ghost" onclick={() => go(moves.length)} aria-label="End">›|</button>
      </div>
    {/if}
  </aside>
</div>

<style>
  /* The board and the panel side by side and centred together, the board sized in measure(). */
  .review { display: grid; grid-template-columns: calc(var(--board, 520px) + 36px) clamp(340px, 30vw, 440px); justify-content: center; gap: 18px; align-items: start; }
  .boardcol { display: flex; flex-direction: column; gap: 4px; min-width: 0; align-items: center; scroll-margin-top: 64px; }
  .boardrow { display: flex; gap: 10px; align-items: stretch; justify-content: center; width: 100%; }
  .boardwrap { flex: 0 1 auto; width: var(--board, min(100%, calc(var(--avail, calc(100vh - 232px)) - 94px))); aspect-ratio: 1; min-width: 0; }
  .evalbar { position: relative; width: 26px; border-radius: 4px; overflow: hidden; background: #403d39; display: flex; flex-direction: column-reverse; flex-shrink: 0; }
  .evalbar.flip { flex-direction: column; }
  .evalbar .white { background: #eef3ea; transition: height .3s ease; }
  /* The score sits in the leading side's colour, at that end of the bar: dark on the white part, light on the dark. */
  .evalbar .lbl { position: absolute; left: 0; right: 0; bottom: 4px; text-align: center; font-size: 10px; font-weight: 900; color: #eef3ea; }
  .evalbar .lbl.on-white { color: #1a221d; }
  .evalbar .lbl.top { top: 4px; bottom: auto; }
  .hbar, .mtool { display: none; }
  .pbar { display: flex; align-items: center; gap: 10px; min-height: 40px; width: calc(var(--board, 520px) + 36px); padding-left: 36px; }
  .who { display: flex; align-items: center; gap: 6px; min-width: 0; font-size: 14px; }
  .who b { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .who small { color: var(--muted); font-weight: 700; white-space: nowrap; }
  .clock { margin-left: auto; min-width: 104px; padding: 4px 14px; border-radius: 6px; background: var(--surface-3); color: var(--muted); font-size: 24px; text-align: right; font-weight: 900; font-variant-numeric: tabular-nums; }
  .clock.on { background: #eef3ea; color: #1a221d; }

  .panel { display: flex; flex-direction: column; gap: 10px; padding: 0 0 14px; border-radius: 16px; background: #1b2a20; border: 1px solid var(--line); height: var(--avail, calc(100vh - 160px)); min-height: 420px; overflow: hidden; }
  .tabs { display: grid; grid-template-columns: 1fr 1fr; border-bottom: 1px solid var(--line); flex: none; }
  .tabs button { padding: 13px 0; border: 0; border-bottom: 3px solid transparent; background: transparent; color: var(--muted); font: inherit; font-size: 14px; font-weight: 900; cursor: pointer; }
  .tabs button.on { color: var(--text); border-bottom-color: var(--accent); }
  .engine-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 0 14px; flex: none; }
  .engine-head small { color: var(--faint); font-size: 12px; font-weight: 800; font-variant-numeric: tabular-nums; }
  .toggle { display: inline-flex; align-items: center; gap: 6px; color: var(--muted); font-size: 13px; font-weight: 850; cursor: pointer; }
  .toggle input { accent-color: var(--accent); }

  .coach { display: grid; gap: 6px; margin: 0 14px; padding: 12px; border-radius: 10px; background: var(--surface-2); flex: none; }
  .say { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
  .say strong { font-size: 16px; font-weight: 900; }
  .coach p { margin: 0; color: var(--muted); font-size: 13.5px; line-height: 1.45; }
  .coach p.ok { color: var(--accent); font-weight: 800; }
  .coach p.bad { color: #ffa459; font-weight: 800; }
  .learn a { color: var(--accent); font-weight: 850; white-space: nowrap; }
  .acts { display: flex; gap: 8px; flex-wrap: wrap; }
  .acts .ui-btn { padding: 7px 12px; font-size: 13px; }
  .chip { flex: none; min-width: 52px; padding: 3px 6px; border-radius: 4px; background: #eef3ea; color: #1a221d; font-size: 13px; font-weight: 900; text-align: center; font-variant-numeric: tabular-nums; }
  .chip.neg { background: #2b2a28; color: #eef3ea; border: 1px solid #4a4744; }
  .link { padding: 0; border: 0; background: none; color: var(--accent); font: inherit; font-weight: 850; cursor: pointer; }

  .lines { position: relative; display: grid; gap: 2px; padding: 0 14px; flex: none; }
  .line { display: flex; align-items: center; gap: 8px; height: 32px; min-width: 0; }
  .pv { display: flex; gap: 2px; min-width: 0; overflow: hidden; white-space: nowrap; mask-image: linear-gradient(90deg, #000 85%, transparent); }
  .pv button { flex: none; display: inline-flex; align-items: center; padding: 3px 4px; border: 0; border-radius: 4px; background: transparent; color: var(--text); font: inherit; font-size: 13.5px; font-weight: 750; cursor: pointer; }
  .pv button:hover { background: var(--surface-3); }
  .san { display: inline-flex; align-items: center; white-space: nowrap; }
  .san img { width: 1.55em; height: 1.55em; margin: -0.2em 0 -0.25em -0.15em; }
  .pv i, .variation i { margin-right: 3px; color: var(--faint); font-style: normal; }
  .ghost-line .chip { opacity: .4; }
  .preview { position: absolute; z-index: 5; padding: 4px; border-radius: 6px; background: #111; box-shadow: 0 10px 30px #000a; pointer-events: none; }
  .opening { margin: 0 14px; padding-top: 8px; border-top: 1px solid var(--line); color: var(--muted); font-size: 13px; font-weight: 800; flex: none; }
  .variation { display: flex; flex-wrap: wrap; gap: 2px; margin: 0 14px; padding: 6px 8px; border-radius: 8px; background: #22382a; flex: none; }
  .variation button { padding: 3px 5px; border: 0; border-radius: 4px; background: transparent; color: var(--text); font: inherit; font-size: 13px; font-weight: 750; cursor: pointer; }
  .variation button.active { background: var(--surface-3); outline: 1px solid var(--accent); }
  .variation .back { margin-left: auto; color: var(--muted); font-size: 12.5px; }

  .moves { position: relative; display: grid; grid-template-columns: 30px 1fr 1fr 74px; gap: 1px 6px; align-items: center; overflow-y: auto; min-height: 0; flex: 1 1 auto; padding: 0 14px; }
  .moves .n { color: var(--faint); font-size: 12px; font-weight: 800; text-align: right; }
  .moves button { display: flex; align-items: center; gap: 5px; padding: 5px 6px; border: 0; border-radius: 6px; background: transparent; color: var(--text); font: inherit; font-weight: 800; font-size: 14px; text-align: left; cursor: pointer; }
  .moves button:hover { background: var(--surface-3); }
  .moves button.active { background: var(--surface-3); outline: 1px solid var(--accent); }
  .moves button.base { outline: 1px dashed var(--line-strong); }
  .times { display: grid; gap: 2px; }
  .t { display: flex; align-items: center; gap: 4px; height: 12px; }
  .t i { display: block; height: 7px; min-width: 2px; max-width: 44px; border-radius: 2px; }
  .t.w i { background: #eef3ea; }
  .t.b i { background: #6f7a72; }
  .t small { color: var(--faint); font-size: 10px; font-weight: 800; font-variant-numeric: tabular-nums; }
  .controls { display: grid; grid-template-columns: repeat(4, 1fr); gap: 6px; padding: 0 14px; flex: none; }
  .controls .ui-btn { justify-content: center; padding: 12px 0; font-size: 20px; line-height: 1; }

  .sum { position: relative; display: flex; flex-direction: column; gap: 14px; overflow-y: auto; min-height: 0; padding: 4px 16px 0; }
  .bubble { display: flex; align-items: center; gap: 10px; }
  .bubble img { width: 44px; height: 44px; flex: none; }
  .bubble p { margin: 0; padding: 10px 14px; border-radius: 12px; background: #eef3ea; color: #1a221d; font-size: 14.5px; font-weight: 750; line-height: 1.35; }
  .graph { width: 100%; height: 96px; border-radius: 8px; cursor: pointer; display: block; flex: none; }
  /* The marked moves, as dots over the graph (a layer of the same size, so they stay round however wide it is). */
  .dots { position: relative; height: 96px; margin-top: -110px; pointer-events: none; flex: none; }
  .dots i { position: absolute; width: 10px; height: 10px; margin: -5px 0 0 -5px; border-radius: 50%; border: 1.5px solid #1b2a20; }
  .card { width: 100%; border-collapse: collapse; font-weight: 850; }
  .card th { padding: 8px 0; color: var(--text); font-size: 14.5px; font-weight: 850; text-align: left; white-space: nowrap; }
  .card td { padding: 6px 0; text-align: center; font-size: 17px; font-weight: 900; font-variant-numeric: tabular-nums; color: var(--c, var(--text)); }
  .card td:nth-child(3) { width: 34px; }
  .card td.zero { opacity: .45; }
  .card .players td { color: var(--text); font-size: 13px; font-weight: 850; max-width: 110px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .card .players small { display: block; color: var(--muted); font-size: 11.5px; font-weight: 750; }
  .card .acc-row th, .card .acc-row td { padding-bottom: 12px; border-bottom: 1px solid var(--line); }
  .card .acc { display: inline-block; min-width: 76px; padding: 6px 10px; border-radius: 6px; font-size: 22px; }
  .card .acc.w { background: #eef3ea; color: #1a221d; }
  .card .acc.b { background: #2b2a28; color: #eef3ea; border: 1px solid #4a4744; }
  .card tr.cls:first-of-type th { padding-top: 12px; }
  .moments { display: grid; gap: 6px; }
  .moments h3 { margin: 0; color: var(--muted); font-size: 11px; font-weight: 900; letter-spacing: .08em; text-transform: uppercase; }
  .moments button { display: flex; align-items: center; gap: 9px; padding: 8px 12px; border: 1px solid transparent; border-radius: 10px; background: var(--surface-2); color: var(--text); font: inherit; font-weight: 800; text-align: left; cursor: pointer; }
  .moments button small { margin-left: auto; color: var(--muted); font-weight: 700; }
  .moments button:hover { border-color: var(--accent); }
  .sum .start { position: sticky; bottom: 0; width: 100%; justify-content: center; gap: 8px; margin-bottom: 4px; padding: 15px 0; border: 0; background: #81b64c; color: #fff; font-size: 17px; box-shadow: 0 4px 0 #5d8a33; }

  @media (max-width: 960px) {
    .review { grid-template-columns: 1fr; gap: 10px; }
    .boardwrap { width: 100%; }
    .pbar { width: 100%; padding-left: 0; }
    .panel { height: auto; max-height: none; min-height: 0; position: static; }
    .moves { max-height: 260px; }
  }
  /* Phones: Chess.com's layout. A horizontal evaluation bar and two engine lines over a board from edge to edge, the
     comment and the moves under it, and one toolbar along the bottom in place of the app's tabs. The report is a
     screen of its own. */
  @media (max-width: 640px) {
    .review { display: flex; flex-direction: column; align-items: stretch; gap: 0; margin: -12px -16px 0; }
    .boardcol, .panel { display: contents; }
    .tabs, .engine-head, .controls, .evalbar { display: none; }
    .hbar { order: 1; position: relative; display: block; height: 26px; margin: 0 8px 6px; border-radius: 4px; overflow: hidden; background: #403d39; }
    .hbar i { position: absolute; left: 0; top: 0; bottom: 0; background: #eef3ea; transition: width .3s ease; }
    .hbar b { position: absolute; right: 8px; top: 50%; transform: translateY(-50%); color: #eef3ea; font-size: 13px; font-weight: 900; mix-blend-mode: difference; }
    .lines { order: 2; padding: 0 8px 6px; }
    .lines .line:nth-child(3) { display: none; }
    .line { height: 30px; }
    .pv { overflow-x: auto; mask-image: none; scrollbar-width: none; }
    .pv::-webkit-scrollbar { display: none; }
    /* As on Chess.com's analysis screen, no player rows: the names are in the bar along the top. */
    .pbar { display: none; }
    .boardrow { order: 4; }
    .boardwrap { flex: none; width: var(--phone-board, 100%); }
    .coach { order: 6; margin: 8px; }
    .variation { order: 7; margin: 0 8px 6px; }
    .opening { order: 8; margin: 4px 8px; text-align: center; border: 0; }
    .moves { order: 9; grid-template-columns: 34px 1fr 1fr 64px; padding: 0 8px 96px; max-height: none; overflow: visible; }
    .moves button { font-size: 16px; padding: 8px 6px; }
    .mtool {
      position: fixed; z-index: 31; left: 0; right: 0; bottom: 0; display: grid; grid-template-columns: repeat(4, 1fr); align-items: center; gap: 6px;
      padding: 8px 10px calc(8px + env(safe-area-inset-bottom)); background: #161f19; border-top: 1px solid var(--line);
    }
    .mtool button { display: grid; justify-items: center; gap: 2px; padding: 6px 0; border: 0; background: none; color: var(--muted); font: inherit; cursor: pointer; }
    .mtool button.off { opacity: .5; }
    .mtool small { font-size: 11px; font-weight: 850; }
    .fwd { display: inline-flex; transform: scaleX(-1); }
    .preview { display: none; }
    /* The report as its own screen: no board while it is up. */
    .on-report .hbar, .on-report .lines, .on-report .pbar, .on-report .boardrow, .on-report .coach, .on-report .variation,
    .on-report .opening, .on-report .moves, .on-report .mtool { display: none; }
    .sum { order: 1; padding: 4px 14px 0; overflow: visible; }
    .sum .start { position: fixed; z-index: 31; left: 12px; right: 12px; bottom: calc(12px + env(safe-area-inset-bottom)); width: auto; }
    .on-report .sum { padding-bottom: 90px; }
  }
</style>
