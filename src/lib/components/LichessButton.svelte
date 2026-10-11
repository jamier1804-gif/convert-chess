<script lang="ts">
  // "Analyse on Lichess" — one look in every mode. The icon is a drawn SVG,
  // not the ↗ character, which iOS renders as an emoji.
  export let href: string;
</script>

<a class="lichess-btn" {href} target="_blank" rel="noopener noreferrer">
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <path d="M4 19V5" />
    <path d="M4 19h16" />
    <path d="M7.5 14.5l3.5-4 3 2.5 4.5-6" />
    <path d="M15 7h3.5v3.5" />
  </svg>
  <span>Analyse on Lichess</span>
</a>

<style>
  .lichess-btn {
    align-self: center;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 7px;
    min-height: 36px;
    padding: 0 14px;
    border: 1px solid rgba(101, 245, 140, 0.45);
    border-radius: 999px;
    background: rgba(68, 204, 68, 0.07);
    color: #65f58c;
    font-family: inherit;
    font-size: 0.8rem;
    font-weight: 800;
    letter-spacing: 0.01em;
    text-decoration: none;
    text-shadow: 0 0 8px rgba(101, 245, 140, 0.45);
    box-shadow:
      0 0 12px rgba(68, 204, 68, 0.18),
      inset 0 0 10px rgba(101, 245, 140, 0.06);
    transition: color 0.15s, border-color 0.15s, box-shadow 0.15s, background 0.15s;
  }
  .lichess-btn svg {
    width: 16px;
    height: 16px;
    flex-shrink: 0;
    filter: drop-shadow(0 0 3px rgba(101, 245, 140, 0.7));
  }
  .lichess-btn:hover,
  .lichess-btn:focus-visible {
    outline: none;
    color: #8dffab;
    border-color: rgba(141, 255, 171, 0.75);
    background: rgba(68, 204, 68, 0.12);
    box-shadow:
      0 0 18px rgba(68, 204, 68, 0.35),
      inset 0 0 12px rgba(101, 245, 140, 0.1);
  }
</style>
