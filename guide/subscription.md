---
title: 订阅
description: 3m-ui · 订阅
---

# 订阅

每个用户对应一条订阅 URL，路径形如：

`/api/v1/client/sub/<token>`

配置自定义 `server.sub_path` 后还可用 `<sub_path>/<token>`；完整 target 清单与短路径规则见 [订阅格式与 target](./subscription-formats)。

常见格式：

- 无参数且 UA 未命中特定客户端（或属 Clash/Mihomo）：Mihomo YAML。
- `?target=v2ray` 或 `?target=base64`：分享链接的标准 Base64 编码。
- `?target=shadowrocket`：经 Shadowrocket 筛选与参数整理的 Clash/Mihomo YAML（仅含 `proxies:`）；Shadowrocket UA 访问不带 `target` 的地址时也返回该格式。
- `?target=singbox`：sing-box JSON。
- `?target=loon`、`?target=surge` 或 `?target=quanx`：Loon、Surge、Quantumult X 原生配置，不依赖 subconverter；不支持或越界的节点以 `# 节点名: 原因` 注释行降级，`quanx` 输出带 `[server_local]` 段头的完整节点段。面板不支持 `?target=qx-nodes` 这类无段头 target，传入返回 HTTP 400。

无 `?target=` 时按 UA 选择格式。target 清单、UA 识别顺序与 Apple 客户端协议支持矩阵见 [订阅格式与 target](./subscription-formats)。

面板公网 URL 应设为客户端可访问地址，否则复制出的链接主机名或端口可能不正确。只填域名时按访问请求补全协议与端口，规则见 [面板配置](./panel-config)。

订阅内容中的分流规则来自客户端配置或路由模板，并非服务端代转发；服务端入站侧通常配置 `MATCH,DIRECT` 落地规则。

`sub_pull_limit` 在用户订阅路径生效（24 小时窗口达上限返回 429 并带 `Retry-After: 3600`），见 [用户与流量](./users-traffic)。

## 订阅信息页

订阅 URL 加 `?html=1` 打开订阅信息页：

`https://<面板域名>/api/v1/client/sub/<token>?html=1`

`?target=html` 或 `?target=page` 等效，`?format=info` 返回 JSON 元信息而非 HTML。信息页仅对用户订阅 Token 开放，单监听器 AccessToken 不渲染。

`Accept` 以 `text/html` 开头且不含 `application/` 时也返回信息页。常规 `Accept` 含 `application/xhtml+xml`，直接打开订阅链接按 UA 返回 YAML 或 Base64 而非信息页，需要网页时显式带 `?html=1`。结果为 Shadowrocket 格式时（显式 `?target=shadowrocket`、短路径或 UA 识别）不适用，仍返回 Shadowrocket YAML 订阅。

内置信息页为单文件 HTML，禁用 JavaScript 时主要内容可读，启用后提供语言切换、复制提示、公告展开：

| 区域 | 内容 |
|------|------|
| 头部 | 页面标题（默认 `3m-ui 订阅`）、中文 / English 切换按钮 |
| 公告区块 | 公告列表；置顶公告带 `open` 展开样式与「置顶」标记 |
| 二维码卡 | 二维码编码不带 `?target=` 的基础订阅 URL（含 `web_path`），扫码客户端按自身 UA 获取格式；说明文字标注支持 Mihomo / Clash / sing-box，该用户有 Shadowrocket 可用链接时再追加 Shadowrocket |
| 一键导入 | 两个 `<a href>` 按钮：One-tap import Clash / Mihomo（中文「一键导入 Clash / Mihomo」）与 One-tap import Shadowrocket（中文「一键导入 Shadowrocket（小火箭）」），不用 sing-box deep-link 按钮。Shadowrocket 按钮仅在该用户有 Shadowrocket 可用链接时渲染 |
| 复制按钮 | 复制 Shadowrocket 订阅链接（`?target=shadowrocket`，同样仅在该用户有 Shadowrocket 可用链接时渲染）、复制 V2Ray / Base64 链接（`?target=v2ray`）、复制链接（基础订阅 URL） |
| 账号摘要 | 流量使用与剩余、到期时间、上传 / 下载、IP 限制、剩余天数等 |
| 节点列表 | 每条分享链接节点显示协议徽章、链接名称与元信息、单条复制按钮和原始 URI 文本，并提供「全部复制」按钮。无分享链接的节点标为「YAML 配置」，点击展开显示提示与该节点的 Mihomo YAML（仅含 `proxies:`），「复制 YAML 配置」按钮复制此 YAML。「全部复制」只复制分享链接，存在 YAML 节点时提示「已复制 {n} 个节点链接；另有 {m} 个节点仅提供 YAML，未包含在内」；没有可复制的分享链接时仅提示「没有可复制的节点链接，请导入 Clash / Mihomo 订阅」 |
| 流量趋势 | 可折叠的历史流量卡片，时间范围按钮为 `1h`、`24h`（默认选中）、`7d`、`30d`，数据接口为 `HistoryURL`，见 [流量历史与实时速率](./traffic-history) |

节点列表包含默认 Mihomo 订阅的全部节点，无分享 URI 的协议（如 Naive）也会列出，并标为「YAML 配置」。

CSP 响应头按当次响应为内联脚本生成 sha256 哈希，不用 `unsafe-inline`，内置页面与自定义主题的内联脚本均可执行。

### 界面语言

信息页内置中英文文案，显示语言按以下顺序决定：

1. URL 参数 `?lang=zh` 或 `?lang=en`，优先级最高。
2. 浏览器本地存储键 `3m-ui-sub-lang`，点击语言按钮时写入。
3. 浏览器 `navigator.language`（或 `userLanguage`），以 `zh` 开头视为中文，其余视为英文。

`?lang=` 由前端脚本读取，指定语言时建议与 `?html=1` 同用：

`https://<面板域名>/api/v1/client/sub/<token>?html=1&lang=en`

只接受 `zh` 与 `en`，其他值忽略并按后续规则判断。点击头部语言按钮立即切换当前页并写入本地存储，但重开带 `?lang=` 仍以参数为准；长期保留手动选择请访问不带 `?lang=` 的地址。

### 一键导入（deep-link）

内置模板渲染两个 deep-link：

| 按钮（英文文案 / 中文文案） | 链接形式（`base` 为基础订阅 URL） | 内部订阅参数 |
|------------------------------|-----------------------------------|--------------|
| One-tap import Clash / Mihomo / 一键导入 Clash / Mihomo | `clash://install-config?url=<url.QueryEscape(base + "?target=clash")>` | `?target=clash` |
| One-tap import Shadowrocket / 一键导入 Shadowrocket（小火箭） | `shadowrocket://add/<url.QueryEscape(base + "?target=shadowrocket")>` | `?target=shadowrocket` |

两个链接为普通 `<a href>`，JavaScript 不可用时点击仍有效（只少提示 toast）。`SingboxDeepLink`（`sing-box://import-remote?url=...&target=singbox`，内层参数同样编码）仍在 ViewModel 供自定义模板使用，但内置 HTML 不渲染 sing-box 按钮；sing-box 客户端可手动粘贴 `?target=singbox` 链接。

### 公告区块

公告在「系统设置 → 订阅页 → 公告区块」维护，每行一条，解析规则（`parseNotices`）：

```
日期|标题|详情
*日期|标题|详情
|标题|详情
```

- 行首 `*` 为置顶（解析时去掉 `*` 并裁剪空白），不需方括号，勿写成 `[*]`。
- 每行按 `|` 最多切 3 段：3 段为日期、标题、详情；2 段为日期、标题（不是标题与详情）；1 段为标题。日期可空，写成 `|标题|详情`。
- 空行及去首尾空白后以 `#` 开头者跳过；标题与详情均空则该行不显示。
- 最多留前 20 条。每段先去换行、制表符，再按 Unicode 字符截断：日期 24 字、标题 120 字、详情 500 字。

旧的单条「订阅公告」（`Announce`）为兜底：公告区块为空且旧公告非空时，旧公告作为置顶标题项显示（无详情）。

### 订阅页设置与自定义模板

「系统设置 → 订阅页」影响信息页的项：

| 设置 | 说明 |
|------|------|
| 页面标题 | 信息页标题；自定义标题同时影响 `Profile-Title`，留空或默认时 `Profile-Title` 回落为用户备注或用户名 |
| 支持链接 | 写入响应头 `Support-Url`；内置 HTML 不渲染该链接，自定义模板可通过 `SubSupportURL` 读取 |
| 订阅公告 | 单条旧公告，同时写入响应头 `Announce` 并作为公告区块兜底 |
| 公告区块 | 多条公告文本，格式见上节 |
| 加密 URI 列表 | 控制 `target=uri` / `raw` 默认是否输出 Base64，默认开启 |
| 订阅页模板 | 自定义模板目录（`theme_dir`），留空使用内置模板 |

模板目录须为 `/var/lib/3m-ui/themes`、`/etc/3m-ui/themes` 或 `/usr/local/share/3m-ui/themes` 之一的绝对子目录（`sanitizeThemeDir` 与 `allowedThemeRoots` 拒绝其他）。面板按序查找 `index.html`、`sub.html`，用 Go `html/template` 加载并以 `ViewModel` 执行；目录为空或均不存在时回落内置模板。

ViewModel 增量扩展：除旧字段还含 `URIItems`（`Name`、`Meta`、`Protocol`、`ProtocolKey`、`URI`、`Index`、`YAML`、`NoShareLink`）、`Notices`、`SubShadowrocketURL`、`ShadowrocketDeepLink`、`SingboxDeepLink`、`HistoryURL`、`RemainBytesH`（剩余流量；不限量时为空）、`IsUnlimited`（流量不限量）、`UploadBytesH`（上传流量）、`DownloadBytesH`（下载流量）、`HasExpiry`（已设到期时间）、`IsExpired`（已过期）、`DaysLeft`（距到期的整天天数，过期后 ≤ 0）、`NodeCount`（页面列出的节点数）、`ClashDeepLink`（Clash 一键导入链接）、`HasShadowrocketLinks`（该用户有 Shadowrocket 可用节点），供自定义模板使用。`HistoryURL` 已含当前用户订阅 token，模板可直接请求，返回结构同面板历史接口。

- `URIItems`（`[]URIItem`）：`YAML`（`string`）为无分享链接节点的 Mihomo 配置，此时 `URI` 为空；`NoShareLink`（`bool`）为 `true` 表示该节点只能通过配置订阅导入。有分享链接的节点 `YAML` 为空、`NoShareLink` 为 `false`。
- `Links`（`[]string`）只含有分享链接的节点 URI；完整节点列表在 `URIItems`，自定义模板遍历 `URIItems` 可显示全部节点。
- `Notices`（`[]NoticeItem`）每项含 `Date`、`Title`、`Desc`（`string`）与 `Pinned`（`bool`）。
- 旧字段：`Username`（用户名）、`Remark`（备注）、`Enabled`（启用）、`Online` 与 `IsOnline`（在线）、`TrafficUsed`（已用流量）、`TrafficLimit`（流量上限）、`UploadBytes` / `DownloadBytes`（上传 / 下载字节数）、`TrafficUsedH`（已用流量文本）、`TrafficLimitH`（流量上限文本，未设上限为 ∞）、`TrafficPct`（用量百分比，0–100；不限量或未知时为 0）、`ExpireTime`（到期时间，UTC）、`IPLimit`（IP 限制）、`SubURL`（基础订阅 URL）、`SubV2RayURL`（`?target=v2ray` 订阅 URL）、`SubTitle`（订阅页设置的标题）、`SubSupportURL`（支持链接）、`Announce`（旧版公告）、`PageTitle`（页面标题）、`SubQRDataURI`（`SubURL` 的 PNG 二维码 data URI）。
