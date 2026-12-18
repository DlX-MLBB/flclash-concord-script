#!/usr/bin/env node
/**
 * 单源生成器：由 script-source.js（同目录）生成手机版与电脑版两份 FlClash 覆写脚本。
 *
 * 用法：
 *   node build/build.mjs              生成两版产物（默认输出目录见下）
 *   node build/build.mjs --check      只校验：生成结果与现有产物逐字一致才退出码 0，不写文件
 *   node build/build.mjs --out-dir X  指定输出目录
 *
 * 默认输出目录：同级存在 files/ 目录时输出到 ../files/（本地 goal 目录布局），
 * 否则输出到 ../（公开仓库克隆布局，两版脚本在仓库根目录）。
 *
 * 模板标记（独占一行）：
 *   // @platform mobile ... // @endplatform   仅手机版保留
 *   // @platform pc     ... // @endplatform   仅电脑版保留
 *   // @template        ... // @endtemplate   两版都去掉（模板说明等）
 * 标记外的内容两版共有。标记不允许嵌套；未闭合/未知平台直接报错，不写任何文件。
 *
 * 改脚本流程见同目录 README.md。生成器只依赖 Node 内置模块。
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const buildDir = dirname(fileURLToPath(import.meta.url));
const sourcePath = join(buildDir, 'script-source.js');

const targets = [
  { platform: 'mobile', fileName: 'flclash-mihomoScript.js' },
  { platform: 'pc', fileName: 'flclash-pc-mihomoScript.js' },
];

const args = process.argv.slice(2);
const checkOnly = args.includes('--check');
const outDirFlagIndex = args.indexOf('--out-dir');
const explicitOutDir = outDirFlagIndex >= 0 ? args[outDirFlagIndex + 1] : null;
if (outDirFlagIndex >= 0 && !explicitOutDir) {
  console.error('--out-dir 缺少目录参数');
  process.exit(2);
}
const parentDir = resolve(buildDir, '..');
const outDir = explicitOutDir
  ? resolve(explicitOutDir)
  : existsSync(join(parentDir, 'files'))
    ? join(parentDir, 'files')
    : parentDir;

const markerPattern = /^\/\/ @(platform (mobile|pc)|endplatform|template|endtemplate)\s*$/;

function generate(sourceText, platform) {
  const lines = sourceText.split('\n');
  const output = [];
  let activeBlock = null; // null | 'mobile' | 'pc' | 'template'
  let blockStartLine = 0;

  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index];
    const match = line.match(markerPattern);
    if (!match) {
      if (activeBlock === null || activeBlock === platform) output.push(line);
      continue;
    }
    const marker = match[1];
    if (marker.startsWith('platform ') || marker === 'template') {
      if (activeBlock !== null) {
        throw new Error(
          `script-source.js:${index + 1} 标记嵌套：${blockStartLine} 行的 @${activeBlock} 块未闭合`,
        );
      }
      activeBlock = marker === 'template' ? 'template' : match[2];
      blockStartLine = index + 1;
    } else {
      const expected = marker === 'endtemplate' ? 'template' : null;
      if (activeBlock === null || (expected !== null && activeBlock !== expected) ||
          (expected === null && activeBlock === 'template')) {
        throw new Error(`script-source.js:${index + 1} 多余的 @${marker}，没有对应的开始标记`);
      }
      activeBlock = null;
    }
  }
  if (activeBlock !== null) {
    throw new Error(`script-source.js:${blockStartLine} @${activeBlock} 块未闭合（缺结束标记）`);
  }
  return output.join('\n');
}

const sourceText = readFileSync(sourcePath, 'utf8');
let failed = false;

for (const { platform, fileName } of targets) {
  const generated = generate(sourceText, platform);
  const outputPath = join(outDir, fileName);
  if (checkOnly) {
    const existing = existsSync(outputPath) ? readFileSync(outputPath, 'utf8') : null;
    if (existing === generated) {
      console.log(`OK ${fileName} 与生成结果逐字一致`);
    } else {
      failed = true;
      console.error(`DIFF ${fileName} 与生成结果不一致（${existing === null ? '文件不存在' : '内容不同'}）`);
    }
  } else {
    writeFileSync(outputPath, generated);
    console.log(`生成 ${outputPath}（${generated.split('\n').length - 1} 行）`);
  }
}

process.exit(failed ? 1 : 0);
