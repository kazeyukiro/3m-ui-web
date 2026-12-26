---
title: 面板 SSL / ACME
---

# 面板 SSL / ACME

面板 HTTPS 在「系统设置 → 证书 / SSL」中配置，保存后需要**重启面板**才能生效。面板自身的 HTTPS 与节点入站证书属于两套独立配置，区别见文末。

## 面板 HTTPS

| 模式 | 适用 | 说明 |
|------|------|------|
| **HTTP-01**（默认） | 单个域名，公网 **80** 可达 | 常规的 Let's Encrypt 签发。 |
| **DNS-01** | **通配符** `*.example.com`，或没有 80 端口 | 目前支持 **Cloudflare** API Token。 |
| **IP 证书** | 域名栏填公网 IP | 签发短效证书，验证方式为 HTTP-01 或 TLS-ALPN-01。 |
| **手动** | 填写 fullchain / privkey 路径 | 例如 `/etc/letsencrypt/live/...`。 |

## 自动续签

面板进程会在后台检查，间隔约 **6 小时**，不需要配置 crontab：

| 证书类型 | 何时续签 |
|----------|----------|
| 域名 **HTTP-01** / **DNS-01** | 到期前 **15 天** 内。 |
| **IP 证书** | 剩余有效期不足 **48 小时**（短效证书约 6 天）。 |
| **手动 PEM** | 不自动续签，需要自行轮换。 |

签发引擎统一使用 **acmez**。域名 HTTP-01 要求公网 **80** 端口可达，DNS-01 要求 API Token 仍然有效。

## 通配符 `*.example.com`

1. 域名填写 `*.example.com`，也可以使用普通域名并选择 DNS-01。
2. ACME 验证方式选择 **DNS-01**。
3. DNS 服务商选择 Cloudflare，填入具有 **Zone → DNS → Edit** 权限的 API Token。
4. Zone 为可选项，填写 `example.com`，通常在自动识别失败时使用。
5. 保存并重启面板，证书会同时包含 `*.example.com` 和裸域 `example.com`。

保存时将 Token 留空表示不修改已存储的值，接口不会回显 Token。

## HTTP-01 与 DNS-01

**HTTP-01**：域名需解析到本机，并保持公网 **80** 端口可达以完成验证。

**DNS-01**：在 80 端口不可用或需要通配符证书时使用。当前版本只支持 **Cloudflare**。

## 证书链补全

浏览器和 iOS 会依据叶证书的 **AIA** 扩展自动取回缺失的中间证书，因此面板只发送叶证书时，浏览器中的显示仍然正常。**Node.js（Mihomo Party）、Go、Dart（FlClash）** 没有这个行为，拉取订阅时会报 `unable to verify the first certificate` 或 `x509: certificate signed by unknown authority`。Let's Encrypt 的短效 IP 证书采用 Gen Y 层级，即叶证书加 YE1/YR1 再交叉签名根，缺少任何一环都会导致校验失败。

面板在加载证书时会自动补齐链路，客户端无需退回 `skip-cert-verify`：

| 顺序 | 来源 | 要求 |
|------|------|------|
| ① | 证书同目录或 `~/.acme.sh/*/` 下的 `fullchain.cer` / `.pem` / `.crt` / `fullchain` | 首张证书须与当前叶证书完全一致。 |
| ② | 同目录的 `ca.cer` / `ca.pem` / `ca.crt` / `chain.pem` / `chain.cer` / `chain.crt` | 取能与叶证书衔接的那一段。 |
| ③ | 叶证书 AIA 中的签发者 URL | 只接受 http/https，下载后须通过签名校验。 |

每一级都会逐级验证签名，拼接错误的链不会写入。已经是完整链（包含多张证书）时原样使用；**自签证书**没有可补的签发者，同样原样使用；三级都找不到时保持原样并标记为 `incomplete`，不会导致面板无法启动。结果会做短时缓存，避免订阅或状态请求反复读盘、重复下载 AIA。

补链作用于三处：面板 HTTPS 的 TLS 配置、ACME 签发器从磁盘加载的证书，以及批量应用到 Listener 的节点证书。

### 查看链路状态

`GET /api/v1/system/ssl/status`（需管理员 JWT）返回 `chain_status`：

| 字段 | 含义 |
|------|------|
| `checked` | 是否已检查。 |
| `complete` / `incomplete` | 链路完整，或仍缺少中间证书。 |
| `self_signed` | 自签证书，无需补链。 |
| `certificates` | 实际加载的证书数量。 |
| `source` | 补全来源，另由 `chain_source` 单独返回。 |

状态反映的是**本次进程实际加载的证书链**，而非磁盘文件的静态内容：叶证书文件本身只有一张，也可以在内存中补成完整链。接口只返回机器可读字段，当前前端界面尚未展示，可用于排查和自动化。

### 与 `skip-cert-verify` 的关系

正式证书（非自签）补齐链路后，订阅和分享链接中不再需要 `skip-cert-verify`。以下情况仍会带上该参数：自签证书、无证书且入口为 IP、Reality 伪装证书，以及用户显式设置（显式设置始终优先）。

## 配错恢复（无需重装）

```bash
3m-ui reset-config --panel --yes
systemctl restart 3m-ui
```

也可以在 SSH 的 `3m-ui` 菜单中选择重置选项。面板会回到纯 HTTP 模式，以便在界面中修正设置。

## 节点证书

节点证书可以自签、上传路径或 PEM，也可以批量应用到多个 Listener，还可以复用面板手动证书的路径（`from_panel_ssl`）。详见 [批量应用节点证书](./batch-certificate)，批量应用同样会补齐证书链。

面板签发的入站自签证书默认有效期为 365 天，可在「入站管理 → 安全」中清除或按自定义 CN、SAN 与有效期（1–398 天）重新生成。398 天的上限用于兼容 Chromium/Cronet（Naive）客户端；详细说明见 [入站管理](./listeners#入站自签证书)。

## 运维建议

- 证书材料放在面板数据目录下，并纳入备份。
- 更换域名或 `web_path` 可能需要重新签发，并同步更新反向代理。
