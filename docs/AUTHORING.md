# 剧本、雨景与配音扩展指南

## 项目目录

```text
src/
├── app.css                          # design tokens · 全局 grain
├── main.ts / App.svelte             # 入口 + route switch
├── lib/
│   ├── router.svelte.ts             # #/  /  #/play/<id>
│   ├── engine/
│   │   ├── renderer.ts              # WebGL2 · applyPreset(p) 切雨景
│   │   ├── verticalText.ts          # 繁體竖排打字遮罩
│   │   ├── audio.ts                 # MonologueAudio + AmbientRain
│   │   └── shaders/
│   ├── scenes/registry.ts           # 4 套雨景预设
│   └── scripts/
│       ├── registry.ts              # ScriptDef schema + SCRIPTS[]
│       └── wongkarwai-rain.ts       # 《嗰晚落雨》
├── routes/
│   ├── Catalog.svelte               # 频率盘首页
│   └── Scene.svelte                 # 播放页
└── components/
    ├── StaticNoise.svelte           # WebAudio 静电噪声
    ├── WaterProgress.svelte         # 右下角水位进度
    ├── HoverExit.svelte             # 右上角退出
    └── CondensationTitle.svelte     # 左下角起雾标题
```

## 添加一条新剧本

在 `src/lib/scripts/` 下新建文件并注册到 `src/lib/scripts/registry.ts` 的 `SCRIPTS` 数组中：

```ts
import type { ScriptDef } from './registry';

export default {
  id: 'my-script',
  title: '...',
  titleEn: '...',
  author: '...',
  lang: '粤语',
  langEn: 'CANTONESE',
  sceneId: 'drizzle-mono', // 对应 src/lib/scenes/registry.ts
  freq: '96.5',            // FM 波段刻度（87.5 – 108.0）
  voiceUrl: 'my-voice.m4a',
  totalSec: 120,
  status: 'ready',
  lines: [
    { t: 1.2, text: '第一句。', charMs: 240 },
  ],
} satisfies ScriptDef;
```

## 添加一套新雨景

编辑 `src/lib/scenes/registry.ts`，新增一条 `SceneDef` 并配置 `rainParams`：

```ts
{
  id: 'my-scene',
  name: '...',
  nameEn: 'MY SCENE',
  bgImage: 'picture/xxx.jpg',
  tint: '#...',
  rainParams: { rain, fog, fogBright, refract, dropSize, dropDensity, speed },
}
```

## 接入粤语念白音频

将音频放入 `public/` 并更新剧本的 `voiceUrl`，程序会按 `voice.currentTime` 驱动字幕；缺失音频时自动回退为按剧本时间戳推进。

### 快速生成占位声（macOS `say`）

```bash
npm run gen:voice
# 或 node scripts/gen-voice.mjs <script-file> <voice> <rate>
```

脚本会调用 macOS 粤语声音逐句合成、用 `afinfo` 测量真实时长并回写每句时间戳 `t`，再通过 `afconvert` 导出 `public/voice.m4a`。如需更自然的声线，可替换为本地自录或开源语音克隆模型（如 GPT-SoVITS / F5-TTS）并重新对齐时间戳。
