<script lang="ts">
  /** Between-station 静电：音量随 intensity (0..1) 起伏，本体用 WebAudio 合成，
      无需外部音频文件。纯视觉/声音 polish。 */
  let { intensity = 0 } = $props<{ intensity?: number }>();

  let ctx: AudioContext | null = null;
  let master: GainNode | null = null;
  let noise: AudioBufferSourceNode | null = null;
  let started = false;

  function ensureStarted() {
    if (started) return;
    const AC = (globalThis as any).AudioContext || (globalThis as any).webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    const sr = ctx.sampleRate;
    const buf = ctx.createBuffer(1, sr * 2, sr);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * 0.5;
    noise = ctx.createBufferSource();
    noise.buffer = buf;
    noise.loop = true;
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass'; hp.frequency.value = 2200;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass'; bp.frequency.value = 4800; bp.Q.value = 0.6;
    master = ctx.createGain();
    master.gain.value = 0;
    noise.connect(hp).connect(bp).connect(master).connect(ctx.destination);
    try { noise.start(); } catch {}
    started = true;
  }

  $effect(() => {
    if (intensity > 0.002) ensureStarted();
    if (master && ctx) {
      const t = ctx.currentTime;
      master.gain.cancelScheduledValues(t);
      master.gain.setValueAtTime(master.gain.value, t);
      master.gain.linearRampToValueAtTime(Math.min(0.06, intensity * 0.06), t + 0.15);
    }
  });
</script>
