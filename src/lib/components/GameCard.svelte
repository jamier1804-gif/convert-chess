<script lang="ts">
  // One training-mode card, rendered from the shared registry (skills.ts).
  // Vertical layout: accent-tinted icon tile, title, muted description,
  // "Play now" CTA pinned to the bottom. `game.accent` drives the icon, the
  // score pill, the CTA colour and the hover glow.
  import type { GameDef } from '$lib/data/skills';
  import { track } from '$lib/analytics';
  import { LADDER_LEVELS, ladderLabel, requiresPremium, type LadderLevel } from '$lib/arcade/ladder';
  import { isPremium } from '$lib/stores/tier';
  import { showFeaturePaywall } from '$lib/stores/paywall';

  export let game: GameDef;
  /** Personal-best pill, e.g. "1005 pts" / "9 solved". null (not played yet) → none. */
  export let stat: string | null = null;
  /** Render the stat as a streak with our own vector flame, never a platform emoji. */
  export let statFlame = false;
  /** Ladder progress: the levels cleared and the one to play next. */
  export let ladder: { cleared: LadderLevel[]; current: LadderLevel } | null = null;
  /** Optional wording for modes with a fixed cadence, such as the Daily. */
  export let playLabel: string | null = null;
  export let showFormat = true;
  $: allCleared = !!ladder && ladder.cleared.length === LADDER_LEVELS.length;
  // The free levels are all cleared: the card is the way to Premium.
  $: locked = !!ladder && !allCleared && requiresPremium(ladder.current) && !$isPremium;

  function onStart(event: MouseEvent) {
    if (locked) {
      event.preventDefault();
      track('ladder_premium_clicked', { mode: game.key, level: ladder?.current, from: 'arcade_card' });
      showFeaturePaywall('arcade_ladder');
      return;
    }
    if (game.key === 'daily') {
      track('daily_card_clicked', { from: 'arcade' });
      return;
    }
    track('mode_card_clicked', {
      game_key: game.key,
      game_type: game.gameType,
      produces_evidence: game.producesReliableEvidence,
    });
  }
</script>

<a
  href={game.route}
  class="game-card"
  style="--accent: {game.accent}"
  data-sveltekit-preload-data="hover"
  data-game={game.key}
  on:click={onStart}
>
  <span class="card-pattern" aria-hidden="true"></span>
  <svg class="card-art" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    {@html game.icon}
  </svg>
  <div class="card-top">
    <div class="icon-wrap">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        {@html game.icon}
      </svg>
    </div>
    {#if stat}
      <span class="stat" aria-label={statFlame ? `${stat} day Daily Endgame streak` : stat}>
        {#if statFlame}
          <svg class="stat-flame" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.1.2-2.2.6-3.3.7.3 1.2.9 1.9 1.8z" fill="currentColor" />
          </svg>
        {/if}
        {stat}
      </span>
    {/if}
  </div>

  <h3 class="name">{game.name}</h3>
  <p class="desc">{game.description}</p>

  {#if showFormat && ladder}
    <!-- The six levels written out: ticked when cleared, outlined where you are, dashed for Premium. -->
    <span class="format levels" aria-label={allCleared ? 'Every level cleared' : `Level ${ladderLabel(ladder.current)} is next; ${ladder.cleared.length} of ${LADDER_LEVELS.length} cleared`}>
      {#each LADDER_LEVELS as level}
        {@const done = ladder.cleared.includes(level)}
        <i class:done class:here={!allCleared && level === ladder.current} class:locked={!done && requiresPremium(level) && !$isPremium}>{done ? '✓ ' : ''}{ladderLabel(level)}</i>
      {/each}
    </span>
  {:else if showFormat}
    <span class="format">{game.format}</span>
  {/if}

  <span class="play">
    {playLabel ?? (locked && ladder ? `Unlock level ${ladderLabel(ladder.current)}` : ladder && !allCleared ? `Play level ${ladderLabel(ladder.current)}` : 'Play now')}
    <svg class="play-arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M5 12h14M13 6l6 6-6 6" />
    </svg>
  </span>
</a>

<style>
  .game-card {
    /* Lightened accent for text/links so every mode's "Play now" clears
       WCAG AA on the dark card (raw crimson/blue do not). */
    --accent-text: color-mix(in srgb, var(--accent) 66%, #fff);
    position: relative;
    display: flex;
    flex-direction: column;
    width: 100%;
    min-height: 226px;
    padding: 24px 24px 26px;
    border-radius: 20px;
    text-decoration: none;
    isolation: isolate;
    border: 1px solid #2b2925;
    background:
      radial-gradient(120% 82% at 0% 0%, color-mix(in srgb, var(--accent) 13%, transparent), transparent 55%),
      linear-gradient(158deg, #1d1c19, #151310);
    transition:
      transform 0.28s cubic-bezier(0.2, 0.7, 0.3, 1),
      border-color 0.28s ease,
      box-shadow 0.28s ease,
      background 0.28s ease;
    overflow: hidden;
  }

  .game-card > :not(.card-pattern):not(.card-art) { position: relative; z-index: 1; }
  .card-pattern {
    position: absolute;
    inset: 0;
    z-index: 0;
    opacity: .3;
    pointer-events: none;
    background-image: radial-gradient(circle, color-mix(in srgb, var(--accent) 24%, transparent) 1px, transparent 1.5px);
    background-size: 18px 18px;
    mask-image: linear-gradient(125deg, transparent 18%, #000 90%);
  }
  .card-art {
    position: absolute;
    z-index: 0;
    right: -24px;
    bottom: -28px;
    width: 156px;
    height: 156px;
    color: var(--accent);
    opacity: .075;
    pointer-events: none;
    transform: rotate(-9deg);
    transition: opacity .28s ease, transform .35s cubic-bezier(.2,.7,.3,1);
  }
  .game-card[data-game='countdown'] .card-art { right: -18px; bottom: -22px; transform: rotate(8deg); }
  .game-card[data-game='safe-or-blunder'] .card-art { transform: rotate(7deg); }
  .game-card[data-game='hold-the-draw'] .card-art { right: -16px; bottom: -34px; transform: rotate(-5deg); }

  .game-card:hover {
    transform: translateY(-5px) scale(1.012);
    border-color: color-mix(in srgb, var(--accent) 45%, #2c2a26);
    background:
      radial-gradient(120% 82% at 0% 0%, color-mix(in srgb, var(--accent) 17%, transparent), transparent 55%),
      linear-gradient(158deg, #242219, #191510);
    box-shadow:
      0 22px 48px -16px rgba(0, 0, 0, 0.65),
      0 0 42px -14px color-mix(in srgb, var(--accent) 55%, transparent);
  }
  .game-card:hover .card-art { opacity: .12; transform: rotate(-4deg) scale(1.04); }
  .game-card[data-game='countdown']:hover .card-art { transform: rotate(3deg) scale(1.04); }
  .game-card:focus-visible {
    outline: none;
    border-color: color-mix(in srgb, var(--accent) 60%, transparent);
    box-shadow: 0 0 0 3px color-mix(in srgb, var(--accent) 30%, transparent);
  }

  .card-top {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    margin-bottom: 18px;
  }

  .icon-wrap {
    width: 50px;
    height: 50px;
    flex-shrink: 0;
    border-radius: 14px;
    display: flex;
    align-items: center;
    justify-content: center;
    color: var(--accent);
    background: color-mix(in srgb, var(--accent) 15%, transparent);
    border: 1px solid color-mix(in srgb, var(--accent) 34%, transparent);
    transition: background 0.28s ease, transform 0.28s cubic-bezier(0.2, 0.7, 0.3, 1);
  }
  .game-card:hover .icon-wrap {
    background: color-mix(in srgb, var(--accent) 22%, transparent);
    transform: rotate(-4deg);
  }
  .icon-wrap svg { width: 26px; height: 26px; }

  .stat {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    flex-shrink: 0;
    font-size: 0.66rem;
    font-weight: 800;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    white-space: nowrap;
    padding: 5px 11px;
    border-radius: 999px;
    color: color-mix(in srgb, var(--accent) 62%, #fff);
    background: color-mix(in srgb, var(--accent) 15%, transparent);
    border: 1px solid color-mix(in srgb, var(--accent) 32%, transparent);
  }
  .stat-flame { width: 13px; height: 13px; flex: none; color: #ff8800; }

  .name {
    margin: 0 0 8px;
    font-size: 1.26rem;
    font-weight: 800;
    letter-spacing: -0.015em;
    color: #f4f3f0;
  }

  .desc {
    margin: 0;
    font-size: 0.9rem;
    line-height: 1.56;
    color: #aeaaa1;
  }

  .format {
    display: inline-flex;
    align-self: flex-start;
    margin-top: 16px;
    color: #858179;
    font-size: .68rem;
    font-weight: 800;
    letter-spacing: .04em;
    text-transform: uppercase;
  }

  .levels { display: flex; flex-wrap: wrap; gap: 3px; text-transform: none; letter-spacing: 0; }
  .levels i { padding: 3px 5px; border: 1px solid #34322c; border-radius: 6px; color: #77736c; font-style: normal; font-size: .68rem; font-weight: 800; font-variant-numeric: tabular-nums; }
  .levels i.done { border-color: color-mix(in srgb, var(--accent) 45%, transparent); background: color-mix(in srgb, var(--accent) 14%, transparent); color: var(--accent-text); }
  .levels i.here { border-color: var(--accent-text); color: #f5f3ee; }
  .levels i.locked { border-style: dashed; opacity: .5; }

  .play {
    display: inline-flex;
    align-items: center;
    gap: 7px;
    align-self: flex-start;
    margin-top: auto;
    padding: 9px 13px;
    border: 1px solid color-mix(in srgb, var(--accent) 28%, transparent);
    border-radius: 9px;
    background: color-mix(in srgb, var(--accent) 9%, transparent);
    font-size: 0.83rem;
    font-weight: 700;
    letter-spacing: 0.01em;
    color: var(--accent-text);
    transition: background .2s ease, border-color .2s ease;
  }
  .play-arrow {
    width: 15px;
    height: 15px;
    transition: transform 0.28s cubic-bezier(0.2, 0.7, 0.3, 1);
  }
  .game-card:hover .play-arrow { transform: translateX(4px); }
  .game-card:hover .play { background:color-mix(in srgb,var(--accent) 15%,transparent);border-color:color-mix(in srgb,var(--accent) 42%,transparent); }

  @media (prefers-reduced-motion: reduce) {
    .game-card, .game-card:hover, .icon-wrap, .play-arrow { transition: none; transform: none; }
  }

  /* Phones: a compact row like the course cards — icon on the left, the
     name/score/description/CTA stacked beside it. */
  @media (max-width: 560px) {
    .game-card {
      display: grid;
      grid-template-columns: 44px minmax(0, 1fr) auto;
      grid-template-areas:
        "icon name stat"
        "icon desc desc"
        "icon format format"
        "icon play play";
      column-gap: 14px;
      row-gap: 2px;
      align-items: center;
      min-height: 0;
      padding: 12px 14px;
      border-radius: 14px;
    }
    .game-card:hover { transform: none; }
    .card-art { right: -14px; bottom: -24px; width: 112px; height: 112px; opacity: .055; }
    .card-pattern { opacity: .2; }
    .card-top { display: contents; }
    .icon-wrap { grid-area: icon; align-self: start; width: 44px; height: 44px; border-radius: 12px; }
    .icon-wrap svg { width: 22px; height: 22px; }
    .stat { grid-area: stat; padding: 3px 8px; font-size: 0.6rem; }
    .name { grid-area: name; margin: 0; font-size: 1rem; }
    .desc { grid-area: desc; font-size: 0.82rem; line-height: 1.4; }
    .format { grid-area:format;margin-top:5px;font-size:.6rem; }
    .play { grid-area: play; margin-top: 7px; padding:7px 10px; font-size: 0.78rem; }
  }
</style>
