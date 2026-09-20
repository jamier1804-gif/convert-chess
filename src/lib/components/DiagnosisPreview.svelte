<script lang="ts">
  import MiniBoard from './MiniBoard.svelte';
</script>

<aside class="preview" aria-label="Example personalised diagnosis">
  <MiniBoard fen="7k/8/8/8/8/5K2/4P3/R7 w - - 0 1" size={56} />
  <p class="preview-copy">
    <span class="preview-tag">Example</span>
    You played <strong class="wrong">e3?</strong> — <strong class="right">Kf4!</strong> held the ending.
    Same pattern in 3 of your rook endings.
  </p>
</aside>

<style>
  .preview {
    display: flex; align-items: center; gap: 14px;
    width: 100%; max-width: 560px; margin: 24px auto 0; padding: 12px 16px;
    border: 1px solid #292b25; border-radius: 14px;
    background: rgba(255,255,255,0.025);
    text-align: left;
  }
  .preview :global(.mini-board) { flex-shrink: 0; border-radius: 6px; overflow: hidden; }
  .preview-copy { margin: 0; color: #aaa79f; font-size: 0.82rem; line-height: 1.5; }
  .preview-tag {
    display: inline-block; margin-right: 6px; padding: 2px 7px; border-radius: 999px;
    background: rgba(67,199,106,0.14); border: 1px solid rgba(67,199,106,0.3);
    color: #62db84; font-size: 0.58rem; font-weight: 900; letter-spacing: 0.08em; text-transform: uppercase;
    vertical-align: middle;
  }
  .wrong { color: #e58f85; text-decoration: line-through; }
  .right { color: #62db84; }
</style>
