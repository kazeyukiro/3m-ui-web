---
title: DNS 设置
description: 3m-ui · 服务端 Mihomo 内核的 DNS 控制
---

# DNS 设置

「DNS 设置」只管理面板 Mihomo 内核的域名解析，改动不会影响客户端订阅。配置入口为「配置引擎 → 通用内核设置 → DNS 设置」。

## 保存与生效

1. 修改后点击「保存通用设置」，写入面板数据库。
2. 再点击「生成并应用」，使内核重新加载。

仅保存不会改变正在运行的内核，页面会提示继续完成生成、校验和应用。

## 默认关闭（升级请注意）

全新安装的 DNS 处于关闭状态，「启用 DNS」保持默认值，生成的配置中为 `dns: {enable: false}`。

::: warning 升级前请了解
- 本功能上线之前，生成配置中的 DNS 段来自默认模板，即开启状态加 `fake-ip` 与内置解析服务器。
- 上线之后，DNS 由这里的设置决定，默认关闭。
- 此前已在面板保存过 DNS 的，会按保存的值生成，不会被动改为关闭。
:::

需要 `fake-ip`、`nameserver-policy`、`fallback`、`respect-rules` 等能力时（例如依赖域名分流、需要指定解析服务器的规则），应手动打开开关并按需填写。已经启用 **WARP 域名分流或全局分流** 的环境不受影响，详见下文「与其他配置的关系」。

首次打开表单时的默认值为：关闭、`fake-ip`、`0.0.0.0:1053`，主要解析服务器为 `quic://unfiltered.adguard-dns.com`、`https://cloudflare-dns.com/dns-query`、`tls://8.8.8.8` 和 `9.9.9.10`。留空的字段一律使用内核默认值。

## 字段

### 基础

| 界面字段 | YAML 键 | 取值 |
|---|---|---|
| 启用 DNS | `enable` | 开 / 关 |
| 监听地址 | `listen` | `host:port`，如 `0.0.0.0:1053`；留空用内核默认 |
| DNS 处理模式 | `enhanced-mode` | `redir-host` / `fake-ip` |
| 解析 IPv6（AAAA） | `ipv6` | 启用 / 禁用 / 内核默认 |
| 缓存算法 | `cache-algorithm` | `lru` / `arc` |
| DoH 优先使用 HTTP/3 | `prefer-h3` | 启用 / 禁用 / 内核默认 |
| 使用配置中的 hosts | `use-hosts` | 启用 / 禁用 / 内核默认 |
| 使用系统 hosts | `use-system-hosts` | 启用 / 禁用 / 内核默认 |
| DNS 遵循路由规则 | `respect-rules` | 启用 / 禁用 / 内核默认 |

### 解析服务器（每行一条）

| 界面字段 | YAML 键 | 说明 |
|---|---|---|
| 引导解析服务器 | `default-nameserver` | 填写 IP 地址，用于解析 DNS 服务器自身的域名，支持加密 DNS。 |
| 主要解析服务器 | `nameserver` | 支持 UDP、TCP、DoT、DoH、DoQ 以及 `system`、`DHCP`；`#proxy` 和 `&参数` 直接写在地址中。 |
| 后备解析服务器 | `fallback` | 配合后备解析筛选使用。 |
| 代理节点域名解析服务器 | `proxy-server-nameserver` | 用于解析代理节点的域名，开启 `respect-rules` 时必填。 |
| 直连出口解析服务器 | `direct-nameserver` | 直连流量使用的解析服务器。 |
| 直连解析遵循 nameserver-policy | `direct-nameserver-follow-policy` | 启用 / 禁用 / 内核默认。 |

### 域名解析策略

| 界面字段 | YAML 键 | 说明 |
|---|---|---|
| 域名解析服务器策略 | `nameserver-policy` | 域名、`geosite:` 或 `rule-set:` 映射到解析服务器，可以指定多个。 |
| 代理节点域名解析策略 | `proxy-server-nameserver-policy` | 需要同时配置 `proxy-server-nameserver`。 |

### Fake-IP

| 界面字段 | YAML 键 | 取值 |
|---|---|---|
| Fake-IP IPv4 地址段 | `fake-ip-range` | CIDR 格式，例如 `198.18.0.1/16`。 |
| Fake-IP IPv6 地址段 | `fake-ip-range6` | CIDR 格式，例如 `fdfe:dcba:9876::1/64`。 |
| Fake-IP 筛选模式 | `fake-ip-filter-mode` | `blacklist` / `whitelist` / `rule` |
| Fake-IP 筛选条目 | `fake-ip-filter` | 每行一条；`rule` 模式下填写 `DOMAIN,example.com,real-ip`、`MATCH,fake-ip` 这类规则。 |
| 不记录 Fake-IP 映射 | `fake-ip-disable-mapping` | 启用 / 禁用 / 内核默认。仅在 `fake-ip` 模式下生效：开启后不建立 IP 到域名的映射缓存，可降低内存占用，依赖该缓存的反查不可用。 |
| Fake-IP TTL（秒） | `fake-ip-ttl` | 留空时使用内核默认值。 |

### 后备解析筛选

| 界面字段 | YAML 键 | 取值 |
|---|---|---|
| 启用 GeoIP 筛选 | `fallback-filter.geoip` | 启用 / 禁用 / 内核默认 |
| 接受解析结果的国家代码 | `fallback-filter.geoip-code` | 例如 `CN`。 |
| 需筛选的 IP 地址段 | `fallback-filter.ipcidr` | 每行一条 CIDR。 |
| 使用后备解析的域名 | `fallback-filter.domain` | 每行一条。 |
| 后备解析 geosite 集合 | `fallback-filter.geosite` | Mihomo 已弃用，新配置请改用 `nameserver-policy`。 |
| 仅在需要时查询后备服务器 | `fallback-lazy-query` | 启用 / 禁用 / 内核默认 |

## 校验规则

保存时后端会做校验，不合法时返回 400 并指出具体字段：

- `enhanced-mode` 只能是 `fake-ip` 或 `redir-host`，`cache-algorithm` 只能是 `lru` 或 `arc`，`fake-ip-filter-mode` 只能是 `blacklist`、`whitelist` 或 `rule`。
- `listen` 必须是 `host:port` 格式，端口范围为 1–65535。
- `fake-ip-range` 和 `fake-ip-range6` 必须是对应 IP 版本的合法 CIDR。
- 解析策略的每条记录都必须包含域名和解析服务器，后者可以是字符串或非空列表。
- 开启 `respect-rules` 时必须填写 `proxy-server-nameserver`。
- `fallback-filter.ipcidr` 的每条记录都必须是合法 CIDR。

## 与其他配置的关系

- 覆盖自定义片段中的 DNS：已保存的面板 DNS 优先于自定义配置片段里的 `dns:`，与片段顺序无关。片段中手写的 DNS 会被静默丢弃，需要它在服务端生效时，应把内容填写到这里。
- WARP 会强制开启 DNS：启用 WARP 域名分流或全局分流后，生成配置会强制开启 DNS，即使此处的开关处于关闭状态。
- 不进入客户端订阅：服务端的 DNS 设置不会写入用户订阅，订阅中的 DNS 仍由订阅侧的配置决定。

## 相关

- 出站节点决定服务端流量的去向，见 [出站管理](./outbounds.md)。
- 服务端规则与 WARP 见 [路由规则](./routing.md) 和 [WARP](./warp.md)。
