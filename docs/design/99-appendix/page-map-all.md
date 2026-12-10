---
title: 全量页面表（原项目 455 页）
subtitle: Taro 版 app.config 注册的全部页面 · 每页归到页面树的一个节点 · 依据各节点架构「原页面去向」与总览页面树
audience: internal
state: 草案
updated: 2026-12-09
sources: [src/app.config.ts, docs/design/99-appendix/page-lists/pagemap.js, docs/design/99-appendix/page-lists/reach.js, docs/design/00-app/page-map.md, docs/design/*/*-architecture.md, docs/design/50-tab-manage/**/*-architecture.md]
---

> **一分钟读懂**
> **① 这页答什么** —— Taro 版注册的 455 个页面，每一页在新页面树里归哪个节点、重构还是不重构。
> **② 列** —— 路由 · 标题（原 `navigationBarTitleText`）· **页面树节点** · 新版可达（脚本静态可达，过度近似）· 距入口跳数。
> **③ 节点列怎么读** —— 只写节点名（如「管理 › 门店号」）= 该节点重构或合并承接此页，具体新路由见节点架构「原页面去向」；「节点 · 不重构」= 节点文档明确不做（老版本、入口已注释或不可达）；「节点 · 待定 / 规划 / 暂不做（编号）」= 去留看 [待确认汇总](decisions.md) 对应条目；只写「不重构」= 不属任何节点、[页面地图](../00-app/page-map.md) 第三节判定不重构；「不重构（不可达）」= 没有任何入口跳入、也无节点提及。
> **④ 归属规则** —— 每页只归一个节点（第一入口所在节点）；被合并进其它节点通用页的（如分组页、挑选页）记在承接节点。

## 一 · 按节点统计

{cols: 26% 16% 20% 14% auto}

| 节点 | 重构 / 合并 | 待定 / 规划 / 暂不做 | 不重构 | 合计 |
|---|---|---|---|---|
| 应用壳 | 7 | 4 | 14 | 25 |
| 首页 Tab | 2 |  |  | 2 |
| 互联 Tab | 13 |  | 6 | 19 |
| 客户 Tab | 8 |  | 2 | 10 |
| 管理 › 企业管理 | 9 |  | 23 | 32 |
| 管理 › 安全中心 | 6 |  |  | 6 |
| 管理 › 标签中心 | 6 | 1 | 4 | 11 |
| 管理 › 商务中心 | 7 |  | 1 | 8 |
| 管理 › 上下游 | 14 |  | 8 | 22 |
| 管理 › 任务 | 25 |  | 34 | 59 |
| 管理 › 铺位 | 7 | 2 | 1 | 10 |
| 管理 › 门店 | 24 |  | 16 | 40 |
| 管理 › 门店号 | 16 |  | 6 | 22 |
| 管理 › 设备 | 12 |  | 2 | 14 |
| 管理 › 商品 | 18 |  | 4 | 22 |
| 管理 › 交易 | 4 | 2 | 2 | 8 |
| 管理 › 客户 | 15 |  | 7 | 22 |
| 管理 › 素材 | 32 |  | 16 | 48 |
| 管理 › 卡券 | 9 | 1 | 3 | 13 |
| 管理 › 接龙 | 8 |  | 6 | 14 |
| 公共选择页与组件 | 11 |  | 2 | 13 |
| 无节点 · 不重构 | | | 35 | 35 |
| **合计** | **253** | **10** | **192** | **455** |

## 二 · 逐页清单

{cols: 40% 16% 22% 8% auto}

| 路由 | 标题 | 页面树节点 | 新版可达 | 距入口跳数 |
|---|---|---|---|---|
| `main/index/index` | 飞冰互联 | 应用壳 | 否 |  |
| `main/two/index` | 首页 | 应用壳 · 不重构 | 否 |  |
| `pages/page-tabBar/index` |  | 应用壳 | 否 |  |
| `pages/index/guide/index` | 服务指引 | 首页 Tab | 是 | 1 |
| `pages/index/me/index` | 我 | 首页 Tab | 是 | 1 |
| `pages/me/index` | 我的 | 应用壳 · 不重构 | 是 | 2 |
| `subpages/ip/index` | 门店号 | 管理 › 门店号 | 是 | 0 |
| `subpages/ip/ip-all-list/index` | 门店号列表 | 管理 › 门店号 | 是 | 1 |
| `subpages/ip/ip-detail/index` | 门店号详情 | 管理 › 门店号 | 是 | 2 |
| `subpages/ip/ip-edit/index` | 创建门店号 | 管理 › 门店号 | 是 | 1 |
| `subpages/ip/ip-event-list/index` | 设备详情 | 管理 › 门店号 · 不重构 | 是 | 1 |
| `subpages/ip/ip-group-list/index` | 门店号分组管理 | 管理 › 门店号 | 是 | 1 |
| `subpages/ip/ip-group-select-list/index` | 门店号列表 | 管理 › 门店号 | 是 | 2 |
| `subpages/ip/ip-history/index` | 历史记录 | 管理 › 门店号 · 不重构 | 否 |  |
| `subpages/ip/ip-info/index` | 门店详情 | 管理 › 门店号 · 不重构 | 是 | 2 |
| `subpages/ip/ip-module-edit/index` | 配置门店号页面 | 管理 › 门店号 · 不重构 | 否 |  |
| `subpages/ip/ip-template-design/index` | 配置门店号页面 | 管理 › 门店号 | 是 | 1 |
| `subpages/ip/ip-template-edit/index` | 模板编辑 | 管理 › 门店号 | 是 | 2 |
| `subpages/ip/ip-template-list/index` | 门店号模板列表 | 管理 › 门店号 | 是 | 1 |
| `subpages/ip/ip-template-preview/index` | 门店号模板预览 | 管理 › 门店号 | 是 | 1 |
| `subpages/ip/ip-tableStickers-list/index` | 桌贴模板列表 | 管理 › 门店号 | 是 | 1 |
| `subpages/ip/ip-tableStickers-preview/index` | 门店号模板预览 | 管理 › 门店号 | 是 | 2 |
| `subpages/ip/ip-tableStickers-edit/index` | 模板编辑 | 管理 › 门店号 | 是 | 2 |
| `subpages/ip/ip-select-list/index` | 选择列表 | 管理 › 门店号 | 是 | 2 |
| `subpages/ip/ip-poster-list/index` | 海报模板列表 | 管理 › 门店号 | 是 | 2 |
| `subpages/ip/ip-tableTemplate-list/index` | 桌台模板列表 | 管理 › 门店号 · 不重构 | 是 | 1 |
| `subpages/ip/ip-template-group-list/index` | 分组列表 | 管理 › 门店号 | 是 | 3 |
| `subpages/ip/ip-tableTemplate-edit/index` | 模板编辑 | 管理 › 门店号 · 不重构 | 是 | 2 |
| `subpages/search-city/index` | SOP | 管理 › 门店 | 是 | 3 |
| `pages/subpackage/attachment/attachment-edit/index` | 添加附件 | 应用壳 | 是 | 1 |
| `pages/subpackage/order/order-list/index` | 订单中心 | 管理 › 交易 | 是 | 2 |
| `pages/subpackage/coupon/coupon-list/index` | 兑换券中心 | 管理 › 卡券 | 是 | 2 |
| `pages/subpackage/market/market-list/index` | 应用商城 | 应用壳 · 待定（A1） | 是 | 1 |
| `pages/subpackage/market/market-pay/index` | 购买 | 应用壳 · 待定（A1） | 是 | 3 |
| `pages/subpackage/activity/question-reward/index` | 答题奖励 | 不重构 | 否 |  |
| `pages/subpackage/account/expire-list/index` | 到期列表 | 不重构 | 否 |  |
| `pages/subpackage/groupchat/fission-list/index` | 编辑模板 | 管理 › 客户 · 不重构 | 否 |  |
| `pages/subpackage/groupchat/groupchat-list/index` | 团队内部群 | 管理 › 客户 | 是 | 2 |
| `pages/subpackage/groupchat/groupchat-detail/index` | 群画像 | 管理 › 客户 | 是 | 1 |
| `pages/subpackage/groupchat/groupchat-edit/index` | 新建内部群 | 管理 › 客户 · 不重构 | 否 |  |
| `pages/subpackage/groupchat/groupchat-template-list/index` | 客户群模板 | 管理 › 客户 | 是 | 1 |
| `pages/subpackage/groupchat/groupchat-template-edit/index` | 编辑模板 | 管理 › 客户 | 是 | 2 |
| `pages/subpackage/groupchat/groupStaff-select-list/index` | 员工列表 | 管理 › 客户 · 不重构 | 否 |  |
| `pages/subpackage/sidebar/index/index` | 企业话术 | 应用壳 · 不重构 | 否 |  |
| `pages/subpackage/complaint-form/complaint-form-list/index` | 客诉列表 | 不重构 | 否 |  |
| `pages/subpackage/complaint-form/complaint-form-info/index` | 客诉表单 | 不重构 | 否 |  |
| `pages/subpackage/complaint-form/complaint-form-statis/index` | 客诉数据 | 不重构 | 否 |  |
| `pages/subpackage/catalog/catalog-list/index` | 分类列表 | 不重构 | 否 |  |
| `pages/subpackage/catalog/catalog-edit/index` | 新增分类 | 不重构 | 否 |  |
| `pages/subpackage/success/index` |  | 应用壳 | 是 | 4 |
| `pages/subpackage/roles/roles-type-list/index` | 角色管理 | 管理 › 企业管理 | 否 |  |
| `pages/subpackage/roles/roles-list/index` | 管理员列表 | 管理 › 企业管理 | 是 | 1 |
| `pages/subpackage/poster/poster-info/index` | 活码海报 | 不重构 | 否 |  |
| `pages/subpackage/employee/employee-list/index` | 企业员工列表 | 管理 › 客户 | 是 | 2 |
| `pages/subpackage/template/template-list/index` | 模板管理 | 应用壳 | 是 | 1 |
| `pages/subpackage/template/template-manage-list/index` | 模板管理 | 应用壳 | 是 | 1 |
| `pages/subpackage/place/place-list/index` | 门店号列表 | 管理 › 门店 · 不重构 | 是 | 1 |
| `pages/subpackage/place/place-edit/index` |  | 管理 › 门店 · 不重构 | 是 | 2 |
| `pages/subpackage/secondMenu/index` |  | 应用壳 | 是 | 1 |
| `pages/subpackage/calendar/action-list/index` | 运营日历 | 不重构（不可达） | 否 |  |
| `pages/subpackage/calendar/action-edit/index` | 新增动作 | 管理 › 任务 | 是 | 2 |
| `pages/subpackage/calendar/action-record/index` | 任务记录 | 管理 › 任务 · 不重构 | 是 | 3 |
| `pages/subpackage/calendar/action-detail/index` | 任务详情 | 管理 › 任务 · 不重构 | 是 | 4 |
| `pages/subpackage/calendar/crowd-list/index` | 动态人群列表 | 不重构（不可达） | 否 |  |
| `pages/subpackage/calendar/crowd-edit/index` | 设置人群 | 不重构（不可达） | 否 |  |
| `pages/subpackage/calendar/crowd-detail/index` | 人群详情 | 不重构（不可达） | 否 |  |
| `pages/subpackage/calendar/crowd-dynamic/index` | 人群动态 | 不重构（不可达） | 否 |  |
| `pages/subpackage/calendar/calendar-detail/index` | 人群详情 | 不重构（不可达） | 否 |  |
| `pages/subpackage/calendar/crowd-edit-list/index` | 人群列表 | 不重构（不可达） | 否 |  |
| `pages/subpackage/coupons/index` | 卡劵 | 管理 › 卡券 | 是 | 0 |
| `pages/subpackage/coupons/coupons-rule/index` | 配置使用范围和管理规则 | 管理 › 卡券 · 不重构 | 是 | 1 |
| `pages/subpackage/coupons/coupons-list/index` | 卡劵列表 | 管理 › 卡券 | 是 | 1 |
| `pages/subpackage/coupons/coupons-detail/index` | 卡劵详情 | 管理 › 卡券 | 是 | 2 |
| `pages/subpackage/coupons/coupons-rule-edit/index` | 设置管理规则 | 管理 › 卡券 · 不重构 | 是 | 2 |
| `pages/subpackage/coupons/coupons-template-edit/index` | 模板管理 | 管理 › 卡券 · 暂不做（A6） | 是 | 1 |
| `pages/subpackage/coupons/coupons-dynamic/index` | 卡券动态 | 不重构（不可达） | 否 |  |
| `pages/subpackage/coupons/coupons-template-list/index` | 卡券模板管理 | 管理 › 卡券 · 不重构 | 是 | 1 |
| `pages/subpackage/coupons/coupons-edit/index` | 创建卡券 | 管理 › 卡券 | 是 | 1 |
| `pages/subpackage/coupons/template-group-list/index` | 任务分组 | 管理 › 卡券 | 是 | 1 |
| `pages/subpackage/coupons/coupons-select-list/index` | 任务列表 | 管理 › 卡券 | 是 | 2 |
| `pages/subpackage/transaction/index` | 交易 | 管理 › 交易 | 是 | 0 |
| `pages/subpackage/transaction/transaction-list/index` | 订单列表 | 不重构（不可达） | 否 |  |
| `pages/subpackage/transaction/transaction-rule/index` | 配置使用范围和管理规则 | 管理 › 交易 · 不重构 | 是 | 1 |
| `pages/subpackage/transaction/transaction-rule-edit/index` | 设置管理规则 | 管理 › 交易 · 不重构 | 是 | 2 |
| `pages/subpackage/transaction/transaction-detail/index` | 订单详情 | 管理 › 交易 | 是 | 2 |
| `pages/subpackage/transaction/transaction-refund/index` | 退款申请 | 管理 › 交易 · 规划（A5） | 是 | 1 |
| `pages/subpackage/transaction/transaction-refund-request/index` | 订单详情 | 管理 › 交易 · 规划（A5） | 是 | 2 |
| `pages/subpackage/transaction/transaction-refund-Details/index` | 退款详情 | 不重构（不可达） | 否 |  |
| `pages/subpackage/transaction/transaction-itemList/index` | 店铺列表 | 不重构（不可达） | 否 |  |
| `pages/subpackage/transaction/transaction-edit/index` | 订单详情 | 不重构（不可达） | 否 |  |
| `pages/subpackage/transaction/list/index` | 订单列表 | 不重构（不可达） | 否 |  |
| `pages/subpackage/transaction/new-list/index` | 订单列表 | 管理 › 交易 | 是 | 1 |
| `pages/subpackage/tag/index` | 标签 | 管理 › 标签中心 | 是 | 0 |
| `pages/subpackage/tag/tag-list/index` | 标签列表 | 管理 › 标签中心 | 是 | 1 |
| `pages/subpackage/tag/tag-add/index` | 标签模板管理 | 管理 › 标签中心 · 不重构 | 是 | 1 |
| `pages/subpackage/tag/tag-edit/index` | 添加标签组 | 管理 › 标签中心 · 不重构 | 否 |  |
| `pages/subpackage/tag/tag-detail/index` | 门店详情 | 管理 › 标签中心 · 不重构 | 否 |  |
| `pages/subpackage/tag/tag-info/index` | 门店详情 | 管理 › 标签中心 | 是 | 1 |
| `pages/subpackage/tag/tag-statis/index` | 标签数据 | 管理 › 标签中心 · 暂不上线（B1） | 是 | 2 |
| `pages/subpackage/tag/tag-group-list/index` | 标签管理 | 管理 › 标签中心 | 是 | 1 |
| `pages/subpackage/tag/tag-group-edit/index` | 添加标签组 | 管理 › 标签中心 | 是 | 2 |
| `pages/subpackage/tag/tag-select-list/index` | 标签列表 | 公共选择页与组件 | 是 | 2 |
| `pages/subpackage/tag/tag-rule/index` | 配置标签规则 | 管理 › 标签中心 | 是 | 1 |
| `pages/subpackage/tag/tag-rule-edit/index` | 设置管理规则 | 管理 › 标签中心 · 不重构 | 是 | 2 |
| `pages/subpackage/data/index` | 标签 | 不重构 | 否 |  |
| `pages/subpackage/data/data-edit/index` | 编辑门店 | 不重构 | 否 |  |
| `pages/subpackage/data/data-rule/index` | 配置使用范围和管理规则 | 不重构 | 否 |  |
| `pages/subpackage/data/data-rule-edit/index` | 设置管理规则 | 不重构 | 否 |  |
| `pages/subpackage/business-center/index` | 商务中心 | 管理 › 商务中心 | 是 | 0 |
| `pages/subpackage/business-center/seat/index` | 席位管理 | 管理 › 商务中心 | 是 | 1 |
| `pages/subpackage/business-center/serviceshop/index` | 服务商 | 管理 › 商务中心 | 是 | 1 |
| `pages/subpackage/business-center/shoplist/index` | 商户 | 管理 › 商务中心 | 是 | 1 |
| `pages/subpackage/business-center/shopAll/index` | 服务商 | 管理 › 商务中心 · 不重构 | 否 |  |
| `pages/subpackage/business-center/refund-list/index` | 退款管理 | 管理 › 商务中心 | 是 | 1 |
| `pages/subpackage/business-center/shopall-list/index` | 企业列表 | 管理 › 商务中心 | 是 | 1 |
| `pages/subpackage/business-center/shop-seatlist/index` | 店铺列表 | 管理 › 商务中心 | 是 | 2 |
| `pages/subpackage/safety-center/index` | 任务 | 管理 › 安全中心 | 是 | 0 |
| `pages/subpackage/safety-center/role-list/index` | 角色列表 | 管理 › 安全中心 | 是 | 1 |
| `pages/subpackage/safety-center/rule-list/index` | 设置管理规则 | 管理 › 安全中心 | 是 | 1 |
| `pages/subpackage/safety-center/role-rule/index` | 角色管理 | 管理 › 安全中心 | 是 | 1 |
| `pages/subpackage/safety-center/app-manage/index` | 应用管理 | 管理 › 安全中心 | 是 | 1 |
| `pages/subpackage/safety-center/author-manage/index` | 管理权限 | 管理 › 安全中心 | 是 | 2 |
| `pages/subpackage/sidebar/table/table-list/index` | 门店物料 | 应用壳 · 不重构 | 否 |  |
| `pages/subpackage/sidebar/table/table-info/index` | 物料详情 | 应用壳 · 不重构 | 否 |  |
| `pages/subpackage/sidebar/newPoster/list/index` | 海报 | 应用壳 · 不重构 | 否 |  |
| `pages/subpackage/sidebar/newPoster/catalogList/index` | 海报 | 应用壳 · 不重构 | 否 |  |
| `pages/subpackage/sidebar/poster/poster-list/index` | 活码海报 | 应用壳 · 不重构 | 否 |  |
| `pages/subpackage/sidebar/poster/poster-info/index` | 活码海报 | 应用壳 · 不重构 | 否 |  |
| `pages/subpackage/sidebar/bind-desk/list/index` | 绑定渠道活码 | 应用壳 · 不重构 | 否 |  |
| `pages/subpackage/sidebar/bind-desk/add/index` |  | 应用壳 · 不重构 | 否 |  |
| `pages/subpackage/sidebar/bind-desk/batch-add/index` | 批量下载桌台码 | 应用壳 · 待定（A17） | 是 | 2 |
| `pages/subpackage/sidebar/bind-desk/add-item/index` | 添加欢迎语附件 | 应用壳 · 不重构 | 否 |  |
| `pages/subpackage/sidebar/bind-desk/poster/index` | 选择海报模版 | 应用壳 · 待定（A17） | 是 | 3 |
| `pages/subpackage/sidebar/poster/poster-add/index` | 编辑海报 | 应用壳 · 不重构 | 否 |  |
| `pages/subpackage/sidebar/poster/setting/index` | 修改海报模版 | 应用壳 · 不重构 | 否 |  |
| `pages/subpackage/manage/corp-secret/index` | 客户联系 | 不重构 | 否 |  |
| `compon/list/catalog-list/index` | 分类列表 | 公共选择页与组件 | 是 | 2 |
| `compon/list/template-list/index` | 类型列表 | 公共选择页与组件 | 是 | 1 |
| `compon/list/type-base-list/index` | 类型列表 | 公共选择页与组件 · 不重构 | 是 | 1 |
| `compon/list/trends-list/index` | 所有动态 | 公共选择页与组件 | 是 | 1 |
| `compon/list/select-type-list/index` | 选择类型 | 公共选择页与组件 | 是 | 1 |
| `compon/add/template-tool/index` | 添加类型 | 公共选择页与组件 | 是 | 2 |
| `compon/add/template-preview/index` | 预览 | 公共选择页与组件 | 是 | 1 |
| `compon/tag/tag-select-list/index` | 标签列表 | 公共选择页与组件 | 是 | 1 |
| `compon/tag-select/index` | 选择标签 | 公共选择页与组件 | 是 | 3 |
| `compon/staff-select/index` | 选择员工 | 公共选择页与组件 | 是 | 2 |
| `compon/staff-selectTwo/index` | 选择员工 | 公共选择页与组件 | 是 | 2 |
| `compon/shop-select/index` | 选择门店 | 管理 › 门店 | 是 | 1 |
| `compon/shop-new-select/index` | 选择门店 | 公共选择页与组件 · 不重构 | 否 |  |
| `subpages/union/union-add/index` | 添加客户 | 管理 › 上下游 | 是 | 1 |
| `subpages/shop/index` | 门店 | 管理 › 门店 | 是 | 0 |
| `subpages/shop/shop-list/index` | 门店列表 | 管理 › 门店 | 是 | 1 |
| `subpages/shop/shop-template-edit/index` | 模板编辑 | 管理 › 门店 · 不重构 | 是 | 1 |
| `subpages/shop/shop-detail/index` | 门店详情 | 管理 › 门店 | 是 | 2 |
| `subpages/shop/shop-edit/index` | 创建门店 | 管理 › 门店 | 是 | 1 |
| `subpages/shop/shop-rule/index` | 配置使用范围和管理规则 | 管理 › 门店 · 不重构 | 是 | 1 |
| `subpages/shop/shop-rule-edit/index` | 设置管理规则 | 管理 › 门店 · 不重构 | 是 | 2 |
| `subpages/shop/shop-tag-info/index` | 门店标签管理 | 管理 › 门店 | 是 | 1 |
| `subpages/shop/group-tag-list/index` | 网格列表 | 管理 › 铺位 · 待定（A7） | 是 | 1 |
| `subpages/shop/group-tag-info/index` | 门店详情 | 管理 › 门店 · 不重构 | 否 |  |
| `subpages/shop/group-tag-edit/index` | 门店网格管理 | 管理 › 门店 · 不重构 | 否 |  |
| `subpages/shop/defined-tag-list/index` | 门店管理架构管理 | 管理 › 门店 | 是 | 1 |
| `subpages/shop/defined-couponCode-list/index` | 选择激活码 | 管理 › 门店 · 不重构 | 否 |  |
| `subpages/shop/defined-shopTag-list/index` | 门店分组管理 | 管理 › 门店 · 不重构 | 是 | 2 |
| `subpages/shop/tag-detail/index` | 网格详情 | 管理 › 铺位 · 待定（A7） | 是 | 2 |
| `subpages/shop/shop-city-list/index` | 城市架构 | 管理 › 门店 | 是 | 1 |
| `subpages/shop/shop-select-list/index` | 订单列表 | 管理 › 门店 | 是 | 2 |
| `subpages/shop/shop-select-option/index` | 标签列表 | 管理 › 门店 · 不重构 | 否 |  |
| `subpages/shop/shop-staff-list/index` | 门店成员 | 管理 › 门店 | 是 | 2 |
| `subpages/shop/shop-event-list/index` | 设备详情 | 管理 › 门店 · 不重构 | 是 | 1 |
| `subpages/shop/shop-group-configuration/index` | 裂变群链接列表 | 管理 › 门店 | 是 | 1 |
| `subpages/shop/shop-select-configuration/index` | 订单列表 | 管理 › 门店 | 是 | 3 |
| `subpages/shop/shop-group-setup/index` | 创建门店 | 管理 › 门店 | 是 | 2 |
| `subpages/shop/shop-checked/index` | 门店组 | 管理 › 门店 | 是 | 2 |
| `subpages/shop/shop-money-list/index` | 第三方平台绑定 | 管理 › 门店 | 是 | 2 |
| `subpages/shop/shop-ranking/index` | 门店排行 | 管理 › 门店 · 不重构 | 是 | 2 |
| `subpages/shop/shop-task-ranking/index` | 门店排行 | 管理 › 门店 · 不重构 | 是 | 2 |
| `subpages/shop/shop-info/index` | 门店详情 | 管理 › 门店 | 是 | 2 |
| `subpages/shop/definedtag-info/index` | 战区详情 | 管理 › 门店 · 不重构 | 是 | 2 |
| `subpages/shop/shop-ip/index` | 门店号 | 管理 › 门店 · 不重构 | 否 |  |
| `subpages/shop/shop-group-list/index` | 门店分组 | 管理 › 门店 · 不重构 | 是 | 1 |
| `subpages/shop/shop-grid-list/index` | 门店网格列表 | 管理 › 门店 | 是 | 1 |
| `subpages/shop/shop-grid-select-list/index` | 门店网格列表 | 管理 › 门店 | 是 | 2 |
| `subpages/shop/group-select-list/index` | 分组列表 | 管理 › 门店 | 是 | 2 |
| `subpages/customer/seller-detail/index` | 商户详情 | 客户 Tab | 是 | 1 |
| `subpages/customer/user-detail/index` | 客户详情 | 客户 Tab | 是 | 1 |
| `subpages/customer/user-detail-new/index` | 客户画像 | 客户 Tab | 是 | 2 |
| `subpages/customer/user-detail-activity-list/index` | 活动列表 | 客户 Tab | 是 | 3 |
| `subpages/customer/user-detail-event-list/index` | 活动列表 | 客户 Tab | 是 | 3 |
| `subpages/customer/customer-field/index` | 客户详情 | 客户 Tab | 是 | 3 |
| `subpages/customer/customer-followup/index` | 添加跟进 | 客户 Tab | 是 | 2 |
| `subpages/customer/follower-list/index` | 跟进团队 | 客户 Tab | 是 | 3 |
| `subpages/customer/groupchat-detail/index` | 客户群详情 | 管理 › 客户 | 是 | 2 |
| `subpages/customer/customer-dynamic/index` | 客户动态 | 客户 Tab · 不重构 | 否 |  |
| `subpages/customer/template-inspection-info/index` | 记录详情 | 管理 › 客户 · 不重构 | 否 |  |
| `subpages/customer/groupchat-dynamic/index` | 客户群动态 | 管理 › 客户 · 不重构 | 否 |  |
| `subpages/customer/inspection-template-list/index` | 客户群群发 | 管理 › 客户 | 是 | 1 |
| `subpages/customer/inspection-template-edit/index` | 门店详情 | 管理 › 客户 · 不重构 | 是 | 2 |
| `subpages/customer/customer-edit/index` | 创建商品 | 管理 › 客户 | 是 | 2 |
| `subpages/customer/customer-base/index` | 群人数列表 | 管理 › 客户 | 是 | 3 |
| `subpages/customer/customer-limit/index` | 好友上限列表 | 管理 › 客户 | 是 | 1 |
| `subpages/customer/index` | 客户 | 管理 › 客户 | 是 | 0 |
| `subpages/customer/tag-group-list/index` | 企业客户标签 | 管理 › 客户 · 不重构 | 否 |  |
| `subpages/customer/customer-list/index` | 客户列表 | 管理 › 客户 | 是 | 1 |
| `subpages/customer/customer-moment/index` | 客户朋友圈 | 客户 Tab · 不重构 | 否 |  |
| `subpages/customer/clientele/index` | 群聊列表 | 管理 › 客户 | 是 | 1 |
| `subpages/customer/clientele-group-list/index` | 任务分组 | 管理 › 客户 | 是 | 1 |
| `subpages/customer/clientele-select-list/index` | 任务列表 | 管理 › 客户 | 是 | 2 |
| `subpages/activitys/index` | 接龙 | 管理 › 接龙 | 是 | 0 |
| `subpages/activitys/activitys-list/index` | 活动列表 | 管理 › 接龙 | 是 | 1 |
| `subpages/activitys/activitys-list-two/index` | 活动列表 | 管理 › 接龙 | 是 | 1 |
| `subpages/activitys/activitys-rule/index` | 配置使用范围和管理规则 | 管理 › 接龙 · 不重构 | 是 | 3 |
| `subpages/activitys/activitys-detail/index` | 接龙详情 | 管理 › 接龙 | 是 | 2 |
| `subpages/activitys/activitys-rule-edit/index` | 设置管理规则 | 管理 › 接龙 · 不重构 | 是 | 4 |
| `subpages/activitys/activitys-template-edit/index` | 模板编辑 | 管理 › 接龙 · 不重构 | 是 | 1 |
| `subpages/activitys/activitys-dynamic/index` | 活动动态 | 不重构（不可达） | 否 |  |
| `subpages/activitys/activitys-turnplate-edit/index` | 模板编辑 | 管理 › 接龙 · 不重构 | 是 | 5 |
| `subpages/activitys/activitys-list-new/index` | 选择模版 | 管理 › 接龙 · 不重构 | 是 | 4 |
| `subpages/activitys/activitys-edit-new/index` | 创建接龙 | 不重构（不可达） | 否 |  |
| `subpages/activitys/activitys-manage-list/index` | 接龙模版 | 管理 › 接龙 · 不重构 | 是 | 3 |
| `subpages/activitys/activitys-info/index` | 接龙详情 | 管理 › 接龙 | 是 | 3 |
| `subpages/activitys/activitys-tag-list/index` | 接龙标签列表 | 不重构（不可达） | 否 |  |
| `subpages/activitys/template-group-list/index` | 任务分组 | 管理 › 接龙 | 是 | 1 |
| `subpages/activitys/activitys-select-list/index` | 任务列表 | 管理 › 接龙 | 是 | 2 |
| `subpages/activitys/group-select-list/index` | 分组列表 | 管理 › 接龙 | 是 | 3 |
| `subpages/product/index` | 接龙 | 管理 › 商品 | 是 | 0 |
| `subpages/product/product-list/index` | 商品列表 | 管理 › 商品 | 是 | 1 |
| `subpages/product/product-list-new/index` | 商品列表 | 管理 › 商品 | 是 | 1 |
| `subpages/product/product-edit/index` | 创建商品 | 管理 › 商品 | 是 | 2 |
| `subpages/product/product-edit-new/index` | 创建商品 | 管理 › 商品 | 是 | 1 |
| `subpages/product/product-detail/index` | 商品详情 | 管理 › 商品 | 是 | 2 |
| `subpages/product/product-dynamic/index` | 商品动态 | 不重构（不可达） | 否 |  |
| `subpages/product/product-info/index` | 商品详情 | 管理 › 商品 | 是 | 2 |
| `subpages/product/product-template-edit/index` | 模板编辑 | 管理 › 商品 · 不重构 | 是 | 1 |
| `subpages/product/product-template-list/index` | 卡券模板管理 | 不重构（不可达） | 否 |  |
| `subpages/product/product-template-list-new/index` | 商品列表 | 管理 › 商品 · 不重构 | 是 | 1 |
| `subpages/product/product-shop-list/index` | 商品列表 | 管理 › 商品 | 是 | 1 |
| `subpages/product/product-select-list/index` | 任务列表 | 管理 › 商品 | 是 | 2 |
| `subpages/product/template-group-list-product/index` | 上下游分组 | 管理 › 商品 | 是 | 1 |
| `subpages/product/group-select-list/index` | 选择列表 | 管理 › 商品 | 是 | 2 |
| `subpages/connect/connect-list/index` | 合作计划列表 | 互联 Tab · 不重构 | 是 | 5 |
| `subpages/connect/connect-edit/index` | 新建合作计划 | 互联 Tab | 是 | 1 |
| `subpages/connect/connect-detail/index` | 合作计划详情 | 互联 Tab | 是 | 1 |
| `subpages/connect/connect-introduce/index` | 合作计划 | 互联 Tab | 是 | 2 |
| `subpages/connect/connect-data-radar/index` | 数据雷达 | 互联 Tab | 是 | 2 |
| `subpages/connect/connect-partners-list/index` | 伙伴管理 | 互联 Tab | 是 | 2 |
| `subpages/connect/connect-partners-school/index` | 伙伴学院 | 互联 Tab | 是 | 1 |
| `subpages/connect/connect-customer-list/index` | 客户管理 | 互联 Tab | 是 | 2 |
| `subpages/connect/connect-growth-manage/index` | ? | 互联 Tab · 不重构 | 是 | 2 |
| `subpages/connect/connect-permission-manage/index` | ? | 互联 Tab · 不重构 | 是 | 2 |
| `subpages/connect/connect-clue/index` | 客户线索 | 互联 Tab · 不重构 | 是 | 2 |
| `subpages/connect/connect-development/index` | 客户发展计划 | 互联 Tab · 不重构 | 是 | 2 |
| `subpages/connect/connect-content/index` | 跟进内容 | 互联 Tab · 不重构 | 是 | 3 |
| `subpages/connect/connect-apply-list/index` | 申请列表 | 互联 Tab | 是 | 2 |
| `subpages/connect/connect-market/index` | 飞冰采购商城 | 互联 Tab | 是 | 1 |
| `subpages/connect/connect-report-list/index` | 报备列表 | 互联 Tab | 是 | 1 |
| `subpages/connect/connect-report-edit/index` | 活跃补贴报备 | 互联 Tab | 是 | 2 |
| `subpages/connect/connect-investment/index` | 招商计划 | 互联 Tab | 是 | 2 |
| `subpages/connect/connect-plan/index` | 招商计划 | 互联 Tab | 是 | 3 |
| `subpages/team/index` | 团队 | 管理 › 企业管理 · 不重构 | 否 |  |
| `subpages/team/team-list/index` | 团队列表 | 管理 › 企业管理 · 不重构 | 是 | 3 |
| `subpages/team/teamer-list/index` | 员工列表 | 管理 › 企业管理 · 不重构 | 否 |  |
| `subpages/team/team-rule/index` | 配置使用范围和管理规则 | 管理 › 企业管理 · 不重构 | 是 | 1 |
| `subpages/team/shopTeam-detail/index` | 门店详情 | 管理 › 企业管理 · 不重构 | 是 | 3 |
| `subpages/team/teamer-detail/index` | 成员详情 | 管理 › 企业管理 · 不重构 | 否 |  |
| `subpages/team/team-edit/index` | 编辑团队 | 管理 › 企业管理 · 不重构 | 否 |  |
| `subpages/team/team-rule-edit/index` | 设置管理规则 | 管理 › 企业管理 · 不重构 | 是 | 2 |
| `subpages/team/team-template-list/index` | 团队模板管理 | 管理 › 企业管理 · 不重构 | 否 |  |
| `subpages/team/team-template-edit/index` | 模板编辑 | 管理 › 企业管理 · 不重构 | 是 | 1 |
| `subpages/team/team-select-list/index` | 选择团队 | 管理 › 企业管理 · 不重构 | 是 | 6 |
| `subpages/team/team-tag-edit/index` | 添加标签组 | 管理 › 企业管理 · 不重构 | 否 |  |
| `subpages/team/team-tag-info/index` | 门店标签管理 | 管理 › 企业管理 · 不重构 | 否 |  |
| `subpages/team/team-tag-list/index` | 团队标签管理 | 管理 › 企业管理 · 不重构 | 否 |  |
| `subpages/team/team-manage-list/index` | 管理架构 | 管理 › 企业管理 · 不重构 | 是 | 5 |
| `subpages/team/team-shop-list/index` | 门店城市架构 | 管理 › 企业管理 · 不重构 | 否 |  |
| `subpages/team/shopTeam-list/index` | 店铺列表 | 管理 › 企业管理 · 不重构 | 否 |  |
| `subpages/team/manageTeam-detail/index` | 门店详情 | 管理 › 企业管理 · 不重构 | 是 | 4 |
| `subpages/team/team-staff-list/index` | 团队成员 | 管理 › 上下游 | 是 | 3 |
| `subpages/team/team-manage-staff-list/index` | 团队成员 | 管理 › 企业管理 · 不重构 | 是 | 5 |
| `subpages/team/team-staff-edit/index` | 编辑团队 | 管理 › 企业管理 · 不重构 | 否 |  |
| `subpages/team/team-invite-member/index` | 邀请成员 | 管理 › 上下游 | 是 | 1 |
| `subpages/team/team-dynamic/index` | 团队动态 | 管理 › 企业管理 · 不重构 | 否 |  |
| `subpages/team/teamer-dynamic/index` | 员工动态 | 管理 › 企业管理 · 不重构 | 否 |  |
| `subpages/team/team-data-statistics/index` | 团队详情 | 管理 › 企业管理 · 不重构 | 否 |  |
| `subpages/stream/index` | 团队 | 管理 › 上下游 | 是 | 0 |
| `subpages/stream/stream-list/index` | 上下游列表 | 管理 › 上下游 | 是 | 1 |
| `subpages/stream/stream-detail/index` | 上下游详情 | 管理 › 上下游 | 是 | 2 |
| `subpages/stream/stream-seller-list/index` | 商家列表 | 管理 › 上下游 | 是 | 1 |
| `subpages/stream/stream-seller-detail/index` | 商家详情 | 管理 › 上下游 | 是 | 2 |
| `subpages/stream/stream-type/index` | 创建类型选择 | 管理 › 上下游 · 不重构 | 是 | 1 |
| `subpages/stream/stream-add/index` | 添加上下游 | 管理 › 上下游 | 是 | 1 |
| `subpages/stream/template-group-list/index` | 上下游分组 | 管理 › 上下游 · 不重构 | 否 |  |
| `subpages/stream/template-select-list/index` | 上下游列表 | 管理 › 上下游 | 是 | 2 |
| `subpages/stream/staff-select-list/index` | 任务列表 | 管理 › 上下游 · 不重构 | 是 | 3 |
| `subpages/stream/stream-staff-list/index` | 计划成员 | 管理 › 上下游 · 不重构 | 否 |  |
| `subpages/stream/seller-add/index` | 添加上下游 | 管理 › 上下游 · 不重构 | 否 |  |
| `subpages/stream/pos-add/index` | 添加客户 | 管理 › 上下游 | 是 | 1 |
| `subpages/stream/seller-type/index` | 创建类型选择 | 管理 › 上下游 · 不重构 | 是 | 2 |
| `subpages/stream/stream-group-list/index` | 上下游分组 | 管理 › 上下游 | 是 | 1 |
| `subpages/stream/stream-select-list/index` | 任务列表 | 管理 › 上下游 · 不重构 | 是 | 2 |
| `subpages/stream/template-group-list-merchant/index` | 任务分组 | 管理 › 上下游 | 是 | 1 |
| `subpages/stream/merchant-select-list/index` | 任务列表 | 管理 › 上下游 · 不重构 | 是 | 2 |
| `subpages/stream/group-select-list/index` | 分组列表 | 管理 › 上下游 | 是 | 2 |
| `subpages/equipment/index` | 接龙 | 管理 › 设备 | 是 | 0 |
| `subpages/equipment/equipment-list/index` | 设备列表 | 管理 › 设备 | 是 | 1 |
| `subpages/equipment/equipment-info/index` | 设备详情 | 管理 › 设备 | 是 | 2 |
| `subpages/equipment/equipment-edit/index` | 设备 | 管理 › 设备 | 是 | 1 |
| `subpages/equipment/equipment-template-list/index` | 设备模板列表 | 管理 › 设备 · 不重构 | 是 | 1 |
| `subpages/equipment/equipment-template-edit/index` | 添加设备模板 | 管理 › 设备 · 不重构 | 是 | 2 |
| `subpages/equipment/inspection-template-list/index` | 巡检模板列表 | 管理 › 设备 | 是 | 1 |
| `subpages/equipment/inspection-template-edit/index` | 添加巡检模板 | 管理 › 设备 | 是 | 2 |
| `subpages/equipment/equipment-inspection/index` | 填写巡检 | 管理 › 设备 | 是 | 2 |
| `subpages/equipment/equipment-inspection-record/index` | 设备检查记录 | 管理 › 设备 | 是 | 3 |
| `subpages/equipment/equipment-inspection-info/index` | 巡检记录 | 管理 › 设备 | 是 | 2 |
| `subpages/equipment/equipment-group-list/index` | 内容库分组 | 管理 › 设备 | 是 | 1 |
| `subpages/equipment/equipment-select-list/index` | 任务列表 | 管理 › 设备 | 是 | 2 |
| `subpages/equipment/group-select-list/index` | 选择列表 | 管理 › 设备 | 是 | 2 |
| `subpages/content/content-files-edit/index` | 新增文章 | 管理 › 素材 · 不重构 | 否 |  |
| `subpages/content/content-files-list/index` | 文章列表 | 管理 › 素材 · 不重构 | 否 |  |
| `subpages/content/content-create/index` | 创建任务 | 管理 › 素材 | 是 | 1 |
| `subpages/content/content-group-list/index` | 内容库分组 | 管理 › 素材 · 不重构 | 是 | 2 |
| `subpages/content/content-groupnrk-list/index` | 内容库分组 | 管理 › 素材 | 是 | 1 |
| `subpages/content/content-groupsc-list/index` | 内容库分组 | 管理 › 素材 | 是 | 1 |
| `subpages/content/content-select-list/index` | 任务列表 | 管理 › 素材 | 是 | 2 |
| `subpages/content/content-select-list-two/index` | 任务列表 | 管理 › 素材 | 是 | 3 |
| `subpages/content/content-select-listnrk/index` | 任务列表 | 管理 › 素材 | 是 | 2 |
| `subpages/content/content-select-listsc/index` | 任务列表 | 管理 › 素材 | 是 | 2 |
| `subpages/content/content-select-listsp/index` | 任务列表 | 管理 › 素材 · 不重构 | 否 |  |
| `subpages/content/content-select-listsp-two/index` | 任务列表 | 管理 › 素材 | 是 | 3 |
| `subpages/content/notice-detail/index` | 素材详情 | 管理 › 素材 · 不重构 | 是 | 4 |
| `subpages/content/content-staff-list/index` | 门店成员 | 管理 › 素材 | 是 | 2 |
| `subpages/content/group-select-list/index` | 分组列表 | 管理 › 素材 | 是 | 2 |
| `subpages/content/content-select-list-source/index` | 任务列表 | 管理 › 素材 | 是 | 2 |
| `subpages/files/files-edit/index` | 新增素材 | 不重构 | 否 |  |
| `subpages/files/files-list/index` | 素材列表 | 不重构 | 否 |  |
| `subpages/poster/poster-files-edit/index` | 添加海报 | 不重构 | 否 |  |
| `subpages/poster/poster-files-list/index` | 海报管理 | 不重构 | 否 |  |
| `subpages/channel/channel-list/index` |  | 管理 › 素材 · 不重构 | 是 | 1 |
| `subpages/channel/channel-detail/index` |  | 管理 › 素材 · 不重构 | 是 | 2 |
| `subpages/channel/channel-new-list/index` | 频道分组 | 管理 › 素材 | 是 | 1 |
| `subpages/channel/channel-group-list/index` | 频道分组 | 管理 › 素材 | 是 | 2 |
| `subpages/channel/channel-create/index` | 创建频道 | 管理 › 素材 | 是 | 1 |
| `subpages/channel/channel-two-list/index` | 频道列表 | 管理 › 素材 | 是 | 1 |
| `subpages/channel/channel-chi-list/index` | 子频道 | 管理 › 素材 | 是 | 3 |
| `subpages/channel/channel-chitwo-list/index` | 子频道分组 | 管理 › 素材 | 是 | 4 |
| `subpages/channel/channel-grouping-list/index` | 频道分组 | 管理 › 素材 | 是 | 2 |
| `subpages/channel/channelgrouping-select-list/index` | 频道列表 | 管理 › 素材 | 是 | 3 |
| `subpages/channel/channel-update/index` | 修改频道 | 管理 › 素材 | 是 | 3 |
| `subpages/source/index` | 素材 | 管理 › 素材 | 是 | 0 |
| `subpages/source/source-rule/index` | 配置使用范围和管理规则 | 管理 › 素材 · 不重构 | 否 |  |
| `subpages/source/source-rule-edit/index` | 设置管理规则 | 管理 › 素材 · 不重构 | 否 |  |
| `subpages/source/source-tag-edit/index` | 添加标签组 | 管理 › 素材 · 不重构 | 否 |  |
| `subpages/source/source-tag-info/index` | 素材标签管理 | 管理 › 素材 · 不重构 | 否 |  |
| `subpages/source/source-tag-list/index` | 素材标签管理 | 管理 › 素材 · 不重构 | 否 |  |
| `subpages/source/source-dynamic/index` | 内容动态 | 管理 › 素材 · 不重构 | 否 |  |
| `subpages/source/source-list/index` | 素材列表 | 管理 › 素材 | 是 | 1 |
| `subpages/source/source-template-list/index` | 素材模板管理 | 管理 › 素材 · 不重构 | 否 |  |
| `subpages/source/source-detail/index` | 素材详情 | 管理 › 素材 · 不重构 | 是 | 2 |
| `subpages/source/source-detail-two/index` | 素材详情 | 管理 › 素材 | 是 | 2 |
| `subpages/source/source-detail-yxdt/index` | 素材详情 | 管理 › 素材 | 是 | 2 |
| `subpages/source/source-template-edit/index` | 模板编辑 | 管理 › 素材 · 不重构 | 否 |  |
| `subpages/source/source-create/index` | 创建素材 | 管理 › 素材 | 是 | 1 |
| `subpages/source/content-depot-list/index` | 内容库列表 | 管理 › 素材 | 是 | 1 |
| `subpages/source/source-detailXin/index` | 内容详情 | 管理 › 素材 | 是 | 2 |
| `subpages/source/source-content-select/index` | 标签列表 | 管理 › 素材 | 是 | 3 |
| `subpages/source/source-qw2-create/index` | 添加素材 | 管理 › 素材 | 是 | 1 |
| `subpages/source/source-product-update/index` | 添加素材 | 管理 › 素材 | 是 | 2 |
| `subpages/source/source-select-list/index` | 任务列表 | 管理 › 素材 | 是 | 3 |
| `subpages/source/source-wxVideo/index` | 添加素材 | 管理 › 素材 | 是 | 2 |
| `subpages/management/index` | 企业管理 | 管理 › 企业管理 | 是 | 0 |
| `subpages/management/manage-rule/index` | 设置管理架构 | 管理 › 企业管理 | 是 | 1 |
| `subpages/management/manage-role/index` | 设置管理员 | 管理 › 企业管理 | 是 | 1 |
| `subpages/management/addressbook/index` | 通信录 | 管理 › 企业管理 | 是 | 1 |
| `subpages/management/safty-list/index` | 安全管理 | 管理 › 企业管理 | 是 | 1 |
| `subpages/management/manageapp/index` | 安全管理 | 管理 › 企业管理 | 是 | 1 |
| `subpages/management/usenode/index` | 使用手册 | 管理 › 企业管理 | 是 | 1 |
| `subpages/task/index` | 任务 | 管理 › 任务 | 是 | 0 |
| `subpages/task/addTime/index` | 时间设置 | 管理 › 任务 | 是 | 2 |
| `subpages/task/task-export/index` | 导出任务 | 管理 › 任务 | 是 | 2 |
| `subpages/task/plan-staff-list/index` | 计划成员 | 管理 › 任务 | 是 | 2 |
| `subpages/task/staff-select-list/index` | 任务列表 | 管理 › 任务 · 不重构 | 否 |  |
| `subpages/task/template-group-list/index` | 任务分组 | 管理 › 任务 | 是 | 1 |
| `subpages/task/task-data-detail/index` | 任务数据 | 管理 › 任务 · 不重构 | 否 |  |
| `subpages/task/task-list/index` | 任务列表 | 管理 › 任务 | 是 | 1 |
| `subpages/task/task-sublist/index` | 任务列表 | 管理 › 任务 | 是 | 2 |
| `subpages/task/task-dependent/index` | 任务依赖管理 | 管理 › 任务 · 不重构 | 否 |  |
| `subpages/task/task-edit/index` | 编辑门店 | 管理 › 任务 · 不重构 | 是 | 2 |
| `subpages/task/task-group-list/index` | 任务列表 | 管理 › 任务 · 不重构 | 是 | 1 |
| `subpages/task/task-groups/index` | 任务分组列表 | 管理 › 任务 · 不重构 | 否 |  |
| `subpages/task/task-group/index` | 添加任务组 | 管理 › 任务 · 不重构 | 否 |  |
| `subpages/task/task-addAndEdit/index` | 添加任务 | 管理 › 任务 | 是 | 1 |
| `subpages/task/task-sudiAddAndEdit/index` | 添加任务 | 管理 › 任务 · 不重构 | 是 | 1 |
| `subpages/task/task-addAndChiEdit/index` | 添加子任务 | 管理 › 任务 · 不重构 | 否 |  |
| `subpages/task/plan-addAndEdit/index` | 添加计划 | 管理 › 任务 | 是 | 1 |
| `subpages/task/task-sub/index` | 子任务配置 | 管理 › 任务 · 不重构 | 否 |  |
| `subpages/task/task-sub-list/index` | 任务列表 | 管理 › 任务 · 不重构 | 否 |  |
| `subpages/task/task-select-list/index` | 任务列表 | 管理 › 任务 | 是 | 2 |
| `subpages/task/task-group-detail/index` | 任务分组详情 | 管理 › 任务 · 不重构 | 否 |  |
| `subpages/task/task-template-edit/index` | 模板编辑 | 管理 › 任务 · 不重构 | 是 | 1 |
| `subpages/task/task-template-list/index` | 模板管理 | 管理 › 任务 · 不重构 | 是 | 1 |
| `subpages/task/task-choose-list/index` | 任务模板列表 | 管理 › 任务 · 不重构 | 是 | 2 |
| `subpages/task/task-detail/index` | 任务详情 | 管理 › 任务 | 是 | 2 |
| `subpages/task/task-detail-b/index` | 任务详情 | 管理 › 任务 | 是 | 2 |
| `subpages/task/task-package-edit/index` | 任务包编辑 | 管理 › 任务 · 不重构 | 否 |  |
| `subpages/task/task-package-detail/index` | ? | 管理 › 任务 · 不重构 | 是 | 2 |
| `subpages/task/task-package-context/index` | ? | 管理 › 任务 · 不重构 | 是 | 3 |
| `subpages/task/task-secondMenu/index` |  | 管理 › 任务 · 不重构 | 否 |  |
| `subpages/task/plan-list/index` | 计划列表 | 管理 › 任务 | 是 | 1 |
| `subpages/task/plan-edit/index` | 编辑门店 | 管理 › 任务 · 不重构 | 是 | 2 |
| `subpages/task/plan-template-edit/index` | 模板编辑 | 管理 › 任务 · 不重构 | 是 | 1 |
| `subpages/task/plan-group-list/index` | 任务列表 | 管理 › 任务 · 不重构 | 是 | 1 |
| `subpages/task/plan-form-item/index` | 设置控件 | 管理 › 任务 · 不重构 | 是 | 2 |
| `subpages/task/plan-add/index` |  | 管理 › 任务 · 不重构 | 是 | 2 |
| `subpages/task/plan-detail/index` | 门店详情 | 管理 › 任务 | 是 | 1 |
| `subpages/task/plan-task-list/index` | 计划任务 | 管理 › 任务 | 是 | 3 |
| `subpages/task/planInfo-detail/index` | 计划详情 | 管理 › 任务 · 不重构 | 是 | 2 |
| `subpages/task/plan-group/index` | 计划内分组 | 管理 › 任务 | 是 | 2 |
| `subpages/task/task-form/index` | 创建任务 | 管理 › 任务 | 是 | 1 |
| `subpages/task/task-form/registration-form-setting/index` | 达人报名信息 | 管理 › 任务 | 是 | 2 |
| `subpages/task/task-form/shop-address/index` | 门店地址 | 管理 › 任务 | 是 | 2 |
| `subpages/task/task-day-monents/index` | 每日朋友圈任务详情 | 管理 › 任务 · 不重构 | 否 |  |
| `subpages/task/task-user-delete/index` | 任务成员 | 管理 › 任务 · 不重构 | 否 |  |
| `subpages/task/task-risk-list/index` | 任务风险级 | 管理 › 任务 | 是 | 1 |
| `subpages/task/inspection/index` | 创建任务 | 管理 › 任务 | 是 | 1 |
| `subpages/task/inspection/registration-form-setting/index` | 巡检任务项 | 管理 › 任务 | 是 | 2 |
| `subpages/task/inspection/shop-address/index` | 门店地址 | 管理 › 任务 · 不重构 | 否 |  |
| `subpages/task/group-select-list/index` | 分组列表 | 管理 › 任务 | 是 | 2 |
| `subpages/poi/index` | 点位 | 管理 › 铺位 | 是 | 0 |
| `subpages/poi/poi-list/index` | 点位列表 | 管理 › 铺位 | 是 | 1 |
| `subpages/poi/poi-edit/index` | 新增点位 | 管理 › 铺位 | 是 | 1 |
| `subpages/poi/poi-detail/index` | 点位详情 | 管理 › 铺位 | 是 | 2 |
| `subpages/poi/pob-list/index` | 商业体列表 | 管理 › 铺位 | 是 | 1 |
| `subpages/poi/pob-detail/index` | 商业体详情 | 管理 › 铺位 | 是 | 2 |
| `subpages/poi/template-group-list/index` | 点位分组 | 管理 › 门店 | 是 | 1 |
| `subpages/poi/template-select-list/index` | 点位列表 | 管理 › 门店 | 是 | 2 |
| `subpages/poi/radio-list/index` | 单选列表 | 管理 › 门店 | 是 | 2 |
| `subpages/poi/pob-from/index` | 新增商业体 | 管理 › 铺位 | 是 | 1 |
| `subpages/poi/cert-from/index` | 新增授权 | 管理 › 铺位 · 不重构 | 是 | 1 |
| `subpages/mission/task-addAndEdit/enclosure-setting/index` | 附件配置 | 管理 › 任务 · 不重构 | 是 | 2 |
| `subpacket/task/task-form/registration-form-setting/index` | 达人报名信息 | 管理 › 任务 · 不重构 | 是 | 2 |
| `subpacket/task/task-form/shop-address/index` | 门店地址 | 管理 › 任务 · 不重构 | 是 | 2 |
| `star-maps/pages/task/addItem/index` | 添加任务 | 管理 › 任务 | 是 | 2 |
| `star-maps/pages/task/detail/index` | 详情 | 管理 › 任务 · 不重构 | 否 |  |
| `native/page/commonpage/navigator/navigator` |  | 管理 › 商品 | 是 | 1 |
| `native/page/workspace/productAdd/productAdd` | 堂食设置 | 管理 › 商品 | 是 | 3 |
| `native/page/workspace/assistantShopList/index` |  | 管理 › 门店 | 是 | 2 |
| `native/page/workspace/product/product` |  | 管理 › 商品 | 是 | 2 |
| `native/page/workspace/productUnit/productUnitChoice` |  | 管理 › 商品 | 否 |  |
| `native/page/workspace/productUnit/productUnitEdit` |  | 管理 › 商品 · 不重构 | 否 |  |
| `native/page/workspace/productNorm/productNorm` |  | 管理 › 商品 | 否 |  |
| `native/page/workspace/productAttr/productAttr` |  | 管理 › 商品 | 否 |  |
| `native/page/workspace/takeaway/catalogs_ta/catalogs_ta` |  | 管理 › 商品 | 是 | 3 |
| `native/page/workspace/takeaway/productAdd_ta/productAdd_ta` | 外卖设置 | 管理 › 商品 · 不重构 | 是 | 3 |
| `native/page/workspace/couponActivity/couponList/couponList` | 优惠券 | 管理 › 卡券 | 是 | 1 |
| `native/page/workspace/couponActivity/createCoupon/createCoupon` |  | 管理 › 卡券 | 是 | 1 |
