---
title: 订阅
description: 3m-ui · 订阅
---

# 订阅

每个用户对应一条订阅 URL，路径形如：

`/api/v1/client/sub/<token>`

常见格式：

- 默认或 Clash Meta：Mihomo 客户端的 YAML。
- `?target=v2ray` 或 base64：分享链接的 Base64 编码。
- `?target=singbox`：sing-box JSON。
- `?target=loon`、`surge` 或 `quanx`：Loon、Surge、Quantumult X 的原生配置，不依赖 subconverter，不支持的协议以注释行降级。`quanx` 带 `[server_local]` 段头，适用于 QX 的「导入配置」；`?target=qx-nodes` 不带段头，适用于「添加节点订阅」。

不带 `?target=` 时，按客户端 UA 自动选择格式。完整的 target 清单、UA 识别规则和三家 Apple 客户端的协议支持矩阵见 [订阅格式与 target](./subscription-formats)。

面板公网 URL 应设为客户端能够访问的地址，否则复制出的链接主机名可能不正确。

订阅内容中的分流规则来自**客户端配置或路由模板**，并不是服务端代替用户转发；服务端入站侧通常配置为 `MATCH,DIRECT` 一类的落地规则。

`sub_pull_limit` 在订阅路径上生效，见 [用户与流量](./users-traffic)。TUIC 和 Hysteria2 的分享链接会带上客户端的 TLS 参数。

## 订阅信息页

在订阅 URL 后加上 `?html=1`，即可打开**订阅信息页**：

`https://<面板域名>/api/v1/client/sub/<token>?html=1`

浏览器直接打开订阅链接时，会按客户端 UA 返回配置文件（YAML 或 Base64），而不是网页。需要信息页时应带上 `?html=1`，`?target=html` 效果相同。以程序方式获取订阅元信息可以使用 `?format=info`，返回 JSON。

信息页采用**移动优先**的单页设计，禁用 JavaScript 也能完整阅读；启用 JavaScript 后可以获得完整交互，包括语言切换、复制提示、公告展开和进度条动画：

| 区域 | 内容 |
|------|------|
| 头部 | 页面标题、用户名、中文 / English 切换 |
| 公告区块 | 面板维护的公告列表，置顶公告默认展开 |
| 导入卡 | 订阅二维码，扫码导入（Mihomo / Clash / sing-box / Shadowrocket 等） |
| 一键导入 | **One-tap import Clash / Mihomo**，点击直接拉起客户端添加订阅 |
| 快捷行 | **复制 V2Ray / Base64 链接**、**复制链接**（订阅 URL） |
| 账号摘要 | 流量进度条、剩余流量、到期时间、上传 / 下载、IP 限制、剩余天数 |
| 节点列表 | 协议彩色徽章、节点名称、协议 · 安全特性（如 `gRPC · TLS`）、单节点复制、展开原始 URI、全部复制 |
| 流量趋势 | 可折叠的流量历史卡片，支持 `1h`、`24h`、`7d`、`30d` 与聚合间隔切换，见 [流量历史与实时速率](./traffic-history) |

页面的 CSP 会按响应为内联脚本注入 sha256 哈希，**不使用** `unsafe-inline`，因此单文件模板（含自定义主题）中的脚本可以正常执行。

### 界面语言

信息页内置中文与 English 两套文案，显示语言按以下顺序决定：

1. URL 参数 `?lang=zh` 或 `?lang=en`，优先级最高。
2. 浏览器本地存储 `3m-ui-sub-lang`，在页面头部点击语言按钮后写入。
3. 浏览器语言 `navigator.language`，以 `zh` 开头视为中文，其余视为英文。

`?lang=` 只由信息页读取，因此在 URL 中指定语言时需要同时带上 `?html=1`：

`https://<面板域名>/api/v1/client/sub/<token>?html=1&lang=en`

该参数只接受 `zh` 和 `en`，其他值会被忽略，继续按后续规则判断。头部的「中文 / English」按钮可以随时切换，选择会被记住；但访问时带有 `?lang=` 则始终以参数为准，并会把该语言写入记忆值，若希望手动切换长期生效，需要去掉该参数。

### 一键导入（deep-link）

| 按钮 | 链接形式 | 适用客户端 |
|------|----------|------------|
| One-tap import Clash / Mihomo | `clash://install-config?url=<订阅 URL 编码>` | Clash Meta、FlClash、Stash 等 |

deep-link 中的订阅 URL 带有 `?target=clash`，客户端拉取到的就是其原生格式。链接同时以 `<a href>` 直接输出，JavaScript 不可用时点击仍然有效，只是缺少引导提示。

sing-box 客户端可以使用导入卡的**扫码导入**，或手动复制订阅链接后粘贴。`?target=singbox` 仍是受支持的格式，见 [订阅格式与 target](./subscription-formats)，只是内置页面不再提供 sing-box 的 deep-link 按钮。

### 公告区块

公告在「系统设置 → 订阅页 → 公告区块」中维护，每行一条，格式为：

```
[*]日期|标题|详情
```

- 行首的 `*` 表示置顶，详情默认展开。
- 日期可以省略，写成 `|标题|详情` 即可。
- `#` 开头的行是注释，不会显示。
- 最多 **20** 条，标题或详情过长时会按字数截断。

旧的「订阅公告」（单条）仍作为公告区块的兜底：公告区块为空而旧公告非空时，显示该条并置顶。建议迁移到公告区块后清空旧字段。

### 订阅页设置

「系统设置 → 订阅页」下与信息页相关的项：

| 设置 | 说明 |
|------|------|
| 页面标题 | 信息页头部显示的标题。 |
| 支持链接 | 可选的支持链接，例如 Telegram 客服。内置页面已不再渲染，只有自定义模板仍可通过 `SubSupportURL` 读取。 |
| 订阅公告 | 单条公告，作为公告区块的兜底。 |
| 公告区块 | 编辑多条公告，格式见上文。 |
| 订阅页模板 | 自定义 HTML 模板所在目录，使用 `index.html` 或 `sub.html`；留空时使用内置页面。 |

### 自定义模板

内置模板的 ViewModel **只增不减**：既有字段全部保留，新增字段（节点名称与协议 meta、公告列表、deep-link、剩余天数、历史接口地址 `HistoryURL` 等）均为增量，旧的自定义模板无需改动即可继续渲染。`HistoryURL` 已包含当前用户的订阅 token，模板可直接请求，返回结构与面板历史接口一致，见 [流量历史与实时速率](./traffic-history)。
