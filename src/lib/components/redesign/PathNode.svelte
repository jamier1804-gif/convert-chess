<script lang="ts">
  import ShellIcon from './ShellIcon.svelte';

  export let href: string | null;
  export let title: string;
  /** done = finished, current = next up, open = available, locked = Premium or not built yet */
  export let state: 'done' | 'current' | 'open' | 'locked' = 'open';
  /** Horizontal nudge in px, so the path winds like a trail. */
  export let offset = 0;
  /** 0–100 ring around the node for a course that is part-done. */
  export let pct = 0;
  export let sub = '';

  const R = 40;
  const C = 2 * Math.PI * R;
</script>

<svelte:element this={href ? 'a' : 'div'} {href} class="node {state}" style="--dx:{offset}px" aria-label="{title}{sub ? `, ${sub}` : ''}" aria-disabled={href ? undefined : 'true'}>
  {#if state === 'current'}<span class="bubble">{pct > 0 ? 'Continue' : 'Start'}</span>{/if}
  <span class="disc">
    {#if pct > 0 && state !== 'done'}
      <svg class="ring" viewBox="0 0 88 88" aria-hidden="true">
        <circle cx="44" cy="44" r={R} fill="none" stroke="var(--surface-3)" stroke-width="6" />
        <circle cx="44" cy="44" r={R} fill="none" stroke="var(--c)" stroke-width="6" stroke-linecap="round" stroke-dasharray={C} stroke-dashoffset={C * (1 - pct / 100)} transform="rotate(-90 44 44)" />
      </svg>
    {/if}
    <span class="face">
      <ShellIcon name={state === 'done' ? 'check' : state === 'locked' ? 'lock' : 'star'} size={30} fill={state === 'open' || state === 'current'} stroke={state === 'done' ? 3 : 2} />
    </span>
  </span>
  <span class="name">{title}</span>
  {#if sub}<span class="sub">{sub}</span>{/if}
</svelte:element>

<style>
  .node { position: relative; display: grid; justify-items: center; gap: 6px; width: 150px; margin-left: calc(50% - 75px + var(--dx)); text-align: center; }
  a.node:hover .face { filter: brightness(1.1); }
  a.node:active .face { transform: translateY(5px); box-shadow: 0 0 0 color-mix(in srgb, var(--c) 40%, #000); }
  .disc { position: relative; display: grid; place-items: center; width: 88px; height: 88px; }
  .ring { position: absolute; inset: 0; }
  .face {
    display: grid; place-items: center; width: 72px; height: 72px; border-radius: 50%;
    background: var(--c); color: var(--accent-ink); box-shadow: 0 6px 0 color-mix(in srgb, var(--c) 40%, #000);
    transition: transform .08s, box-shadow .08s;
  }
  .done .face { background: color-mix(in srgb, var(--c) 55%, var(--surface-3)); }
  .locked .face { background: var(--surface-3); color: var(--faint); box-shadow: 0 6px 0 var(--surface); }
  .name { font-size: 13px; font-weight: 850; letter-spacing: -.01em; line-height: 1.25; }
  .sub { color: var(--faint); font-size: 11px; font-weight: 700; margin-top: -3px; }
  .locked .name { color: var(--muted); }
  .bubble {
    position: absolute; top: -26px; padding: 6px 12px; border-radius: 10px; background: var(--text); color: var(--bg);
    font-size: 11px; font-weight: 900; letter-spacing: .08em; text-transform: uppercase; animation: bob 1.6s ease-in-out infinite;
  }
  .bubble::after { content: ''; position: absolute; left: 50%; bottom: -5px; width: 10px; height: 10px; background: inherit; transform: translateX(-50%) rotate(45deg); }
  @keyframes bob { 50% { transform: translateY(-4px); } }
  @media (prefers-reduced-motion: reduce) { .bubble { animation: none; } }
  @media (max-width: 480px) { .node { width: 130px; margin-left: calc(50% - 65px + var(--dx) * .7); } }
</style>
