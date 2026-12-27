---
title: 从其他面板迁移
description: 3m-ui · 从其他面板迁移
---

# 从其他面板迁移

3m-ui 可以读取 3x-ui 和 s-ui 导出的备份，将其中的用户与节点追加导入当前面板，用于迁移。

> 导入始终是追加操作，不会替换或覆盖现有数据库。导入开始前会自动生成一份带时间戳的备份。

## 支持的备份

- 3x-ui：经典的 v2 结构（`inbounds.settings.clients`）和拆分为多表的 v3 结构（`client_records` / `client_inbounds`）。
- s-ui：`clients`、`inbounds` 和 `tls` 表。
- 归档文件：原始 `.db`、`.zip`、`.gz`、`.tar.gz`。若上传的是面板自身的备份，会被识别并提示改用「恢复」。
- Xray 配置文件：直接上传 `config.json`（含 `inbounds` 或 `outbounds` 的顶层字段），用于导入服务端出站、策略组和路由规则。

## 能迁移什么

| 项目 | 说明 |
| --- | --- |
| 用户 | 用户名、凭证、流量上限、已用流量、IP 限制、到期时间、启用状态、备注与分组。 |
| 节点 | 协议、端口、监听地址，以及 REALITY、WS、gRPC、XHTTP、TLS 等字段的尽力映射。 |
| 绑定 | 用户与节点之间的关联关系。 |
| 流量 | 上传和下载字节数，以及流量上限。 |
| 服务端出站 | 从 Xray `outbounds` 与 `settings` 中的 `xrayTemplateConfig` 解析代理出站，写入「出站管理」。 |
| 策略组 | Xray `routing.balancers` 映射为 Mihomo 的 `url-test` 或 `load-balance` 组，成员按 selector 前缀匹配。 |
| 路由规则 | 从 Xray `routing.rules` 映射域名、IP、GEOIP、GEOSITE、端口与协议条件；`freedom`、`blackhole` 目标分别写为 `DIRECT`、`REJECT`。 |
| 转换日志 | 记录每条映射、策略近似、改名、跳过与不可表达字段，可在预览与导入结果中查看并下载。 |
| 跳过 | 不支持的协议（如 WireGuard）和无端口入站会列入「跳过」，并说明原因。 |

## 导入步骤

1. 在「系统设置 → 安全与备份」中打开「从其他面板迁移」，选择备份文件。
2. 查看预览，确认来源、用户、节点与绑定数量、警告、被跳过的条目以及待导入的节点列表。
3. 阅读「导入前请阅读」中的四条提示后，点击「确认导入」。
4. 查看结果中的创建数量、冲突改名情况和导入前的备份文件名。
5. 在「入站管理」中逐一核对导入的节点，确认无误后手动启用。

### 导入 Xray 出站与路由

上传 `config.json` 或包含 `xrayTemplateConfig` 的 3x-ui 备份时，预览会额外列出解析出的服务端出站、策略组、路由规则和转换日志。

- 协议地址按 Xray 的实际字段读取：`settings.vnext[].address` 或 `settings.servers[]`，传输字段位于 `streamSettings`，输出使用 Mihomo 的 `ws-opts`、`grpc-opts`、`xhttp-opts`、`reality-opts` 等标准键。VMess 出站显式补齐 `alterId: 0`。
- `routing.balancers` 中 `strategy.type` 为 `random` 或 `leastPing` 时映射为 `url-test`，其余映射为 `load-balance`，并在日志中注明策略差异。
- 路由规则中的端口和 `network` 以 `AND` 条件追加；目标为 `freedom` 或 `blackhole` 时改写为 `DIRECT` 或 `REJECT`。`userEmail`、`inboundTag`、`sourceIP` 等 Mihomo 规则无法直接表达的字段写入转换日志，不静默丢弃。
- 导入的规则插在现有 `MATCH` 规则之前，保证 `MATCH` 仍处于末尾。同名的出站与策略组自动追加 `_imported` 后缀，组内成员引用会同步改写。
- 出站与路由写入数据库后还需执行一次「应用」才会进入运行中的 Mihomo。

预览弹窗和结果弹窗都提供「下载转换日志」，接口为 `GET /api/v1/system/backup/migrate/log`，返回 `migration-conversion-log.txt`。导入结果中的 `outbounds_created`、`rules_created` 与 `conversion_log` 字段可供脚本核对。

## 重要说明

- 导入的节点默认禁用，状态为 `inactive`，避免未经核对的监听直接生效。
- 3x-ui 和 s-ui 分别基于 Xray、sing-box，3m-ui 使用 Mihomo，节点配置只能做尽力映射，必须人工核对。
- s-ui / sing-box 的 Naive 入站按原生 `naive` 类型迁移，不再降级为 `http`：`network` 映射为 Mihomo 的列表形式，`quic_congestion_control` 映射为 `congestion-controller`。源面板证书以文件路径保存，不会导入，启用 QUIC 时由面板自签。
- 订阅链接（`sub_token`）会重新生成，客户端需要重新导入。
- 同名的用户和节点、重复的 UUID 会自动改名或重新生成，不会覆盖原有条目。
- 预览接口不写入数据库；导入接口在单个事务内写入，任一步失败都不会留下不完整的记录。
- 自动备份写入数据库所在目录的 `backups/pre-migration-*.zip`，可用于回滚。

## 恢复入口的防呆

「恢复」会整库替换，误上传其他面板的备份会破坏当前安装。该入口会识别 3x-ui 和 s-ui 的备份并返回 HTTP **400**，提示改用迁移导入。

## API

两个接口都要求管理员 JWT，multipart 字段名均为 `database`。

```
POST /api/v1/system/backup/migrate/preview
POST /api/v1/system/backup/migrate/import
```

预览接口只读，凭证会打码；导入接口只做追加写入。字段定义见 `openapi.yaml` 和设置页返回的预览结果。
