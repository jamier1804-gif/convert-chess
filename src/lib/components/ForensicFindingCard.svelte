<script lang="ts">
  import MiniBoard from "./MiniBoard.svelte";
  import type { ForensicFinding } from "$lib/import/forensic";

  export let finding: ForensicFinding;
  export let compact = false;
</script>

<section
  class="forensic"
  class:compact
  aria-label="Recurring habit found in your games"
>
  <div class="finding-copy">
    <span class="eyebrow">Recurring habit found</span>
    <h2>{finding.headline}</h2>
    <p>{finding.summary}</p>
    <div class="prescription">
      <span aria-hidden="true">↳</span>
      <span><strong>Your fix:</strong> {finding.prescription}</span>
    </div>
  </div>

  <div class="evidence-grid">
    {#each finding.evidence.slice(0, compact ? 2 : 3) as item, i (item.position.sourceUrl + item.position.ply)}
      <a
        class="evidence"
        href={item.position.sourceUrl}
        target="_blank"
        rel="noopener"
      >
        <div class="board-wrap">
          <MiniBoard
            fen={item.position.fen}
            orientation={item.position.playerColor}
            size={compact ? 104 : 132}
          />
          <span class="game-number">Game {i + 1}</span>
        </div>
        <div class="moves">
          <span
            ><small>You played</small><strong class="played"
              >{item.playedSan}</strong
            ></span
          >
          <span class="arrow" aria-hidden="true">→</span>
          <span
            ><small>Best move</small><strong class="best">{item.bestSan}</strong
            ></span
          >
        </div>
      </a>
    {/each}
  </div>

  {#if finding.evidence.length > (compact ? 2 : 3)}
    <p class="more">
      + {finding.evidence.length - (compact ? 2 : 3)} more game{finding.evidence
        .length -
        (compact ? 2 : 3) ===
      1
        ? ""
        : "s"} with the same decision pattern
    </p>
  {/if}
</section>

<style>
  .forensic {
    background:
      radial-gradient(
        circle at 90% 0%,
        rgba(67, 199, 106, 0.12),
        transparent 38%
      ),
      linear-gradient(145deg, #191a14, #10110e);
    border: 1px solid rgba(67, 199, 106, 0.38);
    border-radius: 20px;
    padding: 26px;
    box-shadow:
      0 20px 70px rgba(0, 0, 0, 0.22),
      inset 0 1px rgba(255, 255, 255, 0.025);
  }
  .eyebrow {
    color: #62db84;
    font-size: 0.72rem;
    font-weight: 900;
    letter-spacing: 0.13em;
    text-transform: uppercase;
  }
  h2 {
    margin: 8px 0 10px;
    color: #f5f3ed;
    font-size: clamp(1.45rem, 3vw, 2rem);
    line-height: 1.12;
    letter-spacing: -0.035em;
  }
  .finding-copy > p {
    max-width: 68ch;
    margin: 0;
    color: #aaa79f;
    line-height: 1.6;
  }
  .prescription {
    display: flex;
    gap: 9px;
    margin-top: 14px;
    color: #cbd8c1;
    font-size: 0.88rem;
    line-height: 1.5;
  }
  .prescription > span:first-child {
    color: #43c76a;
    font-weight: 900;
  }
  .prescription strong {
    color: #e5e2db;
  }
  .evidence-grid {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 12px;
    margin-top: 22px;
  }
  .evidence {
    min-width: 0;
    display: flex;
    gap: 13px;
    padding: 11px;
    color: inherit;
    text-decoration: none;
    background: rgba(7, 8, 6, 0.66);
    border: 1px solid #2b2d26;
    border-radius: 14px;
    transition:
      border-color 0.15s,
      transform 0.15s;
  }
  .evidence:hover {
    border-color: rgba(67, 199, 106, 0.5);
    transform: translateY(-2px);
  }
  .board-wrap {
    position: relative;
    flex: 0 0 auto;
  }
  .game-number {
    position: absolute;
    left: 5px;
    bottom: 5px;
    padding: 2px 6px;
    color: #e8e6df;
    background: rgba(5, 5, 4, 0.82);
    border-radius: 5px;
    font-size: 0.58rem;
    font-weight: 900;
    text-transform: uppercase;
    letter-spacing: 0.06em;
  }
  .moves {
    min-width: 0;
    display: flex;
    flex-direction: column;
    justify-content: center;
    gap: 6px;
  }
  .moves span:not(.arrow) {
    display: flex;
    flex-direction: column;
    gap: 1px;
  }
  .moves small {
    color: #716f68;
    font-size: 0.62rem;
    text-transform: uppercase;
    letter-spacing: 0.06em;
  }
  .moves strong {
    overflow: hidden;
    text-overflow: ellipsis;
    font-size: 0.95rem;
    white-space: nowrap;
  }
  .played {
    color: #e58f85;
    text-decoration: line-through;
    text-decoration-thickness: 1px;
  }
  .best {
    color: #62db84;
  }
  .arrow {
    color: #59574f;
    font-size: 0.7rem;
  }
  .more {
    margin: 12px 0 0;
    color: #77756e;
    font-size: 0.76rem;
    text-align: right;
  }

  .compact {
    padding: 22px;
    margin-top: 22px;
    text-align: left;
  }
  .compact h2 {
    font-size: clamp(1.3rem, 3vw, 1.7rem);
  }
  .compact .evidence-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    margin-top: 17px;
  }

  @media (max-width: 820px) {
    .evidence-grid {
      grid-template-columns: 1fr;
    }
    .compact .evidence-grid {
      grid-template-columns: 1fr 1fr;
    }
  }
  @media (max-width: 560px) {
    .forensic {
      padding: 20px;
    }
    .compact .evidence-grid {
      grid-template-columns: 1fr;
    }
    .evidence {
      align-items: center;
    }
  }
</style>
