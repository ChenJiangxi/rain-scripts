/* =========================================================
   VerticalTextMask — 繁體竖排、自右向左打字。
   以 DOM canvas overlay 方式盖在雨景之上（独立图层，不再作为 shader mask 擦雾）。
   ========================================================= */

const VERTICAL_ROTATE = new Set(['—', '…', '「', '」', '『', '』', '（', '）', '《', '》', '-', '～']);
const PUNCT_SHIFT_UR  = new Set(['。', '，', '、', '．', '；', '：', '？', '！']);

export interface Glyph {
  ch: string;
  appear: number;
  seed: number;
}

export class VerticalTextMask {
  dpr: number;
  off: HTMLCanvasElement;
  octx: CanvasRenderingContext2D;
  lines: Glyph[][] = [];
  fontSize = 62;
  lineGap = 82;
  colGap = 96;
  maxColumnChars = 10;
  font = `500 62px 'LXGW WenKai TC', 'Ma Shan Zheng', 'Noto Serif TC', 'Songti TC', 'PingFang TC', serif`;
  fadeInMs = 900;
  private time = 0;
  w = 0; h = 0;

  private alpha = 1;
  private _dissolveStart = -1;
  private _dissolveDur = 3500;
  private mounted = false;

  constructor() {
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.off  = document.createElement('canvas');
    this.octx = this.off.getContext('2d')!;
    this.resize();
    window.addEventListener('resize', () => this.resize());
  }

  /** Attach the canvas as a DOM overlay above the WebGL stage. */
  mount(parent: HTMLElement) {
    if (this.mounted) return;
    const s = this.off.style;
    s.position = 'absolute';
    s.inset = '0';
    s.width = '100%';
    s.height = '100%';
    s.pointerEvents = 'none';
    s.zIndex = '10';
    s.filter = 'drop-shadow(0 1px 2px rgba(0,0,0,0.55)) drop-shadow(0 0 6px rgba(0,0,0,0.35))';
    parent.appendChild(this.off);
    this.mounted = true;
  }

  beginDissolve(durationMs = 3500) {
    this._dissolveStart = performance.now();
    this._dissolveDur = Math.max(100, durationMs);
  }

  resize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.off.width  = Math.max(1, Math.floor(w * this.dpr));
    this.off.height = Math.max(1, Math.floor(h * this.dpr));
    this.octx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    this.w = w; this.h = h;
    const usableH = h - 140;
    this.maxColumnChars = Math.max(6, Math.floor(usableH / this.lineGap));
  }

  reset() {
    this.lines = [];
    this.octx.clearRect(0, 0, this.off.width, this.off.height);
  }

  newLine() {
    this.lines.push([]);
    return this.lines.length - 1;
  }

  pushChar(ch: string, nowMs: number) {
    if (this.lines.length === 0) this.newLine();
    let col = this.lines[this.lines.length - 1];
    if (col.length >= this.maxColumnChars) {
      this.newLine();
      col = this.lines[this.lines.length - 1];
    }
    col.push({ ch, appear: nowMs, seed: Math.random() });
  }

  hasContent() { return this.lines.some(l => l.length > 0); }

  update(nowMs: number) { this.time = nowMs; }

  render() {
    const ctx = this.octx;
    ctx.clearRect(0, 0, this.w, this.h);

    if (this._dissolveStart >= 0) {
      const k = Math.min(1, Math.max(0, (this.time - this._dissolveStart) / this._dissolveDur));
      this.alpha = 1 - Math.pow(k, 0.55);
      if (k >= 1) { this.alpha = 0; this._dissolveStart = -1; }
    }
    if (this.mounted) this.off.style.opacity = String(this.alpha);

    if (!this.hasContent()) return;

    ctx.font = this.font;
    ctx.textBaseline = 'middle';
    ctx.textAlign    = 'center';
    ctx.fillStyle    = '#EAF3EC';

    const rightMargin = Math.max(90, this.w * 0.12);
    const topMargin   = Math.max(120, this.h * 0.14);

    for (let ci = 0; ci < this.lines.length; ci++) {
      const col = this.lines[ci];
      const x = this.w - rightMargin - ci * this.colGap;
      if (x < 40) break;

      for (let ri = 0; ri < col.length; ri++) {
        const g = col[ri];
        const dt = this.time - g.appear;
        if (dt < 0) continue;
        const k = Math.min(1, dt / this.fadeInMs);
        const eased = 1 - Math.pow(1 - k, 2.4);
        const alpha = eased;
        const riseY = (1 - eased) * 10;
        const y = topMargin + ri * this.lineGap - riseY;

        ctx.save();
        ctx.globalAlpha = alpha;
        const ox = (g.seed - 0.5) * 1.6;
        const rot = (g.seed - 0.5) * 0.05;
        const ch = g.ch;
        if (VERTICAL_ROTATE.has(ch)) {
          ctx.translate(x + ox, y);
          ctx.rotate(Math.PI / 2 + rot);
          ctx.fillText(ch, 0, 0);
        } else if (PUNCT_SHIFT_UR.has(ch)) {
          const cellHalf = this.lineGap * 0.5;
          ctx.translate(x + cellHalf * 0.42 + ox, y - cellHalf * 0.32);
          ctx.rotate(rot);
          ctx.fillText(ch, 0, 0);
        } else {
          ctx.translate(x + ox, y);
          ctx.rotate(rot);
          ctx.fillText(ch, 0, 0);
        }
        ctx.restore();
      }
    }
  }
}
