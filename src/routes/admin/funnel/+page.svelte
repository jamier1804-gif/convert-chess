<script lang="ts">
  import { onMount } from 'svelte';
  import Navbar from '$lib/components/Navbar.svelte';
  import { currentUser, signInWithPassword, signOut } from '$lib/stores/auth';
  import { authedFetch } from '$lib/authedFetch';
  import '$lib/styles/theme.css';

  interface Step { key: string; label: string; hint: string; count: number; pctOfCohort: number; pctOfPrev: number | null }
  interface SourceRow { source: string; medium: string; campaign: string; landed: number; accounts: number; paying: number }
  interface Money { [currency: string]: number }
  interface Billing {
    newPayingCustomers: number; newCustomerRevenue: Money;
    recurringPayments: number; recurringRevenue: Money;
    trialsStarted: number; refunds: number; refundedAmount: Money; failedPayments: number;
    sources: Array<{ source: string; medium: string; campaign: string; trials: number; newCustomers: number; revenue: Money }>;
  }
  interface Report {
    days: number;
    since: string;
    clippedTo: 'baseline' | 'consent_gate' | null;
    preBaseline: boolean;
    source: string | null;
    medium: string | null;
    excluded: { adminVisitors: number };
    sourceOptions: string[];
    journey: { cohort: number; steps: Step[]; sources: SourceRow[] };
    accounts: { allNewAccounts: number | null; trackedSignUps: number; returningSignIns: number };
    billingAvailable: boolean;
    billing: Billing | null;
    aggregateEventsAvailable: boolean;
    aggregateEvents: Array<{ event: string; path: string; affiliate: string; utm_source: string; utm_medium: string; utm_campaign: string; count: number }>;
    stepCounts: Array<{ step: string; label: string; count: number }>;
    allSteps: Record<string, number>;
    stepsByCampaign: Record<string, Record<string, number>>;
  }

  let days = 30;
  let source = '';
  let medium = '';
  let preBaseline = false;
  let includeTest = false;
  let report: Report | null = null;
  let loading = true;
  let errorMessage = '';
  let viewerEmail = '';
  let viewerPassword = '';
  let signingIn = false;
  let signInError = '';

  async function viewerSignIn() {
    const email = viewerEmail.trim();
    if (!email || !viewerPassword) {
      signInError = 'Enter the reporting email and password.';
      return;
    }
    signingIn = true;
    signInError = '';
    const result = await signInWithPassword(email, viewerPassword);
    signingIn = false;
    if (result.error) {
      signInError = 'The reporting email or password was not accepted.';
      return;
    }
    viewerPassword = '';
  }

  async function switchAccount() {
    await signOut({ redirectTo: window.location.pathname });
    report = null;
    errorMessage = '';
  }

  async function load() {
    loading = true;
    errorMessage = '';
    try {
      const params = new URLSearchParams({ days: String(days) });
      if (source) params.set('source', source);
      if (medium) params.set('medium', medium);
      if (preBaseline) params.set('preBaseline', '1');
      if (includeTest) params.set('includeTest', '1');
      const res = await authedFetch(`/api/admin/funnel?${params}`);
      if (res.status === 401) { errorMessage = 'Sign in with a reporting account to view this.'; return; }
      if (res.status === 403) { errorMessage = 'This account does not have reporting access.'; return; }
      if (!res.ok) { errorMessage = `Failed to load (${res.status}).`; return; }
      report = await res.json();
    } catch (e: any) {
      errorMessage = e?.message ?? 'Failed to load';
    } finally {
      loading = false;
    }
  }

  function filterTo(s: string, m = '') {
    source = s;
    medium = m;
    load();
  }

  function when(iso: string): string {
    return new Date(iso).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Europe/London' });
  }

  function money(m: Money | undefined): string {
    const parts = Object.entries(m ?? {}).map(([currency, cents]) => {
      try { return new Intl.NumberFormat('en-GB', { style: 'currency', currency }).format(cents / 100); }
      catch { return `${(cents / 100).toFixed(2)} ${currency}`; }
    });
    return parts.length ? parts.join(' + ') : '—';
  }

  onMount(() => {
    const unsub = currentUser.subscribe((u) => { if (u) load(); else loading = false; });
    return unsub;
  });

  $: steps = report?.journey.steps ?? [];
  $: coach = report?.stepCounts ?? [];
  $: coachMax = Math.max(1, ...coach.map((s) => s.count));
  $: campaigns = Object.entries(report?.stepsByCampaign ?? {}).sort((a, b) => (b[1].landing ?? 0) - (a[1].landing ?? 0));
  $: otherSteps = Object.entries(report?.allSteps ?? {}).filter(([k]) => !coach.some((c) => c.step === k)).sort((a, b) => b[1] - a[1]);
  $: maxCount = Math.max(1, ...steps.map((s) => s.count));
</script>

<svelte:head><title>Funnel — Admin</title></svelte:head>

<Navbar />

<main class="page">
  <header>
    <h1>Sales funnel</h1>
    <p class="sub">How visitors become accounts and paying customers, and where they came from.</p>
    <div class="controls">
      <label>
        <span>Window</span>
        <select bind:value={days} on:change={load}>
          <option value={7}>Last 7 days</option>
          <option value={30}>Last 30 days</option>
          <option value={90}>Last 90 days</option>
        </select>
      </label>
      <label>
        <span>Traffic source</span>
        <select bind:value={source} on:change={() => filterTo(source)}>
          <option value="">All sources</option>
          {#each report?.sourceOptions ?? [] as s}<option value={s}>{s}</option>{/each}
          {#if source && !(report?.sourceOptions ?? []).includes(source)}<option value={source}>{source}</option>{/if}
        </select>
      </label>
      {#if medium}
        <button class="chip" on:click={() => filterTo(source)}>Medium: {medium} ✕</button>
      {/if}
      <label class="check"><input type="checkbox" bind:checked={preBaseline} on:change={load} /> Include data from before 12 Oct 2026</label>
    </div>
  </header>

  {#if !$currentUser}
    <form class="viewer-login" on:submit|preventDefault={viewerSignIn}>
      <h2>Reporting access</h2>
      <p>Sign in with a read-only reporting account.</p>
      <label>
        <span>Email</span>
        <input type="email" bind:value={viewerEmail} autocomplete="username" required />
      </label>
      <label>
        <span>Password</span>
        <input type="password" bind:value={viewerPassword} autocomplete="current-password" required />
      </label>
      {#if signInError}<p class="login-error" role="alert">{signInError}</p>{/if}
      <button type="submit" disabled={signingIn}>{signingIn ? 'Signing in…' : 'Sign in'}</button>
    </form>
  {:else if loading && !report}
    <p class="msg">Loading…</p>
  {:else if errorMessage}
    <div class="msg error">
      <p>{errorMessage}</p>
      <button class="switch" on:click={switchAccount}>Use another account</button>
    </div>
  {:else if report}
    <section>
      <div class="section-head">
        <h2>Revenue</h2>
        <label class="check"><input type="checkbox" bind:checked={includeTest} on:change={load} /> Include test-mode payments</label>
      </div>
      <p class="note">Every customer, from Lemon Squeezy billing records{report.source ? ' (not filtered by source)' : ''}. Each webhook is counted once.</p>
      {#if !report.billingAvailable || !report.billing}
        <p class="msg">Billing records aren't set up yet — run <code>supabase/20261012_funnel_billing_events.sql</code>.</p>
      {:else}
        <div class="cards">
          <div class="card"><span class="num">{report.billing.newPayingCustomers}</span><span class="lbl">New paying customers</span><span class="sub2">{money(report.billing.newCustomerRevenue)}</span></div>
          <div class="card"><span class="num">{report.billing.recurringPayments}</span><span class="lbl">Renewal payments</span><span class="sub2">{money(report.billing.recurringRevenue)}</span></div>
          <div class="card"><span class="num">{report.billing.trialsStarted}</span><span class="lbl">Free trials started</span></div>
          <div class="card"><span class="num">{report.billing.refunds}</span><span class="lbl">Refunds</span><span class="sub2">{money(report.billing.refundedAmount)}</span></div>
          <div class="card"><span class="num">{report.billing.failedPayments}</span><span class="lbl">Failed payments</span></div>
        </div>
        {#if report.billing.sources.length}
          <h3>Sales by checkout source</h3>
          <div class="table-wrap">
            <table>
              <thead><tr><th>Source</th><th>Medium</th><th>Campaign</th><th>Trials</th><th>Customers</th><th>Revenue</th></tr></thead>
              <tbody>
                {#each report.billing.sources as row}
                  <tr><td>{row.source}</td><td>{row.medium}</td><td>{row.campaign}</td><td>{row.trials}</td><td>{row.newCustomers}</td><td>{money(row.revenue)}</td></tr>
                {/each}
              </tbody>
            </table>
          </div>
        {/if}
      {/if}
    </section>

    <section>
      <h2>Coach funnel</h2>
      <p class="note">Every visitor, from the anonymous daily step counters (no cookies or consent needed), over the window. These are totals, not people: a step done twice counts twice. “Of previous” compares each step with the one above it.</p>
      <ol class="funnel">
        {#each coach as step, i}
          {@const prev = i > 0 ? coach[i - 1].count : 0}
          {@const pct = i > 0 && prev ? Math.round((step.count / prev) * 100) : null}
          <li>
            <div class="row-head">
              <span class="label">{step.label}</span>
              <span class="count">{step.count.toLocaleString()}</span>
            </div>
            <div class="bar-track"><div class="bar-fill" style="width: {(step.count / coachMax) * 100}%"></div></div>
            <div class="row-foot">
              <span>{step.step}</span>
              <span>{#if i > 0}<span class:drop={pct !== null && pct < 50}>{pct === null ? '—' : `${pct}% of previous`}</span>{/if}</span>
            </div>
          </li>
        {/each}
      </ol>
      {#if campaigns.length}
        <div class="table-wrap">
          <table>
            <thead><tr><th>Campaign</th>{#each coach as c}<th title={c.label}>{c.step.replace(/_/g, ' ')}</th>{/each}</tr></thead>
            <tbody>
              {#each campaigns as [campaign, counts]}
                <tr><td>{campaign}</td>{#each coach as c}<td>{counts[c.step] ?? 0}</td>{/each}</tr>
              {/each}
            </tbody>
          </table>
        </div>
      {/if}
      {#if otherSteps.length}
        <details>
          <summary>Every other step ({otherSteps.length})</summary>
          <div class="table-wrap">
            <table>
              <thead><tr><th>Step</th><th>Count</th></tr></thead>
              <tbody>{#each otherSteps as [step, count]}<tr><td>{step}</td><td>{count}</td></tr>{/each}</tbody>
            </table>
          </div>
        </details>
      {/if}
    </section>

    <section>
      <h2>Anonymous product events</h2>
      <p class="note">Daily aggregate counts only. No visitor, session or account IDs are retained.</p>
      {#if !report.aggregateEventsAvailable}
        <p class="msg">Aggregate events aren't set up yet — run <code>supabase/20261027_aggregate_product_events.sql</code>.</p>
      {:else if report.aggregateEvents.length}
        <div class="table-wrap">
          <table>
            <thead><tr><th>Event</th><th>Page</th><th>Affiliate/source</th><th>Campaign</th><th>Count</th></tr></thead>
            <tbody>
              {#each report.aggregateEvents as row}
                <tr>
                  <td>{row.event}</td><td>{row.path}</td>
                  <td>{row.affiliate !== '(none)' ? `aff:${row.affiliate}` : row.utm_source}</td>
                  <td>{row.utm_campaign}</td><td>{row.count.toLocaleString()}</td>
                </tr>
              {/each}
            </tbody>
          </table>
        </div>
      {:else}
        <p class="msg">No aggregate events in this window.</p>
      {/if}
    </section>

    <section>
      <h2>Accounts</h2>
      <p class="note">Since {when(report.since)}, the same period as the visitor journey. Admin accounts are left out.</p>
      <div class="cards">
        <div class="card"><span class="num">{report.accounts.allNewAccounts ?? '—'}</span><span class="lbl">New accounts</span><span class="sub2">Everyone, from sign-in records</span></div>
        <div class="card"><span class="num">{report.accounts.trackedSignUps}</span><span class="lbl">Legacy tracked sign-ups</span><span class="sub2">Historical identified analytics only</span></div>
        <div class="card"><span class="num">{report.accounts.returningSignIns}</span><span class="lbl">Legacy returning sign-ins</span><span class="sub2">Historical identified analytics only</span></div>
      </div>
    </section>

    <section>
      <h2>Historical visitor journey{report.source ? ` — ${report.source}` : ''}{report.medium ? ` / ${report.medium}` : ''}</h2>
      <p class="note">
        Legacy consented analytics only; new activity is shown as aggregate product events above. The {report.journey.cohort.toLocaleString()} historical visitors who landed since {when(report.since)} are followed through each step.
        “Of previous step” is the share of people who reached the step above and also did this one.
      </p>
      {#if report.clippedTo === 'baseline'}
        <p class="note period">
          Starts at the reporting baseline (12 Oct 2026, 01:00 BST), not {report.days} days ago. Before then, landings and campaign tags weren't reliably recorded and the cookie banner couldn't be used on game pages, so earlier numbers aren't comparable.
        </p>
      {:else if report.clippedTo === 'consent_gate'}
        <p class="note period">
          Starts when analytics began asking for consent (25 Sep 2026). Data from before 12 Oct 2026, 01:00 BST undercounts landings and campaigns: use it for trends, not for judging a campaign.
        </p>
      {:else if report.preBaseline}
        <p class="note period">Data from before 12 Oct 2026, 01:00 BST undercounts landings and campaigns.</p>
      {/if}
      {#if report.excluded.adminVisitors}
        <p class="note">Left out: {report.excluded.adminVisitors} admin {report.excluded.adminVisitors === 1 ? 'browser' : 'browsers'} (signed in as an admin, or opened an admin page).</p>
      {/if}
      <ol class="funnel">
        {#each steps as step, i}
          <li>
            <div class="row-head">
              <span class="label">{step.label}</span>
              <span class="count">{step.count.toLocaleString()}</span>
            </div>
            <div class="bar-track"><div class="bar-fill" style="width: {(step.count / maxCount) * 100}%"></div></div>
            <div class="row-foot">
              <span>{step.hint}</span>
              <span>
                {step.pctOfCohort}% of visitors{#if i > 0} · <span class:drop={step.pctOfPrev !== null && step.pctOfPrev < 50}>{step.pctOfPrev === null ? '—' : `${step.pctOfPrev}% of previous step`}</span>{/if}
              </span>
            </div>
          </li>
        {/each}
      </ol>
    </section>

    <section>
      <h2>Where they came from</h2>
      <p class="note">
        From each visitor's landing URL (utm_source / utm_medium / utm_campaign), else the referring site. Reddit's websites and apps all count as “reddit”; the medium keeps paid campaigns (e.g. “paid”) apart from organic links (“referral”).
        Click a source to filter the journey to it, or a medium to filter to that source and medium.
      </p>
      {#if report.journey.sources.length}
        <div class="table-wrap">
          <table>
            <thead><tr><th>Source</th><th>Medium</th><th>Campaign</th><th>Visitors</th><th>Accounts</th><th>Paying</th></tr></thead>
            <tbody>
              {#each report.journey.sources as row}
                <tr>
                  <td><button class="link" on:click={() => filterTo(row.source)}>{row.source}</button></td>
                  <td><button class="link" on:click={() => filterTo(row.source, row.medium)}>{row.medium}</button></td>
                  <td>{row.campaign}</td>
                  <td>{row.landed}</td>
                  <td>{row.accounts}</td>
                  <td>{row.paying}</td>
                </tr>
              {/each}
            </tbody>
          </table>
        </div>
      {:else}
        <p class="msg">No visitors in this window.</p>
      {/if}
    </section>

    <p class="footnote">
      Product events are anonymous aggregate counts; revenue and checkout source come from billing records. Revenue covers the full window selected; the other sections start at the date shown.
      Tag creator links with <code>?aff=name</code>, or campaigns with <code>?utm_source=reddit&amp;utm_medium=paid&amp;utm_campaign=…</code>.
    </p>
  {/if}
</main>

<style>
  .page { max-width: 760px; margin: 0 auto; padding: 40px 24px 80px; color: #e8e8e6; }
  .viewer-login { box-sizing: border-box; display: grid; gap: 14px; max-width: 420px; margin: 48px auto; padding: 26px; border: 1px solid #2a2a26; border-radius: 14px; background: #141412; }
  .viewer-login h2, .viewer-login p { margin: 0; }
  .viewer-login p { color: #9a9a93; font-size: .9rem; }
  .viewer-login label { display: grid; gap: 6px; color: #aaa69e; font-size: .82rem; font-weight: 700; }
  .viewer-login input { box-sizing: border-box; width: 100%; padding: 11px 12px; border: 1px solid #34342f; border-radius: 8px; background: #0d0d0c; color: #f2f2ef; font: inherit; }
  .viewer-login input:focus { outline: 2px solid #8eaa72; outline-offset: 1px; }
  .viewer-login button, .switch { border: 0; border-radius: 8px; padding: 10px 14px; background: #c8d8a0; color: #11120d; font: inherit; font-weight: 800; cursor: pointer; }
  .viewer-login button:disabled { opacity: .6; cursor: wait; }
  .viewer-login .login-error { color: #e38c8c; }
  .msg.error p { margin: 0 0 12px; }
  .switch { background: #2a2a26; color: #e8e8e6; }
  header { margin-bottom: 28px; }
  h1 { font-size: 1.6rem; font-weight: 800; letter-spacing: -0.02em; margin: 0 0 8px; }
  h2 { font-size: 1.1rem; font-weight: 800; margin: 0 0 6px; }
  section { margin-bottom: 34px; }
  .section-head { display: flex; justify-content: space-between; align-items: baseline; gap: 12px; flex-wrap: wrap; }
  .sub { color: #9a9a93; margin: 0 0 16px; font-size: 0.92rem; }
  .note { color: #8a8a83; font-size: 0.84rem; margin: 0 0 14px; line-height: 1.45; }
  .controls { display: flex; flex-wrap: wrap; align-items: center; gap: 16px; }
  .controls label { display: flex; align-items: center; gap: 8px; color: #8a8a83; font-size: 0.82rem; }
  .controls select {
    background: #141412; border: 1px solid #2a2a26; color: #e8e8e6;
    border-radius: 8px; padding: 6px 10px; font-size: 0.85rem;
  }
  .check { color: #8a8a83; font-size: 0.8rem; display: flex; align-items: center; gap: 6px; }
  .chip {
    background: #1f1f1c; border: 1px solid #2a2a26; color: #c8d8a0;
    border-radius: 999px; padding: 4px 10px; font-size: 0.8rem; cursor: pointer;
  }
  .note.period { color: #c9a35a; }
  .msg { color: #9a9a93; font-size: 0.95rem; }
  .msg.error { color: #e08a8a; }
  code { background: #1f1f1c; padding: 1px 5px; border-radius: 4px; font-size: 0.82em; }

  .cards { display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 10px; }
  .card { background: #141412; border: 1px solid #2a2a26; border-radius: 12px; padding: 14px; display: flex; flex-direction: column; gap: 4px; }
  .num { font-size: 1.6rem; font-weight: 900; color: #c8d8a0; font-variant-numeric: tabular-nums; }
  .lbl { font-weight: 700; font-size: 0.86rem; }
  .sub2 { color: #77746d; font-size: 0.76rem; }

  .funnel { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 12px; }
  .funnel li { background: #141412; border: 1px solid #2a2a26; border-radius: 12px; padding: 12px 16px; }
  .row-head { display: flex; justify-content: space-between; align-items: baseline; margin-bottom: 8px; }
  .label { font-weight: 700; color: #e8e8e6; font-size: 0.94rem; }
  .count { font-variant-numeric: tabular-nums; color: #c8d8a0; font-weight: 800; }
  .bar-track { background: #1f1f1c; border-radius: 999px; height: 8px; overflow: hidden; }
  .bar-fill { background: #44cc44; height: 100%; border-radius: 999px; transition: width 200ms; }
  .row-foot { display: flex; justify-content: space-between; gap: 12px; margin-top: 8px; color: #77746d; font-size: 0.76rem; }
  .drop { color: #e0a44a; font-weight: 700; }

  .table-wrap { overflow-x: auto; }
  table { width: 100%; border-collapse: collapse; font-size: 0.84rem; }
  th, td { text-align: left; padding: 8px 10px; border-bottom: 1px solid #22221f; white-space: nowrap; }
  th { color: #8a8a83; font-weight: 700; font-size: 0.76rem; }
  td:nth-child(n+4), th:nth-child(n+4) { text-align: right; font-variant-numeric: tabular-nums; }
  .link { background: none; border: none; padding: 0; color: #9ad06a; font: inherit; cursor: pointer; text-decoration: underline; }
  .footnote { color: #6d6a63; font-size: 0.78rem; line-height: 1.5; }
</style>
