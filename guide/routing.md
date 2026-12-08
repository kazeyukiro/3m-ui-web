---
title: 路由规则
description: 3m-ui · 路由规则
---

# 路由规则

「路由规则」页面包含两个范围：

| 标签 | 存储 | 作用 |
|------|------|------|
| **客户端订阅** | `visual-config` | 只写入用户的 Mihomo/Clash **订阅** YAML（`proxy-groups` / `rules`）。 |
| **服务端出站** | `server-routing` | 写入**面板 Mihomo 进程**，决定用户流量到达节点之后的出口。 |

## 批量导入规则

两个范围共用规则编辑器右上角的「批量导入」。

1. 粘贴规则，每行一条，`#` 开头的行是注释，空行会被跳过。
2. 点击「解析预览」，后端按 [mihomo 官方规则文档](https://wiki.metacubex.one/config/rules) 逐行校验，无法识别的类型会直接报错，不做猜测：
   - 合法规则会归一化后显示在预览中，例如 `GEOIP,CN` 变为 `GEOIP,cn`、裸 IP 补上 `/32`、`NETWORK,udp` 变为 `NETWORK,UDP`。
   - 非法行会标出行号和原因，其余行照常解析。
   - 同一批中重复的条目会自动去除。
3. 确认后，规则会追加到末尾的 MATCH 之前；置于 MATCH 之后的规则永远不会命中。与现有规则重复的条目会跳过并给出提示。

单次导入上限为 **5000** 条。规则目标（`PROXY`、策略组名等）必须真实存在，拼写错误会在**生成并应用**时被内核拒绝。

规则类型与参数以官方文档为准，共 37 种类型，包括 `AND`、`OR`、`NOT`、`SUB-RULE` 等逻辑规则；`no-resolve` 和 `src` 参数只接受于针对目标 IP 的规则，例如 `IP-CIDR`、`IP-SUFFIX`、`GEOIP`、`IP-ASN`、`RULE-SET`。预览接口为 `POST /api/v1/config/rules/parse`，不写入数据库。

::: warning RULE-SET 注意事项
`RULE-SET,<名称>,<出站>` 引用**同一份配置内**的 rule-provider。在服务端出站范围使用时，应在下方「规则集（rule-providers）」中定义同名 provider，随「保存 → 生成并应用」生效。客户端订阅生成器只产出 `rules` 段，不产出 `rule-providers`；若在客户端范围使用该规则，客户端自身的配置中必须已经定义同名 provider，否则内核会报 `rule set [<名称>] not found`。这是 mihomo 的行为，与导入校验无关。
:::

## 客户端订阅

- 社区模板（YiXuan、echs、AIsouler 等）会覆盖规则与策略组，而不是在其后追加。
- 保存后需要在客户端更新订阅。
- 这些规则不会合并进服务器上的 `config.yaml`。

使用 GEOSITE 或 GEOIP 规则前，请在「系统设置 → 反代与 Geo」中更新 Geo 数据。

## 服务端出站

该范围不提供客户端社区模板。在设置中注册 WARP 后，可以通过 WARP 域名列表配合自定义规则使用，默认规则仍为 `MATCH,DIRECT`。

规则指向的出站（代理节点）在 [出站管理](./outbounds.md) 中维护，本页只负责把它们选定为规则目标。服务端内核的 DNS 行为见 [DNS 设置](./dns.md)。

## 服务端出站说明

这一范围决定流量到达本机 Listener 之后**从哪里离开 VPS**。

- 默认规则为 `MATCH,DIRECT`，与历史行为一致，即所有流量从本机直连出网。
- 可以添加 Mihomo 规则，以及可选的 `proxies` 和 `proxy-groups`，例如把设置中注册的 WARP 出站写入配置。
- 修改后执行「保存 → 生成并应用」，使内核重新加载。
- 接口为 `GET/PUT /api/v1/config/server-routing`，请求体示例：`{ "proxies": [], "proxyGroups": [], "rules": ["MATCH,DIRECT"], "warpDomains": [], "ruleProviders": [] }`。
- 规则列表中没有 `MATCH,...` 时，面板会自动补上 `MATCH,DIRECT`。

服务端使用 GEOIP 或 GEOSITE 时，同样需要本机具备 Geo 数据。

## 配置引擎

「生成并应用」会重建 Listener，并应用**服务端出站**规则；客户端社区模板仍然只影响订阅。

WARP 的一键注册位于「系统设置 → 反代与 Geo」，见 [WARP](./warp.md)。


## 规则集 (rule-providers)

服务端出站支持配置 Mihomo 的 **`rule-providers`**（[官方文档](https://wiki.metacubex.one/config/rule-providers/)）。

1. 在「路由规则 → 服务端出站 → 规则集」中点击「添加规则集」，type 可选 `http`、`file`、`inline`，behavior 与 format 按官方文档填写。
2. 执行「保存 → 生成并应用」，`rule-providers:` 会写入服务配置，默认 path 为 `./rule-providers/{name}.{format}`。
3. 在规则中引用：`RULE-SET,<名称>,<出站>`。
4. 热更新：调用内核的 `PUT /providers/rules/{name}` 刷新该 rule-set。

相关接口：`server-routing` 中的 `ruleProviders` 字段；`PUT /api/v1/config/rule-providers/{name}/update`；`GET /api/v1/config/rule-providers/status`。
