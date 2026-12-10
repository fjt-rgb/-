---
title: 企业管理 · 安全 · 标签 · 商务 · 团队 原型
subtitle: 30 张新版可达页逐页界面与交互 · 旧代码即需求，重构时修缺陷、合并重复页、统一"开发中"行为
audience: internal
state: 草案
updated: 2026-12-09
sources: [src/pages/tool/index.tsx, src/subpages/management/index.tsx, src/subpages/management/index.config.ts, src/subpages/management/manage-rule/index.tsx, src/subpages/management/manage-role/index.tsx, src/subpages/management/addressbook/index.tsx, src/subpages/management/safty-list/index.tsx, src/subpages/management/manageapp/index.tsx, src/subpages/management/usenode/index.tsx, src/subpages/management/*/index.config.ts, src/pages/subpackage/safety-center/index.tsx, src/pages/subpackage/safety-center/index.config.ts, src/pages/subpackage/safety-center/role-list/index.tsx, src/pages/subpackage/safety-center/rule-list/index.tsx, src/pages/subpackage/safety-center/role-rule/index.tsx, src/pages/subpackage/safety-center/app-manage/index.tsx, src/pages/subpackage/safety-center/author-manage/index.tsx, src/pages/subpackage/safety-center/*/index.config.ts, src/pages/subpackage/tag/index.tsx, src/pages/subpackage/tag/tag-list/index.tsx, src/pages/subpackage/tag/tag-group-list/index.tsx, src/pages/subpackage/tag/tag-group-edit/index.tsx, src/pages/subpackage/tag/tag-info/index.tsx, src/pages/subpackage/tag/tag-statis/index.tsx, src/pages/subpackage/tag/tag-rule/index.tsx, src/pages/subpackage/tag/tag-select-list/index.tsx, src/pages/subpackage/tag/*/index.config.ts, src/pages/subpackage/business-center/index.tsx, src/pages/subpackage/business-center/seat/index.tsx, src/pages/subpackage/business-center/serviceshop/index.tsx, src/pages/subpackage/business-center/shoplist/index.tsx, src/pages/subpackage/business-center/refund-list/index.tsx, src/pages/subpackage/business-center/shopall-list/index.tsx, src/pages/subpackage/business-center/shop-seatlist/index.tsx, src/pages/subpackage/business-center/*/index.config.ts, src/subpages/team/team-staff-list/index.tsx, src/subpages/team/team-invite-member/index.tsx, src/subpages/stream/index.tsx, src/subpages/stream/stream-detail/index.tsx, taro-base/components/InfoPage/index.tsx, taro-base/pages/customer/user-detail/index.tsx, taro-base/pages/customer/shopAll/components/seller-list/index.tsx, taro-base/pages/customer/shopAll/components/user-list/index.tsx]
---

> **一分钟读懂**
> **① 从哪进来** —— 管理 Tab（newVersion，仅 ADMIN）›「管理和安全」四个图标：企业管理 · 安全中心 · 标签中心 · 商务中心；另有两张团队页从上下游（20）进入，标签选择页从客户详情（30）进入。
> **② 主屏长什么样** —— 企业管理是分组菜单卡；安全/标签/商务中心是 InfoPage（彩色头 + 内容 + 底部"X | 管理"两个页签）；列表页是"搜索 + 两个下拉 + 计数 + 卡片列表 + 批量底栏"。
> **③ 关键操作** —— 新建/编辑/删除标签组；保存标签线索规则；浏览席位/服务商/商户/退款/企业/店铺；移除团队成员。
> **④ 公共与领域** —— InfoPage、Filter、Table、CustomGrid、图表、标签选择器归 01；标签类型清单、席位/退款字段、企业类型分视图归本模块。
> **⑤ 与现状的差距** —— 本页按源码推断，尚未与真机截图逐页核对；已知若干"源码看起来会坏"的点列在第六节，需运行确认。
>
> 合同见 [企业管理架构](ent-architecture.md)，进度见 [企业管理台账](ent-implementation.md)。

## 一 · 入口与位置

**四个中心都从管理 Tab 的第一张卡片进入；卡片只对 `position === 'ADMIN'` 渲染。**

{cols: 22% 36% auto}

| 入口 | 落点 | 条件 |
|---|---|---|
| 管理 ›「管理和安全」› 企业管理 | `subpages/management/index` | ADMIN · newVersion |
| 管理 ›「管理和安全」› 安全中心 | `pages/subpackage/safety-center/index` | 同上 |
| 管理 ›「管理和安全」› 标签中心 | `pages/subpackage/tag/index` | 同上 |
| 管理 ›「管理和安全」› 商务中心 | `pages/subpackage/business-center/index` | 同上 |
| 上下游首页 › 商家工具 › 邀请成员（20） | `subpages/team/team-invite-member/index` | 上下游分组 ADMIN |
| 上下游详情 › 成员区「－」（20） | `subpages/team/team-staff-list/index?shopId={上下游id}&deleteStaff=true` | 有成员时显示 |
| 客户详情 › 客户标签（30，taro-base 页） | `pages/subpackage/tag/tag-select-list/index` | eventChannel 传入已选 |
| 管理页"团队"入口 | — | **已注释**，新版不存在（见台账排除项） |

## 二 · 主屏

### 2.1 企业管理 · `subpages/management/index`

**入口/参数**：管理页 newList；query 无（`type` `infoPage` `icon` 有默认值，只用于控制行尾箭头，恒显示）。

**线框**

```
┌ 企业管理（导航 #15c2c0）────────────────┐
│ [logo] 飞冰商务中心   企业版：2025.09.01 > │  ← 写死
├ 组织管理 ───────────────────────────────┤
│ [ic] 设置管理架构                       > │
│ [ic] 设置管理员                         > │
│ [ic] 成员使用分析                       > │
│ [ic] 通讯录同步                         > │
├ 企业微信接口付费 ───────────────────────┤
│ [ic] 开通企微互通账户                   > │
├ 企业设置 ───────────────────────────────┤
│ 企业信息 / 消息管理 / 开放平台密钥Secret /  │
│ 企业权益 / 一周小结                      > │
├ 企业安全 ─ 安全管理                     > ┤
├ 专属服务 ─ 我的客服 / 专属服务 / 使用手册 > ┤
├ 应用管理 ─ 飞冰应用管理                 > ┤
├─────────────────────────────────────────┤
│ 登录web管理后台                          > │
│ 打开服务商助手                           > │
└─────────────────────────────────────────┘
```

**区域表**

{cols: 20% 50% auto}

| 区域 | 放什么 | 组件 |
|---|---|---|
| 版本卡 | 固定文字"飞冰商务中心""企业版：2025.09.01" | 自建 |
| 六组菜单卡 | `listData.management/pay/seller/safety/serve/app` 常量：title、icon | 自建 CardComponent |
| 底部两行 | 登录web管理后台、打开服务商助手 | 自建 |

**交互表**

{cols: 36% auto}

| 操作 | 结果 |
|---|---|
| 有 url 的项（设置管理架构、设置管理员、通讯录同步、安全管理、使用手册、飞冰应用管理） | `navigateTo` 对应子页 |
| 成员使用分析、我的客服、专属服务 | 弹窗"此功能正在开发中，尽请期待"·知道了 |
| 开通企微互通账户 | 弹窗"请前往PC端开通互通账户" |
| 企业设置五项 | 弹窗"请前往企业微信管理后台进行配置" |
| 登录web管理后台 | 弹窗"请前往PC端进入后台"（仅文字区可点） |
| 打开服务商助手 | 弹窗"此功能正在开发中，尽请期待" |
| 版本卡 | 无事件 |

**状态**：无请求，无加载/空/错误态。权限不足：非 ADMIN 无入口。

**原生实现要点**：纯静态 WXML；菜单数据放 `data`，`bindtap` 判断 `url` 有无 → `wx.navigateTo` 或 `wx.showModal({showCancel:false, confirmText:'知道了'})`。图标用 `<image>` 远程地址。

### 2.2 设置管理架构 · `subpages/management/manage-rule/index`

**入口/参数**：企业管理 › 设置管理架构；新版入口不带参数（`level` 默认 1、`select` 默认 "false"）。

**线框**

```
┌ 设置管理架构（下拉刷新）──────────────┐
│ [ic] 渠道部                        > │
│ [ic] 技术部                        > │
│ [ic] 运营部                        > │
│ [ic] 运营部                        > │  ← 写死 manageList
│                                     │
├─────────────────────────────────────┤
│ [添加成员]  [添加子部门]  [更多管理]   │  ← 无事件
└─────────────────────────────────────┘
```

**区域表**

{cols: 20% 50% auto}

| 区域 | 放什么 | 组件 |
|---|---|---|
| 部门列表 | 常量 `manageList`：渠道部、技术部、运营部、运营部 | 自建行 |
| 绑定成员段 | `staffList`（永远为空，不显示） | DocHeader + contactPlugin |
| 底部按钮 | 三个按钮（level=1 时显示） | 自建 |

**交互表**

{cols: 36% auto}

| 操作 | 结果 |
|---|---|
| 点部门行 | 无事件 |
| 添加成员 / 添加子部门 / 更多管理 | 无事件 |
| 下拉刷新 | 调用分组刷新逻辑，无 `pid` 时不请求，需 `wx.stopPullDownRefresh` 兜底（源码不会停止） |
| 进入时 | 后台请求 `departments/page`，结果只打印 |

**状态**：无加载态；无空态（空态代码已注释）。

**原生实现要点**：静态列表 + 底部固定三按钮；`enablePullDownRefresh:true`，在 `onPullDownRefresh` 里直接 `wx.stopPullDownRefresh()`。AtModal/AtActionSheet 在本入口下不会被打开，可不重构。

### 2.3 设置管理员 · `subpages/management/manage-role/index`

**入口/参数**：企业管理 › 设置管理员；无参数。

**线框**

```
┌ 设置管理员（#15c2c0）─────────────────┐
│ ┌ [+]                                │
│ │ 配置超级管理员            0人 >     │
│ └                                    │
│ 更多管理权限设置                    > │
└─────────────────────────────────────┘
```

**区域表**

{cols: 20% 50% auto}

| 区域 | 放什么 | 组件 |
|---|---|---|
| 超级管理员卡 | "+"方块、"配置超级管理员"、"0人"（写死） | 自建 |
| 更多管理权限设置 | 一行 + 箭头 | 自建 |

**交互表**

{cols: 36% auto}

| 操作 | 结果 |
|---|---|
| 点"+" / 超级管理员卡 / 更多管理权限设置 | 无事件 |
| 页面显示 | 后台请求任务/计划计数、footprints、contents（不展示） |

**状态**：静态。

**原生实现要点**：静态 WXML。原行为：进页发 5 类不展示的请求 → 重构后：不发。

### 2.4 通信录 · `subpages/management/addressbook/index`

**入口/参数**：企业管理 › 通讯录同步；无参数。

**线框**

```
┌ 通信录（#15c2c0）─────────────────────┐
│ [+] 通讯录同步                        │
│     配置超级管理员                    │
├─────────────────────────────────────┤
│ 同步方式                           > │
│ 权限                               > │
├─────────────────────────────────────┤
│ 接收事件服务器URL                   > │
│ 企业可信IP                         > │
└─────────────────────────────────────┘
```

**区域表 / 交互表**

{cols: 20% 50% auto}

| 区域 | 放什么 | 交互 |
|---|---|---|
| 顶卡 | "+"、"通讯录同步"、"配置超级管理员" | 无 |
| 菜单卡 1 | 同步方式、权限 | 无 |
| 菜单卡 2 | 接收事件服务器URL、企业可信IP | 无 |

**状态**：静态。**原生实现要点**：静态 WXML；源码里的日历浮层不会被打开，不重构。

### 2.5 安全管理 · `subpages/management/safty-list/index`

**入口/参数**：企业管理 › 安全管理；无参数。

**线框**

```
┌ 安全管理（#15c2c0）───────────────────┐
│ 账号                                  │
│  成员加入 >   登录管理 >              │
│ 通讯                                  │
│  外部沟通管理 >                       │
│ 信息防泄露                            │
│  文件防泄露 > 通信录信息防泄露 > 水印设置 > │
│  截屏/录屏管理 > 分享到外部管理 >      │
│ 设备与网络                            │
│  设备管理 >  IP访问限制 >             │
│ 预警 ─ 文件敏感行为预警 >             │
│ 自主加密 ─ 企业自主加密 >             │
│ 数据资产 ─ 数据资产交换 >             │
└─────────────────────────────────────┘
```

**区域表 / 交互表**

{cols: 20% 50% auto}

| 区域 | 放什么 | 交互 |
|---|---|---|
| 7 组分段 | 常量 managementList/phoneList/outList/netList/JinList/jmList/dataList 的 title | 全部无事件（"成员加入""登录管理"虽带 url 但未绑定点击） |

**状态**：进入与下拉刷新时调用 `catalogs.getAll({type:''})` + tags（结果不展示），显示"加载中"。

**原生实现要点**：静态 WXML；不发请求；页面未开下拉刷新配置，`usePullDownRefresh` 实际不触发。

### 2.6 飞冰应用管理 · `subpages/management/manageapp/index`

**入口/参数**：企业管理 › 飞冰应用管理（导航标题"安全管理"）；无参数。

**线框**

```
┌ 安全管理（#15c2c0）───────────────────┐
│ [logo] 飞冰互联                     > │
│ [logo] 飞冰星图                     > │
│ [logo] 飞冰接龙                     > │
│ [logo] 飞冰小店                     > │
└─────────────────────────────────────┘
```

**交互表**

{cols: 36% auto}

| 操作 | 结果 |
|---|---|
| 点任一应用 | 弹窗"请前往企业微信管理后台配置小程序"·知道了 |

**状态**：进入时有一次"加载中"（后台 catalogs/tags 请求，不展示）。

**原生实现要点**：静态列表 + `wx.showModal`；原行为：导航标题与安全管理页同为"安全管理" → 重构后：改为"飞冰应用管理"。

### 2.7 使用手册 · `subpages/management/usenode/index`

**入口/参数**：企业管理 › 使用手册；无参数。

**线框**

```
┌ 使用手册（#15c2c0）───────────────────┐
│ [ic] 飞冰帮助中心                   > │
│      飞冰常见问题                     │
│ [ic] 企业微信常见问题讲解           > │
│      企业微信常见问题                 │
│ [ic] 飞冰SCRM常见问题讲解           > │
│      常见问题在线解答                 │
└─────────────────────────────────────┘
```

**交互表**

{cols: 36% auto}

| 操作 | 结果 |
|---|---|
| 点任一项 | `navigateTo({url:''})` / `url` 未定义 → 跳转失败，用户无感 |
| 进入时 | 后台大量统计请求（门店、员工、标签、席位、账户、商户），均不展示 |

**状态**：静态。

**原生实现要点**：三行列表；图标为默认二维码 svg。原行为：`navigateTo url:''` 静默失败 → 重构后：统一弹"此功能正在开发中，尽请期待"（全模块所有无目标项同此规则）。

### 2.8 安全中心 · `pages/subpackage/safety-center/index`

**入口/参数**：管理页 newList；无参数。自定义导航（InfoPage 自带返回键）。

**线框（页签"安全"）**

```
┌ <                      （#ff7007）────┐
│ [盾] 安全                             │
│      管理人员权限和数据范围             │
│ ┌ [ic] 创建一个账户 ────────────────┐ │
├─────────────────────────────────────┤
│ 企业全部账号 >                        │
│  {taskCount} 个    最近30天活跃账号 200 人 │
├─────────────────────────────────────┤
│ 任务数据                              │
│  {今日新增任务}  {本月新增任务}   0     │
│   活跃账号        授权账号      异常账号 │
│ 日期范围 [近7天][近30天][自定义]        │
│ 数据指标 [新增账号][账号总数]           │
│ ~~~~~~~~ 折线（恒为 0）~~~~~~~~~        │
├═════════════════════════════════════┤
│      [安全]            [管理]          │  ← AtTabBar
└─────────────────────────────────────┘
```

**线框（页签"管理"）**

```
│ [+]                                  │
│ 配置超级管理员                 0人 >  │
│ [ic] 成员权限管理  配置成员的角色和数据权限 > │
│ [ic] 角色权限管理  创建和管理角色的功能权限 > │
│ [ic] 数据权限管理  创建和管理数据管理架构   > │
│ [ic] 应用管理      定义和管理应用功能       > │
│ [ic] 管理行为日志  查看管理员操作行为日志   > │
│ [ic] 操作行为日志  查看成员的操作行为日志   > │
│ [ic] 成员使用统计  成员使用情况数据分析和统计 > │
│ [ic] 设置报警规则  设置安全敏感行为的报警规则 > │
```

**区域表**

{cols: 20% 50% auto}

| 区域 | 放什么（字段→来源） | 组件 |
|---|---|---|
| 头部 | 标题"安全"、描述、图标 | InfoPage |
| 主功能按钮 | "创建一个账户" | InfoPage.functionPath.click |
| 企业全部账号 | 原为占位：数字取 `task_v2.getList({pageSize:1}).total`（任务总数，从任务中心拷来）；"200"写死 | 自建 |
| 任务数据 | 活跃账号 ← 今日新增任务数；授权账号 ← 本月新增任务数；异常账号 0 | 自建 |
| 图表 | `chartOption` 默认 7 天全 0；`taskChartsOption` 从不赋值 | EchartsOptions + CustomEcharts |
| 管理页签 | 超级管理员卡（写死 0 人）+ `menuList` 8 项 | 自建 |

**交互表**

{cols: 36% auto}

| 操作 | 结果 |
|---|---|
| 创建一个账户 | `setBackInfo('BasicTypeForm', {gotoUrl:'/subpages/task/task-addAndEdit/index?', 任务类型…})` → `navigateTo /compon/list/select-type-list/index?type=TASK_TYPE_MANAGE`（实际进入任务创建流程） |
| 企业全部账号 | `navigateTo({url:''})` 无效 |
| 日期范围"自定义" | 打开底部日历浮层（多选），确定时校验"请选择时间范围""请至少选择1天"；图表不变化 |
| 成员权限管理 | `navigateTo role-rule`（同时写 `setBackInfo('OtherTypeList', …)`） |
| 角色权限管理 | `navigateTo role-list` |
| 应用管理 | `navigateTo app-manage` |
| 数据权限管理 / 管理行为日志 / 操作行为日志 / 成员使用统计 / 设置报警规则 | `navigateTo({url:''})` 无效 |
| 底部页签 | 切换 安全 / 管理 |

**状态**：每次显示请求 5 次任务/计划计数 + 2 次 footprints；无加载提示、无空态。

**原生实现要点**：InfoPage 做成自定义组件（`navigationStyle:custom`，头部 + `slot` 双内容 + 底部自绘 tabbar），用 `current` 控制 `wx:if` 显示两个 slot（具名 slot `tab0`/`tab1`）。图表用 ec-canvas（放本分包）。原行为：账号类指标实为任务计数、图表恒 0 → 重构后：账号指标与图表标为占位，接哪个账号统计接口由业主定（见第七节），未定前隐藏数字区；"创建一个账户"原行为进入任务创建 → 重构后：隐藏该按钮。

### 2.9 角色管理 · `pages/subpackage/safety-center/role-rule/index`

**入口/参数**：安全中心 › 管理 › 成员权限管理；无参数。

**线框**

```
┌ 角色管理 ─────────────────────────────┐
│ 定义角色规则（蓝字）                    │
│ 指定负责人管理指定范围内成员的客户       │
│  店长    定义店长角色成员和能力       >  │
│  加盟商  定义加盟商角色成员和能力     >  │
└─────────────────────────────────────┘
```

**交互表**

{cols: 36% auto}

| 操作 | 结果 |
|---|---|
| 点"店长"/"加盟商" | `navigateTo rule-list?role={title}` |
| 进入时 | 后台多组统计请求（不展示） |

**状态**：静态。**原生实现要点**：静态两行；`role` 作为 query 传递（目标页未使用）。

### 2.10 设置管理规则（角色成员管理） · `pages/subpackage/safety-center/rule-list/index`

**入口/参数**：角色管理 › 店长/加盟商；`role`（未读）。

**线框**

```
┌ 设置管理规则 ─────────────────────────┐
│ 角色成员管理                            │
│ [+] [−]                                │
│ 配置超级管理员                  0人 >   │
│ 角色名称                                │
│ 店长                                    │  ← 写死
│            删除（红字居中）              │
└─────────────────────────────────────┘
```

**交互表**

{cols: 36% auto}

| 操作 | 结果 |
|---|---|
| + / − / 配置超级管理员 / 删除 | 空函数，无反应 |

**状态**：静态，无请求。**原生实现要点**：静态 WXML；原行为：角色名固定"店长"，`role` 未读 → 重构后：标题与角色名显示传入的 `role`。

### 2.11 角色列表 · `pages/subpackage/safety-center/role-list/index`

**入口/参数**：安全中心 › 管理 › 角色权限管理；新版无参数（`level`=1、`select`="false"）。

**线框**

```
┌ 角色列表（下拉刷新）──────────────────┐
│ 系统角色（不可删除）                    │  ← 仅当 tagList 非空时显示
│ [ic] 管理员                         > │
│ [ic] 加盟商                         > │
│ [ic] 店长                           > │
│ [ic] 店员                           > │
│ 自定义角色                              │
│ [ic] 管理员                         > │
├─────────────────────────────────────┤
│ [添加角色] [添加数据范围] [更多管理]    │
└─────────────────────────────────────┘
```

**区域表**

{cols: 20% 50% auto}

| 区域 | 放什么 | 组件 |
|---|---|---|
| 系统角色 | 4 个写死名称；整段显示条件 = `catalogs?type=CONTENT_CHANNEL_MANAGE` 有数据 | 自建 |
| 自定义角色 | 1 个写死"管理员" | 自建 |
| 底栏 | 三按钮 | 自建 |

**交互表**

{cols: 36% auto}

| 操作 | 结果 |
|---|---|
| 点角色行 | 无事件 |
| 添加角色 | 打开 AtModal"添加分组"输入框 → 确定：`POST catalogs {name,type:'CONTENT_CHANNEL_MANAGE'}`（从内容分组页拷来，写错了对象）→ toast"创建成功" |
| 添加数据范围 | `navigateTo /subpages/content/content-select-list/index?mode=multi&type=CONTENT_CHANNEL_MANAGE`，回传后把内容挂到分组 |
| 更多管理 | ActionSheet：编辑当前分组 / 移除素材 / 删除该分组（无 `pid` 时删除会请求 `catalogs/undefined`） |
| 下拉刷新 | 无 `pid` 时不请求，需手动停止 |

**状态**：显示时请求分组；无空态。

**原生实现要点**：静态角色列表。原行为：三个底部按钮误写"内容分组"、select 模式引用未定义变量 → 重构后：三按钮弹"开发中"，不发写请求；不实现 select 模式。

### 2.12 应用管理 · `pages/subpackage/safety-center/app-manage/index`

**入口/参数**：安全中心 › 管理 › 应用管理；无参数。

**线框**

```
┌ 应用管理 ─────────────────────────────┐
│ 定义应用功能（蓝字）                    │
│ 设置应用对应的功能                      │
│  飞冰互联  配置飞冰互联应用的功能     >  │
│  飞冰引擎  配置飞冰引擎页面的功能     >  │
└─────────────────────────────────────┘
```

**交互表**

{cols: 36% auto}

| 操作 | 结果 |
|---|---|
| 点整张卡（含任一行） | `navigateTo author-manage`（点击绑在外层卡上） |

**状态**：静态（后台统计请求不展示）。**原生实现要点**：整卡一个 `bindtap`。

### 2.13 管理权限 · `pages/subpackage/safety-center/author-manage/index`

**入口/参数**：应用管理；无参数。

**线框**

```
┌ 管理权限（#15c2c0）───────────────────┐
│ 客户模块权限                            │
│  查看客户列表                 已开启    │
│  导出用户列表                 (○ )     │
│  查看客户统计数据              已开启    │
│  导出成员客户统计              (○ )     │
│  导出用户列表                 (○ )     │
│ 客户群模块权限                          │
│  客户群模板权限                已开启    │
│  导出客户群列表                (○ )     │
│ 活动模块权限                            │
│  管理账户 / 查看员工收款记录 / 替员工发起退款 (○ ) │
│ 内容模块权限                            │
│  联系我 已开启 · 加入群聊 已开启         │
│  配置欢迎语 (○ ) · 配置企业客户标签 (○ ) │
└─────────────────────────────────────┘
```

**交互表**

{cols: 36% auto}

| 操作 | 结果 |
|---|---|
| 拨动任一开关 | 只改本页 state，不保存；离开即丢失 |

**状态**：进入时"加载中"（catalogs/tags 请求不展示）。

**原生实现要点**：`<switch>` 缩放 0.7、主色 `#287cf1`；不持久化。原行为："导出用户列表"重复两行 → 重构后：第二行改为"导出客户列表"（与 managementList 常量一致）。

### 2.14 标签中心 · `pages/subpackage/tag/index`

**入口/参数**：管理页 newList；无参数。自定义导航。

**线框（页签"标签"）**

```
┌ <                      （#ff7007）────┐
│ [ic] 标签                             │
│ 所有的标签可以统一来管理了，无论是门店还是客户等不同类型的标签。 │
├─────────────────────────────────────┤
│ 企业全部标签数 >                       │
│  {tagCount} 个        共有标签类型 15 个 │
├─────────────────────────────────────┤
│ 标签类型                               │
│ [ic] 客户标签 >  [ic] 客户群标签 >      │
│ [ic] 门店标签 >  [ic] 团队标签 >  …     │  ← 15 项
├═════════════════════════════════════┤
│      [标签]            [管理]          │
└─────────────────────────────────────┘
```

**线框（页签"管理"）**

```
│ [ic] 配置标签使用规则                > │
│      配置标签使用规则，招商加盟、团餐    │
```

**区域表**

{cols: 20% 50% auto}

| 区域 | 放什么 | 组件 |
|---|---|---|
| 头部 | 标题"标签"、描述；无主功能按钮（`functionPath` 已注释） | InfoPage |
| 总数卡 | `tags.getList({pageSize:1}).total`；类型数 = 常量长度 15 | 自建 |
| 标签类型 | 常量 `tagTypeList`：客户、客户群、门店、团队、商品、任务、计划、设备、内容、活动、员工、卡券、动态人群、上下游、点位 | 自建网格 |
| 管理页签 | `menuList` 一项 | 自建 |

**交互表**

{cols: 36% auto}

| 操作 | 结果 |
|---|---|
| 企业全部标签数 | `navigateTo tag-list` |
| 点类型 | `navigateTo tag-group-list?type={TYPE}&infoPage={…}`，成功后 `setNavigationBarTitle(类型名)` |
| 配置标签使用规则 | `navigateTo tag-rule` |

**状态**：只有一个计数请求；无加载提示。

**原生实现要点**：复用 InfoPage 组件；类型网格数据放 JS 常量；跳转后在目标页 `onLoad` 里设置标题更稳（原写法在上一页 success 回调里设）。

### 2.15 标签列表 · `pages/subpackage/tag/tag-list/index`

**入口/参数**：标签中心 › 企业全部标签数；无参数。

**线框**

```
┌ 标签列表（下拉刷新）──────────────────┐
│ [🔍 请输入标签组名称            ]       │
│ 客户标签 | 客户群标签 | 门店标签 | 门店号标签 | … ← 横滑 13 项 │
├─────────────────────────────────────┤
│ ⊕ 添加标签组                           │
├ 标签组名 A                          > ┤
│ [ic] 标签1                          > │
│ [ic] 标签2                          > │
├ 标签组名 B                          > ┤
│ …                                      │
│            （空：Empty 插画）           │
└─────────────────────────────────────┘
```

**区域表**

{cols: 20% 50% auto}

| 区域 | 放什么 | 组件 |
|---|---|---|
| 搜索 | `filterConfig.name` → 请求参数 `nameLike`（作用于标签组） | Filter |
| 类型 Tab | 13 项：CUSTOMER_TAG、CHAT_TAG、SHOP_TAG、IP_TAG、TEAM_TAG、TASK_TAG、PLAN_TAG、PRODUCT_TAG、EQUIPMENT_TAG、CONTENT_TAG、ACTIVITY_TAG、STAFF_TAG、CROWD_TAG | ScrollView scrollX |
| 分组卡 | `catalog.name`；组内 `tag.name` | 自建 |

**交互表**

{cols: 36% auto}

| 操作 | 结果 |
|---|---|
| 搜索 / 切 Tab | 重新 `catalogs.getAll({type,nameLike?})` → 每组 `tags.getAll({type,catalogId,sort:'createdTime,asc'})` |
| 添加标签组 | `navigateTo tag-group-edit?type={当前类型}` |
| 点组名 | `navigateTo tag-group-edit?catalogId={id}&type={type}` |
| 点标签 | `navigateTo tag-info?id={tagId}`（所有类型都去 tag-info） |
| 下拉刷新 / 触底 / onShow | 全量重拉（无真实分页） |

**状态**：加载"加载中"；空 = Empty 占 40vh；无错误处理。

**原生实现要点**：横向 `scroll-view` Tab；分组与标签两级请求用 `Promise.all`；`onShow` 刷新以便从编辑页返回后更新。

### 2.16 标签管理（按类型） · `pages/subpackage/tag/tag-group-list/index`

**入口/参数**：标签中心 › 某类型；`type` 标签类型，`infoPage` 详情路由（本页不用）。导航标题由上一页设置为类型名。

**线框**

```
┌ 客户标签 ─────────────────────────────┐
│ ⊕ 添加标签组                           │
├ 标签组名 A                          > ┤
│ [ic] 标签1                            │
│ [ic] 标签2                            │
├ 标签组名 B                          > ┤
│ …                                      │
│            （空：Empty）                │
└─────────────────────────────────────┘
```

**交互表**

{cols: 36% auto}

| 操作 | 结果 |
|---|---|
| 添加标签组 | `navigateTo tag-group-edit?type={type}` |
| 点组名 | `navigateTo tag-group-edit?catalogId=&type=` |
| 点标签 | 无事件（点击已注释） |
| 下拉刷新 | 页面未开启配置，不触发 |

**状态**：onShow 显示"加载中"拉全量；空 = Empty。"查看更多"条件 `item.total>100` 永不成立，不显示。

**原生实现要点**：原设计 → 优化后：与 2.15 合并为同一页面，`type` 参数指定时隐藏类型 Tab、标题为类型名；标签行可点进详情（原为点击注释、无箭头，与 2.15 不一致）。原行为："查看更多"条件恒假 → 重构后：用 `getAll` 全量拉取，不需要"查看更多"。

### 2.17 新建/编辑标签组 · `pages/subpackage/tag/tag-group-edit/index`

**入口/参数**：`type` 必传；`catalogId` 有值（且不为字符串"undefined"）= 编辑。自定义导航。

**线框**

```
┌ <      新建标签组 / 编辑标签组    [完成] ┐
├─────────────────────────────────────┤
│ 标签组名称                              │
│ [输入名称                          ]   │
├─────────────────────────────────────┤
│ 标签                                    │
│ ⊖ [输入标签内容              ]  ←左滑[删除] │
│ ⊖ [输入标签内容              ]          │
│ + 添加标签                              │
├─────────────────────────────────────┤
│           删除标签组（仅编辑）           │
└─────────────────────────────────────┘
```

**区域表**

{cols: 20% 50% auto}

| 区域 | 放什么 | 组件 |
|---|---|---|
| 组名 | `formData.name` ← `catalog.name` | Input（自动聚焦） |
| 标签行 | `formData.tagList[i].name` ← `tags.getAll` | AtSwipeAction（删除按钮 #FF4949） + Input |
| 删除组 | 仅编辑态 | 自建 |

**交互表**

{cols: 36% auto}

| 操作 | 结果 |
|---|---|
| ⊖ | 打开该行左滑删除区 |
| 左滑"删除" | 从表单移除该行（提交时才删后端） |
| + 添加标签 | 追加空行 |
| 完成 | 校验"请输入标签组名称""至少需要一个标签"→ loading"处理中，请稍后"→ 新建或编辑（见架构第四节）→ toast"成功"→ 2 秒后返回 |
| 删除标签组 | 确认弹窗"确认要删除该标签组？/删除标签组后，会删除组内的全部标签，请谨慎操作"（确认 #FF4949）→ 删标签 + 删组 → toast"操作成功"→ 返回 |
| < | 返回，不保存 |

**状态**：编辑态 onShow 拉取；提交期间 loading；后端失败无提示（标签请求未 await，"成功"可能早于实际完成）。

**原生实现要点**：左滑删除用 `movable-area/movable-view` 或自建 touch 组件；`focus` 只给最后新增行。原行为：子请求未等待即提示"成功"、删除组时不等标签删除 → 重构后：`await Promise.all` 全部完成后提示，任一失败 toast 失败原因并留在本页。

### 2.18 标签详情 · `pages/subpackage/tag/tag-info/index`

**入口/参数**：标签列表点标签；`id` 标签 ID。自定义导航（InfoPage，头色 #13c2c2）。

**线框**

```
┌ <                       （#13c2c2）───┐
│ [ic] {标签名} >                 [码]   │
│      标签类型：{类型中文}               │
├─────────────────────────────────────┤
│ 标签覆盖数 >                           │
│  9 个                   比率 20%       │  ← 写死
│ 基本信息                               │
│  标签类型 | 标签类目                    │
│  {类型}   | 类目                       │
│ 使用信息                               │
│  覆盖数 覆盖比率 总使用次数 透视次数 筛选次数 │
│   9     20%      10      10      10   │  ← 写死
├═════════════════════════════════════┤
│      [标签]            [管理]          │
└─────────────────────────────────────┘
浮层（点标签名）：标签名 / 标签类型 / 标签分组 / 创建时间
```

**区域表**

{cols: 20% 50% auto}

| 区域 | 放什么 | 组件 |
|---|---|---|
| 头 | `tag.name`；描述"标签类型：" + `TYPE_MAP[tag.type]`（只含 10 种，其他显示 undefined） | InfoPage |
| 小程序码 | `miniapps.qrCodesUnlimit({page:'/pages/subpackage/tag/tag-info/index', query:'id=…'})` | InfoPage 浮层，可保存到相册 |
| 内容 | 写死数字；类型名 ← `constants/typeList.tagTypeList` 按 `type ‖ category.code` 查找 | 自建 |
| 浮层 | 名称、类型、`catalogs[0].name ‖ '未分组'`、`createdTime` 格式化 | AtFloatLayout |

**交互表**

{cols: 36% auto}

| 操作 | 结果 |
|---|---|
| 点标签名 | 打开属性浮层 |
| 点二维码 | 生成并展示小程序码，"保存到相册" |
| 标签覆盖数 | `navigateTo tag-statis?id=` |
| 管理页签 | 空白 |

**状态**：onShow 请求 `bc/tags/{id}`；无加载提示。

**原生实现要点**：InfoPage 复用（具名 slot，不存在单子节点问题）。原为占位：覆盖数 9、比率 20%、使用次数 10 → 重构后：未定接口前隐藏"使用信息"与"标签覆盖数"卡（见第七节）。原行为：`users.get` 未 await、创建人不显示 → 重构后：await 后在浮层显示创建人；`TYPE_MAP` 只含 10 类 → 统一用 15 类标签类型表。

### 2.19 标签数据 · `pages/subpackage/tag/tag-statis/index`

**入口/参数**：标签详情 › 标签覆盖数；`id`（未用）。

**线框**

```
┌ 标签数据 ─────────────────────────────┐
│ 日期范围 [近7天][近30天]                │
│ 数据指标 (覆盖人数)(覆盖率)              │
│ ~~~~~~~~ 折线：近 7 天，全 0 ~~~~~~~~   │
└─────────────────────────────────────┘
```

**交互表**：切换选项只改高亮，图表不变。**状态**：无请求。

**原生实现要点**：ec-canvas 折线，x 轴近 7 天日期，渐变面积色 `rgba(106,188,246,.15→.05)`、线色 `rgb(106,188,246)`。

### 2.20 配置标签规则 · `pages/subpackage/tag/tag-rule/index`

**入口/参数**：标签中心 › 管理 › 配置标签使用规则；`type`（未用）。

**线框**

```
┌ 配置标签规则 ─────────────────────────┐
│ 基础配置                            > │
│ 线索跟进                     (●━) 禁用 │
│ 线索类型 *              企微标签     > │
│ 选择标签 *          已选择N个标签     > │
│                                        │
├─────────────────────────────────────┤
│        [ 创建规则 / 保存规则 ]          │
└─────────────────────────────────────┘
```

**区域表**

{cols: 20% 50% auto}

| 区域 | 放什么 | 组件 |
|---|---|---|
| 线索跟进 | `body.isClues`（默认 true，禁用不可改） | AtSwitch（#13c2c2） |
| 线索类型 | `body.clue_type`：企微标签 / 团餐 / 招商加盟 | Picker |
| 选择标签 | `body.tagList.length` | 跳选择器 |
| 提交按钮 | 有 `id` → "保存规则"，否则"创建规则" | SubmitButton |

**交互表**

{cols: 36% auto}

| 操作 | 结果 |
|---|---|
| 改线索类型 | 写 `clue_type`（源码误写 `tabList=[]`，已选标签不会清空） |
| 选择标签 | `navigateTo /compon/tag/tag-select-list/index`，emit `openTagSelectList {searchParams: 对应类型, selectedTagList}`，回 `finishTagSelectList` |
| 提交 | 空标签 → toast"请选择标签"；否则 `contents.put/post` → toast"成功"/"失败" → 返回 |

**状态**：进入时取已有规则；无加载提示。

**原生实现要点**：`picker mode=selector`；通过 `wx.navigateTo({events, success(res){res.eventChannel.emit(...)}})` 对接 01 选择器；`body` 提交前 `JSON.stringify`。原行为：切线索类型误写 `tabList`、已选标签不清空；提交失败也返回上一页 → 重构后：切换时清空 `tagList`；失败留在本页并提示。

### 2.21 选择标签 · `pages/subpackage/tag/tag-select-list/index`

**入口/参数**：客户详情（30）等；`title` 默认"选择标签"；数据经 eventChannel `openTagSelectList {searchParams:{categoryCode?, source?}, selectedTagList}`。

**线框**

```
┌ <        {title}                 [完成] ┐
│ [已选A][已选B]  或 "暂无已选择标签"       │
├ 分组/分类名 ───────────────────────────┤
│ [标签1] [标签2] [标签3]                 │  ← 选中底 #13c2c2 白字
├ 分组/分类名 ───────────────────────────┤
│ …                                      │
└─────────────────────────────────────┘
```

**区域表 / 交互表**

{cols: 24% auto}

| 项 | 内容 |
|---|---|
| 数据 | `tags.getAll({type: searchParams.categoryCode})`；`source=='third'`（企微客户标签）按 `category` 分组，否则按 `catalogs[0]` 分组 |
| 点已选区标签 | 取消选择 |
| 点下方标签 | 选中/取消 |
| 完成 | `eventChannel.emit('finishTagSelectList', selectedTagList)` → 返回 |
| < | 直接返回，不回传 |

**状态**：无加载提示、无空态。

**原生实现要点**：与 01 的 `compon/tag/tag-select-list` 合同相同，重构时可合并为一个页面，保留本路由做转发。

### 2.22 商务中心 · `pages/subpackage/business-center/index`

**入口/参数**：管理页 newList；无参数。自定义导航。视图由 `sellerInfo.type` 决定（来源见架构 5.1）。

**线框（页签"商务中心"，服务商视图）**

```
┌ <                      （#ff7007）────┐
│ [ic] 商务中心                          │
│      管理人员权限和数据范围              │
├─────────────────────────────────────┤
│ 商务统计数据 >（仅平台企业可点）          │
│  {服务商数}>  {商家数}>  {门店数}>  {席位数}> │
├─────────────────────────────────────┤
│ [VIP] VIP服务商   {modifiedTime} 到期   │
│ {企业名}                       [续费]   │
│ 授权区域：{metadata.location}           │
├─────────────────────────────────────┤
│ 商务数据统计                             │
│   -          {授权席位}   {空闲席位}     │
│ 账户余额      授权席位     空闲席位       │
│ 数据指标 [新增门店][门店总数]             │
│ ~~~~~~~~ 折线（按月）~~~~~~~~            │
├═════════════════════════════════════┤
│      [商务中心]          [管理]          │
└─────────────────────────────────────┘
```

**线框（企业版视图差异）**

```
│ 企业互通账号7天过期数：{n}     查看详情   │  ← AtCardX
│ [VIP] 企业版   {verified_end_time} 到期  │
│ {企业名}                       [续费]   │
│ 组织ID：{seller.id}                     │
```

**线框（页签"管理"）**

```
│ 商户管理                               │
│ [ic] 账户管理  飞冰企业账户和支付管理    > │
│ [ic] 席位管理  采购和分配软件授权席位  已购席位 N 个 > │
│ 订单管理                               │
│ [ic] 订单管理  采购产品和席位订单管理    > │
│ [ic] 发票管理  发票申请和管理            > │
│ 结算管理                               │
│ [ic] 退款管理  处理退款申请和操作        > │
│ [ic] 提现管理  处理提现申请和操作        > │
│ 企业互通账号                           │
│ [ic] 互通账号管理  企业微信互通账号采购和激活 > │
```

**区域表**

{cols: 22% 50% auto}

| 区域 | 放什么（字段→来源） | 组件 |
|---|---|---|
| 四格统计（服务商视图） | 服务商 ← `sellers?type=FACILITATOR .total`；商家 ← `type=DEFAULT .total`；门店 ← `sellerInfo.shopCount`；席位 ← `coupons?moldId=- .total` | 自建 |
| 版本卡 | 服务商：`modifiedTime` 作到期（"YYYY-mm-dd HH:MM"）、`name`、`metadata.location`；企业版：`metadata.verified_end_time`（"YYYY-mm-dd"）、`name`、`id` | 自建 |
| 过期数卡（企业版） | `seller.dueList({qwExpireGte:今天, qwExpireLte:7天前, …}).total` | AtCardX |
| 商务数据统计 | 账户余额写死 `-`；授权席位 = coupons 总数；空闲席位 = coupons `status:NORMAL` 总数 | 自建 |
| 图表 | `vinci_seller_shop_count_stat {dateType:7}` → x=`month`，y=`shopcount`(新增)/`totalshopcount`(总数) | EchartsOptions + CustomEcharts |
| 管理菜单 | 常量 spaceMenuList / clueMenuList / opportunityMenuList / customMenuList + 席位管理行（已购席位 = coupons 总数） | 自建 |

**交互表**

{cols: 36% auto}

| 操作 | 结果 |
|---|---|
| 商务统计数据（仅 `sellerInfo.id==='wwa0eca081a49d28e9'`） | `navigateTo shopall-list` |
| 服务商 / 商家 / 席位 格 | `navigateTo serviceshop` / `shoplist` / `seat` |
| 门店 格 | `navigateTo /subpages/shop/shop-list/index?sellerId={sellerInfo.id}`（60） |
| 版本卡 / 续费 / 查看详情 | 无效（`navigateTo url:''` 或无事件）；**无任何支付** |
| 数据指标切换 | 切 y 字段 |
| 席位管理 | `navigateTo seat` |
| 订单管理 | `navigateTo /pages/subpackage/transaction/new-list/index`（80） |
| 退款管理 | `navigateTo refund-list` |
| 账户管理 / 发票管理 / 提现管理 / 互通账号管理 | `navigateTo url:''` 无效 |

**状态**：无加载提示；`sellerInfo` 解析失败时整页依赖字段为空（见第六节）。

**原生实现要点**：InfoPage 复用；视图分支用 `wx:if="{{sellerInfo.type==='FACILITATOR'}}"`；日期格式化放 wxs；"续费""查看详情"等无目标项按统一规则弹"开发中"；是否接续费/支付属产品口径，见第七节。原行为：`dueList` 在 sellerInfo 取到前就发、时间区间上下限颠倒 → 重构后：取到 sellerInfo 后再请求，区间为 [现在, 现在+7天]。

### 2.23 席位管理 · `pages/subpackage/business-center/seat/index`

**入口/参数**：商务中心 › 席位格 / 管理 › 席位管理；无参数（`level` 默认 1）。

**线框（Tab"席位"）**

```
┌ 席位管理 ─────────────────────────────┐
│  席位 | 服务商 | 普通商户                │  ← AtTabs（条件裁剪）
├─────────────────────────────────────┤
│ 筛选类型 [阶段][来源][状态][我的][级]    │  ← 仅区域数据非空时显示
│ [正常] [未使用]                         │  ← 静态格子
├─────────────────────────────────────┤
│ [🔍 搜索                       ]        │
│ [全部类型 ▾]   [不限标签 ▾]             │
│ 现有席位 N 个                           │
│ ┌ {metadata.shopName‖未使用}  {statusName} ┐ │
│ │ code：{code}                         │ │
│ │ 门店：{metadata.shopName‖未使用}      │ │
│ │ 来源：{seller.name}                  │ │
│ │ 激活时间：{createdTime}               │ │
│ │ 到期时间：{endTime}                   │ │
│ └ 工具：下载 · 关闭加好友 ──────────────┘ │
├─────────────────────────────────────┤
│ [⊕ 新增门店]           [批量操作]        │
│ 勾选态：编辑标签 | 批量编辑门店号 | 批量设置欢迎语 | 更多 | 取消编辑 │
└─────────────────────────────────────┘
```

**区域表**

{cols: 20% 50% auto}

| 区域 | 放什么 | 组件 |
|---|---|---|
| 顶部 Tab | `['席位','服务商','普通商户']`；`seller.type=='DEFAULT'` 或非 ADMIN 时删去前两项 → 只剩一个标签"普通商户"，但内容仍是席位列表（按下标渲染） | AtTabs |
| 区域筛选卡 | 由 `shops/count` 结果决定是否显示；格子内容是静态 `statusList` 文字 | EchartsOptions + CustomGrid |
| 搜索/下拉 | Filter；门店类型 Picker（参数不进席位请求）；标签下拉（无事件） | Filter、Picker |
| 列表 | `coupons {sellerId, moldId:'-', sort:createdTime,desc, pageNum, pageSize:20}` | Table |
| 服务商 Tab | `taro-base/pages/customer/serviceshoplist` 整页组件 | — |
| 普通商户 Tab | `taro-base/pages/customer/shoplist` 整页组件 | — |

**交互表**

{cols: 36% auto}

| 操作 | 结果 |
|---|---|
| 行工具"关闭加好友" | 读 `metadata.custom.eid` 调 `wx.makePhoneCall`；无则 toast"未查询到手机信息" |
| 行工具"下载" | 无事件 |
| 新增门店 | `setBackInfo('BasicTypeForm', 门店类型)` → `navigateTo /compon/list/select-type-list/index?type=SHOP_TYPE_MANAGE` |
| 批量操作 | 进入勾选态 |
| 编辑标签 | 未勾选 toast"请勾选要批量操作的数据"；勾选后确认弹窗，确认无实际动作 |
| 批量编辑门店号 / 批量设置欢迎语 | 未勾选 toast"请选择门店"；否则 `navigateTo /subpages/shop/shop-batch/shop-batch-download/index?toolType=storeNoNew|storeNoOnlyPoster&title=门店号设置源` 并 emit `copyShopPoster`/`onlyCopyPoster {shopCodeList}`（60） |
| 更多 | 只有未勾选提示 |
| 下拉刷新 / 触底 | 刷新 / 下一页（模块级分页游标） |

**状态**：加载"加载中"；空 = Empty 40vh。

**原生实现要点**：Table 是 01 组件。原行为：裁剪 Tab 后按下标渲染，非服务商企业看到标签"普通商户"、内容却是席位 → 重构后：按 Tab key 渲染，非服务商/非 ADMIN 只显示"席位"一个 Tab（此时隐藏 Tab 条）；服务商/普通商户两 Tab 复用合并后的企业列表组件（见 2.24）。席位页的"门店类型"下拉与"新增门店"与席位无关 → 重构后：去掉，筛选改为 正常/未使用 状态。

### 2.24 服务商 · `pages/subpackage/business-center/serviceshop/index`

**入口/参数**：商务中心 › 服务商格；无参数。

**线框**

```
┌ 服务商 ───────────────────────────────┐
│ 筛选类型 [城市][战区][自定义]           │
│ [北京 12][上海 8][…]  ← CustomGrid      │
├─────────────────────────────────────┤
│ [🔍 搜索 ] [全部类型 ▾] [不限标签 ▾]     │
│ 现有服务商 N 家                         │
│ ┌ {name}                 {statusName} ┐ │
│ │ 服务商id：{id}                      │ │
│ │ 签约商户：{myFacilitator.name‖-}     │ │
│ │ 签约时间：{corpStatisticsVo.authTime}│ │
│ │ {createdTime}                       │ │
│ └ 工具：下载 · 关闭加好友 ─────────────┘ │
│ 勾选态底栏同席位页                       │
└─────────────────────────────────────┘
```

**区域表 / 交互表**

{cols: 24% auto}

| 项 | 内容 |
|---|---|
| 列表请求 | `sellers {sellerId, type:'FACILITATOR', wxMiniAppFbContactInstalled:true, append:'wx_cp_statistics', sort:'createdTime,desc', pageNum:1（写死）, pageSize:10, nameLike?, wxTagIds?}` |
| 区域格子 | `shops/count` type 0/1/2 → 点格子 `navigateTo /subpages/shop/shop-list/index?id=&level=2&type=&sellerId=`（60），并 emit `changeTreeList` |
| 门店类型下拉 | 选中后覆盖 `params.type`（会把 FACILITATOR 换成门店类型，结果异常） |
| 行点击 | 无事件 |
| 批量底栏 | 同 2.23 |

**状态**：加载/空同 2.23。触底时页码不变（`pageNum:1` 写死）→ 重复第一页。

**原生实现要点**：原设计 → 优化后：serviceshop 与 shoplist 两套近乎相同的页面合并为一个页面 `business-center/seller-list?type=FACILITATOR|DEFAULT`，文案按 type 切换。原行为：服务商列表 `pageNum` 写死 1、触底重复首页；门店类型下拉覆盖 `type` 导致查错 → 重构后：正常分页，去掉门店类型下拉（企业列表不按门店类型筛）；行工具"下载"无事件 → 去掉。

### 2.25 商户 · `pages/subpackage/business-center/shoplist/index`

**入口/参数**：商务中心 › 商家格；无参数。

**线框**：同 2.24，文案改为"现有商户 N 家""商家id：{id}"。

**区域表 / 交互表**

{cols: 24% auto}

| 项 | 内容 |
|---|---|
| 列表请求 | 同 2.24，`type:'DEFAULT'`，`pageNum` 正常递增 |
| 其余 | 同 2.24 |

**状态**：同 2.24（分页正常）。**原生实现要点**：同 2.24。

### 2.26 退款管理 · `pages/subpackage/business-center/refund-list/index`

**入口/参数**：商务中心 › 管理 › 退款管理；无参数。

**线框**

```
┌ 退款管理 ─────────────────────────────┐
│ [🔍 搜索 ] [全部类型 ▾] [不限标签 ▾]     │
│ 现有退款 N 个                           │
│ ┌ {title}            审核中/同意退款/拒绝退款 ┐ │
│ │ 退款申请：{title}                    │ │
│ │ 买家名称：{creator.nickName‖-}        │ │
│ │ 申请时间：{modifiedTime}              │ │
│ └ {modifiedTime}                      ┘ │
│ 勾选态底栏同席位页                       │
└─────────────────────────────────────┘
```

**交互表**

{cols: 36% auto}

| 操作 | 结果 |
|---|---|
| 进入/刷新 | `contents {type:'REFUND_REQUEST', pageNum, pageSize:20, current:1, nameLike?}` |
| 门店类型下拉 | 覆盖 `params.type` → 不再是退款类型（拷贝遗留缺陷） |
| 点行 | `navigateTo /pages/subpackage/business-center/refund-detail/index?id=` —— **页面未注册，跳转失败** |
| 同意/拒绝 | 列表无此操作 |

**状态**：加载/空同 2.23。**原生实现要点**：状态映射放 wxs；无金额展示。原行为：门店类型下拉覆盖 type、批量底栏为门店操作、点行跳未注册页 → 重构后：去掉门店类型下拉与批量底栏，筛选改为状态（审核中/同意/拒绝），点行弹"开发中"；退款详情与审批是否要做见第七节。

### 2.27 企业列表 · `pages/subpackage/business-center/shopall-list/index`

**入口/参数**：商务中心 › 商务统计数据（仅平台企业）；无参数。

**线框**

```
┌ 企业列表 ─────────────────────────────┐
│  服务商 | 普通商户 | 全部门店             │
├─────────────────────────────────────┤
│ [🔍 搜索       ] [排序 ▾]               │
│ ┌ {name}                              ┐ │
│ │ 伙伴数：{facilitatorSellerCount} 客户数：{defaultSellerCount} │ │
│ │ 添加时间：{createdTime}               │ │
│ └─────────────────────────────────────┘ │
│ （普通商户行：昨日新增 / 7日新增 / 现有门店 / 客户总数 / 添加时间） │
└─────────────────────────────────────┘
```

**区域表 / 交互表**

{cols: 24% auto}

| 项 | 内容 |
|---|---|
| Tab 裁剪 | `seller.type=='DEFAULT'` 或非 ADMIN → 只剩"全部门店" |
| 服务商/普通商户 | SellerList：`sellers {type, facilitatorId:当前企业（平台企业删除此条件）, append:wx_cp_statistics, nameLike, sort, pageNum, pageSize}`；排序项：添加时间、客户数、伙伴数、门店数、客户总数、昨日新增、7日新增 |
| 全部门店 | UserList（taro-base） |
| 点行 | `navigateTo shop-seatlist?id={sellerId}&role=FACILITATOR` |
| 下拉/触底 | 刷新 / 翻页 |

**状态**：加载"加载中"。**原生实现要点**：SellerList/UserList 作为 01 组件重构；本页只是 Tab 容器。

### 2.28 店铺列表 · `pages/subpackage/business-center/shop-seatlist/index`

**入口/参数**：企业列表点企业；`id` = 目标企业 sellerId，`role`（未用）。

**线框**

```
┌ 店铺列表（下拉刷新）──────────────────┐
│ 筛选类型 [城市][战区][自定义] + 格子      │
│ [🔍 搜索 ] [全部类型 ▾] [不限标签 ▾]     │
│ 现有门店 N 家                           │
│ ┌ {name} {门店类型}        正常/已到期   ┐ │
│ │ [标签][标签]                          │ │
│ │ 激活时间：{cert.beginTime}            │ │
│ │ 到期时间：{cert.endTime}              │ │
│ │ 所属企业：{seller.name}               │ │
│ └─────────────────────────────────────┘ │
└─────────────────────────────────────┘
```

**交互表**

{cols: 36% auto}

| 操作 | 结果 |
|---|---|
| 进入/刷新 | `shops {sellerId:id, pageNum, pageSize:10, nameLike?, type?, wxTagIds?}`；另发 `cc/device`（不展示） |
| 点行 | `navigateTo /subpages/shop/shop-detail/index?id={shopId}&fixSellerId={seller.id}`（60），标题设为门店名 |
| 有效期标签 | `cert.beginTime===''` 或无 `endTime` → 正常；`endTime` 晚于现在 → 正常；否则 已到期（字符串比较） |

**状态**：加载/空同 2.23。**原生实现要点**：标签只显示带 `metadata.code` 的。原行为：有效期用格式化字符串比较、另发不展示的 `cc/device` 请求、门店类型下拉/批量底栏 → 重构后：时间戳比较，不发 device 请求，筛选保留搜索与门店类型（店铺列表本身是门店，可保留），去掉批量底栏。

### 2.29 团队成员 · `subpages/team/team-staff-list/index`

**入口/参数**：上下游详情（20）成员区"－"；`shopId`（实际传的是上下游 id），`deleteStaff=true`。

**线框**

```
┌ 团队成员 ─────────────────────────────┐
│ (✓)[头像] 张三                          │
│ ( )[头像] 李四                          │
│ ( )[头像] 王五                          │
├─────────────────────────────────────┤
│              [确认移除]                 │  ← deleteStaff=true
└─────────────────────────────────────┘
```

**区域表**

{cols: 20% 50% auto}

| 区域 | 放什么 | 组件 |
|---|---|---|
| 成员 | `shop.wxStaffs` + `shop.wxEmployees`（`GET shops/{shopId}`）；名字用企微 open-data | contactPlugin |
| 勾选圈 | 选中底色 #13c2c2 | 自建 |

**交互表**

{cols: 36% auto}

| 操作 | 结果 |
|---|---|
| 点成员 | 切换勾选 |
| 确认移除 | `PUT shops/{shopId} {id,name,wxStaffs,wxEmployees}`（剔除勾选）→ toast"操作成功"→ 1 秒后返回 |

**状态**：onShow 拉取；空态条件 `length<0` 永不成立，无空态；无加载提示。

**原生实现要点**：企微 open-data 用 `<ww-open-data type="userName" openid="">`（插件 `contactPlugin`）；原行为：空态条件 `length<0` 永不成立 → 重构后：无成员显示 Empty。从上下游进入时传的是上下游 id 却查 `shops/{id}`，应查哪个成员接口见第七节。

### 2.30 邀请成员 · `subpages/team/team-invite-member/index`

**入口/参数**：上下游首页 › 商家工具 › 邀请成员（20）；新版入口无参数。自定义导航。

**线框**

```
┌ <            邀请成员                   ┐
├─────────────────────────────────────┤
│ [ic] 选择团队                       > │
│      邀请成员进入团队                    │
│ [头像]张三 [头像]李四 … [+]              │
├─────────────────────────────────────┤
│                 [邀请]                  │
└─────────────────────────────────────┘
```

**交互表**

{cols: 36% auto}

| 操作 | 结果 |
|---|---|
| 选择团队 | 无事件 |
| + | `wx.qy.selectEnterpriseContact({mode:'multi', type:['user']})`，首个 → `wxStaffs`，其余 → `wxEmployees` |
| 邀请 | 无 `id`：查 `coupons?code=undefined` → 激活卡券 → `POST shops`（从门店新建页拷来，`location` 为空时会抛错）→ toast"操作成功"→ 返回 2 层 |

**状态**：无加载提示。

**原生实现要点**：原行为：提交会激活卡券并新建门店，属拷贝遗留的错误写操作 → 重构后：不发这两个请求；"邀请"在业主定下邀请接口前弹"开发中"（见第七节）；"选择团队"同。

## 三 · 关键状态与流程

{cols: 24% auto}

| 状态/流程 | 说明 |
|---|---|
| **InfoPage 页签** | `current` 0/1；页签 0 若 `showHeader` 则显示头 + 主功能按钮 + children[0]；页签 1 无头直接 children[1] |
| **列表分页** | 各列表用模块级 `pageConfig {pageNum,isRequest,isComplete}`；`refresh` 置 1 再拉；`total <= list.length` 视为完成 |
| **标签组编辑** | 本地表单 → 提交时与原始 tagList 比对：删除 / 改名 / 新增三路 |
| **标签选择 eventChannel** | 发起方 `success` 里 emit `openTagSelectList`；选择页 `onShow` 监听；完成时 emit `finishTagSelectList` 并返回 |
| **商务中心视图** | `sellerInfo.type` → 服务商 / 企业版；`sellerInfo.id` → 平台企业特权 |

### 3.1 重构决定汇总（原设计/原行为 → 重构后）

{cols: 26% 34% auto}

| 范围 | 原设计 / 原行为 | 重构后 |
|---|---|---|
| 无目标菜单项（全模块） | `navigateTo url:''` 静默失败、或无事件、或各种文案弹窗 | 统一弹"此功能正在开发中，尽请期待"；明确指向 PC/企微后台的保留原文案 |
| 无展示的后台请求 | 多页进页即发任务计数、footprints、license、统计等 | 不发 |
| 页面合并 | serviceshop / shoplist 两套企业列表；tag-list / tag-group-list 两套标签组列表；两套标签选择页 | 企业列表一页 `?type=`；标签组列表一页（`tag-list?type=` 指定则隐藏类型 Tab）；标签选择一页 |
| 列表页筛选 | 拷来的"门店类型""不限标签"下拉、门店批量底栏出现在席位/服务商/退款页 | 去掉；每页只保留与对象相关的筛选（席位/退款按状态） |
| 分页 | 模块级变量、写死页码、`isRequest` 不复位 | 页面实例分页游标，触底到 `total` 停止 |
| InfoPage | 依赖 `children[n]`，单子节点不渲染 | 具名 slot `tab0`/`tab1` |
| 提交类操作 | 子请求未 await 即提示成功 | 全部完成后提示，失败留在本页 |
| 拷贝遗留写操作 | role-list 写内容分组；邀请成员激活卡券并建门店 | 不发，弹"开发中" |
| 占位数字 | 写死或取错接口 | 标"原为占位"，未定接口前隐藏 |
| tag-rule 切换线索类型 | 误写 `tabList`，已选标签不清空 | 切换后清空 `tagList` |
| shop-seatlist 有效期 | 格式化字符串比较 | 时间戳比较 |

## 四 · 公共与领域

{cols: 26% auto}

| 公共（归 01） | 领域（本模块） |
|---|---|
| InfoPage、Filter、Table、CustomGrid、EchartsOptions/CustomEcharts、Empty、DocHeader、AtCardX、SubmitButton、SellerList/UserList、标签选择器、contactPlugin | 15/13 种标签类型清单与图标、标签组编辑表单、标签规则线索类型、席位/退款/服务商行模板、企业类型分视图、企业管理与安全中心菜单常量 |

## 五 · 原型与代码的对应

{cols: 26% 40% auto}

| 原型元素 | 源文件 | 现状 |
|---|---|---|
| 企业管理六组菜单 | `subpages/management/index.tsx` `listData` | 静态，部分弹窗 |
| 设置管理架构部门 | `manage-rule/index.tsx` `manageList` | 写死 |
| 安全中心账号数字 | `safety-center/index.tsx` `getData` | 取任务接口，"200"写死 |
| 安全中心管理菜单 | `safety-center/index.tsx` `menuList` | 3/8 可跳 |
| 系统角色 | `safety-center/role-list/index.tsx` | 写死 |
| 权限开关 | `safety-center/author-manage/index.tsx` | 本地 state |
| 标签类型 | `tag/index.tsx` `tagTypeList`；`tag-list` 内另一份 13 项 | 常量 |
| 标签组编辑 | `tag/tag-group-edit/index.tsx` | 真实读写 |
| 标签覆盖数 | `tag/tag-info/index.tsx` | 写死 |
| 标签规则 | `tag/tag-rule/index.tsx` | 真实读写 |
| 商务概览 | `business-center/index.tsx` | 真实读，续费等无效 |
| 席位行 | `business-center/seat/index.tsx` `getNode` | 真实读 |
| 退款行 | `business-center/refund-list/index.tsx` `getNode` | 真实读，详情死链 |
| 团队成员移除 | `subpages/team/team-staff-list/index.tsx` | 真实写（ID 错配） |

## 六 · 与实际运行的差距

**本节为源码推断的疑点，尚无运行截图；每条需在企业微信真机核对。**

{cols: 6% 40% auto}

| # | 疑点 | 依据 |
|---|---|---|
| 1 | 标签详情内容区可能整块不渲染 | InfoPage 取 `children[current]`；tag-info 只传一个子节点（非数组），`children[0]` 为 undefined |
| 2 | 商务中心可能整页无数据 | `sellerInfo` 存储（`wxLogin` 写入的 `seller.metadata`）缺失时回落 `sellers/{id}/current` 返回 seller 本体，`JSON.parse(seller.initApp)` 解析 undefined 抛错；`metadata.initApp` 不存在时同样抛错 |
| 3 | 席位页非服务商时 Tab 只显示"普通商户"却展示席位列表 | `splice(0,2)` 后按下标 0 渲染席位 |
| 4 | 企业版"互通账号7天过期数"可能恒为 0 或 undefined | `qwExpireGte`=今天 > `qwExpireLte`=7天前；且 `id: sellerInfo?.id` 在挂载时尚未取到 |
| 5 | 服务商列表触底重复第一页 | `pageNum:1` 写死 |
| 6 | 团队成员页从上下游进入时可能报错 | 用上下游 id 调 `shops/{id}` |
| 7 | 管理页"团队"不存在，但上下游页导航标题是"团队" | `subpages/stream/index` 标题 |

## 七 · 待确认与规划

{cols: 6% auto}

| # | 事项 |
|---|---|
| 1 | [[待确认: 第六节疑点的真机截图回填（只影响"原行为"记录，不影响重构后行为）]] |
| 2 | [[待确认: 占位指标接哪个接口——安全中心账号数/活跃/授权/异常、标签覆盖数与使用次数、标签数据曲线、商务中心账户余额；未定前隐藏]] |
| 3 | [[待确认: 上下游"邀请成员""移除成员"应写哪个对象（上下游 actors 还是门店成员），对应接口]] |
| 4 | [[待确认: 退款是否需要详情页与同意/拒绝操作；续费、互通账号管理、发票、提现是否要接支付或外链]] |
| 5 | [[规划: tag-select-list 与 01 的 compon/tag/tag-select-list 合并为一个原生页面，本路由保留为别名]] |
