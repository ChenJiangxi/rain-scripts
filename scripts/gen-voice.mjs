#!/usr/bin/env node
/* =========================================================
   gen-voice.mjs — 用 macOS `say` 把一个 script 的念白生成出来，
   同时自动把每句的 `t` 重新对齐到真实语音时长。

   用法：
     node scripts/gen-voice.mjs [script-file] [voice] [rate]
     默认值：src/lib/scripts/wongkarwai-rain.ts  Sinji  155

   输出：
     public/voice.m4a                        — AAC / m4a，给浏览器播
     src/lib/scripts/<file>.ts               — 原地改写，t/totalSec 对齐

   注意：macOS 自带的 Sinji 是女声 zh_HK，机器感强。这只是占位 /
   demo 声源；真·男声念白请见 README.md 的"接入粤语念白"。
   ========================================================= */
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync, mkdirSync, existsSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const [, , scriptArg, voiceArg, rateArg] = process.argv;
const SCRIPT_PATH = join(ROOT, scriptArg || 'src/lib/scripts/wongkarwai-rain.ts');
const OUT_AUDIO   = join(ROOT, 'public/voice.m4a');
const VOICE       = voiceArg || 'Sinji';
const RATE        = parseInt(rateArg || '155', 10);
const LEAD_IN_MS  = 1200;
const GAP_MS      = 1200;

const src = readFileSync(SCRIPT_PATH, 'utf8');
const re  = /\{\s*t:\s*([\d.]+)\s*,\s*text:\s*['"]([^'"]+)['"]\s*,\s*charMs:\s*(\d+)\s*\}/g;
const orig = [...src.matchAll(re)].map(m => ({ t: +m[1], text: m[2], charMs: +m[3] }));
if (orig.length === 0) {
  console.error('no lines matched in', SCRIPT_PATH);
  process.exit(1);
}
console.log(`parsed ${orig.length} lines from ${SCRIPT_PATH}\n`);

const tmp = '/tmp/rainscripts-voice';
if (existsSync(tmp)) rmSync(tmp, { recursive: true, force: true });
mkdirSync(tmp, { recursive: true });

function afDuration(file) {
  const info = execFileSync('afinfo', [file]).toString();
  const m = info.match(/estimated duration:\s*([\d.]+)/i);
  return m ? parseFloat(m[1]) : 0;
}

const durations = [];
for (let i = 0; i < orig.length; i++) {
  const out = join(tmp, `line_${i}.aiff`);
  execFileSync('say', ['-v', VOICE, '-r', String(RATE), '-o', out, orig[i].text]);
  const dur = afDuration(out);
  durations.push(dur);
  console.log(`  ${i.toString().padStart(2)}  ${dur.toFixed(2)}s  ${orig[i].text}`);
}

const newLines = [];
let cursor = LEAD_IN_MS / 1000;
for (let i = 0; i < orig.length; i++) {
  newLines.push({ t: +cursor.toFixed(2), text: orig[i].text, charMs: orig[i].charMs });
  cursor += durations[i] + GAP_MS / 1000;
}
const totalSec = Math.ceil(cursor + 1.5);

const parts = [`[[slnc ${LEAD_IN_MS}]]`];
orig.forEach((l, i) => {
  parts.push(l.text);
  if (i < orig.length - 1) parts.push(`[[slnc ${GAP_MS}]]`);
});
const fullText = parts.join('');

const combinedAiff = join(tmp, 'combined.aiff');
execFileSync('say', ['-v', VOICE, '-r', String(RATE), '-o', combinedAiff, fullText]);
console.log(`\nconcatenated aiff: ${afDuration(combinedAiff).toFixed(2)}s`);

execFileSync('afconvert', ['-f', 'm4af', '-d', 'aac', combinedAiff, OUT_AUDIO]);
console.log(`wrote ${OUT_AUDIO}`);

const serializedLines =
  '  lines: [\n' +
  newLines.map(l => `    { t: ${l.t.toFixed(2).padStart(5, ' ')}, text: '${l.text}', charMs: ${l.charMs} },`).join('\n') +
  '\n  ],';

let updated = src.replace(/\s*lines:\s*\[[\s\S]*?\],/, '\n' + serializedLines);
updated = updated.replace(/totalSec:\s*\d+,/, `totalSec: ${totalSec},`);
updated = updated.replace(/voiceUrl:\s*['"][^'"]+['"]/, `voiceUrl: 'voice.m4a'`);
writeFileSync(SCRIPT_PATH, updated);
console.log(`rewrote ${SCRIPT_PATH}  (totalSec=${totalSec}, voiceUrl=voice.m4a)`);
