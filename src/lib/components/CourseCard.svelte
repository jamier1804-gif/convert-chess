<script lang="ts">
  import MiniBoard from "$lib/components/MiniBoard.svelte";

  export let title: string;
  export let description: string;
  export let startFen: string | null = null;
  export let linesTotal: number = 1;
  export let linesLearned: number = 0; // lines with Learn completed
  export let href: string;
  export let ctaLabel: string = "Start learning";
  export let badge: string | null = null; // e.g. 'New'
  export let completed: boolean = false;
  export let locked: boolean = false;
  export let comingSoon: boolean = false;
  export let progressLabel: string | null = null;

  $: pct = linesTotal > 0 ? Math.round((linesLearned / linesTotal) * 100) : 0;
</script>

<a
  class="course-card"
  class:locked
  class:coming-soon={comingSoon}
  href={comingSoon ? undefined : locked ? "/pricing" : href}
  aria-disabled={comingSoon}
  data-sveltekit-preload-data="hover"
>
  <div class="cc-board">
    {#if startFen}
      <MiniBoard fen={startFen} size={148} />
    {:else}
      <span class="cc-placeholder" aria-hidden="true"></span>
    {/if}
  </div>
  <div class="cc-body">
    <div class="cc-head">
      <h3 class="cc-title">{title}</h3>
      {#if completed}
        <span class="cc-complete" aria-label="Lesson completed">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="m4.5 12.5 4.5 4.5L19.5 6.5" />
          </svg>
        </span>
      {/if}
      {#if locked}<span class="cc-badge premium">Premium</span>{/if}
      {#if comingSoon}<span class="cc-badge soon">Coming soon</span>{/if}
      {#if badge}<span class="cc-badge">{badge}</span>{/if}
    </div>
    <p class="cc-desc">{description}</p>
    <div class="cc-foot">
      <span class="cc-lines"
        >{progressLabel ??
          `${linesTotal} ${linesTotal === 1 ? "line" : "lines"} total`}</span
      >
      <div class="cc-bar">
        <span class="cc-bar-fill" style="width: {pct}%"></span>
      </div>
      <span class="cc-cta"
        >{comingSoon
          ? "Coming soon"
          : locked
            ? `Learn ${title}`
            : ctaLabel}{comingSoon ? "" : " →"}</span
      >
      {#if locked}<span class="cc-trial-note">Free for 7 days with Premium.</span>{/if}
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
    transition:
      border-color 0.18s ease,
      transform 0.18s ease;
  }
  .course-card:hover {
    border-color: color-mix(in srgb, #44cc44 55%, #2b2925);
    transform: translateY(-2px);
  }
  .course-card.coming-soon {
    cursor: default;
    opacity: 0.68;
  }
  .course-card.coming-soon:hover {
    border-color: #2b2925;
    transform: none;
  }
  .course-card.locked .cc-board,
  .course-card.locked .cc-desc,
  .course-card.locked .cc-lines {
    opacity: 0.72;
  }
  .cc-board {
    flex-shrink: 0;
    border-radius: 10px;
    overflow: hidden;
    box-shadow: 0 4px 14px rgba(0, 0, 0, 0.4);
  }
  .cc-placeholder {
    width: 148px;
    height: 148px;
    display: grid;
    place-items: center;
    background:
      linear-gradient(
        45deg,
        #211f1c 25%,
        transparent 25%,
        transparent 75%,
        #211f1c 75%
      ),
      linear-gradient(45deg, #211f1c 25%, #191815 25%, #191815 75%, #211f1c 75%);
    background-position:
      0 0,
      18px 18px;
    background-size: 36px 36px;
  }
  .cc-body {
    min-width: 0;
    flex: 1;
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  .cc-head {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 8px;
  }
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
  .cc-badge.soon {
    color: #d2cec5;
    background: #38352f;
  }
  .cc-complete {
    width: 25px;
    height: 25px;
    flex-shrink: 0;
    display: grid;
    place-items: center;
    border: 1.5px solid currentColor;
    border-radius: 50%;
    background: rgba(68, 204, 68, 0.07);
    color: #65f58c;
    box-shadow:
      inset 0 0 7px rgba(101, 245, 140, 0.08),
      0 0 8px rgba(68, 204, 68, 0.25);
    filter:
      drop-shadow(0 0 3px rgba(101, 245, 140, 0.55))
      drop-shadow(0 0 7px rgba(68, 204, 68, 0.25));
  }
  .cc-complete svg {
    width: 16px;
    height: 16px;
    overflow: visible;
  }
  .cc-complete path {
    fill: none;
    stroke: currentColor;
    stroke-width: 2.75;
    stroke-linecap: round;
    stroke-linejoin: round;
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
  .course-card:has(.cc-complete) .cc-bar-fill {
    background: #43c76a;
  }
  .course-card.coming-soon .cc-bar {
    visibility: hidden;
  }
  .cc-cta {
    font-size: 0.92rem;
    font-weight: 800;
    color: #62db84;
  }
  .cc-trial-note { color: #77736c; font-size: .72rem; }

  /* Phones: a compact row (thumbnail beside the text) so a whole track fits
     in a couple of screens instead of one tall card per screen. */
  @media (max-width: 560px) {
    .course-card {
      gap: 14px;
      padding: 12px;
      border-radius: 14px;
      align-items: center;
    }
    .cc-board {
      border-radius: 6px;
    }
    .cc-board :global(.mini-board),
    .cc-placeholder {
      width: 84px !important;
      height: 84px !important;
    }
    .cc-placeholder {
      background-size: 21px 21px;
      background-position:
        0 0,
        10.5px 10.5px;
    }
    .cc-body {
      gap: 4px;
    }
    .cc-head {
      gap: 6px;
    }
    .cc-title {
      font-size: 1rem;
      line-height: 1.25;
    }
    .cc-complete {
      width: 20px;
      height: 20px;
    }
    .cc-complete svg {
      width: 13px;
      height: 13px;
    }
    .cc-desc {
      font-size: 0.82rem;
      line-height: 1.4;
      display: -webkit-box;
      -webkit-line-clamp: 2;
      line-clamp: 2;
      -webkit-box-orient: vertical;
      overflow: hidden;
    }
    .cc-foot {
      flex-direction: row;
      align-items: center;
      gap: 10px;
      margin-top: 2px;
    }
    .cc-lines,
    .cc-bar {
      display: none;
    }
    .cc-cta {
      font-size: 0.82rem;
    }
  }
</style>
