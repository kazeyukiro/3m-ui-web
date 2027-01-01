---
title: 路由规则
description: 3m-ui · 路由规则
---

# 路由规则

「路由规则」页面分两个范围：

| 标签 | 存储 | 作用 |
|------|------|------|
| **客户端订阅** | `visual-config` | 只写入用户订阅的 Mihomo/Clash YAML（`proxy-groups` / `rules`）。 |
| **服务端出站** | `server-routing` | 写入面板 Mihomo 进程，决定流量到达节点后的出口。 |

## 批量导入规则

两个范围共用规则编辑器右上角的「批量导入」。

1. 每行一条规则；`#` 开头为注释，空行跳过。
2. 「解析预览」由后端按 [mihomo 官方规则文档](https://wiki.metacubex.one/config/rules) 逐行校验，未知类型直接报错，不做猜测：
   - 合法规则归一化显示，例如 `GEOIP,CN` 变为 `GEOIP,cn`、裸 IP 补上 `/32`、`NETWORK,udp` 变为 `NETWORK,UDP`。
   - 非法行标出行号与原因，其余行照常解析。
   - 同批重复条目自动去除。
3. 确认后规则追加到末尾 MATCH 之前；置于其后永不命中。与现有规则重复的条目跳过并提示。

单次导入上限 5000 条。规则目标（`PROXY`、策略组名等）必须存在，拼写错误在生成并应用时被内核拒绝。

规则类型与参数以官方文档为准，共 37 种，含 `AND`、`OR`、`NOT`、`SUB-RULE` 等逻辑规则；`no-resolve`、`src` 仅用于针对目标 IP 的规则，如 `IP-CIDR`、`IP-SUFFIX`、`GEOIP`、`IP-ASN`、`RULE-SET`。预览接口 `POST /api/v1/config/rules/parse` 不写入数据库。

::: warning RULE-SET 注意事项
`RULE-SET,<名称>,<出站>` 引用同一份配置内的 rule-provider。服务端出站范围需先在下方「规则集（rule-providers）」定义同名 provider，随「保存 → 生成并应用」生效。客户端订阅生成器只产出 `rules` 段，不产出 `rule-providers`；客户端范围使用该规则时，客户端配置中必须已有同名 provider，否则内核报 `rule set [<名称>] not found`。这是 mihomo 的行为，与导入校验无关。
:::

## 客户端订阅

- 社区模板（YiXuan、echs、AIsouler 等）覆盖规则与策略组，不在其后追加。
- 保存后需在客户端更新订阅。
- 规则不合并进服务器上的 `config.yaml`。

使用 GEOSITE 或 GEOIP 规则前，需在「系统设置 → 反代与 Geo」更新 Geo 数据。

## 服务端出站

该范围不提供客户端社区模板。注册 WARP 后，可用 WARP 域名列表配合自定义规则，默认规则仍为 `MATCH,DIRECT`。

规则指向的出站（代理节点）在 [出站管理](./outbounds.md) 维护，本页只负责将其选为规则目标。服务端内核 DNS 行为见 [DNS 设置](./dns.md)。

## 服务端出站说明

该范围决定流量到达本机 Listener 后从哪里离开 VPS。

- 默认规则 `MATCH,DIRECT`，与历史行为一致，所有流量从本机直连出网。
- 可添加 Mihomo 规则及可选的 `proxies`、`proxy-groups`，例如把设置中注册的 WARP 出站写入配置。
- 修改后执行「保存 → 生成并应用」重新加载内核。
- 接口 `GET/PUT /api/v1/config/server-routing`，请求体示例：`{ "proxies": [], "proxyGroups": [], "rules": ["MATCH,DIRECT"], "warpDomains": [], "ruleProviders": [] }`。
- 规则列表缺 `MATCH,...` 时，面板自动补上 `MATCH,DIRECT`。

服务端使用 GEOIP 或 GEOSITE 同样需本机 Geo 数据。

## 配置引擎

「生成并应用」重建 Listener 并应用服务端出站规则；客户端社区模板只影响订阅。

WARP 一键注册位于「系统设置 → 反代与 Geo」，见 [WARP](./warp.md)。


## 规则集 (rule-providers)

服务端出站支持 Mihomo `rule-providers`（[官方文档](https://wiki.metacubex.one/config/rule-providers/)）。

1. 在「路由规则 → 服务端出站 → 规则集」点击「添加规则集」，type 可选 `http`、`file`、`inline`，behavior 与 format 按官方文档填写。
2. 执行「保存 → 生成并应用」，`rule-providers:` 写入服务配置，默认 path 为 `./rule-providers/{name}.{format}`。
3. 规则中引用：`RULE-SET,<名称>,<出站>`。
4. 热更新：调用内核 `PUT /providers/rules/{name}` 刷新该 rule-set。

相关接口：`server-routing` 的 `ruleProviders` 字段；`PUT /api/v1/config/rule-providers/{name}/update`；`GET /api/v1/config/rule-providers/status`。
