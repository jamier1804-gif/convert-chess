<script lang="ts" context="module">
  // Line icons with a soft neon glow, used in place of colour emoji so every
  // platform renders the same look. Each icon has its own neon colour, like a
  // sign; pass `tone` to override it, or tone="inherit" to use currentColor.
  const PATHS = {
    bolt: '<path d="M13 2 4.5 13.5H11L10 22l8.5-11.5H12L13 2Z"/>',
    trophy: '<path d="M8 4h8v5a4 4 0 0 1-8 0V4Z"/><path d="M8 6H5v1.5A3.5 3.5 0 0 0 8.5 11M16 6h3v1.5a3.5 3.5 0 0 1-3.5 3.5"/><path d="M12 13v4M8.5 20h7M10 17h4l.5 3h-5l.5-3Z"/>',
    flame: '<path d="M12 22a6.5 6.5 0 0 0 6.5-6.5c0-4-3-6.5-4-9.5-1.5 2-2 3.5-2 5-1-1-2-2.3-2.2-4C8 9.3 5.5 12 5.5 15.5A6.5 6.5 0 0 0 12 22Z"/><path d="M12 22a2.8 2.8 0 0 1-2.8-2.8c0-1.8 1.6-2.8 2.3-4.2.9 1.3 3.3 2.4 3.3 4.2A2.8 2.8 0 0 1 12 22Z"/>',
    badge: '<path d="m12 2.5 2.3 1.7 2.9-.1.9 2.7 2.3 1.7-.9 2.8.9 2.7-2.3 1.7-.9 2.8-2.9-.1L12 21.5l-2.3-1.7-2.9.1-.9-2.8-2.3-1.7.9-2.7-.9-2.8 2.3-1.7.9-2.7 2.9.1L12 2.5Z"/><path d="m8.5 12 2.3 2.3 4.7-4.8"/>',
    book: '<path d="M12 6.5C10 5 7 4.5 3.5 5v13.5C7 18 10 18.5 12 20c2-1.5 5-2 8.5-1.5V5C17 4.5 14 5 12 6.5Z"/><path d="M12 6.5V20"/>',
    target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.2"/>',
    bulb: '<path d="M9 18h6M10 21.5h4"/><path d="M12 2.5a6.5 6.5 0 0 0-4 11.6c.8.7 1 1.4 1 2.4v1.5h6v-1.5c0-1 .2-1.7 1-2.4a6.5 6.5 0 0 0-4-11.6Z"/>',
    gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z"/>',
    flip: '<path d="M7 3v18M7 3 3.5 6.5M7 3l3.5 3.5M17 21V3M17 21l-3.5-3.5M17 21l3.5-3.5"/>',
    check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
    share: '<path d="M12 3v12M7.5 7.5 12 3l4.5 4.5"/><path d="M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7"/>',
    // Move-review controls (the ⏮◀▶⏭ characters render as colour emoji on iOS).
    first: '<path d="M6 5v14"/><path d="m18 6-7 6 7 6"/>',
    prev: '<path d="m15 6-6 6 6 6"/>',
    next: '<path d="m9 6 6 6-6 6"/>',
    last: '<path d="M18 5v14"/><path d="m6 6 7 6-7 6"/>',
    play: '<path d="M8 5.5v13l10-6.5Z"/>',
    stop: '<rect x="7" y="7" width="10" height="10" rx="1.5"/>',
    replay: '<path d="M4 12a8 8 0 1 0 2.4-5.7"/><path d="M4 4v4.5h4.5"/>',
    lock: '<rect x="5" y="10.5" width="14" height="10" rx="2"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3"/><path d="M12 14.5v2.5"/>',
  } as const;
  export type IconName = keyof typeof PATHS;
  const TONES = {
    green: '#5ee36a', amber: '#f8c24a', yellow: '#ffe14d', orange: '#ff8a3d',
    cyan: '#4de3ff', pink: '#ff4fa3', red: '#ff4d5e', white: '#f4f1ea',
  } as const;
  type Tone = keyof typeof TONES;
  const DEFAULT_TONE: Partial<Record<IconName, Tone>> = {
    bolt: 'yellow', trophy: 'amber', flame: 'orange', badge: 'green',
    book: 'cyan', target: 'pink', bulb: 'yellow', check: 'green', lock: 'amber',
  };
  // Illustrative icons use the same locally hosted cartoon emoji as the copy.
  // Navigation and status controls retain their crisp, familiar line icons.
  const CARTOON: Partial<Record<IconName, string>> = {
    bolt: '⚡', trophy: '🏆', flame: '🔥', badge: '🏅', book: '📖',
    target: '🎯', bulb: '💡', lock: '🔒',
  };
</script>

<script lang="ts">
  import EmojiText from '$lib/components/EmojiText.svelte';
  export let name: IconName;
  export let size = 16;
  /** Neon colour; defaults to the icon's own, 'inherit' uses currentColor. */
  export let tone: Tone | 'inherit' | null = null;
  /** Neon halo. Off for dense controls where the glow would blur the label. */
  export let glow = true;
  export let label: string | null = null;

  $: resolved = tone ?? DEFAULT_TONE[name] ?? 'inherit';
  $: color = resolved === 'inherit' ? null : TONES[resolved];
</script>

{#if CARTOON[name]}
  <span class="cartoon" style:font-size="{size}px" role={label ? 'img' : undefined} aria-label={label ?? undefined} aria-hidden={label ? undefined : 'true'}><EmojiText text={CARTOON[name]} /></span>
{:else}
<svg
  class="icon"
  class:glow
  width={size}
  height={size}
  viewBox="0 0 24 24"
  fill="none"
  stroke="currentColor"
  stroke-width="2"
  stroke-linecap="round"
  stroke-linejoin="round"
  style:color={color}
  role={label ? 'img' : undefined}
  aria-label={label ?? undefined}
  aria-hidden={label ? undefined : 'true'}
>{@html PATHS[name]}</svg>
{/if}

<style>
  .icon { display: inline-block; flex: none; vertical-align: -0.15em; }
  .glow { filter: drop-shadow(0 0 2px currentColor) drop-shadow(0 0 6px color-mix(in srgb, currentColor 55%, transparent)); }
  .cartoon { display: inline-block; flex: none; width: 1em; height: 1em; line-height: 1; font-family: 'Cartoon Emoji', sans-serif; font-weight: 400; vertical-align: -0.15em; }
</style>
