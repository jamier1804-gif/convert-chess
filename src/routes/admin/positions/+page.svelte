<script lang="ts">
  import { onMount } from 'svelte';
  import Navbar from '$lib/components/Navbar.svelte';
  import MiniBoard from '$lib/components/MiniBoard.svelte';
  import { currentUser } from '$lib/stores/auth';
  import { authedFetch } from '$lib/authedFetch';
  import { PRACTICE_THEMES, type PracticeThemeId } from '$lib/practice/themes';
  import '$lib/styles/theme.css';

  interface Row {
    id: string; fen: string; theme: string; level: number;
    side_to_play: 'white' | 'black'; side_to_move: 'white' | 'black';
    expected_result: 'win' | 'draw'; approved: boolean; reviewed_at: string | null;
  }
  type Status = 'pending' | 'approved' | 'rejected' | 'all';

  let theme: PracticeThemeId = 'philidor';
  let status: Status = 'pending';
  let rows: Row[] = [];
  let counts = { approved: 0, pending: 0, rejected: 0 };
  let loading = true;
  let errorMessage = '';
  let saving = new Set<string>();

  const themes = Object.values(PRACTICE_THEMES);
  const lichessUrl = (fen: string) => `https://lichess.org/analysis/standard/${fen.replaceAll(' ', '_')}`;
  const stateOf = (row: Row) => (row.approved ? 'approved' : row.reviewed_at ? 'rejected' : 'pending');

  async function load() {
    loading = true;
    errorMessage = '';
    const res = await authedFetch(`/api/admin/practice-positions?theme=${theme}&status=${status}`);
    loading = false;
    if (res.status === 401) { errorMessage = 'Sign in with an admin account to view this.'; return; }
    if (res.status === 403) { errorMessage = 'This account does not have admin access.'; return; }
    if (!res.ok) { errorMessage = 'Could not load positions.'; return; }
    const body = await res.json();
    rows = body.positions;
    counts = body.counts;
  }

  async function decide(row: Row, decision: 'approve' | 'reject' | 'reset') {
    saving = new Set(saving).add(row.id);
    const res = await authedFetch('/api/admin/practice-positions', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ id: row.id, decision }),
    });
    saving.delete(row.id);
    saving = new Set(saving);
    if (!res.ok) { errorMessage = `Could not save ${row.id}.`; return; }
    const { position } = await res.json();
    const before = stateOf(row);
    Object.assign(row, position);
    const after = stateOf(row);
    if (before !== after) counts = { ...counts, [before]: counts[before] - 1, [after]: counts[after] + 1 };
    rows = status === 'all' || status === after ? rows : rows.filter((candidate) => candidate.id !== row.id);
  }

  onMount(() => currentUser.subscribe((user) => { if (user) void load(); else loading = false; }));
</script>

<svelte:head><title>Review positions — ConvertChess admin</title><meta name="robots" content="noindex" /></svelte:head>

<Navbar showStreakAndProfile={true} />
<main class="review">
  <h1>Review practice positions</h1>
  <p class="lead">Only approved positions are served. Check each one on Lichess if in doubt: the learner plays the side shown, and must reach the expected result.</p>

  <div class="filters">
    <div class="seg" role="radiogroup" aria-label="Theme">
      {#each themes as option}
        <button type="button" class:active={theme === option.id} aria-pressed={theme === option.id} on:click={() => { theme = option.id; void load(); }}>{option.name}</button>
      {/each}
    </div>
    <div class="seg" role="radiogroup" aria-label="Status">
      {#each ['pending', 'approved', 'rejected', 'all'] as option}
        <button type="button" class:active={status === option} aria-pressed={status === option} on:click={() => { status = option as Status; void load(); }}>
          {option}{option !== 'all' ? ` (${counts[option as keyof typeof counts]})` : ''}
        </button>
      {/each}
    </div>
  </div>

  {#if !$currentUser}
    <p class="note">Sign in with an admin account.</p>
  {:else if errorMessage}
    <p class="note error" role="alert">{errorMessage}</p>
  {:else if loading}
    <p class="note">Loading…</p>
  {:else if !rows.length}
    <p class="note">Nothing here.</p>
  {:else}
    <ul class="grid">
      {#each rows as row (row.id)}
        <li class="card" data-state={stateOf(row)}>
          <MiniBoard fen={row.fen} orientation={row.side_to_play} size={220} />
          <div class="meta">
            <strong>{row.side_to_play === 'white' ? 'White' : 'Black'} to {row.expected_result === 'win' ? 'win' : 'draw'}</strong>
            <span>{row.side_to_move === row.side_to_play ? 'Learner moves first' : 'Computer moves first'} · {stateOf(row)}</span>
            <code>{row.fen}</code>
            <a href={lichessUrl(row.fen)} target="_blank" rel="noopener">Open on Lichess ↗</a>
          </div>
          <div class="buttons">
            <button type="button" class="approve" disabled={saving.has(row.id) || row.approved} on:click={() => decide(row, 'approve')}>Approve</button>
            <button type="button" class="reject" disabled={saving.has(row.id) || stateOf(row) === 'rejected'} on:click={() => decide(row, 'reject')}>Reject</button>
            {#if stateOf(row) !== 'pending'}<button type="button" class="reset" disabled={saving.has(row.id)} on:click={() => decide(row, 'reset')}>Reset</button>{/if}
          </div>
        </li>
      {/each}
    </ul>
  {/if}
</main>

<style>
  .review { max-width: 1120px; margin: 0 auto; padding: 28px 16px 60px; color: #eeeae3; font-family: 'Nunito Variable', sans-serif; }
  h1 { margin: 0 0 6px; font-size: 1.6rem; }
  .lead, .note { color: #a8a49c; line-height: 1.5; }
  .error { color: #ff9c9c; }
  .filters { display: flex; flex-wrap: wrap; gap: 10px; margin: 18px 0; }
  .seg { display: inline-flex; flex-wrap: wrap; gap: 3px; padding: 3px; border: 1px solid #343832; border-radius: 9px; background: #0c0e0c; }
  .seg button { border: 0; border-radius: 6px; padding: 7px 12px; color: #989b94; background: transparent; font: inherit; font-size: .8rem; font-weight: 800; cursor: pointer; text-transform: capitalize; }
  .seg button.active { color: #07140a; background: #62db84; }
  .grid { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(auto-fill, minmax(250px, 1fr)); gap: 14px; }
  .card { display: flex; flex-direction: column; gap: 10px; padding: 14px; border: 1px solid #2c2a25; border-radius: 14px; background: #151410; }
  .card[data-state='approved'] { border-color: #2d6b3d; }
  .card[data-state='rejected'] { border-color: #6b2d2d; opacity: .75; }
  .meta { display: flex; flex-direction: column; gap: 4px; font-size: .82rem; }
  .meta span { color: #8f8b84; text-transform: capitalize; }
  .meta code { font-size: .7rem; color: #b7b2a9; overflow-wrap: anywhere; }
  .meta a { color: #62db84; font-weight: 800; text-decoration: none; }
  .buttons { display: flex; gap: 6px; }
  .buttons button { flex: 1; border: 0; border-radius: 8px; padding: 9px; font: inherit; font-size: .8rem; font-weight: 900; cursor: pointer; }
  .buttons button:disabled { opacity: .4; cursor: default; }
  .approve { background: #62db84; color: #07150a; }
  .reject { background: #3a1d1d; color: #ffb3b3; }
  .reset { background: #24221e; color: #d1cdc5; }
</style>
