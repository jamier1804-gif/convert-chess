<script lang="ts">
  import ShellIcon from '$lib/components/redesign/ShellIcon.svelte';

  // Weekly league tiers, lowest first. Layout only: no league data exists yet.
  const tiers = [
    { name: 'Pawn', c: '#c08a5a' },
    { name: 'Knight', c: '#9fb3c0' },
    { name: 'Bishop', c: '#f4b942' },
    { name: 'Rook', c: '#6ab7ff' },
    { name: 'Queen', c: '#b58cff' },
    { name: 'King', c: '#b6eb88' },
  ];
  const ghost = Array.from({ length: 8 }, (_, i) => i + 1);
</script>

<svelte:head><title>Leagues | ConvertChess</title><meta name="robots" content="noindex" /></svelte:head>

<div class="page">
  <header>
    <span class="ui-eyebrow">Weekly leagues · preview</span>
    <h1 class="ui-h1">Climb the <span class="ui-accent-text">ladder.</span></h1>
    <p class="ui-lede">A preview of weekly leagues and the ladder you could climb.</p>
  </header>

  <ol class="tiers" aria-label="League tiers">
    {#each tiers as tier, i}
      <li style="--c:{tier.c}" class:first={i === 0}>
        <span class="medal"><ShellIcon name="shield" size={26} fill stroke={1.5} /></span>
        <small>{tier.name}</small>
      </li>
    {/each}
  </ol>

  <section class="ui-card join">
    <span class="lock"><ShellIcon name="lock" size={24} /></span>
    <div>
      <strong>Leagues are coming soon</strong>
      <p>In the meantime, explore a lesson and build your chess skills.</p>
    </div>
    <a class="ui-btn" href="/">Start learning <ShellIcon name="arrow" size={16} stroke={2.5} /></a>
  </section>

  <section>
    <div class="head"><h2 class="ui-h2">This week</h2><a class="link" href="/leaderboard">All-time leaderboard <ShellIcon name="arrow" size={14} stroke={2.5} /></a></div>
    <ol class="board ui-card" aria-label="Example standings">
      {#each ghost as n}
        <li class:promo={n <= 3}>
          <span class="rank">{n}</span>
          <span class="avatar"></span>
          <span class="name"><i></i></span>
          <span class="pts"><i></i></span>
        </li>
      {/each}
    </ol>
    <p class="foot">Example standings · leagues are a preview.</p>
  </section>
</div>

<style>
  .page { display: grid; gap: 32px; }
  header .ui-h1 { margin-top: 10px; }
  header .ui-lede { margin-top: 10px; }
  .tiers { display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); gap: 10px; margin: 0; padding: 0; list-style: none; }
  .tiers li { display: grid; justify-items: center; gap: 8px; padding: 16px 6px; border: 1px solid var(--line); border-radius: var(--r-lg); background: var(--surface); opacity: .6; }
  .tiers li.first { opacity: 1; border-color: var(--c); }
  .medal { color: var(--c); }
  .tiers small { color: var(--muted); font-size: 11px; font-weight: 800; }
  .join { display: flex; align-items: center; gap: 18px; padding: 22px 24px; background: linear-gradient(110deg, #294b31, var(--surface-2)); border-color: #83bc6f; box-shadow: 0 4px 0 #1b3422; }
  .join div { flex: 1; }
  .join strong { font-size: 16px; }
  .join p { margin-top: 4px; color: var(--muted); font-size: 13px; }
  .lock { display: grid; place-items: center; width: 52px; height: 52px; border-radius: 50%; background: #3f6841; color: #daf4c9; }
  .head { display: flex; justify-content: space-between; align-items: end; margin-bottom: 14px; }
  .link { display: inline-flex; align-items: center; gap: 6px; color: var(--accent); font-size: 12px; font-weight: 850; }
  .board { margin: 0; padding: 6px 0; list-style: none; opacity: .7; }
  .board li { display: flex; align-items: center; gap: 14px; padding: 12px 20px; }
  .board li + li { border-top: 1px solid var(--line); }
  .board .promo .rank { color: var(--accent); }
  .rank { width: 24px; font-size: 14px; font-weight: 900; color: var(--faint); }
  .avatar { width: 38px; height: 38px; border-radius: 50%; background: var(--surface-3); }
  .name, .pts { display: block; }
  .name { flex: 1; }
  .name i, .pts i { display: block; height: 10px; border-radius: 5px; background: var(--surface-3); }
  .name i { width: 120px; }
  .pts i { width: 44px; }
  .foot { margin-top: 10px; color: var(--faint); font-size: 11px; }
  @media (max-width: 700px) { .tiers { grid-template-columns: repeat(3, minmax(0, 1fr)); } .join { flex-wrap: wrap; } }
</style>
