---
title: 页面地图与分包
subtitle: 按页面树重排全部页面：00 应用壳 · 10–50 五个 Tab（管理下四组十六个节点）· 60 公共 · 每个原路由归一个节点 · 原生 app.json 分包草案（主包 ≤2MB / 总包 ≤20MB）
audience: internal
state: 草案
updated: 2026-12-09
sources: [src/app.config.ts, src/pages/page-tabBar/index.tsx, src/pages/tool/index.tsx, config/index.js, docs/design/_site/nav.json, docs/design/99-appendix/page-map-all.md, docs/design/99-appendix/page-lists/reach.js, docs/design/99-appendix/page-lists/pagemap.js, docs/design/_legacy/00-overview/page-map.md, docs/design/_legacy/10-home-data/home-implementation.md, docs/design/_legacy/10-home-data/home-prototype.md, docs/design/_legacy/30-customer/cus-overview.md]
---

> **一分钟读懂**
> **① 这页答什么** —— Taro 版注册的 455 页里，新版能走到的 341 页在新页面树里各归哪个节点；原生重构时 `app.json` 怎么分包。
> **② 归属规则** —— 每个页面只归一个节点：它的**第一入口**所在节点。管理 Tab 下的页面归对应入口（如「门店」），被多处调用的选择页归公共节点。
> **③ 结论数字** —— 可达 341 页：应用壳 9 · 首页 Tab 2 · 互联 Tab 20 · 客户 Tab 11 · 管理 Tab 下 287 · 公共 12；另有 Tab 组件 5 个（不是路由）。
> **④ 分包思路** —— 主包只放壳、「我的」、服务指引三页与 5 个 Tab 组件；其余按「节点 × 源目录」切 35 个分包；未合并的页沿用原路由，合并后的页用新路由。
> **⑤ 怎么用** —— 重构某页前先在第二节找到节点，再去该节点原型页；节点给出重构后页面清单后，回填第二节并重生成第五节 app.json。

## 一 · 页面树

```text
00 应用壳            pages/page-tabBar/index（主包首页）· 附件 · 成功页 · 模板 · 二级菜单 ·（A17）桌台码 / 海报
10 首页 Tab          components/tab-home · pages/me/index · pages/guide/index
20 互联 Tab          components/tab-connect · subpages/connect/* · subpages/union/*        （仅管理员）
30 客户 Tab          components/tab-customer · 客户画像 / 商户详情 / 跟进 · 应用商城（普通微信落地）
40 数据 Tab          components/tab-data（无独立路由）
50 管理 Tab          components/tab-manage · 版本切换
├── 管理和安全
│   ├── 企业管理      subpages/management/* · subpages/team/* · pages/subpackage/roles/*
│   ├── 安全中心      pages/subpackage/safety-center/*
│   ├── 标签中心      pages/subpackage/tag/*
│   └── 商务中心      pages/subpackage/business-center/*
├── 组织和协同
│   ├── 上下游        subpages/stream/*
│   └── 任务          subpages/task/* · 日历「新增动作」· 任务附件项
├── 线下零售网络
│   ├── 铺位          subpages/poi/*
│   ├── 门店          subpages/shop/*（含统一门店选择页 picker）· pages/subpackage/place/*
│   ├── 门店号        subpages/ip/*
│   ├── 设备          subpages/equipment/*
│   ├── 商品          subpages/product/* · pages/store-product/*（原 src/native 门店商品）
│   └── 交易          pages/subpackage/transaction/* · 订单中心
└── 线上客户网络
    ├── 客户          客户列表 / 客群 / 群聊 / 群发 · pages/subpackage/groupchat/* · 员工列表
    ├── 素材          subpages/source/* · subpages/content/* · subpages/channel/*
    ├── 卡券          pages/subpackage/coupons/* · 兑换券中心 · 原生优惠券（并入券模板）
    └── 接龙          subpages/activitys/*
60 公共选择页与组件  compon/*（员工 / 标签 / 类型 / 分类 / 动态）· 组件库 · 设计令牌
```

## 二 · 节点与原路由

「可达」为脚本静态可达并经人工核实的 Taro 页数（过度近似：注释里的路由也算，最终以各节点「原页面去向」为准）；逐页清单见 [全量页面表](../99-appendix/page-map-all.md)。

{cols: 18% 42% 8% auto}

| 节点 | 原路由 | 可达 | 重构后原生页 |
|---|---|---|---|
| [应用壳](app-overview.md) | `main/index`、`pages/page-tabBar`、`attachment/attachment-edit`、`success`、`template/template-list`、`template/template-manage-list`、`secondMenu`、`sidebar/bind-desk/batch-add`、`…/poster` | 9 | 5（壳 + 4 工具页）；A17 保留则 +2 |
| [首页 Tab](../10-tab-home/home-overview.md) | `pages/index/me`、`pages/index/guide` | 2 | 2（`pages/me/index`、`pages/guide/index`，主包） |
| 互联 Tab | `subpages/connect/*` 19、`subpages/union/union-add` | 20 | 见节点架构页 |
| 客户 Tab | `subpages/customer/` 下 seller-detail、user-detail、user-detail-new、user-detail-activity-list、user-detail-event-list、customer-field、customer-followup、follower-list、customer-edit；`market/market-list`、`market/market-pay` | 11 | 见节点架构页（两套客户列表合并为一个组件） |
| 数据 Tab | 无路由（Tab 组件 `pages/data`） | 0 | 0 |
| 管理 Tab | 无路由（Tab 组件 `pages/tool`） | 0 | 0 |
| 管理 › 企业管理 | `subpages/management/*` 7、`subpages/team/*` 11、`roles/roles-list` | 19 | 见节点（团队整套去留见 A3） |
| 管理 › 安全中心 | `pages/subpackage/safety-center/*` | 6 | 见节点 |
| 管理 › 标签中心 | `pages/subpackage/tag/*`（`tag-select-list` 并入公共 tag-picker） | 10 | 见节点 |
| 管理 › 商务中心 | `pages/subpackage/business-center/*` | 7 | 见节点 |
| 管理 › 上下游 | `subpages/stream/*` | 16 | 见节点 |
| 管理 › 任务 | `subpages/task/*` 37；原首页模块 7 页：`calendar/action-edit`（→ `subpages/task/action-edit`，从计划详情进入）、`star-maps/pages/task/addItem`（→ `subpages/task/attachment-item`）、`calendar/action-record` `action-detail`（A9 不恢复）、`subpages/mission/…/enclosure-setting`、`subpacket/task/task-form/*` 2 页（调用在注释里） | 44 | 见节点（旧台账 22 + 新增动作 + 附件项） |
| 管理 › 铺位 | `subpages/poi/*` | 11 | 见节点（铺位 / 点位命名见 C5） |
| 管理 › 门店 | `subpages/shop/*` 29、`place/place-list` `place-edit`、`subpages/search-city`、原生 `assistantShopList` | 33 | 见节点（选门店并入 `subpages/shop/picker`） |
| 管理 › 门店号 | `subpages/ip/*` | 20 | 见节点 |
| 管理 › 设备 | `subpages/equipment/*` | 14 | 见节点 |
| 管理 › 商品 | `subpages/product/*` 13；原生 `navigator` `product` `productAdd` `productUnitChoice` `productNorm` `productAttr` `catalogs_ta` 7 | 20 | 原生 7 页 → `pages/store-product/{list,form,catalog}`；其余见节点 |
| 管理 › 交易 | `pages/subpackage/transaction/*` 7、`order/order-list` | 8 | 见节点 |
| 管理 › 客户 | `subpages/customer/` 下 index、customer-list、clientele、clientele-group-list、clientele-select-list、groupchat-detail、inspection-template-list、inspection-template-edit、customer-base、customer-limit；`groupchat/*` 4、`employee/employee-list` | 15 | 见节点 |
| 管理 › 素材 | `subpages/source/*` 13、`subpages/content/*` 13、`subpages/channel/*` 11 | 37 | 见节点（旧台账合并后 13） |
| 管理 › 卡券 | `pages/subpackage/coupons/*` 10、`coupon/coupon-list`、原生 `couponList` `createCoupon` | 13 | 见节点（原生两页并入券模板列表 / 表单） |
| 管理 › 接龙 | `subpages/activitys/*` | 14 | 见节点 |
| [公共选择页与组件](../60-common/comp-overview.md) | `compon/*` 12 | 12 | 6（`compon/staff-picker` `tag-picker` `type-list` `type-form` `catalog-list` `trends-list`） |
| **合计** | | **341** | 已定：应用壳 5 · 首页 2 · 商品原生 3 · 公共 6；其余待节点给出 |

## 三 · 不可达与排除

{cols: 24% auto}

| 类别 | 说明 |
|---|---|
| 应用壳排除 | `main/two`（原生 tabBar 占位死页）· `pages/me/index`（仅非企业微信，A1）· 原生 `productUnitEdit` `productAdd_ta` · `pages/subpackage/sidebar/` 下 12 页（入口在注释或未登记页里） |
| 公共排除 | `compon/shop-new-select`（入口不可达）· `compon/list/type-base-list`（入口全在注释里，能力并入 type-list） |
| 各节点不可达 | 由各节点「原页面去向」逐页说明 |
| 未归属 17 页 | 路由前缀不属任何节点且无入口：答题奖励、到期列表、客诉 3 页、旧分类 2 页、活码海报、旧 data 4 页、企业客户联系密钥、旧素材 2 页、旧海报 2 页——不重构 |
| 未注册但被引用的路由 | `/pages/index/index`、`/pages/install/index`、`/pages/manager/corp-secret/index`、`/pages/peoplePackage/peoplePackage-edit/index`、`catalogAdd_ta` 等；按各节点重构调整处理（如 1023 改弹窗） |

## 四 · 原生分包方案

**原则：未合并的页沿用原路由；合并后的页用新路由，旧路由不登记、调用方同步改。路由集中在各分包 `routes.js` 常量里，页面不手写路径字符串。** 微信允许分包 root 取更深一级目录，所以把 Taro 版 107 页的 `pages/subpackage` 拆成多个兄弟分包（root 之间不能嵌套）。

{cols: 22% auto}

| 决策 | 内容 |
|---|---|
| 主包 | `pages/page-tabBar/index`（`pages[0]`）、`pages/me/index`、`pages/guide/index`；Tab 组件放 `components/tab-*`（不能放进任何分包 root 下，主包不能引用分包文件） |
| 主包公共代码 | `utils/`（request、login、seller、env、wx、upload、nav、storage-keys、code-map）、`components/`（基础组件 P0）、`contactPlugin` |
| echarts | `ec-canvas` + 裁剪版 echarts 单独成分包，数据 Tab 等用分包异步化（`componentPlaceholder`）引用 |
| taro-ui | 不引入；按公共节点组件台账自建，Vant Weapp 只按需引 5 个 |
| 一个 root 跨两个节点 | `subpages/customer` 同时承载客户 Tab 与管理 › 客户的页面，分包按目录不按节点，登记在客户 Tab 行 |
| 预下载 | 壳 `preloadRule` 只预下载 `pkg-comp`（选择页高频），总量 ≤ 2MB |
| 按需注入 | `lazyCodeLoading: "requiredComponents"` |
| 原生页 | `src/native` 不整目录搬：商品链重写为 `pages/store-product/*`，券页并入卡券，只迁错误码表与商品常量 |

### 4.1 分包清单

页数：应用壳、商品（store-product）、任务（日历）、公共四处已按重构后页面；其余仍为 Taro 可达页数，待节点给出重构后清单后重生成。

{cols: 22% 22% 40% auto}

| 节点 | 分包名 | root | 页数 |
|---|---|---|---|
| 应用壳 | pkg-app-attach | `pages/subpackage/attachment` | 1 |
| 应用壳 | pkg-app-success | `pages/subpackage/success` | 1 |
| 应用壳 | pkg-app-template | `pages/subpackage/template` | 1 |
| 应用壳 | pkg-app-menu | `pages/subpackage/secondMenu` | 1 |
| 互联 Tab | pkg-ic-connect | `subpages/connect` | 19 |
| 互联 Tab | pkg-ic-union | `subpages/union` | 1 |
| 客户 Tab | pkg-cus | `subpages/customer` | 19 |
| 客户 Tab | pkg-cus-market | `pages/subpackage/market` | 2 |
| 管理 › 企业管理 | pkg-ent-mgmt | `subpages/management` | 7 |
| 管理 › 企业管理 | pkg-ent-team | `subpages/team` | 11 |
| 管理 › 企业管理 | pkg-ent-roles | `pages/subpackage/roles` | 1 |
| 管理 › 安全中心 | pkg-ent-safety | `pages/subpackage/safety-center` | 6 |
| 管理 › 标签中心 | pkg-ent-tag | `pages/subpackage/tag` | 10 |
| 管理 › 商务中心 | pkg-ent-biz | `pages/subpackage/business-center` | 7 |
| 管理 › 上下游 | pkg-ic-stream | `subpages/stream` | 16 |
| 管理 › 任务 | pkg-task | `subpages/task` | 38 |
| 管理 › 任务 | pkg-task-cal | `pages/subpackage/calendar` | 1 |
| 管理 › 铺位 | pkg-shop-poi | `subpages/poi` | 11 |
| 管理 › 门店 | pkg-shop | `subpages/shop` | 29 |
| 管理 › 门店 | pkg-shop-place | `pages/subpackage/place` | 2 |
| 管理 › 门店号 | pkg-ip | `subpages/ip` | 20 |
| 管理 › 设备 | pkg-equipment | `subpages/equipment` | 14 |
| 管理 › 商品 | pkg-com-product | `subpages/product` | 13 |
| 管理 › 商品 | pkg-store-product | `pages/store-product` | 3 |
| 管理 › 交易 | pkg-com-trans | `pages/subpackage/transaction` | 7 |
| 管理 › 交易 | pkg-cus-order | `pages/subpackage/order` | 1 |
| 管理 › 客户 | pkg-cus-groupchat | `pages/subpackage/groupchat` | 4 |
| 管理 › 客户 | pkg-cus-employee | `pages/subpackage/employee` | 1 |
| 管理 › 素材 | pkg-cnt-source | `subpages/source` | 13 |
| 管理 › 素材 | pkg-cnt-content | `subpages/content` | 13 |
| 管理 › 素材 | pkg-cnt-channel | `subpages/channel` | 11 |
| 管理 › 卡券 | pkg-com-coupons | `pages/subpackage/coupons` | 10 |
| 管理 › 卡券 | pkg-cus-coupon | `pages/subpackage/coupon` | 1 |
| 管理 › 接龙 | pkg-com-activitys | `subpages/activitys` | 14 |
| 公共选择页与组件 | pkg-comp | `compon` | 6 |
| **合计 35 个分包** | | | **315** |
### 4.2 体积预算

{cols: 22% 16% auto}

| 项 | 上限 | 预估与对策 |
|---|---|---|
| 主包 | 2MB | 壳 + 2 页 + 5 个 Tab 组件 + utils + 基础组件 + contactPlugin；图表走异步分包；原生落地后实测 |
| 单个分包 | 2MB | 最大候选：`subpages/task`（38 页）、`subpages/shop`（29 页）、`subpages/ip`（20 页，含门店号设计器）；超限按二级目录再拆 |
| 总包 | 20MB | 图片一律走 CDN，不进包 |
| 预下载 | 每页 ≤ 2MB | 壳只预下载 `pkg-comp` |

## 五 · app.json 草案

> 由第二节生成：主包 3 页，分包每行一个；应用壳、首页、商品原生页、公共、任务日历已换成重构后页面，其余仍为 Taro 可达清单；不声明 `tabBar`（自绘底栏）；默认标题「飞冰互联」。节点给出重构后页面清单后重新生成。

```json
{
  "pages": ["pages/page-tabBar/index", "pages/me/index", "pages/guide/index"],
  "subPackages": [
    {"root":"pages/subpackage/attachment","name":"pkg-app-attach","pages":["attachment-edit/index"]},
    {"root":"pages/subpackage/success","name":"pkg-app-success","pages":["index"]},
    {"root":"pages/subpackage/template","name":"pkg-app-template","pages":["index"]},
    {"root":"pages/subpackage/secondMenu","name":"pkg-app-menu","pages":["index"]},
    {"root":"subpages/connect","name":"pkg-ic-connect","pages":["connect-list/index","connect-edit/index","connect-detail/index","connect-introduce/index","connect-data-radar/index","connect-partners-list/index","connect-partners-school/index","connect-customer-list/index","connect-growth-manage/index","connect-permission-manage/index","connect-clue/index","connect-development/index","connect-content/index","connect-apply-list/index","connect-market/index","connect-report-list/index","connect-report-edit/index","connect-investment/index","connect-plan/index"]},
    {"root":"subpages/union","name":"pkg-ic-union","pages":["union-add/index"]},
    {"root":"subpages/customer","name":"pkg-cus","pages":["seller-detail/index","user-detail/index","user-detail-new/index","user-detail-activity-list/index","user-detail-event-list/index","customer-field/index","customer-followup/index","follower-list/index","groupchat-detail/index","inspection-template-list/index","inspection-template-edit/index","customer-edit/index","customer-base/index","customer-limit/index","index","customer-list/index","clientele/index","clientele-group-list/index","clientele-select-list/index"]},
    {"root":"pages/subpackage/market","name":"pkg-cus-market","pages":["market-list/index","market-pay/index"]},
    {"root":"subpages/management","name":"pkg-ent-mgmt","pages":["index","manage-rule/index","manage-role/index","addressbook/index","safty-list/index","manageapp/index","usenode/index"]},
    {"root":"subpages/team","name":"pkg-ent-team","pages":["team-list/index","team-rule/index","shopTeam-detail/index","team-rule-edit/index","team-template-edit/index","team-select-list/index","team-manage-list/index","manageTeam-detail/index","team-staff-list/index","team-manage-staff-list/index","team-invite-member/index"]},
    {"root":"pages/subpackage/roles","name":"pkg-ent-roles","pages":["roles-list/index"]},
    {"root":"pages/subpackage/safety-center","name":"pkg-ent-safety","pages":["index","role-list/index","rule-list/index","role-rule/index","app-manage/index","author-manage/index"]},
    {"root":"pages/subpackage/tag","name":"pkg-ent-tag","pages":["index","tag-list/index","tag-add/index","tag-info/index","tag-statis/index","tag-group-list/index","tag-group-edit/index","tag-select-list/index","tag-rule/index","tag-rule-edit/index"]},
    {"root":"pages/subpackage/business-center","name":"pkg-ent-biz","pages":["index","seat/index","serviceshop/index","shoplist/index","refund-list/index","shopall-list/index","shop-seatlist/index"]},
    {"root":"subpages/stream","name":"pkg-ic-stream","pages":["index","stream-list/index","stream-detail/index","stream-seller-list/index","stream-seller-detail/index","stream-type/index","stream-add/index","template-select-list/index","staff-select-list/index","pos-add/index","seller-type/index","stream-group-list/index","stream-select-list/index","template-group-list-merchant/index","merchant-select-list/index","group-select-list/index"]},
    {"root":"subpages/task","name":"pkg-task","pages":["index","addTime/index","task-export/index","plan-staff-list/index","template-group-list/index","task-list/index","task-sublist/index","task-edit/index","task-group-list/index","task-addAndEdit/index","task-sudiAddAndEdit/index","plan-addAndEdit/index","task-select-list/index","task-template-edit/index","task-template-list/index","task-choose-list/index","task-detail/index","task-detail-b/index","task-package-detail/index","task-package-context/index","plan-list/index","plan-edit/index","plan-template-edit/index","plan-group-list/index","plan-form-item/index","plan-add/index","plan-detail/index","plan-task-list/index","planInfo-detail/index","plan-group/index","task-form/index","task-form/registration-form-setting/index","task-form/shop-address/index","task-risk-list/index","inspection/index","inspection/registration-form-setting/index","group-select-list/index","attachment-item/index"]},
    {"root":"pages/subpackage/calendar","name":"pkg-task-cal","pages":["action-edit/index"]},
    {"root":"subpages/poi","name":"pkg-shop-poi","pages":["index","poi-list/index","poi-edit/index","poi-detail/index","pob-list/index","pob-detail/index","template-group-list/index","template-select-list/index","radio-list/index","pob-from/index","cert-from/index"]},
    {"root":"subpages/shop","name":"pkg-shop","pages":["index","shop-list/index","shop-template-edit/index","shop-detail/index","shop-edit/index","shop-rule/index","shop-rule-edit/index","shop-tag-info/index","group-tag-list/index","defined-tag-list/index","defined-shopTag-list/index","tag-detail/index","shop-city-list/index","shop-select-list/index","shop-staff-list/index","shop-event-list/index","shop-group-configuration/index","shop-select-configuration/index","shop-group-setup/index","shop-checked/index","shop-money-list/index","shop-ranking/index","shop-task-ranking/index","shop-info/index","definedtag-info/index","shop-group-list/index","shop-grid-list/index","shop-grid-select-list/index","group-select-list/index"]},
    {"root":"pages/subpackage/place","name":"pkg-shop-place","pages":["place-list/index","place-edit/index"]},
    {"root":"subpages/ip","name":"pkg-ip","pages":["index","ip-all-list/index","ip-detail/index","ip-edit/index","ip-event-list/index","ip-group-list/index","ip-group-select-list/index","ip-info/index","ip-template-design/index","ip-template-edit/index","ip-template-list/index","ip-template-preview/index","ip-tableStickers-list/index","ip-tableStickers-preview/index","ip-tableStickers-edit/index","ip-select-list/index","ip-poster-list/index","ip-tableTemplate-list/index","ip-template-group-list/index","ip-tableTemplate-edit/index"]},
    {"root":"subpages/equipment","name":"pkg-equipment","pages":["index","equipment-list/index","equipment-info/index","equipment-edit/index","equipment-template-list/index","equipment-template-edit/index","inspection-template-list/index","inspection-template-edit/index","equipment-inspection/index","equipment-inspection-record/index","equipment-inspection-info/index","equipment-group-list/index","equipment-select-list/index","group-select-list/index"]},
    {"root":"subpages/product","name":"pkg-com-product","pages":["index","product-list/index","product-list-new/index","product-edit/index","product-edit-new/index","product-detail/index","product-info/index","product-template-edit/index","product-template-list-new/index","product-shop-list/index","product-select-list/index","template-group-list-product/index","group-select-list/index"]},
    {"root":"pages/store-product","name":"pkg-store-product","pages":["list/index","form/index","catalog/index"]},
    {"root":"pages/subpackage/transaction","name":"pkg-com-trans","pages":["index","transaction-rule/index","transaction-rule-edit/index","transaction-detail/index","transaction-refund/index","transaction-refund-request/index","new-list/index"]},
    {"root":"pages/subpackage/order","name":"pkg-cus-order","pages":["order-list/index"]},
    {"root":"pages/subpackage/groupchat","name":"pkg-cus-groupchat","pages":["groupchat-list/index","groupchat-detail/index","groupchat-template-list/index","groupchat-template-edit/index"]},
    {"root":"pages/subpackage/employee","name":"pkg-cus-employee","pages":["employee-list/index"]},
    {"root":"subpages/source","name":"pkg-cnt-source","pages":["index","source-list/index","source-detail/index","source-detail-two/index","source-detail-yxdt/index","source-create/index","content-depot-list/index","source-detailXin/index","source-content-select/index","source-qw2-create/index","source-product-update/index","source-select-list/index","source-wxVideo/index"]},
    {"root":"subpages/content","name":"pkg-cnt-content","pages":["content-create/index","content-group-list/index","content-groupnrk-list/index","content-groupsc-list/index","content-select-list/index","content-select-list-two/index","content-select-listnrk/index","content-select-listsc/index","content-select-listsp-two/index","notice-detail/index","content-staff-list/index","group-select-list/index","content-select-list-source/index"]},
    {"root":"subpages/channel","name":"pkg-cnt-channel","pages":["channel-list/index","channel-detail/index","channel-new-list/index","channel-group-list/index","channel-create/index","channel-two-list/index","channel-chi-list/index","channel-chitwo-list/index","channel-grouping-list/index","channelgrouping-select-list/index","channel-update/index"]},
    {"root":"pages/subpackage/coupons","name":"pkg-com-coupons","pages":["index","coupons-rule/index","coupons-list/index","coupons-detail/index","coupons-rule-edit/index","coupons-template-edit/index","coupons-template-list/index","coupons-edit/index","template-group-list/index","coupons-select-list/index"]},
    {"root":"pages/subpackage/coupon","name":"pkg-cus-coupon","pages":["coupon-list/index"]},
    {"root":"subpages/activitys","name":"pkg-com-activitys","pages":["index","activitys-list/index","activitys-list-two/index","activitys-rule/index","activitys-detail/index","activitys-rule-edit/index","activitys-template-edit/index","activitys-turnplate-edit/index","activitys-list-new/index","activitys-manage-list/index","activitys-info/index","template-group-list/index","activitys-select-list/index","group-select-list/index"]},
    {"root":"compon","name":"pkg-comp","pages":["staff-picker/index","tag-picker/index","type-list/index","type-form/index","catalog-list/index","trends-list/index"]}
  ],
  "preloadRule": {"pages/page-tabBar/index":{"network":"all","packages":["pkg-comp"]}},
  "window": {"backgroundTextStyle":"light","navigationBarBackgroundColor":"#fff","navigationBarTitleText":"飞冰互联","navigationBarTextStyle":"black"},
  "permission": {"scope.userLocation":{"desc":"您的位置信息将用于添加收货地址"}},
  "requiredPrivateInfos": ["chooseLocation","getLocation"],
  "plugins": {"contactPlugin":{"version":"2.2.5","provider":"wx5917c8c26f85c588"}},
  "lazyCodeLoading": "requiredComponents",
  "style": "v2",
  "sitemapLocation": "sitemap.json"
}```

{cols: 30% auto}

| 与 Taro 版 app.config 的差异 | 原因 |
|---|---|
| 去掉 `tabBar`（custom，两项占位） | 壳自绘底栏；`main/two` 不再需要 |
| 壳从分包移到主包作 `pages[0]`，闪屏取消；「我的」与服务指引进主包 | 首屏少一次 redirect 与一次分包下载 |
| `pages/subpackage` 拆成多个子 root | 单包体积可控；未合并页路由不变 |
| 只登记可达页 | 不可达 114 页不进包（Taro 版登记 455） |
| 不再有 `native` 分包；首页模块的 `star-maps` / `subpacket` / `mission` 分包去掉 | 原生商品链重写、券页并入卡券；附件项归任务 `attachment-item`；其余不可达 |
| 开启 `lazyCodeLoading` | 按需注入，降低启动耗时 |
| 保留 `permission`、`requiredPrivateInfos`、`plugins.contactPlugin` | 定位与企业微信开放数据仍需要 |

## 六 · 待确认与规划

{cols: 6% auto}

| # | 事项 |
|---|---|
| A1 | [[待确认: 普通微信链路（应用商城、我的）做到哪。建议默认：只做「直接进应用商城」，`pages/me/index` 不回到可达清单]] |
| A17 | [[待确认: 桌台码 / 海报模版两页是否保留。建议默认：不做，不进 app.json]] |
| — | [[规划: 各节点给出「重构后原生页」后回填第二节，并以重构后页面清单重生成 app.json 与 routes.js（写一个 gen-app-json.js，避免手工漂移）]] |
| — | [[规划: 原生工程实测主包与最大分包体积，回填 4.2]] |
