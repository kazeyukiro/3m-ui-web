---
title: 分享 / 订阅
description: 3m-ui · 分享 / 订阅
---

# 分享 / 订阅

「分享 / 订阅」页面以用户为单位组织。选定用户后有订阅（`?tab=sub`）和单节点 URI（`?tab=uri`）两个页签，选择结果写入 `?user=<id>`，可以直接用链接打开对应视图。

## 订阅页签

订阅页签列出该用户可用的订阅链接，均可复制或生成二维码，格式包括 `Mihomo / Clash YAML`、`V2Ray / Base64`、`Sing-box JSON`、`Loon`、`Surge`、`Quantumult X 配置（导入配置）`、`Quantumult X 节点订阅（添加订阅）`，以及 `?html=1` 的订阅信息页。

Quantumult X 的两个链接输出相同的节点行，区别在于段头：`?target=quanx` 以 `[server_local]` 开头，用于「导入配置」；`?target=qx-nodes` 不带段头，用于「添加节点订阅」的远端资源，带段头会被判定为 `Response invalid`。

格式由 `?target=` 指定；省略该参数时按 `User-Agent` 自动选择：Clash/Mihomo 返回 YAML，v2rayNG 返回 Base64，sing-box 返回 JSON，Loon、Surge、Quantumult X 返回各自的原生格式，其中 Quantumult X 返回带 `[server_local]` 段头的节点段。响应头通过 `Subscription-Userinfo` 携带流量与到期信息。

## URI 页签

URI 页签展开该用户已绑定的节点，按需调用 `GET /api/v1/nodes/{id}/uri` 获取分享 URI，第一个 URI 附带二维码；未绑定节点时，页面会提示先到用户管理完成绑定。绑定列表由 `GET /api/v1/users/{id}/nodes` 提供。

## 其他操作

- 导出全部订阅链接：`GET /api/v1/users/export-links`，以 TSV 格式将用户名、分组和订阅地址复制到剪贴板。
- 刷新列表或轮换订阅 Token：`POST /api/v1/users/{id}/subscription/rotate`。

分享链接与 URI 都包含凭证，等同于账号密钥，不应公开传播。
