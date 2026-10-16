<script lang="ts">
  import { onMount } from 'svelte';
  import Navbar from '$lib/components/Navbar.svelte';
  import GameCard from '$lib/components/GameCard.svelte';
  import WorkoutCard from '$lib/components/journey/WorkoutCard.svelte';
  import { loadJourneyProfile, readLocalProfile } from '$lib/journey/profileStore';
  import { currentUser, authLoading } from '$lib/stores/auth';
  import type { LevelId } from '$lib/levels';
  import { GAMES } from '$lib/data/skills';
  import { modeBest } from '$lib/arcade/modeBest';
  import { isPremium, tierState } from '$lib/stores/tier';
  import type { PracticeLevel } from './+page.server';
  import '$lib/styles/theme.css';

  export let data: { levels: PracticeLevel[] };

  let best: Record<string, string | null> = {};
  let openLevel: number | null = null;
  let focusLevel: LevelId | null = null;
  let profileFor: string | null | undefined = undefined;
  $: if (!$authLoading && profileFor !== ($currentUser?.id ?? null)) {
    profileFor = $currentUser?.id ?? null;
    const local = readLocalProfile();
    focusLevel = local.focusLevel ?? local.startLevel;
    void loadJourneyProfile(!!$currentUser).then((profile) => { focusLevel = profile.focusLevel ?? profile.startLevel; });
  }

  onMount(() => {
    const refresh = () => { best = Object.fromEntries(GAMES.map((game) => [game.key, modeBest(game.key)])); };
    refresh();
    window.addEventListener('cc-progress-synced', refresh);
    return () => window.removeEventListener('cc-progress-synced', refresh);
  });

  $: showPremiumTags = $tierState.loaded && !$isPremium;
</script>

<svelte:head>
  <title>Practice — ConvertChess</title>
  <meta name="description" content="Practise endgames freely: timed rushes, converting wins and holding draws against an engine, and drills for every skill in the Endgame Journey." />
</svelte:head>

<Navbar showStreakAndProfile={true} />

<main class="practice">
  <header class="head">
    <h1>Practice</h1>
    <p>Free play, any time. Your bests show on your profile; a skill only counts as mastered once you prove it on graded positions.</p>
  </header>

  <section aria-labelledby="workout-title">
    <h2 id="workout-title">Today’s workout</h2>
    {#if profileFor !== undefined}<WorkoutCard {focusLevel} prominent />{/if}
  </section>

  <section aria-labelledby="modes-title">
    <h2 id="modes-title">Training modes</h2>
    <div class="modes">
      {#each GAMES.filter((game) => game.available) as game (game.key)}
        <GameCard {game} stat={best[game.key] ?? null} />
      {/each}
    </div>
  </section>

  <section aria-labelledby="skills-title">
    <h2 id="skills-title">Practise a skill</h2>
    <p class="sub">Prove it: graded positions that count towards mastering a skill. Drills: short exercises on each lesson’s positions.</p>
    <div class="levels">
      {#each data.levels as level (level.id)}
        <div class="level" class:open={openLevel === level.id}>
          <button type="button" class="level-head" aria-expanded={openLevel === level.id} on:click={() => (openLevel = openLevel === level.id ? null : level.id)}>
            <span class="label">{level.label}</span>
            <span class="name">{level.name}</span>
            <svg viewBox="0 0 24 24" aria-hidden="true"><polyline points="6 9 12 15 18 9" /></svg>
          </button>
          {#if openLevel === level.id}
            <ul>
              {#each level.skills as skill (skill.id)}
                <li>
                  <span class="skill">{skill.name}</span>
                  {#if skill.drills.length || skill.practisable}
                    <span class="drills">
                      {#if skill.practisable}<a class="prove" href={`/practice/skill/${skill.id}`}>Prove it</a>{/if}
                      {#each skill.drills as drill}
                        <a href={drill.href}>{drill.title}{#if showPremiumTags && !drill.isFree}<span class="premium">Premium</span>{/if}</a>
                      {/each}
                    </span>
                  {:else}
                    <span class="none">No drills yet</span>
                  {/if}
                </li>
              {/each}
            </ul>
          {/if}
        </div>
      {/each}
    </div>
  </section>
</main>

<style>
  .practice { max-width: 960px; margin: 0 auto; padding: 0 16px 48px; font-family: 'Inter', sans-serif; color: #eeeae3; }
  .head { padding: 26px 0 10px; }
  h1 { margin: 0; color: #f5f3ee; font-size: clamp(1.8rem, 4vw, 2.4rem); letter-spacing: -.03em; }
  .head p { max-width: 62ch; margin: 8px 0 0; color: #a8a49c; font-size: .92rem; line-height: 1.5; }
  section { margin-top: 26px; }
  h2 { margin: 0 0 12px; color: #f5f3ee; font-size: 1.15rem; }
  .sub { margin: -6px 0 12px; color: #8f8b84; font-size: .86rem; }
  .modes { display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 12px; }
  .levels { display: flex; flex-direction: column; gap: 8px; }
  .level { border: 1px solid #24221e; border-radius: 14px; background: #12110e; }
  .level.open { border-color: #2c2a25; }
  .level-head { display: flex; align-items: center; gap: 12px; width: 100%; padding: 14px 16px; border: 0; background: none; color: inherit; font: inherit; text-align: left; cursor: pointer; }
  .level-head:focus-visible { outline: 2px solid #f5f3ee; outline-offset: -2px; border-radius: 14px; }
  .label { min-width: 48px; color: #62db84; font-weight: 950; font-variant-numeric: tabular-nums; }
  .name { flex: 1; color: #eeeae3; font-weight: 800; }
  .level-head svg { width: 18px; height: 18px; fill: none; stroke: #8f8b84; stroke-width: 2.4; transition: transform .15s ease; }
  .open .level-head svg { transform: rotate(180deg); }
  ul { list-style: none; margin: 0; padding: 0 16px 14px; display: flex; flex-direction: column; gap: 10px; }
  li { display: flex; flex-direction: column; gap: 6px; }
  .skill { color: #b5b1a8; font-size: .78rem; font-weight: 800; letter-spacing: .04em; text-transform: uppercase; }
  .drills { display: flex; flex-wrap: wrap; gap: 6px; }
  .drills a { display: inline-flex; align-items: center; gap: 6px; padding: 8px 12px; border: 1px solid #2c2a25; border-radius: 10px; color: #eeeae3; font-size: .86rem; font-weight: 700; text-decoration: none; }
  .drills a:hover { border-color: #2d6b3d; background: #111a13; }
  .drills a:focus-visible { outline: 2px solid #f5f3ee; outline-offset: 2px; }
  .drills a.prove { border-color: #2d6b3d; color: #8ce8a6; }
  .premium { padding: 1px 6px; border-radius: 999px; border: 1px solid #5c4a17; color: #f2c94c; font-size: .62rem; font-weight: 900; }
  .none { color: #6f6b64; font-size: .84rem; }
</style>
