---
title: 批量应用节点证书
---

# 批量应用节点证书

在节点列表中选中多行后点击「应用证书」，将同一套证书和私钥写入多个 Listener。适用于已启用 TLS 的节点及 TUIC、Hysteria2、AnyTLS 等原生 TLS 协议。

## 工作方式

- 只更新选中的 Listener，其他节点不变。
- 面板将 `certificate` 和 `private-key` 写入各节点配置 JSON，生成、校验并应用后由 Mihomo 重载。
- 应用时按「同目录 fullchain → 同目录 ca/chain → AIA 签发者」自动补链，详见 [面板 SSL / ACME](./ssl-cert) 的「证书链补全」。
- 分享链和订阅据此解析 SNI；正式证书补齐链路后无需 `skip-cert-verify`，自签证书、无证书（IP 入口）、Reality 或显式设置仍会带上。
- 协议无 `certificate` 或 `private-key` 字段时（ShadowQUIC、Shadowsocks、Snell、mieru、sudoku），节点会被跳过并列入 `skipped`，不计为失败。ShadowQUIC 由 QUIC 自带加密，伪装握手走 `jls-upstream.addr`；Shadowsocks 与 Snell 的 TLS 由 shadow-tls、res-tls、jls-config 等包装层提供，均不读取证书。
- 纯 REALITY 节点允许这两个字段，但生成配置时移除，因其使用目标站点证书，无需本地证书。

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

三种方式任选其一：

- 直接传入 PEM 字符串。
- 同时提供证书与私钥的文件路径，可用目录包括 `/etc/letsencrypt/`、`/var/lib/3m-ui/` 等。
- `from_panel_ssl: true`，使用面板 SSL 配置的手动证书路径。

响应示例：

```json
{
  "updated": [1, 2],
  "skipped": [{ "id": 3, "name": "节点5", "protocol": "shadowquic", "reason": "protocol_does_not_use_certificate" }],
  "failed": [{ "id": 4, "name": "...", "error": "..." }]
}
```

`skipped` 表示协议无证书字段、节点配置未修改；`failed` 表示写入或校验失败。

## 要求

- 有效的证书和私钥 PEM，或面板可读取的文件路径。
- Listener 协议必须提供 `certificate` 和 `private-key` 字段；缺少者会被跳过，不报错。

## 与面板 SSL 的关系

面板自身 HTTPS 见 [面板 SSL / ACME](./ssl-cert)。批量证书针对节点入站证书，两者独立，仅 `from_panel_ssl: true` 时复用面板手动证书路径。

## 应用后

1. 依次执行「生成 → 校验 → 应用」，使内核重载。
2. 在客户端刷新订阅，取得新的 SNI 与证书校验结果。
