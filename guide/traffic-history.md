---
title: 流量历史与实时速率
description: 3m-ui · 流量历史与实时速率
---

# 流量历史与实时速率

每个采集周期（默认 5 秒）结束后，面板统计各用户的上传与下载增量。增量非零时累加进账户用量并写入 `traffic_records` 表，按用户与时间保存，供趋势图和时间段统计；无流量的周期不生成记录。实时速率取相邻两次成功采集的差值，按实际流逝时间换算为字节每秒。

历史记录与实时速率同账户用量分开维护。清理历史只删 `traffic_records` 中的记录，不影响已用流量、上下行累计值、配额判断和订阅响应头 `Subscription-Userinfo`。

## 界面入口

- **流量监控 → 流量历史**：位于流量监控页顶部，选择用户后显示上传、下载曲线；范围可选 `1h`、`6h`、`24h`、`7d`、`30d`，聚合间隔可选自动或该范围允许的值。首次打开默认选中已用流量最大的用户；清除历史后图表自动刷新。
- **流量监控 → 用户流量**：用户列表显示上传速率与下载速率两列，单位为字节每秒。行内「清除历史」只删该用户记录。
- **系统设置 → 流量重置**：除每月重置日期外，还提供「历史保留天数」与「清除全部流量历史」。保留天数 `0` 表示永久保留，最大 `3650`。
- **订阅信息页**：内置页面在账号摘要下方提供可折叠的「流量趋势」卡片，支持 `1h`、`24h`、`7d`、`30d` 四个范围，聚合间隔选项与面板一致。自定义模板可读取 ViewModel 的 `HistoryURL` 直接请求历史接口。

## 实时速率

`GET /api/v1/traffic/users` 的每个用户对象包含 `upload_rate` 与 `download_rate`（字节每秒）。速率按两次成功采集的实际间隔换算，采集失败时清空；距上次更新超过 30 秒按 `0` 返回。该字段仅用于展示，不参与计费。

## 历史查询

面板与订阅 token 的历史接口共用同一套查询参数与响应结构。

### 参数

| 参数 | 取值 | 默认值 | 说明 |
|------|------|--------|------|
| `range` | `1h`、`6h`、`24h`、`7d`、`30d`、`90d` | `24h` | 从当前时间向前推算。 |
| `interval` | `auto`，或 `<n>m`、`<n>h`、`<n>d` | `auto` | 聚合间隔最小为 `1m`。 |

`auto` 按范围取固定间隔，返回点数约 60 至 120 个：

| `range` | `auto` 间隔 |
|---------|-------------|
| `1h` | `1m` |
| `6h` | `5m` |
| `24h` | `15m` |
| `7d` | `2h` |
| `30d` | `6h` |
| `90d` | `24h` |

时间桶按间隔从 Unix 时间起点向下对齐，`from` 到 `to` 之间的空桶补零，`points` 始终是连续序列。单次响应上限 1500 点，范围与间隔组合超限时返回 `400`。

### 响应

```json
{
  "user_id": 1,
  "range": "24h",
  "from": "2026-12-14T00:00:00Z",
  "to": "2026-12-15T00:00:00Z",
  "interval_seconds": 900,
  "points": [
    { "time": "2026-12-14T00:00:00Z", "upload_bytes": 1024, "download_bytes": 4096 },
    { "time": "2026-12-14T00:15:00Z", "upload_bytes": 0, "download_bytes": 0 }
  ],
  "total_upload_bytes": 1024,
  "total_download_bytes": 4096
}
```

`total_upload_bytes` 与 `total_download_bytes` 是本次窗口内各时间桶的合计，不等同于用户累计用量。`time`、`from`、`to` 均为 UTC 时间。

### 端点

| 方法与路径 | 鉴权 | 说明 |
|------------|------|------|
| `GET /api/v1/traffic/history?user_id=1&range=24h&interval=auto` | 管理员令牌 | `user_id` 缺失或非法返回 `400`，用户不存在返回 `404`，参数非法返回 `400`。 |
| `DELETE /api/v1/traffic/history?user_id=1` | 管理员令牌 | 删除指定用户的历史记录，返回 `{ "deleted": n }`。 |
| `DELETE /api/v1/traffic/history` | 管理员令牌 | 删除全部历史记录，返回 `{ "deleted": n }`。 |
| `GET /api/v1/client/sub/<token>/traffic/history` | 订阅 token | 按 token 对应用户返回历史；无效 token 返回 `404`，用户停用返回 `403`，参数非法返回 `400`，响应带 `Cache-Control: no-store`。 |

订阅 token 历史接口不接受 `user_id`。除 `/api/v1/client/sub/<token>/traffic/history` 外，同时注册了 `/sub/<token>/traffic/history` 与 `/api/client/sub/<token>/traffic/history`；配置自定义 `sub_path` 后路径为 `<sub_path>/<token>/traffic/history`。

```bash
# 面板查询与清理
curl -H "Authorization: Bearer <token>" \
  "https://panel.example.com/api/v1/traffic/history?user_id=1&range=24h&interval=auto"

curl -X DELETE -H "Authorization: Bearer <token>" \
  "https://panel.example.com/api/v1/traffic/history?user_id=1"

# 订阅模板查询
curl "https://panel.example.com/api/v1/client/sub/<sub_token>/traffic/history?range=7d&interval=1h"
```

## 清理与保留策略

手动清理按用户或全局执行，均以硬删除移除 `traffic_records` 中的行，不可恢复。

自动清理由设置项 `traffic_retention_days` 控制：`0` 不执行；大于 `0` 时，调度器在启动后首次调度清理一次，之后每 10 分钟检查一次，删除时间早于「当前时间减去 N×24 小时」的记录。非法值按 `0` 处理，超过 `3650` 按 `3650` 处理。

设置项通过面板设置接口读写，值为字符串：

```bash
# 读取当前设置
curl -H "Authorization: Bearer <token>" \
  https://panel.example.com/api/v1/panel-settings

# 保留最近 7 天的历史
curl -X PUT -H "Authorization: Bearer <token>" -H "Content-Type: application/json" \
  -d '{"traffic_retention_days":"7"}' \
  https://panel.example.com/api/v1/panel-settings
```

## 相关

- [用户与流量](./users-traffic)
- [按节点流量与倍率](./node-traffic)
- [订阅](./subscription)
- [系统设置](./system-settings)
