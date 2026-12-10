---
title: 素材 · 内容 · 频道 实施台账
subtitle: 清单 37 页核实结果 · 新版可达 32 页 · 排除 5 页（另列清单外注册页） · 重构后合并为 14 个原生页 · 全部未开始
audience: internal
state: 草案
updated: 2026-12-09
sources: [app.config.ts, pages/tool/index.tsx, subpages/source/index.tsx, subpages/source/*/index.tsx, subpages/content/*/index.tsx, subpages/channel/*/index.tsx, pages/subpackage/safety-center/role-list/index.tsx, subpages/task/task-risk-list/index.tsx, subpages/equipment/equipment-group-list/index.tsx, constants/typeList.ts, docs/design/99-appendix/page-lists/mod-90-content.txt]
---

> **一分钟读懂**
> **① 清单核实** —— `mod-90-content.txt` 37 页：32 页新版可达（source 12 · content 11 · channel 9），5 页为死页面（source-detail、content-group-list、notice-detail、channel-list、channel-detail）。
> **② 复杂度** —— L 级 8 页（门户、素材列表、两种素材表单、内容库详情、频道列表、频道详情、商品选择），其余 M/S。
> **③ 最大风险** —— 附件组件与内容块原生组件的重构、频道"关系存在分组 metadata 里"的数据一致性；原"移除"误删素材本体等缺陷已按"原行为 → 重构后行为"直接修（原型第六节）。
> **④ 合并结果** —— 32 页 → **14 个原生页**：选择页 8 个 → `picker` + `product-picker`；分组管理 4 个 → `group-manage`；频道节点 3 个 → `channel-node`；素材表单 3 个 → `material-form`；素材详情 3 个 → `material-detail`；频道新建/修改 → `channel-form`；标签选择页改用 01 公共页。
> **⑤ 状态** —— 全部"未开始"；什么算完：14 个原生页上线、原型各节「重构调整」落实、末节待确认清零。

## 一 · 页面清单与状态

{cols: 30% 11% 8% 7% 8% auto}

| 路由 | 标题 | 新版可达 | 复杂度 | 重构状态 | 重构去向 |
|---|---|---|---|---|---|
| subpages/source/index | 素材 | 是 | L | 未开始 | → `index`（门户） |
| subpages/source/source-list | 素材列表 | 是 | L | 未开始 | → `material-list` |
| subpages/source/source-qw2-create | 添加素材 | 是 | L | 未开始 | → `material-form`（form=attach） |
| subpages/source/source-create | 创建素材 | 是 | L | 未开始 | → `material-form`（form=block） |
| subpages/source/source-product-update | 添加素材 | 是 | S | 未开始 | → `material-form`（form=product，仅编辑） |
| subpages/source/source-wxVideo | 添加素材 | 是 | S | 未开始 | → `material-detail`（view=video） |
| subpages/source/source-detail-yxdt | 素材详情 | 是 | M | 未开始 | → `material-detail`（view=moments） |
| subpages/source/source-detail-two | 素材详情 | 是 | M | 未开始 | → `material-detail`（view=blocks） |
| subpages/source/content-depot-list | 内容库列表 | 是 | M | 未开始 | → `space-list` |
| subpages/source/source-detailXin | 内容详情 | 是 | L | 未开始 | → `space-detail` |
| subpages/source/source-select-list | 任务列表 | 是 | S | 未开始 | → `picker`（kind=material） |
| subpages/source/source-content-select | 标签列表 | 是 | S | 不重构 | 不单设，改用 01 公共标签选择页 |
| subpages/content/content-create | 创建任务 | 是 | M | 未开始 | → `space-form` |
| subpages/content/content-staff-list | 门店成员 | 是 | M | 未开始 | → `staff-list` |
| subpages/content/group-select-list | 分组列表 | 是 | S | 未开始 | → `picker`（kind=group, single） |
| subpages/content/content-groupnrk-list | 内容库分组 | 是 | M | 未开始 | → `group-manage`（kind=space） |
| subpages/content/content-groupsc-list | 内容库分组 | 是 | M | 未开始 | → `group-manage`（kind=material） |
| subpages/content/content-select-listnrk | 任务列表 | 是 | S | 未开始 | → `picker`（kind=space） |
| subpages/content/content-select-listsc | 任务列表 | 是 | S | 未开始 | → `picker`（kind=material） |
| subpages/content/content-select-list | 任务列表 | 是（仅他模块入口，列表恒空） | S | 未开始 | → `picker`（kind=material / catalog） |
| subpages/content/content-select-list-two | 任务列表 | 是 | S | 未开始 | → `picker`（kind=material, exclude=SHOP_WX_TYPE） |
| subpages/content/content-select-listsp-two | 任务列表 | 是 | L | 未开始 | → `product-picker`（mode=channel） |
| subpages/content/content-select-list-source | 任务列表 | 是 | M | 未开始 | → `product-picker`（mode=bind） |
| subpages/channel/channel-two-list | 频道列表 | 是 | L | 未开始 | → `channel-list` |
| subpages/channel/channel-create | 创建频道 | 是 | S | 未开始 | → `channel-form` |
| subpages/channel/channel-update | 修改频道 | 是 | S | 未开始 | → `channel-form`（id=） |
| subpages/channel/channel-group-list | 频道分组(频道详情) | 是 | L | 未开始 | → `channel-node`（频道层） |
| subpages/channel/channel-chi-list | 子频道 | 是 | M | 未开始 | → `channel-node`（子频道层，页内下钻） |
| subpages/channel/channel-chitwo-list | 子频道分组 | 是 | M | 未开始 | → `channel-node`（子频道分组层，页内下钻） |
| subpages/channel/channel-new-list | 频道分组 | 是 | S | 未开始 | → `group-manage`（kind=channel 一级） |
| subpages/channel/channel-grouping-list | 频道分组 | 是 | M | 未开始 | → `group-manage`（kind=channel 二级） |
| subpages/channel/channelgrouping-select-list | 频道列表 | 是 | S | 未开始 | → `picker`（kind=channel） |
| subpages/source/source-detail | 素材详情 | 否 | — | 不重构 | — |
| subpages/content/content-group-list | 内容库分组 | 否 | — | 不重构 | — |
| subpages/content/notice-detail | 素材详情 | 否 | — | 不重构 | — |
| subpages/channel/channel-list | — | 否 | — | 不重构 | — |
| subpages/channel/channel-detail | — | 否 | — | 不重构 | — |

**重构后原生页（14）**：`subpages/content/` index · material-list · material-form · material-detail · space-list · space-detail · space-form · staff-list · channel-list · channel-form · channel-node · group-manage · picker · product-picker。

{cols: 22% 34% auto}

| 原生页 | 合并自 | 参数 |
|---|---|---|
| material-form | source-qw2-create · source-create · source-product-update | `form=attach|block|product` · `id` · `typeId` |
| material-detail | source-detail-yxdt · source-detail-two · source-wxVideo | `view=moments|blocks|video` · `id`（由 `routeForContent` 决定 view） |
| channel-form | channel-create · channel-update | `id` 有则编辑 |
| channel-node | channel-group-list · channel-chi-list · channel-chitwo-list | `id`；子级在页内下钻，面包屑回退 |
| group-manage | content-groupnrk-list · content-groupsc-list · channel-new-list · channel-grouping-list | `kind=space|material|channel` · `id`（有则二级） |
| picker | source-select-list · content-select-listnrk · content-select-listsc · content-select-list · content-select-list-two · channelgrouping-select-list · group-select-list | `kind=material|space|channel|group|catalog` · `mode=single|multi` · `catalogType` · `exclude`；回传 `picked{added,removed,items}` |
| product-picker | content-select-listsp-two · content-select-list-source | `mode=channel|bind` · `channelId`；只回传，不在子页写库 |

**统一做法**：页面回传一律 `wx.navigateTo({events})` + `getOpenerEventChannel()`，不用 `setBackInfo` 内存对象；跨模块调用方（40 role-list、50 task-risk-list、70 equipment-group-list、引用 group-select-list 的他模块页）改调 `picker`。

## 二 · 组件依赖与原生替代

{cols: 26% 38% auto}

| Taro / 自研 | 原生替代 | 备注 |
|---|---|---|
| InfoPage | 自建组件 `info-page`：头卡 + 创建按钮 + 二维码浮层 + 底部页签，内容用具名 slot | 头部二维码调 `xc/miniapps/{appId}/qr-codes/unlimit`，appId 取 `wx.getAccountInfoSync()` |
| Table（含批量模式） | 自建 `batch-list` 组件：`items` + `checked` + 底部两态操作栏 | — |
| Filter / CustomGridChecked / EchartsOptions | 自建 `search-bar`、`grid-radio`、`tag-switch` | — |
| CustomEcharts | `ec-canvas`（taro-base 已带原生版） | — |
| ImageUpload | `wx.chooseMedia` + `wx.uploadFile`（`name=part`，form `type=IMAGE catalogId=seller catalogName=企业内部`） | Header `Authorization: Bearer qw-accessToken` |
| Attachment | 自建 `attachment-editor`：首条 textarea + 附件宫格 + 两个底部浮层 | 视频上传到 `xc/v1/cp/{sellerId}/material/temp/{SUITEID}/upload/video`，保存前删 `mediaid` |
| describe / previewDescribe / contactPlugin | 直接复用 taro-base/nativeComponents | 已是原生 |
| ContactPlugin(open-data) | `<ww-open-data type="userName" openid="">` 或原 contactPlugin | 企微内有效 |
| taro-ui AtTabs/AtActionSheet/AtModal/AtFloatLayout/AtSwitch/AtCheckbox/AtRadio/AtSearchBar/AtNavBar | 原生 view 自绘 / `wx.showActionSheet` / `wx.showModal` / `switch` / `checkbox-group` / `radio-group` | AtModal 带输入框须自绘弹层 |
| Picker | 原生 `picker mode=selector` | source-create 的 value 需改为索引 |
| eventChannel | `wx.navigateTo({events})` + `this.getOpenerEventChannel()` | 选择页即时回传，事件统一 `picked` |
| setBackInfo/getBackInfo | 取消：详情类只传 `id` 页内取数，回传走 eventChannel | 原键见架构 5.3 |
| useShareAppMessage | `onShareAppMessage` | detail-two |
| selectEnterpriseContact | `wx.qy.selectEnterpriseContact({fromDepartmentId:0, mode:'multi', type:['user'], selectedUserIds})` | 结果 `res.result.userList` |
| ProductTabs | 自建横向页签 | 页签项随企业 sellerId 变化 |

## 三 · 风险与难点

{cols: 26% auto}

| 风险 | 说明与对策 |
|---|---|
| 素材类型分流 | 原 4 套表单 + 3 套详情，判断依据分散在 `metadata.scType` / `typee` / `catalogs[].metadata.type` → 合并为 `material-form` / `material-detail`，抽公共 `routeForContent()` 决定 form/view；只用新版 `source/constants.ts`（`content/constants.ts` 旧副本弃用） |
| 内容库 contents 双层 JSON | `metadata.contents` = JSON(数组<JSON 字符串>)，写回时 `wxEmployees/wxStaffs` 也要再 stringify，否则后端存成对象 |
| 频道关系一致性 | 分组⇄频道关系只存在分组 `metadata[频道id]`；删频道须先改分组（channel-group-list 已做，grouping-list 移除未删频道本身） |
| 误删数据 | 原 channel-two-list/new-list level2"移除"走 `contents.delete`（删除素材本体）→ 重构后"移除"只把该频道/分组从素材 `catalogs` 去掉再 `contents.put`（现有接口即可，无需后端补） |
| 系统频道初始化 | 频道列表空时自动写 14 条 catalog；原无防重 → 本地锁 + 写前复查；**后端补**幂等初始化接口后前端只调一次 |
| 递归页面栈 | 原 chi ⇄ chitwo 无限递归开新页 → `channel-node` 页内下钻 + 面包屑，不占页面栈 |
| 类型筛选 | 原 source-list 选类型时前端过滤 + 递归翻页 → 类型进请求（`metadataKey/metadataValue`）；需按 `scType` 或 `typee` 两键"或"查询，后端不支持则**后端补** |
| 企业白名单写死 | 两个 sellerId、两个/三个 appid 写死在页面里 → 集中到配置（是否继续按企业白名单见五） |
| 已知缺陷 | 原型第六节已逐条写"原行为 → 重构后行为"，按此实现，不再待产品裁定 |
| 跨模块改路由 | 合并后 40/50/70 及引用 group-select-list 的他模块页要同步改调 `picker`，需在各模块台账登记 |

## 四 · 排除项

{cols: 34% auto}

| 路由 | 理由 |
|---|---|
| subpages/source/source-detail | 引用方 channel-new-list(L300)、channel-two-list(L734) 处于 `pid` 才渲染的分支，两页都只以 level1 无 pid 进入；content-group-list 本身不可达；content-depot-detail 未注册 → 死页面 |
| subpages/content/content-group-list | 仅被 channel-group-list / chi-list / chitwo-list / grouping-list 的 `level==1` 分支引用，而这些页最低以 level 2 进入 → 死页面 |
| subpages/content/notice-detail | 唯一引用 channel-chitwo-list `gotoDetail` 所在 JSX 已整段注释 → 死页面 |
| subpages/channel/channel-list | 首页跳转已注释（"原始"版本），无其它引用 |
| subpages/channel/channel-detail | 仅被 channel-list 引用 |
| （清单外）subpages/content/content-select-listsp | 已注册，无任何引用 |
| （清单外）subpages/content/content-files-edit / content-files-list | 已注册；仅 `constants/typeList.ts` 字面量引用，页面地图标"否"，归属待 00 模块核对 |
| （清单外）subpages/source/source-rule / source-rule-edit / source-tag-* / source-dynamic / source-template-* | 已注册但本模块新版入口不引用，页面地图未列入本模块可达 |
| （清单外）content-depot-list/detail(content 分包)、source-edit、source-qw-create、source-qw2-update、source-zszt/zszs-create | app.config 注释（"TODO: 废弃页面"）或目录名含 trash |
| content-select-list-two/indexOld.tsx、content-select-listsp-two/indexOld.tsx | 旧实现文件，不计 |
| 老版本入口 | 管理页旧版 list 中的素材入口不在本模块重构范围；新版仅 `newList` 一处入口 |

## 五 · 待确认与规划

只列产品 / 业务口径；技术缺陷的重构做法见原型第六节。

- [[待确认: 需求原文提到"发送到客户/群"，本模块源码无 sendChatMessage / shareToExternalContact，是否要在素材详情新增？建议默认：本期不新增，保留"转发小程序卡片"；如要做，放侧边栏/会话工具栏模块。]]
- [[待确认: 渠道码（CJEWM_QDM）素材是否要生成企微"联系我"活码？建议默认：不生成，保持普通附件型素材（上传二维码图片）。]]
- [[待确认: 门户与内容库详情的占位统计（本月新增、活跃客户数、各折线图）接哪个接口？建议默认：接口定前隐藏，只显示可由列表 total 得到的总数。]]
- [[待确认: 视频号素材（VIDEO_WX_TYPE）无创建入口，是否新增？建议默认：不新增，只保留查看。]]
- [[待确认: 特殊企业字段（绑定商品 / 商品分类 / 创建人昵称；小店选品页签）是否继续只对写死的两家企业开放？建议默认：保持只对这两家开放，名单移到配置。]]
- [[规划: 实现前与后端核对 `ec/{appid}/product/list`、footprints 的返回字段，以及 contents 列表是否支持按 `metadataKey/metadataValue` 筛选（不支持则后端补）。]]
- [[规划: 后端补系统频道幂等初始化接口；未上线前前端本地锁 + 写前复查。]]
