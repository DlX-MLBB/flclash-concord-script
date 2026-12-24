# flclash-concord-script
FlClash(Concord core) override script, adapted from AIsouler/MyClash mihomoScript.js

## 脚本地址（四选一）

| 版本 | 地址 |
|---|---|
| 手机普通版 | https://raw.githubusercontent.com/DlX-MLBB/flclash-concord-script/main/flclash-mihomoScript.js |
| 手机强力去广告版 | https://raw.githubusercontent.com/DlX-MLBB/flclash-concord-script/main/flclash-mihomoScript-ad.js |
| 电脑普通版 | https://raw.githubusercontent.com/DlX-MLBB/flclash-concord-script/main/flclash-pc-mihomoScript.js |
| 电脑强力去广告版 | https://raw.githubusercontent.com/DlX-MLBB/flclash-concord-script/main/flclash-pc-mihomoScript-ad.js |

## 普通版与强力版的区别

- 唯一区别是强力去广告开关 `adRulesEnable`：普通版为 `false`，强力版（文件名带 `-ad`）
  为 `true`，其余代码逐字一致。
- 强力版额外叠加 AdRules 全量表（Cats-Team/AdRules，约 22.5 万条广告/追踪/恶意/
  HTTPDNS/PCDN 域名）整表 REJECT，国内 App 广告覆盖更全；代价是每次更新多拉
  约 5MB 规则表、占内存，且误杀面大——可能影响 App 统计上报、活动页、登录/支付
  相关子域、视频/投屏。开启后先观察微信/支付宝/视频 App 无异常再常开，
  异常换回普通版 URL 即完全回退。
- 为什么分两个 URL：FlClash 重新拉取脚本时整文件覆盖，本地手改的开关会被
  覆盖回默认值。把脚本 URL 换成 `-ad` 版后，强力去广告是脚本自带默认值，
  之后重新拉取不再被覆盖。

## 切换方法

在 FlClash 里把覆写脚本的 URL 换成对应平台的 `-ad` 版地址，重新拉取脚本、
重启内核即可；换回普通版同理。不要在本地手改 `adRulesEnable`。

四份脚本由 `build/script-source.js` 单源生成，改脚本流程见 [build/README.md](build/README.md)。
