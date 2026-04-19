# rainscripts

一个「雨夜 · 念白」的合集站。每个剧本是一段内心独白，配一种雨景 shader，
字隨語音一個一個、繁體竖排、從右到左，慢慢打在落雨的窗上，像是手指在起霧
玻璃上寫字。

## 技术栈

- **Vite 5 + Svelte 5 (runes) + TypeScript**
- **WebGL2** 单 pass composite shader（BigWings Heartfelt 衍生）
- Canvas 2D 做繁體竖排文字遮罩，喂给 shader 的 `uTextMask`
- 双音轨：`rain.mp3` 底床 + `voice.mp3` 念白，字幕绑定 `voice.currentTime`
- Hash 路由 · Svelte transitions · CSS view-style 转场

## 设计方向：頻率 / FREQUENCIES

把"多个剧本"重新编排为**一台调频收音机的夜间波段**。每条 script 落在一个
频率（FM 88.3 是《嗰晚落雨》），光标扫过 dial 时——静电嘶嘶——锁定一条就
听到那条雨景的底床淡入，入场是"推窗进去"的雾气坍缩动画。

- 色板：青磷黑 `#0C1012` / 冷白 `#D7EFE3` / 磷綠 LED `#8FC8A6` / 绯红告警 `#E86B5C`
- 字体：LXGW WenKai TC · Noto Serif TC · Fraunces · JetBrains Mono
- 音：WebAudio 合成的 bandpass 静电噪声，跟随鼠标距离 station 起伏

## 运行

```bash
npm install
npm run dev      # http://localhost:5173
npm run build
```

## 目录

```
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
│   ├── scenes/registry.ts           # 4 个雨景：neon / mono / bay / highway
│   └── scripts/
│       ├── registry.ts              # ScriptDef schema + SCRIPTS[]
│       └── wongkarwai-rain.ts       # 《嗰晚落雨》
├── routes/
│   ├── Catalog.svelte               # 頻率盘首页
│   └── Scene.svelte                 # 播放页
└── components/
    ├── StaticNoise.svelte           # WebAudio 静电
    ├── WaterProgress.svelte         # 右下角水位进度
    ├── HoverExit.svelte             # 右上角 × 
    └── CondensationTitle.svelte     # 左下角起雾 title
```

## 加一条新 script

```ts
// src/lib/scripts/my-script.ts
import type { ScriptDef } from './registry';
export default {
  id: 'my-script',
  title: '...',
  titleEn: '...',
  author: '...',
  lang: '粤语',
  langEn: 'CANTONESE',
  sceneId: 'drizzle-mono',        // 对应 scenes/registry.ts
  freq: '96.5',                    // 在 dial 上的 MHz 位置
  voiceUrl: 'my-voice.mp3',
  totalSec: 120,
  status: 'ready',
  lines: [
    { t: 1.2, text: '第一句。', charMs: 240 },
    // ...
  ],
} satisfies ScriptDef;
```

然后在 `src/lib/scripts/registry.ts` 里 import 并塞进 `SCRIPTS`。

## 加一个新雨景

编辑 `src/lib/scenes/registry.ts`，新增一条 `SceneDef`，调好 `rainParams`：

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

Renderer 通过 `applyPreset()` 热切参数，不重编 shader。

## 接入粤语念白

音频放到 `public/voice.m4a`（或 `.mp3`，修改 `voiceUrl` 即可），程序按
`currentTime` 驱动字幕；无音频就 fallback 到按剧本时序打字 + 只放 rain。

### 一键占位声：macOS `say`

```bash
npm run gen:voice
# 或 node scripts/gen-voice.mjs <script-file> <voice> <rate>
```

这会：

1. 用 macOS 自带的粤语女声 `Sinji`（zh_HK）逐句 TTS
2. `afinfo` 量真实时长 → 自动改写剧本里每句的 `t`
3. `afconvert` 转出 `public/voice.m4a`
4. 更新 `voiceUrl` 与 `totalSec`

机器味明显、还是女声，只是让项目能即刻有声。

### 要真·粤语男声（梁朝伟那种质感）

推荐本地跑：

- **GPT-SoVITS** — 开源 · zero-shot 克隆 · 粤语支持不错
  https://github.com/RVC-Boss/GPT-SoVITS
- **F5-TTS** — 新 · 训练成本低 · 粤语社区 finetune 可用
- **ElevenLabs Instant Voice Clone** — 云 · 30 秒样本 · 粤语自然度中等、韵律好

生成后直接覆盖 `public/voice.m4a`（或换成 `.mp3` 并改 `voiceUrl`），
剧本的 `t` 若与新语音时长不同，再跑一次 `npm run gen:voice` 对齐，
或手动细调。

**版权**：梁朝伟本人声音未授权做公开分发不合适。私用/demo 无妨，
公开发布请标注"AI generated"或换成自录。

## 版权

雨滴 shader 源自 BigWings 的 Heartfelt（CC BY-NC-SA 3.0），出处注释
保留在 `src/lib/engine/shaders/composite.frag.glsl`。
