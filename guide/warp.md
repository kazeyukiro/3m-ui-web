---
title: Cloudflare WARP
---

# Cloudflare WARP

面板支持**注册并持久化** Cloudflare WARP 账户，并向 Mihomo 注入名为 **`WARP`** 的出站，配合**服务端出站**规则按域名分流。

## 设置

配置入口为「系统设置 → 反代与 Geo → Cloudflare WARP」。

1. 选择 WireGuard（服务端推荐）或 MASQUE。
2. 点击「注册 WARP」，面板会在 Cloudflare 创建设备、写入配置并生成 `WARP` 出站。
3. 可以查看生成的 YAML；「删除 WARP 账户」会从数据库中**硬删除**该配置，以避免 `panel_settings.key` 的唯一约束冲突。

接口：

- `GET /api/v1/system/warp`：查询账户状态，不返回密钥。
- `POST /api/v1/system/warp`：注册并保存账户。
- `DELETE /api/v1/system/warp`：删除账户。
- `POST /api/v1/system/templates/warp/register`：兼容旧调用，默认同样保存，传 `?nosave=1` 时不保存。

## 服务端出站

规则入口为「路由规则 → 服务端出站」。

1. WARP 域名：每行填写一个域名（如 `openai.com`），也可以写 `GEOSITE:openai`。
2. 可以继续编辑其他规则，默认规则为 `MATCH,DIRECT`。
3. 保存后执行「生成并应用」，域名只有应用之后才会写入 `config.yaml`。

生成结果会包含：

- `proxies` 中的 WireGuard 出站 `WARP`，包含 Cloudflare 公钥与 `allowed-ips`。
- `DOMAIN-SUFFIX,<域名>,WARP` 等分流规则。

已配置 WARP 域名但尚未注册账户时，应用会失败并给出提示。

## 说明

面板不保证流媒体或 AI 服务的解锁效果，域名列表由管理员自行维护。
