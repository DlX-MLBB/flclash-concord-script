// @template
// ============================================================
// 单源模板：本文件是手机/电脑 × 普通/强力去广告四份脚本的唯一源文件，
// 不要直接导入 FlClash，也不要直接改生成产物。改脚本只改这里，
// 然后跑 node build/build.mjs 一键生成四份。
// 平台差异段用独占一行的标记表达：
//   @platform mobile / @endplatform  仅手机版
//   @platform pc / @endplatform      仅电脑版
//   @template / @endtemplate         四份都去掉（如本段）
// 标记外的代码四份共有。强力版（文件名带 -ad）与同平台普通版仅
// adRulesEnable 一行不同，由生成器改写（见下方开关注释），不要手工维护拷贝。
// 完整流程见同目录 README.md。
// ============================================================
// @endtemplate
/**
// @platform mobile
 * FlClash（Concord 内核）配置覆写脚本（全量版）
// @endplatform
// @platform pc
 * FlClash 电脑版（Windows，Concord 内核）配置覆写脚本（全量版）
// @endplatform
 * 适配版本：FlClash v0.9.6-pre.2（concord-net/FlClash，Concord 内核）
 * 入口：function main(config)，由 FlClash 以 QuickJS 执行，config 为订阅配置的 JSON 对象，须 return 新配置对象
// @platform mobile
 * 原脚本：AIsouler/MyClash Script/mihomoScript.js
 * 源仓库：https://github.com/AIsouler/MyClash
// @endplatform
// @platform pc
 * 原脚本：AIsouler/MyClash Script/mihomoScript.js（源仓库 https://github.com/AIsouler/MyClash）
 * 基础：手机版 flclash-mihomoScript.js（已含：关局域网开放代理；通知节点强词无条件过滤、
 *   重名节点加后缀保留、节点与策略组撞名自动加前缀；全局「自动选择」为 Concord smart 组）。
// @endplatform
 * 适配说明：移除 Concord 不支持/告警的参数（rule-providers 的 path-in-bundle、external-controller、
 *   external-ui、external-ui-url、tun.stack、tun.auto-redirect），tun.congestion-controller 由 bbr3 改为 bbr；
// @platform mobile
 *   移除 Bettbox 图形化开关元数据（Compatible_With_Bettbox，FlClash 不读取）；其余策略组、规则、DNS 不变。
 * 注意：仅适用于覆写机场订阅（读取 config.proxies）；不要覆写手写配置。
 * 配套：FlClash「网络 → 覆写项」的 DNS/TUN 覆写项请留空，避免覆盖本脚本的 DNS/TUN。
 * 本地优化（2026-12-10）：关局域网开放代理；通知节点强词无条件过滤、重名节点加后缀保留、
 *   节点与策略组撞名自动加前缀；全局「自动选择」改 Concord smart 组（地区组仍 url-test）；
 *   省电：log-level=warning、find-process-mode=off、NTP 关闭。
// @endplatform
// @platform pc
 *   移除 Bettbox 图形化开关元数据（Compatible_With_Bettbox，FlClash 不读取）。
 *
 * 与手机版的差异（电脑版专属）：
 *   1. 进程匹配开启：find-process-mode='strict'，并在规则中加入可开关的 PROCESS-NAME
 *      进程直连清单（见下方 processRulesEnable / processDirectNames），国内常用软件默认直连。
 *   2. log-level='info'（方便在连接页看进程名、排查分流）；NTP 校时开启。
 *   3. TUN 按桌面端写：auto-route / strict-route / auto-detect-interface / dns-hijack 全开
 *      （Concord 无 stack 选项、自带用户态协议栈，故不写 tun.stack）。
 *   4. allow-lan 仍为 false、只绑 127.0.0.1（安全默认与手机版一致，共享方法见 main 内注释）。
 * 其余（节点过滤、smart 自动选择、DNS、策略组、规则集、开关默认值）与手机版一致。
// @endplatform
 * 防 DNS 泄漏（2026-12-10）：全部上游加密（删明文 114/国内明文/国外明文 1.1.1.1，抖音域名落 cn 集走加密 chinaDNS）、
 *   IP 规则全加 no-resolve、删 nameserver-policy '*' 误导行；机场加密私有 DNS 只保留给节点域名解析
 *   （proxy-server-nameserver，强制 #DIRECT），明文私有 DNS 丢弃。
 * 紧急修复（2026-12-10）：有加密私有 DNS 时节点域名只用私有 DNS 解析、不混公共 DNS——
 *   节点域名可能是私有域名（split-horizon，只有机场私有 DNS 能解析），Concord 并发查询
 *   取最快应答，公共 DNS 的 NXDOMAIN 会抢答导致节点域名「不存在」、节点连不上。
// @platform pc
 *
 * 注意：仅适用于覆写机场订阅（读取 config.proxies）；不要覆写手写配置。
 * 配套：FlClash「网络 → 覆写项」的 DNS/TUN 覆写项请留空，避免覆盖本脚本的 DNS/TUN；
 *   TUN 开关本身由 FlClash 客户端接管，脚本里的 tun 是配置默认值，以客户端开关为准。
// @endplatform
 * pre.2 适配（2026-12-10）：脚本接口无变化（main(config)/QuickJS 与 pre.1+2 逐字相同）；
 *   pre.2 起客户端默认保留订阅 dns.listen（仅安全模式关闭），本脚本显式写 listen:''
 *   不开本地 DNS 监听、append-system:false 不追加系统 DNS。
 * UDP 兜底（2026-12-14 恢复）：pre.2 适配时误删 MATCH 后的 NETWORK,UDP,REJECT
 *   并误注「不可达、零行为变化」——实际节点不支持 UDP 时内核会跳过规则继续匹配、
 *   甚至越过 MATCH，后面无规则则默认直连（上游 5149edf 说明）；已恢复此条兜底
 *   fail-closed，防 QUIC/STUN 绕过代理泄漏真实 IP。
// @platform pc
 *   另：pre.2 修复系统代理流量进程规则匹配，进程直连清单在系统代理模式下也生效。
// @endplatform
 * 异常节点容错（2026-12-19）：proxies 非数组按空处理，无名/非对象坏节点过滤跳过，
 *   一个坏节点不拖死整份配置；过滤后全空仍报错。两版由 build/script-source.js 单源生成。
 */

// --- 静态配置区域 ---

/**
 * 自定义配置选项
 * true = 启用
 * false = 禁用
 */
const ruleOptionsEnable = {
  // 基础策略组
  手动选择: true, // 是否启用手动选择策略组
  自动选择: true, // 是否启用自动选择策略组

  // 以下为分流策略配置
  FCM: true, // GoogleFCM服务
  YouTube: true, // YouTube视频平台
  Google: true, // Google服务
  AI: true, // 国外AI服务
  GitHub: true, // GitHub代码托管平台
  Microsoft: true, // Microsoft服务
  Apple: true, // Apple服务
  Telegram: true, // Telegram通讯软件
  Steam: true, // Steam游戏平台
  TikTok: true, // TikTok视频平台
  Twitter: true, // Twitter社交平台
  Reddit: true, // Reddit论坛
  Meta: true, // Meta服务
  Line: true, // Line通讯软件
  Netflix: true, // Netflix视频平台
  Emby: true, // Emby媒体服务
  PikPak: true, // PikPak网盘服务
  Spotify: true, // Spotify音乐服务
  Crypto: true, // 加密货币相关服务
  PayPal: true, // PayPal支付服务
  Patreon: true, // Patreon创作者赞助平台
  EHentai: true, // E-Hentai网站
  AdBlock: true, // 广告拦截

  // 地区策略组
  香港: true, // 香港地区策略组
  日本: true, // 日本地区策略组
  美国: true, // 美国地区策略组
  新加坡: true, // 新加坡地区策略组
  台湾: true, // 台湾地区策略组
  韩国: false, // 韩国地区策略组

  // 以下为非分流策略配置
  极简国内外分流模式: false, // 是否启用极简国内外分流模式
  生成地区自动选择组: true, // 是否生成地区自动选择策略组
  生成地区智能选择组: true, // 是否生成地区智能选择（Smart）策略组（同步上游 bfb1913，2026-12-16）
  隐藏地区手动选择组: false, // 是否隐藏地区手动选择策略组
  生成高低倍率组: true, // 是否生成低倍率/高倍率策略组
  生成家宽节点组: true, // 是否生成家宽（住宅/原生 IP）节点策略组
  分流组添加所有节点: false, // 是否为分流策略组添加所有节点
  过滤低倍率节点: false, // 是否过滤低倍率节点
  过滤高倍率节点: false, // 是否过滤高倍率节点
  过滤非地区节点: true, // 是否过滤非地区节点
  屏蔽代理QUIC流量: false, // 是否屏蔽非国内目标的 QUIC 流量
  代理IPV4优先: false, // 是否将订阅节点统一为 IPv4 优先（与“代理IPV6优先”同时开启时不生效）
  代理IPV6优先: false, // 是否将订阅节点统一为 IPv6 优先（与“代理IPV4优先”同时开启时不生效）
  链式代理: false, // 是否启用链式代理（自定义节点作为落地节点，经“链式中转”策略组中转）
};
// @platform pc

/**
 * 进程分流（电脑版专属，Concord 支持 PROCESS-NAME / PROCESS-PATH）
 * 按「哪个程序发的流量」分流，优先级高于域名分流组（见 main 中规则顺序说明）。
 * processRulesEnable=false 可整组关掉进程规则（find-process-mode 仍为 strict，
 * 连接页仍能看到进程名；想彻底关匹配把 main 里的 find-process-mode 改 'off'）。
 *
 * 进程名以 FlClash「连接」页里显示的名字为准（带 .exe 后缀，大小写按显示写）。
 * 增删直连程序：直接改下面数组，一行一个进程名；不想直连的删掉或注释掉即可。
 * 注意：同名进程无法区分（如多个 java.exe），那种情况用 PROCESS-PATH 写完整路径，
 * 放到 processCustomRules 里，例如：
 *   'PROCESS-PATH,C:\\Program Files\\Example\\app.exe,直连',
 * 想让某个程序走代理/指定组，也写进 processCustomRules，例如：
 *   'PROCESS-NAME,chrome.exe,默认代理',
 *   'PROCESS-NAME,Telegram.exe,Telegram',
 * 策略组名必须是脚本实际生成的组（默认代理/直连/各分流组/地区组），写错会导致配置被拒。
 */
const processRulesEnable = true;

// 默认直连的国内常用软件（进程名可能随版本变化，不生效时对照连接页改名）
const processDirectNames = [
  'WeChat.exe', // 微信（旧版）
  'Weixin.exe', // 微信（新版）
  'QQ.exe', // QQ
  'TIM.exe', // TIM
  'WXWork.exe', // 企业微信
  'DingTalk.exe', // 钉钉
  'Feishu.exe', // 飞书
  'Lark.exe', // Lark（飞书海外版，如需走代理删掉这一行）
  'Thunder.exe', // 迅雷
];

// 自定义进程规则（完整规则行，排在直连清单之后；示例见上方注释，默认空）
const processCustomRules = [];

// 组装进程规则：直连清单统一指向「直连」组（该组恒定生成，极简模式下也存在）
const processRules = processRulesEnable
  ? [
      ...processDirectNames.map((name) => `PROCESS-NAME,${name},直连`),
      ...processCustomRules,
    ]
  : [];
// @endplatform

// HTTPDNS 拦截开关：国内 App 常用 HTTPDNS（走 HTTP 接口查域名，如 dns.weixin.qq.com、
// httpdns.alicdn.com）绕过系统 DNS，等于绕过本脚本的 DNS 防泄漏与分流；
// 拦截后 App 回退到系统 DNS。个别国内 App 若因此异常/变慢，把此开关改 false。
const httpDnsBlockEnable = true;
const httpDnsRules = httpDnsBlockEnable ? ['RULE-SET,httpdns,REJECT'] : [];

// 强力去广告开关（普通版默认关、-ad 强力版默认开）：AdRules 全量表
// （Cats-Team/AdRules，约 22.5 万条广告/追踪/恶意/HTTPDNS/PCDN 域名）
// 叠加在现有 category-ads 精选表之上，国内 App 广告覆盖更全；但误杀面大
// ——含百度/淘宝/腾讯系统计与活动子域，整表 REJECT 可能影响 App 统计上报、
// 活动页、登录/支付相关子域、视频/投屏（PCDN 拦截副作用），且每次更新
// 要拉约 5MB 文本集、占内存。开启后先真机观察微信/支付宝/视频 App 无异常
// 再常开；异常换回普通版 URL 即完全回退。
// 关时不生成 provider 与规则，不拉取该表。来源：https://github.com/Cats-Team/AdRules
// 注意：源文件里此开关必须保持 false 且独占一行——生成器据此生成普通版，
// 并把同一行改写为 true 生成 -ad 强力版（flclash-mihomoScript-ad.js /
// flclash-pc-mihomoScript-ad.js）。在 FlClash 里把脚本 URL 换成 -ad 版后，
// 重新拉取脚本不会再把强力去广告覆盖回关；不要在本地手改此值。
const adRulesEnable = false;
const adRulesRules = adRulesEnable ? ['RULE-SET,adrules,REJECT'] : [];

// 腾讯视频表外广告域名（常开，不绑 adRulesEnable）：2026-12-14 实查 AdRules
// 全量表与 bett-rules category-ads 精选表均无以下域名，属社区去开屏清单的
// 广告/推送/上报专属条目，故显式 REJECT。可能影响腾讯视频推送/上报，
// 不伤正文（v.qq.com/video.qq.com/gtimg.cn 正文域名未拦）；
// mmgdt.gtimg.cn 疑似广点通素材，风险中——gtimg.cn 为共享 CDN，只拦此子域。
// 服务端贴片与 IP 直连/HTTPDNS 绕过域名规则的广告，此处拦不住。
const tencentVideoAdRules = [
  'DOMAIN-SUFFIX,qzs.qq.com,REJECT',
  'DOMAIN,info4.video.qq.com,REJECT',
  'DOMAIN,info6.video.qq.com,REJECT',
  'DOMAIN,ios.video.mpush.qq.com,REJECT',
  'DOMAIN-SUFFIX,rqd.qq.com,REJECT',
  'DOMAIN-SUFFIX,mmgdt.gtimg.cn,REJECT',
];

// 腾讯游戏登录白名单直连（常开）：元梦之星等腾讯手游的登录 SDK（MSDK）
// 与 GCloud 远程配置域名，排在 AI/AdBlock（priorityRules）之前直连，
// 防 category-ads 精选表 / AdRules 全量表误杀导致登录/选服失败。
// 只白名单这三个子域，不要白名单整个 qq.com（广点通等广告域名会全放行）。
// 游戏服若纯 IP 直连，域名规则无效，需在访问控制里把游戏排除出 VPN。
const tencentGameDirectRules = [
  'DOMAIN-SUFFIX,ymzx.qq.com,直连',
  'DOMAIN-SUFFIX,msdk.qq.com,直连',
  'DOMAIN-SUFFIX,gcloud.qq.com,直连',
];

// Google 中国域名例外：google 集含 google.cn/googleapis.cn，但 prefixRules 的
// 全量 cn 集（+.cn）排在分流组之前会把它们抢成直连。以下规则插在
// AdBlock 之后、prefixRules 之前，统一走 Google 组。services.googleapis.cn
// 是国内版 Play 服务的 API 域名，必须与下载 CDN 同走代理：若它直连/国内解析，
// 返回的是国内 CDN（xn--ngstr-lra8j.com）地址，该 CDN 拒绝国外 IP，而下载域名
// 又走代理，出口不一致导致 Play 一直「等待中」；hosts 已将其别名到
// services.googleapis.com，别名解析到国外 IP 后再直连同样连不上。故统一代理。
// 顺带补 recaptcha.net 后缀（google 集只有 www.recaptcha.net 精确条目，
// api.recaptcha.net 原落「默认代理」，现统一进 Google 组）。
const googleCnRules = ruleOptionsEnable.Google
  ? [
      'DOMAIN,services.googleapis.cn,Google',
      'DOMAIN-SUFFIX,google.cn,Google',
      'DOMAIN-SUFFIX,googleapis.cn,Google',
      'DOMAIN-SUFFIX,recaptcha.net,Google',
      // Play 下载 CDN 显式写死，不依赖 google 规则集下载/加载状态
      'DOMAIN-SUFFIX,gvt1.com,Google',
      'DOMAIN-SUFFIX,gvt2.com,Google',
      'DOMAIN-SUFFIX,gvt3.com,Google',
      'DOMAIN-SUFFIX,xn--ngstr-lra8j.com,Google',
    ]
  : [];

// AI 补充域名（2026-12-14）：dler-io/Rules 的 AI Suite（人工精选）与 bett-rules
// category-ai-!cn 求差集后，摘入 AI 专属条目，走 AI 组（默认美国）。
// 来源：https://github.com/dler-io/Rules/blob/main/Clash/Provider/AI%20Suite.yaml
// 已剔除共享基础设施（WorkOS/Stripe/Cloudflare 验证、Gemini 共享的 fonts/play/maps
// 等通用 Google 域名、api.github.com、微软共享登录），避免把通用流量抢进 AI 组；
// Copilot/Google AI 的专属主机名保留。ChatGPT Voice 的 IP 为纯 IP 连接（UDP）兜底，
// 带 no-resolve 不为域名触发解析；节点须支持 UDP，否则会被末尾 UDP 兜底拒绝。
const aiExtraRules = ruleOptionsEnable.AI
  ? [
      // Apple Intelligence / Siri ChatGPT
      'DOMAIN,apple-relay.apple.com,AI',
      'DOMAIN,apple-relay.cloudflare.com,AI',
      'DOMAIN,apple-relay.fastly-edge.com,AI',
      'DOMAIN,apple-relay.mask.apple-dns.net,AI',
      'DOMAIN,cp4.cloudflare.com,AI',
      'DOMAIN,gspe1-ssl.ls.apple.com,AI',
      // Augment
      'DOMAIN-SUFFIX,augment.com,AI',
      'DOMAIN-SUFFIX,augmentcode.com,AI',
      // ChatGPT Voice
      'IP-CIDR,102.37.57.54/32,AI,no-resolve',
      'IP-CIDR,13.71.25.29/32,AI,no-resolve',
      'IP-CIDR,135.220.40.201/32,AI,no-resolve',
      'IP-CIDR,172.203.39.49/32,AI,no-resolve',
      'IP-CIDR,172.207.173.200/32,AI,no-resolve',
      'IP-CIDR,172.214.226.198/32,AI,no-resolve',
      'IP-CIDR,191.233.251.27/32,AI,no-resolve',
      'IP-CIDR,20.162.96.163/32,AI,no-resolve',
      'IP-CIDR,20.168.48.117/32,AI,no-resolve',
      'IP-CIDR,20.184.36.134/32,AI,no-resolve',
      'IP-CIDR,20.203.144.245/32,AI,no-resolve',
      'IP-CIDR,20.74.221.21/32,AI,no-resolve',
      'IP-CIDR,4.151.200.38/32,AI,no-resolve',
      'IP-CIDR,4.155.146.196/32,AI,no-resolve',
      'IP-CIDR,4.197.172.116/32,AI,no-resolve',
      'IP-CIDR,4.217.235.100/32,AI,no-resolve',
      'IP-CIDR,4.245.198.13/32,AI,no-resolve',
      'IP-CIDR,40.118.236.137/32,AI,no-resolve',
      'IP-CIDR,51.4.112.173/32,AI,no-resolve',
      'IP-CIDR,52.143.181.161/32,AI,no-resolve',
      'IP-CIDR,68.155.152.41/32,AI,no-resolve',
      'IP-CIDR,72.146.20.246/32,AI,no-resolve',
      'IP-CIDR,74.248.148.7/32,AI,no-resolve',
      // Chorus
      'DOMAIN-SUFFIX,chorus.sh,AI',
      // Cursor
      'DOMAIN,anysphere-binaries.s3.us-east-1.amazonaws.com,AI',
      // Cursor shared sign-in
      'DOMAIN,accounts.spacex.ai,AI',
      // Dify.AI
      'DOMAIN-SUFFIX,udify.app,AI',
      // GitHub Copilot
      'DOMAIN,copilot-reports.github.com,AI',
      'DOMAIN,default.exp-tas.com,AI',
      'DOMAIN,origin-tracker.githubusercontent.com,AI',
      // Google AI Studio
      'DOMAIN,waa-pa.clients6.google.com,AI',
      // Google Antigravity / Gemini Code Assist
      'DOMAIN-SUFFIX,cloudcode-pa.googleapis.com,AI',
      'DOMAIN-SUFFIX,daily-cloudcode-pa.googleapis.com,AI',
      'DOMAIN-SUFFIX,daily-cloudcode-pa.sandbox.googleapis.com,AI',
      // Google Antigravity Enterprise / Gemini Enterprise
      'DOMAIN-SUFFIX,aiplatform.eu.rep.googleapis.com,AI',
      'DOMAIN-SUFFIX,aiplatform.googleapis.com,AI',
      'DOMAIN-SUFFIX,aiplatform.mtls.googleapis.com,AI',
      'DOMAIN-SUFFIX,aiplatform.us.rep.googleapis.com,AI',
      'DOMAIN-SUFFIX,businessaicode.eu.rep.googleapis.com,AI',
      'DOMAIN-SUFFIX,businessaicode.googleapis.com,AI',
      'DOMAIN-SUFFIX,businessaicode.mtls.googleapis.com,AI',
      'DOMAIN-SUFFIX,businessaicode.us.rep.googleapis.com,AI',
      'DOMAIN-SUFFIX,discoveryengine.googleapis.com,AI',
      'DOMAIN-SUFFIX,discoveryengine.mtls.googleapis.com,AI',
      'DOMAIN-SUFFIX,eu-discoveryengine.googleapis.com,AI',
      'DOMAIN-SUFFIX,eu-discoveryengine.mtls.googleapis.com,AI',
      'DOMAIN-SUFFIX,us-discoveryengine.googleapis.com,AI',
      'DOMAIN-SUFFIX,us-discoveryengine.mtls.googleapis.com,AI',
      // Google Gemini Notebook / NotebookLM
      'DOMAIN-SUFFIX,notebooklm.cloud.google.com,AI',
      // Google Generative Language API
      'DOMAIN,generativelanguage.mtls.googleapis.com,AI',
      // Google Jules
      'DOMAIN,jules.googleapis.com,AI',
      // Google Opal
      'DOMAIN,appcatalyst.pa.googleapis.com,AI',
      'DOMAIN-SUFFIX,opal.goog,AI',
      'DOMAIN-SUFFIX,opal.withgoogle.com,AI',
      // JetBrains
      'DOMAIN,api.jetbrains.cloud,AI',
      // JetBrains shared sign-in
      'DOMAIN,account.jetbrains.com,AI',
      'DOMAIN,oauth.account.jetbrains.com,AI',
      // Kiro
      'DOMAIN,q.eu-central-1.amazonaws.com,AI',
      'DOMAIN,q.us-east-1.amazonaws.com,AI',
      // TRAE International
      'DOMAIN-SUFFIX,traeapi.us,AI',
      'DOMAIN,trae-api-sg.mchost.guru,AI',
      'DOMAIN,trae-api-us.mchost.guru,AI',
      // Zed
      'DOMAIN-SUFFIX,zed.dev,AI',
      // xAI / Grok
      'DOMAIN-SUFFIX,grokusercontent.com,AI',
    ]
  : [];

// 定义前置规则
const prefixRules = [
  // 私有网络直连
  'RULE-SET,private,DIRECT',
  'RULE-SET,private_ip,DIRECT,no-resolve',

  // 国内直连
  'RULE-SET,geolocation-cn,直连',
  // 全量 cn 域名集兜底：geolocation-cn 是精选集，不含部分高频国内域名
  // （如大型国内平台的主域名）；cn 集本已用于 DNS policy/fake-ip-filter，
  // 进路由不增加下载。cn_ip 已加 no-resolve 不再为域名触发解析兜底，
  // 缺了这条，未被精选集覆盖的国内域名会落到 MATCH「漏网之鱼」。
  'RULE-SET,cn,直连',
  'RULE-SET,games_cn,直连', // 已包含 steam 下载域名
  'RULE-SET,games_download_cn,直连',
  'RULE-SET,synology,直连',
  'RULE-SET,nvidia_cn,直连',
  'RULE-SET,apple_cn,直连',
  'RULE-SET,microsoft_cn,直连',
];

// 此处添加自定义节点，填入下方[]内（可选，留空则不生成“自建节点”策略组）
// 自定义节点不参与节点过滤与 hosts 改写；与订阅节点（标准化后）重名时自动添加“自建-”前缀
// 示例：
// const customizeProxies = [
//   {
//     name: '自建-日本-01',
//     type: 'vmess',
//     server: '5.6.7.8',
//     port: 443,
//     uuid: 'xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx',
//     alterId: 0,
//     cipher: 'auto',
//     tls: true,
//     servername: 'example.com',
//     network: 'ws',
//     'ws-opts': {
//       path: '/path',
//       headers: { Host: 'example.com' },
//     },
//   },
// ];
const customizeProxies = [];

// 链式代理启用时，自定义节点的 dialer-proxy 引用目标
const dialerProxyName = '链式中转';

// 定义全局排除节点的正则表达式，用于排除非地区节点
const excludeFilter =
  /群|返利|循环|官网|客服|网站|网址|获取|订阅|流量|到期|机场|下次|版本|官址|备用|过期|已用|联系|邮箱|工单|贩卖|通知|倒卖|防止|地址|频道|电报|无法|说明|提示|访问|支持|教程|关注|更新|作者|加入|超时|收藏|优惠|福利|邀请|好友|失联|选择|剩余|公益|发布|DIZTNA|通路|登录|禁止|定时|渠道|牢记|永久|余额|阁下|本站|刷新|导航|建议|重置|以下|过滤|⚠️|@|t\.me\/\+|\bexpire\b|\bhttps?:\/\/|\.com|\btraffic\b/iu;

// 通知节点强词：剩余/到期/流量等是机场信息节点（非真实节点）的标志，
// 即使带地区名（如「香港 剩余流量 100GB」）也无条件过滤，避免进自动选择组被选中。
// 取舍：真实节点名若含「流量」等词（如「香港流量优化」）也会被误杀，属有意从严。
const noticeFilter = /剩余|到期|过期|流量|已用|余额|续费|欠费|\bexpire\b|\btraffic\b/iu;

// 屏蔽代理QUIC流量
const blockForeignQuic = [
  'AND,((NETWORK,UDP),(DST-PORT,443),(NOT,((OR,((RULE-SET,cn),(RULE-SET,cn_ip,no-resolve)))))),REJECT',
];

// 直连节点
const directProxies = [
  {
    name: '🇨🇳 直连 | 双栈',
    type: 'direct',
  },
  {
    name: '🇨🇳 直连 | IPv4优先',
    type: 'direct',
    'ip-version': 'ipv4-prefer',
  },
  {
    name: '🇨🇳 直连 | IPv6优先',
    type: 'direct',
    'ip-version': 'ipv6-prefer',
  },
  {
    name: '🇨🇳 直连 | 仅IPv4',
    type: 'direct',
    'ip-version': 'ipv4',
  },
  {
    name: '🇨🇳 直连 | 仅IPv6',
    type: 'direct',
    'ip-version': 'ipv6',
  },
];

// 图标 URL 公共前缀
const iconBaseUrl = 'https://fastly.jsdelivr.net/gh/AIsouler/MyClash@main/Icons/svg/';

// 规则集 URL 公共前缀
const ruleSetBaseUrl = 'https://fastly.jsdelivr.net/gh/appshubcc/bett-rules@meta/geo/';

// 定义地区策略组
const regionDefinitions = [
  {
    name: '香港',
    flag: '🇭🇰',
    regex: /🇭🇰|香港|(?<![A-Za-z])HKG?(?![A-Za-z])|hong\s*kong/i,
    icon: `${iconBaseUrl}HongKong.svg`,
  },
  {
    name: '日本',
    flag: '🇯🇵',
    regex: /🇯🇵|日本|东京|大阪|京都|(?<![A-Za-z])JPN?(?![A-Za-z])|japan/i,
    icon: `${iconBaseUrl}Japan.svg`,
  },
  {
    name: '美国',
    flag: '🇺🇸',
    regex:
      /🇺🇸|美国|纽约|洛杉矶|旧金山|芝加哥|休斯顿|迈阿密|西雅图|波士顿|华盛顿|拉斯维加斯|圣何塞|(?<![A-Za-z])USA?(?![A-Za-z])|america|united\s*states/i,
    icon: `${iconBaseUrl}America.svg`,
  },
  {
    name: '新加坡',
    flag: '🇸🇬',
    regex: /🇸🇬|新加坡|狮城|(?<![A-Za-z])SGP?(?![A-Za-z])|singapore/i,
    icon: `${iconBaseUrl}Singapore.svg`,
  },
  {
    name: '台湾',
    flag: '🇹🇼',
    regex: /🇹🇼|台湾|台北|高雄|(?<![A-Za-z])TWN?(?![A-Za-z])|taiwan/i,
    icon: `${iconBaseUrl}Taiwan.svg`,
  },
  {
    name: '韩国',
    flag: '🇰🇷',
    regex: /🇰🇷|韩国|南韩|首尔|釜山|(?<![A-Za-z])(?:KR|KOR)(?![A-Za-z])|korea|seoul/i,
    icon: `${iconBaseUrl}Korea.svg`,
  },
];

// 定义倍率策略组
const lowRateRegionName = '低倍率节点';
const highRateRegionName = '高倍率节点';

const rateRegionDefinitions = [
  {
    name: lowRateRegionName,
    regex:
      /^(?!.*(?:剩|期)).*(?:(?<![\d.])0(\.[0-5]|[*×✕✖⨯⨉x倍]))|(?:[*×✕✖⨯⨉x]0)|^(?!.*(?:客户端|软件)).*下载|低倍|免费|(?<![A-Za-z])free(?![A-Za-z])/i,
    icon: `${iconBaseUrl}Available.svg`,
  },
  {
    name: highRateRegionName,
    regex:
      /(?:[*×✕✖⨯⨉x](?:[2-9]\d*|[1-9]\d+)(?:\.\d+)?)|(?:(?<![\d.])(?:[2-9]\d*|[1-9]\d+)(?:\.\d+)?(?:倍|[*×✕✖⨯⨉x]))/i,
    icon: `${iconBaseUrl}Airport.svg`,
  },
];

// 定义家宽（住宅/原生 IP）节点策略组
const homeRegionName = '家宽节点';

const homeRegionDefinitions = [
  {
    name: homeRegionName,
    regex: /家宽|住宅|原生\s*IP|家庭宽带|\bISP\b|\bRES\b|residential/i,
    icon: `${iconBaseUrl}Home.svg`,
  },
];

// 全部策略组定义（地区 + 倍率 + 家宽），统一用于节点匹配与归类
const allRegionDefinitions = [...regionDefinitions, ...rateRegionDefinitions, ...homeRegionDefinitions];

// Rule Providers 通用配置
const ruleProviderCommonDomain = {
  type: 'http',
  format: 'mrs',
  interval: 86400,
  behavior: 'domain',
};
const ruleProviderCommonIpcidr = {
  type: 'http',
  format: 'mrs',
  interval: 86400,
  behavior: 'ipcidr',
};

// 定义基础 Rule Providers
const baseRuleProviders = {
  // --- 直连规则集 ---

  private: {
    ...ruleProviderCommonDomain,
    url: `${ruleSetBaseUrl}geosite/private.mrs`,
    path: './ruleset/private.mrs',
  },
  private_ip: {
    ...ruleProviderCommonIpcidr,
    url: `${ruleSetBaseUrl}geoip/private.mrs`,
    path: './ruleset/private_ip.mrs',
  },
  games_cn: {
    ...ruleProviderCommonDomain,
    url: `${ruleSetBaseUrl}geosite/category-games@cn.mrs`,
    path: './ruleset/category-games@cn.mrs',
  },
  games_download_cn: {
    ...ruleProviderCommonDomain,
    url: `${ruleSetBaseUrl}geosite/category-game-platforms-download@cn.mrs`,
    path: './ruleset/category-game-platforms-download@cn.mrs',
  },
  synology: {
    ...ruleProviderCommonDomain,
    url: `${ruleSetBaseUrl}geosite/synology.mrs`,
    path: './ruleset/synology.mrs',
  },
  nvidia_cn: {
    ...ruleProviderCommonDomain,
    url: `${ruleSetBaseUrl}geosite/nvidia@cn.mrs`,
    path: './ruleset/nvidia@cn.mrs',
  },
  apple_cn: {
    ...ruleProviderCommonDomain,
    url: `${ruleSetBaseUrl}geosite/apple@cn.mrs`,
    path: './ruleset/apple@cn.mrs',
  },
  microsoft_cn: {
    ...ruleProviderCommonDomain,
    url: `${ruleSetBaseUrl}geosite/microsoft@cn.mrs`,
    path: './ruleset/microsoft@cn.mrs',
  },
  'geolocation-cn': {
    ...ruleProviderCommonDomain,
    url: `${ruleSetBaseUrl}geosite/geolocation-cn.mrs`,
    path: './ruleset/geolocation-cn.mrs',
  },
  cn_ip: {
    ...ruleProviderCommonIpcidr,
    url: `${ruleSetBaseUrl}geoip/cn.mrs`,
    path: './ruleset/cn_ip.mrs',
  },

  // --- 代理规则集 ---

  'geolocation-!cn': {
    ...ruleProviderCommonDomain,
    url: `${ruleSetBaseUrl}geosite/geolocation-!cn.mrs`,
    path: './ruleset/geolocation-!cn.mrs',
  },

  // --- 其他规则集 ---

  fakeip_filter: {
    ...ruleProviderCommonDomain,
    url: `${ruleSetBaseUrl}geosite/fakeip-filter.mrs`,
    path: './ruleset/fakeip-filter.mrs',
  },
  // 系统联网检测域名：只进 fake-ip-filter（见 DNS 段），让探活拿到真实 IP，
  // 不参与路由分流；connectivitycheck.gstatic.com 等被 fake-ip 劫持时
  // 系统会误判无网/需登录，可能连带 Play 等网络校验异常。
  'connectivity-check': {
    ...ruleProviderCommonDomain,
    url: `${ruleSetBaseUrl}geosite/connectivity-check.mrs`,
    path: './ruleset/connectivity-check.mrs',
  },
  // HTTPDNS 域名（拦截用，开关见 httpDnsBlockEnable）
  httpdns: {
    ...ruleProviderCommonDomain,
    url: `${ruleSetBaseUrl}geosite/httpdns.mrs`,
    path: './ruleset/httpdns.mrs',
  },
  // AdRules 强力去广告全量表（开关见 adRulesEnable，默认关时不生成、不拉取）
  ...(adRulesEnable
    ? {
        adrules: {
          type: 'http',
          behavior: 'domain',
          format: 'text',
          url: 'https://adrules.top/adrules_domainset.txt',
          path: './ruleset/adrules.txt',
          interval: 86400,
        },
      }
    : {}),
  cn: {
    ...ruleProviderCommonDomain,
    url: `${ruleSetBaseUrl}geosite/cn.mrs`,
    path: './ruleset/cn.mrs',
  },
};

// 策略组公共配置
const groupBaseOption = {
  timeout: 5000,
  url: 'https://captive.apple.com',
  'max-failed-times': 3,
  'empty-fallback': 'REJECT',
};

// select策略组通用配置
const selectBaseOption = {
  ...groupBaseOption,
  type: 'select',
};

// url-test策略组通用配置
const urlTestBaseOption = {
  ...groupBaseOption,
  type: 'url-test',
  interval: 600,
  lazy: true,
  tolerance: 50,
  'exclude-type': 'direct',
  icon: `${iconBaseUrl}Auto.svg`,
  hidden: true,
};

// smart策略组通用配置（Concord 独有，全局「自动选择」与各地区「-智能选择」组共用；地区「-自动选择」组仍用 url-test）
// 字段依据 Concord 源码 crates/config/src/group.rs：通用字段 url/interval/timeout/
// max-failed-times/empty-fallback/lazy/exclude-type/hidden/icon 对所有组类型都读，
// smart 另读 tolerance 与 policy-priority；uselightgbm/collectdata/sample-rate/
// prefer-asn 会被忽略并告警，故不写。smart 按探测延迟+真实失败评分选点，
// 节点级失败时在同一连接内自动换成员重拨（最多再试 2 个），补 Concord 无拨号重试的短板。
const smartBaseOption = {
  ...groupBaseOption,
  type: 'smart',
  interval: 600,
  lazy: true,
  tolerance: 50,
  'exclude-type': 'direct',
  icon: `${iconBaseUrl}Auto.svg`,
  hidden: true,
};

// 定义基础策略组
const baseGroups = [
  {
    name: '手动选择',
    baseOption: selectBaseOption,
    includeAll: true,
    icon: `${iconBaseUrl}Static.svg`,
  },
  {
    name: '自动选择',
    baseOption: smartBaseOption,
    includeAll: true,
    icon: `${iconBaseUrl}Auto.svg`,
  },
];

// 地区策略组开关项（并入 serviceConfigs 统一开关）
const regionServiceConfigs = regionDefinitions.map((region) => ({
  name: region.name,
  icon: region.icon,
  isRegionGroup: true,
}));

// 定义分流策略组配置
const serviceConfigs = [
  ...baseGroups,
  {
    name: 'FCM',
    baseOption: selectBaseOption,
    direct: true,
    // 默认走代理：FCM 长连接（mtalk.google.com:5228-5230）直连在国内常被干扰/延迟，
    // 推送不及时；组内仍保留「直连」可选。注意 profile store-selected 可能记住旧选择，
    // 升级后需在 FCM 组手动确认一次选的是「默认代理」。
    defaultSelected: '默认代理',
    providers: {
      googlefcm: {
        ...ruleProviderCommonDomain,
        url: `${ruleSetBaseUrl}geosite/googlefcm.mrs`,
        path: './ruleset/googlefcm.mrs',
      },
    },
    icon: `${iconBaseUrl}Fcm.svg`,
    rules: ['RULE-SET,googlefcm,FCM'],
  },
  {
    name: 'YouTube',
    baseOption: selectBaseOption,
    providers: {
      youtube: {
        ...ruleProviderCommonDomain,
        url: `${ruleSetBaseUrl}geosite/youtube.mrs`,
        path: './ruleset/youtube.mrs',
      },
    },
    icon: `${iconBaseUrl}YouTube.svg`,
    rules: ['RULE-SET,youtube,YouTube'],
  },
  {
    name: 'Google',
    baseOption: selectBaseOption,
    providers: {
      google: {
        ...ruleProviderCommonDomain,
        url: `${ruleSetBaseUrl}geosite/google.mrs`,
        path: './ruleset/google.mrs',
      },
      google_ip: {
        ...ruleProviderCommonIpcidr,
        url: `${ruleSetBaseUrl}geoip/google.mrs`,
        path: './ruleset/google_ip.mrs',
      },
    },
    icon: `${iconBaseUrl}Google.svg`,
    rules: ['RULE-SET,google,Google'],
    ipRules: ['RULE-SET,google_ip,Google,no-resolve'],
  },
  {
    name: 'AI',
    baseOption: selectBaseOption,
    // priority：AI 规则排到分流组最前。Gemini/NotebookLM/AI Studio 等 Google AI
    // 域名同时在 google 集里，若先命中 Google 组会跟随默认代理（可能落香港等
    // Gemini 不可用地区）；先命中 AI 组（默认美国）保证可用性。
    priority: true,
    defaultSelected: '美国',
    providers: {
      ai: {
        ...ruleProviderCommonDomain,
        url: `${ruleSetBaseUrl}geosite/category-ai-!cn.mrs`,
        path: './ruleset/ai.mrs',
      },
    },
    icon: `${iconBaseUrl}OpenAI.svg`,
    rules: [
      'RULE-SET,ai,AI',
      ...aiExtraRules,
      'DOMAIN,cdn.usefathom.com,AI',
      'DOMAIN-SUFFIX,intercom.io,AI',
      'DOMAIN-SUFFIX,intercomcdn.com,AI',
    ],
  },
  {
    name: 'GitHub',
    baseOption: selectBaseOption,
    providers: {
      github: {
        ...ruleProviderCommonDomain,
        url: `${ruleSetBaseUrl}geosite/github.mrs`,
        path: './ruleset/github.mrs',
      },
    },
    icon: `${iconBaseUrl}GitHub.svg`,
    rules: ['RULE-SET,github,GitHub'],
  },
  {
    name: 'Microsoft',
    baseOption: selectBaseOption,
    direct: true,
    providers: {
      microsoft: {
        ...ruleProviderCommonDomain,
        url: `${ruleSetBaseUrl}geosite/microsoft.mrs`,
        path: './ruleset/microsoft.mrs',
      },
      microsoft_ip: {
        ...ruleProviderCommonIpcidr,
        url: `${ruleSetBaseUrl}geoip/microsoft.mrs`,
        path: './ruleset/microsoft_ip.mrs',
      },
    },
    icon: `${iconBaseUrl}Microsoft.svg`,
    rules: ['RULE-SET,microsoft,Microsoft'],
    ipRules: ['RULE-SET,microsoft_ip,Microsoft,no-resolve'],
  },
  {
    name: 'Apple',
    baseOption: selectBaseOption,
    direct: true,
    providers: {
      apple: {
        ...ruleProviderCommonDomain,
        url: `${ruleSetBaseUrl}geosite/apple.mrs`,
        path: './ruleset/apple.mrs',
      },
      apple_ip: {
        ...ruleProviderCommonIpcidr,
        url: `${ruleSetBaseUrl}geoip/apple.mrs`,
        path: './ruleset/apple_ip.mrs',
      },
    },
    icon: `${iconBaseUrl}Apple.svg`,
    rules: ['RULE-SET,apple,Apple'],
    ipRules: ['RULE-SET,apple_ip,Apple,no-resolve'],
  },
  {
    name: 'Telegram',
    baseOption: selectBaseOption,
    providers: {
      telegram: {
        ...ruleProviderCommonDomain,
        url: `${ruleSetBaseUrl}geosite/telegram.mrs`,
        path: './ruleset/telegram.mrs',
      },
      telegram_ip: {
        ...ruleProviderCommonIpcidr,
        url: `${ruleSetBaseUrl}geoip/telegram.mrs`,
        path: './ruleset/telegram_ip.mrs',
      },
    },
    icon: `${iconBaseUrl}Telegram.svg`,
    rules: ['RULE-SET,telegram,Telegram'],
    ipRules: ['RULE-SET,telegram_ip,Telegram,no-resolve'],
  },
  {
    name: 'Steam',
    baseOption: selectBaseOption,
    direct: true,
    providers: {
      steam: {
        ...ruleProviderCommonDomain,
        url: `${ruleSetBaseUrl}geosite/steam.mrs`,
        path: './ruleset/steam.mrs',
      },
      steam_ip: {
        ...ruleProviderCommonIpcidr,
        url: `${ruleSetBaseUrl}geoip/steam.mrs`,
        path: './ruleset/steam_ip.mrs',
      },
    },
    icon: `${iconBaseUrl}Steam.svg`,
    rules: ['RULE-SET,steam,Steam'],
    ipRules: ['RULE-SET,steam_ip,Steam,no-resolve'],
  },
  {
    name: 'TikTok',
    baseOption: selectBaseOption,
    defaultSelected: '日本',
    providers: {
      tiktok: {
        ...ruleProviderCommonDomain,
        url: `${ruleSetBaseUrl}geosite/tiktok.mrs`,
        path: './ruleset/tiktok.mrs',
      },
      tiktok_ip: {
        ...ruleProviderCommonIpcidr,
        url: `${ruleSetBaseUrl}geoip/tiktok.mrs`,
        path: './ruleset/tiktok_ip.mrs',
      },
    },
    icon: `${iconBaseUrl}TikTok.svg`,
    rules: ['RULE-SET,tiktok,TikTok'],
    ipRules: ['RULE-SET,tiktok_ip,TikTok,no-resolve'],
  },
  {
    name: 'Twitter',
    baseOption: selectBaseOption,
    providers: {
      twitter: {
        ...ruleProviderCommonDomain,
        url: `${ruleSetBaseUrl}geosite/twitter.mrs`,
        path: './ruleset/twitter.mrs',
      },
      twitter_ip: {
        ...ruleProviderCommonIpcidr,
        url: `${ruleSetBaseUrl}geoip/twitter.mrs`,
        path: './ruleset/twitter_ip.mrs',
      },
    },
    icon: `${iconBaseUrl}Twitter.svg`,
    rules: ['RULE-SET,twitter,Twitter'],
    ipRules: ['RULE-SET,twitter_ip,Twitter,no-resolve'],
  },
  {
    name: 'Reddit',
    baseOption: selectBaseOption,
    providers: {
      reddit: {
        ...ruleProviderCommonDomain,
        url: `${ruleSetBaseUrl}geosite/reddit.mrs`,
        path: './ruleset/reddit.mrs',
      },
    },
    icon: `${iconBaseUrl}Reddit.svg`,
    rules: ['RULE-SET,reddit,Reddit'],
  },
  {
    name: 'Meta',
    baseOption: selectBaseOption,
    providers: {
      meta: {
        ...ruleProviderCommonDomain,
        url: `${ruleSetBaseUrl}geosite/meta.mrs`,
        path: './ruleset/meta.mrs',
      },
      facebook_ip: {
        ...ruleProviderCommonIpcidr,
        url: `${ruleSetBaseUrl}geoip/facebook.mrs`,
        path: './ruleset/facebook_ip.mrs',
      },
    },
    icon: `${iconBaseUrl}Meta.svg`,
    rules: ['RULE-SET,meta,Meta'],
    ipRules: ['RULE-SET,facebook_ip,Meta,no-resolve'],
  },
  {
    name: 'Line',
    baseOption: selectBaseOption,
    providers: {
      line: {
        ...ruleProviderCommonDomain,
        url: `${ruleSetBaseUrl}geosite/line.mrs`,
        path: './ruleset/line.mrs',
      },
    },
    icon: `${iconBaseUrl}Line.svg`,
    rules: ['RULE-SET,line,Line'],
  },
  {
    name: 'Netflix',
    baseOption: selectBaseOption,
    providers: {
      netflix: {
        ...ruleProviderCommonDomain,
        url: `${ruleSetBaseUrl}geosite/netflix.mrs`,
        path: './ruleset/netflix.mrs',
      },
      netflix_ip: {
        ...ruleProviderCommonIpcidr,
        url: `${ruleSetBaseUrl}geoip/netflix.mrs`,
        path: './ruleset/netflix_ip.mrs',
      },
    },
    icon: `${iconBaseUrl}Netflix.svg`,
    rules: ['RULE-SET,netflix,Netflix'],
    ipRules: ['RULE-SET,netflix_ip,Netflix,no-resolve'],
  },
  {
    name: 'Emby',
    baseOption: selectBaseOption,
    direct: true,
    providers: {
      emby: {
        ...ruleProviderCommonDomain,
        url: `${ruleSetBaseUrl}geosite/category-emby.mrs`,
        path: './ruleset/emby.mrs',
      },
    },
    icon: `${iconBaseUrl}Emby.svg`,
    rules: ['RULE-SET,emby,Emby'],
  },
  {
    name: 'PikPak',
    baseOption: selectBaseOption,
    direct: true,
    providers: {
      pikpak: {
        ...ruleProviderCommonDomain,
        url: `${ruleSetBaseUrl}geosite/pikpak.mrs`,
        path: './ruleset/pikpak.mrs',
      },
    },
    icon: `${iconBaseUrl}PikPak.svg`,
    rules: ['RULE-SET,pikpak,PikPak'],
  },
  {
    name: 'Spotify',
    baseOption: selectBaseOption,
    direct: true,
    providers: {
      spotify: {
        ...ruleProviderCommonDomain,
        url: `${ruleSetBaseUrl}geosite/spotify.mrs`,
        path: './ruleset/spotify.mrs',
      },
      spotify_ip: {
        ...ruleProviderCommonIpcidr,
        url: `${ruleSetBaseUrl}geoip/spotify.mrs`,
        path: './ruleset/spotify_ip.mrs',
      },
    },
    icon: `${iconBaseUrl}Spotify.svg`,
    rules: ['RULE-SET,spotify,Spotify'],
    ipRules: ['RULE-SET,spotify_ip,Spotify,no-resolve'],
  },
  {
    name: 'Crypto',
    baseOption: selectBaseOption,
    defaultSelected: '日本',
    providers: {
      cryptocurrency: {
        ...ruleProviderCommonDomain,
        url: `${ruleSetBaseUrl}geosite/category-cryptocurrency.mrs`,
        path: './ruleset/cryptocurrency.mrs',
      },
    },
    icon: `${iconBaseUrl}Bitcoin.svg`,
    rules: ['RULE-SET,cryptocurrency,Crypto'],
  },
  {
    name: 'PayPal',
    baseOption: selectBaseOption,
    defaultSelected: '美国',
    providers: {
      paypal: {
        ...ruleProviderCommonDomain,
        url: `${ruleSetBaseUrl}geosite/paypal.mrs`,
        path: './ruleset/paypal.mrs',
      },
    },
    icon: `${iconBaseUrl}PayPal.svg`,
    rules: ['RULE-SET,paypal,PayPal'],
  },
  {
    name: 'Patreon',
    baseOption: selectBaseOption,
    defaultSelected: '香港',
    providers: {
      patreon: {
        ...ruleProviderCommonDomain,
        url: `${ruleSetBaseUrl}geosite/patreon.mrs`,
        path: './ruleset/patreon.mrs',
      },
    },
    icon: `${iconBaseUrl}Patreon.svg`,
    rules: ['RULE-SET,patreon,Patreon'],
  },
  {
    name: 'EHentai',
    baseOption: selectBaseOption,
    direct: true,
    defaultSelected: '美国',
    providers: {
      ehentai: {
        ...ruleProviderCommonDomain,
        url: `${ruleSetBaseUrl}geosite/ehentai.mrs`,
        path: './ruleset/ehentai.mrs',
      },
    },
    icon: `${iconBaseUrl}EHentai.svg`,
    rules: ['RULE-SET,ehentai,EHentai'],
  },
  {
    name: 'AdBlock',
    baseOption: selectBaseOption,
    reject: true,
    priority: true,
    providers: {
      'category-ads': {
        ...ruleProviderCommonDomain,
        url: `${ruleSetBaseUrl}geosite/category-ads.mrs`,
        path: './ruleset/category-ads.mrs',
      },
    },
    icon: `${iconBaseUrl}AdBlock.svg`,
    rules: ['RULE-SET,category-ads,AdBlock'],
  },
  ...regionServiceConfigs,
];

// ---节点过滤、重命名及验证---

/**
 * 保留名集合：脚本生成的全部策略组名 + 直连节点名 + 内置出站名。
 * 订阅节点与之同名会造成内核命名空间冲突，过滤时自动加「节点·」前缀避开。
 */
const reservedNames = new Set([
  'GLOBAL',
  'DIRECT',
  'REJECT',
  'REJECT-DROP',
  'PASS',
  '默认代理',
  '漏网之鱼',
  '直连',
  '其他节点',
  '其他节点-自动选择',
  '其他节点-智能选择',
  '自建节点',
  '链式落地',
  dialerProxyName,
  ...directProxies.map((proxy) => proxy.name),
  ...baseGroups.map((group) => group.name),
  ...serviceConfigs.map((svc) => svc.name),
  ...allRegionDefinitions.flatMap((region) => [
    region.name,
    `${region.name}-自动选择`,
    `${region.name}-智能选择`,
  ]),
]);

/**
 * 零宽/不可见字符：部分机场会在节点名中逐字符插入这类字符（如 H\u200BK），会打断地区、倍率等正则匹配。
 *
 * 刻意排除三类「有语义」的字符，避免误伤：
 * - U+200C / U+200D（ZWNJ / ZWJ）：参与连字与 emoji 组合，删掉会改变字形；
 * - U+FE00–U+FE0F 及 U+E0100–U+E01EF（变体选择符）：控制 emoji 呈现方式。
 * 其余零宽/不可见字符不含任何语义，只用于干扰匹配，可安全忽略。
 */
const invisibleCharsRegex = /[\u00AD\u180E\u200B\u200E\u200F\u202A-\u202E\u2060-\u206F\uFEFF\u115F\u1160\u3164\uFFA0]/g;

/**
 * 取节点名「可用于匹配」的形式：剥离零宽/不可见字符
 */
function toMatchableName(name) {
  return typeof name === 'string' ? name.replace(invisibleCharsRegex, '') : name;
}

/**
 * 节点匹配缓存，避免重复执行正则
 */
const regionMatchCache = new Map();
function getMatchedRegions(proxyName) {
  if (regionMatchCache.has(proxyName)) {
    return regionMatchCache.get(proxyName);
  }

  const matchableName = toMatchableName(proxyName);
  const regions = allRegionDefinitions.filter((region) => region.regex.test(matchableName));
  regionMatchCache.set(proxyName, regions);

  return regions;
}

/**
 * 标准化节点名称：补全地区国旗、折叠多余空格，并预缓存匹配结果
 */
const flagRegex = /[\u{1F1E6}-\u{1F1FF}]{2}/u;
function normalizeProxyName(proxy) {
  const originalName = proxy.name;

  const flag = originalName.match(flagRegex)?.[0];

  const nameWithoutFlag = (flag ? originalName.replace(flag, '') : originalName).replace(/\s+/g, ' ').trim();

  const matchedRegions = getMatchedRegions(originalName);

  const regionFlag = flag || matchedRegions.find((region) => region.flag)?.flag;

  const normalizedName = regionFlag ? `${regionFlag} ${nameWithoutFlag}` : nameWithoutFlag;

  if (normalizedName !== originalName) {
    regionMatchCache.set(normalizedName, matchedRegions);
  }

  return normalizedName === originalName ? proxy : { ...proxy, name: normalizedName };
}

/**
 * 修复 dialer-proxy 引用：目标被重命名则更新，被移除或不存在则删除引用
 */
function fixDialerProxy(proxy, renameMap, normalizedProxyNames) {
  const target = proxy['dialer-proxy'];
  if (!target) return proxy;

  if (renameMap.has(target)) {
    return { ...proxy, 'dialer-proxy': renameMap.get(target) };
  }

  if (normalizedProxyNames.has(target)) {
    return proxy;
  }

  const copy = { ...proxy };
  delete copy['dialer-proxy'];
  return copy;
}

/**
 * 读取代理 IP 版本偏好：仅其中一个开关开启时返回对应偏好，
 * 同时开启或同时关闭时返回 null（不应用任何偏好，节点保持原样）
 */
function getIpVersionPreference() {
  const ipv4PreferEnabled = ruleOptionsEnable.代理IPV4优先;
  const ipv6PreferEnabled = ruleOptionsEnable.代理IPV6优先;

  if (ipv4PreferEnabled && !ipv6PreferEnabled) return 'ipv4-prefer';
  if (ipv6PreferEnabled && !ipv4PreferEnabled) return 'ipv6-prefer';
  return null;
}

/**
 * 过滤并标准化节点：剔除内置/信息节点、按配置过滤、去重、修复 dialer-proxy 引用，空列表时抛错
 */
function filterAndNormalizeProxies(config) {
  regionMatchCache.clear();

  const filterLowRateProxiesEnabled = ruleOptionsEnable.过滤低倍率节点;
  const filterHighRateProxiesEnabled = ruleOptionsEnable.过滤高倍率节点;
  const filterNonRegionProxiesEnabled = ruleOptionsEnable.过滤非地区节点;

  const lowRateRegex = filterLowRateProxiesEnabled
    ? rateRegionDefinitions.find((r) => r.name === lowRateRegionName)?.regex
    : null;
  const highRateRegex = filterHighRateProxiesEnabled
    ? rateRegionDefinitions.find((r) => r.name === highRateRegionName)?.regex
    : null;

  // 异常节点容错：proxies 非数组按空处理；无名/非对象节点直接过滤，
  // 一个坏节点不拖死整份配置；过滤后全空仍走下方空列表报错。
  const originalProxies = (Array.isArray(config.proxies) ? config.proxies : []).filter(
    (proxy) =>
      proxy !== null &&
      typeof proxy === 'object' &&
      typeof proxy.name === 'string' &&
      proxy.name.trim() !== '',
  );

  const filteredRawProxies = originalProxies.filter((proxy) => {
    const type = String(proxy.type ?? '').toLowerCase();
    if (type === 'direct' || type === 'reject' || type === 'rematch' || type === 'tailscale' || type === 'dns')
      return false;

    const matchableName = toMatchableName(proxy.name);

    // 通知节点强词无条件过滤，不因带地区名而豁免
    if (noticeFilter.test(matchableName)) return false;

    if (lowRateRegex?.test(matchableName) || highRateRegex?.test(matchableName)) return false;

    if (!filterNonRegionProxiesEnabled) return true;

    const isRegionProxy = getMatchedRegions(proxy.name).some((region) => regionDefinitions.includes(region));

    return isRegionProxy || !excludeFilter.test(matchableName);
  });

  const renameMap = new Map();
  const normalizedProxies = [];
  const uniqueNames = new Set();
  const exactDuplicates = new Set();

  for (const rawProxy of filteredRawProxies) {
    const normalized = normalizeProxyName(rawProxy);

    // 完全相同的重复节点（标准化名 + server + port 都相同）才去重；
    // 同名但不同 server/port 是不同线路，保留并加 -2/-3 后缀。
    const exactKey = `${normalized.name}\u0000${normalized.server ?? ''}\u0000${normalized.port ?? ''}`;
    if (exactDuplicates.has(exactKey)) continue;
    exactDuplicates.add(exactKey);

    // 与策略组/直连节点/内置出站撞名时加前缀；仍重名则加数字后缀
    let finalName = reservedNames.has(normalized.name) ? `节点·${normalized.name}` : normalized.name;
    if (uniqueNames.has(finalName)) {
      let suffix = 2;
      while (uniqueNames.has(`${finalName}-${suffix}`) || reservedNames.has(`${finalName}-${suffix}`)) {
        suffix += 1;
      }
      finalName = `${finalName}-${suffix}`;
    }
    uniqueNames.add(finalName);

    if (finalName !== rawProxy.name && !renameMap.has(rawProxy.name)) {
      renameMap.set(rawProxy.name, finalName);
    }
    normalizedProxies.push(finalName === normalized.name ? normalized : { ...normalized, name: finalName });
  }

  const normalizedProxyNames = new Set(normalizedProxies.map((p) => p.name));

  const filteredProxies = normalizedProxies.map((proxy) => fixDialerProxy(proxy, renameMap, normalizedProxyNames));

  if (!filteredProxies.length) {
    throw new Error('配置文件中未找到任何代理节点，请使用机场提供的配置文件进行覆写');
  }

  const ipVersionPreference = getIpVersionPreference();
  if (ipVersionPreference) {
    return filteredProxies.map((proxy) =>
      proxy['ip-version'] === ipVersionPreference ? proxy : { ...proxy, 'ip-version': ipVersionPreference },
    );
  }

  return filteredProxies;
}

// ---构建地区组和倍率组---

/**
 * 构建地区策略组，可附带自动选择组与智能选择（Smart）组
 * 同步上游 AIsouler/MyClash：c1f7bb8/bfb1913（2026-12-16）各地区/倍率/家宽/其他组
 * 新增隐藏「地区-智能选择」smart 组，参数与全局「自动选择」一致（smartBaseOption），
 * 图标用上游 Smart.svg；613ff80（2026-12-18）地区组顺序改为
 * [智能选择, 自动选择, 节点...]，新装/重置默认走智能选择，智能开关关时自动选择优先。
 * 开关「生成地区智能选择组」默认开。
 */
function createRegionGroup(name, icon, proxies) {
  const generateRegionAutoSelectEnabled = ruleOptionsEnable.生成地区自动选择组;
  const generateRegionSmartEnabled = ruleOptionsEnable.生成地区智能选择组;
  const hideManualSelectGroupEnabled = ruleOptionsEnable.隐藏地区手动选择组;

  const urlTestName = `${name}-自动选择`;
  const smartName = `${name}-智能选择`;
  const nestedProxies = [];
  const nestedGroups = [];

  if (generateRegionSmartEnabled) {
    nestedProxies.push(smartName);
    nestedGroups.push({
      ...smartBaseOption,
      name: smartName,
      icon: `${iconBaseUrl}Smart.svg`,
      proxies,
    });
  }

  if (generateRegionAutoSelectEnabled) {
    nestedProxies.push(urlTestName);
    nestedGroups.push({
      ...urlTestBaseOption,
      name: urlTestName,
      proxies,
    });
  }

  return [
    {
      ...selectBaseOption,
      name,
      icon,
      proxies: [...nestedProxies, ...proxies],
      hidden: hideManualSelectGroupEnabled,
    },
    ...nestedGroups,
  ];
}

/**
 * 将节点按地区/倍率归类，构建地区策略组、倍率策略组与“其他节点”组
 */
function buildRegionGroups(filteredProxies, customProxies) {
  const generateRateGroupEnabled = ruleOptionsEnable.生成高低倍率组;
  const generateHomeGroupEnabled = ruleOptionsEnable.生成家宽节点组;

  const isRegionGroupEnabled = (region) => ruleOptionsEnable[region.name] !== false;

  const regionGroups = Object.fromEntries(allRegionDefinitions.map(({ name }) => [name, []]));
  const otherProxies = [];

  for (const proxy of [...filteredProxies, ...customProxies]) {
    const matchedRegions = getMatchedRegions(proxy.name);
    const isRegionProxy = matchedRegions.some(
      (region) => regionDefinitions.includes(region) && isRegionGroupEnabled(region),
    );

    for (const region of matchedRegions) {
      regionGroups[region.name].push(proxy.name);
    }

    if (!isRegionProxy) {
      otherProxies.push(proxy.name);
    }
  }

  const generatedRegionGroups = allRegionDefinitions
    .filter(
      (r) =>
        regionGroups[r.name].length > 0 &&
        isRegionGroupEnabled(r) &&
        (generateRateGroupEnabled || !rateRegionDefinitions.includes(r)) &&
        (generateHomeGroupEnabled || !homeRegionDefinitions.includes(r)),
    )
    .flatMap((r) => createRegionGroup(r.name, r.icon, regionGroups[r.name]));

  if (otherProxies.length > 0) {
    generatedRegionGroups.push(...createRegionGroup('其他节点', `${iconBaseUrl}WorldMap.svg`, otherProxies));
  }

  return generatedRegionGroups;
}

// ---构建自定义节点组---

/**
 * 处理自定义节点：标准化名称、与订阅节点重名时添加“自建-”前缀、内部去重，
 * 并构建“自建节点”策略组。
 * 自定义节点不参与订阅节点过滤，也不参与 hosts 改写及 DNS 域名处理。
 */
function buildCustomizeGroups(filteredProxies, customizeList = customizeProxies) {
  const chainEnabled = ruleOptionsEnable.链式代理;

  if (!customizeList.length) {
    if (chainEnabled) {
      throw new Error('启用失败，请在脚本中添加自定义节点后尝试');
    }
    return { customProxies: [], customProxyNames: [], customGroup: null };
  }

  const usedNames = new Set(filteredProxies.map((p) => p.name));
  const customPrefix = '自建-';
  const customProxies = [];

  for (const proxy of customizeList) {
    const normalized = normalizeProxyName(proxy);
    let name = normalized.name;
    while (usedNames.has(name) || reservedNames.has(name)) {
      name = normalizeProxyName({ name: `${customPrefix}${name}` }).name.replace(`${customPrefix} `, customPrefix);
    }
    usedNames.add(name);

    let customProxy = name === normalized.name ? normalized : { ...normalized, name };
    if (chainEnabled && customProxy['dialer-proxy'] !== dialerProxyName) {
      customProxy = { ...customProxy, 'dialer-proxy': dialerProxyName };
    }
    customProxies.push(customProxy);
  }

  const customProxyNames = customProxies.map((p) => p.name);

  const customGroup = {
    ...selectBaseOption,
    name: chainEnabled ? '链式落地' : '自建节点',
    proxies: customProxyNames,
    icon: `${iconBaseUrl}Server.svg`,
  };

  return {
    customProxies,
    customProxyNames,
    customGroup,
  };
}

// ---构建基础策略组和分流策略组---

/**
 * 构建基础/分流策略组/部分节点组、GLOBAL 组与规则集，并汇总分流规则
 */
function buildFunctionalGroups(filteredProxies, generatedRegionGroups, customizeInfo) {
  const minimalModeEnabled = ruleOptionsEnable.极简国内外分流模式;
  const addAllNodesToServiceGroupsEnabled = ruleOptionsEnable.分流组添加所有节点;
  const chainEnabled = ruleOptionsEnable.链式代理;
  const hideManualSelectGroupEnabled = ruleOptionsEnable.隐藏地区手动选择组;

  const functionalGroups = [];
  const functionalRules = [];
  const functionalIpRules = [];
  const priorityRules = [];
  const finalRuleProviders = { ...baseRuleProviders };

  const serviceGroupConfigs = serviceConfigs.filter((svc) => !svc.isRegionGroup);
  const { customProxyNames = [], customGroup = null } = customizeInfo || {};
  const filteredProxyNames = filteredProxies.map((p) => p.name);
  const allProxiesNames = [...filteredProxyNames, ...customProxyNames];
  const groupNamesOfSelect = generatedRegionGroups.filter((g) => g.type === 'select').map((g) => g.name);
  const baseGroupNames = baseGroups.filter((g) => ruleOptionsEnable[g.name]).map((g) => g.name);
  const customGroupNames = customGroup ? [customGroup.name] : [];

  const chainGroup =
    chainEnabled && customGroup
      ? {
          ...selectBaseOption,
          name: dialerProxyName,
          proxies: filteredProxyNames,
          icon: `${iconBaseUrl}Bypass.svg`,
        }
      : null;

  if (minimalModeEnabled) {
    const autoSelectGroupEnabled = ruleOptionsEnable.自动选择;

    const finalRuleProviders = { ...baseRuleProviders };

    const defaultGroup = {
      ...selectBaseOption,
      name: '默认代理',
      proxies: [...allProxiesNames, ...(autoSelectGroupEnabled ? ['自动选择'] : [])],
      icon: `${iconBaseUrl}Proxy.svg`,
    };

    const autoSelectGroup = {
      ...smartBaseOption,
      name: '自动选择',
      proxies: allProxiesNames,
      hidden: true,
    };

    const directGroup = {
      ...selectBaseOption,
      name: '直连',
      proxies: [...directProxies.map((p) => p.name)],
      icon: `${iconBaseUrl}China.svg`,
      hidden: true,
    };

    const globalGroup = {
      ...selectBaseOption,
      name: 'GLOBAL',
      proxies: [
        '默认代理',
        ...customGroupNames,
        ...(chainGroup ? [chainGroup.name] : []),
        ...(autoSelectGroupEnabled ? [autoSelectGroup.name] : []),
        '直连',
      ],
      icon: `${iconBaseUrl}Global.svg`,
    };

    return {
      globalGroup,
      functionalGroups: [defaultGroup, ...(autoSelectGroupEnabled ? [autoSelectGroup] : [])],
      functionalRules: [],
      functionalIpRules: [],
      priorityRules: [],
      finalRuleProviders,
      chainGroup,
      directGroup,
    };
  }

  functionalGroups.push({
    ...selectBaseOption,
    name: '默认代理',
    proxies: [...groupNamesOfSelect, ...baseGroupNames, ...customGroupNames],
    icon: `${iconBaseUrl}Proxy.svg`,
  });

  for (const svc of serviceGroupConfigs) {
    if (!ruleOptionsEnable[svc.name]) continue;

    (svc.priority ? priorityRules : functionalRules).push(...(svc.rules || []));
    functionalIpRules.push(...(svc.ipRules || []));
    Object.assign(finalRuleProviders, svc.providers || {});

    const groupProxies = svc.includeAll
      ? [...allProxiesNames]
      : svc.reject
        ? ['REJECT', 'REJECT-DROP', 'PASS']
        : [
            '默认代理',
            ...customGroupNames,
            ...baseGroupNames,
            ...groupNamesOfSelect,
            ...(addAllNodesToServiceGroupsEnabled ? allProxiesNames : []),
            ...(svc.direct ? ['直连'] : []),
          ];

    const selected = groupProxies.includes(svc.defaultSelected) ? svc.defaultSelected : undefined;

    functionalGroups.push({
      ...svc.baseOption,
      name: svc.name,
      ...(svc.icon && { icon: svc.icon }),
      proxies: groupProxies,
      ...(selected !== undefined && { 'default-selected': selected }),
    });
  }

  functionalGroups.push({
    ...selectBaseOption,
    name: '漏网之鱼',
    proxies: ['默认代理', '直连', ...groupNamesOfSelect],
    icon: `${iconBaseUrl}Stack.svg`,
  });

  const directGroup = {
    ...selectBaseOption,
    name: '直连',
    proxies: [...directProxies.map((p) => p.name)],
    icon: `${iconBaseUrl}China.svg`,
    hidden: hideManualSelectGroupEnabled,
  };

  const globalGroup = {
    ...selectBaseOption,
    name: 'GLOBAL',
    proxies: [
      ...functionalGroups.map((g) => g.name),
      ...customGroupNames,
      ...(chainGroup ? [chainGroup.name] : []),
      directGroup.name,
      ...generatedRegionGroups.map((g) => g.name),
    ],
    icon: `${iconBaseUrl}Global.svg`,
  };

  return {
    globalGroup,
    functionalGroups,
    functionalRules,
    functionalIpRules,
    priorityRules,
    finalRuleProviders,
    chainGroup,
    directGroup,
  };
}

// ---dns和hosts相关处理---

// 常见的公共 DNS，用于过滤订阅中的公共 DNS
const commonDnsList = [
  // ==================== 国内 ====================

  // 阿里 AliDNS（阿里云）
  '223.5.5.5',
  '223.6.6.6',
  '2400:3200::1',
  '2400:3200:baba::1',
  'alidns',

  // 腾讯 DNSPod（腾讯云）
  '119.29.29.29',
  '119.28.28.28',
  '182.254.116.116',
  '182.254.118.118',
  '1.12.12.12',
  '120.53.53.53',
  '2402:4e00::',
  '2402:4e00:1::',
  'doh.pub',
  'dot.pub',
  'dns.pub',
  'dnspod',

  // 114DNS（南京信风）
  '114.114.114.114',
  '114.114.115.115',
  '114.114.114.119',
  '114.114.115.119',
  '114.114.114.110',
  '114.114.115.110',

  // 百度 BaiduDNS
  '180.76.76.76',
  '2400:da00::6666',
  'dns.baidu',

  // CNNIC SDNS（中国互联网络信息中心）
  '1.2.4.8',
  '210.2.4.8',
  '2001:dc7:1000::1',
  'cnnic',

  // 360 安全 DNS
  '101.226.4.6',
  '218.30.118.6',
  '123.125.81.6',
  '140.207.198.6',
  '2400:8800:1::6',
  '2400:8800:2::6',
  'doh.360',
  'dot.360',
  'dns.360',

  // 火山引擎（字节跳动）
  '180.184.1.1',
  '180.184.2.2',

  // OneDNS（微步在线，拦截版/纯净版/家庭版）
  '117.50.11.11',
  '117.50.22.22',
  '52.80.66.66',
  '117.50.10.10',
  '52.80.52.52',
  '117.50.60.30',
  '52.80.60.30',
  '2400:7fc0:849e:200::4',
  '2404:c2c0:85d8:901::4',
  '2400:7fc0:849e:200::8',
  '2404:c2c0:85d8:901::8',
  'onedns.net',

  // 清华大学 TUNA
  '101.6.6.6',
  '2001:da8::666',

  // 下一代互联网国家工程中心（IPv6 公共 DNS）
  '240c::6666',
  '240c::6644',

  // 中国科学技术大学（教育网防污染）
  '202.141.162.123',
  '202.141.178.13',

  // Quad101（TWNIC，中国台湾）
  '101.101.101.101',
  '101.102.103.104',
  '2001:de4::101',
  '2001:de4::102',
  'quad101',
  'twnic',

  // ==================== 国外 ====================

  // Cloudflare
  '1.1.1.1',
  '1.0.0.1',
  '1.1.1.2',
  '1.0.0.2',
  '1.1.1.3',
  '1.0.0.3',
  '2606:4700:4700::1111',
  '2606:4700:4700::1001',
  '2606:4700:4700::1112',
  '2606:4700:4700::1002',
  '2606:4700:4700::1113',
  '2606:4700:4700::1003',
  'dns.cloudflare',
  'cloudflare-dns',
  'one.one.one.one',

  // Google Public DNS
  '8.8.8.8',
  '8.8.4.4',
  '2001:4860:4860::8888',
  '2001:4860:4860::8844',
  '2001:4860:4860::6464',
  '2001:4860:4860::64',
  'dns.google',

  // Quad9（推荐 Secure / Secured / Unsecured / ECS）
  '9.9.9.9',
  '9.9.9.10',
  '9.9.9.11',
  '149.112.112.9',
  '149.112.112.10',
  '149.112.112.11',
  '149.112.112.112',
  '2620:fe::fe',
  '2620:fe::9',
  '2620:fe::10',
  '2620:fe::11',
  'quad9',

  // Cisco OpenDNS（含 FamilyShield/DoH）
  '208.67.222.222',
  '208.67.220.220',
  '208.67.222.123',
  '208.67.220.123',
  '146.112.41.2',
  '146.112.41.3',
  '146.112.41.4',
  '146.112.41.5',
  '2620:119:35::35',
  '2620:119:53::53',
  '2620:119:35::123',
  '2620:119:53::123',
  '2620:119:fc::2',
  '2620:119:fc::3',
  '2620:119:fc::4',
  '2620:119:fc::5',
  '2620:0:ccc::2',
  '2620:0:ccd::2',
  'opendns',

  // AdGuard DNS（含家庭版/无过滤版）
  '94.140.14.14',
  '94.140.15.15',
  '94.140.14.15',
  '94.140.15.16',
  '94.140.14.140',
  '94.140.14.141',
  '2a10:50c0::ad1:ff',
  '2a10:50c0::ad2:ff',
  '2a10:50c0::bad1:ff',
  '2a10:50c0::bad2:ff',
  '2a10:50c0::1:ff',
  '2a10:50c0::2:ff',
  'adguard',

  // Control D（免费解析 0-5 档 + DoH/DoT 引导端点）
  '76.76.2.0',
  '76.76.2.1',
  '76.76.2.2',
  '76.76.2.3',
  '76.76.2.4',
  '76.76.2.5',
  '76.76.2.11',
  '76.76.10.0',
  '76.76.10.1',
  '76.76.10.2',
  '76.76.10.3',
  '76.76.10.4',
  '76.76.10.5',
  '76.76.10.11',
  '76.76.19.19',
  '76.223.122.150',
  '2606:1a40::',
  '2606:1a40::1',
  '2606:1a40::2',
  '2606:1a40::3',
  '2606:1a40::4',
  '2606:1a40::5',
  '2606:1a40::11',
  '2606:1a40:1::',
  '2606:1a40:1::1',
  '2606:1a40:1::2',
  '2606:1a40:1::3',
  '2606:1a40:1::4',
  '2606:1a40:1::5',
  '2606:1a40:1::11',
  'controld',

  // CleanBrowsing（安全/家庭/成人版 IPv6）
  '185.228.168.9',
  '185.228.169.9',
  '185.228.168.10',
  '185.228.169.11',
  '185.228.168.168',
  '185.228.169.168',
  '2a0d:2a00:1::',
  '2a0d:2a00:1::1',
  '2a0d:2a00:1::2',
  '2a0d:2a00:2::',
  '2a0d:2a00:2::1',
  '2a0d:2a00:2::2',
  'cleanbrowsing',

  // Yandex DNS（Basic/Safe/Family）
  '77.88.8.8',
  '77.88.8.1',
  '77.88.8.88',
  '77.88.8.2',
  '77.88.8.7',
  '77.88.8.3',
  '2a02:6b8::feed:0ff',
  '2a02:6b8:0:1::feed:0ff',
  '2a02:6b8::feed:bad',
  '2a02:6b8:0:1::feed:bad',
  '2a02:6b8::feed:a11',
  '2a02:6b8:0:1::feed:a11',
  'yandex',

  // Neustar UltraDNS
  '156.154.70.1',
  '156.154.71.1',
  '156.154.70.2',
  '156.154.71.2',
  '2610:a1:1018::1',
  '2610:a1:1019::1',

  // Mullvad DNS（无过滤/广告/base/extended/family/all，公共服务已于 2026-11 关停，保留历史条目）
  '194.242.2.2',
  '194.242.2.3',
  '194.242.2.4',
  '194.242.2.5',
  '194.242.2.6',
  '194.242.2.9',
  '2a07:e340::2',
  '2a07:e340::3',
  '2a07:e340::4',
  '2a07:e340::5',
  '2a07:e340::6',
  '2a07:e340::9',
  'mullvad',

  // Hurricane Electric
  '74.82.42.42',
  '2001:470:20::2',
  'ordns.he.net',

  // DNS.SB
  '185.222.222.222',
  '45.11.45.11',
  '2a09::',
  '2a11::',
  'dns.sb',
  'doh.sb',

  // Level3 / Lumen
  '4.2.2.1',
  '4.2.2.2',
  '4.2.2.3',
  '4.2.2.4',
  '4.2.2.5',
  '4.2.2.6',

  // Comodo Secure DNS
  '8.26.56.26',
  '8.20.247.20',
  'comodo',

  // Neustar UltraDNS（原 Verisign Public DNS，2020-12 转让至 Neustar）
  '64.6.64.6',
  '64.6.65.6',

  // Oracle OCI Recursive DNS（原 Dyn）
  '216.146.35.35',
  '216.146.36.36',

  // NextDNS
  'nextdns',

  // Apple
  'dns.apple',
];

// 国内外 DNS 定义（防泄漏：全部加密，不留明文 UDP）
// Concord 对列表内所有服务器并发查询、取最快应答，混一条明文就等于每次查询必明文发一份，
// 故删掉原明文 114.114.114.114 与国内明文 223.5.5.5/119.29.29.29、国外明文 1.1.1.1。
// 恢复方法（不建议）：把对应明文条目加回下面数组即可。
// chinaDNS/direct：国内域名与直连连接改走加密 DoH/DoT 直连，防运营商窥探与污染；
// 阿里/腾讯仍能看到查询内容，这是国内分流调度准确性的必要取舍。
const chinaDNS = ['https://doh.pub/dns-query#DIRECT', 'tls://223.5.5.5#DIRECT'];
const foreignDNS = ['https://1.1.1.1/dns-query#默认代理', 'https://dns.google/dns-query#默认代理'];
// default-nameserver 负责解析 DoH 服务器域名等冷启动查询：只留 IP 型加密条目，
// 不依赖域名解析即可用（tls://223.5.5.5 为 IP 型 DoT，https://1.12.12.12 为 doh.pub 的 IP 型 DoH）。
const defaultDNS = ['tls://223.5.5.5#DIRECT', 'https://1.12.12.12/dns-query#DIRECT'];
// 节点域名解析：加密直连（节点未连通前无法经代理查询）；doh.pub 的 IP 已在 hosts 预置。
const proxyServerDNS = ['tls://223.5.5.5#DIRECT', 'https://doh.pub/dns-query#DIRECT'];

/**
 * 构建分流组域名规则集的 DNS 策略（同步上游 b4311ed）：将 foreignDNS 的
 * #默认代理 后缀替换为对应分流组，以 rule-set:<规则集名> 为键写入
 * nameserver-policy，使 DNS 出口与流量出口一致、CDN 按地区调度更准；
 * 仅包含已启用的分流组，极简模式、含直连节点的组（direct，如 FCM/Microsoft）
 * 与拒绝类组（AdBlock）不写入。本地适配：foreignDNS 保持加密 DoH，
 * 不照抄上游明文 1.1.1.1。
 */
function buildRuleSetDnsPolicy() {
  if (ruleOptionsEnable.极简国内外分流模式) return {};

  const foreignDnsWithoutSuffix = foreignDNS.map((dns) => dns.split('#')[0]);
  const ruleSetDnsPolicy = {};

  for (const svc of serviceConfigs) {
    if (svc.reject || svc.direct || !ruleOptionsEnable[svc.name] || !svc.providers) continue;

    const groupDns = foreignDnsWithoutSuffix.map((dns) => `${dns}#${svc.name}`);
    for (const [providerName, provider] of Object.entries(svc.providers)) {
      if (provider.behavior === 'domain') ruleSetDnsPolicy[`rule-set:${providerName}`] = groupDns;
    }
  }

  return ruleSetDnsPolicy;
}

/**
 * hosts 匹配优先级：精确 > +. > . > *（同级按出现顺序）
 */
function hostSpecificity(pattern) {
  if (pattern.startsWith('+.')) return 2;
  if (pattern.startsWith('.')) return 1;
  if (pattern.includes('*')) return 0;
  return 3;
}

/**
 * 判断域名规则（精确/通配）是否匹配节点域名集合，忽略大小写
 */
function matchDomainPattern(pattern, domains) {
  pattern = pattern.toLowerCase();

  // 精确匹配
  if (!pattern.includes('*') && !pattern.startsWith('+.') && !pattern.startsWith('.')) {
    return typeof domains === 'string'
      ? domains.toLowerCase() === pattern
      : [...domains].some((d) => d.toLowerCase() === pattern);
  }

  const domainList = typeof domains === 'string' ? [domains.toLowerCase()] : [...domains].map((d) => d.toLowerCase());

  // +.example.com
  if (pattern.startsWith('+.')) {
    const suffix = pattern.slice(2);
    return domainList.some((domain) => domain === suffix || domain.endsWith(`.${suffix}`));
  }

  // .example.com
  if (pattern.startsWith('.')) {
    const suffix = pattern.slice(1);
    return domainList.some((domain) => domain !== suffix && domain.endsWith(`.${suffix}`));
  }

  // *.example.com、example.*.com 等
  const patternParts = pattern.split('.');
  return domainList.some((domain) => {
    const domainParts = domain.split('.');
    return (
      patternParts.length === domainParts.length &&
      patternParts.every((part, index) => part === '*' || part === domainParts[index])
    );
  });
}

/**
 * 预编译节点域名集合，返回「规则模式 → 是否命中」的匹配函数。
 * 精确 / `+.` / `.` 三类模式查预建集合；通配模式按「段数 + 通配位之后的固定后缀」分组后逐段比对，
 * 避免每个模式都遍历一遍整个域名集合（节点多时由 O(模式 × 域名) 降为近似 O(模式)）
 */
function createDomainMatcher(domains) {
  const exact = new Set();
  const suffixes = new Set();
  const properSuffixes = new Set();
  const splitDomains = [];

  for (const raw of domains) {
    const domain = raw.toLowerCase();
    if (exact.has(domain)) continue;
    exact.add(domain);
    const parts = domain.split('.');
    splitDomains.push(parts);
    suffixes.add(domain);
    for (let i = 1; i < parts.length; i++) {
      const suffix = parts.slice(i).join('.');
      suffixes.add(suffix);
      properSuffixes.add(suffix);
    }
  }

  let wildcardIndex = null;
  const candidatesOf = (key) => {
    if (!wildcardIndex) {
      wildcardIndex = new Map();
      for (const parts of splitDomains) {
        for (let i = 0; i <= parts.length; i++) {
          const indexKey = `${parts.length}:${parts.slice(i).join('.')}`;
          const list = wildcardIndex.get(indexKey);
          if (list) list.push(parts);
          else wildcardIndex.set(indexKey, [parts]);
        }
      }
    }
    return wildcardIndex.get(key) || [];
  };

  return (rawPattern) => {
    const pattern = String(rawPattern).toLowerCase();
    if (pattern.startsWith('+.')) return suffixes.has(pattern.slice(2));
    if (pattern.startsWith('.')) return properSuffixes.has(pattern.slice(1));
    if (!pattern.includes('*')) return exact.has(pattern);

    const patternParts = pattern.split('.');
    const key = `${patternParts.length}:${patternParts.slice(patternParts.lastIndexOf('*') + 1).join('.')}`;
    return candidatesOf(key).some((parts) =>
      patternParts.every((part, index) => part === '*' || part === parts[index]),
    );
  };
}

/**
 * 预编译 hosts 条目，返回「域名 → 命中条目」的查找函数。
 * 精确 / `+.` / `.` 三类按模式建索引，通配模式保底逐个比对；
 * 同类型命中时取 hosts 中靠前者，与「按优先级排序后线性查找」的结果保持一致。
 * 入参需已按 hostSpecificity 降序排列（同一键只保留最先出现的一条）
 */
function createHostFinder(hostEntries) {
  const exact = new Map();
  const plus = new Map();
  const dot = new Map();
  const wildcards = [];

  hostEntries.forEach((entry, index) => {
    const pattern = entry[0].toLowerCase();
    const level = hostSpecificity(pattern);
    if (level === 0) {
      wildcards.push(entry);
      return;
    }
    const [map, key] =
      level === 3 ? [exact, pattern] : level === 2 ? [plus, pattern.slice(2)] : [dot, pattern.slice(1)];
    if (!map.has(key)) map.set(key, { entry, index });
  });

  const firstOf = (map, keys) => {
    let found = null;
    for (const key of keys) {
      const item = map.get(key);
      if (item && (!found || item.index < found.index)) found = item;
    }
    return found?.entry;
  };

  return (domain) => {
    const exactEntry = exact.get(domain)?.entry;
    if (exactEntry) return exactEntry;

    const parts = domain.split('.');
    const suffixes = parts.map((_, i) => parts.slice(i).join('.'));
    return (
      firstOf(plus, suffixes) ??
      firstOf(dot, suffixes.slice(1)) ??
      wildcards.find(([pattern]) => matchDomainPattern(pattern, domain))
    );
  };
}

/**
 * 根据订阅 hosts 映射改写节点 server，改写后无需再复制 hosts 进新配置。
 * 支持链式映射（如 a: b、b: c 时节点 a 改写为 c）；
 * 回环映射（a: b、b: a）由内核校验拒绝，此处仅以已访问集合防御性终止
 */
function applyHostsToProxies(proxies, hosts) {
  if (!hosts || typeof hosts !== 'object') return proxies;

  const hostEntries = Object.entries(hosts)
    .filter(
      ([, value]) => (typeof value === 'string' && value.length > 0) || (Array.isArray(value) && value.length > 0),
    )
    .sort((a, b) => hostSpecificity(b[0]) - hostSpecificity(a[0]));

  if (hostEntries.length === 0) return proxies;

  const targetOf = (value) => {
    if (Array.isArray(value)) value = value.find((v) => typeof v === 'string' && v.length > 0);
    return typeof value === 'string' && value.length > 0 ? value : null;
  };

  const findHost = createHostFinder(hostEntries);
  const resolveCache = new Map();
  const resolve = (server) => {
    const cached = resolveCache.get(server);
    if (cached !== undefined) return cached;

    const seen = new Set();
    let current = server.toLowerCase();
    let result = server;
    while (!seen.has(current)) {
      seen.add(current);
      const entry = findHost(current);
      const target = entry && targetOf(entry[1]);
      if (!target) break;
      result = target;
      current = target.toLowerCase();
    }
    resolveCache.set(server, result);
    return result;
  };

  return proxies.map((proxy) => {
    if (typeof proxy.server !== 'string') return proxy;
    const server = resolve(proxy.server);
    if (server === proxy.server) return proxy;

    return { ...proxy, server };
  });
}

/**
 * 判断 DNS 是否为加密通道（DoH https:// 或 DoT tls://，忽略 # 后缀与大小写）；
 * scheme 后必须有非空 host，https://#DIRECT 之类空前缀条目不算（同步上游 3559d6a）
 */
function isEncryptedDns(dns) {
  return /^\s*(https|tls):\/\/[^\s#/?]+/i.test(String(dns ?? ''));
}

/**
 * 把加密 DNS 规范为直连：节点域名解析必须直连（节点未连通前经代理查询是鸡生蛋），
 * 故无论原后缀是 #DIRECT 还是指向代理组，一律改 #DIRECT。
 */
function toDirectEncryptedDns(dns) {
  const str = String(dns).trim();
  const hashIndex = str.indexOf('#');
  const prefix = (hashIndex === -1 ? str : str.slice(0, hashIndex)).trim();
  return prefix + '#DIRECT';
}

/**
 * 判断节点 server 是否为 IP 地址（IPv4 / IPv6），用于从节点域名集合中排除 IP 类型的 server。
 * 严格校验（同步上游 3559d6a）：IPv4 每段 0-255 且不允许前导零；
 * IPv6 支持压缩写法、方括号、zone id 与内嵌 IPv4。
 */
function isIpAddress(server) {
  if (typeof server !== 'string') return false;
  const value = server.trim();
  if (value.length === 0) return false;

  const isIPv4 = (str) => {
    const octets = str.split('.');
    return octets.length === 4 && octets.every((octet) => /^(?:0|[1-9]\d{0,2})$/.test(octet) && Number(octet) <= 255);
  };

  if (isIPv4(value)) return true;

  let candidate = value;
  if (candidate.startsWith('[') && candidate.endsWith(']')) {
    candidate = candidate.slice(1, -1);
  }
  const zoneIndex = candidate.indexOf('%');
  if (zoneIndex !== -1) {
    const zone = candidate.slice(zoneIndex + 1);
    if (zone.length === 0 || /[\s%]/.test(zone)) return false;
    candidate = candidate.slice(0, zoneIndex);
  }
  if (!candidate.includes(':')) return false;

  const sections = candidate.split('::');
  if (sections.length > 2) return false;

  const countGroups = (section, allowIPv4Tail) => {
    if (section.length === 0) return 0;

    const tokens = section.split(':');
    let groups = 0;

    for (let i = 0; i < tokens.length; i++) {
      const token = tokens[i];
      if (i === tokens.length - 1 && allowIPv4Tail && token.includes('.')) {
        if (!isIPv4(token)) return null;
        groups += 2;
      } else if (/^[0-9a-fA-F]{1,4}$/.test(token)) {
        groups += 1;
      } else {
        return null;
      }
    }

    return groups;
  };

  if (sections.length === 2) {
    const headGroups = countGroups(sections[0], false);
    const tailGroups = countGroups(sections[1], true);
    return headGroups !== null && tailGroups !== null && headGroups + tailGroups <= 7;
  }

  return countGroups(candidate, true) === 8;
}

/**
 * 简化节点域名策略：将相同 DNS 的节点域名按后缀归类，至少三段的域名可合并为 . 后缀形式
 */
function simplifyDomainPolicy(policy) {
  const groups = new Map();

  for (const [domain, dns] of Object.entries(policy)) {
    const dnsKey = JSON.stringify(Array.isArray(dns) ? [...dns].sort() : dns);

    if (domain.startsWith('+.') || domain.startsWith('.') || domain.includes('*')) {
      groups.set(`keep:${domain}`, [{ domain, dns, dnsKey }]);
      continue;
    }

    const parts = domain.split('.');

    if (parts.length < 3) {
      groups.set(`keep:${domain}`, [{ domain, dns, dnsKey }]);
      continue;
    }

    const suffix = parts.slice(-2).join('.');

    if (!groups.has(suffix)) {
      groups.set(suffix, []);
    }

    groups.get(suffix).push({ domain, dns, dnsKey });
  }

  const result = {};

  for (const [suffix, domains] of groups) {
    const firstDnsKey = domains[0].dnsKey;
    const sameDns = domains.every(({ dnsKey }) => dnsKey === firstDnsKey);

    if (domains.length >= 2 && sameDns) {
      result[`.${suffix}`] = domains[0].dns;
    } else {
      for (const { domain, dns } of domains) {
        result[domain] = dns;
      }
    }
  }

  return result;
}

/**
 * IPv6 地址归一化：展开压缩写法、统一小写，便于等价比较（如 2A09:: 与 2a09:0:0:0:0:0:0:0）；
 * 非 IPv6 或非法写法原样返回
 */
function canonicalIp(ip) {
  if (typeof ip !== 'string' || !ip.includes(':')) return ip;

  const halves = ip.trim().toLowerCase().split('::');
  if (halves.length > 2) return ip;

  const head = halves[0] ? halves[0].split(':') : [];
  const tail = halves.length === 2 && halves[1] ? halves[1].split(':') : [];
  const fill = 8 - head.length - tail.length;
  if (halves.length === 2 ? fill < 1 : fill !== 0) return ip;

  const groups = [...head, ...Array(halves.length === 2 ? fill : 0).fill('0'), ...tail];
  if (!groups.every((group) => /^[0-9a-f]{1,4}$/.test(group))) return ip;

  const parts = groups.map((group) => parseInt(group, 16).toString(16));
  let bestStart = -1;
  let bestLength = 1;
  for (let i = 0; i < 8;) {
    if (parts[i] !== '0') {
      i++;
      continue;
    }
    let end = i;
    while (end < 8 && parts[end] === '0') end++;
    if (end - i > bestLength) {
      bestStart = i;
      bestLength = end - i;
    }
    i = end;
  }

  if (bestStart < 0) return parts.join(':');
  return `${parts.slice(0, bestStart).join(':')}::${parts.slice(bestStart + bestLength).join(':')}`;
}

// 公共 DNS 名单拆成「IP 集合 + 域名关键字」：IP 精确比对（IPv6 归一化后），域名只匹配 host 部分
const commonDnsIps = new Set(commonDnsList.filter((dns) => isIpAddress(dns)).map((dns) => canonicalIp(dns)));
const commonDnsKeywords = commonDnsList.filter((dns) => !isIpAddress(dns));

/**
 * 统一 DNS 列表写法：数组原样、单值包成数组、空值忽略，并剔除空白项与
 * 空前缀项（仅写了 #DIRECT 之类，同步上游 3559d6a，避免无效条目被当成私有 DNS 保留）
 */
function toDnsList(raw) {
  return (Array.isArray(raw) ? raw : raw === undefined || raw === null ? [] : [raw]).filter(
    (dns) => String(dns ?? '').split('#')[0].trim() !== '',
  );
}

/**
 * 解析 DNS 地址的 host 与端口，兼容 scheme / userinfo / 方括号 IPv6 / 端口 / 路径 / 查询，
 * 并忽略 #策略组后缀；未写端口时统一按 53 处理
 */
function parseDnsAddress(dns) {
  const value = String(dns ?? '')
    .trim()
    .toLowerCase()
    .split('#', 1)[0]
    .trim();
  if (value.length === 0) return { host: '', port: '' };

  const schemeMatch = value.match(/^([a-z][a-z0-9+.-]*):\/\//);

  let rest = (schemeMatch ? value.slice(schemeMatch[0].length) : value).split(/[/?]/, 1)[0];
  rest = rest.slice(rest.lastIndexOf('@') + 1);
  if (rest.length === 0) return { host: '', port: '' };

  const bracketed = rest.match(/^\[([^\]]*)\](?::(\d+))?$/);
  if (bracketed) return { host: canonicalIp(bracketed[1]), port: bracketed[2] || '53' };

  if (rest.indexOf(':') === rest.lastIndexOf(':')) {
    const [host, port] = rest.split(':');
    return { host: canonicalIp(host), port: port || '53' };
  }

  return { host: canonicalIp(rest), port: '53' };
}

/**
 * 解析 listen 值（如 127.0.0.1:7874、[::1]:7874），返回归一化后的 { host, port }
 */
function parseListenValue(listenValue) {
  if (typeof listenValue !== 'string') return { host: '', port: '' };

  const value = listenValue.trim().toLowerCase();
  if (value.length === 0) return { host: '', port: '' };

  const match = value.match(/^(?:\[([^\]]*)\]|([^:\]]*))(?::(\d+))?$/);
  if (!match) return { host: '', port: '' };

  return { host: canonicalIp((match[1] ?? match[2] ?? '').trim()), port: match[3] ?? '' };
}

/**
 * 回环地址：localhost、127.0.0.0/8、::1、IPv4 映射回环（::ffff:127.0.0.0/104）
 * 与 mihomo 判定对齐（netip.ParseAddr + Unmap + IsLoopback）：
 * - listen 的 preResolve 只精确特判 "localhost"，其余 host 必须是合法 IP
 *   （127.0.0.256 这类非法地址不算回环）；
 * - 带点分 IPv4 尾部时先转成两组十六进制，使展开 / 混合压缩写法
 *   （如 0:0:0:0:0:ffff:7f00:1、::ffff:127.0.0.2）都能归一到 ::ffff:7fxx:yyyy。
 */
function isLoopbackHost(host) {
  if (host === 'localhost') return true;

  const isLoopbackIpv4 = (address) => address.startsWith('127.') && isIpAddress(address);
  if (isLoopbackIpv4(host)) return true;
  if (!host.includes(':')) return false;

  const zoneIndex = host.indexOf('%');
  if (zoneIndex !== -1) {
    if (zoneIndex === host.length - 1) return false;
    host = host.slice(0, zoneIndex);
  }

  const lastColon = host.lastIndexOf(':');
  const tail = host.slice(lastColon + 1);
  let normalized = host;
  if (tail.includes('.')) {
    if (!isLoopbackIpv4(tail)) return false;
    const octets = tail.split('.').map(Number);
    const hexTail = `${((octets[0] << 8) | octets[1]).toString(16)}:${((octets[2] << 8) | octets[3]).toString(16)}`;
    normalized = `${host.slice(0, lastColon + 1)}${hexTail}`;
  }

  normalized = canonicalIp(normalized);
  return normalized === '::1' || /^::ffff:7f[0-9a-f]{2}:[0-9a-f]{1,4}$/.test(normalized);
}

/**
 * 判断已解析的 DNS 目标是否指向本地 listen 监听：
 * 1. listen 必须写成 host:port，未写端口时一律不判定为本地监听；
 * 2. DNS 端口需与 listen 端口一致（DNS 未写端口时按 53）；
 * 3. host 与 listen 的 host 相同；或 DNS 为回环地址且 listen 为通配（0.0.0.0 / ::）或回环地址。
 */
function isLocalListenTarget(target, listen) {
  if (!listen || listen.port.length === 0) return false;
  if (target.host.length === 0 || target.port !== listen.port) return false;
  if (target.host === listen.host) return true;

  const listenHost = listen.host;
  return (
    isLoopbackHost(target.host) &&
    (listenHost.length === 0 || listenHost === '0.0.0.0' || listenHost === '::' || isLoopbackHost(listenHost))
  );
}

/**
 * 判断单个 DNS 是否指向本地 listen 监听（解析后复用 isLocalListenTarget）
 */
function isLocalListenDns(dns, listen) {
  if (dns == null) return false;

  return isLocalListenTarget(parseDnsAddress(dns), listen);
}

/**
 * 判断 policy 条目的 DNS 是否为「有且仅有一条且指向本地监听」，用于改写判定
 */
function isSingleLocalListenDns(dnsValue, listen) {
  const dnsList = toDnsList(dnsValue);

  return dnsList.length === 1 && isLocalListenDns(dnsList[0], listen);
}

/**
 * 构建 DNS 与 hosts：保留私有 DNS、节点域名 policy/fake-ip-filter，并按 hosts 改写节点 server
 * hosts 改写条件（满足任意一个即可）：
 * 1. proxy-server-nameserver 不存在或为空
 * 2. proxy-server-nameserver 有且仅有一个 DNS，且该 DNS 指向本地监听（listen 需写出端口且端口一致；
 *    host 相同，或 DNS 为回环地址且 listen 为通配 0.0.0.0 / :: 或回环地址）
 * 3. 节点域名的 policy 条目有且仅有一条 DNS，且该 DNS 指向本地监听
 */
function buildDnsAndHostsConfig(config, filteredProxies) {
  const minimalModeEnabled = ruleOptionsEnable.极简国内外分流模式;

  const originalDnsConfig = config.dns || {};
  const listen = parseListenValue(originalDnsConfig['listen']);

  const proxyServerNameservers = toDnsList(originalDnsConfig['proxy-server-nameserver']);

  const policyEntries = Object.entries({
    ...originalDnsConfig['nameserver-policy'],
    ...originalDnsConfig['proxy-server-nameserver-policy'],
  });

  const originalProxyDomains = new Set(
    filteredProxies
      .filter((proxy) => typeof proxy.server === 'string')
      .map((proxy) => proxy.server.toLowerCase())
      .filter((server) => !isIpAddress(server)),
  );
  const isOriginalProxyDomain = createDomainMatcher(originalProxyDomains);

  const shouldRewriteByPsn = proxyServerNameservers.length === 1 && isLocalListenDns(proxyServerNameservers[0], listen);

  const shouldRewriteByPolicy = policyEntries.some(
    ([domain, dns]) => isOriginalProxyDomain(domain) && isSingleLocalListenDns(dns, listen),
  );

  const shouldRewriteByHosts = proxyServerNameservers.length === 0 || shouldRewriteByPsn || shouldRewriteByPolicy;

  const mappedProxies = shouldRewriteByHosts ? applyHostsToProxies(filteredProxies, config.hosts) : filteredProxies;

  const proxyDomains = new Set(
    mappedProxies
      .filter((proxy) => typeof proxy.server === 'string')
      .map((proxy) => proxy.server.toLowerCase())
      .filter((server) => !isIpAddress(server)),
  );

  const matchProxyDomain = createDomainMatcher(proxyDomains);

  const isCommonDns = (dns) => {
    const value = String(dns ?? '')
      .trim()
      .toLowerCase();
    if (value.length === 0) return false;
    if (value === 'system' || value === 'system://') return true;

    const target = parseDnsAddress(value);
    // 回环 DNS 一律过滤（不再要求与 listen 端口对上）：指向本机不可能是机场私有 DNS，
    // 留下只会让节点域名解析落到本机监听、甚至与内核自身 DNS 形成回环。
    if (isLoopbackHost(target.host) || isLocalListenTarget(target, listen)) return true;

    return (
      target.host.length > 0 &&
      (commonDnsIps.has(target.host) || commonDnsKeywords.some((keyword) => target.host.includes(keyword)))
    );
  };

  // 私有 DNS 加固（防泄漏）：只保留加密的（https:// DoH / tls:// DoT），明文条目丢弃；
  // 保留下来的只进入 proxy-server-nameserver 解析节点域名，不进普通 nameserver/policy，
  // 机场无从知道普通域名查询。明文私有 DNS 全被丢弃时回落到自带加密列表，不会为空。
  // 紧急修复：有加密私有 DNS 时，proxy-server-nameserver 只放私有 DNS、绝不混公共 DNS。
  // 节点域名可能是私有域名（split-horizon，只有机场私有 DNS 能解析，公共 DNS 返回
  // NXDOMAIN）；Concord 对列表并发查询取最快应答，公共 DNS 的 NXDOMAIN 会抢答，
  // 表现为节点域名「不存在」、节点连不上。私有 DNS 只有一个条目时确实是单点：
  // 它挂了节点域名就解析不了——但混公共 DNS 不是冗余、是必坏（抢答），Concord 也没有
  // 经核实的「失败才用」的顺序 fallback 可用于 proxy-server-nameserver，故不混。
  // 真要冗余，只能等机场订阅给出第二个私有 DNS 条目。
  const privateCandidates = [...toDnsList(originalDnsConfig['nameserver']), ...proxyServerNameservers].filter(
    (dns) =>
      String(dns ?? '').trim().length > 0 &&
      !/^\s*(https|tls):\/\/\s*(#|$|\/|\?)/i.test(String(dns)) && // 空 host 条目直接剔除，不计明文丢弃
      !isCommonDns(dns),
  );
  const privateDNS = [...new Set(privateCandidates.filter(isEncryptedDns).map(toDirectEncryptedDns))];
  const droppedPlainPrivateCount = privateCandidates.filter((dns) => !isEncryptedDns(dns)).length;
  if (droppedPlainPrivateCount > 0 && typeof console !== 'undefined' && console.warn) {
    console.warn(`[dns] 已丢弃 ${droppedPlainPrivateCount} 条明文私有 DNS，节点域名改走加密 DNS 解析`);
  }
  const proxyServerNameserverList = privateDNS.length > 0 ? privateDNS : [...proxyServerDNS];

  // 订阅自带的节点域名 policy：同样只留私有加密条目并强制 #DIRECT，公共 DNS 条目一并
  // 剔除（同上，防 NXDOMAIN 并发抢答）；剔除后为空的域名回落到 proxy-server-nameserver
  // （有私有 DNS 时即私有 DNS，无则自带加密列表）。
  const nodeDomainPolicies = {};
  for (const [domain, dns] of policyEntries) {
    if (!matchProxyDomain(domain) || dns == null) continue;

    const dnsList = [
      ...new Set(
        toDnsList(dns)
          .filter((item) => String(item ?? '').trim().length > 0 && isEncryptedDns(item) && !isCommonDns(item))
          .map(toDirectEncryptedDns),
      ),
    ];
    if (dnsList.length === 0 || dnsList.some((item) => isLocalListenDns(item, listen))) continue;

    nodeDomainPolicies[domain] = Array.isArray(dns) ? dnsList : dnsList[0];
  }

  const matchedPolicyDomains = Object.keys(nodeDomainPolicies);
  const proxyServerPolicy =
    proxyDomains.size === matchedPolicyDomains.length &&
    matchedPolicyDomains.every((domain) => proxyDomains.has(domain.toLowerCase()))
      ? simplifyDomainPolicy(nodeDomainPolicies)
      : nodeDomainPolicies;

  const originalFakeIpFilter = toDnsList(originalDnsConfig['fake-ip-filter']);
  const proxyFakeIpFilter = originalFakeIpFilter.filter((pattern) => matchProxyDomain(pattern));

  const dns = {
    enable: true,
    // pre.2 起客户端默认保留订阅 dns.listen（仅安全模式关闭）；显式写空不开本地
    // DNS 监听，避免订阅自带监听在局域网开放解析服务。机场私有 DNS 为加密
    // DoH/DoT 时不依赖本地监听；若机场靠本地 listen 解析节点域名，hosts 改写已兜底。
    listen: '',
    // 不追加系统 DNS（客户端「追加系统 DNS」开关开启时仍会覆盖为 true，须在客户端关掉）
    'append-system': false,
    ipv6: true,
    'use-hosts': true,
    'cache-algorithm': 'arc',
    'use-system-hosts': true,
    'enhanced-mode': 'fake-ip',
    'fake-ip-range': '198.18.0.1/15',
    'fake-ip-range6': '2001:2::1/48',
    'fake-ip-filter': [
      'rule-set:private',
      'rule-set:fakeip_filter',
      'rule-set:connectivity-check',
      'rule-set:cn',
      ...(minimalModeEnabled ? [] : ruleOptionsEnable['FCM'] ? ['rule-set:googlefcm'] : []),
      ...proxyFakeIpFilter,
    ],
    'default-nameserver': defaultDNS,
    'proxy-server-nameserver': proxyServerNameserverList,
    ...(Object.keys(proxyServerPolicy).length > 0 && {
      'proxy-server-nameserver-policy': proxyServerPolicy,
    }),
    nameserver: foreignDNS,
    'nameserver-policy': {
      // 不写 '*': 'system'：Concord 的 * 只匹配单标签名、实际几乎不生效，只会误导维护；
      // 未命中 policy 的域名落到 nameserver（foreignDNS 经代理）。private 保留 system 供内网解析。
      'rule-set:private': 'system',
      // 已启用分流组的域名规则集走各自组解析（同步上游 b4311ed，见
      // buildRuleSetDnsPolicy）：写在显式条目与 rule-set:cn 之前，policy
      // 首命中——服务域名先命中所属组（同时在 cn 集里也不会被国内解析抢先）；
      // 规则集未下载/未加载时不命中，落到下方显式条目 foreignDNS 兜底。
      // 抖音规则集已删（同上游提交）：抖音域名落 rule-set:cn 走加密 chinaDNS，
      // 不再用火山引擎明文 DNS，行为与此前一致、少拉一个规则集。
      ...buildRuleSetDnsPolicy(),
      // Google 中国域名与路由一致走国外加密 DNS（经代理）：须写在 rule-set:cn
      // 之前，Concord policy 按条目顺序首命中，否则会被 cn 集抢去国内解析。
      '+.google.cn': foreignDNS,
      '+.googleapis.cn': foreignDNS,
      // 高频国外域名显式写死 foreignDNS，不依赖 rule-set 下载/加载状态：
      // direct-nameserver-follow-policy 下，直连拨号解析也先命中这里经代理查，
      // 不会落到 chinaDNS 直连拿到国内污染/调度应答。
      '+.google.com': foreignDNS,
      '+.googleapis.com': foreignDNS,
      '+.gstatic.com': foreignDNS,
      '+.googleusercontent.com': foreignDNS,
      '+.youtube.com': foreignDNS,
      '+.ytimg.com': foreignDNS,
      '+.googlevideo.com': foreignDNS,
      '+.gvt1.com': foreignDNS,
      '+.gvt2.com': foreignDNS,
      '+.gvt3.com': foreignDNS,
      '+.ggpht.com': foreignDNS,
      '+.xn--ngstr-lra8j.com': foreignDNS,
      '+.github.com': foreignDNS,
      '+.githubusercontent.com': foreignDNS,
      '+.githubassets.com': foreignDNS,
      // 国外域名显式走 foreignDNS：policy 首命中后不再落 nameserver 列表。
      // 这样即使 FlClash 客户端开启「追加系统 DNS」（往 nameserver 末尾加
      // system:// 并发查询），国外域名也不会被系统 DNS 的污染应答抢答；
      // 仍建议在客户端关掉该开关，未被 !cn 集覆盖的国外域名靠它兜底会漏。
      // AI 补充域名中不在 geolocation-!cn 集内的，显式走 foreignDNS；
      // trae 的 mchost.guru 主机在 cn 集内，不写死会被 chinaDNS 国内解析。
      '+.augment.com': foreignDNS,
      '+.augmentcode.com': foreignDNS,
      '+.chorus.sh': foreignDNS,
      'accounts.spacex.ai': foreignDNS,
      '+.udify.app': foreignDNS,
      '+.opal.goog': foreignDNS,
      '+.traeapi.us': foreignDNS,
      'trae-api-sg.mchost.guru': foreignDNS,
      'trae-api-us.mchost.guru': foreignDNS,
      '+.zed.dev': foreignDNS,
      '+.grokusercontent.com': foreignDNS,
      'rule-set:geolocation-!cn': foreignDNS,
      'rule-set:cn': chinaDNS,
    },
    'direct-nameserver': chinaDNS,
    'direct-nameserver-follow-policy': true,
  };

  const hosts = {
    'doh.pub': ['1.12.12.12', '120.53.53.53'],
    'dns.google': ['8.8.8.8', '8.8.4.4'],

    // 解决谷歌商店无法下载的问题
    'services.googleapis.cn': 'services.googleapis.com',

    // 屏蔽哔哩哔哩PCDN，解决访问视频/直播卡顿问题
    '+.mcdn.bilivideo.com': ['0.0.0.0'],
    '+.mcdn.bilivideo.cn': ['0.0.0.0'],
    '+.edge.mountaintoys.cn': ['0.0.0.0'],
    '+.h2.smtcdns.net': ['0.0.0.0'],
  };

  return { dns, hosts, proxies: mappedProxies };
}

// --- 主入口 ---

/**
 * 主入口：覆写机场订阅配置，生成完整 Concord 配置（FlClash 覆写脚本入口）
 */
function main(config) {
  const newConfig = {};

  const filteredProxies = filterAndNormalizeProxies(config);

  const { customProxies, customProxyNames, customGroup } = buildCustomizeGroups(filteredProxies);

  const generatedRegionGroups = ruleOptionsEnable.极简国内外分流模式
    ? []
    : buildRegionGroups(filteredProxies, customProxies);

  const {
    globalGroup,
    functionalGroups,
    functionalRules,
    functionalIpRules,
    priorityRules,
    finalRuleProviders,
    chainGroup,
    directGroup,
  } = buildFunctionalGroups(filteredProxies, generatedRegionGroups, { customProxyNames, customGroup });

  const { dns, hosts, proxies: mappedProxies } = buildDnsAndHostsConfig(config, filteredProxies);

  newConfig['dns'] = dns;
  newConfig['hosts'] = hosts;

// @platform pc
  // 规则顺序（电脑版）：腾讯游戏登录白名单 → AdBlock/HTTPDNS 优先规则 → 私有/国内直连前置规则 → 进程规则 → 域名分流组。
  // 进程规则压过域名分流组（程序意图优先，如微信连境外 CDN 也直连），
  // 但不压过广告拦截与私有/国内直连（局域网与国内流量无论哪个程序发都直连；
  // 因此 processCustomRules 里的代理规则对国内域名不生效，属有意取舍）。
// @endplatform
  newConfig['rules'] = [
    ...tencentGameDirectRules, // 腾讯游戏登录白名单（常开）：AI/AdBlock 之前直连，防广告表误杀登录 SDK
    ...priorityRules,
    ...tencentVideoAdRules, // 腾讯视频表外广告域名（常开）：AI/AdBlock 之后、adrules/httpdns/cn 直连之前
    ...adRulesRules, // 强力去广告（默认关）：AI/AdBlock 之后、httpdns/cn 直连之前，AI 域名先命中不受影响
    ...httpDnsRules, // AdBlock 之后、cn 直连集之前拦截 HTTPDNS
    ...googleCnRules,
    ...prefixRules,
// @platform pc
    ...processRules,
// @endplatform
    ...(ruleOptionsEnable.屏蔽代理QUIC流量 ? blockForeignQuic : []),
    ...functionalRules,
    'RULE-SET,geolocation-!cn,默认代理',
    'RULE-SET,cn_ip,直连,no-resolve', // no-resolve：只匹配纯 IP 连接，不为域名触发本地解析（防泄漏/污染拽直连）
    'RULE-SET,private_ip,DIRECT,no-resolve',
    ...functionalIpRules,
    `MATCH,${ruleOptionsEnable.极简国内外分流模式 ? '默认代理' : '漏网之鱼'}`,
    // UDP 兜底（勿删）：选中节点不支持 UDP 时，内核会跳过上面的规则继续向下匹配、
    // 甚至越过 MATCH，后面无规则则默认直连（上游 5149edf 说明）；此条 fail-closed
    // 拒绝，防 QUIC/STUN 等 UDP 绕过代理直连、泄漏真实 IP。代价：不支持 UDP 的
    // 节点上语音/游戏等 UDP 会失败而不是直连，属防泄漏取舍。
    'NETWORK,UDP,REJECT',
  ];

  newConfig['mixed-port'] = 7890;
// @platform mobile
  // 关局域网开放：allow-lan=false 且只绑回环，公共 WiFi/热点下同网段无人能白用代理流量。
// @endplatform
// @platform pc
  // 关局域网开放：allow-lan=false 且只绑回环，同网段无人能白用代理流量。
// @endplatform
  // FlClash TUN 模式走虚拟网卡、不受影响，本机应用仍可用 127.0.0.1:7890。
// @platform mobile
  // 想局域网共享给其他设备：改 allow-lan=true、bind-address='*'，
  // 并务必另加 authentication: ['用户名:密码']，否则等于无认证开放代理。
// @endplatform
// @platform pc
  // 想让手机/局域网其他设备共享这台电脑的代理：改 allow-lan=true、bind-address='*'，
  // 并务必另加 newConfig['authentication'] = ['用户名:密码']，
  // 否则等于无认证开放代理；共享设备填电脑的局域网 IP:7890 并输入该账号密码。
// @endplatform
  newConfig['allow-lan'] = false;
  newConfig['ipv6'] = true;
  newConfig['mode'] = 'rule';
// @platform mobile
  // 省电/隐私：warning 少写日志，也不在日志里留满访问域名；排查问题时可临时改回 info
  newConfig['log-level'] = 'warning';
// @endplatform
// @platform pc
  // 电脑版用 info：连接页/日志能看到进程名与命中规则，方便排查进程分流；
  // 嫌日志多可改 'warning'（不影响分流本身）
  newConfig['log-level'] = 'info';
// @endplatform
  newConfig['bind-address'] = '127.0.0.1';
  newConfig['unified-delay'] = true;
  newConfig['tcp-concurrent'] = true;
  newConfig['keep-alive-interval'] = 60;
// @platform mobile
  // 全脚本无 PROCESS 规则，进程匹配纯属耗电，关闭
  newConfig['find-process-mode'] = 'off';
// @endplatform
// @platform pc
  // 进程匹配开启（strict=按需反查发起连接的进程），配合上方 PROCESS-NAME 规则；
  // 'always' 每条连接都查、更费 CPU，一般不用；关掉进程规则时可改 'off'
  newConfig['find-process-mode'] = 'strict';
// @endplatform

// @platform pc
  // 记住各组手动选择 + fake-ip 映射，重启 FlClash 后不丢（Concord 支持，与手机版一致）
// @endplatform
  newConfig['profile'] = {
    'store-selected': true,
    'store-fake-ip': true,
  };

// @platform mobile
  // NTP 关闭：手机系统已同步时间，无需内核再定期校时（结构保留，想开改回 true）
// @endplatform
// @platform pc
  // NTP 校时开启：电脑时钟准对节点 TLS/证书校验有用。
  // write-to-system 保持 false（不改系统时间、免管理员权限问题），只供内核内部校时参考
// @endplatform
  newConfig['ntp'] = {
// @platform mobile
    enable: false,
// @endplatform
// @platform pc
    enable: true,
// @endplatform
    'write-to-system': false,
    server: 'ntp.aliyun.com',
    port: 123,
    interval: 360,
  };

// @platform pc
  // TUN（桌面端）：字段均经 Concord 源码核实支持。
  // 不写 stack：Concord 只有一个自带用户态协议栈，tun.stack 写了也被静默忽略。
  // strict-route 防 DNS/流量绕过 TUN 泄漏；dns-hijack 劫持 53 端口进内核 DNS。
  // 注意：TUN 实际开关由 FlClash 客户端接管，这里是配置默认值，以客户端开关为准。
// @endplatform
  newConfig['tun'] = {
    enable: true,
    'auto-route': true,
    'strict-route': true,
    'auto-detect-interface': true,
    'congestion-controller': 'bbr',
    'dns-hijack': ['any:53', 'tcp://any:53'],
  };

  newConfig['proxies'] = [...mappedProxies, ...customProxies, ...directProxies];
  newConfig['proxy-groups'] = [
    globalGroup,
    ...functionalGroups,
    ...(customGroup ? [customGroup] : []),
    ...(chainGroup ? [chainGroup] : []),
    directGroup,
    ...generatedRegionGroups,
  ];
  newConfig['rule-providers'] = finalRuleProviders;

  return newConfig;
}
