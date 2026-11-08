<script lang="ts">
  import ArcadeIcon from '$lib/components/ArcadeIcon.svelte';
  // Reusable start screen shown before a mode begins: icon, name, objective,
  // how-to-play rules and the player's personal best. Dispatches `start` when
  // the play button is pressed. Rendered as a full-page overlay so it drops
  // into any game with no layout changes.
  import { createEventDispatcher, onMount } from 'svelte';
  import type { GameDef, GameKey } from '$lib/data/skills';
  import { currentUser } from '$lib/stores/auth';
  import { authedFetch } from '$lib/authedFetch';
  import { getGuestRunsRemaining, guestDailyLimit } from '$lib/arcadeSession';
  import { FREE_RUNS_PER_MODE_PER_DAY } from '$lib/limits';
  import LadderStrip from '$lib/components/arcade/LadderStrip.svelte';
  import { CLEAR_RULES, ladderLabel, type LadderLevel, type LadderMode } from '$lib/arcade/ladder';

  export let game: Pick<GameDef, 'key' | 'name' | 'accent' | 'icon' | 'objective'>;
  export let rules: string[] = [];
  export let rulesTitle = 'How to play';
  export let bestLabel: string | null = null;
  export let bestSubLabel = 'Best score';
  export let playLabel = 'Play';
  export let disabled = false;
  /** Set true while the parent's start handler is awaiting the quota/session
      check — shows a spinner instead of leaving the button looking frozen
      for the ~1-2s round trip. Distinct from `disabled` (e.g. engine still
      loading): loading also disables the button, but swaps the label. */
  export let loading = false;
  export let note: string | null = null;
  /** Optional free allowance shown before starting an actual charged run.
      The free first-visit check-up deliberately passes null. */
  export let freeRunsMode: GameKey | null = null;
  /** A ladder mode: shows its levels, and the goal at `ladderLevel`. Picking a level dispatches `level`. */
  export let ladderMode: LadderMode | null = null;
  export let ladderLevel: LadderLevel | null = null;

  let freeRunsRemaining: number | null = null;
  let freeRunsLimit = FREE_RUNS_PER_MODE_PER_DAY;
  let premiumRuns = false;

  onMount(() => {
    if (!freeRunsMode) return;
    let active = true;
    let requestId = 0;

    const unsubscribe = currentUser.subscribe((user) => {
      const id = ++requestId;
      if (user === undefined) return; // Supabase is still restoring sign-in.
      if (!user) {
        premiumRuns = false;
        freeRunsLimit = guestDailyLimit(freeRunsMode!);
        freeRunsRemaining = getGuestRunsRemaining(freeRunsMode!);
        return;
      }

      // Only the service-role API can read the authenticated user's actual
      // per-mode counter; never guess from browser storage.
      freeRunsRemaining = null;
      void (async () => {
        try {
          const res = await authedFetch(`/api/arcade/session?mode=${encodeURIComponent(freeRunsMode!)}`, { cache: 'no-store' });
          if (!res.ok) return;
          const state = await res.json();
          if (!active || id !== requestId) return;
          premiumRuns = state.tier === 'premium';
          freeRunsLimit = typeof state.limit === 'number' ? state.limit : FREE_RUNS_PER_MODE_PER_DAY;
          freeRunsRemaining = typeof state.remaining === 'number' ? state.remaining : null;
        } catch { /* Optional allowance display must never prevent starting. */ }
      })();
    });

    return () => { active = false; unsubscribe(); };
  });
  /** Where the back link goes, and what it says. */
  export let backHref = '/';
  export let backLabel = 'Back to training area';


  const dispatch = createEventDispatcher();
</script>

<div class="intro" style="--accent: {game.accent}">
  <div class="intro-card cc-pop">
    <span class="intro-kicker">✦ &nbsp; YOUR PRACTICE SESSION</span>
    <div class="intro-icon">
      <ArcadeIcon game={game.key} />
    </div>
    <h1 class="intro-name">{game.name}</h1>
    <p class="intro-obj">{game.objective}</p>

    {#if ladderMode && ladderLevel}
      <div class="intro-ladder">
        <LadderStrip mode={ladderMode} selected={ladderLevel} inPlace on:pick={(event) => dispatch('level', event.detail)} />
        <p class="intro-goal"><strong>Level {ladderLabel(ladderLevel)}:</strong> {CLEAR_RULES[ladderMode].goal.toLowerCase()} to clear it.</p>
      </div>
    {/if}


    {#if rules.length}
      <div class="intro-rules">
        <span class="intro-rules-title">{rulesTitle}</span>
        <ul>
          {#each rules as r}
            <li><span class="bullet" aria-hidden="true"></span>{r}</li>
          {/each}
        </ul>
      </div>
    {/if}

    {#if bestLabel}
      <div class="intro-best">
        <span class="intro-best-val">{bestLabel}</span>
        <span class="intro-best-lbl">{bestSubLabel}</span>
      </div>
    {/if}

    {#if $$slots.default}
      <div class="intro-controls"><slot /></div>
    {/if}

    {#if freeRunsMode && (premiumRuns || freeRunsRemaining !== null)}
      <p class="intro-allowance">
        {#if premiumRuns}
          Unlimited Premium runs
        {:else}
          <strong>{freeRunsRemaining} of {freeRunsLimit}</strong> free runs remaining today · Resets daily
        {/if}
      </p>
    {/if}

    <button class="intro-play" disabled={disabled || loading} on:click={() => dispatch('start')}>
      {loading ? 'Starting…' : `${playLabel} →`}
    </button>
    {#if note}<p class="intro-note">{note}</p>{/if}
    <a class="intro-back" href={backHref}>{backLabel}</a>
  </div>
</div>

<style>
  .intro {
    position: fixed; inset: 0; z-index: 500;
    display: flex; align-items: center; justify-content: center;
    padding: 24px;
    overflow-y: auto;
    background: radial-gradient(1200px 600px at 50% -10%, color-mix(in srgb, var(--accent) 12%, #16241c), #16241c 60%);
    font-family: 'Nunito Variable', sans-serif;
  }
  .intro-card {
    width: 100%; max-width: 460px;
    box-sizing: border-box; max-height: calc(100dvh - 48px); overflow-y: auto; margin: auto;
    display: flex; flex-direction: column; align-items: center; text-align: center;
    background: linear-gradient(145deg, #1f3326, #1c2d22);
    border: 1px solid color-mix(in srgb, var(--accent) 28%, #2a4233);
    border-radius: 22px; padding: 34px 30px 26px;
    box-shadow: 0 24px 70px rgba(0, 0, 0, 0.6);
  }
  /* The card scrolls when content runs long; nothing in it should squash. */
  .intro-card > * { flex-shrink: 0; }
  .intro-icon {
    width: 74px; height: 74px; border-radius: 19px; margin-bottom: 16px;
    display: flex; align-items: center; justify-content: center; color: var(--accent);
    background: color-mix(in srgb, var(--accent) 16%, transparent);
    border: 1px solid color-mix(in srgb, var(--accent) 40%, transparent);
  }
  .intro-icon :global(svg) { width: 38px; height: 38px; }
  .intro-name { font-size: 2rem; font-weight: 900; color: #fff; letter-spacing: -0.6px; margin: 0 0 6px; }
  .intro-obj { font-size: 0.98rem; color: #b4b4bd; margin: 0 0 22px; line-height: 1.5; max-width: 380px; }
  .intro-ladder { display: flex; width: 100%; flex-direction: column; gap: 9px; margin: -8px 0 18px; }
  .intro-goal { margin: 0; color: #b4b4bd; font-size: .86rem; line-height: 1.4; }
  .intro-goal strong { color: #f1f0ec; }


  .intro-rules { width: 100%; text-align: left; margin-bottom: 20px; }
  .intro-rules-title {
    display: block; font-size: 0.66rem; font-weight: 800; letter-spacing: 0.1em; text-transform: uppercase;
    color: var(--accent); margin-bottom: 10px;
  }
  .intro-rules ul { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 9px; }
  .intro-rules li { display: flex; gap: 10px; font-size: 0.9rem; color: #cfcfcf; line-height: 1.45; }
  .bullet {
    flex-shrink: 0; width: 7px; height: 7px; margin-top: 7px; border-radius: 50%;
    background: var(--accent); box-shadow: 0 0 8px color-mix(in srgb, var(--accent) 60%, transparent);
  }

  .intro-best {
    display: flex; flex-direction: column; align-items: center; gap: 2px; margin-bottom: 22px;
    padding: 12px 26px; border-radius: 14px;
    background: color-mix(in srgb, var(--accent) 8%, transparent);
    border: 1px solid color-mix(in srgb, var(--accent) 24%, transparent);
  }
  .intro-best-val { font-size: 1.8rem; font-weight: 900; color: var(--accent); line-height: 1; }
  .intro-best-lbl { font-size: 0.62rem; font-weight: 800; letter-spacing: 0.06em; text-transform: uppercase; color: #888; }

  .intro-controls { width: 100%; margin-bottom: 20px; }

  .intro-allowance {
    width: 100%; margin: 0 0 12px; color: #b9c6af;
    font-size: 0.84rem; line-height: 1.4;
  }
  .intro-allowance strong { color: #ecf6df; }
  .intro-play {
    width: 100%; padding: 16px; border: none; border-radius: 14px; cursor: pointer;
    background: var(--accent); color: #16241c; font-size: 1.1rem; font-weight: 900; letter-spacing: -0.2px;
    box-shadow: 0 8px 26px color-mix(in srgb, var(--accent) 35%, transparent);
    transition: filter 0.15s, transform 0.15s;
  }
  .intro-play:hover:not(:disabled) { filter: brightness(1.08); transform: translateY(-2px); }
  .intro-play:disabled { opacity: 0.5; cursor: default; }
  .intro-note { margin: 12px 0 0; font-size: 0.78rem; color: #9a9a9a; line-height: 1.4; }
  /* Grey secondary button, same look as the results screen's. */
  .intro-back {
    display: flex; align-items: center; justify-content: center;
    width: 100%; box-sizing: border-box; min-height: 44px; margin-top: 10px; padding: 11px 15px;
    border-radius: 13px; background: #294132; border: 1px solid #2a4233;
    color: #d9d6cf; font-size: 0.9rem; font-weight: 800; text-decoration: none;
    transition: background 0.15s, color 0.15s;
  }
  .intro-back:hover { background: #243a2c; color: #fff; }

  /* A consistent, friendly start screen for every practice mode. */
  .intro { background: radial-gradient(900px 500px at 50% 0%, #294331, #18261e 70%); }
  .intro-card { max-width: 520px; border: 1px solid #42614a; background: #284132; box-shadow: 0 8px 0 #18271e, 0 24px 70px #0008; }
  .intro-kicker { color: #b6eb88; font-size: .66rem; font-weight: 900; letter-spacing: .14em; margin-bottom: 17px; }
  .intro-icon { width: 82px; height: 82px; border-radius: 24px; box-shadow: 0 5px 0 color-mix(in srgb, var(--accent) 35%, #162b1c); }
  .intro-name { letter-spacing: -.04em; }
  .intro-obj { color: #c5d4c3; }
  .intro-rules { padding: 16px; border: 1px solid #395541; border-radius: 14px; background: #20372a; }
  .intro-rules li { color: #e0ebdc; }
  .intro-play { box-shadow: 0 5px 0 color-mix(in srgb, var(--accent) 45%, #24442a); }
  .intro-play:active:not(:disabled) { transform: translateY(3px); box-shadow: 0 2px 0 color-mix(in srgb, var(--accent) 45%, #24442a); }
  .intro-back { background: transparent; border-color: #49644e; color: #d0e2cf; }

  /* Phones: every intro uses the compact proportions (about a quarter
     shorter) — smaller icon, tighter rules, 48px start button. */
  @media (max-width: 480px) {
    .intro { padding: 12px; }
    .intro-card { max-height: calc(100dvh - 24px); padding: 18px 16px 14px; border-radius: 18px; }
    .intro-kicker { margin-bottom: 8px; }
    .intro-icon { width: 44px; height: 44px; border-radius: 12px; margin-bottom: 8px; }
    .intro-icon :global(svg) { width: 24px; height: 24px; }
    .intro-name { font-size: 1.4rem; margin-bottom: 4px; }
    .intro-obj { font-size: 0.86rem; line-height: 1.42; margin-bottom: 12px; }
    .intro-rules { margin-bottom: 12px; }
    .intro-rules-title { margin-bottom: 6px; }
    .intro-rules ul { gap: 6px; }
    .intro-rules li { font-size: 0.84rem; line-height: 1.38; }
    .intro-rules .bullet { margin-top: 6px; }
    .intro-best { margin-bottom: 12px; padding: 8px 20px; }
    .intro-best-val { font-size: 1.4rem; }
    .intro-controls { margin-bottom: 12px; }
    .intro-play { min-height: 48px; padding: 12px; font-size: 1rem; }
    .intro-back { margin-top: 8px; }
  }
</style>
