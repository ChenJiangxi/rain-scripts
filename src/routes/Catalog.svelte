<script lang="ts">
  import { onMount, onDestroy } from 'svelte';
  import { fade, fly } from 'svelte/transition';
  import { cubicOut } from 'svelte/easing';
  import { SCRIPTS, FREQ_MIN, FREQ_MAX, type ScriptDef } from '$lib/scripts/registry';
  import { SCENES, getScene } from '$lib/scenes/registry';
  import { enterScene } from '$lib/router.svelte';
  import { AmbientRain } from '$lib/engine/audio';
  import StaticNoise from '../components/StaticNoise.svelte';

  const DIAL_PAD_X = 0.08;      // 屏幕左右各留 8%
  const LOCK_WIN  = 0.35;       // MHz lock 窗口
  const CURSOR_LERP = 0.18;     // 光标跟踪速度

  let dialEl = $state<HTMLDivElement | null>(null);
  let dialRect = $state({ left: 0, width: 0, top: 0, height: 0 });
  let pointerX = $state<number | null>(null);
  let rawFreq  = $state(97.5);    // 鼠标映射频率
  let cursor   = $state(97.5);    // 平滑后
  let hovering = $state(false);
  let keyboardActive = $state(false);
  let entering = $state(false);

  let ambient: AmbientRain | null = null;

  /* 把频率映到屏幕 x（百分比） */
  function freqToX(f: number) {
    const k = (f - FREQ_MIN) / (FREQ_MAX - FREQ_MIN);
    return DIAL_PAD_X + k * (1 - 2 * DIAL_PAD_X);
  }
  function xToFreq(xPct: number) {
    const k = (xPct - DIAL_PAD_X) / (1 - 2 * DIAL_PAD_X);
    return FREQ_MIN + Math.max(0, Math.min(1, k)) * (FREQ_MAX - FREQ_MIN);
  }

  /* 从 cursor 找最近的 station */
  const locked = $derived.by(() => {
    let best: ScriptDef | null = null;
    let bestDist = Infinity;
    for (const s of SCRIPTS) {
      const d = Math.abs(parseFloat(s.freq) - cursor);
      if (d < bestDist) { bestDist = d; best = s; }
    }
    return best && bestDist <= LOCK_WIN ? best : null;
  });

  /* 静电强度：在 station 之间时最响 */
  const staticIntensity = $derived.by(() => {
    if (!hovering) return 0;
    if (!locked) return 0.7;
    const near = Math.min(...SCRIPTS.map(s => Math.abs(parseFloat(s.freq) - cursor)));
    return Math.max(0, Math.min(1, (near / LOCK_WIN) * 1.2));
  });

  /* 环境雨声：锁定时淡入 */
  $effect(() => {
    if (!ambient) return;
    ambient.setTarget(locked ? 0.32 : 0);
  });

  /* 主 raf：平滑光标 + 扫描动效 */
  let raf = 0;
  function tick() {
    // 把 pointer 位置转成 freq 目标，再平滑到 cursor
    if (pointerX !== null && dialRect.width > 0) {
      const xPct = (pointerX - dialRect.left) / dialRect.width;
      rawFreq = xToFreq(xPct);
    }
    cursor = cursor + (rawFreq - cursor) * CURSOR_LERP;
    raf = requestAnimationFrame(tick);
  }

  function onMouseMove(e: PointerEvent) {
    pointerX = e.clientX;
    hovering = true;
    keyboardActive = false;
    ambient?.start();
  }
  function onLeave() {
    pointerX = null;
    hovering = false;
  }

  function measure() {
    if (!dialEl) return;
    const r = dialEl.getBoundingClientRect();
    dialRect = { left: r.left, top: r.top, width: r.width, height: r.height };
  }

  function onKey(e: KeyboardEvent) {
    if (entering) return;
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault();
      keyboardActive = true;
      hovering = true;
      // 按箭头在电台间跳
      const sorted = [...SCRIPTS].sort((a, b) => parseFloat(a.freq) - parseFloat(b.freq));
      const current = sorted.findIndex(s => Math.abs(parseFloat(s.freq) - cursor) < 0.5);
      let idx = current;
      if (idx === -1) {
        idx = 0;
        for (let i = 0; i < sorted.length; i++)
          if (parseFloat(sorted[i].freq) > cursor) { idx = i; break; }
        if (e.key === 'ArrowLeft') idx = Math.max(0, idx - 1);
      } else {
        idx = e.key === 'ArrowRight'
          ? Math.min(sorted.length - 1, current + 1)
          : Math.max(0, current - 1);
      }
      rawFreq = parseFloat(sorted[idx].freq);
      pointerX = null;
    } else if (e.key === 'Enter' && locked && locked.status === 'ready') {
      e.preventDefault();
      go(locked);
    }
  }

  function go(s: ScriptDef) {
    if (s.status !== 'ready' || entering) return;
    entering = true;
    // 计算进厅原点（在屏幕上 station 的位置）
    const xPct = freqToX(parseFloat(s.freq));
    const yPct = (dialRect.top + dialRect.height * 0.5) / window.innerHeight;
    // 给转场 overlay 一点时间展开，再切路由
    setTimeout(() => enterScene(s.id, xPct, yPct), 820);
  }

  /* 当前锁定 station 的屏幕 X（百分比），用于卡片对齐 */
  const lockedX = $derived(locked ? freqToX(parseFloat(locked.freq)) : 0.5);
  const cursorX = $derived(freqToX(cursor));

  /* 时钟 */
  let clock = $state('');
  function updateClock() {
    const d = new Date();
    const pad = (n: number) => String(n).padStart(2, '0');
    clock = `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
  }
  let clockTimer: ReturnType<typeof setInterval>;

  onMount(() => {
    ambient = new AmbientRain('rain.mp3');
    measure();
    window.addEventListener('resize', measure);
    window.addEventListener('keydown', onKey);
    raf = requestAnimationFrame(tick);
    updateClock();
    clockTimer = setInterval(updateClock, 1000);
  });

  onDestroy(() => {
    cancelAnimationFrame(raf);
    clearInterval(clockTimer);
    window.removeEventListener('resize', measure);
    window.removeEventListener('keydown', onKey);
    ambient?.stop();
  });

  /* 刻度：每 1 MHz 一档，整数位 label */
  const ticks = Array.from({ length: Math.floor(FREQ_MAX - FREQ_MIN) + 1 }, (_, i) => FREQ_MIN + i);
  const minorTicks: number[] = [];
  for (let f = FREQ_MIN; f <= FREQ_MAX + 1e-6; f += 0.2) {
    minorTicks.push(Math.round(f * 10) / 10);
  }
</script>

<svelte:window onpointermove={onMouseMove} />

<StaticNoise intensity={staticIntensity} />

<div class="catalog" class:entering onpointerleave={onLeave} role="application" aria-label="rainscripts catalog">

  <!-- 顶部纵列 chrome -->
  <header class="mark">
    <div class="mark-id">
      <span class="mono">RAINSCRIPTS</span>
      <span class="mono dim">ED 001 · MMXXVI</span>
    </div>
    <div class="mark-right">
      <div class="mono dim tnum">{clock} · LOCAL</div>
      <div class="mono dim">粤语 · 国语 · 日本語 · 閩南語</div>
    </div>
  </header>

  <!-- 当前频率大显 -->
  <div class="readout" aria-hidden="true">
    <div class="readout-freq mono tnum">
      {cursor.toFixed(2)}<span class="unit">&nbsp;MHz</span>
    </div>
    <div class="readout-sub display">
      {#if locked}
        <span in:fade={{ duration: 220 }}>{locked.titleEn}</span>
      {:else}
        <span class="hair" in:fade={{ duration: 220 }}>— SEARCHING —</span>
      {/if}
    </div>
  </div>

  <!-- 锁定时浮出的卡片 -->
  {#if locked}
    {@const scene = getScene(locked.sceneId)}
    <div
      class="card"
      style="left: {lockedX * 100}%; --tint: {scene.tint};"
      in:fly={{ y: 14, duration: 420, easing: cubicOut }}
      out:fade={{ duration: 180 }}
      onclick={() => go(locked)}
      onkeydown={(e) => (e.key === 'Enter' || e.key === ' ') && go(locked)}
      role="button"
      tabindex="0"
    >
      <div class="card-inner">
        <div class="card-line top">
          <span class="mono dim tnum">{locked.freq} MHz</span>
          <span class="mono dim">· {locked.langEn}</span>
          <span class="mono sep">—</span>
          <span class="mono dim">{Math.round(locked.totalSec / 60)}′{String(locked.totalSec % 60).padStart(2,'0')}″</span>
        </div>
        <h2 class="card-title han">{locked.title}</h2>
        <p class="card-sub display">{locked.titleEn}</p>
        <div class="card-line bottom">
          <span class="scene-chip">
            <i class="chip-dot" style="background: {scene.tint}"></i>
            <span class="han-serif">{scene.name}</span>
            <span class="mono dim">· {scene.nameEn}</span>
          </span>
          <span class="hair">{locked.author}</span>
        </div>
        <div class="card-cta">
          {#if locked.status === 'ready'}
            <span class="cta-word">入厅</span>
            <span class="cta-en mono">ENTER</span>
            <span class="cta-key mono">↵</span>
          {:else}
            <span class="cta-word">即將播出</span>
            <span class="cta-en mono">UPCOMING</span>
          {/if}
        </div>
      </div>
    </div>
  {/if}

  <!-- 频率刻度条 -->
  <div class="dial-wrap">
    <div class="dial" bind:this={dialEl}>

      <!-- 背景刻度：minor -->
      <svg class="dial-svg" preserveAspectRatio="none" viewBox="0 0 1000 80" aria-hidden="true">
        <line x1="0" y1="40" x2="1000" y2="40" stroke="currentColor" stroke-width="0.5" opacity=".25"/>
        {#each minorTicks as f}
          {@const x = ((f - FREQ_MIN) / (FREQ_MAX - FREQ_MIN)) * 1000}
          {@const isMajor = Math.abs(f - Math.round(f)) < 0.05}
          <line x1={x} y1={isMajor ? 30 : 36} x2={x} y2={isMajor ? 50 : 44}
                stroke="currentColor" stroke-width={isMajor ? 0.9 : 0.5}
                opacity={isMajor ? 0.6 : 0.25}/>
        {/each}
      </svg>

      <!-- 刻度数字 -->
      <div class="dial-labels">
        {#each ticks as f}
          {#if f % 2 === 0}
            <span class="dial-label mono tnum" style="left: {((f - FREQ_MIN) / (FREQ_MAX - FREQ_MIN)) * 100}%">{f.toFixed(0)}</span>
          {/if}
        {/each}
      </div>

      <!-- 各 station 标记 -->
      {#each SCRIPTS as s}
        {@const sx = freqToX(parseFloat(s.freq))}
        {@const isLocked = locked?.id === s.id}
        {@const ready = s.status === 'ready'}
        <div class="station"
             class:locked={isLocked}
             class:ready
             style="left: {sx * 100}%">
          <span class="station-dot"></span>
          <span class="station-bar"></span>
          <span class="station-freq mono tnum">{s.freq}</span>
        </div>
      {/each}

      <!-- 光标 -->
      <div class="cursor" style="left: {cursorX * 100}%" class:active={hovering}>
        <span class="cursor-line"></span>
        <span class="cursor-diamond" class:locked={!!locked}></span>
      </div>
    </div>
  </div>

  <!-- 底栏 hint -->
  <footer class="foot">
    <span class="mono dim">
      {keyboardActive ? '◀ ▶ · 跨台' : '移动鼠标 · 找一条频率'}
    </span>
    <span class="mono hair">FM · 87.5 — 108.0 · sub-carrier: rain</span>
  </footer>

  <!-- 进厅遮罩 -->
  {#if entering && locked}
    {@const scene = getScene(locked.sceneId)}
    <div class="enter-mask"
         style="
          --ox: {(freqToX(parseFloat(locked.freq))) * 100}%;
          --oy: {(dialRect.top + dialRect.height / 2) / window.innerHeight * 100}%;
          --tint: {scene.tint};
         "></div>
  {/if}
</div>

<style>
  .catalog {
    position: fixed; inset: 0;
    color: var(--fg);
    display: grid;
    grid-template-rows: auto 1fr auto auto;
    padding: 28px 36px 24px;
    overflow: hidden;
    user-select: none;
    isolation: isolate;
  }
  .catalog.entering { pointer-events: none; }

  /* ---- 顶栏 ---- */
  .mark {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    font-size: 10.5px;
    letter-spacing: .14em;
    color: var(--fg-dim);
    mix-blend-mode: normal;
  }
  .mark-id, .mark-right {
    display: flex;
    flex-direction: column;
    gap: 4px;
  }
  .mark-id :first-child {
    letter-spacing: .44em;
    color: var(--fg);
    font-weight: 500;
  }
  .mark-right { align-items: flex-end; }

  /* ---- 中央大 readout ---- */
  .readout {
    grid-row: 2;
    display: grid;
    place-content: end center;
    text-align: center;
    padding-bottom: 14vh;
    line-height: 1;
  }
  .readout-freq {
    font-size: clamp(64px, 12vw, 172px);
    letter-spacing: -0.02em;
    font-weight: 200;
    color: var(--fg);
    font-variant-numeric: tabular-nums;
    text-shadow:
      0 0 1px rgba(215, 239, 227, 0.14),
      0 0 30px rgba(143, 200, 166, 0.06);
  }
  .unit {
    font-size: .28em;
    letter-spacing: .18em;
    color: var(--fg-mute);
    margin-left: 12px;
    vertical-align: 0.38em;
  }
  .readout-sub {
    margin-top: 18px;
    font-size: 14px;
    letter-spacing: .32em;
    font-weight: 300;
    font-style: italic;
    color: var(--led);
  }
  .readout-sub .hair { color: var(--fg-mute); }

  /* ---- 锁定卡片 ---- */
  .card {
    position: absolute;
    bottom: 30vh;
    transform: translateX(-50%);
    z-index: 4;
    min-width: 300px;
    max-width: 380px;
    cursor: pointer;
    outline: none;
  }
  .card-inner {
    padding: 20px 22px 18px;
    background: linear-gradient(180deg, rgba(14,18,20,.82), rgba(10,12,14,.92));
    border: 1px solid var(--hair);
    border-top: 1px solid rgba(143, 200, 166, 0.28);
    backdrop-filter: blur(14px) saturate(1.3);
    -webkit-backdrop-filter: blur(14px) saturate(1.3);
    box-shadow:
      0 0 0 1px rgba(143, 200, 166, 0.08) inset,
      0 18px 48px rgba(0,0,0,.55),
      0 0 40px rgba(143, 200, 166, 0.05);
    border-radius: 2px;
    transition: transform .35s var(--ease-out), border-color .35s;
  }
  .card:hover .card-inner,
  .card:focus-visible .card-inner {
    transform: translateY(-3px);
    border-top-color: var(--led);
  }

  .card-line {
    display: flex;
    align-items: baseline;
    gap: 8px;
    font-size: 10.5px;
    letter-spacing: .14em;
    color: var(--fg-dim);
  }
  .card-line.top { margin-bottom: 14px; }
  .card-line.bottom {
    margin-top: 14px;
    padding-top: 14px;
    border-top: 1px dashed var(--hair);
    justify-content: space-between;
  }
  .card-line .sep { color: var(--fg-mute); }
  .card-line .hair { color: var(--fg-mute); font-style: italic; font-family: var(--f-display); }

  .card-title {
    font-size: 36px;
    font-weight: 400;
    letter-spacing: .08em;
    line-height: 1.1;
    margin: 0;
    color: var(--fg);
  }
  .card-sub {
    margin: 6px 0 0;
    font-size: 11px;
    letter-spacing: .4em;
    font-style: italic;
    font-weight: 300;
    color: var(--led);
    opacity: .82;
  }

  .scene-chip {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    font-size: 11px;
    letter-spacing: .08em;
  }
  .chip-dot {
    display: inline-block;
    width: 6px; height: 6px;
    border-radius: 50%;
    box-shadow: 0 0 6px currentColor;
    background: var(--tint);
    color: var(--tint);
  }

  .card-cta {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    margin-top: 16px;
    padding-top: 12px;
    border-top: 1px solid var(--hair-soft);
    font-size: 12px;
    color: var(--fg);
  }
  .cta-word {
    font-size: 16px;
    letter-spacing: .3em;
  }
  .cta-en { letter-spacing: .28em; color: var(--led); }
  .cta-key {
    font-size: 14px;
    color: var(--fg-mute);
    border: 1px solid var(--hair);
    padding: 1px 6px;
    border-radius: 2px;
  }

  /* ---- 刻度盘 ---- */
  .dial-wrap {
    grid-row: 3;
    padding: 0 0 12px;
    pointer-events: none;
  }
  .dial {
    position: relative;
    height: 72px;
    width: 100%;
    color: var(--fg-dim);
    pointer-events: auto;
  }
  .dial-svg {
    position: absolute; inset: 0;
    width: 100%; height: 100%;
  }
  .dial-labels {
    position: absolute;
    left: 0; right: 0;
    bottom: 4px;
    height: 16px;
    pointer-events: none;
  }
  .dial-label {
    position: absolute;
    transform: translateX(-50%);
    font-size: 10px;
    color: var(--fg-mute);
    letter-spacing: .1em;
  }

  .station {
    position: absolute;
    top: 0;
    transform: translateX(-50%);
    height: 100%;
    display: grid;
    justify-items: center;
    align-content: start;
    pointer-events: none;
  }
  .station-dot {
    width: 4px; height: 4px;
    background: var(--fg-mute);
    border-radius: 50%;
    margin-top: 4px;
    transition: background .3s, box-shadow .3s, transform .3s;
  }
  .station-bar {
    position: absolute;
    top: 12px;
    width: 1px;
    height: 22px;
    background: var(--fg-mute);
    opacity: .55;
    transition: background .3s, opacity .3s, height .3s;
  }
  .station-freq {
    position: absolute;
    top: 44px;
    font-size: 9.5px;
    color: var(--fg-mute);
    letter-spacing: .08em;
    transition: color .3s, text-shadow .3s;
    white-space: nowrap;
  }
  .station.ready .station-dot { background: var(--fg-dim); }
  .station.locked .station-dot {
    background: var(--led);
    box-shadow: 0 0 10px var(--led-glow);
    transform: scale(1.8);
  }
  .station.locked .station-bar {
    background: var(--led);
    opacity: 1;
    height: 30px;
  }
  .station.locked .station-freq {
    color: var(--led);
    text-shadow: 0 0 8px var(--led-glow);
  }

  /* ---- 光标 ---- */
  .cursor {
    position: absolute;
    top: 0; left: 50%;
    transform: translateX(-50%);
    height: 100%;
    pointer-events: none;
    opacity: 0;
    transition: opacity .3s;
  }
  .cursor.active { opacity: 1; }
  .cursor-line {
    position: absolute;
    top: 2px; left: 50%;
    transform: translateX(-50%);
    width: 1px;
    height: 40px;
    background: linear-gradient(180deg, transparent, var(--led) 40%, var(--led) 60%, transparent);
    box-shadow: 0 0 8px var(--led-glow);
  }
  .cursor-diamond {
    position: absolute;
    top: 34px; left: 50%;
    transform: translateX(-50%) rotate(45deg);
    width: 9px; height: 9px;
    border: 1px solid var(--led);
    background: var(--bg);
    transition: background .25s;
  }
  .cursor-diamond.locked { background: var(--led); box-shadow: 0 0 14px var(--led-glow); }

  /* ---- 底栏 ---- */
  .foot {
    grid-row: 4;
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    padding-top: 10px;
    border-top: 1px solid var(--hair-soft);
    font-size: 10.5px;
    color: var(--fg-dim);
    letter-spacing: .12em;
  }

  /* ---- 进厅转场：雾斑 inward expand → overlay fill，再让 Scene mount ---- */
  .enter-mask {
    position: fixed;
    inset: 0;
    z-index: 50;
    background:
      radial-gradient(circle at var(--ox) var(--oy),
        rgba(7, 9, 11, 0) 0%,
        rgba(7, 9, 11, 0) 10%,
        rgba(7, 9, 11, .6) 40%,
        rgba(7, 9, 11, 1) 72%);
    animation: fogClose 820ms var(--ease-in-out) forwards;
    pointer-events: none;
  }
  @keyframes fogClose {
    0%   { background-size: 0% 0%; opacity: 0; }
    10%  { opacity: 1; }
    100% { background-size: 220% 220%; opacity: 1; }
  }
  /* 淡出整个 catalog 本体 */
  .catalog.entering > :not(.enter-mask) {
    animation: dimOut 600ms var(--ease-in) forwards;
  }
  @keyframes dimOut {
    to { opacity: 0; filter: blur(6px); }
  }

  @media (max-width: 720px) {
    .catalog { padding: 20px 18px 16px; }
    .readout { padding-bottom: 10vh; }
    .readout-freq { font-size: clamp(48px, 22vw, 84px); }
    .card { min-width: 260px; }
  }
</style>
