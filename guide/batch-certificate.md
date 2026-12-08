---
title: 批量应用节点证书
---

# 批量应用节点证书

在节点列表中选中多行后，点击「应用证书」，可以把同一套证书和私钥一次写入多个 Listener。适用于已启用 TLS 的节点，以及 TUIC、Hysteria2、AnyTLS 等原生使用 TLS 的协议。

## 工作方式

- 只更新**选中的** Listener，其他节点不变。
- 面板将 `certificate` 和 `private-key` 写入各节点的配置 JSON，生成、校验并应用配置后由 Mihomo 重载。
- 应用时按「同目录 fullchain → 同目录 ca/chain → AIA 签发者」的顺序**自动补齐证书链**，详见 [面板 SSL / ACME](./ssl-cert) 中的「证书链补全」。
- 分享链和订阅据此解析 SNI。正式证书补齐链路后不再需要 `skip-cert-verify`，自签证书、无证书（IP 入口）、Reality 或显式设置时仍会带上。
- 协议本身没有 `certificate` 或 `private-key` 字段时（ShadowQUIC、Shadowsocks、Snell、mieru、sudoku），该节点会被跳过并列入 `skipped`，不计为失败。ShadowQUIC 由 QUIC 自带加密，伪装握手走 `jls-upstream.addr`；Shadowsocks 和 Snell 的 TLS 由 shadow-tls、res-tls、jls-config 等包装层提供，都不读取证书。
- 纯 REALITY 节点允许这两个字段，但生成配置时会被移除，因为 REALITY 使用目标站点的证书，不需要本地证书。

## API

`POST /api/v1/nodes/batch/certificate`（管理员 JWT）

```json
{
  "ids": [1, 2, 3],
  "certificate": "-----BEGIN CERTIFICATE-----...",
  "private_key": "-----BEGIN PRIVATE KEY-----...",
  "cert_file": "/etc/letsencrypt/live/example.com/fullchain.pem",
  "key_file": "/etc/letsencrypt/live/example.com/privkey.pem",
  "from_panel_ssl": false
}
```

以下三种方式任选其一：

- 直接传入 PEM 字符串。
- 同时提供证书与私钥的**文件路径**，允许的目录包括 `/etc/letsencrypt/`、`/var/lib/3m-ui/` 等。
- `from_panel_ssl: true`，使用面板 SSL 中配置的手动证书路径。

响应示例：

```json
{
  "updated": [1, 2],
  "skipped": [{ "id": 3, "name": "节点5", "protocol": "shadowquic", "reason": "protocol_does_not_use_certificate" }],
  "failed": [{ "id": 4, "name": "...", "error": "..." }]
}
```

`skipped` 表示协议没有证书字段，节点配置未被修改；`failed` 表示写入或校验失败。

## 要求

- 有效的证书和私钥 PEM，或面板能够读取的文件路径。
- Listener 的协议必须提供 `certificate` 和 `private-key` 字段，没有这两个字段的协议会被跳过，不会报错。

## 与面板 SSL 的关系

面板自身的 HTTPS 见 [面板 SSL / ACME](./ssl-cert)。批量证书针对的是**节点入站**使用的证书，两者相互独立，只有 `from_panel_ssl: true` 时会复用面板手动证书的路径。

## 应用后

1. 依次执行「生成 → 校验 → 应用」，使内核重载。
2. 在客户端刷新订阅，以取得新的 SNI 和证书校验结果。
