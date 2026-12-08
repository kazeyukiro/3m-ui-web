---
title: 预发布通道
description: 3m-ui · 预发布通道
---

# 预发布通道

默认安装和 `3m-ui update` 都使用正式 Release（stable）通道。

如需尝试预发布版本：

```bash
sudo 3m-ui channel pre --update
# 或在交互式菜单中切换；`3m-ui update pre` 亦可
```

生产环境建议使用稳定版。预发布版本随 `pre` 标签滚动更新，具体行为以当次构建的发行说明为准。
