---
title: 备份与恢复
description: 3m-ui · 备份与恢复
---

# 备份与恢复

## 面板内备份与恢复

在「系统设置 → 安全与备份」点击「下载备份」可导出 `.zip`，含 SQLite 数据库、Mihomo 配置快照与 meta 信息。「恢复备份」支持上传该 zip 或原始 `.db` 文件。

恢复时面板进程先退出（`os.Exit(0)`），由 systemd 的 `Restart=always` 以新数据库重新启动。网页端轮询 `/api/v1/health`，恢复后自动重载，无需 SSH 手动重启。

替换数据库前，处理函数校验 SQLite 的 magic header（`"SQLite format 3\0"`）；文件损坏或非数据库时返回 HTTP 400，而非 500。陈旧的 `-journal`、`-wal`、`-shm` 辅助文件会自动清理，以免旧数据回滚。

::: danger 备份与恢复
- 备份文件可能包含密钥、Bot Token 和 2FA 配置，应作机密文件保管。
- 恢复后面板自行重启，请等待服务恢复后再登录。
- 在线备份用 SQLite 的 `VACUUM INTO` 生成自包含的一致性快照，无需停止写入；整机恢复前仍建议先用 CLI 创建快照。
:::

## 磁盘安装快照

`3m-ui update` 与安装脚本会在以下目录写入 tarball：

```
/var/lib/3m-ui/backups/

```

该目录可能增长到数 GB。「系统设置 → 安全与备份」列出其中的快照与总大小，支持：

- 删除单个快照。
- 清理：保留最新 *N* 份，或删除早于 *D* 天的条目，两者可同时设置。

清理规则：`keep` 与 `older_than_days` 同设时，最新 `keep` 份始终保留，即使早于天数阈值。按天数删除只作用于 keep 窗口之外的条目，避免全部备份同时过期时一次清空。

### API

```
# 列出磁盘上的备份
curl -H "Authorization: Bearer <token>" \
  https://panel.example.com/api/v1/system/backups

# 清理：保留最近 3 份，同时删除 7 天前的条目
# （AND 语义：最新 3 份即使超过 7 天也会保留）
curl -X POST -H "Authorization: Bearer <token>" -H "Content-Type: application/json" \
  -d '{"keep":3,"older_than_days":7}' \
  https://panel.example.com/api/v1/system/backups/cleanup

# 按名称删除单个快照
curl -X DELETE -H "Authorization: Bearer <token>" \
  https://panel.example.com/api/v1/system/backups/20260920T152614Z-100903.tar.gz

# 配置变更后重启面板（无需 SSH）
curl -X POST -H "Authorization: Bearer <token>" \
  https://panel.example.com/api/v1/system/restart
```

整机恢复还需一并备份 `/etc/3m-ui`、`listener-certs/` 与 `mihomo/`。

## CLI

```bash
3m-ui backup
3m-ui restore <snapshot.tar.gz>
```
