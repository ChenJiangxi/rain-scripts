<script lang="ts">
  /** 水位计 — 右下角极细纵向刻度。
      progress 0..1；rain 会让水位轻微抖动。 */
  let { progress = 0, label = '' } = $props<{ progress?: number; label?: string }>();

  const TICKS = 24;
</script>

<aside class="water" aria-label="playback progress">
  <div class="glyph mono">{Math.min(99, Math.floor(progress * 100)).toString().padStart(2, '0')}</div>

  <div class="tube" style:--p={progress}>
    <div class="fill"></div>
    <div class="ripple"></div>
    {#each Array(TICKS) as _, i}
      <span class="tick" class:major={i % 4 === 0} style:bottom="{(i / (TICKS - 1)) * 100}%"></span>
    {/each}
  </div>

  <div class="cap mono">{label}</div>
</aside>

<style>
  .water {
    position: fixed;
    right: 28px;
    bottom: 28px;
    display: grid;
    grid-template-rows: auto 1fr auto;
    align-items: center;
    justify-items: center;
    gap: 10px;
    width: 34px;
    height: 260px;
    z-index: 30;
    pointer-events: none;
    color: var(--fg-mute);
  }
  .glyph {
    font-size: 10px;
    letter-spacing: 0.14em;
    color: var(--led);
    text-shadow: 0 0 8px var(--led-glow);
  }
  .cap {
    font-size: 9px;
    letter-spacing: 0.22em;
    color: var(--fg-mute);
    writing-mode: vertical-rl;
    text-orientation: mixed;
  }
  .tube {
    position: relative;
    width: 2px;
    height: 100%;
    background: linear-gradient(to top,
      rgba(215, 239, 227, 0.08) 0%,
      rgba(215, 239, 227, 0.02) 100%);
    border-radius: 2px;
  }
  .fill {
    position: absolute;
    left: -1px;
    right: -1px;
    bottom: 0;
    height: calc(var(--p, 0) * 100%);
    background: linear-gradient(to top,
      var(--led) 0%,
      rgba(143, 200, 166, 0.45) 80%,
      rgba(143, 200, 166, 0.0) 100%);
    box-shadow: 0 0 10px var(--led-glow), 0 0 24px rgba(143, 200, 166, 0.25);
    border-radius: 2px;
    transition: height 220ms var(--ease-out);
  }
  .ripple {
    position: absolute;
    left: -4px;
    right: -4px;
    bottom: calc(var(--p, 0) * 100% - 1px);
    height: 2px;
    background: radial-gradient(50% 100% at 50% 50%, rgba(215, 239, 227, 0.6), transparent 70%);
    filter: blur(1px);
    pointer-events: none;
    animation: bob 2.4s ease-in-out infinite;
  }
  @keyframes bob {
    0%, 100% { transform: translateY(0); opacity: .9; }
    50%      { transform: translateY(-2px); opacity: .55; }
  }
  .tick {
    position: absolute;
    right: -12px;
    width: 6px;
    height: 1px;
    background: var(--hair);
  }
  .tick.major {
    right: -16px;
    width: 10px;
    background: var(--hair);
  }
</style>
