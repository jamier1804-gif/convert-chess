<script lang="ts">
  import MiniBoard from '$lib/components/MiniBoard.svelte';

  export let title: string;
  export let description: string;
  export let startFen: string | null = null; // first available course's first line
  export let coursesTotal: number;
  export let coursesAvailable: number;
  export let linesLearned: number = 0;
  export let linesTotal: number = 0;
  export let href: string;

  $: pct = linesTotal > 0 ? Math.round((linesLearned / linesTotal) * 100) : 0;
</script>

<a class="track-card" {href}>
  <div class="tc-board">
    {#if startFen}
      <MiniBoard fen={startFen} size={96} />
    {:else}
      <div class="tc-board-placeholder">♜</div>
    {/if}
  </div>
  <div class="tc-body">
    <h3 class="tc-title">{title}</h3>
    <p class="tc-desc">{description}</p>
    <div class="tc-foot">
      <span class="tc-meta">{coursesAvailable} of {coursesTotal} courses available</span>
      <div class="tc-bar"><span class="tc-bar-fill" style="width: {pct}%"></span></div>
      <span class="tc-cta">Explore →</span>
    </div>
  </div>
</a>

<style>
  .track-card {
    display: flex;
    gap: 16px;
    padding: 18px;
    border-radius: 16px;
    border: 1px solid #2b2925;
    background: linear-gradient(158deg, #1d1c19, #151310);
    text-decoration: none;
    color: inherit;
    transition: border-color 0.18s ease, transform 0.18s ease;
  }
  .track-card:hover {
    border-color: color-mix(in srgb, #60a5fa 40%, #2b2925);
    transform: translateY(-2px);
  }
  .tc-board {
    flex-shrink: 0;
    width: 96px;
    height: 96px;
    border-radius: 8px;
    overflow: hidden;
    box-shadow: 0 4px 14px rgba(0, 0, 0, 0.4);
  }
  .tc-board-placeholder {
    width: 100%;
    height: 100%;
    display: grid;
    place-items: center;
    background: #4a5247;
    color: #b8c4a8;
    font-size: 2.4rem;
  }
  .tc-body { min-width: 0; flex: 1; display: flex; flex-direction: column; gap: 6px; }
  .tc-title { margin: 0; font-size: 1.05rem; font-weight: 800; color: #f2f0ec; letter-spacing: -0.01em; }
  .tc-desc { margin: 0; color: #918e86; font-size: 0.83rem; line-height: 1.5; flex: 1; }
  .tc-foot { display: flex; flex-direction: column; gap: 6px; margin-top: 4px; }
  .tc-meta { align-self: flex-end; font-size: 0.68rem; color: #6f6c66; font-weight: 600; }
  .tc-bar { height: 4px; border-radius: 999px; background: #26252280; overflow: hidden; }
  .tc-bar-fill { display: block; height: 100%; background: #60a5fa; border-radius: 999px; transition: width 0.3s ease; }
  .tc-cta { font-size: 0.82rem; font-weight: 800; color: #93c5fd; }

  @media (max-width: 560px) {
    .track-card { flex-direction: column; }
    .tc-board { align-self: flex-start; }
  }
</style>
