---
title: DNS 设置
description: 3m-ui · 服务端 Mihomo 内核的 DNS 控制
---

# DNS 设置

「DNS 设置」只管理面板 Mihomo 内核的域名解析，不影响客户端订阅。入口：「配置引擎 → 通用内核设置 → DNS 设置」。

## 保存与生效

1. 修改后点击「保存通用设置」，写入面板数据库。
2. 再点击「生成并应用」，重新加载内核。

仅保存不会改变运行中的内核，页面会提示继续生成、校验并应用。

## 默认关闭（升级请注意）

全新安装时 DNS 关闭，「启用 DNS」保持默认值，生成的配置中为 `dns: {enable: false}`。

::: warning 升级前请了解
- 本功能上线前，生成配置的 DNS 段来自默认模板：开启状态加 `fake-ip` 与内置解析服务器。
- 上线后 DNS 由此处设置决定，默认关闭。
- 此前已在面板保存过 DNS 的，按保存值生成，不会被动关闭。
:::

需要 `fake-ip`、`nameserver-policy`、`fallback`、`respect-rules` 等能力时（如依赖域名分流、需指定解析服务器的规则），应手动打开开关并按需填写。已启用 WARP 域名分流或全局分流的环境不受影响，见下文「与其他配置的关系」。

表单首次打开时的默认值：关闭、`fake-ip`、`0.0.0.0:1053`；主要解析服务器为 `quic://unfiltered.adguard-dns.com`、`https://cloudflare-dns.com/dns-query`、`tls://8.8.8.8` 和 `9.9.9.10`。留空字段用内核默认值。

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
| 引导解析服务器 | `default-nameserver` | 填写 IP 地址，解析 DNS 服务器自身的域名，支持加密 DNS。 |
| 主要解析服务器 | `nameserver` | 支持 UDP、TCP、DoT、DoH、DoQ 及 `system`、`DHCP`；`#proxy`、`&参数` 直接写在地址中。 |
| 后备解析服务器 | `fallback` | 配合后备解析筛选使用。 |
| 代理节点域名解析服务器 | `proxy-server-nameserver` | 解析代理节点域名，开启 `respect-rules` 时必填。 |
| 直连出口解析服务器 | `direct-nameserver` | 直连流量使用的解析服务器。 |
| 直连解析遵循 nameserver-policy | `direct-nameserver-follow-policy` | 启用 / 禁用 / 内核默认。 |

### 域名解析策略

| 界面字段 | YAML 键 | 说明 |
|---|---|---|
| 域名解析服务器策略 | `nameserver-policy` | 域名、`geosite:` 或 `rule-set:` 映射到解析服务器，可多个。 |
| 代理节点域名解析策略 | `proxy-server-nameserver-policy` | 需同时配置 `proxy-server-nameserver`。 |

### Fake-IP

| 界面字段 | YAML 键 | 取值 |
|---|---|---|
| Fake-IP IPv4 地址段 | `fake-ip-range` | CIDR 格式，如 `198.18.0.1/16`。 |
| Fake-IP IPv6 地址段 | `fake-ip-range6` | CIDR 格式，如 `fdfe:dcba:9876::1/64`。 |
| Fake-IP 筛选模式 | `fake-ip-filter-mode` | `blacklist` / `whitelist` / `rule` |
| Fake-IP 筛选条目 | `fake-ip-filter` | 每行一条；`rule` 模式填 `DOMAIN,example.com,real-ip`、`MATCH,fake-ip` 这类规则。 |
| 不记录 Fake-IP 映射 | `fake-ip-disable-mapping` | 启用 / 禁用 / 内核默认。仅 `fake-ip` 模式生效：开启后不建 IP 到域名的映射缓存，降低内存占用，依赖该缓存的反查不可用。 |
| Fake-IP TTL（秒） | `fake-ip-ttl` | 留空用内核默认值。 |

### 后备解析筛选

| 界面字段 | YAML 键 | 取值 |
|---|---|---|
| 启用 GeoIP 筛选 | `fallback-filter.geoip` | 启用 / 禁用 / 内核默认 |
| 接受解析结果的国家代码 | `fallback-filter.geoip-code` | 如 `CN`。 |
| 需筛选的 IP 地址段 | `fallback-filter.ipcidr` | 每行一条 CIDR。 |
| 使用后备解析的域名 | `fallback-filter.domain` | 每行一条。 |
| 后备解析 geosite 集合 | `fallback-filter.geosite` | Mihomo 已弃用，新配置请用 `nameserver-policy`。 |
| 仅在需要时查询后备服务器 | `fallback-lazy-query` | 启用 / 禁用 / 内核默认 |

## 校验规则

保存时后端校验，不合法时返回 400 并指明具体字段：

- `enhanced-mode` 仅 `fake-ip` / `redir-host`；`cache-algorithm` 仅 `lru` / `arc`；`fake-ip-filter-mode` 仅 `blacklist` / `whitelist` / `rule`。
- `listen` 须为 `host:port`，端口 1–65535。
- `fake-ip-range`、`fake-ip-range6` 须为对应 IP 版本的合法 CIDR。
- 解析策略每条须含域名与解析服务器，后者可为字符串或非空列表。
- 开启 `respect-rules` 时必填 `proxy-server-nameserver`。
- `fallback-filter.ipcidr` 每条须为合法 CIDR。

## 与其他配置的关系

- 覆盖自定义片段中的 DNS：已保存的面板 DNS 优先于片段里的 `dns:`，与片段顺序无关；片段中手写的 DNS 被静默丢弃，需在服务端生效时应填写到这里。
- WARP 强制开启 DNS：启用 WARP 域名分流或全局分流后，生成配置强制开启 DNS，即使此处开关关闭。
- 不进入客户端订阅：服务端 DNS 设置不写入用户订阅，订阅中的 DNS 由订阅侧配置决定。

## 相关

- 出站节点决定服务端流量的去向，见 [出站管理](./outbounds.md)。
- 服务端规则与 WARP 见 [路由规则](./routing.md) 和 [WARP](./warp.md)。
