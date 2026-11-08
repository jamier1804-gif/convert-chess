<script lang="ts">
  import { goto } from '$app/navigation';
  import '$lib/redesign/tokens.css';
  import ShellIcon from '$lib/components/redesign/ShellIcon.svelte';
  import { SUBJECTS } from '$lib/redesign/subjects';
  import { showSignInModal } from '$lib/stores/auth';

  // First-run questions. They only shape the first screen the learner sees:
  // answers are kept on this device until there is a profile to save them to.
  type Option = { id: string; label: string; hint?: string };
  const goals: Option[] = [
    { id: 'win', label: 'Win more games', hint: 'Stop dropping points' },
    { id: 'basics', label: 'Learn the basics', hint: 'Start from the ground up' },
    { id: 'improve', label: 'Get past a plateau', hint: 'Fix what is holding me back' },
    { id: 'fun', label: 'Just for fun', hint: 'A little chess each day' },
  ];
  const levels: Option[] = [
    { id: 'new', label: 'New to chess', hint: 'I know how the pieces move' },
    { id: 'casual', label: 'Casual player', hint: 'Under 1000' },
    { id: 'club', label: 'Club player', hint: '1000 to 1600' },
    { id: 'strong', label: 'Strong player', hint: '1600+' },
  ];
  const paces: Option[] = [
    { id: '5', label: '5 minutes a day', hint: 'Casual' },
    { id: '10', label: '10 minutes a day', hint: 'Regular' },
    { id: '15', label: '15 minutes a day', hint: 'Serious' },
    { id: '30', label: '30 minutes a day', hint: 'Intense' },
  ];

  const steps = ['goal', 'level', 'subjects', 'pace', 'ready'] as const;
  let step = 0;
  let goal = '';
  let level = '';
  let picked: string[] = [];
  let pace = '';

  $: name = steps[step];
  $: canContinue = name === 'goal' ? !!goal : name === 'level' ? !!level : name === 'subjects' ? picked.length > 0 : name === 'pace' ? !!pace : true;
  $: pct = (step / (steps.length - 1)) * 100;

  function toggle(id: string) { picked = picked.includes(id) ? picked.filter((p) => p !== id) : [...picked, id]; }
  function next() {
    if (!canContinue) return;
    if (step < steps.length - 1) { step += 1; return; }
    finish('/');
  }
  function finish(href: string) {
    try { localStorage.setItem('cc-welcome-v1', JSON.stringify({ goal, level, subjects: picked, pace, at: Date.now() })); } catch { /* optional browser storage */ }
    void goto(href);
  }
</script>

<svelte:head><title>Welcome | ConvertChess</title></svelte:head>

<div class="cc-app flow">
  <header>
    <button class="back" aria-label="Back" disabled={step === 0} on:click={() => (step -= 1)}><ShellIcon name="back" size={22} /></button>
    <span class="track" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow={Math.round(pct)}><i style="width:{Math.max(pct, 4)}%"></i></span>
    <a class="skip" href="/">Skip</a>
  </header>

  <main>
    <div class="body">
      {#if name === 'goal'}
        <h1>What brings you here?</h1>
        <div class="opts">{#each goals as o (o.id)}<button class:on={goal === o.id} on:click={() => (goal = o.id)}><span><strong>{o.label}</strong><small>{o.hint}</small></span></button>{/each}</div>
      {:else if name === 'level'}
        <h1>How would you describe your chess?</h1>
        <div class="opts">{#each levels as o (o.id)}<button class:on={level === o.id} on:click={() => (level = o.id)}><span><strong>{o.label}</strong><small>{o.hint}</small></span></button>{/each}</div>
      {:else if name === 'subjects'}
        <h1>What do you want to learn?</h1>
        <p class="sub">Pick as many as you like.</p>
        <div class="opts">
          {#each SUBJECTS as s (s.id)}
            <button class="subject s-{s.id}" class:on={picked.includes(s.id)} aria-pressed={picked.includes(s.id)} on:click={() => toggle(s.id)}>
              <img src="/pieces/cburnett/{s.piece}.svg" alt="" width="40" height="40" />
              <span><strong>{s.name}</strong><small>{s.tagline}</small></span>
            </button>
          {/each}
        </div>
      {:else if name === 'pace'}
        <h1>How much time can you spare?</h1>
        <p class="sub">You can change this any time.</p>
        <div class="opts">{#each paces as o (o.id)}<button class:on={pace === o.id} on:click={() => (pace = o.id)}><span><strong>{o.label}</strong><small>{o.hint}</small></span></button>{/each}</div>
      {:else}
        <div class="done">
          <span class="disc"><img src="/pieces/cburnett/wN.svg" alt="" width="84" height="84" /></span>
          <h1>You are all set.</h1>
          <p class="sub">Your first lesson takes about five minutes.</p>
        </div>
      {/if}
    </div>
  </main>

  <footer>
    <div class="ui-bar">
      <button class="ui-btn big" disabled={!canContinue} on:click={next}>{name === 'ready' ? 'Start my first lesson' : 'Continue'}</button>
      {#if name === 'ready'}<button class="ui-btn ghost big" on:click={() => showSignInModal('course-save')}>Create profile to save progress</button>{/if}
    </div>
  </footer>
</div>

<style>
  .flow { display: flex; flex-direction: column; height: 100vh; height: 100dvh; }
  header { display: flex; align-items: center; gap: 18px; width: 100%; max-width: 760px; margin: 0 auto; padding: 22px 20px; }
  .back { display: grid; place-items: center; width: 40px; height: 40px; border: 0; border-radius: 50%; background: transparent; color: var(--muted); }
  .back:hover:not([disabled]) { background: var(--surface-2); color: var(--text); }
  .back[disabled] { opacity: .3; cursor: default; }
  .track { flex: 1; height: 14px; border-radius: 9px; background: var(--surface-3); overflow: hidden; }
  .track i { display: block; height: 100%; border-radius: inherit; background: var(--accent); transition: width .3s; }
  .skip { color: var(--faint); font-size: 12px; font-weight: 850; letter-spacing: .06em; text-transform: uppercase; }
  .skip:hover { color: var(--text); }
  main { flex: 1; min-height: 0; overflow-y: auto; display: grid; align-items: center; padding: 8px 20px 32px; }
  .body { width: 100%; max-width: 620px; margin: 0 auto; }
  h1 { font-size: clamp(26px, 4vw, 34px); line-height: 1.15; letter-spacing: -.04em; font-weight: 900; text-align: center; }
  .sub { margin-top: 10px; text-align: center; color: var(--muted); font-size: 15px; }
  .opts { display: grid; gap: 12px; margin-top: 30px; }
  .opts button {
    display: flex; align-items: center; gap: 16px; padding: 16px 20px; text-align: left; color: var(--text);
    background: var(--surface); border: 2px solid var(--line); border-radius: var(--r-lg); box-shadow: 0 4px 0 var(--line);
    transition: transform .08s, box-shadow .08s, border-color .15s, background .15s;
  }
  .opts button:hover { background: var(--surface-2); }
  .opts button:active { transform: translateY(3px); box-shadow: 0 1px 0 var(--line); }
  .opts button.on { border-color: var(--accent); background: color-mix(in srgb, var(--accent) 12%, var(--surface)); box-shadow: 0 4px 0 var(--accent-edge); }
  .opts strong { display: block; font-size: 16px; }
  .opts small { display: block; margin-top: 3px; color: var(--muted); font-size: 12px; }
  .opts .subject.on { border-color: var(--c); background: color-mix(in srgb, var(--c) 12%, var(--surface)); box-shadow: 0 4px 0 color-mix(in srgb, var(--c) 40%, var(--bg)); }
  .done { display: grid; justify-items: center; gap: 4px; }
  .disc {
    display: grid; place-items: center; width: 150px; height: 150px; margin-bottom: 22px; border-radius: 50%; border: 6px solid #8fbd7c;
    background: conic-gradient(#8bbf76 25%, #6ea45c 0 50%, #8bbf76 0 75%, #6ea45c 0); background-size: 46px 46px; box-shadow: 0 8px 0 #3f6a3d; transform: rotate(-6deg);
  }
  footer { border-top: 1px solid var(--line); padding: 18px 20px calc(18px + env(safe-area-inset-bottom)); background: var(--side); }
  .ui-bar { display: grid; gap: 10px; max-width: 620px; margin: 0 auto; }
  .big { width: 100%; padding: 16px; font-size: 14px; letter-spacing: .06em; text-transform: uppercase; }
</style>
