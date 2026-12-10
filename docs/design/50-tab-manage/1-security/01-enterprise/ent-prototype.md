---
title: 企业管理 原型
subtitle: 企业管理首页 · 设置管理架构 · 设置管理员与职位成员 · 通讯录同步 · 安全管理 · 飞冰应用管理 · 使用手册 · 分包 subpages/management 8 页 · 6 组高保真原型
audience: internal
state: 草案
updated: 2026-12-10
sources: [miniprogram/subpages/management/index.js, miniprogram/subpages/management/index.wxml, miniprogram/subpages/management/menu.js, miniprogram/subpages/management/manage-rule/**, miniprogram/subpages/management/manage-role/**, miniprogram/subpages/management/role-staff/**, miniprogram/subpages/management/addressbook/**, miniprogram/subpages/management/safty-list/**, miniprogram/subpages/management/manageapp/**, miniprogram/subpages/management/usenode/**, miniprogram/services/ent.js, miniprogram/components/menu-group/**, docs/design/_mockups/01-enterprise/index.html, src/subpages/management/index.tsx, src/subpages/management/manage-rule/index.tsx, src/subpages/management/manage-role/index.tsx, src/subpages/management/addressbook/index.tsx, src/subpages/management/safty-list/index.tsx, src/subpages/management/manageapp/index.tsx, src/subpages/management/usenode/index.tsx, src/pages/subpackage/roles/roles-list/index.tsx, docs/design/_legacy/40-enterprise/ent-prototype.md]
---

> **一分钟读懂**
> **① 入口** —— 管理 Tab ›「管理和安全」› 企业管理（仅管理员；各页 `onLoad` 再用 `guardAdmin` 校验一次）。
> **② 主屏** —— 主色导航栏；版本卡显示当前企业名、版本与到期日，点进商务中心；`menu-group` 列出组织管理、企业微信接口付费、企业设置、企业安全、专属服务、应用管理与末尾两行。
> **③ 关键状态** —— 无地址项弹统一提示 `showModal`（标题「提示」+ 说明 +「知道了」）；版本卡加载骨架 / 失败重试；设置管理架构空与失败状态；职位成员空状态。
> **④ 与原版的差别** —— 版本卡、部门、职位人数改取真实数据；设置管理员并入职位写入（A4）；无事件行、空地址跳转改为统一提示。见第八节。
> **⑤ 现状** —— 高保真原型，照原生实现 `miniprogram/subpages/management/` 还原，示意数据，不是运行截图。原型文件：`docs/design/_mockups/01-enterprise/index.html`。结构见 [企业管理 架构](ent-architecture.md)。

## 一 · 入口与位置

**企业管理是「管理和安全」分组的第一个入口，只对管理员渲染；本节点没有其它入口。**

{cols: 30% 36% auto}

| 入口 | 落点 | 条件 |
|---|---|---|
| 管理 Tab ›「管理和安全」› 企业管理 | `/subpages/management/index` | 宫格按 `position === 'ADMIN'` 过滤；页面内 `guardAdmin` 再校验 |

## 二 · 主屏 · 企业管理

**一页菜单：版本卡取真实企业信息；菜单常量 `menu.js` 交给 `menu-group` 渲染，有 `url` 的进子页，有 `modal` 的弹统一提示。**

![fig:ui-ent-01]

{cols: 18% 46% auto}

| 区域 | 放什么 | 数据 |
|---|---|---|
| **导航栏** | 「企业管理」，背景 `#13c2c2`，黑字；支持下拉刷新 | `index.json` |
| **版本卡** | 图标 + 企业名 + 灰字「{版本}：{到期日}」+ 右箭头，整卡点进商务中心 | `getSellerInfo`：`type`（VIP服务商 / 供应商版 / 个人版，缺省企业版）、`metadata.verified_end_time` |
| **组织管理** | 设置管理架构 · 设置管理员 · 成员使用分析 · 通讯录同步 | 常量 `menu.js` |
| **企业微信接口付费** | 开通企微互通账户 | 常量 |
| **企业设置** | 企业信息 · 消息管理 · 开放平台密钥Secret · 企业权益 · 一周小结 | 常量 |
| **企业安全** | 安全管理 | 常量 |
| **专属服务** | 我的客服 · 专属服务 · 使用手册（三项没有图标） | 常量 |
| **应用管理** | 飞冰应用管理（无图标） | 常量 |
| **末尾一组** | 登录web管理后台 · 打开服务商助手 | 常量 |

每行 图标 + 标题 + 右箭头，整行可点，行尾不标去向。

{cols: 34% auto}

| 操作 | 结果 |
|---|---|
| 点版本卡 | `/pages/subpackage/business-center/index` |
| 设置管理架构 / 设置管理员 / 通讯录同步 / 安全管理 / 使用手册 / 飞冰应用管理 | `go` 进对应子页 |
| 成员使用分析、我的客服、专属服务、打开服务商助手 | 提示「此功能正在开发中，敬请期待」 |
| 开通企微互通账户 | 提示「请前往PC端开通互通账户」 |
| 企业设置五项 | 提示「请前往企业微信管理后台进行配置」 |
| 登录web管理后台 | 提示「请前往PC端进入后台」 |
| 下拉刷新 | 强制重取企业信息 |

## 三 · 关键状态

{cols: 30% auto}

| 状态 | 表现 |
|---|---|
| 加载 | 菜单是常量立即显示；版本卡企业名与日期两条骨架 |
| 企业信息失败 | 版本卡「企业信息加载失败」+ 主色「重试」 |
| 无地址项 | `wx.showModal({title:'提示', content, showCancel:false, confirmText:'知道了'})` |
| 无权限 | 非管理员看不到入口；直达时 `guardAdmin` 弹「仅管理员可使用该功能」，确定后返回（无上一页则回 Tab 壳） |

## 四 · 设置管理架构 · `subpages/management/manage-rule/index`

![fig:ui-ent-02]

{cols: 30% auto}

| 项 | 说明 |
|---|---|
| 导航栏 | 白底「设置管理架构」（全局默认样式），支持下拉刷新 |
| 部门行 | 企业微信同步的部门（`departments/page`，`metadataKey=wx_dept_parentid`，一级 `pid=1`）；计划分组图标 + `ww-open-data` 部门名 + 右箭头，整行点击同页下钻 |
| 面包屑 | 下钻后顶部横滑「全部 / 当前部门」，点上级回退 |
| 本部门成员 | 下钻后先列「本部门成员 N 人」（`staffs?departmentId=`，20 条 / 页，触底续拉），再列「下级部门」；都没有时「该部门下没有子部门和成员」 |
| 底部三按钮 | 「添加成员」「添加子部门」「更多管理」，点按提示「组织架构从企业微信同步，{按钮}请前往企业微信管理后台操作」 |
| 状态 | 加载四行骨架；失败 `empty type=error` 可重试；一级无部门「暂无部门 · 请先在企业微信管理后台同步通讯录」；下拉刷新每次都停止 |

入口可带 `?pid=&id=` 直接落到某部门。

## 五 · 设置管理员 · `subpages/management/manage-role/index`

![fig:ui-ent-03]

{cols: 30% auto}

| 项 | 说明 |
|---|---|
| 导航栏 | 「设置管理员」，`#13c2c2` 黑字，支持下拉刷新 |
| 职位卡 | 管理员 / 区域经理 / 店长各一张：上排前 9 位成员头像 + `ww-open-data` 姓名 + 虚线「+」；下排「配置{职位}  N人 ›」；人数失败显示「—」 |
| 点卡 | `navigateTo` `/subpages/management/role-staff/index?position=ADMIN｜AREA_MANAGER｜MANAGER`，成员页 `eventChannel` 回传 `changed` 后重拉 |
| 更多管理权限设置 | 进 `/pages/subpackage/safety-center/role-list/index`（安全中心 › 角色列表） |
| 页尾说明 | 「未设置职位的员工默认为店员，只看到首页、客户、数据和自己的任务。」 |
| 请求 | `staffs?position=&status=ON` 每职位一次，不再发原页的任务 / 计划 / footprints 请求 |

职位成员页 `role-staff` 是 A4 新增页（迁自老版 `roles-list`），见下图。

![fig:ui-ent-06]

{cols: 30% auto}

| 项 | 说明 |
|---|---|
| 导航栏 | 标题为职位名（管理员 / 区域经理 / 店长），`#13c2c2` 黑字 |
| 列表 | 顶部说明「左滑可移除，移除后职位改为店员」；职位图标 + `ww-open-data` 姓名，当前用户带「我」；每页 20，触底续拉，到底「共 N 人」 |
| 添加 | 底栏 `bottom-bar`「添加{职位}」→ 企业微信通讯录多选 `wx.qy.selectEnterpriseContact` → `PUT staffs/wx {userid[], position}` → toast「操作成功」并刷新；选中自己时剔除并提示「不能修改自己的职位」；企业微信外提示「请在企业微信中使用」 |
| 移除 | `swipe-action` 左滑「移除」→ 确认「移除{职位}？」（管理员另说明看不到管理和安全等入口）→ `PUT staffs/{id}` 职位改 `WAITER` 店员 → toast「已移除」 |
| 保护 | 不能移除自己（「不能移除自己」）；管理员只剩一人时提示「至少保留一名管理员」 |
| 空状态 | 「还没有{职位}」+「添加{职位}」 |

## 六 · 通讯录同步与安全管理

![fig:ui-ent-04]

{cols: 30% auto}

| 页面 | 说明 |
|---|---|
| 通讯录同步 `addressbook` | 导航标题「通讯录同步」（`#13c2c2`）；顶卡虚线「+」方块 +「通讯录同步」，下行「员工与部门从企业微信自动同步」；两组通栏行：同步方式、权限；接收事件服务器URL、企业可信IP。顶卡与任一行点按提示「请前往企业微信管理后台进行配置」。不发请求 |
| 安全管理 `safty-list` | 导航标题「安全管理」（`#13c2c2`）；七组分组标题 + 白卡行（无图标）：账号（成员加入、登录管理）· 通讯（外部沟通管理）· 信息防泄露（文件防泄露、通讯录信息防泄露、水印设置、截屏/录屏管理、分享到外部管理）· 设备与网络（设备管理、IP访问限制）· 预警（文件敏感行为预警）· 自主加密（企业自主加密）· 数据资产（数据资产交换）。任一项提示「请前往企业微信管理后台进行配置」。不发请求 |

## 七 · 飞冰应用管理与使用手册

![fig:ui-ent-05]

{cols: 30% auto}

| 页面 | 说明 |
|---|---|
| 飞冰应用管理 `manageapp` | 导航标题「飞冰应用管理」（`#13c2c2`）；`menu-group` 一组四行：飞冰互联、飞冰星图、飞冰接龙、飞冰小店（图标 + 名称 + 箭头）；点击提示「请前往企业微信管理后台配置小程序」。不发请求 |
| 使用手册 `usenode` | 导航标题「使用手册」（`#13c2c2`）；`menu-group variant=cards` 三张卡：飞冰帮助中心 / 飞冰常见问题、企业微信常见问题讲解 / 企业微信常见问题、飞冰SCRM常见问题讲解 / 常见问题在线解答，均为二维码图标；点击提示「此功能正在开发中，敬请期待」（A23） |

## 八 · 重构调整

{cols: 42% auto}

| 原行为 | 重构后行为 |
|---|---|
| 版本卡写死「飞冰商务中心 · 企业版：2025.09.01」，无事件 | 取当前企业名、版本（按 `type`）与到期日（秒级时间戳按秒换算），点进商务中心；加载骨架、失败可重试 |
| 每行只有右箭头，看不出点了是进子页还是弹提示 | 保持同老版，行尾不加去向标注（只统一提示文案） |
| 提示弹窗只有标题，文案「尽请期待」 | 统一 `wx.showModal({title:'提示', content, showCancel:false, confirmText:'知道了'})`，改为「敬请期待」 |
| 末尾两行只有文字可点，图标与箭头点了无反应 | 整行可点 |
| 页面自身不校验职位 | 各页 `onLoad` 调 `guardAdmin`，非管理员提示「仅管理员可使用该功能」后返回 |
| 主屏无下拉刷新 | 下拉强制重取企业信息 |
| 设置管理架构写死四个部门（含两个「运营部」），`departments/page`（参数拼成 `sataus`）结果只打印；三个底部按钮无事件 | 用接口返回的部门逐级渲染（一级 `pid=1`，同页下钻，面包屑回上级，下钻后列出本部门成员）；三个底部按钮保留，点按说明「组织架构从企业微信同步…请前往企业微信管理后台操作」；加载骨架，空状态「暂无部门 · 请先在企业微信管理后台同步通讯录」 |
| 设置管理架构页留有从任务 / 计划分组页拷来的「绑定成员」「关联任务 / 计划」、编辑分组弹窗与动作面板（本入口不会出现） | 删除 |
| 设置管理员是静态「配置超级管理员 0人」，新版没有写职位的入口 | 三种职位卡（前 9 位成员 + 真实人数）+ 职位成员页，添加 / 移除即写 `staffs`（A4，见 `ui-ent-06`） |
| 老版 `roles-list` 添加成员 | 职位成员页用企业微信通讯录多选（`selectEnterpriseContact`），不能改自己的职位 |
| 删除管理员时不校验（老版 `roles-list`），能把自己或最后一名管理员移除 | 不能移除自己，至少保留一名管理员 |
| 「更多管理权限设置」无事件 | 进入安全中心 › 角色列表 `role-list` |
| 通讯录同步导航标题「通信录」，顶卡文字是拷来的「配置超级管理员」；行无事件 | 标题「通讯录同步」，顶卡说明「员工与部门从企业微信自动同步」；顶卡与四项点击提示「请前往企业微信管理后台进行配置」 |
| 安全管理行无事件（「成员加入 / 登录管理」带地址却未绑定）；文案「通信录信息防泄露」 | 任一项提示「请前往企业微信管理后台进行配置」；改为「通讯录信息防泄露」 |
| 使用手册 `navigateTo url:''` 静默失败 | 地址确定前弹「此功能正在开发中，敬请期待」（A23） |
| 飞冰应用管理导航标题是「安全管理」 | 改为「飞冰应用管理」；应用行不加说明，同老版 |
| 设置管理员 / 通讯录 / 安全管理 / 应用管理进页发任务计数、footprints、标签等不展示的请求，并弹「加载中」 | 不发 |
| 设置管理架构下拉刷新无 `pid` 时不停止 | 每次都 `stopPullDownRefresh` |
| 子页导航栏 `#15c2c0`，与主色 `#13c2c2` 不一致，部分页白底 | 主屏与其余子页统一 `#13c2c2` 黑字；设置管理架构仍为全局默认白底（见末节待确认） |

## 九 · 与实际运行的差距

尚未与企业微信中实际运行逐屏核对；本组图按原生源码还原，图标为 CDN 图片，图中用套件图标近似。部门、职位人数与职位写入需联调时用测试企业核对 `departments/page` 与 `staffs` 的返回字段。

## 十 · 待确认与规划

{cols: 8% auto}

| # | 事项 |
|---|---|
| A4 | [[待确认: 新版是否提供「设置员工职位」。当前做法：提供，并入「设置管理员」+ 职位成员页（本页第五节）]] |
| A22 | [[待确认: 设置管理架构改为读取企业微信同步的部门（只读、可下钻）。当前做法：只读浏览，增删在企业微信后台]] |
| C13 | [[待确认: 移除管理员的保护规则（不能移除自己、至少保留一名）。当前做法：两条都加]] |
| A23 | [[待确认: 使用手册三项的内容地址（web-view 外链需配业务域名）。当前做法：地址确定前弹「开发中」]] |
| — | [[待确认: 子页导航栏颜色。当前主屏与多数子页为主色 `#13c2c2` 黑字，设置管理架构为白底；建议统一一种]] |
| — | [[规划: 自定义职位（`staffPosition` / `appletCustom`）在新版管理菜单不生效（C2），设置管理员只管三种内置职位]] |
