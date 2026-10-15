<script lang="ts">
  import { onMount, tick } from 'svelte';
  import { goto } from '$app/navigation';
  import Navbar from '$lib/components/Navbar.svelte';
  import { currentUser, signInWithEmail, signInWithGoogle } from '$lib/stores/auth';
  import { track } from '$lib/analytics';
  import { USERNAME_RE } from '$lib/import';
  import { FREE_RUNS_COPY } from '$lib/limits';
  import {
    EMPTY_ONBOARDING_DRAFT,
    ONBOARDING_STORAGE_KEY,
    parseOnboardingDraft,
    recommendedStart,
    type OnboardingDraft,
    type RatingBand,
    type TrainingFocus,
  } from '$lib/onboarding';
  import '$lib/styles/theme.css';

  const RATINGS: { value: RatingBand; label: string }[] = [
    { value: 'under_1000', label: 'Under 1000' },
    { value: '1000_1399', label: '1000–1399' },
    { value: '1400_1799', label: '1400–1799' },
    { value: '1800_2199', label: '1800–2199' },
    { value: '2200_plus', label: '2200+' },
    { value: 'unknown', label: 'Not sure yet' },
  ];
  const FOCUSES: { value: TrainingFocus; label: string; detail: string }[] = [
    { value: 'pawn', label: 'Pawn endings', detail: 'Opposition, passed pawns and promotion races' },
    { value: 'rook', label: 'Rook endings', detail: 'Activity, Lucena and Philidor positions' },
    { value: 'minor', label: 'Minor-piece endings', detail: 'Bishop and knight technique' },
    { value: 'queen', label: 'Queen endings', detail: 'Checks, king safety and perpetuals' },
    { value: 'converting', label: 'Converting a winning position', detail: 'Turning an advantage into a win' },
    { value: 'holding', label: 'Holding a difficult draw', detail: 'Finding the only moves that survive' },
    { value: 'unknown', label: "I'm not sure", detail: 'Start with a quick check-up' },
  ];

  let draft: OnboardingDraft = { ...EMPTY_ONBOARDING_DRAFT };
  let mounted = false;
  let heading: HTMLHeadingElement;
  let connectionError = '';
  let email = '';
  let emailError = '';
  let emailSent = false;
  let authLoading = false;
  $: plan = recommendedStart(draft.focuses);
  $: if (mounted && $currentUser && draft.step === 4) void goto('/onboarding/complete');

  onMount(() => {
    draft = parseOnboardingDraft(localStorage.getItem(ONBOARDING_STORAGE_KEY));
    const params = new URLSearchParams(location.search);
    if (params.get('source') === 'scan') {
      const reportId = params.get('report') ?? '';
      if (/^[0-9a-f-]{36}$/i.test(reportId)) {
        try { sessionStorage.setItem('cc_pending_scan_report', reportId); } catch { /* browser storage unavailable */ }
      }
      const username = params.get('username') ?? '';
      const platform = params.get('platform');
      draft = {
        ...draft,
        step: 4,
        ...(USERNAME_RE.test(username) && (platform === 'lichess' || platform === 'chesscom')
          ? { platform, username, connectionSkipped: false }
          : {}),
      };
      localStorage.setItem(ONBOARDING_STORAGE_KEY, JSON.stringify(draft));
    }
    mounted = true;
    track('onboarding_started', { source: new URLSearchParams(location.search).get('source') ?? 'homepage' });
  });

  function persist(next: OnboardingDraft) {
    draft = next;
    localStorage.setItem(ONBOARDING_STORAGE_KEY, JSON.stringify(next));
    void tick().then(() => heading?.focus());
  }

  function chooseRating(value: RatingBand) {
    persist({ ...draft, ratingBand: value });
  }

  function toggleFocus(value: TrainingFocus) {
    const focuses = value === 'unknown'
      ? ['unknown'] as TrainingFocus[]
      : draft.focuses.includes(value)
        ? draft.focuses.filter((v) => v !== value)
        : [...draft.focuses.filter((v) => v !== 'unknown'), value];
    persist({ ...draft, focuses });
  }

  function next(step: number) {
    if (draft.step === 1) track('onboarding_step_completed', { step: 'rating', answer: draft.ratingBand });
    if (draft.step === 2) track('onboarding_step_completed', { step: 'weak_spots', answers: draft.focuses, answer_count: draft.focuses.length });
    persist({ ...draft, step });
  }

  function connect() {
    const username = draft.username.trim();
    if (!USERNAME_RE.test(username)) {
      connectionError = "That doesn't look like a valid username. Check the spelling or skip this step.";
      return;
    }
    connectionError = '';
    track('onboarding_connection_added', { platform: draft.platform ?? 'lichess' });
    persist({ ...draft, platform: draft.platform ?? 'lichess', username, connectionSkipped: false, step: 4 });
  }

  function skipConnection() {
    track('onboarding_connection_skipped');
    persist({ ...draft, platform: null, username: '', connectionSkipped: true, step: 4 });
  }

  async function google() {
    authLoading = true;
    track('authentication_prompted', { trigger: 'onboarding_plan', provider: 'google' });
    const { error } = await signInWithGoogle();
    if (error) emailError = "Couldn't reach Google sign-in. Try again or use email.";
    authLoading = false;
  }

  async function submitEmail() {
    if (!email.includes('@')) { emailError = 'Enter a valid email address.'; return; }
    authLoading = true;
    emailError = '';
    track('authentication_prompted', { trigger: 'onboarding_plan', provider: 'email' });
    const { error } = await signInWithEmail(email.trim());
    authLoading = false;
    if (error) emailError = error;
    else emailSent = true;
  }
</script>

<svelte:head>
  <title>Build your free endgame plan — ConvertChess</title>
  <meta name="description" content="Answer three quick questions and get a free chess endgame training plan." />
</svelte:head>

<Navbar showStreakAndProfile={true} />
<main class="onboarding-shell">
  <section class="onboarding-card">
    {#if draft.step <= 3}
      <div class="progress" aria-label={`Step ${draft.step} of 3`}><span style={`width:${draft.step / 3 * 100}%`}></span></div>
      <p class="eyebrow">Step {draft.step} of 3</p>
    {:else}
      <p class="eyebrow">Your free training plan</p>
    {/if}
    {#if draft.step <= 3}<a class="skip-all" href="/safe-or-blunder?onboarding=1">Skip questions and start playing →</a>{/if}

    {#if draft.step === 1}
      <h1 bind:this={heading} tabindex="-1">What's your chess rating?</h1>
      <p class="intro">An estimate is fine. We'll use it to recommend the right starting point.</p>
      <div class="options compact">
        {#each RATINGS as option}
          <button class:selected={draft.ratingBand === option.value} aria-pressed={draft.ratingBand === option.value} on:click={() => chooseRating(option.value)}>{option.label}<span>✓</span></button>
        {/each}
      </div>
      <button class="primary" disabled={!draft.ratingBand} on:click={() => next(2)}>Continue →</button>
    {:else if draft.step === 2}
      <h1 bind:this={heading} tabindex="-1">Which endgames cost you the most games?</h1>
      <p class="intro">Pick as many as you like. We'll put these first in your plan.</p>
      <div class="options">
        {#each FOCUSES as option}
          <button class:selected={draft.focuses.includes(option.value)} aria-pressed={draft.focuses.includes(option.value)} on:click={() => toggleFocus(option.value)}>
            <strong>{option.label}</strong><small>{option.detail}</small><span>✓</span>
          </button>
        {/each}
      </div>
      <div class="actions"><button class="back" on:click={() => next(1)}>Back</button><button class="primary" disabled={!draft.focuses.length} on:click={() => next(3)}>Build my plan →</button></div>
    {:else if draft.step === 3}
      <h1 bind:this={heading} tabindex="-1">Want to train with a position from one of your games?</h1>
      <p class="intro">Add your public Lichess or Chess.com username. We'll find an endgame you could have won or drawn and let you replay one for free.</p>
      <div class="platform" role="radiogroup" aria-label="Chess site">
        <button class:active={(draft.platform ?? 'lichess') === 'lichess'} on:click={() => persist({ ...draft, platform: 'lichess' })}>Lichess</button>
        <button class:active={draft.platform === 'chesscom'} on:click={() => persist({ ...draft, platform: 'chesscom' })}>Chess.com</button>
      </div>
      <label for="username">Username</label>
      <input id="username" autocomplete="off" placeholder="Your public username" value={draft.username} on:input={(e) => persist({ ...draft, username: e.currentTarget.value })} />
      {#if connectionError}<p class="error" aria-live="polite">{connectionError}</p>{/if}
      <p class="trust">No password needed. ConvertChess only reads public games and never posts to your account.</p>
      <div class="actions wrap"><button class="back" on:click={() => next(2)}>Back</button><button class="skip" on:click={skipConnection}>Skip for now</button><button class="primary" on:click={connect}>Connect and continue →</button></div>
    {:else}
      <h1 bind:this={heading} tabindex="-1">Start with the endgames that are costing you games.</h1>
      <ol class="plan">
        <li><span>1</span><div><strong>Learn the technique</strong><p>{plan.title} at the right starting point for you.</p></div></li>
        <li><span>2</span><div><strong>Practise it under pressure</strong><p>{plan.body}</p></div></li>
        <li><span>3</span><div><strong>Apply it to your games</strong><p>{draft.platform ? "We'll find one endgame from your games for you to replay free." : 'Connect Lichess or Chess.com later to replay an endgame you let slip.'}</p></div></li>
      </ol>
      <div class="account-card">
        <h2>Save your plan. Create your free account.</h2>
        <p>Keep your progress, get {FREE_RUNS_COPY}, and use your plan on any device.</p>
        {#if $currentUser}
          <a class="primary link" href="/onboarding/complete">Save my plan →</a>
        {:else if emailSent}
          <p class="sent">Check your inbox — we sent a sign-in link to <strong>{email}</strong>.</p>
        {:else}
          <button class="google" disabled={authLoading} on:click={google}>Continue with Google</button>
          <div class="divider"><span>or</span></div>
          <div class="email-row"><input type="email" autocomplete="email" placeholder="you@example.com" bind:value={email} /><button disabled={authLoading} on:click={submitEmail}>Send me a sign-in link</button></div>
          {#if emailError}<p class="error" aria-live="polite">{emailError}</p>{/if}
        {/if}
        <p class="trust">Free account. No card required.</p>
        <p class="legal">By continuing you agree to the <a href="/terms">Terms</a> and acknowledge the <a href="/privacy">Privacy Policy</a>. We'll send a welcome email and at most one practice reminder; unsubscribe anytime.</p>
        <a class="skip-account" href="/safe-or-blunder">Skip for now — keep playing</a>
      </div>
      <button class="back" on:click={() => next(3)}>Back</button>
    {/if}
  </section>
</main>

<style>
  .onboarding-shell{min-height:calc(100vh - 58px);background:#0a0a09;color:#f2f0ec;padding:42px 18px 80px;font-family:Inter,sans-serif}.onboarding-card{max-width:680px;margin:auto}.progress{height:5px;background:#24231f;border-radius:9px;overflow:hidden}.progress span{display:block;height:100%;background:#62db84;transition:width .2s}.eyebrow{margin:22px 0 8px;color:#62db84;font-size:.72rem;font-weight:900;letter-spacing:.12em;text-transform:uppercase}h1{margin:0;font-size:clamp(2rem,6vw,3.2rem);line-height:1.04;letter-spacing:-.04em;outline:none}.intro{color:#aaa69e;line-height:1.6;font-size:1rem;margin:14px 0 25px;max-width:58ch}.options{display:grid;gap:10px}.options.compact{grid-template-columns:repeat(2,minmax(0,1fr))}.options button{position:relative;text-align:left;padding:16px 44px 16px 17px;border:1px solid #302e29;border-radius:13px;background:#171613;color:#eeeae3;font:inherit;cursor:pointer}.options button:hover,.options button.selected{border-color:#62db84;background:#142018}.options strong,.options small{display:block}.options small{color:#918e86;margin-top:5px}.options button>span{display:none;position:absolute;right:16px;top:50%;transform:translateY(-50%);color:#62db84;font-weight:900}.options button.selected>span{display:block}.primary,.back,.skip,.google,.email-row button{border:0;border-radius:11px;font:inherit;font-weight:850;cursor:pointer}.primary{display:inline-block;margin-top:22px;padding:13px 19px;background:#62db84;color:#07140a}.primary:disabled{opacity:.45;cursor:not-allowed}.primary.link{text-decoration:none}.actions{display:flex;justify-content:space-between;align-items:center;gap:12px}.actions.wrap{flex-wrap:wrap}.back,.skip{margin-top:22px;padding:12px;background:transparent;color:#aaa69e}.platform{display:inline-flex;padding:4px;background:#171613;border:1px solid #302e29;border-radius:11px;margin-bottom:14px}.platform button{border:0;border-radius:8px;background:none;color:#99958d;padding:9px 16px;font-weight:800;cursor:pointer}.platform button.active{background:#302e29;color:white}label{display:block;color:#cbc7bf;font-size:.82rem;font-weight:800;margin:3px 0 7px}input{box-sizing:border-box;width:100%;border:1px solid #34322d;border-radius:11px;background:#171613;color:white;padding:13px;font:inherit}input:focus{outline:2px solid #62db84;outline-offset:1px}.trust,.legal{color:#77736c;font-size:.78rem;line-height:1.5}.error{color:#f98b8b;font-size:.84rem}.plan{list-style:none;padding:0;display:grid;gap:12px;margin:25px 0}.plan li{display:flex;gap:14px;padding:15px;border:1px solid #292823;border-radius:13px;background:#141310}.plan li>span{display:grid;place-items:center;width:30px;height:30px;flex:0 0 30px;border-radius:50%;background:#203c26;color:#72f495;font-weight:900}.plan strong{color:white}.plan p{margin:4px 0 0;color:#96928a;line-height:1.45}.account-card{padding:24px;border:1px solid #315a39;border-radius:17px;background:#111b13}.account-card h2{margin:0 0 8px}.account-card>p{color:#aaa69e}.google{width:100%;padding:13px;background:#f5f4f0;color:#181714}.divider{display:flex;align-items:center;gap:12px;color:#6f6b64;margin:13px 0}.divider:before,.divider:after{content:'';height:1px;background:#34322d;flex:1}.email-row{display:flex;gap:9px}.email-row button{flex:0 0 auto;background:#62db84;color:#07140a;padding:0 15px}.legal a{color:#aaa69e}.sent{padding:13px;border-radius:10px;background:#1a2b1e;color:#ccebd4!important}@media(max-width:560px){.options.compact{grid-template-columns:1fr}.email-row{flex-direction:column}.email-row button{padding:13px}.actions .primary{width:100%;order:-1;text-align:center}.onboarding-shell{padding-top:26px}}
  .skip-all{float:right;margin-top:16px;color:#aaa69e;font-size:.8rem}.skip-account{display:block;margin-top:14px;text-align:center;color:#aaa69e;font-size:.82rem}
</style>
