---
title: 门店 原型
subtitle: 门店首页 · 列表 · 详情 · 建店 · 成员与三方平台 · 架构 / 网格 / 分组 · 标签详情 · 统一选择页 · 裂变群 · 11 组 41 屏高保真原型（照当前原生实现还原）
audience: internal
state: 草案
updated: 2026-12-10
sources: [miniprogram/subpages/shop/index.js, miniprogram/subpages/shop/index.wxml, miniprogram/subpages/shop/lib.js, miniprogram/subpages/shop/shop-list/index.js, miniprogram/subpages/shop/components/shop-list/index.js, miniprogram/subpages/shop/components/shop-list/index.wxml, miniprogram/subpages/shop/components/shop-card/index.wxml, miniprogram/subpages/shop/shop-city-list/index.js, miniprogram/subpages/shop/shop-detail/index.js, miniprogram/subpages/shop/shop-detail/index.wxml, miniprogram/subpages/shop/shop-edit/index.js, miniprogram/subpages/shop/shop-edit/index.wxml, miniprogram/subpages/shop/shop-staff-list/index.js, miniprogram/subpages/shop/shop-money-list/index.js, miniprogram/subpages/shop/classify.js, miniprogram/subpages/shop/classify.wxml, miniprogram/subpages/shop/picker.js, miniprogram/subpages/shop/picker.wxml, miniprogram/subpages/shop/shop-tag-info/index.js, miniprogram/subpages/shop/shop-group-configuration/index.js, miniprogram/subpages/shop/shop-group-setup/index.js, miniprogram/services/shop.js, miniprogram/components/info-shell/index.wxml, miniprogram/components/filter-grid/index.js, miniprogram/components/location-field/index.js, miniprogram/compon/type-list/index.js, miniprogram/pages/subpackage/groupchat/groupchat-list/index.js, docs/design/_mockups/08-shop/index.html, docs/design/_legacy/60-shop/shop-prototype.md]
---

> **一分钟读懂**
> **① 入口** —— 管理 Tab › 线下零售网络 › 门店；各页页内判职位，非管理员显示「仅企业管理员可用」。另有跨节点入口：各表单选门店走统一选择页 `subpages/shop/picker`，商务中心 › 门店进 `shop-list?sellerId=`。
> **② 主屏** —— 原生 `info-shell` 组件：橙色自定义头 + 橙色头卡 +「创建一个门店 / 网格」+ 卡片，底部门店 / 门店网格 / 管理三个图片 Tab。门店详情是同一组件 `theme="brand"`（青色），四个 Tab。
> **③ 关键状态** —— 首屏骨架、空态区分「还没有门店」与「没有符合条件的门店 + 清除筛选」、面包屑下钻、批量回收确认、卡片动作单；建店缺项标红 + toast；成员删除态；三方绑定可编辑弹窗；架构选择模式；裂变群「群聊未关联门店」。
> **④ 与重构的关系** —— 界面图照当前原生实现（`miniprogram/`）还原；与原 Taro 应用的差别统一写在第十节「重构调整」。
> **⑤ 现状** —— 高保真原型，示意数据，不是运行截图。原型文件：`docs/design/_mockups/08-shop/index.html`。结构见 [门店 架构](shop-architecture.md)。

## 一 · 入口与位置

{cols: 32% 36% auto}

| 入口 | 落点 | 条件 |
|---|---|---|
| 管理 Tab › 线下零售网络 › 门店 | `subpages/shop/index` | 页内判 `ADMIN`，否则「仅企业管理员可用」 |
| 商务中心 › 门店 | `subpages/shop/shop-list/index?sellerId=` | 跨企业查看；商户详情「门店」页签以只读方式复用 `shop-list` 组件 |
| 素材、卡券、设备、门店号、点位、商品、客户群等 › 选门店 | `subpages/shop/picker?kind=shop&mode=single｜multi` | `openPage` + eventChannel，确定时一次回传 |
| 员工选择 › 按区域选门店 | `subpages/shop/picker?kind=shop&mode=multi&filter=area` | 城市 / 战区宫格下钻 + 全选 |
| 门店标签详情 | `subpages/shop/shop-tag-info/index?id=` | 页面保留；新应用标签中心的标签行进通用 `tag-info`，暂无页面跳入 |
| 头卡二维码 | 生成 `subpages/shop/shop-detail/index?id=` 的小程序码；扫码 `scene` 经 `sceneQuery` 还原 `id` / `fixSellerId` | 门店详情带头卡的三个 Tab |

## 二 · 主屏 · 门店首页 `subpages/shop/index`

![fig:ui-shop-01]

{cols: 18% 46% auto}

| 区域 | 放什么 | 数据 |
|---|---|---|
| **自定义头** | `info-shell` 默认 `theme="sub"`：橙色 `#ff7007`，只有返回箭头，无标题 | — |
| **头卡** | 图标 +「门店」/「门店网格」+ 两行说明（照 `TABS.desc` 原文）；管理 Tab 不显示 | 常量 |
| **创建一个门店 / 网格** | 白条：图标 +「创建一个门店」「创建一个网格」+ › | 门店 → 公共选择类型页；网格 → `classify?kind=grid&create=1` |
| **企业全部门店 ›** | 「N 个」+「共 N 位店员」；统计未返回时大数字为灰块、店员数「—」 | `shops` 的 `total`；店员数 = `staffCount()` 的 `total` |
| **门店数据** | 门店总数 · 本月新增 · 活跃门店数（恒「—」，B1）；`chart-options`「日期范围」近7天 / 近30天 +「数据指标」新增门店 / 门店总数；`line-chart` 折线，另有加载 / 失败重试 / 暂无数据 | 本月新增 = `status=PUBLISHED` 且 `createdTimeGte=本月1日` 的 `total`；折线 `vinci_seller_shop_count_stat(dateType=7｜30)` |
| **最新动态** | `trends-feed`；查看全部 › → `compon/trends-list?targetType=sellerShop` | `footprints(sellerShop)` |
| **企业全部门店网格 ›** | 网格目录数 +「个」+「共 N 家门店」（N 取门店总数） | `catalogs?type=SHOPGRID` |
| **门店网格数据** | 网格总数 · 本月新增 · 活跃网格数（恒「—」）；日期范围 + 数据指标（新增网格 / 网格总数）；折线 | 网格总数 / 本月新增都按网格目录（本月新增按 `createdTime` 过滤）；折线 `vinci_date_shop_group_data_stat` |
| **最新动态（网格 Tab）** | 同上，各取各的 | `footprints(VINCI_SC_SHOP)` |
| **管理 Tab** | 不显示头卡；门店类型管理 · 门店分组管理 · 门店标签管理 · 门店架构管理 · 门店城市区域管理 · 门店裂变群管理，各一张白卡（图标 + 名称 + 说明 + ›） | `MANAGE` 常量 |
| **底部 Tab** | 门店 / 门店网格 / 管理，CDN 图片图标，选中青色 | `info-shell` tabbar |

{cols: 30% auto}

| 操作 | 结果 |
|---|---|
| 创建一个门店 | `openPage('/compon/type-list/index?mode=pick&type=SHOP_TYPE_MANAGE&headTitle=选择类型', {extraGroups, gotoUrl: shop-edit?from=index})` |
| 企业全部门店 › | `shop-list` |
| 创建一个网格 | `classify?kind=grid&create=1`，进页即弹「添加网格」 |
| 企业全部门店网格 › | `classify?kind=grid` |
| 日期范围 近7天 / 近30天 | 重新请求该 Tab 折线；数据指标只重画 |
| 门店类型管理 | `compon/type-list?mode=manage&type=SHOP_TYPE_MANAGE`，内置类型只读 |
| 门店分组管理 | `classify?kind=group` |
| 门店标签管理 | 标签中心 `pages/subpackage/tag/tag-list/index?type=SHOP_TAG` |
| 门店架构管理 | `classify?kind=org` |
| 门店城市区域管理 | `shop-city-list` |
| 门店裂变群管理 | `shop-group-configuration` |
| 回到首页 / 下拉 | 子页有改动时静默刷新；下拉全部重拉 |

## 三 · 门店列表 · `subpages/shop/shop-list`

**白色系统导航「门店列表」；页面是壳，主体是 `components/shop-list` 组件。城市 / 战区 / 自定义三种宫格在本页面包屑下钻到第 3 级，第 3 级点选作为过滤。**

![fig:ui-shop-02]

{cols: 18% 46% auto}

| 区域 | 放什么 | 数据 |
|---|---|---|
| **筛选类型** | 第 1 级 `filter-grid`：页签城市 / 战区 / 自定义 + 3 列格子（名称 + 门店数，按数量降序），超过 3 行折叠「展开」；无节点时「暂无X数据」 | `shops/count?type=0/1/2` |
| **第 2、3 级** | 面包屑「全部 › 省 › 市」，标题同步为节点名；下级灰块（名称 + 数量），第 3 级点中变青底，再点取消；「暂无下级」 | 同上，带 `provinceCode` / `cityCode` / `wxTagId` |
| **搜索卡** | `search-bar`「请输入名称」；类型 `picker`（全部类型 + 内置 + 企业自定义）｜「不限标签」→ 标签选择页；「现有门店N家」，批量态加「已选 N」 | `nameLike` `type` `wxTagIds` |
| **门店卡** | `shop-card`：名称 + 类型角标 + 右侧「已上架 / 未上架」；门店标签；灰框：地址、城市架构（省-市-区）、管理架构（「/」连接）；门店管理员（最多 3 人）+ 创建时间；灰底操作钮「···」· 门店号 · 编辑 | `shops?sort=createdTime,desc`，分页 |
| **底栏** | `bottom-bar variant="tool"`：⊕ 新增门店 · 批量操作 | — |

{cols: 30% auto}

| 操作 | 结果 |
|---|---|
| 宫格 / 第 2 级灰块 | 本页下钻一级，面包屑可回任一级 |
| 卡片 | `shop-detail?id=&fixSellerId=` |
| 门店号 / 编辑 | `subpages/ip/ip-all-list/index?shopId=` / `shop-edit?id=` |
| ···（动作单） | 一店一群（仅门店有群时出现）→ 企微 `openEnterpriseChat` 打开第一个群；下架 / 上架：showModal「确认下架此门店？ / 下架此门店将会失效」或「确认上架此门店？ / 上架后门店恢复正常使用」→ 写 `status`；删除：showModal「确认删除此门店？ / 删除后门店将会永久失效」→「删除成功」 |
| 批量操作 | 卡片前出圆形勾选；底栏换编辑标签 / 回收 / 取消编辑 |
| 批量 › 编辑标签 | 确认「编辑标签提示 / 确定要编辑N条门店标签吗?」→ 只开一次标签选择页 → 逐家写回 SHOP_TAG（保留其它归类），汇总提示 |
| 批量 › 回收 | 确认「回收提示 / 确定要回收N家门店吗?」→ 并发删除，汇总「删除成功」或「X 项成功，Y 项失败」 |
| 未勾选就点批量动作 | toast「请勾选要批量操作的数据」 |
| 下拉 / 触底 | 宫格与列表回第 1 页 / 分页追加 |

![fig:ui-shop-03]

{cols: 26% auto}

| 状态 / 页面 | 表现 |
|---|---|
| 加载 | 首屏格子与卡片灰色骨架；续页「加载中…」，失败「加载失败，点击重试」 |
| 空 | 有筛选或已下钻：Empty「没有符合条件的门店」+「清除筛选」；企业无门店：「还没有门店」+「创建门店」；只读嵌入「暂无门店」 |
| 城市架构 `shop-city-list` | 系统导航「城市架构」；`search-bar`「搜索城市」；按 `pinyin` 首字母分组，行文字「城市（门店数）」，右侧字母条点按定位；点城市 → `shop-list?cityCode=&title=城市名` |

## 四 · 门店详情 · `subpages/shop/shop-detail?id=&tab=`

**同一个 `info-shell`，`theme="brand"` 青色头；底部门店 / 经营 / 数据 / 设置四个 Tab；`tab=main｜biz｜data｜set` 指定初始页签。**

![fig:ui-shop-04]

{cols: 18% 46% auto}

| 区域 | 放什么 | 数据 |
|---|---|---|
| **头卡**（门店 / 经营 / 数据） | 门店名 + 副标题「省-市-区」；右侧白色二维码与「···」 | `shops/{id}`（带 `sellerId`） |
| **门店 Tab · 门店数据 ›** | 员工数 · 客户数 · 群人数（大号数字，统计未返回显示「—」） | 员工数 = `wxEmployees.length`；客户 / 群人数取 `rpt_daily_shop_data_stat`（服务站门店取 `vinci_shop_level4_rpt_fb_customer_stat`） |
| **门店信息** | 标题右侧「类型 · 已上架 / 未上架」；`location-card`（地图 + 地址 + 导航）；联系人与电话、门店简介（有才显示） | `location` |
| **门店标签 ›** | 青底标签，没有时「暂无标签」 | SHOP_TAG |
| **最新动态** | `trends-feed`；查看全部 › → `trends-list?targetType=task_v2&id=` | `footprints(task_v2, 门店id)` |
| **多渠道门店** | 已绑平台前 3 个色块卡（头像、平台名、「正常」+ Code）；没有时「暂无数据」；查看全部 › → 第三方平台绑定 | `metadata.thirdBinding` |
| **经营 Tab** | 门店经营：客户、素材、活动、订单、卡券管理；门店管理：员工、任务、设备、商品管理（图标 + 名称 + ›） | 各模块列表带 `shopId` |
| **数据 Tab** | 分段 基础 / 渠道 / 群数据 / 任务；基础 = 客户数据 12 块（企微总客户数 … 30日新增（飞冰），「今日新增」两项为「-」）+ 实时访问数据（数据类型扫码次数 / 扫码人数，当前 / 1天前 / 7天前三线）+ 昨日数据（日 / 周 / 月环比）+ 客户数据折线（近7天 / 近30天，5 个指标） | `vinci_shop_rpt_fb_customer_stat`、`h5visit_stat_instant`、`vinci_connect_operate_data`、`common_seller_stat`，均按本门店 |
| **设置 Tab** | 不显示头卡；成员头像（角标「管理员」/「店员」）+ ⊕ ⊖（有成员才出 ⊖）+「门店成员 N人 ›」；门店分组 · 门店标签管理 · 门店架构管理 · 门店裂变群配置 · 第三方平台绑定，各一张卡（图标、名称、右侧当前值、说明） | 当前值：分组名或「未设置」、「N个标签」、架构「/」连接或「未配置」、「已关联N个群聊 / 未关联」、「已绑定N个 / 未绑定」 |

{cols: 30% auto}

| 操作 | 结果 |
|---|---|
| 门店数据 › | 页内切到数据 Tab |
| 员工数 / 客户数 / 群人数 | 成员页 / `customer-list?shopId=` / 客户群列表 |
| 门店标签卡、门店标签管理 | `compon/tag-picker?mode=flat` → 只改 SHOP_TAG，保留其它归类 |
| 成员 ⊕ | 企微选人（传已选 id）→ 新成员全集；管理员 = 原管理员 ∩ 新成员 |
| 成员 ⊖ | `shop-staff-list?shopId=&mode=remove`，直接进删除态 |
| 门店成员 › | `shop-staff-list?shopId=` |
| 门店分组 | `picker?kind=shopGroup&mode=single` → 写 CUSTOM_TAG |
| 门店架构管理 | `classify?kind=org&mode=select` → 节点连同祖先写入 |
| 门店裂变群配置 | `pages/subpackage/groupchat/groupchat-list?id=&name=&type=GROUP_CHAT_JOIN_WAY`（标题「团队内部群」）→ 写 `wxGroupChats` / `metadata.groupLink` |
| 第三方平台绑定 | `shop-money-list?id=&name=` |

![fig:ui-shop-05]

{cols: 30% auto}

| 状态 / 操作 | 表现 |
|---|---|
| 数据 · 渠道 | 每个门店号一张灰卡：名称（客户总数:N）+ 昨日 / 7日 / 30日扫码、昨日 / 7日 / 30日新增；无数据「暂无门店号数据」 |
| 数据 · 群数据 | 每群一张卡：昨日 / 7日 / 30日入群、昨日 / 7日 / 30日流失（按群取值）；点卡 → `subpages/customer/groupchat-detail?id=`；无数据「暂无群数据」；服务站门店分页 20 条触底续页 |
| 数据 · 任务 | 一张卡：门店名 + 昨日 / 7日 / 30日新增（群）、客户数、群人数、群总数；当前企业、本门店、近 30 天；不可点 |
| 头卡二维码 | `info-shell` 全屏浮层：左上 ×、标题「门店码」；卡片「门店码 / 门店名」+ 小程序码（长按可识别）+「扫门店码·分享门店」；「保存到相册」 |
| 右上「···」 | 动作单：下架 / 上架 · 编辑（`shop-edit?id&fixSellerId`）· 删除（showModal「确认删除此门店？ / 删除后相应门店将会永久失效」→「删除成功」→ 返回） |
| 加载 / 异常 | 骨架；失败「加载失败」可重试；404「门店不存在或已删除」 |

## 五 · 创建 / 编辑门店 · `subpages/shop/shop-edit`

![fig:ui-shop-06]

{cols: 22% 46% auto}

| 分区 | 字段 | 规则 |
|---|---|---|
| 选择类型（公共页） | `compon/type-list?mode=pick`，青色导航「选择类型」；零售：实体店铺、商城店铺、知识店铺；电商：微信小店、京东、淘宝、天猫、拼多多、抖音店铺，带「系统」角标；其后接 `SHOP_TYPE_MANAGE` 自定义类型 | 点类型 → `shop-edit?from=index｜list&type=` |
| 头部 | `nav-header` 青色，标题「创建门店」/「编辑门店」；`tabs` 门店 / 设置 | — |
| 基本信息 | 门店类型（只读，有才显示）、店铺名称*、门店简介多行框、绑定激活码*（仅新建；底部 `popup`「选择激活码」，可搜索、分页） | — |
| 地址信息 | `location-field`：详细地址*（右侧地图 `chooseLocation`）、经度*、纬度* | 地址写 `location.address`；省市区由逆地址解析回填 |
| 门店图片 | 门店头图*（1 张）、门店环境照片（≤3） | `media` COVER / BANNER |
| 营业信息 | 联系人、联系电话* | — |
| 门店运营信息 | 三方门店Code、入群链接 | `metadata.thirdShopCode / groupLink` |
| 类型字段 | 自定义类型的模板字段（文本 / 数字 / 多行 / 图片），必填带 * | A8：`control_list` |
| 设置页签 | 成员头像（角标「管理员」/「店员」，点头像切换）+ ⊕ +「门店成员 N人 · 点头像切换管理员 / 店员」；门店标签管理、门店分组管理（单选）、门店管理架构（未选「未配置」）、第三方平台绑定（「已绑定N个 / 未绑定」） | — |
| 底栏 | `bottom-bar`：取消 · 保存（保存中 loading） | — |

校验顺序：请输入店铺名称 → 请输入联系电话 → 请上传门店头图 → 请查询地址信息 → 请输入经度 → 请输入纬度 →（新建）请选择激活码 → 类型必填字段「请填写X」。出错项标红、切回门店页签并滚动定位，同时 toast。新建先核销激活码再 `POST /shops`：核销失败弹「激活码核销失败」，建店失败弹「建店失败 / 激活码已核销…请联系管理员处理」；成功「操作成功」，从首页进入的换成门店列表，否则返回列表。编辑按 `GET /shops/{id}` 带 `sellerId` 取数，保存后返回。

## 六 · 门店成员与第三方平台

![fig:ui-shop-07]

{cols: 30% auto}

| 页面 / 操作 | 结果 |
|---|---|
| 成员 `shop-staff-list?shopId=` | `nav-header` 青色「门店成员」；「共N人」+「···」；白底列表：头像、企微姓名、「@管理员」（绿）/「@店员」（橙）、「设为管理」+ 原生 `switch`（青） |
| 设为管理开关 | 立即写回，失败回滚开关；成功后通知详情刷新 |
| 「···」 | 动作单：新增成员 / 删除成员 |
| 删除成员 | 行首出勾选圈；底部「取消」「确认移除(N)」→ showModal「确定要移除N名成员吗？」→「移除成功」；从详情 ⊖ 进入的移除后返回 |
| 空 | 「暂无门店成员」+「新增成员」 |
| 第三方平台 `shop-money-list` | 系统导航「第三方平台绑定」；门店名；「已绑定门店」：平台色卡 +「正常」+ Code ✎ + 底部「解绑」，没有时「暂未绑定第三方平台门店」；「你还可以绑定」：只列未绑定平台，浅蓝卡 +「立即绑定」 |
| 立即绑定 / 改 Code | 可编辑 showModal「添加三方门店」/「修改XXCode」，占位「请输入三方Code」；空值 toast「请输入三方Code」；成功「绑定成功 / 修改成功」 |
| 解绑 | showModal「确定解绑X吗？」→「解绑成功」 |
| 新建门店时进入 | 本地模式，不写接口，只把 `thirdBinding` 经 `saved` 回传表单 |

## 七 · 门店架构管理 · 网格 · 分组 · 标签详情

**架构、分组、网格合并为一个归类页 `subpages/shop/classify?kind=org｜group｜grid`（点位 / 商业体分组也用它），页内面包屑下钻；标签详情是 `shop-tag-info`。**

![fig:ui-shop-08]

{cols: 24% auto}

| 页面 / 状态 | 表现 |
|---|---|
| 第 1 级 | 导航「门店管理架构管理」；白卡节点行（图标 + 名称 + ›）；底部只有「添加架构」；无架构时「暂无架构」+ 添加 |
| 节点内（第 2、3 级） | 标题为节点名；面包屑「全部 › …」；绑定成员（企微姓名，空「暂无绑定成员」）、子架构行、「关联门店（N）」紧凑门店卡（分页）；底部添加门店 · 添加子架构（第 3 级不出现）· 更多管理 |
| 添加架构 / 子架构 | 可编辑 showModal「添加架构 / 添加子架构」，占位「请输入架构名称」；空值「请输入架构名称」，同级重名「已存在同名架构」，成功「创建成功」 |
| 添加门店 | `picker?kind=shop&mode=multi`，确定时一次回传，逐个挂到本节点链，汇总「添加成功」 |
| 更多管理 | 动作单：编辑当前架构 · 编辑成员（企微选人）· 移除门店（有关联门店才出现）· 删除该架构（showModal「提示 / 请确认是否要删除该架构」，红色确认） |
| 移除门店 | 卡片出勾选，底部「取消」「移除(N)」→ 只摘本节点，汇总「移除成功」 |
| 选择模式 | 从门店详情 / 编辑进入 `mode=select`：标题「选择架构」，行首单选圈，点行仍下钻；底部「选当前架构」（节点内）· 取消 · 确认，确认后连同祖先链回传 |

![fig:ui-shop-09]

{cols: 24% auto}

| 页面 / 状态 | 表现 |
|---|---|
| 门店网格 `classify?kind=grid` | 导航「门店网格列表」；网格目录行；底部「添加网格」（showModal，占位「请输入网格名称」） |
| 网格内 | 标题为网格名；面包屑；「关联门店（N）」分页；底部添加门店（`picker?kind=shop&mode=multi&context=grid:id`，已属其他网格的门店标注「已属其他网格」）· 更多管理（编辑当前网格 / 移除门店 / 删除该网格，删除确认「请确认是否要删除该网格」，走 `DELETE /catalogs/{id}`） |
| 门店分组 `classify?kind=group` | 导航「门店分组管理」；一级分组行；底部「添加分组」；进分组后有绑定成员才显示该段，其余只有关联门店，底部添加门店 · 更多管理（含编辑成员） |
| 门店标签详情 `shop-tag-info?id=` | 系统导航先「门店标签管理」，取到后换成标签名；头部「标签名 + 关联门店 N 家」；白底行（门店头图 + 名称 + 地址 + ›）；底部灰条：添加门店 · 移除门店 · 修改标签；行点进 `shop-detail?tab=data`；修改标签 → 可编辑 showModal「修改当前标签名称」；空「暂无关联门店」+ 添加门店 |

## 八 · 选择页 · `subpages/shop/picker`

**原 5 个门店类选择页合并为一页 `picker?kind=shop｜shopGroup｜joinWay｜poi｜pob&mode=single｜multi`；`nav-header` 青色头，确定时一次回传。**

![fig:ui-shop-10]

{cols: 30% auto}

| 页面 | 表现 |
|---|---|
| 选择门店 `kind=shop` | 标题「选择门店」；`search-bar`「请输入门店名称」；行：单选圈 / 方形勾选 + 名称 + 类型角标 + 地址；分页 |
| 多选 | 顶部已选胶囊（点 × 移除）；`context=grid:id` 时已属其他网格的行标注「已属其他网格」；底部「取消」「确定(N)」，多选未选 toast「请至少选择一项」 |
| 按区域 `filter=area` | 城市 / 战区宫格三级下钻（第 3 级点选过滤）+「XX现有门店N家」+「全选」；区域经理只看本人战区门店 |
| 选择门店分组 `kind=shopGroup` | 标题「选择门店分组」；分组单选行，本地搜索 |
| 选择裂变群链接 `kind=joinWay` | 标题「选择裂变群链接」；行：勾选 + 二维码（点预览）+「群名（群链接）」+「正常 / 关闭」+ 群链接 + 种子群；底部取消 · 新建裂变群 · 确定；空态带「新建裂变群」 |
| 空 / 加载 | 「没有符合条件的结果」/「暂无可选数据」；续页「加载中…」 |

## 九 · 门店裂变群

![fig:ui-shop-11]

{cols: 30% auto}

| 页面 / 操作 | 结果 |
|---|---|
| 列表 `shop-group-configuration` | 系统导航「裂变群链接列表」；白卡 `search-bar`「请输入名称」+「排序」；「门店裂变群链接N个」；卡片：二维码（点击预览）、群名（群链接）+「复制」（toast「链接已复制」）、状态（「正常」绿 /「关闭」灰）、群链接、种子群、关联门店、时间、「···」（动作单：删除 → 确认「删除提示 / 确定要删除该群链接吗?」）、编辑 |
| 排序 | 动作单「按添加时间排序 ↓ / ↑」，点一次切换升降序 |
| 底栏 | `bottom-bar variant="tool"`：⊕ 新增群链接 · 批量操作；批量态：回收（确认「回收提示 / 确定要回收N个裂变群链接吗?」，汇总结果）· 取消编辑 |
| 名称补查 | 种子群名、门店名按 id 补查并会话内缓存 |
| 空 | 搜索无结果「没有符合条件的群链接」；无数据「还没有裂变群链接」+「新增群链接」 |
| 创建 / 编辑 `shop-group-setup?id=` | `nav-header` 青色「创建门店裂变群链接 / 编辑门店裂变群链接」；基本信息：选择已有群*（→ `subpages/customer/clientele?mode=pick&single=1`）、关联门店*（不可改，所选群带出，未选「选择群后自动带出」）、群聊名称*、群序号*、备注；底部取消 / 保存 |
| 校验 | 请选择已有群 → 群聊未关联门店 → 请输入群聊名称 → 请输入群序号；出错行标红 + toast |
| 提交 | 全程 loading；成功「操作成功」并返回 |

## 十 · 重构调整

{cols: 42% auto}

| 原行为 | 重构后行为 |
|---|---|
| 首页「活跃门店数」显示企业在职员工数 | 保留格子、值显示「—」，接口确定前不取数（B1）；「活跃网格数」同样显示「—」 |
| 首页门店 Tab 动态卡标题「最新动态创建」 | 改为「最新动态」 |
| 网格「本月新增」写死 0；网格总数用历史网格标签 GROUP_TAG，与「企业全部门店网格」取的网格目录不一致 | 统一按网格目录 `catalogs(SHOPGRID)` 计数，本月新增按 `createdTime` 过滤 |
| 两次 footprints 后到者覆盖，两 Tab 动态相同 | 各取各的：门店 `sellerShop`、网格 `VINCI_SC_SHOP` |
| 门店 Tab 的日期范围被注释、网格 Tab 选日期不重请求；「自定义」弹 `AtFloatLayout` 日历 | 两 Tab 同一套 `chart-options`（近7天 / 近30天）+ 指标，切换重请求；自定义区间暂隐藏 |
| 首页导航与头卡橙色 `#ff7007`、详情青色 | 保持原配色：首页 `info-shell` 默认橙色，详情 `theme="brand"` 青色 |
| taro-base `InfoPage` + `AtTabBar` 底部 Tab + `AtFloatLayout` 门店码浮层 | 原生 `info-shell` 组件一并承载（头、头卡、创建条、图片 Tab、小程序码浮层），首页与详情共用 |
| 列表用 taro-base `Filter` / `Table` / `CustomGrid` / `EchartsOptions` / `Trends` | `search-bar`、`bottom-bar variant="tool"`、`filter-grid`、`chart-options` + `line-chart`、`trends-feed` |
| 列表首屏 `showLoading` 遮罩、宫格卡整张缺失 | 首屏骨架；下拉回第 1 页 |
| 企业无门店与筛选无结果都只显示「暂无数据」 | 区分：「还没有门店」+ 创建门店；「没有符合条件的门店」+ 清除筛选 |
| 列表下钻每级 `navigateTo` 新开 `shop-list?level=` 页，路径经 eventChannel `changeTreeList` 传 | 列表抽成 `components/shop-list` 组件，同页面包屑下钻；商户详情「门店」页签只读复用 |
| 批量编辑标签对每家门店各开一次标签页，写回抹掉架构与网格 | 只开一次；`merge` 保留其它归类；汇总结果 |
| 批量回收逐个 setTimeout 删除、无结果提示 | 统一确认、并发删除、汇总提示、刷新 |
| 模块级变量存分页与下钻路径，重入不重置 | 组件 / 页面 data |
| 「一店一群」拿 `metadata.custom.eid` 当电话拨打 | 企微 `openEnterpriseChat` 打开门店群，无群隐藏（C4） |
| 卡片「门店号」跳 `ip-all-list?code=preQrCode&shopId=` | `ip-all-list?shopId=` |
| 上架不确认直接写；列表删除无成功提示，详情删除提示「操作成功」 | 上架也确认「确认上架此门店？」；删除统一「删除成功」 |
| 创建门店经 `setBackInfo('BasicTypeForm')` 内存传参进 `select-type-list` | `openPage` 打开 `compon/type-list?mode=pick`，eventChannel 传 `extraGroups` / `gotoUrl`；建成后越过选择类型页返回 |
| 「创建一个网格」进 `shop-grid-list` 再点添加 | `classify?kind=grid&create=1`，进页直接弹「添加网格」 |
| 门店类型管理进 `template-list?type=SHOP_TYPE_MANAGE` | `compon/type-list?mode=manage`，内置类型只读 |
| 门店标签管理进 `tag-group-list?type=SHOP_TAG&infoPage=shop-tag-info` | 标签中心 `tag-list?type=SHOP_TAG`，标签行进通用 `tag-info` |
| 城市架构用 taro-ui `AtIndexes`，点城市进 `shop-list?level=2&type=0&cityCode=` | 自绘字母分组 + 字母条，加「搜索城市」；进 `shop-list?cityCode=&title=` |
| 详情门店 Tab 不展示地址、经纬度、联系人（`getInfoList` 组装了但 `InfoPage` 不渲染）；经营 / 数据 Tab 副标题恒为「-」 | 门店 Tab 增加「门店信息」卡（`location-card` 地图 + 导航、联系人与电话、简介）；副标题统一「省-市-区」 |
| 经营 Tab「达人管理」toast「开发中」、「采购」弹「功能开发中，敬请期待」 | 两项隐藏（A15） |
| 数据 · 基础显示企业级 `corp-tab` 数据，实时访问带日期范围 | 改为本门店统计：客户数据 12 块、实时访问（只留数据类型）、昨日数据、客户数据折线（并入原 `shop-info`） |
| 群数据卡「当前人数」取昨日入群、「群总人数 / 流失人数」每张卡都是门店合计；点卡跳 `groupchatUrl`（undefined） | 按群取入群 / 流失六格；跳 `customer/groupchat-detail?id=` |
| 任务页签写死测试企业与 2024 日期；任务卡跳回本页 | 当前企业、本门店、近 30 天；去掉点击 |
| 改标签只保留管理架构最后一级 | `merge` 保留全部非 SHOP_TAG 项 |
| 成员 ⊕ ⊖ 都调选人，写 `wxStaffs: []` 清空管理员 | 管理员 = 原管理员 ∩ 新成员；⊖ 进成员页删除态 |
| 详情称「管理员」、编辑页称「店长」 | 统一「管理员」；编辑页点头像切换管理员 / 店员 |
| 设置 Tab「门店标签管理」值为标签逗号连接；第三方平台绑定无值 | 「N个标签 / 未设置」；「已绑定N个 / 未绑定」 |
| 「门店分组」进 `group-select-list?choose=true` | `picker?kind=shopGroup&mode=single` |
| 「门店裂变群配置」进客户群列表（标题「群聊设置」） | `groupchat-list?type=GROUP_CHAT_JOIN_WAY`，标题「团队内部群」 |
| 统计用空 `fixSellerId` 拼出 `/sellers/undefined/…` | 为空回落当前企业 |
| 「门店数据 ›」`redirectTo` 本页切 Tab | 页内切 Tab |
| 数据版详情 `shop-info` 独立一页、设置 7 项无动作 | 并入详情数据 Tab，入口改跳 `tab=data` |
| 编辑门店、服务端模式成员页调用不存在的 `shop.getWithSellerId` | `GET /shops/{id}` 带 `sellerId` |
| 手输地址写进店名 | `location-field` 写 `location.address` |
| 「自定义分组」与「门店分组管理」两处并存，后者结果被提交覆盖 | 合并为设置页签一项（CUSTOM_TAG 单选）；删除 `defined-shopTag-list` |
| 提交 `tags` 丢失原 GROUP_TAG | `merge` 保留 |
| 激活码 Picker 只取前 5 条；新建 loading 先复位、失败无提示 | 底部弹层可搜索分页选择；全程 loading；核销 / 建店失败分别弹可操作提示（D18） |
| 表单头 `AtTabs`、底栏 `BottomBtnGroup`；校验只 toast | `tabs` + `bottom-bar`；出错项标红、切回门店页签并滚动定位 |
| 自定义类型模板字段不渲染 | 表单渲染「类型字段」卡并保存 `control_list`（A8） |
| 腾讯位置服务 key 写在前端 | 后端代理逆地址解析（路径待后端定，未定前按地址串拆省市区，识别不出提示核对） |
| 选人传入已选值是对象数组 | 传 id 数组 |
| 成员页 `AtSwitch`；删除态「确认移除」无二次确认 | 原生 `switch`，写回失败回滚；「确认移除(N)」+ showModal 确认 |
| 三方平台「你还可以绑定」列出已绑平台、可重复绑；「绑定 ›」「更多 ›」无动作；`AtModal` 只能新增；编辑页回传整个 metadata | 已绑平台不再可绑、可改 Code、可解绑（带确认）；去掉无动作入口；可编辑 showModal；只回传 `thirdBinding` |
| 架构「更多管理」里「移除门店」有门店时置灰、无门店时可点 | 有门店才出现 |
| 架构 / 分组 / 网格添加节点用 `AtModal`，不查重名 | 可编辑 showModal；同级重名提示「已存在同名X」 |
| 分组挂门店写 `customTags=[GROUP_TAG…, SHOP_TAG…, 本分组]`；移除门店整列清空 | `customTags=[本分组]`；只摘本节点 |
| 架构选择跨多级 `navigateBack(level)` 回传；分组模式删除确认、空名提示仍写「架构」 | 页内下钻单级返回，加「选当前架构」；文案按 kind |
| 架构 / 分组 / 网格是三套页面（`defined-tag-list`、`shop-grid-list`） | 合并为 `classify?kind=org｜group｜grid`，面包屑下钻 |
| 网格内页标题仍为「门店网格列表」；网格内门店不分页、重复请求、加门店后刷新两次、静默改归属 | 标题为网格名；分页、单次请求与刷新；选择页标注「已属其他网格」 |
| 选择页每点一次回传一次、无空态；5 个选择页（`shop-select-list`、`shop-grid-select-list`、`shop-checked`、`group-select-list`、`shop-select-configuration`）；`shop-checked` 标题「门店组」 | 合并为 `picker?kind=&mode=`，确定时一次回传；空态；标题「选择门店」等 |
| 裂变群列表拉全量匹配名称；状态文字恒为绿色；排序动作单不切换方向；表单系统标题误为「创建门店」、loading 立即复位；编辑经 eventChannel 传整条 | 按 id 补查；「关闭」用灰色；排序升降切换；标题与 loading 修正；编辑按 id 自取 |
| 路由 `shop-tag-info` 与目录 `shop-tag-Info` 大小写不一致；门店行跳数据版详情 | 统一小写；跳 `shop-detail?tab=data` |
| 页内不判断职位 | 各页判 `ADMIN`，非管理员显示「仅企业管理员可用」 |

## 十一 · 与实际运行的差距

界面图照当前原生源码还原，尚未与企业微信中实际运行逐屏核对（`_mockups/_real/` 暂无截图）。图片类图标（头卡、底部 Tab、管理菜单、经营入口）源码用 CDN PNG，图中为示意；逆地址解析接口未定，选点后省市区按地址串拆分，可能识别不全。

## 十二 · 待确认与规划

{cols: 8% auto}

| # | 事项 |
|---|---|
| A8 | [[待确认: 门店类型模板的自定义字段是否在建店表单渲染并保存。建议默认：渲染并保存（新源码已按此实施）]] |
| A15 | [[待确认: 详情经营 Tab 未实现入口（达人管理、采购）重构后置灰还是隐藏。建议默认：隐藏（新源码已隐藏）]] |
| B1 | [[待确认: 「活跃门店数」「活跃网格数」、网格员工 / 好友数、详情昨日数据按门店过滤的字段口径接哪个统计。建议默认：接口确定前显示「—」]] |
| C4 | [[待确认: 列表「一店一群」做成什么。建议默认：打开门店群（企微 `openEnterpriseChat`），无群时隐藏（新源码已按此实施）]] |
| A17 | [[待确认: 门店号列表 `place-list` / `place-edit` 是否由门店号节点完全承接。建议默认：是，不重构]] |
| D17 | [[待确认: 门店 `tags[]` 元素以 `id` 还是 `eid` 识别、`PUT /shops/{id}` 是否局部更新、`shops/count` 的完整返回、裂变群列表能否由后端补 `shopName` `groupName`。建议默认：按"先取全量再合并、前端按 id 补查"实施，后端确认后简化]] |
| D18 | [[待确认: 激活码先核销再建店，建店失败时激活码已被消耗。建议默认：请后端提供一体化建店接口；未提供前失败提示联系管理员（新源码已加该提示）]] |
| — | [[规划: 标签中心计划把各类标签详情统一进 `tag-info`；新应用标签中心已走通用 `tag-info`，`shop-tag-info` 暂无入口，届时作为 `tag-info` 的门店类型分支或保留独立页，二者择一]] |
| — | [[待确认: `picker?kind=joinWay` 在新应用暂无调用方（门店群配置页 `groupchat-list` 自列裂变群链接），是否保留]] |
