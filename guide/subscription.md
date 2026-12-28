---
title: 订阅
description: 3m-ui · 订阅
---

# 订阅

每个用户对应一条订阅 URL，路径形如：

`/api/v1/client/sub/<token>`

配置自定义 `server.sub_path` 后也可使用 `<sub_path>/<token>`，完整 target 清单与短路径规则见 [订阅格式与 target](./subscription-formats)。

常见格式：

- 不带参数且 UA 未命中特定客户端（或 UA 属于 Clash/Mihomo）：Mihomo YAML。
- `?target=v2ray` 或 `?target=base64`：分享链接的标准 Base64 编码。
- `?target=shadowrocket`：经 Shadowrocket 协议筛选与参数整理后的分享链接 Base64 编码（Shadowrocket UA 访问不带 `target` 的普通地址时也会自动返回该格式）。
- `?target=singbox`：sing-box JSON。
- `?target=loon`、`?target=surge` 或 `?target=quanx`：Loon、Surge、Quantumult X 的原生配置，不依赖 subconverter。不支持或参数越界的节点以 `# 节点名: 原因` 注释行降级；`quanx` 输出带 `[server_local]` 段头的完整节点段。面板不支持 `?target=qx-nodes` 这类无段头 target，传入后返回 HTTP 400。

不带 `?target=` 时按客户端 UA 自动选择格式。完整的 target 清单、UA 识别顺序和 Apple 客户端协议支持矩阵见 [订阅格式与 target](./subscription-formats)。

面板公网 URL 应设为客户端能够访问的地址，否则复制出的链接主机名或端口可能不正确。只填域名时面板会按访问请求补全协议与端口，规则见 [面板配置](./panel-config)。

订阅内容中的分流规则来自**客户端配置或路由模板**，并不是服务端代替用户转发；服务端入站侧通常配置为 `MATCH,DIRECT` 一类的落地规则。

`sub_pull_limit` 在用户订阅路径上生效（24 小时窗口达到上限时返回 429 并带 `Retry-After: 3600`），见 [用户与流量](./users-traffic)。

## 订阅配置模板

「路由规则 → 客户端订阅」下提供**订阅配置模板**，用于统一 Mihomo / Clash YAML 的基础结构（DNS、嗅探、规则集、分流规则等），用户拉取订阅时只需填入该用户的实际节点。

内置模板共 6 项。前三项配置 fake-ip DNS、`PROXY` 选择组与 `AUTO` 测速组；后三项取自上游 Mihomo 配置并按面板规范适配：

| ID | 用途 | 规则来源 |
|----|------|----------|
| `builtin-cn` | 中国大陆域名与 IP 直连 | 面板内置 |
| `builtin-ru` | 俄罗斯 IP 直连 | 面板内置 |
| `builtin-ir` | 伊朗 IP 直连 | 面板内置 |
| `builtin-myclash` | 全量分流，含地区、流媒体、AI、广告等策略组与规则集 | [AIsouler/MyClash](https://github.com/AIsouler/MyClash) `Config/mihomoConfig.yaml` |
| `builtin-echs` | 多订阅分流，含子规则、地区故障转移与轮询下载组 | [echs-top/proxy](https://github.com/echs-top/proxy) `mihomo.yaml` |
| `builtin-yixuan` | 地区策略分流，含中国香港、新加坡、日本、美国及排除组 | [YiXuanZX/rules](https://github.com/YiXuanZX/rules) `mihomo.yaml` |

三项上游模板按订阅客户端场景适配，仅保留 Mihomo 标准配置键，移除覆写脚本变量、`proxies`、`proxy-providers`、`listeners` 及 TUN 配置（含自动路由与 DNS 劫持），`mixed-port` 统一设为 `7890`。DNS 服务器地址去除指向策略组的出站后缀，`default-nameserver` 仅保留纯 IP，避免域名解析依赖代理连接；规则集移除 `proxy` 与 `path-in-bundle` 字段，直接按上游地址下载，避免启动时形成依赖环路。`include-all`、`include-all-providers` 及 `use` 统一转换为 `include-all-proxies`，JavaScript 正则改写为 Go RE2 兼容形式，低倍率节点的复杂负向断言拆分为 `filter` 与 `exclude-filter`。测速组缺少探测地址时补 `https://captive.apple.com`，`fake-ip` 地址段统一为 `198.18.0.1/16`，默认选择组优先指向包含全部节点的组。规则集缓存路径按模板置于 `./ruleset/myclash/`、`./ruleset/echs/`、`./ruleset/yixuan/`。渲染时若策略组的 `filter` 未命中任何用户节点，则写入 `REJECT`，保证配置通过 Mihomo 校验且不产生误直连。客户端须能访问模板中 `rule-providers` 的上游下载域名。
- 自定义模板可直接粘贴 YAML，也可从下载链接导入；内置模板可以复制为自定义后再修改，内置条目本身只读。
- 保存时会清洗模板：移除顶层 `proxies`、`proxy-providers`、`listeners`，清除策略组中对具体节点的引用并改为 `include-all-proxies: true`，同时校验 `filter` / `exclude-filter` 正则并以警告列出被清理的内容。
- 渲染时按当前用户的节点列表，结合 `filter`、`exclude-filter` 和 `exclude-type` 展开为显式的 `proxies` 列表，其余模板字段保持不变。模板未启用时维持原有订阅输出。
- 模板只作用于 Mihomo / Clash YAML；`singbox`、`loon`、`surge`、`quanx`、`v2ray` 等原生格式不受影响。
- 预览单个模板可在订阅 URL 后附加 `?template=<id>`，例如 `?template=builtin-cn`。
- 带下载链接的模板可设置自动刷新周期（`auto_hours`），也可手动点击「从链接更新」。拉取限制为 HTTP(S)、最大 2 MiB，并拦截内网与回环地址（SSRF 防护）。

模板状态存放在 `panel_settings[subscription_profile_templates]`。管理接口均在 `/api/v1/sub-templates`：`GET ""` 列出模板、`POST /active` 切换启用、`POST ""` 新建、`PUT /:id` 编辑、`DELETE /:id` 删除、`POST /fetch-url` 从链接预览、`POST /:id/fetch` 从链接更新。

## 订阅信息页

在订阅 URL 后加上 `?html=1`，即可打开**订阅信息页**：

`https://<面板域名>/api/v1/client/sub/<token>?html=1`

`?target=html` 或 `?target=page` 效果相同。`?format=info` 返回 JSON 元信息而不是 HTML。信息页只对用户订阅 Token 开放，单监听器 AccessToken 不会渲染信息页。

关于浏览器直接访问：面板在请求头 `Accept` 以 `text/html` 开头且不含 `application/` 时也返回信息页。常规浏览器的 `Accept` 通常同时包含 `application/xhtml+xml` 等值，因此直接打开订阅链接一般会按 UA 返回 YAML 或 Base64，而不是信息页；需要网页时显式带上 `?html=1`。

内置信息页为单文件 HTML，禁用 JavaScript 时主要内容仍可读，启用 JavaScript 后提供语言切换、复制提示、公告展开等交互：

| 区域 | 内容 |
|------|------|
| 头部 | 页面标题（默认 `3m-ui 订阅`）、中文 / English 切换按钮 |
| 公告区块 | 公告区块列表；置顶公告带 `open` 展开样式和「置顶」标记 |
| 二维码卡 | 二维码编码的是**不带 `?target=` 的基础订阅 URL**（含 `web_path`），由扫码客户端按自身 UA 获取格式；说明文字标注支持 Mihomo / Clash / sing-box / Shadowrocket |
| 一键导入 | 两个 `<a href>` 按钮：**One-tap import Clash / Mihomo**（中文「一键导入 Clash / Mihomo」）与 **One-tap import Shadowrocket**（中文「一键导入 Shadowrocket（小火箭）」），不使用 sing-box deep-link 按钮 |
| 复制按钮 | **复制 Shadowrocket 订阅链接**（`?target=shadowrocket`）、**复制 V2Ray / Base64 链接**（`?target=v2ray`）、**复制链接**（基础订阅 URL） |
| 账号摘要 | 流量使用与剩余、到期时间、上传 / 下载、IP 限制、剩余天数等 |
| 节点列表 | 每条来自分享链接列表的节点显示协议徽章、链接名称与元信息、单条复制按钮和原始 URI 文本，并提供「全部复制」按钮 |
| 流量趋势 | 可折叠的历史流量卡片，时间范围按钮为 `1h`、`24h`（默认选中）、`7d`、`30d`，数据接口为 `HistoryURL`，见 [流量历史与实时速率](./traffic-history) |

节点列表的数据来源是 `GenerateUserBase64Subscription` 解码出的分享链接。因此**没有分享 URI 的协议（如 Naive、HTTP、SOCKS）不会出现在信息页的节点列表里**，即使这些协议能够正常出现在 `?target=mihomo` 的 YAML 中。

页面的 CSP 响应头按当次响应为内联脚本生成 sha256 哈希，**不使用** `unsafe-inline`，因此内置页面与自定义主题的内联脚本均可执行。

### 界面语言

信息页内置中文与 English 两套文案，显示语言按以下顺序决定：

1. URL 参数 `?lang=zh` 或 `?lang=en`，优先级最高。
2. 浏览器本地存储键 `3m-ui-sub-lang`，点击语言按钮时写入。
3. 浏览器 `navigator.language`（或 `userLanguage`），以 `zh` 开头视为中文，其余视为英文。

`?lang=` 由前端脚本读取，指定语言时建议与 `?html=1` 一起使用：

`https://<面板域名>/api/v1/client/sub/<token>?html=1&lang=en`

只有 `zh` 和 `en` 会被接受，其他值被忽略并继续按后续规则判断。点击头部的语言按钮会立即切换当前页面语言并写入本地存储，但下次重新打开带 `?lang=` 的地址时仍以参数为准；若希望手动选择长期保留，请访问不带 `?lang=` 的地址。

### 一键导入（deep-link）

内置模板渲染的两个 deep-link 如下：

| 按钮（英文文案 / 中文文案） | 链接形式（`base` 为基础订阅 URL） | 内部订阅参数 |
|------------------------------|-----------------------------------|--------------|
| One-tap import Clash / Mihomo / 一键导入 Clash / Mihomo | `clash://install-config?url=<url.QueryEscape(base + "?target=clash")>` | `?target=clash` |
| One-tap import Shadowrocket / 一键导入 Shadowrocket（小火箭） | `shadowrocket://add/<url.QueryEscape(base + "?target=shadowrocket")>` | `?target=shadowrocket` |

两个链接都以普通 `<a href>` 输出，JavaScript 不可用时点击同样有效（只少了提示 toast）。`SingboxDeepLink` 字段（`sing-box://import-remote?url=...&target=singbox` 形态，内层参数同样编码）仍存在于 ViewModel 中供自定义模板使用，但内置 HTML 不渲染 sing-box 按钮。sing-box 客户端可以手动粘贴 `?target=singbox` 链接。

### 公告区块

公告在「系统设置 → 订阅页 → 公告区块」中维护，每行一条。解析规则（`parseNotices`）如下：

```
日期|标题|详情
*日期|标题|详情
|标题|详情
```

- 行首的 `*` 表示置顶（解析时去掉 `*` 并去除前后空白），**不需要方括号**；不要写成 `[*]`。
- 每行按 `|` 最多切分为 3 段：3 段时依次为日期、标题、详情；2 段时依次为日期、标题（不是标题和详情）；1 段时作为标题。日期可留空写成 `|标题|详情`。
- 空行以及去除首尾空白后以 `#` 开头的行会被跳过；标题和详情同时为空时该行不显示。
- 最多保留前 **20** 条。每段先去除换行和制表符等空白，再按 Unicode 字符数截断：日期最多 24 字、标题最多 120 字、详情最多 500 字。

旧的单条「订阅公告」（`Announce`）作为兜底：当公告区块为空且旧公告非空时，旧公告会作为一条置顶标题项显示（不带详情段）。

### 订阅页设置与自定义模板

「系统设置 → 订阅页」下与信息页相关的项：

| 设置 | 说明 |
|------|------|
| 页面标题 | 信息页标题；自定义标题同时影响 `Profile-Title` 响应头，留空或默认值时 `Profile-Title` 回落到用户备注或用户名 |
| 支持链接 | 写入响应头 `Support-Url`；内置 HTML 不渲染该链接，自定义模板可通过 `SubSupportURL` 读取 |
| 订阅公告 | 单条旧公告，同时写入响应头 `Announce` 并作为公告区块兜底 |
| 公告区块 | 多条公告文本，格式见上一节 |
| 加密 URI 列表 | 控制 `target=uri` / `raw` 默认是否输出 Base64，默认开启 |
| 订阅页模板 | 自定义模板目录（`theme_dir`），留空使用内置模板 |

自定义模板目录必须是 `/var/lib/3m-ui/themes`、`/etc/3m-ui/themes` 或 `/usr/local/share/3m-ui/themes` 三者之一的绝对子目录（`sanitizeThemeDir` 与 `allowedThemeRoots` 会拒绝其他路径）。面板在该目录中按顺序查找 `index.html`、`sub.html`，找到后用 Go `html/template` 直接加载并以 `ViewModel` 执行；目录为空或未找到这两个文件时回落到内置模板。

ViewModel 为增量扩展：除旧字段外还包含 `URIItems`（`Name`、`Meta`、`Protocol`、`ProtocolKey`、`URI`、`Index`）、`Notices`、`SubShadowrocketURL`、`ShadowrocketDeepLink`、`SingboxDeepLink`、`HistoryURL` 等字段，可供自定义模板直接使用。`HistoryURL` 已包含当前用户的订阅 token，模板可直接请求，返回结构与面板历史接口一致。
