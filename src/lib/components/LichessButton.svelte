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
    border: 1px solid #464642;
    border-radius: 999px;
    background: #1b1b19;
    color: #b8b8b2;
    font-family: inherit;
    font-size: 0.8rem;
    font-weight: 800;
    letter-spacing: 0.01em;
    text-decoration: none;
    transition: color 0.15s, border-color 0.15s, background 0.15s;
  }
  .lichess-btn svg {
    width: 16px;
    height: 16px;
    flex-shrink: 0;
  }
  .lichess-btn:hover,
  .lichess-btn:focus-visible {
    color: #e2e2dc;
    border-color: #686862;
    background: #242421;
  }
  .lichess-btn:focus-visible {
    outline: 2px solid #8b8b84;
    outline-offset: 2px;
  }
</style>
