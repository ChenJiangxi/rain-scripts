<script lang="ts">
  /** 左下角极淡的 title — 像在起雾玻璃上哈气画出来的字。 */
  let {
    title = '',
    titleEn = '',
    author = '',
    freq = '',
  } = $props<{ title?: string; titleEn?: string; author?: string; freq?: string }>();
</script>

<aside class="cond" aria-hidden="true">
  <div class="freq mono">{freq ? `FM ${freq}` : ''}</div>
  <div class="zh han">{title}</div>
  <div class="en mono">{titleEn}</div>
  <div class="auth mono">{author}</div>
</aside>

<style>
  .cond {
    position: fixed;
    left: 32px;
    bottom: 28px;
    z-index: 30;
    pointer-events: none;
    user-select: none;
    max-width: 40ch;
    filter: blur(0.25px);
  }
  .freq {
    font-size: 9px;
    letter-spacing: 0.28em;
    color: var(--led);
    opacity: 0.55;
    text-shadow: 0 0 6px var(--led-glow);
    margin-bottom: 10px;
  }
  .zh {
    font-size: 22px;
    font-weight: 300;
    letter-spacing: 0.08em;
    color: rgba(215, 239, 227, 0.18);
    text-shadow: 0 0 14px rgba(215, 239, 227, 0.10);
    line-height: 1.1;
  }
  .en {
    margin-top: 4px;
    font-size: 9.5px;
    letter-spacing: 0.32em;
    color: rgba(215, 239, 227, 0.22);
  }
  .auth {
    margin-top: 10px;
    font-size: 9px;
    letter-spacing: 0.24em;
    color: var(--fg-mute);
    opacity: 0.55;
  }
</style>
