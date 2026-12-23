---
title: GitHub OAuth
---

# GitHub OAuth

3m-ui 可以选择使用 **GitHub OAuth** 登录管理面板，密码登录与 TOTP 不受影响。

## 配置步骤

1. 在 GitHub 中进入 Settings → Developer settings → OAuth Apps，点击 New OAuth App。
2. 将 Authorization callback URL 设为：

   `https://<面板公网域名>/api/v1/auth/oauth/github/callback`

   该地址由面板的 `public_url` 拼接固定路径得到，未配置 `public_url` 时回退到请求的 host，必须与 GitHub App 中登记的地址完全一致。`public_url` 只填域名时，按当前访问的协议与端口补全。

3. 在面板的「系统设置 → 安全与备份 → GitHub OAuth」中完成配置：
   - 填写 Client ID 与 Client Secret。
   - 「允许的 GitHub 用户名」（`allowed_logins`，逗号分隔，大小写不敏感）用于首次登录时绑定本地管理员。
   - 启用后保存。

4. 登录页随即显示「使用 GitHub 登录」。

## 绑定规则

- 已绑定过的 `github_id` 直接登录对应用户，不受允许名单限制。
- 尚未绑定时，GitHub 登录名必须出现在 `allowed_logins` 中，否则拒绝登录。
- 通过名单校验且存在同名本地用户（大小写不敏感）时，自动绑定并登录。
- 没有同名用户、且系统只有一个 `admin` 账号时，绑定到该管理员。
- 其余情况一律拒绝。可以创建与 GitHub 登录名相同的管理员，或先手动完成绑定。

## API

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/api/v1/auth/oauth/github` | 公开接口，返回是否启用 |
| GET | `/api/v1/auth/oauth/github/start` | 跳转 GitHub 授权 |
| GET | `/api/v1/auth/oauth/github/callback` | 回调；成功跳转 `/login?oauth_code=...`，失败跳转 `/login?oauth_error=...` |
| POST | `/api/v1/auth/oauth/github/exchange` | 用 `{"code":"..."}` 兑换一次性登录代码；写入 `HttpOnly` 会话 Cookie，非 Web 客户端同时返回 `token` |
| GET/PUT | `/api/v1/auth/oauth/github/settings` | 管理员读写配置 |

回调只把一次性代码交给页面，JWT 不会出现在跳转 URL、代理访问日志或浏览器历史中；代码 90 秒内有效且只能兑换一次，过期后需重新发起 GitHub 登录。

::: warning 注意事项
- OAuth 可以随时关闭，回退到密码登录（可选配合 TOTP）。
- 保持面板 URL 稳定。修改 host、`public_url` 或 `web_path` 后回调地址会失配，需要同步更新 GitHub App 中的设置。
- 面板服务器需要能够访问 `github.com` 和 `api.github.com`。
:::
