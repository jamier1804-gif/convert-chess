<script lang="ts">
  import { EXAM_PASS_MARK, EXAM_SIZE, type Level } from '$lib/levels';
  import type { ExamRecord } from '$lib/journey/journey';
  export let level: Level;
  export let exam: ExamRecord | null;
  export let recommended = false;
  $: challengeName = level.challengeName ?? `${level.label} Final Challenge`;
  $: cleared = !!exam?.passed;
  $: status = exam?.perfect ? `Perfect · ${EXAM_SIZE}/${EXAM_SIZE}` : cleared ? `Cleared · best ${exam!.best}/${EXAM_SIZE}` : exam ? `Best ${exam.best}/${EXAM_SIZE} · ${EXAM_PASS_MARK} to pass` : `${EXAM_SIZE} positions · ${EXAM_PASS_MARK} to pass`;
</script>

<a class="exam" class:cleared class:perfect={exam?.perfect} class:recommended href={`/levels/${level.id}/exam`} aria-label={`${challengeName}: ${cleared ? 'cleared' : 'not cleared yet'}. ${status}`}>
  {#if recommended}<span class="milestone">Final Challenge</span>{/if}
  <span class="halo" aria-hidden="true"></span>
  <span class="medal" aria-hidden="true"><span class="level">{level.label.replace('+','')}</span><svg viewBox="0 0 24 24"><path d="M8 21h8M12 17v4M17 4H7v6a5 5 0 0 0 10 0V4Z"/><path d="M17 5h3a2 2 0 0 1 2 2 4 4 0 0 1-4 4M7 5H4a2 2 0 0 0-2 2 4 4 0 0 0 4 4"/></svg></span>
  <strong>{challengeName}</strong>
  <span class="status">{status}</span>
  {#if recommended}<span class="cue">Start challenge <b>→</b></span>{:else if cleared}<span class="earned">Badge earned</span>{/if}
</a>

<style>
  .exam { position:relative;flex:none;display:flex;flex-direction:column;align-items:center;width:210px;color:inherit;text-decoration:none;text-align:center;-webkit-tap-highlight-color:transparent; }
  .exam:focus-visible{outline:none}.exam:focus-visible .medal{outline:2px solid #fff;outline-offset:6px}
  .halo{position:absolute;top:12px;width:132px;height:100px;border-radius:50%;background:radial-gradient(circle,rgba(210,174,68,.18),transparent 68%);filter:blur(4px);pointer-events:none}
  .medal{position:relative;z-index:1;display:grid;place-items:center;width:108px;height:108px;clip-path:polygon(30% 0,70% 0,100% 30%,100% 70%,70% 100%,30% 100%,0 70%,0 30%);background:linear-gradient(145deg,#3a3424,#1e1c16);box-shadow:inset 0 1px rgba(255,255,255,.12);transition:transform .18s ease,filter .18s ease}
  .medal:after{content:'';position:absolute;inset:8px;clip-path:inherit;border:1px solid rgba(230,196,98,.28)}
  .medal svg{width:43px;height:43px;fill:none;stroke:#c2aa68;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}
  .level{position:absolute;top:12px;color:#d5bb6e;font-size:.54rem;font-weight:950;letter-spacing:.08em}
  .exam:hover .medal{transform:translateY(-3px) scale(1.025);filter:brightness(1.08)}
  .recommended .medal{background:linear-gradient(145deg,#826d2f,#443714);box-shadow:0 0 0 7px rgba(218,183,79,.09),0 0 36px rgba(218,183,79,.25)}
  .cleared .medal{background:linear-gradient(145deg,#ffe69a,#c79122);box-shadow:0 0 0 7px rgba(239,199,78,.09),0 0 35px rgba(239,199,78,.24)}
  .cleared .medal svg,.cleared .level{stroke:#2b2007;color:#2b2007}.perfect .medal{background:linear-gradient(145deg,#fff4c4,#dea927)}
  .exam strong{position:relative;z-index:2;margin-top:9px;padding:2px 8px;border-radius:8px;background:#0a0a09;color:#f3eee1;font-size:1rem}
  .status{position:relative;white-space:nowrap;z-index:2;margin-top:3px;padding:2px 7px;background:#0a0a09;color:#91876a;font-size:.72rem;font-weight:750}
  .milestone{position:absolute;z-index:3;top:-27px;padding:5px 10px;border:1px solid #6c5922;border-radius:999px;background:#211b0d;color:#dfc36b;font-size:.62rem;font-weight:900;letter-spacing:.12em;text-transform:uppercase}
  .cue,.earned{position:relative;white-space:nowrap;z-index:2;margin-top:7px;padding:6px 12px;border-radius:999px;background:#d9b84f;color:#211906;font-size:.69rem;font-weight:950;letter-spacing:.05em;text-transform:uppercase;box-shadow:0 3px 0 #76601b}.cue b{margin-left:3px}.earned{background:#2b2412;color:#e4c766;box-shadow:none}
  @media(prefers-reduced-motion:reduce){.medal{transition:none}}
</style>
