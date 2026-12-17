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

- 确认面板端口处于监听状态，且未被防火墙拦截。
- 修改密码后使用新密码登录。修改密码、启用或停用 TOTP、执行 `reset-admin` 都会轮换 `session_version`，其他设备上的旧会话因 `401` 失效，需要重新登录。
- 从旧版本升级后浏览器反复要求登录：旧版本把会话存放在 `sessionStorage`，新版本只使用 `HttpOnly` Cookie，重新登录一次即可恢复。
- 应用 listener 时提示 Mihomo 配置校验错误：修正字段后重新应用。
- 创建或删除节点时提示网络错误，但列表已经变化：面板先写数据库，再在后台应用 Mihomo 配置，刷新列表并等待 1–2 秒即可。这属于预期行为，不是保存失败。
- 磁盘已满或 `/var/lib/3m-ui/backups` 过大：安装快照会持续累积，可在 **系统设置 → 安全与备份** 中处理，或调用 `POST /system/backups/cleanup`，详见 [备份与恢复](./backup-restore)。
- 更新发生回滚：更新器在停止正在运行的核心之前，会校验候选可执行文件、版本和当前配置；切换失败时恢复原有二进制与运行状态。失败阶段与错误信息见 `GET /api/v1/mihomo/update`。
- SSL 配置失败：检查 80/443 端口、域名解析，以及 IP 模式与域名模式是否用错。

## Web UI 不可达 —— SSH 救援

由于面板绑定到 `127.0.0.1`、端口填写错误或 SSL 配置损坏而无法访问 Web UI 时，可通过 SSH 登录并运行 `3m-ui reset-config`，回退到安全默认值。面板会以纯 HTTP 模式重启，之后可以在浏览器中重新配置。

### 快速救援（最常见）

```bash
sudo 3m-ui reset-config --panel --yes
# 停止服务 → 清除 server.listen + 关闭 SSL → 以 HTTP 模式重启
```

随后打开 `http://<server-ip>:<port>/`（注意是 HTTP 而非 HTTPS），在界面中重新配置 SSL、`public_url` 和 access_profile。**SSL 配置错误不需要重装系统。**

### 作用域参数

| 参数 | 重置内容 |
| --- | --- |
| `--panel`（默认） | 重置 `server.listen`（改为 `:<port>`）并关闭 ACME/SSL，端口保留。 |
| `--access` | 清除所有 listener 的 `public_host`、`access_sni` 和 `access_alpn`。 |
| `--public` | 清除 `server.public_url`，订阅链接回退到请求的 host。 |
| `--all` | 同时应用上述三个作用域。 |
| `--yes` / `-y` | 跳过交互式的 `y/N` 确认，供救援脚本使用。 |

### 交互式菜单

```bash
sudo 3m-ui        # 打开菜单，选择第 16 项
```

菜单会引导选择作用域（1/2/3）并请求确认，随后停止服务、执行二进制并重启面板。

### 不会触碰的内容

- 用户、listener、流量记录和凭据。
- SSL 域名与证书路径：只会翻转 `Enabled` 开关，修复底层问题后可从界面重新启用。
- 服务端口：保留原值，SSH 救援时无需再查看 YAML。

### 救援后重新启用 SSL

通过 HTTP 打开面板，进入「系统设置 → 证书 / SSL」，修复底层问题（例如域名填写错误、80/443 不可达），然后重新打开 SSL 开关。此前保存的域名和证书文件仍在数据库中，只需切换开关。
