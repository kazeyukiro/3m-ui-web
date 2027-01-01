---
title: 分享 / 订阅
description: 3m-ui · 分享 / 订阅
---

# 分享 / 订阅

「分享 / 订阅」页按用户组织。选定用户后有订阅（`?tab=sub`）与单节点 URI（`?tab=uri`）页签；当前用户与页签记录在 `?user=<id>&tab=...`，可直接用链接打开对应视图（`tab` 仅 `sub` 或 `uri`，缺省 `sub`）。

## 订阅页签

订阅页签用 `CopyField` 列出以下地址（标签按当前语言词条，英文缺省如下）：

| 输入框内容 | 链接形式 | 是否直接显示二维码 |
|------------|----------|--------------------|
| `Mihomo / Clash YAML` | 基础订阅 URL（不带 `target`） | 是（`qr`） |
| Shadowrocket 订阅（中文「Shadowrocket（小火箭）订阅」，英文 `Shadowrocket subscription`） | `?target=shadowrocket` | 是（`qr`），二维码下方有「一键导入 Shadowrocket」（英文 `Import into Shadowrocket`）按钮，指向 `shadowrocket://add/<经 URL 编码的该订阅地址>` |
| `V2Ray / Base64` | `?target=v2ray` | 否 |
| `Sing-box JSON` | `?target=singbox` | 否 |
| `Loon` | `?target=loon` | 否 |
| `Surge` | `?target=surge` | 否 |
| `Quantumult X` | `?target=quanx` | 否 |
| `Subscription info page (HTML)`（中文 `share.subHtml` 词条） | `?html=1` | 否 |

每个 `CopyField` 为只读输入框加复制按钮；带 `qr` 的项在输入框下方渲染 160px 二维码，无独立开关。Quantumult X 仅有 `?target=quanx` 一个入口（输出 `[server_local]` 段），不存在 `?target=qx-nodes` 链接。

基础地址 `shareUrl` 取自用户信息接口的订阅 URL；带 `?target=` 的在 `shareUrl` 后拼接 `?target=<值>`（已有查询参数用 `&target=`）。

格式由 `?target=` 指定，省略按 `User-Agent` 选择（含 Shadowrocket 识别为 YAML 订阅）。订阅响应通过 `Subscription-Userinfo` 携带流量与到期信息，规则见 [订阅格式与 target](./subscription-formats)。

## URI 页签

URI 页签列出该用户绑定的节点（`GET /api/v1/users/{id}/nodes`）。展开节点时按需调用 `GET /api/v1/nodes/{id}/uri` 获取分享链接；每个 URI 渲染为带复制按钮的输入框，第一个下方有二维码。未绑定节点时提示先在「用户管理」绑定。

Naive 等无分享 URI 的协议，`/uri` 的 `uris` 为空；页签不展示 `client_yaml`，而是显示接口提示（`hint`，无凭证时为 `no active users bound to this listener; bind users in User Management`，其余为空 URI 时为 `could not build share links for this protocol/config`）。需查看 `client_yaml` 或手填参数时直接调用接口。

## 其他操作

- 导出全部订阅链接：右上角按钮调用 `GET /api/v1/users/export-links`。接口返回 JSON（`{"items": [...], "count": N}`，每个 item 含 `id`、`username`、`remark`、`group`、`tags`、`enabled`、`sub_token` 及 `subscription`、`subscription_clash`、`subscription_v2ray`、`subscription_shadowrocket`、`subscription_singbox` 五个订阅 URL，不含 Loon/Surge/QuanX 链接）。前端取 `username`、`group`（空值转空串）与 `subscription` 三列，用制表符拼成 TSV 复制到剪贴板并提示条数（`count`）。「导出」调用接口时不传当前筛选条件（`exportUserLinks()` 无参调用），导出全部用户。
- 轮换订阅 Token：调用 `POST /api/v1/users/{id}/subscription/rotate` 生成新 `sub_token` 并刷新列表，旧地址随即失效。

分享链接与 URI 含凭证，等同账号密钥，勿公开传播。
