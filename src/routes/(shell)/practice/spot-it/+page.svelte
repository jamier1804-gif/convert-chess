<script lang="ts">
  // Spot It: the strategy features (weak pawns, outposts, open files, bad bishops) in real games, one click each.
  import { onMount } from 'svelte';
  import SpotPlayer from '$lib/components/tactics/SpotPlayer.svelte';
  import ShellIcon from '$lib/components/redesign/ShellIcon.svelte';
  import { shellEvent } from '$lib/redesign/events';
  import { PUZZLE_SUBJECTS } from '$lib/tactics/registry';
  import type { SpotQuestion } from '$lib/strategy/detect';

  const ROUNDS = 10;
  type Question = SpotQuestion & { id: string };
  type Stage = 'loading' | 'ready' | 'play' | 'over' | 'error';

  let stage = $state<Stage>('loading');
  let pool: Question[] = [];
  let questions = $state<Question[]>([]);
  let result = $state({ solved: 0, firstTry: 0 });

  const shuffle = <T,>(list: T[]) => [...list].sort(() => Math.random() - 0.5);

  onMount(async () => {
    try {
      const ids = [...new Set(PUZZLE_SUBJECTS.strategy.courses.flatMap((c) => c.lessons.flatMap((l) => (l.spot ? [l.spot] : []))))];
      const lists = await Promise.all(ids.map(async (id) => {
        const response = await fetch(`/pools/strategy/${id}.json`);
        if (!response.ok) throw new Error(id);
        return shuffle(((await response.json()).questions as Question[]));
      }));
      pool = lists.flat();
      if (pool.length < ROUNDS) throw new Error('empty');
      // Kept for dealing evenly: one list per kind of weakness.
      kinds = lists;
      stage = 'ready';
    } catch { stage = 'error'; }
  });
  let kinds: Question[][] = [];

  function start() {
    const lists = kinds.map((l) => shuffle(l));
    const picked: Question[] = [];
    for (let i = 0; picked.length < ROUNDS && i < ROUNDS * 10; i++) {
      const q = lists[i % lists.length].pop();
      if (q) picked.push(q);
    }
    questions = shuffle(picked);
    stage = 'play';
    shellEvent('spot_it_started', 'strategy');
  }
  function finished(r: { solved: number; firstTry: number }) { result = r; stage = 'over'; shellEvent('spot_it_finished', 'strategy'); }
</script>

<svelte:head><title>Spot It | ConvertChess</title></svelte:head>

<div class="page s-strategy">
  <a class="back" href="/practice"><ShellIcon name="back" size={16} /> Practice</a>

  {#if stage === 'loading'}
    <p class="note">Loading positions…</p>
  {:else if stage === 'error'}
    <div class="card ui-card"><strong>The positions couldn't be loaded.</strong><p>Please refresh the page and try again.</p></div>
  {:else if stage === 'ready' || stage === 'over'}
    <section class="card ui-card">
      <span class="ui-eyebrow">Strategy · Spot It</span>
      {#if stage === 'over'}
        <h1 class="ui-h1">{result.firstTry} of {ROUNDS} first time</h1>
        <p>You found all {result.solved}. Seeing the weakness is the first step of every plan.</p>
      {:else}
        <h1 class="ui-h1">Can you see the weakness?</h1>
        <p>{ROUNDS} real positions. Each asks you to click one feature: an isolated pawn, an outpost, an open file and more.</p>
      {/if}
      <button class="ui-btn" onclick={start}>{stage === 'over' ? 'Play again' : 'Start'} →</button>
      <a class="again" href="/learn?subject=strategy#courses">Learn the ideas first</a>
    </section>
  {:else}
    {#key questions}<SpotPlayer {questions} onfinish={finished} />{/key}
  {/if}
</div>

<style>
  .page { max-width: 980px; }
  .back { display: inline-flex; align-items: center; gap: 7px; margin-bottom: 20px; color: var(--muted); font-size: 12px; font-weight: 850; }
  .back:hover { color: var(--text); }
  .note { color: var(--muted); }
  .card { display: grid; gap: 14px; max-width: 560px; padding: 28px; }
  .card p { margin: 0; color: var(--muted); font-size: 16px; line-height: 1.55; }
  .card .ui-btn { justify-self: start; margin-top: 8px; }
  .again { justify-self: start; color: var(--muted); font-size: 13px; font-weight: 800; }
</style>
