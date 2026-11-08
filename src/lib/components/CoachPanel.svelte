<script lang="ts">
  import { fly, fade } from 'svelte/transition';

  export let status: string;
  export const streak: number = 0;

  export let isShaking = false;
  export let isSuccess = false;
  export let isFailed = false;

  export let drillName = 'Loading...';
  export let drillIndex = 0;
  export let drillMoveIndex = 0;

  export let coachHidden = false;
  export const practiceMode: boolean = false;
  export let onToggleCoach: () => void;
  export let onReset: () => void;
  export let onRetry: () => void;
  export let onBack: () => void;
  export let onForward: () => void;
  export let onNext: () => void;

  let scrollEl: HTMLDivElement | null = null;
  let showScrollHint = false;

  function checkOverflow() {
    if (!scrollEl) return;
    showScrollHint = scrollEl.scrollHeight > scrollEl.clientHeight + 8;
  }

  function onScroll() {
    if (!scrollEl) return;
    const atBottom = scrollEl.scrollTop + scrollEl.clientHeight >= scrollEl.scrollHeight - 8;
    showScrollHint = !atBottom;
  }

  $: if (status !== undefined) {
    showScrollHint = false;
    setTimeout(() => checkOverflow(), 420);
  }
</script>

<div class="coach-panel">
  <div class="panel-header">
    <div class="header-top">
      <span class="drill-count">DRILL #{drillIndex + 1}</span>
    </div>
    <h2 class="drill-title">{drillName}</h2>
  </div>

  <div class="coach-body">
    
    <div class="avatar-container">
      {#if isSuccess}
        <svg class="custom-icon trophy-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M8 21h8M12 17v4M7 4h10c0 5-1 7-5 7S7 9 7 4zM6 9H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h2M18 9h2a2 2 0 0 0 2-2V5a2 2 0 0 0-2-2h-2"/>
        </svg>
      {:else}
        <svg class="coach-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" xmlns="http://www.w3.org/2000/svg">
          <line x1="12" y1="2" x2="12" y2="6.5"/>
          <line x1="9.5" y1="4.25" x2="14.5" y2="4.25"/>
          <path d="M8 18c0-4 1.8-6.5 4-6.5s4 2.5 4 6.5"/>
          <path d="M10 22c0-2.2 1-3.5 2-3.5s2 1.3 2 3.5"/>
          <line x1="8" y1="22" x2="16" y2="22"/>
        </svg>
      {/if}
    </div>
    
    {#if !coachHidden}
      <div
        class="speech-bubble"
        class:shake={isShaking}
        class:success-bubble={isSuccess}
        class:failed-bubble={isFailed}
      >
        <div class="bubble-scroll-area" bind:this={scrollEl} on:scroll={onScroll}>
          {#key status}
            <div class="bubble-content" in:fly={{ y: 14, duration: 340, delay: 40 }} out:fade={{ duration: 120 }}>
              {@html status}
            </div>
          {/key}
        </div>
        {#if showScrollHint}
          <div class="scroll-hint" transition:fade={{ duration: 200 }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"></polyline></svg>
          </div>
        {/if}
      </div>
    {/if}
  </div>

  <div class="panel-footer">
    {#if isSuccess}
      <button class="btn-next" on:click={onNext}>
        <span>Next Drill</span>
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"></polyline></svg>
      </button>
    {:else if isFailed}
      <div class="failed-row">
        <button class="btn-retry" on:click={onRetry}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="1 4 1 10 7 10"></polyline><path d="M3.51 15a9 9 0 1 0 .49-4"></path></svg>
          <span>Try Again</span>
        </button>
        <button class="btn-reset-small" on:click={onReset} title="Reset Drill">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"></path><path d="M3 3v5h5"></path></svg>
        </button>
      </div>
    {:else}
      <div class="controls-row">
        <div class="left-group">
          <button
            class="icon-btn"
            class:active={coachHidden}
            title={coachHidden ? 'Show help' : 'Hide help'}
            on:click={onToggleCoach}
          >
            {#if coachHidden}
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/>
                <line x1="1" y1="1" x2="23" y2="23"/>
              </svg>
            {:else}
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
                <circle cx="12" cy="12" r="3"/>
              </svg>
            {/if}
          </button>

          <button class="icon-btn" title="Reset Position" on:click={onReset}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"></path><path d="M3 3v5h5"></path></svg>
          </button>
        </div>

        <div class="nav-group">
          <button class="nav-btn" aria-label="Previous move" on:click={onBack} disabled={drillMoveIndex === 0}>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"></polyline></svg>
          </button>
          <button class="nav-btn" aria-label="Next move" on:click={onForward} disabled={isSuccess}>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"></polyline></svg>
          </button>
        </div>
      </div>
    {/if}
  </div>
</div>

<style>
  /* --- CONTAINER --- */
  .coach-panel {
    background: #1c2d22;
    border: 1px solid #253c2e;
    border-radius: 16px;
    width: 100%;
    max-width: 400px;
    display: flex;
    flex-direction: column;
    overflow: hidden;
    box-shadow: 0 20px 40px rgba(0,0,0,0.5);
    font-family: 'Nunito Variable', sans-serif;
    height: 85vh;
    transition: border-color 0.3s;
  }
  
  /* --- HEADER --- */
  .panel-header {
    padding: 20px 24px;
    border-bottom: 1px solid #253c2e;
    background: #1e3225;
    flex-shrink: 0;
  }

  .header-top { display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px; }
  .drill-count { font-size: 0.75rem; font-weight: 700; color: #5d7f63; letter-spacing: 1px; text-transform: uppercase; }

  .drill-title { margin: 0; font-size: 1.3rem; color: #fff; font-weight: 700; letter-spacing: -0.5px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }

  /* --- BODY --- */
  .coach-body { flex: 1; padding: 24px; display: flex; flex-direction: column; gap: 18px; position: relative; overflow: hidden; }

  .avatar-container {
    width: 44px; height: 44px; background: #1e3225; 
    border: 2px solid #b6eb88; box-shadow: 0 0 12px rgba(182, 235, 136, 0.3); color: #b6eb88;
    border-radius: 50%; display: grid; place-items: center; flex-shrink: 0; margin-bottom: -12px; z-index: 2;
    transition: all 0.3s;
  }
  .custom-icon { width: 32px; height: 32px; }
  .trophy-icon { color: #ffd700; filter: drop-shadow(0 0 8px rgba(255, 215, 0, 0.4)); stroke-width: 2.5; }
  .coach-icon { width: 26px; height: 26px; }

  /* --- SCROLL FADE INDICATOR --- */
  .scroll-hint {
    position: absolute;
    bottom: 0;
    left: 0;
    right: 0;
    height: 64px;
    background: linear-gradient(to bottom, transparent, rgba(39, 63, 48, 0.97));
    display: flex;
    align-items: flex-end;
    justify-content: center;
    padding-bottom: 10px;
    pointer-events: none;
    border-radius: 0 0 16px 16px;
    color: #4c7153;
  }
  .speech-bubble.success-bubble .scroll-hint {
    background: linear-gradient(to bottom, transparent, rgba(44, 66, 52, 0.97));
  }
  .speech-bubble.failed-bubble .scroll-hint {
    background: linear-gradient(to bottom, transparent, rgba(30, 49, 36, 0.97));
  }

  /* BUBBLE */
  .speech-bubble {
    background: #273f30; border: 1px solid #2c4234; border-radius: 4px 16px 16px 16px; position: relative; color: #ffffff; 
    transition: all 0.3s ease; box-shadow: 0 4px 10px rgba(0,0,0,0.2);
    display: flex; flex-direction: column; flex-grow: 1; max-height: 100%; overflow: hidden; 
  }
  .bubble-scroll-area { padding: 24px 26px; overflow-y: auto; height: 100%; scrollbar-width: thin; scrollbar-color: #2c4234 transparent; }
  .bubble-content { font-size: 1.08rem; font-weight: 400; line-height: 1.75; }

  .speech-bubble.success-bubble { border-color: #b6eb88; background: rgba(182, 235, 136, 0.08); }
  .speech-bubble.failed-bubble { border-color: #ef4444; background: rgba(255, 68, 68, 0.05); }

  .shake { animation: shake 0.4s cubic-bezier(.36,.07,.19,.97) both; }
  @keyframes shake { 10%, 90% { transform: translateX(-1px); } 20%, 80% { transform: translateX(2px); } 30%, 50%, 70% { transform: translateX(-4px); } 40%, 60% { transform: translateX(4px); } }

  /* --- FOOTER --- */
  .panel-footer { padding: 16px 24px; border-top: 1px solid #253c2e; background: #1e3225; min-height: 76px; display: flex; align-items: center; flex-shrink: 0; }
  .controls-row { display: flex; justify-content: space-between; width: 100%; align-items: center; }
  .left-group, .nav-group { display: flex; gap: 10px; }

  .icon-btn, .nav-btn {
    background: #2c4234; border: 1px solid transparent; color: #999; width: 42px; height: 42px;
    border-radius: 8px; display: grid; place-items: center; cursor: pointer; transition: all 0.2s;
  }
  .icon-btn:hover, .nav-btn:hover:not(:disabled) { background: #2c4234; color: #fff; border-color: #3c5f43; transform: translateY(-1px); }
  .nav-btn:disabled { opacity: 0.3; cursor: default; transform: none; }
  .icon-btn.active { color: #fff; border-color: #4c7153; background: #2c4234; }

  .btn-next {
    width: 100%; background: #b6eb88; color: #131f19; border: none; padding: 14px;
    border-radius: 8px; font-weight: 800; font-size: 1rem; display: flex; align-items: center; justify-content: center;
    gap: 8px; cursor: pointer; transition: all 0.2s; box-shadow: 0 4px 15px rgba(182, 235, 136, 0.4);
  }
  .btn-next:hover { transform: translateY(-2px); background: #b6eb88; box-shadow: 0 6px 20px rgba(182, 235, 136, 0.5); }
  /* FAILED STATE */
  .failed-row { display: flex; gap: 10px; width: 100%; }
  
  .btn-retry {
    flex: 1; background: #ef4444; color: #fff; border: none; padding: 14px;
    border-radius: 8px; font-weight: 800; font-size: 1rem; display: flex; align-items: center; justify-content: center;
    gap: 8px; cursor: pointer; transition: all 0.2s; box-shadow: 0 4px 15px rgba(255, 68, 68, 0.3);
  }
  .btn-retry:hover { transform: translateY(-2px); background: #ff5555; box-shadow: 0 6px 20px rgba(255, 68, 68, 0.4); }

  .btn-reset-small {
    background: #2c4234; border: 1px solid #3c5f43; color: #999; width: 52px;
    border-radius: 8px; display: grid; place-items: center; cursor: pointer; transition: all 0.2s; flex-shrink: 0;
  }
  .btn-reset-small:hover { background: #2c4234; color: #fff; transform: translateY(-1px); }

  @media (max-width: 700px) {
    .coach-panel {
      height: auto;
      max-width: 100%;
      border-radius: 0;
      border: none;
      border-bottom: 1px solid #253c2e;
      box-shadow: none;
    }
    /* Hide header and footer — drill name and controls live elsewhere on mobile */
    .panel-header { display: none; }
    .panel-footer { display: none; }
    .coach-body { padding: 12px 14px; gap: 10px; }
    .avatar-container { width: 36px; height: 36px; margin-bottom: -8px; }
    .coach-icon { width: 20px; height: 20px; }
    .bubble-scroll-area { padding: 14px 16px; height: 28vh; max-height: 28vh; }
    .bubble-content { font-size: 0.92rem; line-height: 1.6; }
  }
</style>