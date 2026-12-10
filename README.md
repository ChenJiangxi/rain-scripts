<div align="center">

<img src="docs/media/window.jpg" alt="雨夜念白播放界面：繁體豎排字幕逐字落在霓虹落雨的玻璃窗上" width="100%">

# 雨夜 · 念白（Rain Scripts）

**一台只在雨夜收听的调频收音机。**<br>
扫过波段，在静电嘶嘶声里锁定一条频率；推窗进去，粤语念白随雨声响起，繁體竖排文字从右到左落在起雾的玻璃上。

[本地运行](#本地运行) &nbsp;·&nbsp; [扩展剧本与配音指南](docs/AUTHORING.md)

<sub>A late-night FM radio collection of rain monologues: WebGL2 rain-glass shader, WebAudio radio static, and right-to-left vertical Traditional Chinese typography.</sub>

</div>

---

## 体验切片

<table>
<tr>
<td width="50%"><img src="docs/media/dial.jpg" alt="频率盘首页：锁定 FM 88.3 嗰晚落雨"><br><b>夜間調頻波段（FM 87.5 – 108.0）</b><br>移动光标在波段间扫频，WebAudio 实时合成带通静电噪声；靠近电台时雨声淡入并锁定剧目。</td>
<td width="50%"><img src="docs/media/window.jpg" alt="落雨玻璃与繁體竖排文字"><br><b>落雨玻璃 · 繁體豎排</b><br>WebGL2 雨滴折射着色器叠加 Canvas 2D 竖排字模，字幕绑定音频时间轴逐字浮现。</td>
</tr>
</table>

## 收录波段与雨景

| 频率 | 剧目 | 语言 | 对应雨景 | 状态 |
| --- | --- | --- | --- | --- |
| FM 88.3 | **嗰晚落雨** (*That Night, It Rained*) | 粤语 · 繁體 | 霓虹暴雨 (`downpour-neon`) | 可播 |
| FM 91.5 | 夏夜驟雨 (*Sudden Summer*) | 普通话 | 夜車雨幕 (`highway-wipers`) | 预留波段 |
| FM 94.7 | 雨の驛 (*Rainy Station*) | 日本語 | 近景簷雨 (`bay-window`) | 预留波段 |
| FM 100.1 | 簷前三寸 (*Three Inches of Eaves*) | 閩南語 | 灰調細雨 (`drizzle-mono`) | 预留波段 |
| FM 104.6 | 東京三點 (*Tokyo 3AM*) | 中英混声 | 近景簷雨 (`bay-window`) | 预留波段 |

内置 4 套可热切换的雨景参数预设（霓虹暴雨 / 灰調細雨 / 近景簷雨 / 夜車雨幕），通过 `applyPreset()` 直接驱动着色器参数，无需重编 shader。

## 技术构成

- **前端**：Vite 5 + Svelte 5 (runes) + TypeScript
- **画面**：WebGL2 单 pass composite shader（源自 BigWings *Heartfelt*）+ Canvas 2D 繁體竖排文字遮罩（`uTextMask`）
- **声音**：双音轨（`rain.mp3` 雨声底床 + `voice.m4a` 念白，无音频时自动回退至剧本时序）+ WebAudio 调频静电噪声

## 本地运行

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # 构建产物在 dist/
```

进入界面后移动鼠标或使用方向键调频，锁定 **FM 88.3《嗰晚落雨》** 后点击或按 `Enter` 入厅，按 `Esc` 返回波段盘。建议佩戴耳机。

新增剧本、新增雨景预设与粤语配音对齐脚本说明见 [`docs/AUTHORING.md`](docs/AUTHORING.md)。

---

<sub>雨滴 shader 改编自 Martijn Steinrucken (BigWings) 的 Heartfelt（CC BY-NC-SA 3.0），出处注释保留于 <code>src/lib/engine/shaders/composite.frag.glsl</code>。</sub>
