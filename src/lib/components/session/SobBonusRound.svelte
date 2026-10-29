<script lang="ts">
  // One Safe or Blunder drill, dropped into a Mastery Test between its graded
  // positions for variety. The drill comes from one of the course's own
  // lessons (content/challenges, verdict and refutations computed from the
  // tablebase at build time). It's numbered and scored as one of the test's
  // positions, but graded here in the browser: it never touches the server
  // session, so it doesn't count towards the skill's mastery set or the Elo
  // estimate. One try, then the answer.
  import { createEventDispatcher, onDestroy, onMount, tick } from 'svelte';
  import { Chess } from 'chess.js';
  import Board from '$lib/components/Board.svelte';
  import { createTrainerEngine } from '$lib/trainer/engine';
  import { validatePosition } from '$lib/trainer/validatePosition';
  import { gradeCall, gradeRefutation } from '$lib/challenges/grade';
  import type { SafeOrBlunderItem } from '$lib/challenges/types';
  import { playMoveSound, playSound, unlockAudio } from '$lib/sound';
  import { pieceSet, boardTheme } from '$lib/stores/progress';
  import { coachParagraphs } from '$lib/courses/coachCopy';
  import '$lib/chessground.base.css';
  import '$lib/chessground.cburnett.css';
  import '$lib/chessground.custom.css';
  import '$lib/styles/board-theme.css';

  export let item: SafeOrBlunderItem;
  /** The lesson the drill comes from, named in the panel. */
  export let lessonTitle: string;
  export let isLast = false;
  /** Its place in the Mastery Test ("2 of 31"), when the test is counted that way. */
  export let number: number | null = null;
  export let total: number | null = null;

  const dispatch = createEventDispatcher<{ done: { solved: boolean } }>();
  const engine = createTrainerEngine();
  const delay = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

  // call: choose Safe / Blunder · refute: play the punishing move ·
  // busy: a move is playing · right / wrong: the round is over.
  type Stage = 'call' | 'refute' | 'busy' | 'right' | 'wrong';
  let stage: Stage = 'call';
  let boardEl: HTMLDivElement | null = null;
  let mounted = false;
  let wrongText = '';
  let answerLine = '';

  $: moverName = item.moverSide === 'white' ? 'White' : 'Black';
  $: refuter = (item.moverSide === 'white' ? 'black' : 'white') as 'white' | 'black';
  $: proposedSan = sanOf(item.fen, item.proposedMove);

  function sanOf(fen: string, uci: string): string {
    try {
      return new Chess(fen).move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] }).san;
    } catch {
      return uci;
    }
  }

  function showCall() {
    engine.setOrientation(item.moverSide);
    engine.cancelPremove();
    engine.loadFen(item.fen);
    engine.setAutoArrowsAndSquares([{ orig: item.proposedMove.slice(0, 2), dest: item.proposedMove.slice(2, 4), brush: 'g' }], []);
    engine.syncBoard();
    engine.disableUserMoves();
  }

  function play(uci: string): boolean {
    const before = engine.getFen();
    const [from, to, promotion] = [uci.slice(0, 2), uci.slice(2, 4), uci[4]];
    if (!engine.applyMoveToGame(from, to, promotion)) { engine.revertToCurrent(); return false; }
    engine.syncBoard([from as any, to as any]);
    playMoveSound(before, from, to, promotion);
    return true;
  }

  function finish(solved: boolean, text = '') {
    stage = solved ? 'right' : 'wrong';
    wrongText = text;
    engine.disableUserMoves();
    playSound(solved ? 'success' : 'fail');
  }

  async function makeCall(call: 'safe' | 'blunder') {
    if (stage !== 'call') return;
    unlockAudio();
    if (!gradeCall(item, call)) {
      // Show the right answer: for a blunder, play it and its refutation.
      answerLine = item.verdict === 'safe'
        ? `${proposedSan} was safe: it keeps the result.`
        : item.refutation
          ? `${proposedSan} was a blunder. ${refuter === 'white' ? 'White' : 'Black'} punishes it with ${sanOf(afterProposed(), item.refutation.solution)}.`
          : `${proposedSan} was a blunder.`;
      finish(false, item.failText);
      if (item.verdict === 'blunder') {
        engine.setAutoArrowsAndSquares([], []);
        play(item.proposedMove);
        if (item.refutation) {
          await delay(600);
          if ((stage as Stage) === 'wrong') play(item.refutation.solution);
        }
      }
      return;
    }
    if (item.verdict === 'safe' || !item.refutation) {
      if (item.verdict === 'blunder') { engine.setAutoArrowsAndSquares([], []); play(item.proposedMove); }
      finish(true);
      return;
    }
    // Blunder spotted: play it, turn the board, and prove it. As in the
    // arcade mode, the call only counts once the refutation is played.
    stage = 'busy';
    engine.setAutoArrowsAndSquares([], []);
    play(item.proposedMove);
    await delay(350);
    stage = 'refute';
    engine.setOrientation(refuter);
    engine.enableUserMoves();
  }

  function afterProposed(): string {
    const chess = new Chess(item.fen);
    try { chess.move({ from: item.proposedMove.slice(0, 2), to: item.proposedMove.slice(2, 4), promotion: item.proposedMove[4] }); } catch { /* fen stays */ }
    return chess.fen();
  }

  function onUserMove(orig: string, dest: string) {
    if (stage !== 'refute' || !item.refutation) return;
    engine.disableUserMoves();
    // Refutations that promote are listed with their piece; queen is the
    // only one a refutation here ever needs.
    const piece = new Chess(engine.getFen()).get(orig as Parameters<Chess['get']>[0]);
    const promotion = piece?.type === 'p' && (dest[1] === '8' || dest[1] === '1') ? 'q' : '';
    const uci = orig + dest + promotion;
    if (!play(uci)) { engine.enableUserMoves(); return; }
    if (!validatePosition(engine.getFen()).valid) { engine.revertToCurrent(); engine.enableUserMoves(); return; }
    if (gradeRefutation(item, uci)) {
      finish(true);
    } else {
      answerLine = `The punishing move was ${sanOf(afterProposed(), item.refutation.solution)}.`;
      finish(false, item.refutation.failText);
    }
  }

  onMount(async () => {
    await tick();
    if (!boardEl) return;
    engine.mount(boardEl, (orig, dest) => onUserMove(orig, dest));
    engine.setPremoveEnabled(false);
    mounted = true;
    showCall();
  });
  onDestroy(() => { if (mounted) engine.destroy(); });
</script>

<div class="arena">
  <section class="board-column" aria-label="Position">
    <div class="board-square" class:pieces-custom={$pieceSet === 'custom'} class:board-brown={$boardTheme === 'brown'} class:board-blue={$boardTheme === 'blue'} class:board-pink={$boardTheme === 'pink'}>
      <Board bind:el={boardEl} success={stage === 'right'} failed={stage === 'wrong'} />
    </div>
  </section>

  <section class="panel" aria-label="Safe or Blunder">
    <div class="head"><span class="tag">Safe or Blunder</span><span class="from">From {lessonTitle}{#if number && total} · {number} of {total}{/if}</span></div>

    {#if stage === 'call' || stage === 'busy'}
      <div class="message">
        <h1>{moverName} plays {proposedSan}.</h1>
        <p>Safe, or a blunder that changes the result?</p>
      </div>
      <div class="calls">
        <button class="call safe" disabled={stage !== 'call'} on:click={() => makeCall('safe')}>Safe</button>
        <button class="call blunder" disabled={stage !== 'call'} on:click={() => makeCall('blunder')}>Blunder</button>
      </div>
    {:else if stage === 'refute'}
      <div class="message">
        <h1>Right, it's a blunder.</h1>
        <p>Now prove it: play the move that punishes {proposedSan}.</p>
      </div>
    {:else}
      <div class="message" class:success={stage === 'right'} class:failed={stage === 'wrong'} role="status">
        {#if stage === 'right'}
          <h1>{item.verdict === 'safe' ? 'Correct, it was safe' : 'Correct, punished'}</h1>
          {#each coachParagraphs(item.explanation) as paragraph}<p>{paragraph}</p>{/each}
        {:else}
          <h1>Not quite</h1>
          {#if answerLine}<p><strong>{answerLine}</strong></p>{/if}
          {#each coachParagraphs(wrongText) as paragraph}<p>{paragraph}</p>{/each}
        {/if}
      </div>
      <button class="primary" on:click={() => dispatch('done', { solved: stage === 'right' })}>{isLast ? 'See your result →' : 'Next position →'}</button>
    {/if}
  </section>
</div>

<style>
  /* Same frame as SessionPlayer, so switching to the bonus round doesn't move the board. */
  .arena{--stage-size:min(85vh,calc(100vw - 472px));width:calc(var(--stage-size) + 440px);margin:auto;display:grid;grid-template-columns:var(--stage-size) 440px;overflow:hidden;border-radius:4px;background:#262421;font-family:Inter,sans-serif}
  .board-column{display:flex;box-sizing:border-box;height:var(--stage-size);align-items:center;justify-content:center;padding:30px 0 30px 60px;background:#161512}
  .board-square{position:relative;width:100%;max-height:100%;aspect-ratio:1;background:#171612}
  .panel{display:flex;box-sizing:border-box;height:var(--stage-size);min-width:0;flex-direction:column;gap:14px;padding:20px;overflow-y:auto;background:#181714;color:#eeeae3}
  .head{display:flex;flex-direction:column;gap:4px}
  .tag{width:fit-content;padding:4px 10px;border-radius:999px;background:rgba(250,204,21,.12);box-shadow:inset 0 0 0 1px rgba(250,204,21,.35);color:#facc15;font-size:.72rem;font-weight:900;letter-spacing:.04em}
  .from{color:#8f8b84;font-size:.78rem;font-weight:700}
  .message{padding:20px;border-radius:14px;background:#1d1c18;border:1px solid #302e28}
  .message h1{margin:0 0 9px;font-size:1.7rem;line-height:1.15;letter-spacing:-.02em;color:#f5f3ee}
  .message p{margin:6px 0;color:#b7b2a9;line-height:1.55}
  .message strong{color:#f1efe9}
  .message.success{border-color:#2f5938;background:#152016}
  .message.failed{border-color:#6b2d2d;background:#211515}
  .calls{display:grid;grid-template-columns:1fr 1fr;gap:10px}
  .call{padding:16px;border-radius:12px;border:1px solid;font:inherit;font-size:1.05rem;font-weight:900;cursor:pointer}
  .call:disabled{opacity:.5;cursor:default}
  .call.safe{border-color:rgba(68,204,68,.45);background:#132a19;color:#8ce88f}
  .call.safe:hover:not(:disabled){background:#173520}
  .call.blunder{border-color:rgba(239,68,68,.45);background:#2a1414;color:#ff8a8a}
  .call.blunder:hover:not(:disabled){background:#361919}
  .primary{box-sizing:border-box;width:100%;margin-top:auto;border:0;border-radius:11px;padding:13px 16px;background:#43c76a;color:#06140a;font:inherit;font-weight:900;cursor:pointer}
  .primary:hover{background:#56d67d}
  @media(max-width:1000px){
    .arena{--mobile-panel-height:clamp(250px,34svh,290px);--mobile-arena-size:min(100vw,calc(100svh - 58px - var(--mobile-panel-height) - 12px));width:max(280px,var(--mobile-arena-size));max-width:min(100%,480px);grid-template-columns:minmax(0,1fr);border-radius:0}
    /* Phones: panel on top, board at the bottom, like every other mode. */
    .board-column{order:2;height:auto;padding:12px}
    .panel{order:1;height:var(--mobile-panel-height);padding:12px 16px}
    .message{flex:1 1 auto;min-height:0;overflow-y:auto;padding:14px}
    .message h1{font-size:1.3rem}
    .primary{flex:none;height:40px;padding-top:0;padding-bottom:0}
  }
  @media(max-width:640px){
    .arena{width:min(100%,var(--mobile-arena-size));background:#0a0a09}
    .board-column{padding:8px;background:#0a0a09}
    .panel{padding:10px 12px;gap:10px;background:#0a0a09}
  }
</style>
