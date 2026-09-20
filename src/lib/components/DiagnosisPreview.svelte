<script lang="ts">
  import MiniBoard from './MiniBoard.svelte';
</script>

<aside class="preview" aria-label="Example personalised diagnosis">
  <div class="preview-top">
    <span class="live-dot" aria-hidden="true"></span>
    <span>Example result</span>
    <span class="proof">Backed by real games</span>
  </div>
  <h2>You push a pawn before activating your king.</h2>
  <p class="summary">The same decision appeared in 3 separate rook-ending turning points.</p>

  <div class="examples">
    <div class="example">
      <MiniBoard fen="7k/8/8/8/8/5K2/4P3/R7 w - - 0 1" size={96} />
      <div><small>You played</small><strong class="wrong">e3?</strong><small>Best move</small><strong class="right">Kf4!</strong></div>
    </div>
    <div class="example">
      <MiniBoard fen="8/7k/8/8/4K3/8/3P4/R7 w - - 0 1" size={96} />
      <div><small>You played</small><strong class="wrong">d3?</strong><small>Best move</small><strong class="right">Ke5!</strong></div>
    </div>
  </div>

  <div class="cue"><span>↳</span><p><strong>Your fix:</strong> Check whether your king can improve before every pawn push.</p></div>
</aside>

<style>
  .preview { position: relative; padding: 25px; overflow: hidden; border: 1px solid rgba(67,199,106,0.34); border-radius: 22px; background: radial-gradient(circle at 100% 0%, rgba(67,199,106,0.14), transparent 42%), linear-gradient(150deg, #191a15, #0e0f0c); box-shadow: 0 30px 80px -36px rgba(67,199,106,0.45); }
  .preview::after { content: ''; position: absolute; inset: 0; pointer-events: none; box-shadow: inset 0 1px rgba(255,255,255,0.035); border-radius: inherit; }
  .preview-top { display: flex; align-items: center; gap: 8px; color: #8f9d89; font-size: 0.68rem; font-weight: 900; letter-spacing: 0.1em; text-transform: uppercase; }
  .live-dot { width: 7px; height: 7px; border-radius: 50%; background: #43c76a; box-shadow: 0 0 12px rgba(67,199,106,0.7); }
  .proof { margin-left: auto; color: #656a61; font-size: 0.6rem; }
  h2 { margin: 13px 0 8px; color: #f5f3ed; font-size: clamp(1.35rem, 2.3vw, 1.8rem); line-height: 1.14; letter-spacing: -0.035em; }
  .summary { margin: 0; color: #aaa79f; font-size: 0.85rem; line-height: 1.5; }
  .examples { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-top: 19px; }
  .example { display: flex; align-items: center; gap: 10px; min-width: 0; padding: 9px; background: rgba(5,6,4,0.62); border: 1px solid #292b25; border-radius: 13px; }
  .example > div { display: flex; min-width: 0; flex-direction: column; }
  small { color: #686760; font-size: 0.56rem; text-transform: uppercase; letter-spacing: 0.06em; }
  .example strong { font-size: 0.88rem; line-height: 1.35; }
  .wrong { color: #e58f85; text-decoration: line-through; }
  .right { color: #62db84; margin-top: 3px; }
  .cue { display: flex; gap: 8px; margin-top: 16px; padding-top: 14px; border-top: 1px solid #262820; color: #bdcbb5; }
  .cue > span { color: #43c76a; font-weight: 900; }
  .cue p { margin: 0; font-size: 0.76rem; line-height: 1.45; }
  .cue strong { color: #e7e4dd; }
  @media (max-width: 520px) { .examples { grid-template-columns: 1fr; } .proof { display: none; } }
</style>
