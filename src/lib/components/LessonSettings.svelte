<script lang="ts">
  // Settings for the lesson player, opened from the cog beside Flip. Looks
  // and coaching style are the site-wide settings (also in Profile); the
  // position tools act on the board as it is when the dialog opens.
  import { onMount, tick } from 'svelte';
  import { pieceSet, boardTheme, coachTone, arrowMode, type BoardTheme, type ArrowMode } from '$lib/stores/progress';

  export let open = false;
  /** FEN of the board when the dialog was opened. */
  export let fen = '';
  export let courseTitle = '';

  const THEMES: { id: BoardTheme; label: string; light: string; dark: string }[] = [
    { id: 'brown', label: 'Brown', light: '#f0d9b5', dark: '#b58863' },
    { id: 'green', label: 'Green', light: '#eeeed2', dark: '#769656' },
    { id: 'blue', label: 'Blue', light: '#dee3e6', dark: '#8ca2ad' },
    { id: 'pink', label: 'Pink', light: '#fbd7e3', dark: '#d5689c' },
  ];

  const ARROWS: { id: ArrowMode; label: string; hint: string }[] = [
    { id: 'all', label: 'All', hint: 'Shows the arrow for the move to play, and the teaching arrows.' },
    { id: 'teaching', label: 'Teaching only', hint: 'Hides the arrow that points at the move, so you find it yourself.' },
    { id: 'off', label: 'Off', hint: 'No arrows at all. You find the move yourself.' },
  ];

  let dialog: HTMLElement;
  let closeButton: HTMLButtonElement;
  let copied = false;
  let copyTimer: ReturnType<typeof setTimeout> | undefined;

  $: lichessUrl = fen ? `https://lichess.org/analysis/${fen.trim().replace(/ /g, '_')}` : null;

  $: if (open) void tick().then(() => closeButton?.focus());

  function close() {
    open = false;
  }

  async function copyFen() {
    try {
      await navigator.clipboard.writeText(fen);
      copied = true;
      clearTimeout(copyTimer);
      copyTimer = setTimeout(() => { copied = false; }, 1600);
    } catch { /* clipboard blocked: the FEN stays visible to copy by hand */ }
  }

  onMount(() => () => clearTimeout(copyTimer));
</script>

<svelte:window on:keydown={(e) => { if (open && e.key === 'Escape') close(); }} />

{#if open}
  <!-- svelte-ignore a11y-click-events-have-key-events a11y-no-static-element-interactions -->
  <div class="backdrop" on:click|self={close}>
    <div class="dialog" role="dialog" aria-modal="true" aria-labelledby="ls-title" bind:this={dialog}>
      <header>
        <h2 id="ls-title">Settings</h2>
        <button type="button" class="close" bind:this={closeButton} on:click={close} aria-label="Close settings">
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" /></svg>
        </button>
      </header>

      <div class="grid">
        <section>
          <div class="head"><h3>Coaching</h3><span>Every course</span></div>
          <div class="card">
            <h4>Coach style</h4>
            <div class="options two" role="group" aria-label="Coach style">
              <button type="button" class:on={$coachTone === 'classic'} aria-pressed={$coachTone === 'classic'} on:click={() => coachTone.set('classic')}>
                <img src="/emoji/1f9e0.png" alt="" /><span>Classic</span>
              </button>
              <button type="button" class:on={$coachTone === 'funny'} aria-pressed={$coachTone === 'funny'} on:click={() => coachTone.set('funny')}>
                <img src="/emoji/1f480.png" alt="" /><span>Funny</span>
              </button>
            </div>
            <p class="hint">{$coachTone === 'funny' ? 'Jokes and attitude while it explains.' : 'The same lessons, in plain wording.'}</p>
            <h4>Arrows</h4>
            <div class="options three" role="group" aria-label="Board arrows">
              {#each ARROWS as a (a.id)}
                <button type="button" class:on={$arrowMode === a.id} aria-pressed={$arrowMode === a.id} on:click={() => arrowMode.set(a.id)}><span>{a.label}</span></button>
              {/each}
            </div>
            <p class="hint">{ARROWS.find((a) => a.id === $arrowMode)?.hint}</p>
          </div>
        </section>

        <section>
          <div class="head"><h3>Looks</h3><span>Every course</span></div>
          <div class="card">
            <h4>Board</h4>
            <div class="options four" role="group" aria-label="Board colours">
              {#each THEMES as t (t.id)}
                <button type="button" class:on={$boardTheme === t.id} aria-pressed={$boardTheme === t.id} on:click={() => boardTheme.set(t.id)}>
                  <span class="swatch" style={`--light:${t.light};--dark:${t.dark}`}></span><span>{t.label}</span>
                </button>
              {/each}
            </div>
            <h4>Pieces</h4>
            <div class="options two" role="group" aria-label="Piece style">
              <button type="button" class:on={$pieceSet === 'cburnett'} aria-pressed={$pieceSet === 'cburnett'} on:click={() => pieceSet.set('cburnett')}>
                <img class="piece" src="/pieces/cburnett/wN.svg" alt="" /><span>Lichess</span>
              </button>
              <button type="button" class:on={$pieceSet === 'custom'} aria-pressed={$pieceSet === 'custom'} on:click={() => pieceSet.set('custom')}>
                <img class="piece" src="/pieces/cburnett/wK.svg" alt="" /><span>Default</span>
              </button>
            </div>
          </div>
        </section>

        <section>
          <div class="head"><h3>This position</h3>{#if courseTitle}<span>{courseTitle}</span>{/if}</div>
          <div class="card">
            <div class="options two">
              {#if lichessUrl}
                <a class="tool" href={lichessUrl} target="_blank" rel="noopener noreferrer">
                  <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" /></svg>
                  <span>Open in Lichess</span>
                </a>
              {/if}
              <button type="button" class="tool" on:click={copyFen} disabled={!fen}>
                <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="8" y="3" width="8" height="4" rx="1" /><path d="M16 5h2a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1h2" /></svg>
                <span>{copied ? 'Copied' : 'Copy FEN'}</span>
              </button>
            </div>
          </div>
        </section>
      </div>
    </div>
  </div>
{/if}

<style>
  .backdrop { position: fixed; inset: 0; z-index: 200; display: grid; place-items: center; padding: 20px; background: rgba(0, 0, 0, .66); backdrop-filter: blur(3px); }
  .dialog { width: min(860px, 100%); max-height: calc(100vh - 40px); overflow-y: auto; padding: 24px 26px 28px; border-radius: 22px; border: 1px solid #2e2e2b; background: #161615; color: #e7e4dd; font-family: Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; box-shadow: 0 24px 80px rgba(0, 0, 0, .6); }
  header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 18px; }
  h2 { margin: 0; font-size: 1.45rem; font-weight: 800; letter-spacing: -.01em; color: #fff; }
  .close { display: grid; place-items: center; width: 38px; height: 38px; border: 1px solid #2e2e2b; border-radius: 12px; background: #1d1d1b; color: #bdb9b0; cursor: pointer; }
  .close:hover { color: #fff; border-color: #4a4a46; }
  .grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 22px 24px; }
  section:last-child { grid-column: 1 / -1; }
  .head { display: flex; align-items: baseline; justify-content: space-between; gap: 10px; margin-bottom: 10px; }
  h3 { margin: 0; font-size: 1.05rem; font-weight: 800; color: #fff; }
  .head span { color: #77736c; font-size: .85rem; }
  .card { padding: 16px; border-radius: 16px; border: 1px solid #262624; background: #1b1b19; }
  h4 { margin: 0 0 10px; font-size: .9rem; font-weight: 700; color: #cfcbc2; }
  h4:not(:first-child) { margin-top: 18px; }
  .options { display: grid; gap: 8px; }
  .options.two { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .options.three { grid-template-columns: repeat(3, minmax(0, 1fr)); }
  .options.three button { min-height: 52px; }
  .options.four { grid-template-columns: repeat(4, minmax(0, 1fr)); }
  .options button, .tool { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 8px; min-height: 76px; padding: 10px 6px; border: 2px solid #2a2a28; border-radius: 14px; background: #222220; color: #bdb9b0; font: inherit; font-size: .86rem; font-weight: 700; text-decoration: none; cursor: pointer; transition: border-color .15s, color .15s, background .15s; }
  .options button:hover:not(:disabled), .tool:hover { border-color: #4a4a46; color: #fff; }
  .options button.on { border-color: #44cc44; color: #fff; background: #1a2a1c; }
  .options button:disabled { opacity: .5; cursor: default; }
  .options img { width: 30px; height: 30px; object-fit: contain; }
  .options img.piece { width: 38px; height: 38px; }
  .swatch { width: 38px; height: 38px; border-radius: 8px; background: conic-gradient(var(--dark) 25%, var(--light) 0 50%, var(--dark) 0 75%, var(--light) 0); }
  .hint { margin: 12px 0 0; color: #8d8a83; font-size: .85rem; line-height: 1.45; }
  @media (max-width: 640px) {
    .dialog { padding: 18px 16px 22px; border-radius: 18px; }
    .grid { grid-template-columns: 1fr; }
    .options.four { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  }
</style>
