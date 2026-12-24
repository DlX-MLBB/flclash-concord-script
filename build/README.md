# 单源生成（build/）

四份脚本由单一源文件 `script-source.js` 生成：手机/电脑 × 普通/强力去广告。
平台差异（文件头、电脑版进程规则、log/NTP/TUN 桌面值、手机版省电值等）用平台
标记段表达；强力版（文件名带 `-ad`）与同平台普通版仅 `adRulesEnable` 一行不同，
由生成器把源文件里唯一一行 `const adRulesEnable = false;` 改写为 `true`。
其余代码四份共有、只维护一份，不许手工维护四份拷贝。

## 文件

- `script-source.js` — 唯一源文件（模板）。**改脚本只改这里**，不要直接改生成产物，
  也不要把模板直接导入 FlClash。
- `build.mjs` — 生成器，只依赖 Node 内置模块。
- 生成产物：四份脚本（本地在 `../files/`，公开仓库在根目录）。

## 平台标记（独占一行）

```
// @platform mobile
...仅手机版保留...
// @endplatform
// @platform pc
...仅电脑版保留...
// @endplatform
// @template
...四份都去掉（模板说明等）...
// @endtemplate
```

标记不允许嵌套；未闭合或多余的结束标记会让生成器报错且不写任何文件。

## 改脚本流程

1. 改 `build/script-source.js`（共有逻辑改标记外；平台专属改对应标记段内）。
2. 生成四份：`node build/build.mjs`
   - 本地 goal 目录布局：产物写到 `../files/`。
   - 公开仓库克隆布局：产物写到仓库根目录 `../`。
   - 源文件里 `adRulesEnable` 必须保持 `false` 且独占一行、仅出现一次，
     否则生成器报错且一份都不写（强力版的 `true` 只能由生成器改写）。
   - 指定目录：`node build/build.mjs --out-dir <目录>`。
3. 校验产物与源文件一致（不写文件）：`node build/build.mjs --check`
4. 语法检查：四份产物逐个 `node --check <文件>`；另 diff 同平台普通/强力版，
   应仅 `adRulesEnable` 一行不同。
   （脚本运行在 FlClash QuickJS，只用 ES 基础语法，不引入 Node 专有 API。）
5. 推公开仓库 `DlX-MLBB/flclash-concord-script`：四份产物 + `README.md` + `build/`
   （源文件、生成器、本说明）一起推，方便追溯；四条 raw 地址：
   - https://raw.githubusercontent.com/DlX-MLBB/flclash-concord-script/main/flclash-mihomoScript.js
   - https://raw.githubusercontent.com/DlX-MLBB/flclash-concord-script/main/flclash-mihomoScript-ad.js
   - https://raw.githubusercontent.com/DlX-MLBB/flclash-concord-script/main/flclash-pc-mihomoScript.js
   - https://raw.githubusercontent.com/DlX-MLBB/flclash-concord-script/main/flclash-pc-mihomoScript-ad.js
   源文件与产物不得包含任何订阅、节点或令牌。
6. 推完验证四条 raw 地址可访问且内容与本地产物一致（哈希对比）。

## 注意

- 用户在 FlClash 里重新按 URL 拉脚本后，本地改过的开关会被覆盖回脚本默认值；
  强力去广告已用 `-ad` 版 URL 解决（开关自带 `true`，重新拉取不再被覆盖），
  不要再让用户本地手改 `adRulesEnable`。其他本地改动仍会被覆盖。
- 同步上游 AIsouler/MyClash 时只改源文件一处，生成后四份同时生效；
  本地加固（加密私有 DNS、allow-lan 关、UDP 兜底等）不要被上游覆盖。
