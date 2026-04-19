<script lang="ts">
  let { onexit } = $props<{ onexit: () => void }>();
</script>

<button class="xit mono" type="button" aria-label="exit" onclick={() => onexit()}>
  <span class="hint">esc</span>
  <span class="glyph">×</span>
</button>

<style>
  .xit {
    position: fixed;
    top: 22px;
    right: 22px;
    z-index: 40;
    display: inline-flex;
    align-items: center;
    gap: 10px;
    padding: 8px 10px;
    background: transparent;
    border: none;
    color: var(--fg-mute);
    cursor: pointer;
    opacity: 0.18;
    transition: opacity 320ms var(--ease-out);
    letter-spacing: 0.2em;
    font-size: 10px;
  }
  .xit:hover, .xit:focus-visible {
    opacity: 0.95;
    color: var(--fg);
    outline: none;
  }
  .hint {
    opacity: 0;
    transform: translateX(6px);
    transition: opacity 220ms var(--ease-out), transform 220ms var(--ease-out);
  }
  .xit:hover .hint, .xit:focus-visible .hint {
    opacity: 0.8;
    transform: translateX(0);
  }
  .glyph {
    display: inline-block;
    width: 14px;
    height: 14px;
    line-height: 12px;
    text-align: center;
    font-size: 16px;
    border: 1px solid currentColor;
    border-radius: 50%;
    font-family: var(--f-display);
  }
</style>
