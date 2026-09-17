<script lang="ts">
  import { goto } from '$app/navigation';
  import Navbar from '$lib/components/Navbar.svelte';
  import { diagnosis } from '$lib/import/diagnosisStore';
  import { startReplaySession } from '$lib/import/replayStore';
  import { isPremium } from '$lib/stores/tier';
  import { ENDGAME_CATEGORIES, CATEGORY_LABEL, type EndgameCategory } from '$lib/endgame/categories';
  import type { ReplayableEndgame, UnexplainedLoss } from '$lib/import/types';
  import '$lib/styles/theme.css';

  $: stored = $diagnosis;
  $: full = stored?.full ?? null;

  interface CategoryGroup {
    category: EndgameCategory;
    label: string;
    positions: ReplayableEndgame[];
    unexplained: UnexplainedLoss[];
  }

  let groups: CategoryGroup[] = [];
  $: groups = full
    ? ENDGAME_CATEGORIES
        .map((category) => ({
          category,
          label: CATEGORY_LABEL[category],
          positions: full!.positions.filter((p) => p.category === category),
          unexplained: full!.unexplained.filter((u) => u.category === category),
        }))
        .filter((g) => g.positions.length || g.unexplained.length)
    : [];

  $: totalPositions = full?.positions.length ?? 0;
  $: totalUnexplained = full?.unexplained.length ?? 0;

  function replayOne(position: ReplayableEndgame) {
    if (!stored) return;
    startReplaySession([position], {
      username: stored.username,
      source: '/profile/losses',
      focusCategory: position.category,
    });
    goto('/replay');
  }

  function replayAll() {
    if (!stored || !full || full.positions.length === 0) return;
    startReplaySession(full.positions, { username: stored.username, source: '/profile/losses' });
    goto('/replay');
  }

  function reasonText(u: UnexplainedLoss): string {
    return u.reason === 'already_behind'
      ? 'Already worse by the time you reached this ending — no single move to blame.'
      : 'Had an edge at some point, but it slipped away over several moves, not one.';
  }
</script>

<svelte:head>
  <title>Every loss, explained — ConvertChess</title>
</svelte:head>

<div class="page">
  <Navbar backHref="/profile" backLabel="Profile" centerBrand={true} sticky={true} />

  <main class="content">
    {#if !stored}
      <div class="empty">
        <h1>No analysis yet</h1>
        <p>Connect your Lichess or Chess.com account on the homepage first.</p>
        <a class="btn-primary" href="/">Analyze my games →</a>
      </div>

    {:else if !$isPremium}
      <div class="upsell">
        <span class="upsell-eyebrow">Premium</span>
        <h1>Every loss, explained</h1>
        <p>
          The homepage shows you 2-3 of your {stored.diagnosis.weakest ? CATEGORY_LABEL[stored.diagnosis.weakest].toLowerCase() : 'weakest'}
          losses. Premium scans every category from the same pull — every blunder, and an honest reason
          for the losses that don&rsquo;t have one.
        </p>
        <a class="btn-primary" href="/pricing">See pricing →</a>
      </div>

    {:else if !full}
      <div class="empty">
        <h1>Not scanned yet</h1>
        <p>
          This diagnosis was run before Premium&rsquo;s full sweep, or before you upgraded.
          Re-analyze from the homepage to fill this in.
        </p>
        <a class="btn-primary" href="/">Re-analyze →</a>
      </div>

    {:else}
      <div class="head">
        <h1>Every loss, explained</h1>
        <p class="sub">
          {totalPositions} blunder{totalPositions === 1 ? '' : 's'} to replay ·
          {totalUnexplained} more explained · across {groups.length} ending type{groups.length === 1 ? '' : 's'}
        </p>
        {#if totalPositions > 0}
          <button class="btn-primary" on:click={replayAll}>Replay all {totalPositions} →</button>
        {/if}
      </div>

      {#if groups.length === 0}
        <p class="clean">No losses or draws in your last pull — nothing to explain.</p>
      {/if}

      {#each groups as g (g.category)}
        <section class="group">
          <h2 class="group-title">
            {g.label}
            <span class="group-count">{g.positions.length + g.unexplained.length}</span>
          </h2>

          <ul class="rows">
            {#each g.positions as p (p.fen + p.ply)}
              <li class="row">
                <div class="row-body">
                  <span class="row-tag good">Blunder</span>
                  <span class="row-text">
                    Move {p.moveNumber}, {p.blunderSan} —
                    {p.target === 'win' ? 'you were winning' : 'you were holding a draw'}.
                  </span>
                </div>
                <button class="row-action" on:click={() => replayOne(p)}>Replay →</button>
              </li>
            {/each}
            {#each g.unexplained as u, i (i)}
              <li class="row">
                <div class="row-body">
                  <span class="row-tag">No slip</span>
                  <span class="row-text">{reasonText(u)}</span>
                </div>
                <a class="row-action" href={u.sourceUrl} target="_blank" rel="noopener">
                  View game ↗
                </a>
              </li>
            {/each}
          </ul>
        </section>
      {/each}
    {/if}
  </main>
</div>

<style>
  .page { min-height: 100vh; background: #0a0a09; display: flex; flex-direction: column; font-family: 'Inter', sans-serif; }
  .content { max-width: 720px; margin: 0 auto; width: 100%; padding: 28px 24px 64px; }

  .empty, .upsell { max-width: 46ch; margin: 10vh auto 0; text-align: center; }
  .empty h1, .upsell h1 { font-size: 1.7rem; font-weight: 900; color: #f2f0ec; margin: 0 0 10px; letter-spacing: -0.02em; }
  .empty p, .upsell p { color: #9a978f; line-height: 1.6; margin: 0 0 20px; }
  .upsell-eyebrow {
    display: inline-block; margin-bottom: 10px;
    font-size: 0.66rem; font-weight: 800; letter-spacing: 0.14em; text-transform: uppercase;
    color: #a78bfa; background: rgba(167,139,250,0.12); border: 1px solid rgba(167,139,250,0.3);
    border-radius: 999px; padding: 4px 11px;
  }
  .clean { color: #9a978f; text-align: center; margin-top: 40px; }

  .btn-primary {
    display: inline-block; color: #06140a; background: #43c76a; border: none; cursor: pointer;
    font-family: inherit; font-weight: 800; font-size: 0.92rem; text-decoration: none;
    padding: 11px 20px; border-radius: 12px;
  }
  .btn-primary:hover { background: #56d67d; }

  .head { margin-bottom: 28px; }
  .head h1 { font-size: 1.9rem; font-weight: 900; color: #fff; letter-spacing: -0.02em; margin: 0 0 8px; }
  .head .sub { color: #9a978f; font-size: 0.9rem; margin: 0 0 16px; }

  .group { margin-bottom: 28px; }
  .group-title {
    display: flex; align-items: center; gap: 8px;
    font-size: 1.02rem; font-weight: 800; color: #e6e3db; margin: 0 0 8px;
    padding-bottom: 8px; border-bottom: 1px solid #211f1c;
  }
  .group-count {
    font-size: 0.7rem; font-weight: 800; color: #8f8c85;
    background: rgba(255,255,255,0.05); border-radius: 999px; padding: 2px 8px;
  }

  .rows { list-style: none; margin: 0; padding: 0; }
  .row {
    display: flex; align-items: center; justify-content: space-between; gap: 14px;
    padding: 11px 2px; border-bottom: 1px solid #181714;
  }
  .row-body { display: flex; align-items: baseline; gap: 10px; min-width: 0; }
  .row-tag {
    flex-shrink: 0; font-size: 0.64rem; font-weight: 800; letter-spacing: 0.04em; text-transform: uppercase;
    color: #8f8c85; background: rgba(255,255,255,0.05); border-radius: 999px; padding: 3px 8px;
  }
  .row-tag.good { color: #43c76a; background: rgba(67,199,106,0.12); }
  .row-text { font-size: 0.85rem; color: #c9c6bd; line-height: 1.4; }
  .row-action {
    flex-shrink: 0; font-size: 0.82rem; font-weight: 800; white-space: nowrap;
    color: #a78bfa; background: none; border: none; cursor: pointer; text-decoration: none;
    font-family: inherit; padding: 0;
  }
  .row-action:hover { color: #c1adfc; }
</style>
