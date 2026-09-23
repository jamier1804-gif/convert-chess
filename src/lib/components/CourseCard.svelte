<script lang="ts">
  import MiniBoard from '$lib/components/MiniBoard.svelte';

  export let title: string;
  export let description: string;
  export let startFen: string;
  export let linesTotal: number;
  export let linesLearned: number = 0; // lines with Learn completed
  export let href: string;
  export let ctaLabel: string = 'Start learning';
  export let badge: string | null = null; // e.g. 'New'
  export let completed: boolean = false;
  export let locked: boolean = false;

  $: pct = linesTotal > 0 ? Math.round((linesLearned / linesTotal) * 100) : 0;
</script>

<a class="course-card" class:locked href={locked ? '/pricing' : href}>
  <div class="cc-board">
    <MiniBoard fen={startFen} size={148} />
  </div>
  <div class="cc-body">
    <div class="cc-head">
      <h3 class="cc-title">{title}</h3>
      {#if completed}<span class="cc-complete" aria-label="Course completed">✓</span>{/if}
      {#if locked}<span class="cc-badge premium">Premium</span>{/if}
      {#if badge}<span class="cc-badge">{badge}</span>{/if}
    </div>
    <p class="cc-desc">{description}</p>
    <div class="cc-foot">
      <span class="cc-lines">{linesTotal} {linesTotal === 1 ? 'line' : 'lines'} total</span>
      <div class="cc-bar"><span class="cc-bar-fill" style="width: {pct}%"></span></div>
      <span class="cc-cta">{locked ? 'Unlock course' : ctaLabel} →</span>
    </div>
  </div>
</a>

<style>
  .course-card {
    display: flex;
    gap: 24px;
    padding: 26px;
    border-radius: 18px;
    border: 1px solid #2b2925;
    background: linear-gradient(158deg, #1d1c19, #151310);
    text-decoration: none;
    color: inherit;
    transition: border-color 0.18s ease, transform 0.18s ease;
  }
  .course-card:hover {
    border-color: color-mix(in srgb, #44cc44 55%, #2b2925);
    transform: translateY(-2px);
  }
  .course-card.locked .cc-board,
  .course-card.locked .cc-desc,
  .course-card.locked .cc-lines { opacity: 0.72; }
  .cc-board {
    flex-shrink: 0;
    border-radius: 10px;
    overflow: hidden;
    box-shadow: 0 4px 14px rgba(0, 0, 0, 0.4);
  }
  .cc-body {
    min-width: 0;
    flex: 1;
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  .cc-head { display: flex; align-items: center; gap: 8px; }
  .cc-title {
    margin: 0;
    font-size: 1.3rem;
    font-weight: 800;
    color: #f2f0ec;
    letter-spacing: -0.01em;
  }
  .cc-badge {
    font-size: 0.6rem;
    font-weight: 900;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    color: #06140a;
    background: #f5c542;
    padding: 3px 8px;
    border-radius: 999px;
  }
  .cc-badge.premium {
    background: #44cc44;
    box-shadow: 0 0 14px rgba(68, 204, 68, 0.22);
  }
  .cc-complete {
    width: 24px; height: 24px; flex-shrink: 0; display: grid; place-items: center;
    border-radius: 50%; background: #43c76a; color: #06140a; font-size: 0.82rem; font-weight: 1000;
  }
  .cc-desc {
    margin: 0;
    color: #918e86;
    font-size: 0.95rem;
    line-height: 1.55;
    flex: 1;
  }
  .cc-foot {
    display: flex;
    flex-direction: column;
    gap: 8px;
    margin-top: 4px;
  }
  .cc-lines {
    align-self: flex-end;
    font-size: 0.74rem;
    color: #6f6c66;
    font-weight: 600;
  }
  .cc-bar {
    height: 5px;
    border-radius: 999px;
    background: #26252280;
    overflow: hidden;
  }
  .cc-bar-fill {
    display: block;
    height: 100%;
    background: #44cc44;
    border-radius: 999px;
    transition: width 0.3s ease;
  }
  .course-card:has(.cc-complete) .cc-bar-fill { background: #43c76a; }
  .cc-cta {
    font-size: 0.92rem;
    font-weight: 800;
    color: #62db84;
  }

  @media (max-width: 560px) {
    .course-card { flex-direction: column; }
    .cc-board { align-self: flex-start; }
  }
</style>
