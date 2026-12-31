---
title: 分享 / 订阅
description: 3m-ui · 分享 / 订阅
---

# 分享 / 订阅

「分享 / 订阅」页面以用户为单位组织。选定用户后有订阅（`?tab=sub`）和单节点 URI（`?tab=uri`）两个页签，当前用户与页签记录在 URL 参数 `?user=<id>&tab=...` 中，可以直接用链接打开对应视图（`tab` 只接受 `sub` 或 `uri`，缺省为 `sub`）。

## 订阅页签

订阅页签通过 `CopyField` 组件列出以下订阅地址（省略的标签会按当前语言词条显示，英文缺省标签如下）：

| 输入框内容 | 链接形式 | 是否直接显示二维码 |
|------------|----------|--------------------|
| `Mihomo / Clash YAML` | 基础订阅 URL（不带 `target`） | 是（`qr`） |
| Shadowrocket 订阅（中文「Shadowrocket（小火箭）订阅」，英文 `Shadowrocket subscription`） | `?target=shadowrocket` | 是（`qr`），二维码下方有「一键导入 Shadowrocket」（英文 `Import into Shadowrocket`）按钮，链接为 `shadowrocket://add/<经 URL 编码的该订阅地址>` |
| `V2Ray / Base64` | `?target=v2ray` | 否 |
| `Sing-box JSON` | `?target=singbox` | 否 |
| `Loon` | `?target=loon` | 否 |
| `Surge` | `?target=surge` | 否 |
| `Quantumult X` | `?target=quanx` | 否 |
| `Subscription info page (HTML)`（中文 `share.subHtml` 词条） | `?html=1` | 否 |

每个 `CopyField` 都是只读输入框加复制按钮；带 `qr` 的项在输入框正下方直接渲染一个 160px 的二维码，没有单独的二维码开关按钮。页面上 Quantumult X 只有 `?target=quanx` 一个入口（输出 `[server_local]` 段），不存在 `?target=qx-nodes` 链接。

基础订阅地址 `shareUrl` 取自用户信息接口返回的订阅 URL；带 `?target=` 的链接在 `shareUrl` 上拼接 `?target=<值>`（若已有查询参数则用 `&target=`）。

格式由 `?target=` 指定；省略该参数时按 `User-Agent` 自动选择（包含 Shadowrocket 自动识别为 Base64 订阅）。用户订阅内容响应通过 `Subscription-Userinfo` 携带流量与到期信息，具体规则见 [订阅格式与 target](./subscription-formats)。

## URI 页签

URI 页签列出该用户已绑定的节点（`GET /api/v1/users/{id}/nodes`）。点击展开某个节点时按需调用 `GET /api/v1/nodes/{id}/uri` 获取分享链接；返回的每个 URI 渲染为一个带复制按钮的输入框，第一个 URI 下方同时显示二维码。未绑定节点时，页面提示先在「用户管理」完成绑定。

对于 Naive 等没有分享 URI 的协议，`/uri` 接口返回的 `uris` 数组为空，此时页签不会展示 `client_yaml`，而是显示接口返回的提示（`hint`，无凭证时为 `no active users bound to this listener; bind users in User Management`，其余为空 URI 情况为 `could not build share links for this protocol/config`）。需要查看 `client_yaml` 或手动填写参数时，可直接调用接口获取。

## 其他操作

- **导出全部订阅链接**：页面右上角按钮调用 `GET /api/v1/users/export-links`。该接口本身返回 JSON（`{"items": [...], "count": N}`，每个 item 含 `id`、`username`、`remark`、`group`、`tags`、`enabled`、`sub_token` 以及 `subscription`、`subscription_clash`、`subscription_v2ray`、`subscription_shadowrocket`、`subscription_singbox` 五个订阅 URL，不返回 Loon/Surge/QuanX 链接）。前端拿到 JSON 后提取 `username`、`group`（空值转空字符串）和 `subscription` 三列，用制表符拼接为 TSV 文本复制到剪贴板，并提示导出条数（`count`）。注意「导出」按钮调用接口时未把页面当前筛选条件传入（`exportUserLinks()` 无参调用），导出的是全部用户。
- **轮换订阅 Token**：调用 `POST /api/v1/users/{id}/subscription/rotate` 生成新的 `sub_token` 并刷新列表，旧订阅地址随即失效。

分享链接与 URI 都包含凭证，等同于账号密钥，不应公开传播。
