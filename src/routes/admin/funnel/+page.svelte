<script lang="ts">
  import { onMount } from 'svelte';
  import Navbar from '$lib/components/Navbar.svelte';
  import { currentUser } from '$lib/stores/auth';
  import { authedFetch } from '$lib/authedFetch';
  import '$lib/styles/theme.css';

  interface Step {
    key: string;
    label: string;
    count: number;
    pctOfFirst: number;
    pctOfPrev: number | null;
  }

  let days = 30;
  let steps: Step[] = [];
  let loading = true;
  let errorMessage = '';

  async function load() {
    loading = true;
    errorMessage = '';
    try {
      const res = await authedFetch(`/api/admin/funnel?days=${days}`);
      if (res.status === 401) { errorMessage = 'Sign in with an admin account to view this.'; return; }
      if (res.status === 403) { errorMessage = 'This account does not have admin access.'; return; }
      if (!res.ok) { errorMessage = `Failed to load (${res.status}).`; return; }
      const body = await res.json();
      steps = body.steps;
    } catch (e: any) {
      errorMessage = e?.message ?? 'Failed to load';
    } finally {
      loading = false;
    }
  }

  onMount(() => {
    const unsub = currentUser.subscribe((u) => { if (u) load(); else loading = false; });
    return unsub;
  });

  $: maxCount = Math.max(1, ...steps.map((s) => s.count));
</script>

<svelte:head><title>Funnel — Admin</title></svelte:head>

<Navbar />

<main class="page">
  <header>
    <h1>Sales funnel</h1>
    <p class="sub">Diagnosis → plan → practice → pricing → checkout → paid, by distinct visitor.</p>
    <div class="controls">
      <label for="days">Window</label>
      <select id="days" bind:value={days} on:change={load}>
        <option value={7}>Last 7 days</option>
        <option value={30}>Last 30 days</option>
        <option value={90}>Last 90 days</option>
      </select>
    </div>
  </header>

  {#if !$currentUser}
    <p class="msg">Sign in with an admin account to view this.</p>
  {:else if loading}
    <p class="msg">Loading…</p>
  {:else if errorMessage}
    <p class="msg error">{errorMessage}</p>
  {:else}
    <ol class="funnel">
      {#each steps as step, i}
        <li>
          <div class="row-head">
            <span class="label">{step.label}</span>
            <span class="count">{step.count.toLocaleString()}</span>
          </div>
          <div class="bar-track">
            <div class="bar-fill" style="width: {maxCount ? (step.count / maxCount) * 100 : 0}%"></div>
          </div>
          <div class="row-foot">
            <span>{step.pctOfFirst}% of step 1</span>
            {#if i > 0}
              <span class:drop={step.pctOfPrev !== null && step.pctOfPrev < 50}>
                {step.pctOfPrev === null ? '—' : `${step.pctOfPrev}% of previous step`}
              </span>
            {/if}
          </div>
        </li>
      {/each}
    </ol>
  {/if}
</main>

<style>
  .page { max-width: 640px; margin: 0 auto; padding: 40px 24px 80px; color: #e8e8e6; }
  header { margin-bottom: 28px; }
  h1 { font-size: 1.6rem; font-weight: 800; letter-spacing: -0.02em; margin: 0 0 8px; }
  .sub { color: #9a9a93; margin: 0 0 16px; font-size: 0.92rem; }
  .controls { display: flex; align-items: center; gap: 10px; }
  .controls label { color: #8a8a83; font-size: 0.82rem; }
  .controls select {
    background: #141412; border: 1px solid #2a2a26; color: #e8e8e6;
    border-radius: 8px; padding: 6px 10px; font-size: 0.85rem;
  }
  .msg { color: #9a9a93; font-size: 0.95rem; }
  .msg.error { color: #e08a8a; }

  .funnel { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 18px; }
  .funnel li { background: #141412; border: 1px solid #2a2a26; border-radius: 12px; padding: 14px 16px; }
  .row-head { display: flex; justify-content: space-between; align-items: baseline; margin-bottom: 8px; }
  .label { font-weight: 700; color: #e8e8e6; font-size: 0.94rem; }
  .count { font-variant-numeric: tabular-nums; color: #c8d8a0; font-weight: 800; }
  .bar-track { background: #1f1f1c; border-radius: 999px; height: 8px; overflow: hidden; }
  .bar-fill { background: #44cc44; height: 100%; border-radius: 999px; transition: width 200ms; }
  .row-foot { display: flex; justify-content: space-between; margin-top: 8px; color: #77746d; font-size: 0.76rem; }
  .row-foot .drop { color: #e0a44a; font-weight: 700; }
</style>
