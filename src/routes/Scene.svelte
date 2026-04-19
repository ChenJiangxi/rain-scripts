<script lang="ts">
  import { onMount } from 'svelte';
  import { fade } from 'svelte/transition';
  import { Renderer } from '$lib/engine/renderer';
  import { VerticalTextMask } from '$lib/engine/verticalText';
  import { MonologueAudio } from '$lib/engine/audio';
  import { getScript } from '$lib/scripts/registry';
  import { getScene } from '$lib/scenes/registry';
  import { backToCatalog } from '$lib/router.svelte';
  import WaterProgress from '../components/WaterProgress.svelte';
  import HoverExit from '../components/HoverExit.svelte';
  import CondensationTitle from '../components/CondensationTitle.svelte';

  let props = $props<{ scriptId: string }>();
  const script = $derived(getScript(props.scriptId));
  const scene = $derived(script ? getScene(script.sceneId) : getScene('downpour-neon'));

  type PlayState = 'entering' | 'ready' | 'playing' | 'ending';
  let phase = $state<PlayState>('entering');
  let progress = $state(0);
  let currentLine = $state<string>('');
  let showStart = $state(false);
  let voiceAvailable = $state(false);

  let canvasEl = $state<HTMLCanvasElement | null>(null);
  let sceneEl = $state<HTMLDivElement | null>(null);
  let renderer: Renderer | null = null;
  let textMask: VerticalTextMask | null = null;
  let audio: MonologueAudio | null = null;

  let raf = 0;
  let scheduledChars: { at: number; ch: string; lineBreak: boolean }[] = [];
  let lineIdx = 0;
  let charCursor = 0;
  let fallbackStart = 0; // 用于没有 voice 时的伪时间轴
  let endedHandled = false;

  onMount(() => {
    if (!script || !canvasEl) { backToCatalog(); return; }

    renderer = new Renderer(canvasEl);
    renderer.applyPreset(scene.rainParams);
    renderer.resetGlass();
    renderer.beginFog();
    textMask = new VerticalTextMask();
    if (sceneEl) textMask.mount(sceneEl);
    audio = new MonologueAudio();

    loadBg();
    prepareAudio();

    raf = requestAnimationFrame(loop);

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') exit();
      if ((e.key === ' ' || e.key === 'Enter') && phase === 'ready') kick();
    };
    window.addEventListener('keydown', onKey);

    const onPointerFirst = () => {
      if (phase === 'ready') kick();
    };
    window.addEventListener('pointerdown', onPointerFirst, { once: true });

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('pointerdown', onPointerFirst);
      audio?.stop();
    };
  });

  function loadBg() {
    if (!renderer || !script) return;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => renderer?.setImage(img);
    img.onerror = () => { /* 保持默认深色背景 */ };
    img.src = scene.bgImage;
  }

  async function prepareAudio() {
    if (!audio || !script) return;
    voiceAvailable = await audio.probe(script.voiceUrl, 'rain.mp3');
    // rain 底床先做 0 → 0.42 的淡入
    audio.startRain(0).then(() => audio?.fadeRainTo(0.42, 1200));
    phase = 'ready';
    showStart = true;
  }

  async function kick() {
    if (!audio || !script) return;
    showStart = false;
    phase = 'playing';

    if (voiceAvailable) {
      await audio.startVoice();
    } else {
      fallbackStart = performance.now();
    }

    scheduledChars = flatten(script.lines);
    lineIdx = 0;
    charCursor = 0;
  }

  function flatten(lines: typeof script.lines) {
    if (!lines) return [];
    const out: { at: number; ch: string; lineBreak: boolean }[] = [];
    for (const L of lines) {
      const chars = [...L.text];
      out.push({ at: L.t, ch: '', lineBreak: true });
      for (let i = 0; i < chars.length; i++) {
        out.push({ at: L.t + (i * L.charMs) / 1000, ch: chars[i], lineBreak: false });
      }
    }
    return out;
  }

  function currentT(): number {
    if (voiceAvailable && audio?.isVoicePlaying()) return audio.getVoiceTime();
    if (!voiceAvailable && fallbackStart > 0) return (performance.now() - fallbackStart) / 1000;
    return 0;
  }

  function loop() {
    raf = requestAnimationFrame(loop);
    if (!renderer || !textMask || !script) return;

    const now = performance.now();

    if (phase === 'playing' || phase === 'ending') {
      const t = currentT();
      progress = Math.min(1, t / script.totalSec);

      while (charCursor < scheduledChars.length && scheduledChars[charCursor].at <= t) {
        const step = scheduledChars[charCursor++];
        if (step.lineBreak) {
          textMask.newLine();
          currentLine = '';
        } else {
          textMask.pushChar(step.ch, now);
          currentLine += step.ch;
        }
      }

      const ended = voiceAvailable
        ? (audio?.voiceEnded() ?? false)
        : t >= script.totalSec + 0.4;

      if (ended && phase === 'playing') {
        phase = 'ending';
        textMask.beginDissolve(4200);
        audio?.fadeRainTo(0.0, 3800);
        setTimeout(() => {
          if (!endedHandled) {
            endedHandled = true;
            exit();
          }
        }, 4800);
      }
    }

    textMask.update(now);
    textMask.render();
    renderer.render();
  }

  function exit() {
    audio?.stop();
    backToCatalog();
  }
</script>

{#if !script}
  <div class="fallback">Script not found.</div>
{:else}
  <div class="scene" bind:this={sceneEl} in:fade={{ duration: 600 }}>
    <canvas bind:this={canvasEl} class="stage-canvas"></canvas>

    <HoverExit onexit={exit} />

    <CondensationTitle
      title={script.title}
      titleEn={script.titleEn}
      author={script.author}
      freq={script.freq}
    />

    <WaterProgress progress={progress} label={scene.nameEn} />

    {#if showStart}
      <div class="start-gate" transition:fade={{ duration: 400 }}>
        <div class="gate-inner">
          <div class="sig mono">FM · {script.freq}</div>
          <div class="zh han-serif">{script.title}</div>
          <div class="en mono">{script.titleEn}</div>
          <button class="play mono" type="button" onclick={kick} aria-label="play">
            <span class="dot"></span>
            <span>按任意鍵 · TAP TO PLAY</span>
          </button>
          {#if !voiceAvailable}
            <div class="note mono">voice track unavailable · reading silently</div>
          {/if}
        </div>
      </div>
    {/if}
  </div>
{/if}

<style>
  .scene {
    position: fixed;
    inset: 0;
    overflow: hidden;
  }
  .stage-canvas {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    display: block;
    background: var(--bg);
  }

  /* 初始聚焦门：提示用户点击以授权音频 */
  .start-gate {
    position: absolute;
    inset: 0;
    z-index: 25;
    display: grid;
    place-items: center;
    background:
      radial-gradient(60% 45% at 50% 50%, rgba(7, 9, 11, 0.0), rgba(7, 9, 11, 0.72) 70%),
      rgba(7, 9, 11, 0.25);
    backdrop-filter: blur(1.5px);
  }
  .gate-inner {
    display: grid;
    justify-items: center;
    gap: 14px;
    padding: 24px 32px;
    color: var(--fg);
    text-align: center;
    animation: riseIn 1100ms var(--ease-out) both;
  }
  @keyframes riseIn {
    from { opacity: 0; transform: translateY(14px); filter: blur(6px); }
    to   { opacity: 1; transform: translateY(0);    filter: blur(0);   }
  }
  .sig {
    font-size: 10px;
    letter-spacing: 0.34em;
    color: var(--led);
    text-shadow: 0 0 10px var(--led-glow);
  }
  .zh {
    font-size: clamp(28px, 4vw, 44px);
    font-weight: 400;
    letter-spacing: 0.12em;
    color: var(--fg);
  }
  .en {
    font-size: 10px;
    letter-spacing: 0.36em;
    color: var(--fg-dim);
  }
  .play {
    margin-top: 10px;
    display: inline-flex;
    align-items: center;
    gap: 12px;
    padding: 12px 22px;
    background: transparent;
    border: 1px solid rgba(215, 239, 227, 0.22);
    color: var(--fg);
    letter-spacing: 0.28em;
    font-size: 10px;
    cursor: pointer;
    transition: border-color 240ms, background 240ms, color 240ms;
  }
  .play:hover {
    border-color: var(--led);
    color: var(--led);
    background: rgba(143, 200, 166, 0.05);
    box-shadow: 0 0 18px rgba(143, 200, 166, 0.12);
  }
  .dot {
    display: inline-block;
    width: 6px; height: 6px;
    background: var(--led);
    border-radius: 50%;
    box-shadow: 0 0 8px var(--led-glow);
    animation: pulse 1.6s ease-in-out infinite;
  }
  @keyframes pulse {
    0%, 100% { opacity: 1; transform: scale(1); }
    50%      { opacity: 0.45; transform: scale(0.85); }
  }
  .note {
    margin-top: 6px;
    font-size: 9px;
    letter-spacing: 0.24em;
    color: var(--alarm);
    opacity: 0.75;
  }
  .fallback {
    position: fixed;
    inset: 0;
    display: grid;
    place-items: center;
    color: var(--fg-dim);
    font-family: var(--f-mono);
  }
</style>
