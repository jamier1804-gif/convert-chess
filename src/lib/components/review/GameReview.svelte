<script lang="ts">
  // One graded game, on an analysis board the way Chess.com shows one: the board with the players, their clocks and
  // the evaluation bar; beside it a live engine (three lines, any move of which can be played out on the board), our
  // comment on every move with the better one and a retry, the moves with their marks and the time each took, and the
  // report card in a tab of its own. The board can be moved freely to try other ideas. Used by Game review and by
  // Guess the Elo, so both look the same.
  import { onDestroy, onMount } from 'svelte';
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
  import Flag from './Flag.svelte';
  import { pieceSet, boardTheme } from '$lib/stores/progress';
  import { CLASS_META, boardBadge } from '$lib/review/classMeta';
  import { CLASSES } from '$lib/review/insights';
  import { accuracy, accuracyLabel, counts, keyMoments, winPercent } from '$lib/review/grade';
  import { missedPointer } from '$lib/review/missed';
  import { clocksOf } from '$lib/review/skills';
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
  const maxTime = $derived(times ? Math.max(1, ...times) : 1);
  const opening = $derived(pgn ? openingFullName(pgn) : null);
  const nameOf = (side: 'w' | 'b') => (me === side ? 'You' : (side === 'w' ? white : black).name);
  const player = (side: 'w' | 'b') => (side === 'w' ? white : black);
  /** A side's clock at the game position shown: after its last move so far. */
  function clockAt(side: 'w' | 'b'): string | null {
    if (!clocks) return null;
    let i = (variation ? variation.base : cur) - 1;
    while (i >= 0 && moves[i].color !== side) i--;
    if (i < 0) return null;
    const s = Math.max(0, clocks[i]);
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
  onMount(() => {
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
  onDestroy(() => { searchToken++; engine?.destroy(); cg?.destroy(); });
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
    return { area: `${line} L${GW} ${GH} L0 ${GH} Z` };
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
    <span class="piece {side}" aria-hidden="true"></span>
    <span class="who">{#if p.flag}<Flag code={p.flag} />{/if}<b>{nameOf(side)}</b>{#if me === side && p.name !== 'You'}<small>{p.name}</small>{/if}{#if p.rating}<small>({p.rating})</small>{/if}</span>
    {#if clock}<span class="clock" class:on={(variation ? variation.base : cur) % 2 === (side === 'w' ? 0 : 1)}>{clock}</span>{/if}
  </div>
{/snippet}

<div class="review">
  <div class="boardcol" bind:this={boardCol}>
    {@render bar(bottom === 'w' ? 'b' : 'w')}
    <div class="boardrow">
      <div class="evalbar" aria-label="Evaluation {barScore ? scoreWords(barScore.cp, barScore.mate) : ''}" class:flip={bottom === 'b'}>
        <div class="white" style:height="{whitePct}%"></div>
        {#if barScore}<span class="lbl" class:top={whitePct < 50 !== (bottom === 'b')}>{barScore.mate ? `M${Math.abs(barScore.mate)}` : (Math.abs(barScore.cp) / 100).toFixed(1)}</span>{/if}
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
        <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions (the arrow keys already step through moves) -->
        <svg class="graph" viewBox="0 0 {GW} {GH}" preserveAspectRatio="none" role="img" aria-label="Who was winning through the game" onclick={graphClick}>
          <rect width={GW} height={GH} fill="#2a3b30" />
          <path d={graph.area} fill="#eef3ea" />
          <line x1="0" x2={GW} y1={GH / 2} y2={GH / 2} stroke="#7a8f7f" stroke-width="1" vector-effect="non-scaling-stroke" />
        </svg>
        <div class="accs">
          {#each SIDES as side (side)}
            <div class="acc {side}">
              <small>{nameOf(side)}</small>
              <strong>{acc[side] === null ? '—' : acc[side]!.toFixed(1)}</strong>
              <em>{accuracyLabel(acc[side])}</em>
            </div>
          {/each}
        </div>
        <ul class="tally">
          <li class="head" aria-hidden="true"><b>{nameOf('w')}</b><span></span><b>{nameOf('b')}</b></li>
          {#each CLASSES as c (c)}
            <li><b class:zero={!tally.w[c]}>{tally.w[c]}</b><span class="what"><MoveIcon cls={c} size={20} /><span style:color={CLASS_META[c].color}>{CLASS_META[c].label}</span></span><b class:zero={!tally.b[c]}>{tally.b[c]}</b></li>
          {/each}
        </ul>
        {#if moments.length}
          <div class="moments">
            <h3>{me ? 'Your costliest moves' : 'The turning points'}</h3>
            {#each moments as m (m.ply)}
              <button onclick={() => walk(m.ply)}><MoveIcon cls={m.cls} size={18} /><span>{Math.ceil(m.ply / 2)}{m.color === 'w' ? '.' : '...'} {m.san}</span><small>best was {m.bestSan ?? '—'}</small></button>
            {/each}
          </div>
        {/if}
        <button class="ui-btn start" onclick={() => walk(0)}>Go through the moves →</button>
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
  .review { display: grid; grid-template-columns: minmax(0, 1fr) 440px; gap: 22px; align-items: start; }
  .boardcol { display: flex; flex-direction: column; gap: 8px; min-width: 0; align-items: center; scroll-margin-top: 64px; }
  .boardrow { display: flex; gap: 10px; align-items: stretch; justify-content: center; width: 100%; }
  .boardwrap { flex: 0 1 auto; width: min(100%, calc(100vh - var(--review-space, 290px))); aspect-ratio: 1; min-width: 0; }
  .evalbar { position: relative; width: 26px; border-radius: 4px; overflow: hidden; background: #403d39; display: flex; flex-direction: column-reverse; flex-shrink: 0; }
  .evalbar.flip { flex-direction: column; }
  .evalbar .white { background: #eef3ea; transition: height .3s ease; }
  .evalbar .lbl { position: absolute; left: 0; right: 0; bottom: 4px; text-align: center; font-size: 10px; font-weight: 900; color: #1a221d; }
  .evalbar .lbl.top { top: 4px; bottom: auto; color: #eef3ea; }
  .pbar { display: flex; align-items: center; gap: 10px; width: min(100%, calc(100vh - var(--review-space, 290px) + 36px)); padding-left: 36px; }
  .piece { width: 26px; height: 26px; border-radius: 6px; flex: none; }
  .piece.w { background: #eef3ea; }
  .piece.b { background: #1d2620; border: 1px solid var(--line-strong); }
  .who { display: flex; align-items: center; gap: 6px; min-width: 0; font-size: 14px; }
  .who b { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .who small { color: var(--muted); font-weight: 700; white-space: nowrap; }
  .clock { margin-left: auto; padding: 4px 12px; border-radius: 6px; background: var(--surface-3); color: var(--muted); font-size: 17px; font-weight: 900; font-variant-numeric: tabular-nums; }
  .clock.on { background: #eef3ea; color: #1a221d; }

  .panel { display: flex; flex-direction: column; gap: 10px; padding: 0 0 14px; border-radius: 16px; background: #1b2a20; border: 1px solid var(--line); height: calc(100vh - var(--review-space, 290px) + 76px); max-height: 860px; min-height: 520px; overflow: hidden; position: sticky; top: 90px; }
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
  .pv button { flex: none; padding: 3px 4px; border: 0; border-radius: 4px; background: transparent; color: var(--text); font: inherit; font-size: 13.5px; font-weight: 750; cursor: pointer; }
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

  .sum { display: flex; flex-direction: column; gap: 14px; overflow-y: auto; min-height: 0; padding: 4px 16px 0; }
  .graph { width: 100%; height: 90px; border-radius: 10px; cursor: pointer; display: block; flex: none; }
  .accs { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
  .acc { display: grid; justify-items: center; gap: 2px; padding: 12px; border-radius: 12px; background: var(--surface-2); }
  .acc small { color: var(--muted); font-size: 12px; font-weight: 800; max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .acc strong { padding: 2px 12px; border-radius: 8px; font-size: 26px; font-weight: 900; letter-spacing: -.02em; }
  .acc.w strong { background: #eef3ea; color: #1a221d; }
  .acc.b strong { background: #1d2620; color: #eef3ea; border: 1px solid var(--line-strong); }
  .acc em { font-style: normal; color: var(--accent); font-size: 12px; font-weight: 800; }
  .tally { list-style: none; margin: 0; padding: 0; display: grid; gap: 5px; font-size: 14px; font-weight: 800; }
  .tally li { display: grid; grid-template-columns: 48px 1fr 48px; align-items: center; }
  .tally .what { display: flex; align-items: center; justify-content: center; gap: 8px; }
  .tally b { text-align: center; font-variant-numeric: tabular-nums; }
  .tally b.zero { color: var(--faint); }
  .tally .head b { color: var(--muted); font-size: 11px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .moments { display: grid; gap: 6px; }
  .moments h3 { margin: 0; color: var(--muted); font-size: 11px; font-weight: 900; letter-spacing: .08em; text-transform: uppercase; }
  .moments button { display: flex; align-items: center; gap: 9px; padding: 8px 12px; border: 1px solid transparent; border-radius: 10px; background: var(--surface-2); color: var(--text); font: inherit; font-weight: 800; text-align: left; cursor: pointer; }
  .moments button small { margin-left: auto; color: var(--muted); font-weight: 700; }
  .moments button:hover { border-color: var(--accent); }
  .start { width: 100%; justify-content: center; margin-bottom: 4px; }

  @media (max-width: 960px) {
    .review { grid-template-columns: 1fr; gap: 10px; }
    .boardwrap { width: 100%; }
    .pbar { width: 100%; padding-left: 0; }
    .piece { width: 20px; height: 20px; }
    .clock { font-size: 14px; padding: 3px 8px; }
    .panel { height: auto; max-height: none; min-height: 0; position: static; }
    /* Phones: the comment and the controls right under the board, so stepping through never scrolls the board away. */
    .coach { order: 1; }
    .controls { order: 2; }
    .engine-head { order: 3; }
    .lines { order: 4; }
    .preview { display: none; }
    .opening, .variation { order: 5; }
    .moves { order: 6; max-height: 220px; }
  }
</style>
