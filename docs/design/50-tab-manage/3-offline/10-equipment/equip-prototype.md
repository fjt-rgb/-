---
title: 设备 原型
subtitle: 9 个原生页 + 3 个壳页 · 13 组高保真原型，照新版原生源码还原（首页、列表、详情与设备码、新建、填写巡检、记录、巡检模板、分组）
audience: internal
state: 草案
updated: 2026-12-10
sources: [miniprogram/subpages/equipment/index.js, miniprogram/subpages/equipment/index.wxml, miniprogram/subpages/equipment/equipment-list/index.js, miniprogram/subpages/equipment/equipment-info/index.js, miniprogram/subpages/equipment/equipment-edit/index.js, miniprogram/subpages/equipment/equipment-inspection/index.js, miniprogram/subpages/equipment/equipment-inspection-record/index.js, miniprogram/subpages/equipment/equipment-inspection-info/index.js, miniprogram/subpages/equipment/inspection-template-list/index.js, miniprogram/subpages/equipment/inspection-template-edit/index.js, miniprogram/subpages/equipment/catalog-list/index.js, miniprogram/subpages/equipment/member-picker/index.js, miniprogram/subpages/equipment/pick-list/index.js, miniprogram/subpages/equipment/utils.js, miniprogram/components/info-shell/index.js, miniprogram/components/offline-group/**, miniprogram/components/offline-member-picker/index.js, miniprogram/components/offline-pick-list/index.js, miniprogram/services/equip.js, docs/design/_mockups/10-equipment/index.html, src/subpages/equipment/**, taro-base/compon/list/select-type-list/index.tsx]
---

> **一分钟读懂**
> **① 入口** —— 管理 Tab「线下零售网络 › 设备」（仅管理员，非管理员显示无权限）；门店详情「设备管理」；设备类型编辑里选「巡检模板」；微信扫设备码进详情。
> **② 主屏** —— 设备首页是 `info-shell`：橙色自定义头 + 头卡 +「创建一个设备」+ 企业全部设备数 + 设备类型 + 设备工具 + 最新动态，底部图片 Tab（设备 · 管理）。
> **③ 关键页** —— 设备列表（分组格子、筛选、批量）、设备详情（状态、统计、设备码）、创建设备、填写巡检、检查记录、巡检模板、设备分组（与门店号共用 `offline-*` 组件）。
> **④ 画的是什么** —— 每一屏照新版原生实现（`miniprogram/subpages/equipment`）还原，示意数据只换动态值；与旧 Taro 版的差别列在「十 · 重构调整」。
> **⑤ 现状** —— 高保真原型，示意数据，小程序码为示意图形，不是运行截图。原型文件：`docs/design/_mockups/10-equipment/index.html`。结构见 [设备架构](equip-architecture.md)。

## 一 · 入口与位置

**管理入口只给管理员；门店详情、类型编辑、设备码按页面落点进入。**

{cols: 34% 38% auto}

| 入口 | 落点 | 条件 |
|---|---|---|
| 管理 Tab › 线下零售网络 › 设备 | 设备首页 `subpages/equipment/index` | 职位非 `ADMIN` 时显示「无权限访问，请联系管理员」 |
| 门店详情「设备管理」 | 设备列表 `equipment-list?shopId=` | 按门店过滤，标题「<门店>的设备」 |
| 设备类型编辑「巡检模板」（`compon/type-form`） | `inspection-template-list?choose=true&checkItemId=` | — |
| 微信扫设备码 | 设备详情 `equipment-info?scene=<id>` | 不判职位，非管理员隐藏「···」与改标签 |

## 二 · 主屏：设备首页

![fig:ui-equip-01]

{cols: 18% 46% auto}

| 区域 | 放什么 | 数据 |
|---|---|---|
| **自定义头** | `info-shell` 默认橙色头，标题「设备」+ 返回 | — |
| **头卡** | 设备白色图标、「设备」、说明「对门店各种物理设备统一管理，一站式巡检、监控各种类型的数字化设备。」；仅设备 Tab 显示 | 静态文案 |
| **创建一个设备** | 图标 +「创建一个设备」 | — |
| **企业全部设备数 ›** | 设备总数「N 个」+「共有设备类型 N 种」 | `device(pageSize=1).total`；类型数 = 3 个固定类型 + 自定义类型 `total` |
| **设备类型** | 前 5 个企业自定义类型：图标 + 名称 + 箭头 +「查看全部 ›」；加载中 / 失败可重试；无类型 Empty「暂无设备类型」+「去添加设备类型」 | `contents(EQUIPMENT_TEMPLATE_TYPE, PUBLISHED, pageSize=5)` |
| **设备工具** | 2×2：设备类型 · 设备分组 · 设备标签 · 巡检模板 | — |
| **最新动态** | 「查看全部 ›」；`trends-feed` 时间轴，加载中 / 失败可重试 | `footprints(LOG, VINCI_CC_DEVICE, pageSize=20)` |
| **管理 Tab** | 不显示头卡；四行：设备类型管理 / 设备分组管理 / 设备标签管理 / 巡检模板管理，各带一句说明 | 静态 |
| **底部 Tab** | 设备 · 管理（图片图标） | `info-shell` |

{cols: 32% auto}

| 操作 | 结果 |
|---|---|
| 创建一个设备 | 公共选类型页 `compon/type-list?mode=pick&type=EQUIPMENT_TEMPLATE_TYPE`，标题「选择设备类型」，系统分组「生产设备」（茶饮机 / 制冰机 / 咖啡机）+ 企业类型 → `equipment-edit?from=index&type=` |
| 企业全部设备数 / 查看全部 | 设备列表 |
| 设备类型行 | 设备列表 `?type=<类型 id>`，按类型过滤并选中类型筛选 |
| 设备类型 / 设备类型管理 / 去添加设备类型 | `compon/type-list?type=EQUIPMENT_TEMPLATE_TYPE&mode=manage` |
| 设备分组 / 设备标签 | `catalog-list?kind=device` / 标签中心 `tag-list?type=EQUIPMENT_TAG` |
| 巡检模板 / 巡检模板管理 | `inspection-template-list` |
| 动态「查看全部」 | `compon/trends-list?targetType=VINCI_CC_DEVICE` |
| 动态条目 | 巡检类（targetType 含 `SCANNER`）进 `equipment-inspection-info?id=`，其余进 `equipment-info?id=` |

{cols: 26% auto}

| 状态 | 表现 |
|---|---|
| 加载 | 数字先显示「—」；类型卡「加载中…」；下拉刷新；从别页返回重新请求 |
| 无设备 / 无类型 | 设备数 0；类型卡 Empty「暂无设备类型」+「去添加设备类型」 |
| 无动态 | `trends-feed` 空态 |

## 三 · 设备列表 · `equipment-list`

**原生导航「设备列表」（从门店进入为「<门店>的设备」）；分组格子 + 搜索 + 类型 / 标签筛选；大图卡片；底栏 ⊕ 新增设备 · 批量操作。**

![fig:ui-equip-02]

{cols: 18% 46% auto}

| 区域 | 放什么 | 数据 |
|---|---|---|
| **分组格子** | `filter-grid`：「筛选类型」+「分组」，3 列设备分组，点选高亮、再点取消 | `catalogs(EQUIPMENT_GROU_MANAGE)` → `catalogId` |
| **搜索** | `search-bar variant=filter`（灰底条 + 白色输入框，同旧版 Filter）「请输入名称」 | `name` |
| **类型 / 标签** | 类型原生 `picker`（全部类型 + 固定 7 类 + 自定义类型）；「不限标签 ▾」进 `tag-picker`（`EQUIPMENT_TAG`），1 个显示名称，多个「xx等N个标签」 | `type`、`tagId / tagIds` |
| **现有设备N个** | 计数 | `total` |
| **卡片** | 封面大图（无图用默认 banner）、名称 + 类型角标、时钟 + 创建时间、「管理员：」创建人、标签；右侧「巡检状态」正常 / 异常 + 状态图；底部「...」与「填写巡检」 | `device` 每页 20 条 |
| **底栏** | `bottom-bar variant=tool`：⊕ 新增设备 · 批量操作 | — |

{cols: 30% auto}

| 操作 | 结果 |
|---|---|
| 卡片 | 设备详情 `equipment-info?id=`；返回后刷新 |
| 填写巡检 | `equipment-inspection?id=` |
| 「...」 | 动作单只有红色「删除」→ 确认 → `DELETE` → toast「删除成功」→ 刷新 |
| 新增设备 | 公共选类型页（同首页）→ `equipment-edit?shopId=&from=list&type=` |
| 批量操作 | 卡片左侧出勾选圈；勾选后底栏上方「全选 已选择 n 条数据 取消选择」；底栏换成 编辑标签 · 回收（红）· 取消编辑 |
| 下拉 / 触底 | 刷新 / 续拉下一页，取尽「没有更多了」 |

### 列表状态

![fig:ui-equip-03]

{cols: 26% auto}

| 状态 | 表现 |
|---|---|
| 类型 picker | 首项「全部类型」可退回；其后固定 7 类 + 企业自定义类型 |
| 删除确认 | 「确认删除此设备？」「删除后相应设备码将会永久失效」，按钮 取消 /「确认删除」（`#ff7875`） |
| 无设备 | Empty「还没有设备」+「创建设备」；有筛选时「没有符合条件的设备」+「清除筛选」 |
| 加载 / 失败 | 首屏 2 张骨架卡；失败「加载失败」+「重新加载」 |

### 批量操作

![fig:ui-equip-13]

{cols: 26% auto}

| 状态 | 表现 |
|---|---|
| 编辑标签 | 「编辑标签提示 / 确定要编辑n条设备标签吗?」→ 只开一次 `tag-picker` → 逐条追加到原标签 |
| 回收 | 「回收提示 / 确定要回收n条设备吗?」→ 逐条删除 |
| 结果 | 弹窗「X结果 / 成功 N 条，失败 M 条」，刷新后失败项保持勾选 |
| 未勾选 | toast「请勾选要批量操作的数据」 |

## 四 · 设备详情 · `equipment-info`

**`info-shell theme=brand`（青色自定义头「设备详情」+ 头卡，与门店详情同一套）；白卡 `.ocard` 分区看状态、最新一条巡检、标签与巡检项异常次数；设备信息与设备码用浮层。**

![fig:ui-equip-04]

{cols: 18% 46% auto}

| 区域 | 放什么 | 数据 |
|---|---|---|
| **头卡** | 设备白色图标、设备名 ›（点开设备信息浮层）、「门店 · 类型」；右侧白色二维码图标（点开设备码浮层）；管理员另有「···」 | `GET /cc/v1/devices/{id}` |
| **当前设备状态** | 白卡标题行，右侧徽标 正常（绿）/ 异常（红）；无记录也显示「正常」 | 巡检列表（`sort=createdTime,desc`）第一条 |
| **最新动态** | 「巡检·正常 / 异常」、时间、执行人（`creator.name`）；有记录才有「查看全部 ›」；无记录「暂无巡检动态」 | `scannerdevice(deviceId, pageSize=20)` |
| **设备标签 ›** | 实底青色标签；无标签「暂无标签」；箭头与点击仅管理员 | `tags` |
| **巡检项目统计** | 模板里每一项：「近20次出现过 n 次异常」/「近20次未出现异常」；未配置时「未配置巡检项目」 | 近 20 条 `additionalProp1[i].status===false` 计数 |
| **底部** | `bottom-bar` 单按钮「填写巡检」 | — |
| **设备信息浮层** | 底部浮层，标题为设备名 + ✕；所属门店、巡检模板、责任人（无则「-」）、类型自定义字段（文本 / 图片，图片可预览） | metadata 各 JSON |
| **设备码浮层** | 全屏：✕；卡片「设备码」+ 设备名 + 小程序码（生成中… / 生成失败）+「扫码设备码·开始巡检」；「保存到相册」 | `xc qr-codes/unlimit`，`scene=<id>`，`page=subpages/equipment/equipment-info/index` |

{cols: 30% auto}

| 操作 | 结果 |
|---|---|
| 查看全部 | 检查记录 `equipment-inspection-record?id=` |
| 最新动态条目 | 巡检记录 `equipment-inspection-info?id=` |
| 设备标签（管理员） | `tag-picker` → 保留其他分类标签、替换设备标签 → `PUT /cc/v1/devices/{id}` → toast「修改成功」 |
| 保存到相册 | 下载小程序码后保存 → toast「保存成功」；拒绝授权引导去设置 |
| 「···」（管理员） | 动作单只有红色「删除」→ 确认（同列表）→ toast「删除成功」→ 返回 |
| 填写巡检 | `equipment-inspection?id=`；返回后刷新巡检数据 |

### 详情状态

![fig:ui-equip-05]

{cols: 26% auto}

| 状态 | 表现 |
|---|---|
| 无巡检记录 | 状态仍是「正常」；「暂无巡检动态」；统计各项「近20次未出现异常」 |
| 无标签 | 「暂无标签」 |
| 删除 | 与列表同一组确认文案，成功后返回 |
| 加载 / 不存在 / 失败 | 骨架；「设备不存在或已被删除」；「加载失败，请稍后重试」+「重新加载」 |

## 五 · 创建设备 · `equipment-edit`

![fig:ui-equip-06]

{cols: 18% 46% auto}

| 区域 | 放什么 | 说明 |
|---|---|---|
| **选择类型（进入前）** | 公共 `compon/type-list`，标题「选择设备类型」：系统分组「生产设备」三类，其后企业类型 | 点类型 → 经 eventChannel 交类型并带 `type` 进创建页 |
| **自定义头** | 品牌色 `nav-header`「创建设备」 | — |
| **页签** | `tabs`：设备 · 设置 | — |
| **基本信息** | 设备名称*、设备类型*（`pick-list?kind=deviceType`）、所属门店*（`subpages/shop/picker`，带 shopId 时不显示）、设备封面*（单图上传） | — |
| **责任人 ›** | 标题行右侧显示所选人 + 箭头；说明「添加班组长、维修人员等，设备异常时将通知他们」 | 企业微信通讯录单选；非企业微信 toast「请在企业微信中选择」 |
| **其他配置** | 只在类型带 `control_list` 时出现：文本输入 / 图片上传（必填图片带 *） | 巡检模板随类型 `metadata.inspectionTemplate` 带出 |
| **设置 Tab** | 设备分组（「设置设备分组更好细分设备」）、设备标签（「设置设备标签精细化管理设备」，多个用「-」连接），缺省「未设置」 | — |
| **底栏** | `bottom-bar`：取消 · 保存 | — |

![fig:ui-equip-11]

{cols: 30% auto}

| 操作 | 结果 |
|---|---|
| 设备类型 | `pick-list?kind=deviceType`，标题「选择设备类型」：固定 7 类 + 自定义类型，当前项打勾，无清空项 |
| 设备分组 | `pick-list?kind=deviceGroup`，标题「选择设备分组」：分组（带图标）+ 末行「不选择分组」 |
| 设备标签 | `tag-picker`（`EQUIPMENT_TAG`） |
| 保存 | 依次校验 请输入设备名称 → 请选择设备类型 → 请选择所属门店 → 请上传设备图片，出错行标红、切回设备页签并滚动到位 → `POST /cc/v1/device` → toast「操作成功」→ 首页进入的 `redirectTo` 设备列表，列表进入的返回 |
| 失败 | toast「保存失败，请稍后重试」 |

编辑设备（`id` 分支）入口已注释，本期只做新建。

## 六 · 填写巡检 · `equipment-inspection`

**原生导航「填写巡检」；逐项 ✓ / ✕，再选上报状态；未完成点提交给出提示。**

![fig:ui-equip-07]

{cols: 18% 46% auto}

| 区域 | 放什么 | 数据 |
|---|---|---|
| **顶部** | 设备名 | 设备详情（支持 `id` 或 `scene`） |
| **检查项目** | 「1. 项目名」+ ✓ / ✕，选中后绿 / 红；无项时「该设备未配置巡检项」 | 优先模板 `inspectionList`，否则设备自带 |
| **上报设备状态为** | 正常 / 异常 两个大块 | `normal` / `abnormity` |
| **备注** | 多行输入「请填写巡检备注」（200 字） | 提交到 `metadata.remark`（D20） |
| **提交** | 整宽按钮；未完成时置灰，提交中「提交中…」 | — |

{cols: 30% auto}

| 操作 / 状态 | 结果 |
|---|---|
| 未完成点提交 | toast「还有 n 项未检查」或「请选择设备状态」 |
| 有 ✕ 却选「正常」 | 确认「有检查项未通过，确定上报设备状态为「正常」吗？」 |
| 提交 | `POST /cc/v1/scannerdevice` → toast「操作成功」（成功图标）→ 1.5 秒后返回 |
| 加载 / 不存在 / 失败 | 骨架；「设备不存在或已被删除」；「重新加载」 |

## 七 · 检查记录与巡检记录

![fig:ui-equip-08]

{cols: 26% auto}

| 页面 / 状态 | 说明 |
|---|---|
| 检查记录 `equipment-inspection-record?id=` | 原生导航品牌色白字「设备检查记录」；按 月 → 日 分组（非今年月份前加年），日期旁「今天 / 周几」；条目「巡检·正常 / 异常」（异常红字）、时分、执行人（`creator.name`）、箭头；20 条一页触底续拉，取尽「没有更多了」 |
| 巡检记录 `equipment-inspection-info?id=` | 原生导航品牌色白字「巡检记录」；卡片：执行人 +「填写的巡检任务」、时间、设备名 ›（进设备详情）、大号状态（按 `status` 判定）、「巡检项目」逐项 ✓ / ✕（无则「无巡检项目」）、有备注时显示「备注」 |
| 无记录 | 检查记录 Empty「还没有巡检记录」+「填写巡检」；巡检记录不存在「记录不存在或已被删除」 |

## 八 · 巡检模板

![fig:ui-equip-09]

{cols: 30% auto}

| 页面 / 操作 | 说明 |
|---|---|
| 列表 `inspection-template-list` | 原生导航「巡检模板列表」；`search-bar`「请输入名称」（`titleLike`）+ 排序（动作单「创建时间 ↓ / ↑」）；行：图标 + 模板名，点行进编辑；底部只有「新增模板」；20 条一页触底续拉 |
| 选择模式 `choose=true` 或 `mode=select` | 标题「请选择巡检模板」；当前模板带勾；列表取尽后末行「不选择巡检模板」；点行即回传并返回 |
| 编辑 `inspection-template-edit` | 原生标题「添加巡检模板 / 编辑巡检模板」；名称输入「巡检模板名称」；巡检项：红色 ⊖ 删除、序号、「请输入巡检项名称」、⌄ 下移 · ⌃ 上移（到头 toast「已经处于置顶 / 置底」）、「新增巡检项」；默认一条空项；底部 取消 / 保存 |
| 保存 | 校验「请输入模板名称」「至少需要一个巡检项」（空名项自动丢弃）→ `POST` / `PUT /contents` → toast「操作成功」→ 返回 |
| 取消 | 有内容时确认「内容尚未保存，确定离开吗？」 |
| 空 | 「暂无巡检模板」；有关键词「没有匹配的模板」 |

## 九 · 设备分组与选择设备

![fig:ui-equip-10]

{cols: 30% auto}

| 页面 | 行为 |
|---|---|
| `catalog-list?kind=device` 一级 | 壳页 + `offline-group`；标题「设备分组」；行：图标 + 分组名 + 箭头；无分组「暂无分组」；底部「添加分组」 |
| 组内（`&pid=&name=`，标题为分组名） | 「关联内容」下设备卡：封面、名称 + 类型角标、正常 / 异常、门店：、管理员：、创建日期；点卡进设备详情；无设备「暂无设备」；底部 更多管理 · 添加设备 |
| `member-picker?kind=device&pid=&name=` | 原生导航「选择设备」；`offline-member-picker`：`search-bar`「搜索」；卡片右侧「加设备」/「已添加」，点即写入分组并 toast；点「已添加」动作单提示「移除后，该设备将不会展示」+ 红字「移除设备」 |

![fig:ui-equip-12]

{cols: 30% auto}

| 状态 | 行为 |
|---|---|
| 更多管理 | 动作单：编辑当前分组 · 移除设备（组内有设备才出现）· 删除该分组 |
| 移除设备 | 卡片前出勾选；底部 取消 / 移除（N）；未选 toast「请选择需要移除的内容」→ 设备改回「默认分组」→ toast「移除成功」或「移除成功 N 条，失败 M 条」 |
| 添加 / 编辑分组 | 组件内自绘弹窗「添加分组 / 编辑分组」+ 输入框「请输入分组名称」（20 字）；空名 toast「请输入分组名称」；成功「创建成功 / 编辑成功」 |
| 删除该分组 | 「提示 / 请确认是否要删除该分组」→ toast「操作成功」→ 返回 |

## 十 · 重构调整

{cols: 40% auto}

| 原行为 | 重构后行为 |
|---|---|
| 首页 `InfoPage` 橙色 10vh 头、无标题；页内 `AtTabBar` 底栏 | `info-shell` 橙色头（保留原色）带标题「设备」；底部图片 Tab 由 `info-shell` 提供 |
| 页内不判断职位 | 首页非管理员显示无权限；扫码进详情不判职位，只隐藏「···」与改标签 |
| 设备码 `unlimit` 传 `query: id=…`，扫码进入拿不到 id | 传 `scene=<id>`、`page=subpages/equipment/equipment-info/index`；详情与填写巡检先取 `options.id`，否则解析 scene（D21） |
| 巡检记录详情判 `adnormity`，异常记录显示「正常」 | 按 `normal / abnormity`，`statusText()` 共用 |
| 巡检备注只存在页面里不提交 | 提交带 `metadata.remark`（D20），记录详情显示备注 |
| 详情「最新动态」与记录详情的执行人读从未写入的 `metadata.executorId` | 读 `creator.name` |
| 设备信息浮层标题、设备码卡片、填写巡检顶部都读 `title`，设备只有 `name`，三处空白 | 统一读 `name` |
| 详情自定义头无标题，右上「...」放在胶囊按钮下面，基本点不到 | `info-shell` 头「设备详情」；「···」移到头卡内，仅管理员可见 |
| 设备信息浮层缺省「未绑定门店」「未绑定巡检模板」 | 缺省统一「-」 |
| 检查记录只取第一页；无记录整页留白 | 触底分页，取尽显示「没有更多了」；无记录「还没有巡检记录」+「填写巡检」 |
| 当前状态取未排序列表的第一条；无记录也显示「正常」 | 巡检列表带 `sort=createdTime,desc`（D22）取第一条；无记录仍显示「正常」（同原版） |
| 首页「共有设备类型 10 种」写死 | 3 个固定类型 + 自定义类型总数 |
| 首页类型行带 `type` 进列表，列表把它当分组 `catalogId` 过滤 | 按 `type` 过滤并选中对应类型筛选 |
| 首页跳列表时 emit 的 `defaultCatalog` / `BaseData` 无人监听 | 删除，改用 URL 参数 |
| 首页动态条目点击跳任务计划详情 `subpages/task/plan-detail` | 巡检类进巡检记录，其余进设备详情 |
| 设备工具「设备巡检」实际进巡检模板 | 文案改「巡检模板」 |
| 首页无设备类型时只有「暂无数据」 | 「暂无设备类型」+「去添加设备类型」 |
| 设备类型管理进 `template-list?type=EQUIPMENT_TEMPLATE_TYPE`；创建前选类型用 `select-type-list` +「BasicTypeForm」全局 | 统一公共 `compon/type-list`（`mode=manage` / `mode=pick`），经 eventChannel 交数据 |
| 设备标签入口 `tag-group-list?type=EQUIPMENT_TAG` | 并入标签中心 `tag-list?type=EQUIPMENT_TAG` |
| 列表类型 Picker 没有「全部类型」，选过退不回去 | 选项首项「全部类型」 |
| 列表请求失败无处理（loading 不关、页面卡住）；详情查不到设备留白 | 失败显示原因 +「重新加载」；「设备不存在或已被删除」说明页 |
| 列表从门店进入只按 shopId 过滤，界面无提示 | 标题「<门店>的设备」；无设备时「还没有设备」+「创建设备」（带 shopId） |
| 列表 / 详情删除成功 toast「操作成功」 | toast「删除成功」 |
| 批量编辑标签：确认后按勾选条数各打开一次标签选择页；每条用所选标签覆盖原标签，每条一个 toast | 只开一次标签选择；追加（C8 口径）；汇总成功 / 失败条数 |
| 批量回收每条一个 toast | 汇总一条结果，失败项保持勾选 |
| 详情改标签 toast「操作成功」 | 保留其他分类标签，toast「修改成功」 |
| 巡检模板上移 / 下移是死图标；巡检项可左滑删除 | 实现排序；删除只保留 ⊖ |
| 巡检模板编辑标题恒为「添加巡检模板」 | 编辑时为「编辑巡检模板」；有内容时取消先确认 |
| 「选择列表」选设备类型时末行也叫「不选择分组」 | 类型必填，不提供清空项；分组模式保留「不选择分组」 |
| 组内「更多管理」有设备时「移除设备」反而灰字 | 有设备才出现此项 |
| 填写巡检未选完时「提交」只是半透明，点了无提示 | 按钮置灰并提示「还有 n 项未检查」/「请选择设备状态」；有 ✕ 而选「正常」时二次确认 |
| 创建页标题「创建」；保存失败统一 toast「请求异常」；不校验设备类型 | 标题「创建设备」；增校验「请选择设备类型」；缺项标红并滚动到位；失败 toast「保存失败，请稍后重试」 |
| 「新增模版」「不选择巡检模版」等「模版 / 模板」混用 | 统一「模板」 |
| 设备分组、选择设备、行选择页与门店号各一套；选择设备为自定义青色头 + `AtSearchBar` | 共用 `catalog-list` / `member-picker` / `pick-list` 壳页 + 主包 `offline-*` 组件（`kind=device`、`deviceType`、`deviceGroup`）；原生导航 |
| 回传混用 `setBackInfo/getBackInfo` 与 eventChannel | 统一 eventChannel（公共选类型页同步改） |
| 配置标题错用「接龙」「内容库分组」「任务列表」；目录 `equipment-Inspection` 大写 | 标题改「设备」「设备分组」「选择设备」；路由统一小写 |
| 素材分组点设备、各动态页巡检条目可进设备详情 / 巡检记录 | 新版源码中暂未见这两处入口（仅首页动态条目可进） |

## 十一 · 与实际运行的差距

原型按新版源码还原，尚未与企业微信中实际运行逐屏核对；CDN 图标用色块代替，动态条目摘要以 `trends-feed` 实测为准。设备码 scene 方案需真机扫码回归。

## 十二 · 待确认与规划

{cols: 8% auto}

| # | 事项 |
|---|---|
| A30 | [[待确认: 设备首页是否需要「今日巡检数 / 异常设备数」等统计。建议默认：本期不加，只显示总数与类型数]] |
| D20 | [[待确认: 巡检备注的提交字段名。建议默认：`metadata.remark`]] |
| D21 | [[待确认: 设备 id 是否可能超过小程序码 scene 的 32 字符上限。建议默认：直接用 id；超长时由后端给短码]] |
| D22 | [[待确认: 设备列表与巡检记录接口是否支持 `type` 过滤与 `sort=createdTime,desc`。建议默认：按此调用]] |
| — | [[规划: 巡检支持拍照上传与异常自动通知责任人；本期不做]] |
