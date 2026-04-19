import type { RainPreset } from '../engine/renderer';

export interface SceneDef {
  id: string;
  name: string;      // 中文
  nameEn: string;    // english label, all-caps
  bgImage: string;
  /** 色彩气质 — 用于 catalog 预览与 chrome 文字 */
  tint: string;
  rainParams: RainPreset;
}

export const SCENES: SceneDef[] = [
  {
    id: 'downpour-neon',
    name: '霓虹暴雨',
    nameEn: 'NEON DOWNPOUR',
    bgImage: 'picture/window-night.jpg',
    tint: '#8FC8A6',
    rainParams: { rain: 0.62, fog: 0.48, fogBright: 0.62, refract: 0.42, dropSize: 1.18, dropDensity: 0.15, speed: 0.95 },
  },
  {
    id: 'drizzle-mono',
    name: '灰調細雨',
    nameEn: 'MONO DRIZZLE',
    bgImage: 'picture/window-night.jpg',
    tint: '#C8D6CF',
    rainParams: { rain: 0.34, fog: 0.42, fogBright: 0.44, refract: 0.38, dropSize: 0.85, dropDensity: 0.09, speed: 0.72 },
  },
  {
    id: 'bay-window',
    name: '近景簷雨',
    nameEn: 'BAY WINDOW',
    bgImage: 'picture/window-night.jpg',
    tint: '#A8CDE8',
    rainParams: { rain: 0.55, fog: 0.26, fogBright: 0.22, refract: 0.75, dropSize: 1.50, dropDensity: 0.22, speed: 0.85 },
  },
  {
    id: 'highway-wipers',
    name: '夜車雨幕',
    nameEn: 'HIGHWAY WIPERS',
    bgImage: 'picture/window-night.jpg',
    tint: '#E8A8B0',
    rainParams: { rain: 0.80, fog: 0.18, fogBright: 0.25, refract: 0.52, dropSize: 1.10, dropDensity: 0.28, speed: 1.45 },
  },
];

export function getScene(id: string): SceneDef {
  return SCENES.find(s => s.id === id) ?? SCENES[0];
}
