---
title: 门店号 · 设备 · 总览
subtitle: 线下零售网络里的两个对象 · 门店号（桌台码/加好友前置页 + 欢迎语 + 海报/桌贴）与设备（台账 + 巡检）· 只写新版本 · 重构后 22 个原生页
audience: internal
state: 草案
updated: 2026-12-09
sources: [src/pages/tool/index.tsx, src/app.config.ts, src/subpages/ip/**, src/subpages/equipment/**, src/store/Ip/**, src/store/IpDesign/**, src/store/Catalogs/**, src/store/Contents/**, src/constants/typeList.ts, taro-base/services/sc/place.ts, taro-base/services/sc/contents.ts, taro-base/services/bc/tools.ts, taro-base/services/cc/device.ts, taro-base/services/cc/devices.ts, taro-base/services/cc/scannerDevice.ts, taro-base/services/xc/miniapps.ts, taro-base/utils/wx.ts, taro-base/config/api.ts]
---

> **一分钟读懂**
> **① 是什么** —— 管理页「线下零售网络」分组里的两个入口：**门店号**（`/subpages/ip/index`，后端对象 place，类型 DESK/SINGLE；同页还挂了渠道码 CHANNEL 视图）与**设备**（`/subpages/equipment/index`，后端对象 cc device）。
> **② 给谁** —— 分组 `root: ['ADMIN']`，只有管理员职位在新版管理页看得到这两个入口；设备码被扫开后，到店员工可直接进设备详情填写巡检。
> **③ 能做什么** —— 门店号：建/改门店号（关联门店、客服、欢迎语、开关）、按分组/标签管理、选模板（前置 H5 页模板、海报模板、桌贴模板）、下载桌台码/桌贴码；在手机上用热区设计器做「非好友页 / 好友页」两张前置 H5。设备：建设备、分组/标签、巡检模板、生成设备小程序码、填写巡检与看巡检记录。
> **④ 边界** —— 海报与桌贴**不在前端 canvas 绘制**：前端只做按比例的预览叠层，成图由服务端 `POST /bc/v1/tools/picture` 合成；桌台码/门店号二维码图片由后端写在 place.metadata 里。巡检**没有扫码 API、没有拍照上传**，是逐项 ✓/✗ + 整体正常/异常的勾选表单。
> **⑤ 最难重构的**（重构后 22 个原生页）—— 门店号模板热区设计器（movable-area 拖拽 + 8 个手柄 + 百分比坐标 → 生成 HTML 字符串）与海报/桌贴的坐标模型（原图像素坐标、`imgScale`、文字基线偏移 `tableSize/1.2`）。
>
> 架构见 [ipe-architecture](ipe-architecture.md)，界面见 [ipe-prototype](ipe-prototype.md)，进度见 [ipe-implementation](ipe-implementation.md)。

## 一 · 定位与用户

{cols: 20% auto}

| 项 | 说明 |
|---|---|
| **入口** | 自绘 TabBar「管理」→ `pages/tool/index` 的 `newList` →「线下零售网络」（`root: ['ADMIN']`）→「门店号」`/subpages/ip/index`、「设备」`/subpages/equipment/index` |
| **老版本** | 老版 `moduleList` 中无这两个入口（`shop-ip` 一项已注释），本模块只有新版 |
| **主要用户** | 企业管理员（ADMIN）：配置门店号、模板、设备、巡检模板 |
| **次要用户** | 扫设备小程序码进入设备详情的员工：填写巡检 |
| **规模** | 清单 34 页：详写 28 页（门店号 16、设备 12），排除 6 页；另有 3 个注册但不在清单的门店号页（ip-history、ip-module-edit、defined-IPTag-list） |
| **分包** | `subpages/ip`（21 页注册）、`subpages/equipment`（13 页注册）；门店号页用 redux（`Ip`、`IpDesign`、`Catalogs`、`Contents` 四个 slice） |

## 二 · 全景图

```
管理页 newList「线下零售网络」(ADMIN)
 ├─ 门店号 /subpages/ip/index  (InfoPage 三 Tab：门店号 · 渠道码 · 管理)
 │    ├─ Tab门店号: 企业全部门店号 → ip-all-list?code=preQrCode ─┬→ ip-detail?id&code
 │    │             头部"+" → ip-edit?from=index                 ├→ ip-edit?id (编辑)
 │    │                                                         └→ ip-template-list?isSelectIp (批量模板)
 │    ├─ Tab渠道码: 企业全部渠道码 → ip-all-list?code=qrCode → ip-detail
 │    └─ Tab管理: 总开关 · 分组 ip-group-list?type=TABLE ─→ ip-group-list?pid → ip-group-select-list
 │                · 标签 (跨模块 tag-group-list)
 │                · 模板 ip-template-list ─→ ip-template-preview ─→ ip-template-edit ─→ ip-template-design
 │                                         └→ ip-template-edit(新增) ─→ ip-template-group-list
 │                · 桌贴模板 ip-tableStickers-list ─→ ip-tableStickers-preview ─→ ip-tableStickers-edit
 │    ip-edit / ip-detail 选择器：ip-template-list · ip-poster-list · ip-tableStickers-list · ip-select-list(isSelectIp/choose 模式)
 └─ 设备 /subpages/equipment/index (InfoPage 两 Tab：设备 · 管理)
      ├─ 企业全部设备数 / 设备类型 → equipment-list ─→ equipment-info ─→ equipment-inspection
      │                                            │                 └→ equipment-inspection-record → equipment-inspection-info
      │                                            └→ "填写巡检" equipment-inspection
      ├─ 头部"+"/新增设备 → (跨模块 select-type-list) → equipment-edit?type ─→ group-select-list
      ├─ 设备分组 equipment-group-list → ?pid → equipment-select-list
      └─ 巡检模板 inspection-template-list → inspection-template-edit
 设备小程序码(xc qr-codes/unlimit) 扫码 → equipment-info?scene=id
```

**读图要点：**
1. 门店号一切模板（前置页/海报/桌贴）都是 `sc contents` 的不同 `type`（SHOP_PAGE / POSTER / TABLE_STICKERS），列表页结构完全一样，靠 `isSelectIp=true` 切成「选择模式」并经 eventChannel `selectIp` 回传。
2. 门店号本体是 `sc places`；详情页的每个开关/选择都是「改一个字段 → 整对象 `PUT /places/{id}` → 重新拉详情」。
3. 设备侧读写混用两个前缀：`/cc/v1/device`（列表、新建、删除）与 `/cc/v1/devices/{id}`（详情、修改）；巡检记录是 `/cc/v1/scannerdevice`。

## 三 · 核心能力

{cols: 22% 38% auto}

| 能力 | 用户得到什么 | 页面 |
|---|---|---|
| 门店号总览 | 门店号总数、累计引流客户、近 7/30 天/自定义新增门店趋势、最新动态 | ip/index |
| 门店号增改 | 名称、关联门店、客服、备选员工、欢迎语（标题/描述/有效期/图/附件）、跳转链接或小程序、开关、分组、海报/桌贴模板 | ip-edit |
| 门店号列表与批量 | 按分组/门店/关键词筛选；批量改标签、批量套模板、批量回收；单条下载桌台码、生成桌贴码、开关加好友、删除 | ip-all-list |
| 门店号详情与即改 | 二维码、客服切换、备用员工、扫码/欢迎语演示、标签、动态；管理 Tab 内 7 个开关/选择即改即存 | ip-detail |
| 门店号分组 | 分组增改删，组内门店号增删 | ip-group-list、ip-group-select-list |
| 前置 H5 模板 | 非好友页/好友页背景 + 热区（加好友二维码、链接、小程序、快捷点餐、欢迎语）+ 欢迎语模板；启停 | ip-template-list/preview/edit/design、ip-template-group-list |
| 海报/桌贴模板 | 背景图 + 二维码位置大小 + 桌台号文字位置/字号/颜色/定位方式 | ip-poster-list、ip-tableStickers-list/preview/edit |
| 门店号全局开关 | 一键关闭本企业所有门店号加好友 | ip/index 管理 Tab |
| 设备台账 | 设备数、类型、列表（分组/类型/标签筛选）、新增、删除、批量标签/回收 | equipment/index、equipment-list、equipment-edit |
| 设备码 | 后端生成小程序码，可保存相册 | equipment-info |
| 巡检 | 按巡检模板逐项 ✓/✗、上报正常/异常；记录按年月日时间轴；近 20 次每项异常次数统计 | equipment-inspection、-record、-info、equipment-info |
| 巡检模板 / 设备分组 | 巡检项列表增删；设备分组增改删、组内设备增删 | inspection-template-list/edit、equipment-group-list、equipment-select-list、group-select-list |

## 四 · 典型场景

{cols: 22% auto}

| 场景 | 步骤 |
|---|---|
| **开一个新桌台门店号** | 门店号首页头部「+」→ ip-edit：填名称、选门店号模板（自动回填欢迎语模板）、选关联门店、选员工 → 欢迎语 Tab 补标题/链接 → 设置 Tab 选海报、桌贴模板 → 保存（`POST /places`）→ redirect 到 ip-all-list |
| **给门店打印桌贴** | ip-all-list 某行「...」→「下载桌贴码」→ 前端拼 3 个元素（二维码、门店号名称、头像）→ `POST /bc/v1/tools/picture` 合成 → `wx.previewImage` 预览，长按保存 |
| **做一套前置页模板** | 管理 Tab「门店号模板管理」→ 新增模板 → 填名称/图标/分组 → 上传非好友页、好友页背景 →「前往设置」进设计器拖热区 → 欢迎语 Tab 填欢迎语 → 发布（`POST /contents` type=SHOP_PAGE，body 含生成的 HTML） |
| **批量换模板** | ip-all-list「批量操作」勾选 →「批量模板」→ 选模板 → 逐条 `PUT /places/{id}`，把模板欢迎语写进 contactDTO.welMsg |
| **到店巡检** | 扫设备码 → equipment-info →「填写巡检」→ 每项点 ✓/✗、选正常/异常 → 提交（`POST /cc/v1/scannerdevice`） |

## 五 · 与其它模块的分工

{cols: 26% auto}

| 交界 | 归属 |
|---|---|
| InfoPage、Table、Filter、Trends、EchartsOptions/CustomEcharts、CustomGridChecked、ContactPlugin、ImageUpload、Empty、DocHeader、BottomBtnGroup | 01 公共组件（comp） |
| `/compon/tag/tag-select-list`、`/compon/list/trends-list`、`/compon/list/select-type-list`、`/compon/list/template-list`、`/compon/shop-select` | 01 公共选择页 |
| `/pages/subpackage/tag/tag-group-list`（门店号标签、设备标签管理）、`/pages/subpackage/secondMenu`、`/pages/subpackage/attachment/attachment-edit`、`/pages/subpackage/employee/employee-list`、`/pages/subpackage/account/account-list`、`/subpages/customer/customer-limit` | 各自模块（标签、员工、附件、客户） |
| `/subpages/shop/shop-checked`、`/subpages/shop/shop-select-list` | 60 门店（shop） |
| 门店详情 / 铺位详情 →「设备」 `equipment-list?shopId`；素材分组 → equipment-info；各动态页 → equipment-inspection-info | 来自 60 门店、90 内容等模块的入口，落点在本模块 |
| 门店列表 → `ip-all-list?redirectUrl&code` | 60 门店模块入口，落点在本模块 |

## 六 · 待确认与规划

源码缺陷（保存相册、欢迎语解析、巡检状态拼写、https 替换、设备码参数等）按重构原则直接修正，见 [原型第六节](ipe-prototype.md)，不在此列。

- [[待确认: 门店号首页「扫码次数」和详情页「扫码人数/加好友人数/进群人数」原为占位（恒 0），接哪个统计接口——建议默认：接口定前隐藏这几项]]
- [[待确认: 海报模板在手机端是否可新建（原「新增模板」误进桌贴编辑页）——建议默认：手机端只选不建，隐藏「新增模板」]]
- [[待确认: 管理 Tab「门店号异常扫描 / 扫码查询 / 管理日志」三项未实现——建议默认：保留入口并提示「开发中」；其余无动作入口隐藏]]
- [[规划: 海报/桌贴成图若需离线，可改为前端 canvas 2d 合成；重构仍走服务端合成]]
