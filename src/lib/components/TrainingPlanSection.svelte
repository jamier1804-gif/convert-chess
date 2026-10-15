<script lang="ts">
  import { onMount } from 'svelte';
  import { authedFetch } from '$lib/authedFetch';
  import { recommendedStart, type TrainingFocus } from '$lib/onboarding';
  let loaded = false;
  let focuses: TrainingFocus[] = [];
  $: plan = recommendedStart(focuses);
  onMount(async () => {
    const response = await authedFetch('/api/onboarding').catch(() => null);
    if (response?.ok) {
      const body = await response.json();
      focuses = Array.isArray(body?.training_focus) ? body.training_focus : [];
    }
    loaded = true;
  });
</script>

{#if loaded && focuses.length}
  <section class="plan-card">
    <span>Your training plan</span>
    <h2>{plan.title}</h2>
    <p>{plan.body}</p>
    <a href={plan.href}>Start the recommended session →</a>
  </section>
{/if}

<style>.plan-card{margin-bottom:24px;padding:24px;border:1px solid #315a39;border-radius:17px;background:#111a12;font-family:Inter,sans-serif}.plan-card span{color:#72f495;font-size:.66rem;font-weight:900;letter-spacing:.11em;text-transform:uppercase}.plan-card h2{margin:7px 0 5px;color:#f2f0ec;font-size:1.25rem}.plan-card p{margin:0;color:#99958d;line-height:1.5}.plan-card a{display:inline-block;margin-top:13px;color:#72f495;font-weight:850;text-decoration:none}</style>
