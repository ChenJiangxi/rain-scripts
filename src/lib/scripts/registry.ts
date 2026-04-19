import wongkarwai from './wongkarwai-rain';

export interface Line {
  t: number;       // 开始秒数，对齐 voice.currentTime
  text: string;    // 繁體
  charMs: number;  // 每字间距 ms
}

export type ScriptStatus = 'ready' | 'upcoming' | 'archived';

export interface ScriptDef {
  id: string;
  title: string;          // 中文标题
  titleEn: string;        // 英文转写 / all-caps
  subtitle?: string;
  author: string;         // e.g. "after WKW · 1995"
  year?: number;
  lang: string;           // "粤语 · 繁體"
  langEn: string;         // "CANTONESE"
  sceneId: string;        // 对应 src/lib/scenes/registry.ts
  freq: string;           // "88.3" — 在 catalog 频率盘上的位置 (MHz)
  voiceUrl: string | null; // 相对 public/ 的路径；null = 无音频
  totalSec: number;
  status: ScriptStatus;
  lines: Line[];
}

/* ---------- 占位剧本：让频率盘不空 ---------- */
const placeholder = (overrides: Partial<ScriptDef>): ScriptDef => ({
  id: 'placeholder',
  title: '',
  titleEn: '',
  author: '',
  lang: '',
  langEn: '',
  sceneId: 'drizzle-mono',
  freq: '92.0',
  voiceUrl: null,
  totalSec: 0,
  status: 'upcoming',
  lines: [],
  ...overrides,
});

export const SCRIPTS: ScriptDef[] = [
  wongkarwai,
  placeholder({
    id: 'summer-monsoon',
    title: '夏夜驟雨',
    titleEn: 'SUDDEN SUMMER',
    subtitle: '普通话念白 · 即將播出',
    author: 'forthcoming',
    lang: '普通话',
    langEn: 'MANDARIN',
    sceneId: 'highway-wipers',
    freq: '91.5',
    totalSec: 72,
  }),
  placeholder({
    id: 'rainy-station',
    title: '雨の驛',
    titleEn: 'RAINY STATION',
    subtitle: '日本語 · 即將播出',
    author: 'forthcoming',
    lang: '日本語',
    langEn: 'JAPANESE',
    sceneId: 'bay-window',
    freq: '94.7',
    totalSec: 85,
  }),
  placeholder({
    id: 'eaves-three-inches',
    title: '簷前三寸',
    titleEn: 'THREE INCHES OF EAVES',
    subtitle: '閩南語 · 即將播出',
    author: 'forthcoming',
    lang: '閩南語',
    langEn: 'HOKKIEN',
    sceneId: 'drizzle-mono',
    freq: '100.1',
    totalSec: 64,
  }),
  placeholder({
    id: 'tokyo-3am',
    title: '東京三點',
    titleEn: 'TOKYO 3AM',
    subtitle: '中英混声 · 即將播出',
    author: 'forthcoming',
    lang: '中英混声',
    langEn: 'BILINGUAL',
    sceneId: 'bay-window',
    freq: '104.6',
    totalSec: 110,
  }),
];

export function getScript(id: string | undefined) {
  if (!id) return undefined;
  return SCRIPTS.find(s => s.id === id);
}

/* FM 频率范围 */
export const FREQ_MIN = 87.5;
export const FREQ_MAX = 108.0;
