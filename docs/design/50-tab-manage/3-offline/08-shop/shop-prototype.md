---
title: 门店 原型
subtitle: 门店首页 · 列表 · 详情 · 建店 · 成员与三方平台 · 架构 / 网格 / 分组 · 标签详情 · 选择页 · 裂变群 · 11 组 41 屏高保真原型（照现有源码还原）
audience: internal
state: 草案
updated: 2026-12-09
sources: [src/subpages/shop/index.tsx, src/subpages/shop/shop-list/index.tsx, src/subpages/shop/shop-city-list/index.tsx, src/subpages/shop/shop-detail/index.tsx, src/subpages/shop/shop-edit/index.tsx, src/subpages/shop/shop-staff-list/index.tsx, src/subpages/shop/shop-money-list/index.tsx, src/subpages/shop/defined-tag-list/index.tsx, src/subpages/shop/shop-grid-list/index.tsx, src/subpages/shop/shop-tag-Info/index.tsx, src/subpages/shop/shop-select-list/index.tsx, src/subpages/shop/group-select-list/index.tsx, src/subpages/shop/shop-checked/index.tsx, src/subpages/shop/shop-select-configuration/index.tsx, src/subpages/shop/shop-group-configuration/index.tsx, src/subpages/shop/shop-group-setup/index.tsx, src/components/BottomBtnGroup/index.tsx, src/config/let.ts, src/constants/typeList.ts, taro-base/components/InfoPage/index.tsx, taro-base/components/Table/index.tsx, taro-base/components/Filter/index.tsx, taro-base/components/CustomGrid/index.tsx, taro-base/components/Trends/index.tsx, taro-base/components/EchartsOptions/index.tsx, taro-base/pages/data/components/corp-tab/index.tsx, taro-base/compon/list/select-type-list/index.tsx, docs/design/_legacy/60-shop/shop-prototype.md, docs/design/_mockups/08-shop/index.html]
---

> **一分钟读懂**
> **① 入口** —— 管理 Tab › 线下零售网络 › 门店（仅管理员）；另有跨节点入口：标签中心 → 门店标签详情，门店号 → 门店组（选门店），客户群 → 选择裂变群链接。
> **② 主屏** —— `InfoPage`：橙色 10vh 自定义头（只有返回）+ 橙色头卡 + 「创建一个门店」+ 卡片，底部门店 / 门店网格 / 管理三个图片 Tab。门店详情是同款 `InfoPage`，头色换成青色，四个 Tab。
> **③ 关键状态** —— 列表首屏 `showLoading`、空结果 Empty「暂无数据」、宫格下钻、批量回收确认、卡片动作单；建店缺项 toast；成员删除态；三方绑定弹窗；架构选择模式；裂变群「群聊未关联门店」。
> **④ 与重构的关系** —— 本页所有界面图照现有源码还原（含错字、写死值和缺陷），不画重构后的样子；改进统一写在第十节「重构调整」。
> **⑤ 现状** —— 高保真原型，示意数据，不是运行截图。原型文件：`docs/design/_mockups/08-shop/index.html`。结构见 [门店 架构](shop-architecture.md)。

## 一 · 入口与位置

{cols: 32% 36% auto}

| 入口 | 落点 | 条件 |
|---|---|---|
| 管理 Tab › 线下零售网络 › 门店 | `subpages/shop/index` | 管理员（页内不判职位） |
| 标签中心 › 门店标签 | `subpages/shop/shop-tag-info?id=` | 标签中心可达 |
| 门店号列表 › 筛选门店 | `subpages/shop/shop-checked` | 见 [门店号 原型](../09-ip/ip-prototype.md) |
| 客户群 › 选裂变群链接 | `subpages/shop/shop-select-configuration` | `isBack` 模式 |
| 素材、任务、设备、卡券、点位等表单 › 选门店 | `subpages/shop/shop-select-list?mode=multi` | eventChannel 回传 |
| 头卡二维码 | 生成 `subpages/shop/shop-detail/index?id=` 的小程序码 | 门店详情三个带头卡的 Tab |

## 二 · 主屏 · 门店首页 `subpages/shop/index`

![fig:ui-shop-01]

{cols: 18% 46% auto}

| 区域 | 放什么 | 数据 |
|---|---|---|
| **自定义头** | 橙色 `#ff7007`、高 10vh，只有返回箭头，无标题 | `InfoPage` 默认 `backColor` |
| **头卡** | 图标 + 「门店」/「门店网格」+ 两行说明（照 `tabList.description` 原文） | 常量 |
| **创建一个门店 / 网格** | 白底主按钮「创建一个门店」「创建一个网格」 | 门店 → 公共选择类型页；网格 → `shop-grid-list?type=SHOPGRID` |
| **企业全部门店 ›** | 「128 个」+「共 436 位店员」 | `shops?pageSize=1` 的 `total`；店员数 = `staffs?status=ON` 的 `total` |
| **门店数据** | 门店总数 · 本月新增 · 活跃门店数；「数据指标」新增门店 / 门店总数；近 7 天折线 | 活跃门店数显示的是在职员工数；`vinci_seller_shop_count_stat(dateType=7)`；「日期范围」行被注释，不显示 |
| **最新动态创建** | 卡片标题原文「最新动态创建」，查看全部 › → 动态列表 `targetType=sellerShop` | `Trends` 组件，年 / 月 / 日分组 |
| **企业全部门店网格 ›** | 网格目录数 +「共 N 家门店」（N 取门店总数） | `catalogs?type=SHOPGRID` |
| **门店网格数据** | 网格总数 · 本月新增（写死 0）· 活跃网格数；日期范围（近7天 / 近30天 / 自定义）+ 数据指标（新增网格 / 网格总数）；折线 | 网格总数、活跃数取 `GROUP_TAG` 标签；`vinci_date_shop_group_data_stat` |
| **最新动态（网格 Tab）** | 与门店 Tab 共用同一个 `taskEvent`，后返回的请求覆盖先返回的 | `footprints` |
| **管理 Tab** | 不显示头卡；门店类型管理 · 门店分组管理 · 门店标签管理 · 门店架构管理 · 门店城市区域管理 · 门店裂变群管理（各带一行说明） | `menuList` |
| **底部 Tab** | 门店 / 门店网格 / 管理，图片图标 | `AtTabBar` |

{cols: 30% auto}

| 操作 | 结果 |
|---|---|
| 创建一个门店 | `setBackInfo('BasicTypeForm')` → 公共选择类型页 `select-type-list?type=SHOP_TYPE_MANAGE` → `shop-edit?from=index&type=` |
| 企业全部门店 › | `shop-list` |
| 创建一个网格 / 企业全部门店网格 › | `shop-grid-list?type=SHOPGRID` |
| 网格「自定义」日期 | 弹 `AtFloatLayout` 日历；未选提示「请选择时间范围」，不足 1 天提示「请至少选择1天」；选完不重新请求 |
| 门店类型管理 | 公共类型管理页 `template-list?type=SHOP_TYPE_MANAGE` |
| 门店分组管理 | `defined-tag-list?type=CUSTOM_TAG` |
| 门店标签管理 | 标签中心 `tag-group-list?type=SHOP_TAG&infoPage=shop-tag-info` |
| 门店架构管理 | `defined-tag-list` |
| 门店城市区域管理 | `shop-city-list` |
| 门店裂变群管理 | `shop-group-configuration` |

## 三 · 门店列表 · `subpages/shop/shop-list`

**白色系统导航「门店列表」；城市 / 战区 / 自定义三种宫格下钻到第 3 级，第 3 级在本页点选作为过滤。**

![fig:ui-shop-02]

{cols: 18% 46% auto}

| 区域 | 放什么 | 数据 |
|---|---|---|
| **筛选类型** | 第 1 级显示「筛选类型」标签：城市 / 战区 / 自定义 | `EchartsOptions` |
| **宫格** | 3 列 `CustomGrid`：名称（青色）+ 门店数，按数量降序 | `shops/count?type=0/1/2` |
| **第 2、3 级** | 标题换成节点名；胶囊（灰底，名称 + 数量），第 3 级点中变青底白字，再点取消 | 同上，`provinceCode` / `cityCode` / `wxTagId` |
| **搜索卡** | `Filter`「请输入名称」；类型下拉（全部类型、微信小店、内置类型、自定义类型）｜「不限标签」；「现有门店N家」 | `nameLike` `type` `wxTagIds` |
| **门店卡** | 名称 + 橙色类型角标、右侧「已上架 / 未上架」；门店标签（青底白字）；灰框：地址、城市架构（省-市-区）、管理架构（「/」连接）；门店管理员 + 创建时间；「...」· 门店号 · 编辑 | `shops?pageSize=10` |
| **底栏** | `Table` 底部 `AtTabBar`：新增门店 · 批量操作 | — |

{cols: 30% auto}

| 操作 | 结果 |
|---|---|
| 宫格 / 第 2 级胶囊 | `navigateTo shop-list?level+1&type&id`，路径经 eventChannel `changeTreeList` 传入 |
| 卡片 | `shop-detail?id&fixSellerId`；带 `redirectUrl` 打开时改跳调用方 |
| 门店号 / 编辑 | `ip-all-list?code=preQrCode&shopId=` / `shop-edit?id=` |
| ...（动作单） | 一店一群：取 `metadata.custom.eid` 调 `makePhoneCall`，取不到 toast「未查询到手机信息」；下架 / 上架：showModal「确认下架此门店？ / 下架此门店将会失效」，确认后写 `status`；删除（红字）：showModal「确认删除此门店？ / 删除后门店将会永久失效」 |
| 批量操作 | 卡片前出圆形勾选；底栏换成编辑标签 / 回收 / 取消编辑；有勾选时上方出「全选 已选择 N 条数据 取消选择」 |
| 批量 › 编辑标签 | showModal「编辑标签提示 / 确定要编辑N条门店标签吗?」→ 每家门店各开一次标签选择页，写回覆盖 `tags` |
| 批量 › 回收 | showModal「回收提示 / 确定要回收N家门店吗?」→ 逐个 `setTimeout` 删除，无汇总提示 |
| 未勾选就点批量动作 | toast「请勾选要批量操作的数据」 |
| 下拉 / 触底 | 回第 1 页 / 每次 10 条追加 |

![fig:ui-shop-03]

{cols: 26% auto}

| 状态 / 页面 | 表现 |
|---|---|
| 加载 | 每次请求 `showLoading`「加载中」；宫格接口未返回时整张宫格卡不出现 |
| 空 | 列表为空时搜索卡内显示 Empty「暂无数据」；企业无门店与筛选无结果同一表现，无清除筛选入口 |
| 城市架构 `shop-city-list` | 系统导航「城市架构」；taro-ui `AtIndexes` 按 `pinyin` 分组，行文字「城市（门店数）」，右侧字母条；点城市 → `shop-list?level=2&type=0&cityCode=`，标题为城市名（直辖市路径为一级名 + 「市辖区」） |

## 四 · 门店详情 · `subpages/shop/shop-detail?id=&tabCurrent=`

**同款 `InfoPage`，头色 `#13c2c2`；底部门店 / 经营 / 数据 / 设置四个 Tab。**

![fig:ui-shop-04]

{cols: 18% 46% auto}

| 区域 | 放什么 | 数据 |
|---|---|---|
| **自定义头** | 青色 10vh，返回；门店 Tab 右侧多一个「...」 | — |
| **头卡**（门店 / 经营 / 数据） | 门店名；门店 Tab 副标题「省-市-区」，经营 / 数据 Tab 副标题取不存在的 `provinceCityArea`，恒为「-」；右侧白色二维码 | `shops/{id}` |
| **门店 Tab · 门店数据 ›** | 员工数 · 客户数 · 群人数（大号数字） | 员工数 = `wxEmployees.length`；客户 / 群人数取 `rpt_daily_shop_data_stat` |
| **门店标签 ›** | 青底白字标签，没有时「暂无标签」 | `tags[metadata.code=SHOP_TAG]` |
| **最新动态** | `Trends`；查看全部 › → `trends-list?targetType=task_v2` | `footprints` |
| **多渠道门店** | 已绑平台前 3 个色块卡（头像、平台名、「正常」+ Code）；没有时 Empty；查看全部 › → 第三方平台绑定 | `metadata.thirdBinding` |
| **经营 Tab** | 门店经营：客户、素材、活动、订单、卡券、达人管理；门店管理：员工、任务、设备、商品管理；门店进销存：采购 | 达人管理无地址 → toast「开发中」；采购 → showModal「功能开发中，敬请期待」 |
| **数据 Tab** | 基础 / 渠道 / 群数据 / 任务四个标签（选中 `#4ed1d1` 底）；基础 = 企业级 `corp-tab`：企微总客户数、流失总客户数、客户群人数、客户群总数、今日新增「-」、今日新增（飞冰）「-」、昨日 / 7日 / 30日新增（含飞冰）+「实时访问数据」（日期范围、数据类型扫码次数 / 扫码人数、24 小时三线：当前 / 1天前 / 7天前） | `vinci_*` 统计 |
| **设置 Tab** | 不显示头卡；成员头像（角标「管理员」绿字 /「店员」黄字）+ ⊕ ⊖ + 「门店成员 N人 ›」；门店分组（值 = 分组名）· 门店标签管理（值 = 标签逗号连接）· 门店架构管理（值「-」连接或「未配置」）· 门店裂变群配置（「已关联N个群聊」/「未关联」）· 第三方平台绑定 | — |

{cols: 30% auto}

| 操作 | 结果 |
|---|---|
| 门店数据 › | `redirectTo` 本页 `tabCurrent=2` |
| 员工数 / 客户数 / 群人数 | 成员页 / `customer-list?shopId=` / 客户群列表 |
| 门店标签卡、门店标签管理 | 标签选择页 → 写回只保留 SHOP_TAG 与管理架构最后一级 |
| 成员 ⊕ / ⊖ | 两个按钮都调企微选人，结果写 `wxEmployees`、`wxStaffs: []`（清空管理员） |
| 门店成员 › | `shop-staff-list?shopId=` |
| 门店分组 | `group-select-list?choose=true&checkItemId=` → 回传后写分组，toast「修改分组成功」 |
| 门店架构管理 | `defined-tag-list?select=true&selectedIds=` |
| 门店裂变群配置 | 客户群列表（标题「群聊设置」）回传 → `wxGroupChats` |
| 第三方平台绑定 | `shop-money-list?id=&name=`（标题「绑定三方平台」） |

![fig:ui-shop-05]

{cols: 30% auto}

| 状态 / 操作 | 表现 |
|---|---|
| 数据 · 渠道 | 每个门店号一张灰卡：名称（客户总数:N）+ 昨日 / 7日 / 30日扫码、昨日 / 7日 / 30日新增；无数据 Empty |
| 数据 · 群数据 | 每群一张卡：当前人数（实际取昨日入群）、群总人数与流失人数（每张卡都取门店级合计）、昨日 / 7日 / 30日入群、昨日 / 7日 / 30日流失；点卡跳 `groupchatUrl`（未定义） |
| 数据 · 任务 | 一张卡：门店名 + 昨日 / 7日 / 30日新增（群）、客户数、群人数、群总数；统计入参写死测试企业与 2024 日期，点卡跳回本页 |
| 头卡二维码 | `AtFloatLayout` 全屏：左上 ×、标题「门店码」；卡片「门店码 / 门店名」+ 二维码 +「扫门店码·分享门店码」；「保存到相册」→ toast「保存成功！」 |
| 右上「...」 | 动作单：下架 / 上架 · 编辑（`shop-edit?id&fixSellerId`）· 删除（红字，showModal「确认删除此门店？ / 删除后相应门店将会永久失效」→ toast「操作成功」→ 返回） |

## 五 · 创建 / 编辑门店 · `subpages/shop/shop-edit`

![fig:ui-shop-06]

{cols: 22% 46% auto}

| 分区 | 字段 | 规则 |
|---|---|---|
| 选择类型（公共页） | 青色系统导航「选择类型」；零售：实体店铺、商城店铺、知识店铺；电商：微信小店、京东店铺、淘宝店铺、天猫店铺、拼多多店铺、抖音店铺；另拼接 `SHOP_TYPE_MANAGE` 内容 | 点类型 → `shop-edit?from=index｜list&type=` |
| 头部 | 青色 10vh 自定义头，标题「创建门店」/「编辑门店」；`AtTabs` 门店 / 设置 | — |
| 基本信息 | 店铺名称*（请输入店铺名称）、门店简介多行框、绑定激活码*（Picker，只取前 5 条）、自定义分组（→ 分组列表） | — |
| 地址信息 | 详细地址*（请填写 + 地图按钮 `chooseLocation`）、选点后出「省-市-区」、红字「经纬度将根据选择地址自动生成」、经度*、纬度* | 手输详细地址写进 `name` |
| 门店图片 | 门店头图*（1 张）、门店环境照片（≤3） | — |
| 营业信息 | 联系人、联系电话* | — |
| 门店运营信息 | 三方门店Code、入群链接 | `metadata.thirdShopCode / groupLink` |
| 设置页签 | 成员头像（角标「店长」/「店员」）+ ⊕ ⊖ +「门店成员 N人 ›」；门店标签管理、门店分组管理、门店管理架构（值未选时「未设置」）、第三方平台绑定（说明为空） | — |
| 底栏 | `BottomBtnGroup`：取消（浅底青字）· 保存（`#4ed1d1` 底白字） | — |

校验顺序：请输入店铺名称 → 请输入联系电话 → 请上传门店头图 → 请查询地址信息 → 请输入经度 → 请输入纬度 →（新建）请选择激活码，均为 toast。新建先核销激活码再 `POST /shops`，成功 toast「操作成功」。编辑模式调用不存在的 `shop.getWithSellerId`，取不到数据。

## 六 · 门店成员与第三方平台

![fig:ui-shop-07]

{cols: 30% auto}

| 页面 / 操作 | 结果 |
|---|---|
| 成员 `shop-staff-list?shopId=` | 青色自定义头「门店成员」+「...」；白底列表：头像、企微姓名、「@管理员」（绿）/「@店员」（橙）、小字「设为管理」+ `AtSwitch`（青） |
| 设为管理开关 | 有 `shopId` 时立即 `PUT` 并刷新；编辑页本地模式只改本页状态 |
| 「...」 | 动作单：新增成员 / 删除成员 |
| 删除成员 | 行首出勾选圈；底部灰条「取消」「确认移除」 |
| 第三方平台 `shop-money-list` | 系统导航「第三方平台绑定」；「已绑定门店」（右侧「绑定 ›」无动作）：平台色块卡 + 「正常」+ Code + 底部「解绑」；「你还可以绑定」（「更多 ›」无动作）：7 个平台浅蓝卡 +「立即绑定」，已绑平台也照样列出 |
| 立即绑定 | `AtModal`「添加三方门店」+ 输入框「请输入三方Code」；空值 toast「请输入三方Code」；有 `id` 时直接 `PUT metadata.thirdBinding` 并 toast「操作成功」，编辑页调用时回传整个 `metadata` |

## 七 · 门店架构管理 · 网格 · 分组 · 标签详情

**架构与分组同一页 `defined-tag-list`（`type=CUSTOM_TAG` 为分组），网格是 `shop-grid-list`，标签详情是 `shop-tag-info`。**

![fig:ui-shop-08]

{cols: 24% auto}

| 页面 / 状态 | 表现 |
|---|---|
| 第 1 级 | 系统导航「门店管理架构管理」；白色圆角行（图标 + 名称 + ›）；底部只有「添加架构」 |
| 节点内（第 2、3 级） | 标题为节点名；三段 `DocHeader`：绑定成员（企微头像 + 姓名）、子架构（行）、关联门店（卡：头图、名称 + 类型角标、地址、门店管理员、创建时间）；底部添加门店 · 添加子架构（第 3 级不出现）· 更多管理 |
| 添加架构 / 子架构 | `AtModal` 标题「添加架构 /添加子架构」+ 输入框「请输入架构名称」；空值 toast「请输入架构名称」；成功 toast「创建成功」 |
| 添加门店 | `shop-select-list?mode=multi`，每点一次「加门店」回传一次并立即写库 |
| 更多管理 | 动作单：编辑架构 · 编辑成员（企微选人）· 移除门店（有关联门店时文字反而置灰）· 删除该架构（showModal「提示 / 请确认是否要删除该架构」，确认红色「确认删除」） |
| 选择模式 | 门店详情「门店架构管理」带 `select=true` 进入：行首单选图标，点行仍下钻；底部「取消」「确认」，确认后 `navigateBack(level)` 回传 |

![fig:ui-shop-09]

{cols: 24% auto}

| 页面 / 状态 | 表现 |
|---|---|
| 门店网格列表 `shop-grid-list` | 系统导航「门店网格列表」；网格目录行；底部「添加网格」→ `AtModal`「添加网格」+「请输入网格名称」 |
| 网格内 | 标题仍为「门店网格列表」；「关联门店」卡片；底部添加门店（→ `shop-grid-select-list?mode=multi`）· 更多管理（编辑当前网格 / 移除门店 / 删除该网格，删除确认「请确认是否要删除该网格」） |
| 门店分组管理 `defined-tag-list?type=CUSTOM_TAG` | 标题「门店分组管理」；一级分组行；底部「添加分组」；进分组后只有关联门店，底部添加门店 · 更多管理 |
| 门店标签详情 `shop-tag-info?id=` | 系统导航先显示「门店标签管理」，取到后换成标签名；白底行（门店头图 + 名称 + ›）；底部灰条：添加门店 · 移除门店 · 修改标签；行点进数据版详情 `shop-info`；修改标签 → `AtModal`「修改当前标签名称」 |

## 八 · 选择页

![fig:ui-shop-10]

{cols: 30% auto}

| 页面 | 表现 |
|---|---|
| 选择门店 `shop-select-list` | 青色自定义头「选择门店」；`AtSearchBar`；卡片同架构页门店卡，右下「加门店」/ 灰字「已添加」（`isBack` 时「选择门店」/「已选择」）；点「已添加」→ 动作单标题「移除后，该门店将不会展示」+「移除门店」 |
| 分组列表 `group-select-list` | 系统导航「分组列表」；白卡行（图标 + 分组名），当前分组右侧青色对勾；点行回传并返回；无数据 Empty |
| 门店组 `shop-checked` | 系统导航「门店组」；搜索「请输入查询」；「已选中门店」灰胶囊（点胶囊移除），未选时「未有门店被选中」；「门店列表」勾选行；`type=checked` 时多一个「全选」开关；底部取消 / 确定 |
| 选择裂变群链接 `shop-select-configuration` | 青色自定义头；`AtSearchBar`；卡片：二维码、「群名（群链接）」+ 橙色「正常 / 关闭」角标、群链接、种子群、创建时间、「选择链接 / 加链接」/「已添加」；底部 `BottomBtnGroup`：返回 · 新建裂变群 |

## 九 · 门店裂变群

![fig:ui-shop-11]

{cols: 30% auto}

| 页面 / 操作 | 结果 |
|---|---|
| 列表 `shop-group-configuration` | 系统导航「裂变群链接列表」；`Filter` + 排序（动作单「按添加时间排序」）；「门店裂变群链接N个」；卡片：二维码（点击预览）、群名（群链接）+ 复制图标（toast「链接已复制」）、状态（文字恒为绿色，「正常 / 关闭」）、群链接、种子群、关联门店、时间、「...」（动作单：删除，确认「删除提示 / 确定要删除该群链接吗?」）、编辑；底部新增群链接 / 批量操作（回收：「回收提示 / 确定要回收N个裂变群链接吗?」） |
| 名称补查 | 每页拉全量群列表与门店列表在前端匹配种子群名、门店名 |
| 创建 / 编辑 `shop-group-setup?id=` | 青色自定义头「创建门店裂变群链接 / 编辑门店裂变群链接」（系统配置标题误为「创建门店」）；基本信息：选择已有群*（→ 客户群选择页）、关联门店*（Picker 禁用，由所选群带出）、群聊名称*、群序号*、备注；底部取消 / 保存 |
| 校验 | 请选择已有群 → 群聊未关联门店 → 请输入群聊名称 → 请输入群序号（toast） |
| 提交 | 成功 toast「操作成功」并返回；loading 立即复位 |

## 十 · 重构调整

{cols: 42% auto}

| 原行为 | 重构后行为 |
|---|---|
| 首页「活跃门店数」显示企业在职员工数 | 接口确定前隐藏（B1） |
| 首页门店 Tab 动态卡标题「最新动态创建」 | 改为「最新动态」 |
| 网格「本月新增」写死 0；网格总数用历史网格标签 GROUP_TAG，与「企业全部门店网格」取的网格目录不一致 | 统一按网格目录 `catalogs(SHOPGRID)` 计数与按创建时间计算 |
| 两次 footprints 后到者覆盖，两 Tab 动态相同 | 各取各的 |
| 门店 Tab 的日期范围被注释、网格 Tab 选日期不重请求 | 两 Tab 同一套日期 + 指标控件，切换重请求；自定义区间暂隐藏 |
| 首页导航与头卡橙色 `#ff7007`、详情青色 | 统一品牌色 `#13c2c2` |
| 列表首屏 `showLoading` 遮罩、宫格卡整张缺失 | 首屏骨架；下拉回第 1 页 |
| 企业无门店与筛选无结果都只显示「暂无数据」 | 区分：无门店给「创建门店」，筛选无结果给「清除筛选」 |
| 批量编辑标签对每家门店各开一次标签页，写回抹掉架构与网格 | 只开一次；`merge` 保留其它归类；汇总结果 |
| 批量回收逐个 setTimeout 删除、无结果提示 | 统一确认、汇总提示、刷新 |
| 模块级变量存分页与下钻路径，重入不重置 | 页面 data |
| 「一店一群」拿 `metadata.custom.eid` 当电话拨打 | 打开门店群，无群隐藏（C4） |
| 详情门店 Tab 不展示地址、经纬度、联系人（`getInfoList` 组装了但 `InfoPage` 不渲染）；经营 / 数据 Tab 副标题恒为「-」 | 门店 Tab 增加位置卡（地址、导航、联系人，不展示号码）；副标题统一「省-市-区」 |
| 经营 Tab「达人管理」toast「开发中」、「采购」弹「功能开发中，敬请期待」 | 未实现入口置灰或隐藏（A15） |
| 数据 · 基础显示企业级 `corp-tab` 数据 | 改为本门店统计（客户 / 实时访问 / 昨日数据） |
| 群数据卡「当前人数」取昨日入群、「群总人数 / 流失人数」每张卡都是门店合计；点卡跳 `groupchatUrl`（undefined） | 按群取值；跳群详情 |
| 任务页签写死测试企业与 2024 日期；任务卡跳回本页 | 当前企业、本门店、近 30 天；去掉点击 |
| 改标签只保留管理架构最后一级 | `merge` 保留全部非 SHOP_TAG 项 |
| 成员 ⊕ ⊖ 都调选人，写 `wxStaffs: []` 清空管理员 | 管理员 = 原管理员 ∩ 新成员；⊖ 进成员页删除态 |
| 详情称「管理员」、编辑页称「店长」 | 统一「管理员」 |
| 统计用空 `fixSellerId` 拼出 `/sellers/undefined/…` | 为空回落当前企业 |
| 「门店数据 ›」`redirectTo` 本页切 Tab | 页内切 Tab |
| 数据版详情 `shop-info` 独立一页、设置 7 项无动作 | 并入详情数据 Tab，入口改跳 `tab=data` |
| 编辑门店、服务端模式成员页调用不存在的 `shop.getWithSellerId` | `GET /shops/{id}` 带 `sellerId` |
| 手输地址写进店名 | 写 `location.address` |
| 「自定义分组」与「门店分组管理」两处并存，后者结果被提交覆盖 | 合并为一项（CUSTOM_TAG 单选）；删除 `defined-shopTag-list` |
| 提交 `tags` 丢失原 GROUP_TAG | `merge` 保留 |
| 激活码 Picker 只取前 5 条；新建 loading 先复位、失败无提示 | 可搜索分页选择；全程 loading、提示后端原因 |
| 腾讯位置服务 key 写在前端 | 后端代理逆地址解析 |
| 选人传入已选值是对象数组 | 传 id 数组 |
| 三方平台「你还可以绑定」列出已绑平台、可重复绑；「绑定 ›」「更多 ›」无动作；编辑页回传整个 metadata | 已绑平台不再可绑、可改 Code；去掉无动作入口；只回传 `thirdBinding` |
| 架构「更多管理」里「移除门店」有门店时置灰、无门店时可点 | 有门店才可点 |
| 分组挂门店写 `customTags=[GROUP_TAG…, SHOP_TAG…, 本分组]`；移除门店整列清空 | `customTags=[本分组]`；只摘本节点 |
| 架构选择跨多级 `navigateBack(level)` 回传；分组模式删除确认、空名提示仍写「架构」 | 页内下钻单级返回；文案按 kind |
| 架构 / 分组 / 网格是三套页面（`defined-tag-list`、`shop-grid-list`） | 合并为 `classify?kind=org｜group｜grid`，面包屑下钻 |
| 网格内页标题仍为「门店网格列表」；网格内门店不分页、重复请求、加门店后刷新两次、静默改归属 | 标题为网格名；分页、单次请求与刷新；标注「已属其他网格」 |
| 选择页每点一次回传一次、无空态；7 个选择页（`shop-select-list`、`shop-grid-select-list`、`shop-checked`、`group-select-list`、`shop-select-configuration` 等）；`shop-checked` 标题「门店组」 | 合并为 `picker?kind=&mode=`，确定时一次回传；空态；标题「选择门店」 |
| 裂变群列表拉全量匹配名称；状态文字恒为绿色；表单系统标题误为「创建门店」、loading 立即复位 | 按 id 补查；「关闭」用灰色；标题与 loading 修正 |
| 路由 `shop-tag-info` 与目录 `shop-tag-Info` 大小写不一致；门店行跳数据版详情 | 统一小写；跳 `shop-detail?tab=data` |
| 页内不判断职位 | 非管理员直达显示无权限页 |

## 十一 · 与实际运行的差距

界面图按源码还原，尚未与企业微信中实际运行逐屏核对（`_mockups/_real/` 暂无截图）。图片类图标（`InfoPage` 头卡、底部 Tab、管理菜单）用示意图标代替远程 PNG；`AtTabBar` 文字颜色按主题色推断。按源码可预见：编辑门店与成员页服务端模式无数据；两个首页 Tab 动态相同；详情任务页签恒显示测试企业数据。

## 十二 · 待确认与规划

{cols: 8% auto}

| # | 事项 |
|---|---|
| A8 | [[待确认: 门店类型模板的自定义字段是否在建店表单渲染并保存。建议默认：渲染并保存]] |
| A15 | [[待确认: 详情经营 Tab 未实现入口（达人管理、采购）重构后置灰还是隐藏。建议默认：隐藏]] |
| B1 | [[待确认: 「活跃门店数」、网格员工 / 好友数、详情任务页签入参接哪个统计。建议默认：接口确定前隐藏]] |
| C4 | [[待确认: 列表「一店一群」做成什么。建议默认：打开门店群（企微 `openEnterpriseChat`），无群时隐藏]] |
| A17 | [[待确认: 门店号列表 `place-list` / `place-edit` 是否由门店号节点完全承接。建议默认：是，不重构]] |
| D17 | [[待确认: 门店 `tags[]` 元素以 `id` 还是 `eid` 识别、`PUT /shops/{id}` 是否局部更新、`shops/count` 的完整返回、裂变群列表能否由后端补 `shopName` `groupName`。建议默认：按"先取全量再合并、前端按 id 补查"实施，后端确认后简化]] |
| D18 | [[待确认: 激活码先核销再建店，建店失败时激活码已被消耗。建议默认：请后端提供一体化建店接口；未提供前失败提示联系管理员]] |
| — | [[规划: 标签中心计划把各类标签详情统一进 `tag-info`；门店标签的挂门店能力（本页 `shop-tag-info`）届时作为 `tag-info` 的门店类型分支或保留独立页，二者择一]] |
