---
title: 故障排查
description: 3m-ui · 故障排查
---

# 故障排查

```bash
systemctl status 3m-ui
journalctl -u 3m-ui -n 100 --no-pager
```

## 常见症状

- 确认面板端口处于监听且未被防火墙拦截。
- 修改密码后用新密码登录。修改密码、切换 TOTP、执行 `reset-admin` 都会轮换 `session_version`，其他设备旧会话因 `401` 失效，需重新登录。
- 升级后浏览器反复要求登录：旧版本把会话存在 `sessionStorage`，新版本只用 `HttpOnly` Cookie，重新登录一次即恢复。
- 应用 listener 时提示 Mihomo 配置校验错误：修正字段后重新应用。
- 创建或删除节点时提示网络错误，但列表已变化：面板先写数据库，再在后台应用 Mihomo 配置，刷新列表等待 1–2 秒即可。这是预期行为，非保存失败。
- 磁盘已满或 `/var/lib/3m-ui/backups` 过大：安装快照持续累积，可在系统设置 → 安全与备份处理，或调用 `POST /system/backups/cleanup`，详见 [备份与恢复](./backup-restore)。
- 更新回滚：更新器停止运行中的核心前会校验候选可执行文件、版本与当前配置；切换失败时恢复原二进制与运行状态。失败阶段与错误信息见 `GET /api/v1/mihomo/update`。
- SSL 配置失败：检查 80/443 端口、域名解析，以及 IP 模式与域名模式是否混用。

## Web UI 不可达 —— SSH 救援

面板绑定 `127.0.0.1`、端口错误或 SSL 配置损坏导致 Web UI 无法访问时，可 SSH 登录运行 `3m-ui reset-config`，回退到安全默认值。面板以纯 HTTP 模式重启，之后可在浏览器重新配置。

### 快速救援（最常见）

```bash
sudo 3m-ui reset-config --panel --yes
# 停止服务 → 清除 server.listen + 关闭 SSL → 以 HTTP 模式重启
```

随后打开 `http://<server-ip>:<port>/`（HTTP 而非 HTTPS），在界面重新配置 SSL、`public_url` 与 access_profile。SSL 配置错误无需重装系统。

### 作用域参数

| 参数 | 重置内容 |
| --- | --- |
| `--panel`（默认） | 重置 `server.listen`（改为 `:<port>`）并关闭 ACME/SSL，端口保留。 |
| `--access` | 清除所有 listener 的 `public_host`、`access_sni` 和 `access_alpn`。 |
| `--public` | 清除 `server.public_url`，订阅链接回退到请求的 host。 |
| `--all` | 同时应用上述三个作用域。 |
| `--yes` / `-y` | 跳过交互式 `y/N` 确认，供救援脚本使用。 |

### 交互式菜单

```bash
sudo 3m-ui        # 打开菜单，选择第 16 项
```

菜单引导选择作用域（1/2/3）并请求确认，随后停止服务、执行二进制并重启。

### 不会触碰的内容

- 用户、listener、流量记录和凭据。
- SSL 域名与证书路径：只翻转 `Enabled` 开关，修复后可从界面重新启用。
- 服务端口：保留原值，SSH 救援时无需查看 YAML。

### 救援后重新启用 SSL

通过 HTTP 打开面板，进入「系统设置 → 证书 / SSL」，修复底层问题（如域名错误、80/443 不可达）后打开 SSL 开关。此前保存的域名与证书文件仍在数据库中，只需切换。
