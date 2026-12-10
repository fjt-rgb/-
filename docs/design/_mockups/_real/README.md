# 真实运行参照（新版本）

版本由 storage `manager-version` 决定（默认 `oldVersion`；**我们只画 `newVersion`**）。`pages/tool/index.tsx` 与 `pages/space/index.tsx` 两处按版本渲染不同：一律画 `version == "newVersion"` 分支。

## 管理 Tab（新版，负责人企业微信实机截图，2026-12-09）

- 导航：白底黑字居中「管理」（自定义头，`pageHeader` 内联 `background:#fff;color:#000`），右上胶囊。
- 顶部一行白底列表项（taro-ui `AtListItem`）：左「版本切换」，右灰字「回到旧版 ›」；仅白名单企业 + ADMIN 显示。
- 下方灰底（#f5f6f7 左右），每组一张白色圆角卡片（左右约 12px 外边距、卡间约 12px）：卡片左上灰色组标题（「管理和安全」「组织和协同」「线下零售网络」「线上客户网络」，约 14px #666）；内容为 4 列网格，每格：约 40×40 浅蓝灰圆角方块（#e9eef6 一类）里放插画图标，下方 15px 深色标题（企业管理、安全中心…）。无副标题、无箭头。
- 底栏：白底 + 阴影，5 个线性图标（首页 / 互联 / 客户 / 数据 / 管理），未选中灰 #999，选中图标与文字 #13c2c2。

## 可直接用的真实图标（`_mockups/_kit/img/`）

- 底栏：`tab-home|space|customer|data|manager(.png / -on.png)`；套件 `data-tab` 已自动使用。
- 管理宫格：`m-enterprise.svg m-safety.svg m-tag.svg m-business.svg m-stream.svg m-task.svg m-poi.svg m-shop.svg m-ip.svg m-equipment.svg m-product.svg m-trade.svg m-customer.svg m-material.svg m-coupon.svg m-relay.svg`（mock 里用 `<img src="../_kit/img/m-shop.svg">`）。
- 其它页面代码里引用的 CDN 图片（`https://fbbc.cdn.bcebos.com/...`、`https://feibingassets.cdn.bcebos.com/...`）同样可以下载到 `_kit/img/` 再引用，移植时会内联。
