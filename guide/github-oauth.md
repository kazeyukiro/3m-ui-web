---
title: GitHub OAuth
---

# GitHub OAuth

3m-ui 可用 GitHub OAuth 登录管理面板，密码与 TOTP 登录不受影响。

## 配置步骤

1. 在 GitHub 进入 Settings → Developer settings → OAuth Apps，点击 New OAuth App。
2. 将 Authorization callback URL 设为：

   `https://<面板公网域名>/api/v1/auth/oauth/github/callback`

   该地址由 `public_url` 拼接固定路径，未配置时回退到请求 host，须与 GitHub App 登记地址完全一致。`public_url` 只填域名时按当前访问的协议与端口补全。

3. 在面板「系统设置 → 安全与备份 → GitHub OAuth」中配置：
   - 填写 Client ID 与 Client Secret。
   - 「允许的 GitHub 用户名」（`allowed_logins`，逗号分隔，不区分大小写）用于首次登录绑定本地管理员。
   - 启用后保存。

4. 登录页随即显示「使用 GitHub 登录」。

## 绑定规则

- 已绑定的 `github_id` 直接登录对应用户，不受允许名单限制。
- 未绑定时 GitHub 登录名必须在 `allowed_logins` 中，否则拒绝登录。
- 通过名单校验且存在同名本地用户（不区分大小写）时自动绑定并登录。
- 无同名用户且系统只有一个 `admin` 账号时，绑定到该管理员。
- 其余情况一律拒绝：可创建同名管理员，或先手动绑定。

## API

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/api/v1/auth/oauth/github` | 公开接口，返回是否启用 |
| GET | `/api/v1/auth/oauth/github/start` | 跳转 GitHub 授权 |
| GET | `/api/v1/auth/oauth/github/callback` | 回调；成功跳转 `/login?oauth_code=...`，失败跳转 `/login?oauth_error=...` |
| POST | `/api/v1/auth/oauth/github/exchange` | 用 `{"code":"..."}` 兑换一次性登录代码；写入 `HttpOnly` 会话 Cookie，非 Web 客户端同时返回 `token` |
| GET/PUT | `/api/v1/auth/oauth/github/settings` | 管理员读写配置 |

回调只把一次性代码交给页面，JWT 不出现在跳转 URL、代理访问日志或浏览器历史中；代码 90 秒内有效、仅可兑换一次，过期需重新发起登录。

::: warning 注意事项
- OAuth 可随时关闭，回退到密码登录（可配合 TOTP）。
- 保持面板 URL 稳定。修改 host、`public_url` 或 `web_path` 会使回调地址失配，需同步更新 GitHub App 设置。
- 面板服务器需能访问 `github.com` 与 `api.github.com`。
:::
