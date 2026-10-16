<script lang="ts">
  // Journey achievements: level badges from passed exams plus a few
  // milestones. Reads only server-recorded results.
  import { currentUser, authLoading } from '$lib/stores/auth';
  import { authedFetch } from '$lib/authedFetch';
  import { loadStats } from '$lib/journey/activity';
  import { journeyAchievements, type JourneyAchievement, type LevelRecord } from '$lib/journey/achievements';

  let achievements: JourneyAchievement[] | null = null;
  let loadedFor: string | null | undefined = undefined;

  async function load() {
    const [progress, stats] = await Promise.all([
      authedFetch('/api/journey/progress', { cache: 'no-store' }).then((r) => (r.ok ? r.json() : null)).catch(() => null),
      loadStats(),
    ]);
    const levels = ((progress?.levels ?? []) as LevelRecord[]);
    achievements = journeyAchievements(levels, stats?.longest ?? 0);
  }

  $: if (!$authLoading && loadedFor !== ($currentUser?.id ?? null)) {
    loadedFor = $currentUser?.id ?? null;
    void load();
  }

  $: earned = achievements?.filter((a) => a.earned).length ?? 0;
  const date = (iso: string | null | undefined) => iso ? new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }) : null;
</script>

<section class="achievements" id="achievements" aria-labelledby="achievements-title">
  <div class="head">
    <h2 id="achievements-title">Achievements</h2>
    {#if achievements}<span class="count">{earned} of {achievements.length}</span>{/if}
  </div>
  {#if !achievements}
    <div class="grid" aria-hidden="true">{#each Array(6) as _}<div class="tile skeleton"></div>{/each}</div>
  {:else}
    <ul class="grid">
      {#each achievements as a (a.id)}
        <li class="tile" class:earned={a.earned} class:milestone={a.kind === 'milestone'}>
          <span class="medal" aria-hidden="true">
            {#if a.kind === 'level'}{a.name.replace(/^Level (\S+).*/, '$1')}{:else}
              <svg viewBox="0 0 24 24"><polygon points="12 2 15.09 8.63 22 9.24 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.24 8.91 8.63 12 2" /></svg>
            {/if}
          </span>
          <strong>{a.name}</strong>
          <span class="desc">{a.description}</span>
          <span class="state">{a.earned ? (date(a.earnedAt) ? `Earned ${date(a.earnedAt)}` : 'Earned') : 'Not yet'}</span>
        </li>
      {/each}
    </ul>
  {/if}
</section>

<style>
  .achievements { margin: 28px 0; scroll-margin-top: 72px; font-family: Inter, sans-serif; }
  .head { display: flex; align-items: baseline; justify-content: space-between; margin-bottom: 12px; }
  h2 { margin: 0; color: #f5f3ee; font-size: 1.25rem; }
  .count { color: #8f8b84; font-size: .85rem; font-weight: 800; }
  .grid { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 10px; }
  .tile { display: flex; flex-direction: column; align-items: center; gap: 4px; padding: 16px 12px; border: 1px solid #24221e; border-radius: 16px; background: #12110e; text-align: center; }
  .tile.skeleton { min-height: 150px; }
  .medal { display: grid; place-items: center; width: 56px; height: 56px; margin-bottom: 6px; clip-path: polygon(30% 0, 70% 0, 100% 30%, 100% 70%, 70% 100%, 30% 100%, 0 70%, 0 30%); background: #24221e; color: #6f6b64; font-weight: 950; font-size: .95rem; font-variant-numeric: tabular-nums; }
  .milestone .medal { border-radius: 50%; clip-path: none; }
  .medal svg { width: 24px; height: 24px; fill: currentColor; }
  .earned { border-color: #5c4a17; background: radial-gradient(120% 100% at 50% 0%, #2a2210 0%, #12110e 70%); }
  .earned .medal { background: linear-gradient(#f6d36b, #c99a22); color: #2a1f00; }
  strong { color: #eeeae3; font-size: .88rem; }
  .tile:not(.earned) strong { color: #a8a49c; }
  .desc { color: #8f8b84; font-size: .74rem; line-height: 1.35; }
  .state { margin-top: 4px; color: #6f6b64; font-size: .7rem; font-weight: 800; }
  .earned .state { color: #f2c94c; }
</style>
