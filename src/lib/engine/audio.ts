/* =========================================================
   MonologueAudio — rain 底床 + voice 念白，双轨。
   用 HTMLAudioElement 是为了拿到 currentTime 做字幕同步。
   ========================================================= */

export class MonologueAudio {
  rain: HTMLAudioElement | null = null;
  voice: HTMLAudioElement | null = null;
  voiceReady = false;

  async probe(voiceUrl: string | null, rainUrl = 'rain.mp3') {
    this.rain = new Audio(rainUrl);
    this.rain.loop = true;
    this.rain.volume = 0;
    this.rain.preload = 'auto';

    if (voiceUrl) {
      this.voice = new Audio(voiceUrl);
      this.voice.preload = 'auto';
      this.voice.volume = 1.0;
      this.voiceReady = await this._checkExists(this.voice);
    } else {
      this.voice = null;
      this.voiceReady = false;
    }
    return this.voiceReady;
  }

  private _checkExists(el: HTMLAudioElement) {
    return new Promise<boolean>(resolve => {
      let done = false;
      const ok = () => { if (!done) { done = true; resolve(true); } };
      const fail = () => { if (!done) { done = true; resolve(false); } };
      el.addEventListener('loadeddata', ok, { once: true });
      el.addEventListener('canplay',    ok, { once: true });
      el.addEventListener('error',      fail, { once: true });
      setTimeout(() => { if (!done) { done = true; resolve(false); } }, 2500);
    });
  }

  async startRain(volume = 0.42) {
    if (!this.rain) return;
    try {
      this.rain.currentTime = 0;
      await this.rain.play();
    } catch { /* awaiting user gesture */ }
    this.rain.volume = volume;
  }

  async startVoice() {
    if (!this.voice || !this.voiceReady) return false;
    try {
      this.voice.currentTime = 0;
      await this.voice.play();
      return true;
    } catch { return false; }
  }

  setRainVol(v: number)  { if (this.rain)  this.rain.volume  = Math.max(0, Math.min(1, v)); }
  setVoiceVol(v: number) { if (this.voice) this.voice.volume = Math.max(0, Math.min(1, v)); }

  getVoiceTime()   { return this.voice ? this.voice.currentTime : 0; }
  isVoicePlaying() { return !!(this.voice && !this.voice.paused && !this.voice.ended); }
  voiceEnded()     { return !!(this.voice && this.voice.ended); }

  async fadeRainTo(target: number, ms = 900) {
    if (!this.rain) return;
    const from = this.rain.volume;
    const start = performance.now();
    const step = () => {
      if (!this.rain) return;
      const k = Math.min(1, (performance.now() - start) / ms);
      this.rain.volume = from + (target - from) * k;
      if (k < 1) requestAnimationFrame(step);
    };
    step();
  }

  stop() {
    try { this.voice?.pause(); } catch {}
    try { this.rain?.pause();  } catch {}
  }
}

/* ---------------------------------------------------------
   AmbientRain — 轻量：只在 catalog 页用作 hover 预览底床。
   锁定一条 script 时淡入，离开时淡出。
   --------------------------------------------------------- */
export class AmbientRain {
  private el: HTMLAudioElement;
  private current = 0;
  private target  = 0;
  private raf = 0;

  constructor(url = 'rain.mp3') {
    this.el = new Audio(url);
    this.el.loop = true;
    this.el.volume = 0;
    this.el.preload = 'auto';
  }

  async start() {
    try { await this.el.play(); } catch { /* await gesture */ }
  }

  setTarget(v: number) {
    this.target = Math.max(0, Math.min(1, v));
    if (!this.raf) this._tick();
  }

  private _tick = () => {
    const diff = this.target - this.current;
    if (Math.abs(diff) < 0.003) {
      this.current = this.target;
      this.el.volume = this.current;
      this.raf = 0;
      return;
    }
    this.current += diff * 0.08;
    this.el.volume = this.current;
    this.raf = requestAnimationFrame(this._tick);
  };

  stop() { try { this.el.pause(); } catch {} this.raf = 0; }
}
