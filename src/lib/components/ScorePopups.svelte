<script lang="ts">
  import { pops } from '$lib/juice';
</script>

<div class="pop-layer" aria-hidden="true">
  {#each $pops as p (p.id)}
    <span
      class="pop"
      class:big={p.big}
      style="left: {p.x}px; top: {p.y}px; --dx: {p.dx}px; {p.color ? `color:${p.color}` : ''}"
    >{p.text}</span>
  {/each}
</div>

<style>
  .pop-layer {
    position: fixed;
    inset: 0;
    pointer-events: none;
    z-index: 9998;
    overflow: hidden;
  }
  .pop {
    position: absolute;
    font-weight: 900;
    font-size: 1.9rem;
    color: #44cc44;
    text-shadow: 0 2px 14px rgba(0, 0, 0, 0.75);
    white-space: nowrap;
    /* left/top are the board centre; keyframes handle centring + float. */
    animation: pop-float 0.95s cubic-bezier(0.2, 0.8, 0.3, 1) forwards;
  }
  .pop.big { font-size: 2.7rem; }
  @keyframes pop-float {
    0%   { transform: translate(calc(-50% + var(--dx)), calc(-50% + 20px)) scale(0.75); opacity: 0; }
    22%  { transform: translate(calc(-50% + var(--dx)), -50%) scale(1.12); opacity: 1; }
    100% { transform: translate(calc(-50% + var(--dx)), calc(-50% - 72px)) scale(1); opacity: 0; }
  }
  @media (prefers-reduced-motion: reduce) {
    .pop { animation-duration: 0.4s; }
  }
</style>
