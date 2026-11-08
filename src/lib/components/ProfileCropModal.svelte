<script lang="ts">
  // Avatar crop modal extracted from the profile page. Pure UI: takes a
  // raw image data URL in, emits a 220×220 JPEG data URL out via `apply`,
  // or `cancel` if the user backs out. All drag / zoom state is local.

  import { createEventDispatcher } from 'svelte';

  export let imageSrc: string;

  const dispatch = createEventDispatcher<{ apply: string; cancel: void }>();

  let cropScale = 1;
  let cropOffsetX = 0;
  let cropOffsetY = 0;
  let cropImgNaturalW = 0;
  let cropImgNaturalH = 0;
  let isDragging = false;
  let dragStartX = 0;
  let dragStartY = 0;
  let dragStartOffsetX = 0;
  let dragStartOffsetY = 0;

  // Base dimensions so the source image always covers the 220px preview at
  // scale=1: short edge fits, long edge overflows. Zoom slider scales from
  // there.
  $: cropBaseW = cropImgNaturalW && cropImgNaturalH
    ? (cropImgNaturalW / cropImgNaturalH >= 1 ? 220 * (cropImgNaturalW / cropImgNaturalH) : 220)
    : 220;
  $: cropBaseH = cropImgNaturalW && cropImgNaturalH
    ? (cropImgNaturalW / cropImgNaturalH >= 1 ? 220 : 220 * (cropImgNaturalH / cropImgNaturalW))
    : 220;

  function onCropImgLoad(e: Event) {
    const img = e.target as HTMLImageElement;
    cropImgNaturalW = img.naturalWidth;
    cropImgNaturalH = img.naturalHeight;
  }

  function onCropMouseDown(e: MouseEvent) {
    isDragging = true;
    dragStartX = e.clientX;
    dragStartY = e.clientY;
    dragStartOffsetX = cropOffsetX;
    dragStartOffsetY = cropOffsetY;
    e.preventDefault();
  }

  function onCropMouseMove(e: MouseEvent) {
    if (!isDragging) return;
    cropOffsetX = dragStartOffsetX + (e.clientX - dragStartX);
    cropOffsetY = dragStartOffsetY + (e.clientY - dragStartY);
  }

  function onCropMouseUp() { isDragging = false; }

  function onCropTouchStart(e: TouchEvent) {
    const t = e.touches[0];
    isDragging = true;
    dragStartX = t.clientX;
    dragStartY = t.clientY;
    dragStartOffsetX = cropOffsetX;
    dragStartOffsetY = cropOffsetY;
  }

  function onCropTouchMove(e: TouchEvent) {
    if (!isDragging) return;
    const t = e.touches[0];
    cropOffsetX = dragStartOffsetX + (t.clientX - dragStartX);
    cropOffsetY = dragStartOffsetY + (t.clientY - dragStartY);
    e.preventDefault();
  }

  function onCropTouchEnd() { isDragging = false; }

  function applyCrop() {
    const canvas = document.createElement('canvas');
    canvas.width = 220;
    canvas.height = 220;
    const ctx = canvas.getContext('2d')!;
    const img = new Image();
    img.src = imageSrc;
    ctx.save();
    ctx.translate(110 + cropOffsetX, 110 + cropOffsetY);
    ctx.scale(cropScale, cropScale);
    ctx.drawImage(img, -cropBaseW / 2, -cropBaseH / 2, cropBaseW, cropBaseH);
    ctx.restore();
    dispatch('apply', canvas.toDataURL('image/jpeg', 0.92));
  }
</script>

<!-- svelte-ignore a11y-no-static-element-interactions -->
<div class="crop-overlay" on:mouseup={onCropMouseUp} on:mousemove={onCropMouseMove}>
  <div class="crop-modal">
    <div class="crop-modal-title">Adjust your photo</div>
    <div class="crop-modal-sub">Drag to reposition · Scroll or use slider to zoom</div>

    <!-- svelte-ignore a11y-no-static-element-interactions -->
    <div
      class="crop-preview"
      class:dragging={isDragging}
      on:mousedown={onCropMouseDown}
      on:wheel|preventDefault={(e) => { cropScale = Math.max(0.1, Math.min(4, cropScale - e.deltaY * 0.005)); }}
      on:touchstart|passive={onCropTouchStart}
      on:touchmove|preventDefault={onCropTouchMove}
      on:touchend={onCropTouchEnd}
    >
      {#if imageSrc}
        <img
          src={imageSrc}
          alt="Crop preview"
          class="crop-img"
          style="width: {cropBaseW}px; height: {cropBaseH}px; transform: translate(calc(-50% + {cropOffsetX}px), calc(-50% + {cropOffsetY}px)) scale({cropScale});"
          on:load={onCropImgLoad}
          draggable="false"
        />
      {/if}
      <div class="crop-circle-guide" aria-hidden="true"></div>
    </div>

    <div class="crop-slider-row">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="16" height="16"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/><line x1="11" y1="8" x2="11" y2="14"/><line x1="8" y1="11" x2="14" y2="11"/></svg>
      <input
        type="range"
        class="crop-slider"
        min="0.1" max="4" step="0.01"
        bind:value={cropScale}
      />
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="20" height="20"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/><line x1="11" y1="8" x2="11" y2="14"/><line x1="8" y1="11" x2="14" y2="11"/></svg>
    </div>

    <div class="crop-actions">
      <button class="crop-cancel-btn" on:click={() => dispatch('cancel')}>Cancel</button>
      <button class="crop-apply-btn" on:click={applyCrop}>Save photo</button>
    </div>
  </div>
</div>

<style>
  .crop-overlay {
    position: fixed;
    inset: 0;
    background: rgba(0,0,0,0.82);
    z-index: 1000;
    display: flex;
    align-items: center;
    justify-content: center;
    backdrop-filter: blur(6px);
  }
  .crop-modal {
    background: #192920;
    border: 1px solid #263e2f;
    border-radius: 20px;
    padding: 28px 24px 24px;
    width: 320px;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 16px;
    box-shadow: 0 24px 80px rgba(0,0,0,0.8);
  }
  .crop-modal-title {
    font-size: 1rem;
    font-weight: 800;
    color: #f0f0ec;
    letter-spacing: -0.3px;
  }
  .crop-modal-sub {
    font-size: 0.73rem;
    color: #4c7153;
    text-align: center;
    margin-top: -10px;
  }
  .crop-preview {
    width: 220px;
    height: 220px;
    border-radius: 50%;
    overflow: hidden;
    position: relative;
    border: 3px solid #b6eb88;
    box-shadow: 0 0 32px rgba(182, 235, 136,0.25);
    cursor: grab;
    background: #22382a;
    flex-shrink: 0;
  }
  .crop-preview.dragging { cursor: grabbing; }
  .crop-img {
    position: absolute;
    top: 50%;
    left: 50%;
    transform-origin: center center;
    user-select: none;
    pointer-events: none;
    max-width: none;
  }
  .crop-circle-guide {
    position: absolute;
    inset: 0;
    border-radius: 50%;
    box-shadow: 0 0 0 1px rgba(182, 235, 136,0.4) inset;
    pointer-events: none;
  }
  .crop-slider-row {
    display: flex;
    align-items: center;
    gap: 10px;
    width: 100%;
    color: #4c7153;
  }
  .crop-slider {
    flex: 1;
    -webkit-appearance: none;
    appearance: none;
    height: 4px;
    border-radius: 2px;
    background: #263e2f;
    outline: none;
    cursor: pointer;
  }
  .crop-slider::-webkit-slider-thumb {
    -webkit-appearance: none;
    appearance: none;
    width: 18px;
    height: 18px;
    border-radius: 50%;
    background: #b6eb88;
    cursor: pointer;
    box-shadow: 0 0 8px rgba(182, 235, 136,0.5);
  }
  .crop-slider::-moz-range-thumb {
    width: 18px;
    height: 18px;
    border-radius: 50%;
    background: #b6eb88;
    cursor: pointer;
    border: none;
    box-shadow: 0 0 8px rgba(182, 235, 136,0.5);
  }
  .crop-actions {
    display: flex;
    gap: 10px;
    width: 100%;
  }
  .crop-cancel-btn {
    flex: 1;
    padding: 10px;
    background: none;
    border: 1px solid #263e2f;
    border-radius: 10px;
    color: #888;
    font-size: 0.88rem;
    font-weight: 700;
    cursor: pointer;
    font-family: inherit;
    transition: border-color 0.15s, color 0.15s;
  }
  .crop-cancel-btn:hover { border-color: #4c7153; color: #ccc; }
  .crop-apply-btn {
    flex: 2;
    padding: 10px;
    background: #b6eb88;
    border: none;
    border-radius: 10px;
    color: #131f19;
    font-size: 0.88rem;
    font-weight: 800;
    cursor: pointer;
    font-family: inherit;
    transition: background 0.15s, box-shadow 0.15s;
  }
  .crop-apply-btn:hover { background: #b6eb88; box-shadow: 0 0 20px rgba(182, 235, 136,0.4); }
</style>
