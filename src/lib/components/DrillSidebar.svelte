<script lang="ts">
  import type { Drill } from '$lib/types';
  import { completedDrills, practiceCompletedDrills } from '$lib/stores/progress';
  import { page } from '$app/stores';

  export let drills: Drill[];
  export let currentDrillId: string;
  export let levelTitle: string = 'Level';
  export let onSelect: (drill: Drill) => void;
  export let practiceMode: boolean = false;

  $: courseId = $page.params.courseId;

  $: completedList = practiceMode ? $practiceCompletedDrills : $completedDrills;

  $: uniqueCompleted = [...new Set(completedList)];
  $: validCount = drills?.length
    ? uniqueCompleted.filter((id) => drills.some((d) => d.id === id)).length
    : 0;

  $: sidebarProgressPct = drills?.length ? Math.round((validCount / drills.length) * 100) : 0;
  $: sidebarProgressPctClamped = Math.min(100, Math.max(0, sidebarProgressPct));
</script>

<aside class="sidebar" class:practice={practiceMode}>
  <div class="header">
    <div class="brand-row">
      <a href="/" class="brand-link">
        <div class="logo-frame">
          <img src="/logo1.png" alt="Logo" class="app-logo" on:error={(e) => (e.target as HTMLImageElement).style.display='none'} />
        </div>
        <div class="brand-text">
          <span class="text-silver">Convert</span><span class="text-green">Chess</span>
        </div>
      </a>
    </div>

    <div class="nav-row">
      <a href="/train/{courseId}" class="back-btn" title="Back to Menu">
        <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="m15 18-6-6 6-6"/></svg>
        <span class="back-label">Back</span>
      </a>
      <div class="titles">
        <div class="title-line">
          <h3>{levelTitle}</h3>
          {#if practiceMode}
            <span class="practice-pill">PRACTICE</span>
          {/if}
        </div>
        <span class="subtitle">{validCount} / {drills.length} COMPLETED</span>
      </div>
    </div>

    <div class="progress-track">
      <div class="progress-fill" style="width: {sidebarProgressPctClamped}%"></div>
    </div>
  </div>

  <div class="list">
    {#each drills as drill}
      {@const isDone = completedList.includes(drill.id)}
      <button
        class:active={currentDrillId === drill.id}
        class:completed={isDone}
        on:click={() => onSelect(drill)}
      >
        <div class="status-icon">
          {#if isDone}
            <svg class="icon-check" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>
          {:else}
            <div class="circle-ring"></div>
          {/if}
        </div>

        <div class="label-col">
          <span class="name">{drill.name}</span>
        </div>
      </button>
    {/each}
  </div>
</aside>

<style>
  /* --- LAYOUT --- */
  .sidebar {
    background: #121110;
    border-right: 1px solid #2a2928;
    height: 100%;
    display: flex;
    flex-direction: column;
    color: #ffffff;
    font-family: 'Inter', sans-serif;
    transition: border-color 0.3s;
  }
  
  /* --- HEADER --- */
  .header {
    padding: 24px 20px;
    background: #121110;
    border-bottom: 1px solid #2a2928;
    display: flex;
    flex-direction: column;
    gap: 18px;
  }

  .brand-row { display: flex; align-items: center; margin-bottom: 4px; }
  .brand-link { display: flex; align-items: center; gap: 12px; text-decoration: none; transition: opacity 0.2s; }
  .brand-link:hover { opacity: 0.8; }
  
  /* LOGO SIZING */
  .logo-frame { width: 48px; height: 48px; display: flex; align-items: center; justify-content: center; }
  .app-logo { width: 100%; height: 100%; object-fit: contain; }

  /* BRAND TEXT */
  .brand-text { 
    font-size: 1.4rem; /* Increased size */
    font-weight: 800; 
    letter-spacing: -0.5px; 
    display: flex; /* This collapses the space between spans */
    align-items: center;
  }
  .text-silver { color: #fff; }
  .text-green { color: #44cc44; }

  /* --- NAV --- */
  .nav-row { display: flex; align-items: center; gap: 14px; }
  .back-btn { height: 38px; display: flex; align-items: center; gap: 5px; padding: 0 12px 0 8px; background: #252422; border-radius: 8px; color: #ccc; transition: all 0.2s ease; text-decoration: none; white-space: nowrap; }
  .back-btn:hover { background: #333; color: #fff; }
  .back-label { font-size: 0.85rem; font-weight: 600; letter-spacing: 0.2px; }

  .titles h3 { margin: 0; font-size: 1.3rem; font-weight: 800; color: #ffffff; letter-spacing: -0.5px; line-height: 1.1; }
  .subtitle { font-size: 0.75rem; color: #aaa; font-weight: 700; letter-spacing: 0.5px; }

  .title-line { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
  .practice-pill {
    font-size: 0.55rem;
    font-weight: 800;
    letter-spacing: 1.5px;
    color: #a08530;
    border: 1px solid rgba(245, 197, 66, 0.25);
    border-radius: 4px;
    padding: 2px 6px;
    line-height: 1.4;
    flex-shrink: 0;
  }

  /* --- PROGRESS BAR --- */
  .progress-track { height: 4px; background: #2a2928; border-radius: 4px; overflow: hidden; margin-top: 2px; }
  
  .progress-fill {
    height: 100%;
    background: #44cc44;
    box-shadow: 0 0 10px rgba(68, 204, 68, 0.4);
    transition: width 0.4s cubic-bezier(0.25, 0.8, 0.25, 1), background 0.3s;
  }

  /* --- LIST --- */
  .list { flex: 1; overflow-y: auto; padding: 16px 12px; display: flex; flex-direction: column; gap: 6px; }

  button {
    width: 100%; background: transparent; border: none; padding: 14px 14px; display: flex; align-items: center; gap: 14px;
    color: #e6e6e6; font-weight: 500; cursor: pointer; text-align: left; border-radius: 8px; transition: all 0.15s ease-out; position: relative;
  }
  button:hover { background: #1e1d1b; color: #ffffff; }

  /* ACTIVE STATES */
  button.active { background: rgba(68, 204, 68, 0.1); color: #44cc44; font-weight: 700; }
  button.active::before { content: ''; position: absolute; left: 0; top: 12%; bottom: 12%; width: 3px; background: #44cc44; border-radius: 0 4px 4px 0; box-shadow: 0 0 8px rgba(68, 204, 68, 0.5); }
  
  /* ICONS */
  .status-icon { width: 20px; display: flex; justify-content: center; flex-shrink: 0; }
  .circle-ring { width: 10px; height: 10px; border: 2px solid #666; border-radius: 50%; transition: border-color 0.2s; }
  
  button:hover .circle-ring { border-color: #999; }
  button.active .circle-ring { border-color: #44cc44; }
  
  .icon-check { width: 16px; height: 16px; color: #44cc44; }

  .name { font-size: 0.95rem; line-height: 1.4; }
  button.completed:not(.active) .name { color: #bbbbbb; }
  button.completed:not(.active):hover .name { color: #ffffff; }

  @media (max-width: 700px) {
    .header { padding: 14px 16px; gap: 10px; }
    .brand-row { display: none; }
    .logo-frame { width: 36px; height: 36px; }
    .brand-text { font-size: 1.1rem; }
    .titles h3 { font-size: 1.1rem; }
    .list { padding: 10px 10px; gap: 4px; }
    button { padding: 10px 12px; }
    .name { font-size: 0.88rem; }
  }

</style>