---
title: 功能对齐台账
subtitle: 老页面逐页对新页面 · 接口与跳转覆盖 · 脚本生成 + 人工状态（tools/parity/scan.mjs）
audience: internal
state: 草案
updated: 2026-12-09
sources: [tools/parity/scan.mjs, tools/parity/out/inventory.json, tools/parity/manual.json, docs/design/99-appendix/page-map-all.md, docs/design/*/*-architecture.md, src/app.config.ts, taro-base/services/**, miniprogram/services/*.js]
---

> **一分钟读懂**
> **① 这页答什么** —— 老版每个页面的接口与跳转，在承接它的新页面里有没有；缺的是真缺、挪到别的页，还是有意不做。
> **② 总数** —— 老页面 460（范围内 259，已映射 256）；范围内接口 992 条，覆盖 643、缺失 349（其中 289 条已在别的新页）；跳转 649 条，覆盖 501、缺失 148。
> **③ 怎么读** —— 「缺失接口」后缀 `→ 已在 X` = 接口在别的新页面用到（多为拆页 / 合并，核一下即可）；`≈ Y` = 承接页有路径相近的接口（参数位不同），需人工判断。接口按「方法 + 归一路径」比对，`SC:` = `/sc/v1/sellers/{sellerId}`。
> **④ 状态列** —— 人工填写：`待核` / `已对齐` / `有意不做（决策号）` / `缺口`。可直接改本页表格或 `tools/parity/manual.json`，重跑 `node tools/parity/scan.mjs` 不会冲掉。
> **⑤ 精度** —— 静态 + 沙箱探测，接口只认能确定的；无法静态确定的记为 unresolved（见 inventory.json），不猜。已知误差见文末。

## 一 · 按模块汇总

{cols: 24% 10% 22% 22% auto}

| 模块 | 页面（范围内） | 接口 老 / 覆盖 / 缺失 | 跳转 老 / 覆盖 / 缺失 | 未映射 |
|---|---|---|---|---|
| 应用壳 | 7 | 2 / 2 / 0 | 4 / 3 / 1 |  |
| 首页 Tab | 3 | 8 / 8 / 0 | 10 / 10 / 0 |  |
| 互联 Tab | 14 | 36 / 31 / 5 | 18 / 17 / 1 |  |
| 客户 Tab | 20 | 79 / 57 / 22 | 39 / 33 / 6 |  |
| 数据 Tab | 1 | 23 / 18 / 5 | 1 / 1 / 0 |  |
| 管理 Tab | 1 | 0 / 0 / 0 | 21 / 17 / 4 |  |
| 管理 › 企业管理 | 9 | 35 / 4 / 31 | 20 / 7 / 13 |  |
| 管理 › 安全中心 | 6 | 34 / 0 / 34 | 12 / 5 / 7 |  |
| 管理 › 标签中心 | 7 | 18 / 17 / 1 | 11 / 8 / 3 | 1 |
| 管理 › 商务中心 | 7 | 40 / 12 / 28 | 23 / 9 / 14 |  |
| 管理 › 上下游 | 14 | 73 / 51 / 22 | 47 / 34 / 13 | 2 |
| 管理 › 任务 | 25 | 124 / 88 / 36 | 74 / 66 / 8 |  |
| 管理 › 铺位 | 7 | 53 / 22 / 31 | 60 / 28 / 32 |  |
| 管理 › 门店 | 24 | 108 / 78 / 30 | 55 / 52 / 3 |  |
| 管理 › 门店号 | 16 | 49 / 31 / 18 | 41 / 31 / 10 |  |
| 管理 › 设备 | 12 | 37 / 26 / 11 | 28 / 22 / 6 |  |
| 管理 › 商品 | 23 | 80 / 45 / 35 | 44 / 36 / 8 |  |
| 管理 › 交易 | 4 | 13 / 5 / 8 | 7 / 7 / 0 |  |
| 管理 › 客户 | 4 | 10 / 9 / 1 | 4 / 3 / 1 |  |
| 管理 › 素材 | 31 | 115 / 99 / 16 | 84 / 73 / 11 |  |
| 管理 › 卡券 | 7 | 17 / 14 / 3 | 20 / 15 / 5 |  |
| 管理 › 接龙 | 5 | 20 / 8 / 12 | 16 / 14 / 2 |  |
| 公共选择页与组件 | 12 | 18 / 18 / 0 | 10 / 10 / 0 |  |

## 二 · 应用壳

页面 7 · 接口 老 2 / 覆盖 2 / 缺失 0 · 跳转 老 4 / 覆盖 3 / 缺失 1

{cols: 17% 15% 7% 24% 7% 18% auto}

| 老页面 | 新页面 | 接口 覆盖/总数 | 缺失接口 | 跳转 覆盖/总数 | 缺失跳转 | 状态 |
|---|---|---|---|---|---|---|
| `main/index/index` | `pages/page-tabBar/index` | 0/0 | — | 1/1 | — | 已对齐 |
| `pages/page-tabBar/index` | `pages/page-tabBar/index` | 0/0 | — | 0/0 | — | 已对齐 |
| `pages/subpackage/attachment/attachment-edit/index` | `pages/subpackage/attachment/attachment-edit/index` | 0/0 | — | 0/0 | — | 已对齐 |
| `pages/subpackage/secondMenu/index` | `pages/subpackage/secondMenu/index` | 0/0 | — | 0/0 | — | 已对齐 |
| `pages/subpackage/success/index` | `pages/subpackage/success/index` | 0/0 | — | 1/2 | `subpages/product/product-list/index` | 已对齐 |
| `pages/subpackage/template/template-list/index` | `pages/subpackage/template/index` | 1/1 | — | 0/0 | — | 已对齐 |
| `pages/subpackage/template/template-manage-list/index` | `pages/subpackage/template/index` | 1/1 | — | 1/1 | — | 已对齐 |

## 三 · 首页 Tab

页面 3 · 接口 老 8 / 覆盖 8 / 缺失 0 · 跳转 老 10 / 覆盖 10 / 缺失 0

{cols: 17% 15% 7% 24% 7% 18% auto}

| 老页面 | 新页面 | 接口 覆盖/总数 | 缺失接口 | 跳转 覆盖/总数 | 缺失跳转 | 状态 |
|---|---|---|---|---|---|---|
| `[tab] pages/index` | `components/tab-home` | 7/7 | — | 8/8 | — | 已对齐 |
| `pages/index/guide/index` | `pages/me/index` · `pages/guide/index` | 1/1 | — | 0/0 | — | 已对齐 |
| `pages/index/me/index` | `pages/me/index` · `pages/guide/index` | 0/0 | — | 2/2 | — | 已对齐 |

## 四 · 互联 Tab

页面 14 · 接口 老 36 / 覆盖 31 / 缺失 5 · 跳转 老 18 / 覆盖 17 / 缺失 1

{cols: 17% 15% 7% 24% 7% 18% auto}

| 老页面 | 新页面 | 接口 覆盖/总数 | 缺失接口 | 跳转 覆盖/总数 | 缺失跳转 | 状态 |
|---|---|---|---|---|---|---|
| `[tab] pages/space` | `components/tab-connect` | 1/3 | `GET SC2:/activities → 已在 customer/user-detail 等 6 页` · `GET MC:/activities → 已在 subpages/activitys 等 2 页` | 2/2 | — | 已对齐 |
| `subpages/connect/connect-apply-list/index` | `subpages/connect/connect-apply-list/index` | 2/2 | — | 0/0 | — | 已对齐 |
| `subpages/connect/connect-customer-list/index` | `subpages/connect/member-list/index` | 1/2 | `POST SC:/partners/{}/metadata → 已在 connect/connect-apply-list 等 2 页` | 1/1 | — | 已对齐 |
| `subpages/connect/connect-data-radar/index` | `subpages/connect/connect-data-radar/index` | 0/0 | — | 0/0 | — | 已对齐 |
| `subpages/connect/connect-detail/index` | `subpages/connect/connect-detail/index` | 6/7 | `POST XC:/miniapps/{}/qr-codes/unlimit ≈ XC:/miniapps/wx457323d79650a0cb/qr-codes/unlimit` | 10/10 | — | 已对齐 |
| `subpages/connect/connect-edit/index` | `subpages/connect/connect-edit/index` | 5/5 | — | 0/0 | — | 已对齐 |
| `subpages/connect/connect-introduce/index` | `subpages/connect/connect-introduce/index` | 1/1 | — | 0/0 | — | 已对齐 |
| `subpages/connect/connect-investment/index` | `subpages/connect/connect-investment/index` | 1/1 | — | 1/1 | — | 已对齐 |
| `subpages/connect/connect-market/index` | `subpages/connect/connect-market/index` | 1/1 | — | 0/1 | `subpages/product/product-detail/index` | 已对齐 |
| `subpages/connect/connect-partners-list/index` | `subpages/connect/member-list/index` | 1/2 | `POST SC:/partners/{}/metadata → 已在 connect/connect-apply-list 等 2 页` | 1/1 | — | 已对齐 |
| `subpages/connect/connect-partners-school/index` | `subpages/connect/connect-partners-school/index` | 1/1 | — | 1/1 | — | 已对齐 |
| `subpages/connect/connect-plan/index` | `subpages/connect/connect-plan/index` | 2/2 | — | 0/0 | — | 已对齐 |
| `subpages/connect/connect-report-edit/index` | `subpages/connect/connect-report-edit/index` | 8/8 | — | 0/0 | — | 已对齐 |
| `subpages/connect/connect-report-list/index` | `subpages/connect/connect-report-list/index` | 1/1 | — | 1/1 | — | 已对齐 |

## 五 · 客户 Tab

页面 20 · 接口 老 79 / 覆盖 57 / 缺失 22 · 跳转 老 39 / 覆盖 33 / 缺失 6

{cols: 17% 15% 7% 24% 7% 18% auto}

| 老页面 | 新页面 | 接口 覆盖/总数 | 缺失接口 | 跳转 覆盖/总数 | 缺失跳转 | 状态 |
|---|---|---|---|---|---|---|
| `[tab] pages/customer/customer-list` | `components/tab-customer` | 2/2 | — | 2/2 | — | 已对齐 |
| `pages/subpackage/groupchat/groupchat-detail/index` | `subpages/customer/groupchat-detail/index` | 2/2 | — | 0/0 | — | 已对齐 |
| `subpages/customer/clientele-group-list/index` | `subpages/customer/clientele-group-list/index` | 6/7 | `GET MC:/activities → 已在 subpages/activitys 等 2 页` | 2/2 | — | 已对齐 |
| `subpages/customer/clientele-select-list/index` | `subpages/customer/clientele/index` | 0/1 | `GET MC:/activities → 已在 subpages/activitys 等 2 页` | 0/0 | — | 已对齐 |
| `subpages/customer/clientele/index` | `subpages/customer/clientele/index` | 3/4 | `PUT SC2:/activities/{} → 已在 connect/connect-edit` | 2/3 | `compon/tag/tag-select-list/index` | 已对齐 |
| `subpages/customer/customer-base/index` | `subpages/customer/groupchat-detail/index` | 1/1 | — | 0/0 | — | 已对齐 |
| `subpages/customer/customer-edit/index` | `subpages/customer/customer-edit/index` | 1/1 | — | 0/0 | — | 已对齐 |
| `subpages/customer/customer-field/index` | `subpages/customer/customer-field/index` | 1/1 | — | 0/0 | — | 已对齐 |
| `subpages/customer/customer-followup/index` | `subpages/customer/customer-followup/index` | 1/1 | — | 0/0 | — | 已对齐 |
| `subpages/customer/customer-limit/index` | `subpages/customer/customer-limit/index` | 1/1 | — | 0/0 | — | 已对齐 |
| `subpages/customer/customer-list/index` | `subpages/customer/customer-list/index` | 3/3 | — | 3/3 | — | 已对齐 |
| `subpages/customer/follower-list/index` | `subpages/customer/follower-list/index` | 1/1 | — | 0/0 | — | 已对齐 |
| `subpages/customer/groupchat-detail/index` | `subpages/customer/groupchat-detail/index` | 2/4 | `GET MC:/activities/{} → 已在 connect/connect-detail 等 5 页` · `PUT MC:/activities/{} → 已在 activitys/activitys-list-two 等 3 页` | 3/4 | `compon/tag/tag-select-list/index` | 已对齐 |
| `subpages/customer/index` | `subpages/customer/index/index` | 5/12 | `POST SC:/value/statistics` · `POST SC:/category/statistics` · `POST SC:/LOG/statistics` · `POST SC:/GROUP_CHAT/statistics` · `POST SC:/CUSTOMET_TYPE_PATTERN/statistics` · 等 7 条 | 8/9 | `pages/subpackage/secondMenu/index` | 已对齐 |
| `subpages/customer/inspection-template-list/index` | `subpages/customer/inspection-template-list/index` | 1/1 | — | 1/1 | — | 已对齐 |
| `subpages/customer/seller-detail/index` | `subpages/customer/seller-detail/index` | 6/12 | `GET sc/v1:/sellers → 已在 subpackage/business-center 等 9 页` · `GET SC:/tags → 已在 subpackage/tag 等 6 页` · `PUT SC:/metadata/qyVersion` · `GET CC:/device → 已在 subpages/equipment 等 2 页` · `GET SC:/contents → 已在 subpackage/template 等 34 页` · 等 6 条 | 2/4 | `pages/subpackage/tag/tag-select-list/index` · `subpages/task/task-detail/index` | 缺口 |
| `subpages/customer/user-detail-activity-list/index` | `subpages/customer/record-list/index` | 1/1 | — | 0/0 | — | 已对齐 |
| `subpages/customer/user-detail-event-list/index` | `subpages/customer/record-list/index` | 1/1 | — | 0/0 | — | 已对齐 |
| `subpages/customer/user-detail-new/index` | `subpages/customer/user-detail/index` | 11/14 | `GET SC:/tags → 已在 subpackage/tag 等 6 页` · `GET SC:/me/orders` · `POST XC:/miniapps/{}/qr-codes/unlimit ≈ XC:/miniapps/wx457323d79650a0cb/qr-codes/unlimit` | 8/9 | `native/page/workspace/couponActivity/couponList/couponList` | 已对齐 |
| `subpages/customer/user-detail/index` | `subpages/customer/user-detail/index` | 8/9 | `GET SC:/tags → 已在 subpackage/tag 等 6 页` | 2/2 | — | 已对齐 |

## 六 · 数据 Tab

页面 1 · 接口 老 23 / 覆盖 18 / 缺失 5 · 跳转 老 1 / 覆盖 1 / 缺失 0

{cols: 17% 15% 7% 24% 7% 18% auto}

| 老页面 | 新页面 | 接口 覆盖/总数 | 缺失接口 | 跳转 覆盖/总数 | 缺失跳转 | 状态 |
|---|---|---|---|---|---|---|
| `[tab] pages/data` | `components/tab-data` | 18/23 | `GET SC2:/activities → 已在 customer/user-detail 等 6 页` · `GET /sc/v3/partners → 已在 connect/connect-report-edit 等 2 页` · `POST SC:/vinci_connect_operate_data/statistics → 已在 shop/shop-detail` · `GET BC:/tags/{} → 已在 tag/tag-info` · `POST SC:/connect_private_data/statistics ≈ SC:/{}/statistics` | 1/1 | — | 已对齐 |

## 七 · 管理 Tab

页面 1 · 接口 老 0 / 覆盖 0 / 缺失 0 · 跳转 老 21 / 覆盖 17 / 缺失 4

{cols: 17% 15% 7% 24% 7% 18% auto}

| 老页面 | 新页面 | 接口 覆盖/总数 | 缺失接口 | 跳转 覆盖/总数 | 缺失跳转 | 状态 |
|---|---|---|---|---|---|---|
| `[tab] pages/tool` | `components/tab-manage` | 0/0 | — | 17/21 | `pages/subpackage/groupchat/groupchat-list/index` · `pages/subpackage/groupchat/groupchat-template-list/index` · `pages/subpackage/roles/roles-type-list/index` · `subpages/customer/customer-limit/index` | 已对齐 |

## 八 · 管理 › 企业管理

页面 9 · 接口 老 35 / 覆盖 4 / 缺失 31 · 跳转 老 20 / 覆盖 7 / 缺失 13

{cols: 17% 15% 7% 24% 7% 18% auto}

| 老页面 | 新页面 | 接口 覆盖/总数 | 缺失接口 | 跳转 覆盖/总数 | 缺失跳转 | 状态 |
|---|---|---|---|---|---|---|
| `pages/subpackage/roles/roles-list/index` | `subpages/management/role-staff/index` | 3/3 | — | 0/1 | `pages/subpackage/employee/employee-list/index` | 待核 |
| `pages/subpackage/roles/roles-type-list/index` | `subpages/management/manage-role/index` | 0/0 | — | 0/0 | — | 待核 |
| `subpages/management/addressbook/index` | `subpages/management/addressbook/index` | 0/4 | `GET MC2:/tasks → 已在 task/index 等 8 页` · `GET SC:/footprints → 已在 subpages/stream 等 25 页` · `GET MC:/plans → 已在 task/index 等 4 页` · `GET SC:/contents → 已在 subpackage/template 等 34 页` | 0/0 | — | 待核 |
| `subpages/management/index` | `subpages/management/index` | 0/0 | — | 6/7 | `pages/subpackage/tag/tag-info/index` | 待核 |
| `subpages/management/manage-role/index` | `subpages/management/manage-role/index` | 0/4 | `GET MC2:/tasks → 已在 task/index 等 8 页` · `GET SC:/footprints → 已在 subpages/stream 等 25 页` · `GET MC:/plans → 已在 task/index 等 4 页` · `GET SC:/contents → 已在 subpackage/template 等 34 页` | 1/4 | `pages/subpackage/safety-center/app-manage/index` · `pages/subpackage/safety-center/role-rule/index` · `pages/subpackage/secondMenu/index` | 待核 |
| `subpages/management/manage-rule/index` | `subpages/management/manage-rule/index` | 1/10 | `GET SC:/catalogs → 已在 tag/tag-list 等 40 页` · `GET SC:/catalogs/{} → 已在 tag/tag-group-edit 等 11 页` · `DELETE SC:/catalogs/{} → 已在 tag/tag-group-edit 等 13 页` · `PUT SC:/catalogs/{} → 已在 tag/tag-group-edit 等 14 页` · `POST SC:/catalogs → 已在 tag/tag-group-edit 等 15 页` · 等 9 条 | 0/3 | `subpages/task/plan-detail/index` · `subpages/task/task-detail/index` · `subpages/task/task-select-list/index` | 待核 |
| `subpages/management/manageapp/index` | `subpages/management/manageapp/index` | 0/2 | `GET SC:/tags → 已在 subpackage/tag 等 6 页` · `GET SC:/catalogs → 已在 tag/tag-list 等 40 页` | 0/1 | `pages/subpackage/tag/tag-info/index` | 待核 |
| `subpages/management/safty-list/index` | `subpages/management/safty-list/index` | 0/2 | `GET SC:/tags → 已在 subpackage/tag 等 6 页` · `GET SC:/catalogs → 已在 tag/tag-list 等 40 页` | 0/3 | `pages/subpackage/tag/tag-info/index` · `subpages/management/manage-role/index` · `subpages/management/manage-rule/index` | 待核 |
| `subpages/management/usenode/index` | `subpages/management/usenode/index` | 0/10 | `GET SC:/coupons → 已在 subpackage/business-center 等 6 页` · `GET SC:/licenses/batch/get/active/info/by/sellerId` · `GET SC:/shops → 已在 business-center/shop-seatlist 等 10 页` · `GET SC:/staffs → 已在 management/manage-rule 等 10 页` · `GET SC:/accounts → 已在 subpackage/business-center` · 等 10 条 | 0/1 | `pages/subpackage/secondMenu/index` | 待核 |

## 九 · 管理 › 安全中心

页面 6 · 接口 老 34 / 覆盖 0 / 缺失 34 · 跳转 老 12 / 覆盖 5 / 缺失 7

{cols: 17% 15% 7% 24% 7% 18% auto}

| 老页面 | 新页面 | 接口 覆盖/总数 | 缺失接口 | 跳转 覆盖/总数 | 缺失跳转 | 状态 |
|---|---|---|---|---|---|---|
| `pages/subpackage/safety-center/app-manage/index` | `pages/subpackage/safety-center/app-manage/index` | 0/10 | `GET SC:/coupons → 已在 subpackage/business-center 等 6 页` · `GET SC:/licenses/batch/get/active/info/by/sellerId` · `GET SC:/shops → 已在 business-center/shop-seatlist 等 10 页` · `GET SC:/staffs → 已在 management/manage-rule 等 10 页` · `GET SC:/accounts → 已在 subpackage/business-center` · 等 10 条 | 1/2 | `pages/subpackage/secondMenu/index` | 待核 |
| `pages/subpackage/safety-center/author-manage/index` | `pages/subpackage/safety-center/author-manage/index` | 0/2 | `GET SC:/tags → 已在 subpackage/tag 等 6 页` · `GET SC:/catalogs → 已在 tag/tag-list 等 40 页` | 0/1 | `pages/subpackage/tag/tag-info/index` | 待核 |
| `pages/subpackage/safety-center/index` | `pages/subpackage/safety-center/index` | 0/4 | `GET MC2:/tasks → 已在 task/index 等 8 页` · `GET SC:/footprints → 已在 subpages/stream 等 25 页` · `GET MC:/plans → 已在 task/index 等 4 页` · `GET SC:/contents → 已在 subpackage/template 等 34 页` | 3/6 | `compon/list/select-type-list/index` · `pages/subpackage/secondMenu/index` · `subpages/task/task-addAndEdit/index` | 待核 |
| `pages/subpackage/safety-center/role-list/index` | `pages/subpackage/safety-center/role-list/index` | 0/8 | `GET SC:/catalogs → 已在 tag/tag-list 等 40 页` · `GET SC:/catalogs/{} → 已在 tag/tag-group-edit 等 11 页` · `DELETE SC:/catalogs/{} → 已在 tag/tag-group-edit 等 13 页` · `PUT SC:/catalogs/{} → 已在 tag/tag-group-edit 等 14 页` · `POST SC:/catalogs → 已在 tag/tag-group-edit 等 15 页` · 等 8 条 | 0/1 | `subpages/content/content-select-list/index` | 待核 |
| `pages/subpackage/safety-center/role-rule/index` | `pages/subpackage/safety-center/role-rule/index` | 0/10 | `GET SC:/coupons → 已在 subpackage/business-center 等 6 页` · `GET SC:/licenses/batch/get/active/info/by/sellerId` · `GET SC:/shops → 已在 business-center/shop-seatlist 等 10 页` · `GET SC:/staffs → 已在 management/manage-rule 等 10 页` · `GET SC:/accounts → 已在 subpackage/business-center` · 等 10 条 | 1/2 | `pages/subpackage/secondMenu/index` | 待核 |
| `pages/subpackage/safety-center/rule-list/index` | `pages/subpackage/safety-center/rule-list/index` | 0/0 | — | 0/0 | — | 待核 |

## 十 · 管理 › 标签中心

页面 7 · 接口 老 18 / 覆盖 17 / 缺失 1 · 跳转 老 11 / 覆盖 8 / 缺失 3

{cols: 17% 15% 7% 24% 7% 18% auto}

| 老页面 | 新页面 | 接口 覆盖/总数 | 缺失接口 | 跳转 覆盖/总数 | 缺失跳转 | 状态 |
|---|---|---|---|---|---|---|
| `pages/subpackage/tag/index` | `pages/subpackage/tag/index` | 1/1 | — | 3/4 | `pages/subpackage/secondMenu/index` | 待核 |
| `pages/subpackage/tag/tag-group-edit/index` | `pages/subpackage/tag/tag-group-edit/index` | 8/8 | — | 0/0 | — | 待核 |
| `pages/subpackage/tag/tag-group-list/index` | `pages/subpackage/tag/tag-list/index` | 2/2 | — | 2/2 | — | 待核 |
| `pages/subpackage/tag/tag-info/index` | `pages/subpackage/tag/tag-info/index` | 2/2 | — | 0/1 | `pages/subpackage/tag/tag-statis/index` | 待核 |
| `pages/subpackage/tag/tag-list/index` | `pages/subpackage/tag/tag-list/index` | 2/2 | — | 2/3 | `subpages/shop/shop-tag-info/index` | 待核 |
| `pages/subpackage/tag/tag-rule/index` | `pages/subpackage/tag/tag-rule/index` | 2/3 | `POST SC:/contents → 已在 ip/ip-template-edit 等 7 页` | 1/1 | — | 待核 |
| `pages/subpackage/tag/tag-statis/index` | **未映射** | 0/0 | — | 0/0 | — | 待核 |

## 十一 · 管理 › 商务中心

页面 7 · 接口 老 40 / 覆盖 12 / 缺失 28 · 跳转 老 23 / 覆盖 9 / 缺失 14

{cols: 17% 15% 7% 24% 7% 18% auto}

| 老页面 | 新页面 | 接口 覆盖/总数 | 缺失接口 | 跳转 覆盖/总数 | 缺失跳转 | 状态 |
|---|---|---|---|---|---|---|
| `pages/subpackage/business-center/index` | `pages/subpackage/business-center/index` | 4/10 | `GET SC:/licenses/batch/get/active/info/by/sellerId` · `GET SC:/shops → 已在 business-center/shop-seatlist 等 10 页` · `GET SC:/staffs → 已在 management/manage-rule 等 10 页` · `POST SC:/vinci_shop_rpt_fb_customer_stat/statistics → 已在 poi/detail 等 4 页` · `GET SC:/tags → 已在 subpackage/tag 等 6 页` · 等 6 条 | 7/8 | `pages/subpackage/secondMenu/index` | 待核 |
| `pages/subpackage/business-center/refund-list/index` | `pages/subpackage/business-center/refund-list/index` | 1/5 | `GET SC:/coupons → 已在 subpackage/business-center 等 6 页` · `GET SC:/shops/count → 已在 business-center/shop-seatlist 等 4 页` · `DELETE SC:/shops/{} → 已在 shop/shop-list 等 2 页` · `GET BC:/tags/{} → 已在 tag/tag-info` | 0/2 | `compon/tag/tag-select-list/index` · `subpages/shop/shop-list/index` | 待核 |
| `pages/subpackage/business-center/seat/index` | `pages/subpackage/business-center/seat/index` | 2/6 | `GET SC:/contents → 已在 subpackage/template 等 34 页` · `GET SC:/shops/count → 已在 business-center/shop-seatlist 等 4 页` · `DELETE SC:/shops/{} → 已在 shop/shop-list 等 2 页` · `GET BC:/tags/{} → 已在 tag/tag-info` | 0/3 | `compon/list/select-type-list/index` · `compon/tag/tag-select-list/index` · `subpages/shop/shop-list/index` | 待核 |
| `pages/subpackage/business-center/serviceshop/index` | `pages/subpackage/business-center/seller-list/index` | 1/6 | `GET SC:/coupons → 已在 subpackage/business-center 等 6 页` · `GET SC:/contents → 已在 subpackage/template 等 34 页` · `GET SC:/shops/count → 已在 business-center/shop-seatlist 等 4 页` · `DELETE SC:/shops/{} → 已在 shop/shop-list 等 2 页` · `GET BC:/tags/{} → 已在 tag/tag-info` | 0/2 | `compon/tag/tag-select-list/index` · `subpages/shop/shop-list/index` | 待核 |
| `pages/subpackage/business-center/shop-seatlist/index` | `pages/subpackage/business-center/shop-seatlist/index` | 2/6 | `GET CC:/device → 已在 subpages/equipment 等 2 页` · `GET SC:/contents → 已在 subpackage/template 等 34 页` · `DELETE SC:/shops/{} → 已在 shop/shop-list 等 2 页` · `GET BC:/tags/{} → 已在 tag/tag-info` | 1/5 | `compon/list/select-type-list/index` · `compon/tag/tag-select-list/index` · `subpages/shop/shop-edit/index` · `subpages/shop/shop-list/index` | 待核 |
| `pages/subpackage/business-center/shopall-list/index` | `pages/subpackage/business-center/shopall-list/index` | 1/1 | — | 1/1 | — | 待核 |
| `pages/subpackage/business-center/shoplist/index` | `pages/subpackage/business-center/seller-list/index` | 1/6 | `GET SC:/coupons → 已在 subpackage/business-center 等 6 页` · `GET SC:/contents → 已在 subpackage/template 等 34 页` · `GET SC:/shops/count → 已在 business-center/shop-seatlist 等 4 页` · `DELETE SC:/shops/{} → 已在 shop/shop-list 等 2 页` · `GET BC:/tags/{} → 已在 tag/tag-info` | 0/2 | `compon/tag/tag-select-list/index` · `subpages/shop/shop-list/index` | 待核 |

## 十二 · 管理 › 上下游

页面 14 · 接口 老 73 / 覆盖 51 / 缺失 22 · 跳转 老 47 / 覆盖 34 / 缺失 13

{cols: 17% 15% 7% 24% 7% 18% auto}

| 老页面 | 新页面 | 接口 覆盖/总数 | 缺失接口 | 跳转 覆盖/总数 | 缺失跳转 | 状态 |
|---|---|---|---|---|---|---|
| `subpages/stream/group-select-list/index` | `subpages/stream/picker/index` | 1/1 | — | 0/0 | — | 待核 |
| `subpages/stream/index` | `subpages/stream/index` | 6/6 | — | 9/11 | `pages/subpackage/secondMenu/index` · `subpages/team/team-invite-member/index` | 待核 |
| `subpages/stream/pos-add/index` | `subpages/stream/pos-add/index` | 3/5 | `GET SC:/ → 已在 subpages/management 等 25 页` · `PUT SC:/ → 已在 stream/group-list 等 3 页` | 1/1 | — | 待核 |
| `subpages/stream/stream-add/index` | `subpages/stream/space-form/index` | 4/5 | `GET SC:/catalogs → 已在 tag/tag-list 等 40 页` | 3/3 | — | 待核 |
| `subpages/stream/stream-detail/index` | `subpages/stream/stream-detail/index` | 4/6 | `GET SC:/spaces → 已在 subpages/stream 等 6 页` · `GET SC:/catalogs → 已在 tag/tag-list 等 40 页` | 8/10 | `pages/subpackage/secondMenu/index` · `subpages/connect/connect-detail/index` | 待核 |
| `subpages/stream/stream-group-list/index` | `subpages/stream/group-list/index` | 8/8 | — | 2/2 | — | 待核 |
| `subpages/stream/stream-list/index` | `subpages/stream/stream-list/index` | 5/5 | — | 4/4 | — | 待核 |
| `subpages/stream/stream-seller-detail/index` | `subpages/stream/stream-seller-detail/index` | 7/8 | `DELETE UC:/teams/{}` | 1/4 | `subpages/connect/connect-detail/index` · `subpages/shop/shop-detail/index` · `subpages/shop/shop-edit/index` | 待核 |
| `subpages/stream/stream-seller-list/index` | `subpages/stream/stream-seller-list/index` | 2/4 | `GET SC:/catalogs → 已在 tag/tag-list 等 40 页` · `DELETE SC:/` | 3/4 | `subpages/stream/pos-add/index` | 待核 |
| `subpages/stream/template-group-list-merchant/index` | `subpages/stream/group-list/index` | 7/9 | `GET MC:/plans → 已在 task/index 等 4 页` · `PUT MC:/plans/{} → 已在 task/template-group-list 等 3 页` | 2/4 | `subpages/task/plan-detail/index` · `subpages/task/task-select-list/index` | 待核 |
| `subpages/stream/template-select-list/index` | `subpages/stream/picker/index` | 3/3 | — | 0/0 | — | 待核 |
| `subpages/team/team-invite-member/index` | **未映射** | 0/6 | `GET SC:/shops/{} → 已在 poi/detail 等 19 页` · `PUT SC:/shops/{} → 已在 shop/shop-list 等 10 页` · `POST SC:/shops → 已在 shop/shop-edit` · `GET sc/v1:/coupons → 已在 shop/shop-edit` · `PUT sc/v1:/coupons/{}/activate/sellers/{sellerId} → 已在 shop/shop-edit` · 等 6 条 | 0/3 | `compon/tag/tag-select-list/index` · `pages/subpackage/groupchat/groupchat-list/index` · `subpages/shop/defined-tag-list/index` | 待核 |
| `subpages/team/team-staff-list/index` | **未映射** | 0/2 | `GET SC:/shops/{} → 已在 poi/detail 等 19 页` · `PUT SC:/shops/{} → 已在 shop/shop-list 等 10 页` | 0/0 | — | 待核 |
| `subpages/union/union-add/index` | `subpages/stream/space-form/index` | 1/5 | `GET SC:/ → 已在 subpages/management 等 25 页` · `PUT SC:/ → 已在 stream/group-list 等 3 页` · `POST SC:/spaces/{}/add/company → 已在 stream/pos-add` · `GET SC:/catalogs → 已在 tag/tag-list 等 40 页` | 1/1 | — | 待核 |

## 十三 · 管理 › 任务

页面 25 · 接口 老 124 / 覆盖 88 / 缺失 36 · 跳转 老 74 / 覆盖 66 / 缺失 8

{cols: 17% 15% 7% 24% 7% 18% auto}

| 老页面 | 新页面 | 接口 覆盖/总数 | 缺失接口 | 跳转 覆盖/总数 | 缺失跳转 | 状态 |
|---|---|---|---|---|---|---|
| `pages/subpackage/calendar/action-edit/index` | `subpages/task/action-edit/index` | 2/3 | `GET MC:/plans/{} → 已在 task/task-detail 等 4 页` | 1/1 | — | 待核 |
| `star-maps/pages/task/addItem/index` | `subpages/task/attachment-item/index` | 0/0 | — | 0/0 | — | 待核 |
| `subpages/task/addTime/index` | `subpages/task/addTime/index` | 0/0 | — | 0/0 | — | 待核 |
| `subpages/task/group-select-list/index` | `subpages/task/group-select-list/index` | 1/1 | — | 0/0 | — | 待核 |
| `subpages/task/index` | `subpages/task/index/index` | 4/4 | — | 10/11 | `pages/subpackage/secondMenu/index` | 待核 |
| `subpages/task/inspection/index` | `subpages/task/inspection/index` | 4/5 | `GET SC:/count_expect_send → 已在 task/task-addAndEdit` | 2/2 | — | 待核 |
| `subpages/task/inspection/registration-form-setting/index` | `subpages/task/form-field-setting/index` | 0/0 | — | 0/0 | — | 待核 |
| `subpages/task/plan-addAndEdit/index` | `subpages/task/plan-addAndEdit/index` | 4/5 | `GET SC:/count_expect_send → 已在 task/task-addAndEdit` | 2/2 | — | 待核 |
| `subpages/task/plan-detail/index` | `subpages/task/plan-detail/index` | 7/13 | `PUT MC2:/tasks/{}/plannedcatalogs/{}/{}` · `GET MC:/plans/{}/create/plannedCatalog/{} ≈ MC:/plans/{}/create/plannedCatalog/%E9%BB%98%E8%AE%A4%E5%88%86%E7%BB%84` · `DELETE MC:/plans/{}/members/{}` · `POST SC:/fb/data → 已在 task/action-edit 等 8 页` · `GET SC:/catalogs → 已在 tag/tag-list 等 40 页` · 等 6 条 | 9/10 | `subpages/task/task-select-list/index` | 待核 |
| `subpages/task/plan-group/index` | `subpages/task/plan-group/index` | 3/9 | `PUT MC2:/tasks/{}/plannedcatalogs/{}/{} ≈ MC2:/tasks/{}/plannedcatalogs/{}/%7B%7D` · `GET MC:/plans/{} → 已在 task/task-detail 等 4 页` · `DELETE MC:/plans/{}/remove/plannedCatalog/{} ≈ MC:/plans/{}/remove/plannedCatalog/%7B%7D` · `POST MC:/plans/{}/update/plannedCatalog` · `GET MC:/plans/{}/create/plannedCatalog/{}` · 等 6 条 | 2/2 | — | 待核 |
| `subpages/task/plan-list/index` | `subpages/task/plan-list/index` | 5/5 | — | 4/4 | — | 待核 |
| `subpages/task/plan-staff-list/index` | `subpages/task/plan-staff-list/index` | 0/6 | `GET MC:/plans/{} → 已在 task/task-detail 等 4 页` · `DELETE MC:/plans/{}/members/{}` · `POST MC:/plans/{}/members → 已在 task/plan-detail` · `GET MC2:/tasks/{} → 已在 task/task-detail 等 5 页` · `DELETE MC2:/tasks/{}/members/{}` · 等 6 条 | 0/0 | — | 待核 |
| `subpages/task/plan-task-list/index` | `subpages/task/plan-task-list/index` | 0/2 | `GET MC:/tasks → 已在 customer/inspection-template-list` · `GET SC:/contents → 已在 subpackage/template 等 34 页` | 1/1 | — | 待核 |
| `subpages/task/task-addAndEdit/index` | `subpages/task/task-addAndEdit/index` | 9/10 | `PUT MC2:/tasks/{}/plannedcatalogs/{}/{} ≈ MC2:/tasks/{}/plannedcatalogs/{}/%7B%7D` | 5/5 | — | 待核 |
| `subpages/task/task-detail-b/index` | `subpages/task/task-detail/index` | 11/15 | `PUT MC2:/tasks/{}/plannedcatalogs/{}/{} ≈ MC2:/tasks/{}/plannedcatalogs/{}/%7B%7D` · `GET MC:/plans/{}/create/plannedCatalog/{} ≈ MC:/plans/{}/create/plannedCatalog/%7B%7D` · `POST SC:/common_seller_stat/statistics → 已在 subpages/stream 等 6 页` · `GET SC:/contents → 已在 subpackage/template 等 34 页` | 9/10 | `subpages/task/task-export/index` | 待核 |
| `subpages/task/task-detail/index` | `subpages/task/task-detail/index` | 9/11 | `POST SC:/common_seller_stat/statistics → 已在 subpages/stream 等 6 页` · `GET SC:/contents → 已在 subpackage/template 等 34 页` | 8/9 | `subpages/task/task-export/index` | 待核 |
| `subpages/task/task-export/index` | `subpages/task/task-export/index` | 0/0 | — | 0/0 | — | 待核 |
| `subpages/task/task-form/index` | `subpages/task/task-form/index` | 5/5 | — | 4/4 | — | 待核 |
| `subpages/task/task-form/registration-form-setting/index` | `subpages/task/form-field-setting/index` | 0/0 | — | 0/0 | — | 待核 |
| `subpages/task/task-form/shop-address/index` | `subpages/task/shop-address/index` | 0/0 | — | 0/0 | — | 待核 |
| `subpages/task/task-list/index` | `subpages/task/task-list/index` | 7/7 | — | 6/7 | `subpages/task/task-export/index` | 待核 |
| `subpages/task/task-risk-list/index` | `subpages/task/task-risk-list/index` | 4/8 | `GET SC:/catalogs/{} → 已在 tag/tag-group-edit 等 11 页` · `GET SC:/contents → 已在 subpackage/template 等 34 页` · `PUT SC:/contents/{} → 已在 tag/tag-rule 等 12 页` · `DELETE SC:/contents/{} → 已在 ip/ip-template-edit 等 3 页` | 0/1 | `subpages/content/content-select-list/index` | 待核 |
| `subpages/task/task-select-list/index` | `subpages/task/task-select-list/index` | 3/3 | — | 0/0 | — | 待核 |
| `subpages/task/task-sublist/index` | `subpages/task/task-sublist/index` | 1/2 | `GET SC:/contents → 已在 subpackage/template 等 34 页` | 2/2 | — | 待核 |
| `subpages/task/template-group-list/index` | `subpages/task/template-group-list/index` | 9/10 | `GET SC:/contents → 已在 subpackage/template 等 34 页` | 1/3 | `subpages/task/plan-detail/index` · `subpages/task/task-detail/index` | 待核 |

## 十四 · 管理 › 铺位

页面 7 · 接口 老 53 / 覆盖 22 / 缺失 31 · 跳转 老 60 / 覆盖 28 / 缺失 32

{cols: 17% 15% 7% 24% 7% 18% auto}

| 老页面 | 新页面 | 接口 覆盖/总数 | 缺失接口 | 跳转 覆盖/总数 | 缺失跳转 | 状态 |
|---|---|---|---|---|---|---|
| `subpages/poi/index` | `subpages/poi/index` | 3/6 | `POST SC:/vinci_shop_rpt_fb_customer_stat/statistics → 已在 poi/detail 等 4 页` · `POST SC:/vinci_seller_shop_count_stat/statistics → 已在 subpackage/business-center 等 4 页` · `GET SC:/tags → 已在 subpackage/tag 等 6 页` | 9/11 | `pages/subpackage/secondMenu/index` · `pages/subpackage/template/template-list/index` | 待核 |
| `subpages/poi/pob-detail/index` | `subpages/poi/detail` | 3/8 | `PUT SC:/shops/{} → 已在 shop/shop-list 等 10 页` · `POST SC:/places/{}/batch/update/contact` · `GET SC:/pobs/{} → 已在 shop/classify` · `PUT SC:/pobs/{} → 已在 shop/classify` · `DELETE SC:/pobs/{}` | 4/16 | `native/page/workspace/couponActivity/couponList/couponList` · `pages/subpackage/employee/employee-list/index` · `pages/subpackage/groupchat/groupchat-list/index` · `subpages/activitys/activitys-list/index` · 等 12 条 | 待核 |
| `subpages/poi/pob-from/index` | `subpages/poi/form` | 1/5 | `GET CC:/contents/{} → 已在 pages/guide 等 2 页` · `GET SC:/pobs/{} → 已在 shop/classify` · `PUT SC:/pobs/{} → 已在 shop/classify` · `POST SC:/pobs` | 1/1 | — | 待核 |
| `subpages/poi/pob-list/index` | `subpages/poi/list` | 1/5 | `GET SC:/pobs → 已在 subpages/poi 等 2 页` · `DELETE SC:/pobs/{}` · `PUT SC:/pobs/{} → 已在 shop/classify` · `GET BC:/tags/{} → 已在 tag/tag-info` | 4/6 | `pages/subpackage/template/template-list/index` · `subpages/shop/shop-list/index` | 待核 |
| `subpages/poi/poi-detail/index` | `subpages/poi/detail` | 6/19 | `PUT SC:/shops/{} → 已在 shop/shop-list 等 10 页` · `POST SC:/places/{}/batch/update/contact` · `GET sc/v1:/sellers → 已在 subpackage/business-center 等 9 页` · `PUT SC:/metadata/introduction` · `POST SC:/vinci_connect_operate_data/statistics → 已在 shop/shop-detail` · 等 13 条 | 4/17 | `native/page/workspace/couponActivity/couponList/couponList` · `pages/subpackage/employee/employee-list/index` · `pages/subpackage/groupchat/groupchat-list/index` · `subpages/activitys/activitys-list/index` · 等 13 条 | 待核 |
| `subpages/poi/poi-edit/index` | `subpages/poi/form` | 4/5 | `GET CC:/contents/{} → 已在 pages/guide 等 2 页` | 2/4 | `pages/subpackage/groupchat/groupchat-list/index` · `subpages/shop/defined-tag-list/index` | 待核 |
| `subpages/poi/poi-list/index` | `subpages/poi/list` | 4/5（+4 未解析） | `GET BC:/tags/{} → 已在 tag/tag-info` | 4/5 | `subpages/shop/shop-list/index` | 待核 |

## 十五 · 管理 › 门店

页面 24 · 接口 老 108 / 覆盖 78 / 缺失 30 · 跳转 老 55 / 覆盖 52 / 缺失 3

{cols: 17% 15% 7% 24% 7% 18% auto}

| 老页面 | 新页面 | 接口 覆盖/总数 | 缺失接口 | 跳转 覆盖/总数 | 缺失跳转 | 状态 |
|---|---|---|---|---|---|---|
| `compon/shop-select/index` | `subpages/shop/picker` | 0/0 | — | 0/0 | — | 待核 |
| `native/page/workspace/assistantShopList/index` | `subpages/shop/picker` | 1/1 | — | 0/0 | — | 待核 |
| `subpages/poi/radio-list/index` | `subpages/shop/picker` | 1/4 | `GET sc/v1:/sellers → 已在 subpackage/business-center 等 9 页` · `GET SC:/opportunity → 已在 stream/stream-seller-detail` · `GET SC:/members → 已在 stream/stream-seller-detail 等 5 页` | 0/0 | — | 待核 |
| `subpages/poi/template-group-list/index` | `subpages/shop/classify` | 9/9 | — | 3/3 | — | 待核 |
| `subpages/poi/template-select-list/index` | `subpages/shop/picker` | 0/2 | `GET SC:/pois → 已在 subpages/poi 等 3 页` · `GET SC:/pobs → 已在 subpages/poi 等 2 页` | 0/0 | — | 待核 |
| `subpages/search-city/index` | `subpages/shop/picker` | 1/3 | `GET SC:/shops/count → 已在 business-center/shop-seatlist 等 4 页` · `GET SC:/tags → 已在 subpackage/tag 等 6 页` | 0/0 | — | 待核 |
| `subpages/shop/defined-tag-list/index` | `subpages/shop/classify` | 7/8 | `GET SC:/contents → 已在 subpackage/template 等 34 页` | 2/2 | — | 待核 |
| `subpages/shop/group-select-list/index` | `subpages/shop/picker` | 1/2 | `GET SC:/tags → 已在 subpackage/tag 等 6 页` | 0/0 | — | 待核 |
| `subpages/shop/index` | `subpages/shop/index` | 6/9 | `POST SC:/vinci_shop_rpt_fb_customer_stat/statistics → 已在 poi/detail 等 4 页` · `GET SC:/tags → 已在 subpackage/tag 等 6 页` · `GET SC:/contents → 已在 subpackage/template 等 34 页` | 10/12 | `pages/subpackage/secondMenu/index` · `pages/subpackage/template/template-manage-list/index` | 待核 |
| `subpages/shop/shop-checked/index` | `subpages/shop/picker` | 1/1 | — | 0/0 | — | 待核 |
| `subpages/shop/shop-city-list/index` | `subpages/shop/shop-city-list/index` | 1/1 | — | 1/1 | — | 待核 |
| `subpages/shop/shop-detail/index` | `subpages/shop/shop-detail/index` | 11/14 | `POST sc/v1:/sellers/wwa0eca081a49d28e9/rpt_shop_task_stat/statistics` · `GET BC:/tags → 已在 shop/picker` · `POST SC:/common_seller_stat/statistics → 已在 subpages/stream 等 6 页` | 16/16 | — | 待核 |
| `subpages/shop/shop-edit/index` | `subpages/shop/shop-edit/index` | 6/8（+1 未解析） | `GET SC:/tags → 已在 subpackage/tag 等 6 页` · `GET CC:/contents/{} → 已在 pages/guide 等 2 页` | 6/7 | `pages/subpackage/groupchat/groupchat-list/index` | 待核 |
| `subpages/shop/shop-grid-list/index` | `subpages/shop/classify` | 7/8 | `GET SC:/contents → 已在 subpackage/template 等 34 页` | 2/2 | — | 待核 |
| `subpages/shop/shop-grid-select-list/index` | `subpages/shop/picker` | 1/2 | `GET SC:/contents → 已在 subpackage/template 等 34 页` | 0/0 | — | 待核 |
| `subpages/shop/shop-group-configuration/index` | `subpages/shop/shop-group-configuration/index` | 2/5 | `GET BC:/tags/{} → 已在 tag/tag-info` · `GET SC2:/activities → 已在 customer/user-detail 等 6 页` · `GET SC:/shops → 已在 business-center/shop-seatlist 等 10 页` | 1/1 | — | 待核 |
| `subpages/shop/shop-group-setup/index` | `subpages/shop/shop-group-setup/index` | 3/5 | `GET SC:/shops → 已在 business-center/shop-seatlist 等 10 页` · `GET SC2:/activities → 已在 customer/user-detail 等 6 页` | 1/1 | — | 待核 |
| `subpages/shop/shop-info/index` | `subpages/shop/shop-detail/index` | 8/10 | `POST SC:/common_seller_stat/statistics → 已在 subpages/stream 等 6 页` · `POST SC:/rpt_shop_group_relate_stat/statistics → 已在 components/tab-data` | 2/2 | — | 待核 |
| `subpages/shop/shop-list/index` | `subpages/shop/shop-list/index` | 4/6 | `GET SC:/contents → 已在 subpackage/template 等 34 页` · `GET BC:/tags/{} → 已在 tag/tag-info` | 5/5 | — | 待核 |
| `subpages/shop/shop-money-list/index` | `subpages/shop/shop-money-list/index` | 1/1 | — | 0/0 | — | 待核 |
| `subpages/shop/shop-select-configuration/index` | `subpages/shop/picker` | 1/2 | `GET SC2:/activities → 已在 customer/user-detail 等 6 页` | 1/1 | — | 待核 |
| `subpages/shop/shop-select-list/index` | `subpages/shop/picker` | 1/2 | `GET SC:/contents → 已在 subpackage/template 等 34 页` | 0/0 | — | 待核 |
| `subpages/shop/shop-staff-list/index` | `subpages/shop/shop-staff-list/index` | 1/1（+1 未解析） | — | 0/0 | — | 待核 |
| `subpages/shop/shop-tag-info/index` | `subpages/shop/shop-tag-info/index` | 4/4 | — | 2/2 | — | 待核 |

## 十六 · 管理 › 门店号

页面 16 · 接口 老 49 / 覆盖 31 / 缺失 18 · 跳转 老 41 / 覆盖 31 / 缺失 10

{cols: 17% 15% 7% 24% 7% 18% auto}

| 老页面 | 新页面 | 接口 覆盖/总数 | 缺失接口 | 跳转 覆盖/总数 | 缺失跳转 | 状态 |
|---|---|---|---|---|---|---|
| `subpages/ip/index` | `subpages/ip/index` | 5/6 | `GET SC:/contents → 已在 subpackage/template 等 34 页` | 7/9 | `pages/subpackage/secondMenu/index` · `pages/subpackage/tag/tag-group-list/index` | 待核 |
| `subpages/ip/ip-all-list/index` | `subpages/ip/ip-all-list/index` | 5/5 | — | 5/5 | — | 待核 |
| `subpages/ip/ip-detail/index` | `subpages/ip/ip-detail/index` | 4/12 | `POST SC:/fb/data → 已在 task/action-edit 等 8 页` · `GET SC:/members/{} → 已在 stream/stream-seller-detail 等 2 页` · `GET SC:/members → 已在 stream/stream-seller-detail 等 5 页` · `GET SC:/staffs → 已在 management/manage-rule 等 10 页` · `GET SC:/contents → 已在 subpackage/template 等 34 页` · 等 8 条 | 6/11 | `pages/subpackage/employee/employee-list/index` · `pages/subpackage/groupchat/groupchat-detail/index` · `subpages/customer/customer-field/index` · `subpages/customer/follower-list/index` · 等 5 条 | 待核 |
| `subpages/ip/ip-edit/index` | `subpages/ip/ip-edit/index` | 1/4 | `GET SC:/shops → 已在 business-center/shop-seatlist 等 10 页` · `GET SC:/contents → 已在 subpackage/template 等 34 页` · `GET SC:/catalogs → 已在 tag/tag-list 等 40 页` | 5/5 | — | 待核 |
| `subpages/ip/ip-group-list/index` | `subpages/ip/catalog-list/index` | 4/7 | `GET SC:/catalogs → 已在 tag/tag-list 等 40 页` · `GET SC:/places → 已在 subpages/ip 等 2 页` · `PUT SC:/places/{} → 已在 ip/ip-all-list 等 3 页` | 0/2 | `subpages/ip/ip-detail/index` · `subpages/ip/ip-group-select-list/index` | 待核 |
| `subpages/ip/ip-group-select-list/index` | `subpages/ip/member-picker/index` | 0/1 | `GET SC:/places → 已在 subpages/ip 等 2 页` | 0/0 | — | 待核 |
| `subpages/ip/ip-poster-list/index` | `subpages/ip/template-list/index` | 1/1 | — | 1/1 | — | 待核 |
| `subpages/ip/ip-select-list/index` | `subpages/ip/pick-list/index` | 0/0 | — | 0/0 | — | 待核 |
| `subpages/ip/ip-tableStickers-edit/index` | `subpages/ip/table-sticker-edit/index` | 3/3 | — | 0/0 | — | 待核 |
| `subpages/ip/ip-tableStickers-list/index` | `subpages/ip/template-list/index` | 1/1 | — | 2/2 | — | 待核 |
| `subpages/ip/ip-tableStickers-preview/index` | `subpages/ip/table-sticker-preview/index` | 2/2 | — | 1/1 | — | 待核 |
| `subpages/ip/ip-template-design/index` | `subpages/ip/ip-template-design/index` | 0/0 | — | 0/0 | — | 待核 |
| `subpages/ip/ip-template-edit/index` | `subpages/ip/ip-template-edit/index` | 2/3 | `GET SC:/catalogs → 已在 tag/tag-list 等 40 页` | 1/2 | `pages/subpackage/attachment/attachment-edit/index` | 待核 |
| `subpages/ip/ip-template-group-list/index` | `subpages/ip/pick-list/index` | 0/1 | `GET SC:/catalogs → 已在 tag/tag-list 等 40 页` | 0/0 | — | 待核 |
| `subpages/ip/ip-template-list/index` | `subpages/ip/template-list/index` | 1/1 | — | 2/2 | — | 待核 |
| `subpages/ip/ip-template-preview/index` | `subpages/ip/ip-template-preview/index` | 2/2 | — | 1/1 | — | 待核 |

## 十七 · 管理 › 设备

页面 12 · 接口 老 37 / 覆盖 26 / 缺失 11 · 跳转 老 28 / 覆盖 22 / 缺失 6

{cols: 17% 15% 7% 24% 7% 18% auto}

| 老页面 | 新页面 | 接口 覆盖/总数 | 缺失接口 | 跳转 覆盖/总数 | 缺失跳转 | 状态 |
|---|---|---|---|---|---|---|
| `subpages/equipment/equipment-edit/index` | `subpages/equipment/equipment-edit/index` | 2/6 | `GET SC:/contents → 已在 subpackage/template 等 34 页` · `GET CC:/devices/{} → 已在 equipment/equipment-list 等 3 页` · `PUT CC:/devices/{} → 已在 equipment/equipment-list 等 2 页` · `GET SC:/catalogs → 已在 tag/tag-list 等 40 页` | 4/5 | `subpages/equipment/index` | 待核 |
| `subpages/equipment/equipment-group-list/index` | `subpages/equipment/catalog-list/index` | 4/7 | `GET SC:/catalogs → 已在 tag/tag-list 等 40 页` · `GET CC:/device → 已在 subpages/equipment 等 2 页` · `PUT CC:/devices/{} → 已在 equipment/equipment-list 等 2 页` | 0/3 | `subpages/content/content-select-listsc/index` · `subpages/equipment/equipment-info/index` · `subpages/equipment/equipment-select-list/index` | 待核 |
| `subpages/equipment/equipment-info/index` | `subpages/equipment/equipment-info/index` | 4/5 | `POST XC:/miniapps/{}/qr-codes/unlimit ≈ XC:/miniapps/wx457323d79650a0cb/qr-codes/unlimit` | 4/4 | — | 待核 |
| `subpages/equipment/equipment-inspection-info/index` | `subpages/equipment/equipment-inspection-info/index` | 1/1 | — | 0/0 | — | 待核 |
| `subpages/equipment/equipment-inspection-record/index` | `subpages/equipment/equipment-inspection-record/index` | 1/1 | — | 1/1 | — | 待核 |
| `subpages/equipment/equipment-inspection/index` | `subpages/equipment/equipment-inspection/index` | 2/2 | — | 0/0 | — | 待核 |
| `subpages/equipment/equipment-list/index` | `subpages/equipment/equipment-list/index` | 5/5 | — | 5/5 | — | 待核 |
| `subpages/equipment/equipment-select-list/index` | `subpages/equipment/member-picker/index` | 0/1 | `GET CC:/device → 已在 subpages/equipment 等 2 页` | 0/0 | — | 待核 |
| `subpages/equipment/group-select-list/index` | `subpages/equipment/pick-list/index` | 0/2 | `GET SC:/catalogs → 已在 tag/tag-list 等 40 页` · `GET SC:/contents → 已在 subpackage/template 等 34 页` | 0/0 | — | 待核 |
| `subpages/equipment/index` | `subpages/equipment/index` | 3/3 | — | 7/9 | `pages/subpackage/secondMenu/index` · `pages/subpackage/tag/tag-group-list/index` | 待核 |
| `subpages/equipment/inspection-template-edit/index` | `subpages/equipment/inspection-template-edit/index` | 3/3 | — | 0/0 | — | 待核 |
| `subpages/equipment/inspection-template-list/index` | `subpages/equipment/inspection-template-list/index` | 1/1 | — | 1/1 | — | 待核 |

## 十八 · 管理 › 商品

页面 23 · 接口 老 80 / 覆盖 45 / 缺失 35 · 跳转 老 44 / 覆盖 36 / 缺失 8

{cols: 17% 15% 7% 24% 7% 18% auto}

| 老页面 | 新页面 | 接口 覆盖/总数 | 缺失接口 | 跳转 覆盖/总数 | 缺失跳转 | 状态 |
|---|---|---|---|---|---|---|
| `native/page/commonpage/navigator/navigator` | `pages/store-product/list/index` | 0/0 | — | 1/1 | — | 待核 |
| `native/page/workspace/product/product` | `pages/store-product/list/index` | 1/2 | `GET SC:/products{}` | 2/2 | — | 待核 |
| `native/page/workspace/productAdd/productAdd` | `pages/store-product/form/index` | 4/9 | `PUT SC:/products/{}/on ≈ SC:/products/{}/{}` · `PUT SC:/products/{}/off ≈ SC:/products/{}/{}` · `PUT SC:/products/{}/sold-out ≈ SC:/products/{}/{}` · `GET SC:/catalogs{}` · `GET SC:/tags{}` | 1/1 | — | 待核 |
| `native/page/workspace/productAttr/productAttr` | `pages/store-product/form/index` | 0/0 | — | 0/0 | — | 待核 |
| `native/page/workspace/productNorm/productNorm` | `pages/store-product/form/index` | 0/0 | — | 0/0 | — | 待核 |
| `native/page/workspace/productUnit/productUnitChoice` | `pages/store-product/form/index` | 0/0 | — | 0/0 | — | 待核 |
| `native/page/workspace/takeaway/catalogs_ta/catalogs_ta` | `pages/store-product/catalog/index` | 1/2 | `GET SC:/catalogs{}` | 0/0 | — | 待核 |
| `pages/subpackage/coupons/coupons-select-list/index` | `pages/subpackage/group/pick-list/index` | 0/2 | `GET MC:/plans → 已在 task/index 等 4 页` · `GET SC:/coupon-molds → 已在 subpackage/coupons 等 2 页` | 0/0 | — | 待核 |
| `pages/subpackage/coupons/template-group-list/index` | `pages/subpackage/group/group-list/index` | 5/9 | `GET MC:/plans → 已在 task/index 等 4 页` · `PUT MC:/plans/{} → 已在 task/template-group-list 等 3 页` · `GET SC:/coupon-molds → 已在 subpackage/coupons 等 2 页` · `PUT SC:/coupon-molds/{} → 已在 coupons/coupon-edit 等 2 页` | 1/4 | `subpages/task/plan-detail/index` · `subpages/task/task-detail/index` · `subpages/task/task-select-list/index` | 待核 |
| `subpages/activitys/activitys-select-list/index` | `pages/subpackage/group/pick-list/index` | 0/2 | `GET MC:/plans → 已在 task/index 等 4 页` · `GET MC:/activities → 已在 subpages/activitys 等 2 页` | 0/0 | — | 待核 |
| `subpages/activitys/group-select-list/index` | `pages/subpackage/group/single-select/index` | 1/1 | — | 0/0 | — | 待核 |
| `subpages/activitys/template-group-list/index` | `pages/subpackage/group/group-list/index` | 5/7 | `GET SC2:/activities → 已在 customer/user-detail 等 6 页` · `PUT SC2:/activities/{} → 已在 connect/connect-edit` | 2/4 | `subpages/task/plan-detail/index` · `subpages/task/task-select-list/index` | 待核 |
| `subpages/product/group-select-list/index` | `pages/subpackage/group/single-select/index` | 2/2 | — | 0/0 | — | 待核 |
| `subpages/product/index` | `subpages/product/index` | 3/3 | — | 9/10 | `pages/subpackage/coupons/coupons-edit/index` | 待核 |
| `subpages/product/product-detail/index` | `subpages/product/product-detail/index` | 1/1 | — | 1/1 | — | 待核 |
| `subpages/product/product-edit-new/index` | `subpages/product/product-edit-new/index` | 3/6 | `GET SC:/shops → 已在 business-center/shop-seatlist 等 10 页` · `GET CC:/contents → 已在 shop/shop-list 等 8 页` · `GET SC:/catalogs → 已在 tag/tag-list 等 40 页` | 3/3 | — | 待核 |
| `subpages/product/product-edit/index` | `subpages/product/product-edit-new/index` | 1/2 | `GET SC:/shops → 已在 business-center/shop-seatlist 等 10 页` | 1/2 | `subpages/shop/defined-tag-list/index` | 待核 |
| `subpages/product/product-info/index` | `subpages/product/product-info/index` | 4/7 | `PUT SC:/products/{}/on ≈ SC:/products/{}/{}` · `PUT SC:/products/{}/off ≈ SC:/products/{}/{}` · `GET SC:/catalogs → 已在 tag/tag-list 等 40 页` | 4/4 | — | 待核 |
| `subpages/product/product-list-new/index` | `subpages/product/product-list-new/index` | 5/7 | `PUT SC:/products/{}/on ≈ SC:/products/{}/{}` · `PUT SC:/products/{}/off ≈ SC:/products/{}/{}` | 4/4 | — | 待核 |
| `subpages/product/product-list/index` | `subpages/product/product-list-new/index` | 2/4 | `PUT SC:/products/{}/on ≈ SC:/products/{}/{}` · `PUT SC:/products/{}/off ≈ SC:/products/{}/{}` | 3/3 | — | 待核 |
| `subpages/product/product-select-list/index` | `pages/subpackage/group/pick-list/index` | 0/2 | `GET sc/v1:/products → 已在 subpages/product 等 3 页` · `GET SC:/contents → 已在 subpackage/template 等 34 页` | 0/0 | — | 待核 |
| `subpages/product/product-shop-list/index` | `subpages/product/product-list-new/index` | 2/4 | `GET SC:/shops/count → 已在 business-center/shop-seatlist 等 4 页` · `GET BC:/tags/{} → 已在 tag/tag-info` | 2/3 | `subpages/shop/shop-list/index` | 待核 |
| `subpages/product/template-group-list-product/index` | `pages/subpackage/group/group-list/index` | 5/8 | `GET sc/v1:/products → 已在 subpages/product 等 3 页` · `PUT SC:/products/{} → 已在 product/product-list-new 等 4 页` · `GET SC:/contents → 已在 subpackage/template 等 34 页` | 2/2 | — | 待核 |

## 十九 · 管理 › 交易

页面 4 · 接口 老 13 / 覆盖 5 / 缺失 8 · 跳转 老 7 / 覆盖 7 / 缺失 0

{cols: 17% 15% 7% 24% 7% 18% auto}

| 老页面 | 新页面 | 接口 覆盖/总数 | 缺失接口 | 跳转 覆盖/总数 | 缺失跳转 | 状态 |
|---|---|---|---|---|---|---|
| `pages/subpackage/order/order-list/index` | `pages/subpackage/order/order-list/index` | 1/2 | `GET TC:/me/orders` | 0/0 | — | 待核 |
| `pages/subpackage/transaction/index` | `pages/subpackage/transaction/index` | 2/6 | `GET SC:/shops → 已在 business-center/shop-seatlist 等 10 页` · `POST SC:/common_seller_stat/statistics → 已在 subpages/stream 等 6 页` · `GET SC:/members → 已在 stream/stream-seller-detail 等 5 页` · `GET SC:/me/orders` | 3/3 | — | 待核 |
| `pages/subpackage/transaction/new-list/index` | `pages/subpackage/transaction/new-list/index` | 1/2 | `GET SC:/me/orders` | 2/2 | — | 待核 |
| `pages/subpackage/transaction/transaction-detail/index` | `pages/subpackage/transaction/transaction-detail/index` | 1/3 | `PUT SC:/orders/{}` · `GET SC:/orders` | 2/2 | — | 待核 |

## 二十 · 管理 › 客户

页面 4 · 接口 老 10 / 覆盖 9 / 缺失 1 · 跳转 老 4 / 覆盖 3 / 缺失 1

{cols: 17% 15% 7% 24% 7% 18% auto}

| 老页面 | 新页面 | 接口 覆盖/总数 | 缺失接口 | 跳转 覆盖/总数 | 缺失跳转 | 状态 |
|---|---|---|---|---|---|---|
| `pages/subpackage/employee/employee-list/index` | `pages/subpackage/employee/employee-list/index` | 2/2 | — | 0/0 | — | 待核 |
| `pages/subpackage/groupchat/groupchat-list/index` | `pages/subpackage/groupchat/groupchat-list/index` | 2/2 | — | 2/3 | `subpages/shop/shop-select-configuration/index` | 待核 |
| `pages/subpackage/groupchat/groupchat-template-edit/index` | `pages/subpackage/groupchat/groupchat-template-edit/index` | 3/4 | `POST SC:/configs` | 0/0 | — | 待核 |
| `pages/subpackage/groupchat/groupchat-template-list/index` | `pages/subpackage/groupchat/groupchat-template-list/index` | 2/2 | — | 1/1 | — | 待核 |

## 二十一 · 管理 › 素材

页面 31 · 接口 老 115 / 覆盖 99 / 缺失 16 · 跳转 老 84 / 覆盖 73 / 缺失 11

{cols: 17% 15% 7% 24% 7% 18% auto}

| 老页面 | 新页面 | 接口 覆盖/总数 | 缺失接口 | 跳转 覆盖/总数 | 缺失跳转 | 状态 |
|---|---|---|---|---|---|---|
| `subpages/channel/channel-chi-list/index` | `subpages/content/channel-node` | 7/7 | — | 5/5 | — | 待核 |
| `subpages/channel/channel-chitwo-list/index` | `subpages/content/channel-node` | 7/7 | — | 4/4 | — | 待核 |
| `subpages/channel/channel-create/index` | `subpages/content/channel-form` | 1/2 | `GET CC:/spaces → 已在 subpages/content 等 4 页` | 0/2 | `compon/tag/tag-select-list/index` · `subpages/channel/channel-two-list/index` | 待核 |
| `subpages/channel/channel-group-list/index` | `subpages/content/channel-node` | 7/7 | — | 6/6 | — | 待核 |
| `subpages/channel/channel-grouping-list/index` | `subpages/content/group-manage` | 5/5 | — | 1/1 | — | 待核 |
| `subpages/channel/channel-new-list/index` | `subpages/content/group-manage` | 7/8 | `DELETE SC:/contents/{} → 已在 ip/ip-template-edit 等 3 页` | 2/2 | — | 待核 |
| `subpages/channel/channel-two-list/index` | `subpages/content/channel-list` | 2/8 | `GET SC:/catalogs/{} → 已在 tag/tag-group-edit 等 11 页` · `DELETE SC:/catalogs/{} → 已在 tag/tag-group-edit 等 13 页` · `PUT SC:/catalogs/{} → 已在 tag/tag-group-edit 等 14 页` · `GET CC:/contents → 已在 shop/shop-list 等 8 页` · `PUT CC:/contents/{} → 已在 connect/connect-report-edit` · 等 6 条 | 2/3 | `subpages/content/content-select-list/index` | 待核 |
| `subpages/channel/channel-update/index` | `subpages/content/channel-form` | 1/3 | `GET SC:/catalogs → 已在 tag/tag-list 等 40 页` · `GET CC:/spaces → 已在 subpages/content 等 4 页` | 0/1 | `compon/tag/tag-select-list/index` | 待核 |
| `subpages/channel/channelgrouping-select-list/index` | `subpages/content/picker` | 1/1 | — | 0/0 | — | 待核 |
| `subpages/content/content-create/index` | `subpages/content/space-form` | 3/4 | `GET SC:/catalogs → 已在 tag/tag-list 等 40 页` | 3/4 | `subpages/source/content-depot-list/index` | 待核 |
| `subpages/content/content-groupnrk-list/index` | `subpages/content/group-manage` | 8/9 | `DELETE CC:/spaces/{} → 已在 content/space-list 等 2 页` | 3/4 | `subpages/equipment/equipment-info/index` | 待核 |
| `subpages/content/content-groupsc-list/index` | `subpages/content/group-manage` | 7/7 | — | 4/4 | — | 待核 |
| `subpages/content/content-select-list-source/index` | `subpages/content/product-picker` | 1/1 | — | 0/0 | — | 待核 |
| `subpages/content/content-select-list-two/index` | `subpages/content/picker` | 1/1 | — | 0/0 | — | 待核 |
| `subpages/content/content-select-list/index` | `subpages/content/picker` | 1/1 | — | 0/2 | `compon/list/select-type-list/index` · `subpages/source/source-create/index` | 待核 |
| `subpages/content/content-select-listnrk/index` | `subpages/content/picker` | 1/1 | — | 0/0 | — | 待核 |
| `subpages/content/content-select-listsc/index` | `subpages/content/picker` | 1/1 | — | 0/0 | — | 待核 |
| `subpages/content/content-select-listsp-two/index` | `subpages/content/product-picker` | 4/5 | `GET SC:/ec/wx80ff0324af4db82e/product/list ≈ SC:/ec/{}/product/list` | 0/0 | — | 待核 |
| `subpages/content/content-staff-list/index` | `subpages/content/staff-list` | 2/2 | — | 0/0 | — | 待核 |
| `subpages/content/group-select-list/index` | `subpages/content/picker` | 1/1 | — | 0/0 | — | 待核 |
| `subpages/source/content-depot-list/index` | `subpages/content/space-list` | 6/7 | `GET MC:/plans/{} → 已在 task/task-detail 等 4 页` | 4/4 | — | 待核 |
| `subpages/source/index` | `subpages/content/index` | 4/5 | `GET SC:/files` | 14/14 | — | 待核 |
| `subpages/source/source-create/index` | `subpages/content/material-form` | 3/4 | `GET SC:/catalogs → 已在 tag/tag-list 等 40 页` | 2/3 | `subpages/source/source-list/index` | 待核 |
| `subpages/source/source-detail-two/index` | `subpages/content/material-detail` | 1/1 | — | 0/0 | — | 待核 |
| `subpages/source/source-detail-yxdt/index` | `subpages/content/material-detail` | 0/0 | — | 0/0 | — | 待核 |
| `subpages/source/source-detailXin/index` | `subpages/content/space-detail` | 6/6 | — | 9/9 | — | 待核 |
| `subpages/source/source-list/index` | `subpages/content/material-list` | 4/4 | — | 8/8 | — | 待核 |
| `subpages/source/source-product-update/index` | `subpages/content/material-form` | 2/2 | — | 2/2 | — | 待核 |
| `subpages/source/source-qw2-create/index` | `subpages/content/material-form` | 3/3 | — | 4/6 | `star-maps/pages/task/addItem/index` · `subpages/source/source-list/index` | 待核 |
| `subpages/source/source-select-list/index` | `subpages/content/picker` | 1/1 | — | 0/0 | — | 待核 |
| `subpages/source/source-wxVideo/index` | `subpages/content/material-detail` | 1/1 | — | 0/0 | — | 待核 |

## 二十二 · 管理 › 卡券

页面 7 · 接口 老 17 / 覆盖 14 / 缺失 3 · 跳转 老 20 / 覆盖 15 / 缺失 5

{cols: 17% 15% 7% 24% 7% 18% auto}

| 老页面 | 新页面 | 接口 覆盖/总数 | 缺失接口 | 跳转 覆盖/总数 | 缺失跳转 | 状态 |
|---|---|---|---|---|---|---|
| `native/page/workspace/couponActivity/couponList/couponList` | `pages/subpackage/coupons/coupon-list/index` | 1/1 | — | 2/2 | — | 待核 |
| `native/page/workspace/couponActivity/createCoupon/createCoupon` | `pages/subpackage/coupons/coupon-edit/index` | 4/4 | — | 1/1 | — | 待核 |
| `pages/subpackage/coupon/coupon-list/index` | `pages/subpackage/coupon/coupon-list/index` | 1/1 | — | 0/0 | — | 待核 |
| `pages/subpackage/coupons/coupons-detail/index` | `pages/subpackage/coupons/coupons-detail/index` | 3/3 | — | 3/3 | — | 待核 |
| `pages/subpackage/coupons/coupons-edit/index` | `pages/subpackage/coupons/coupon-edit/index` | 2/5 | `GET sc/v1:/coupons → 已在 shop/shop-edit` · `PUT sc/v1:/coupons/{}/activate/sellers/{sellerId} → 已在 shop/shop-edit` · `GET CC:/contents/{} → 已在 pages/guide 等 2 页` | 1/4 | `compon/tag/tag-select-list/index` · `pages/subpackage/groupchat/groupchat-list/index` · `subpages/shop/defined-tag-list/index` | 待核 |
| `pages/subpackage/coupons/coupons-list/index` | `pages/subpackage/coupons/coupon-list/index` | 1/1 | — | 1/1 | — | 待核 |
| `pages/subpackage/coupons/index` | `pages/subpackage/coupons/index` | 2/2 | — | 7/9 | `pages/subpackage/secondMenu/index` · `pages/subpackage/template/template-manage-list/index` | 待核 |

## 二十三 · 管理 › 接龙

页面 5 · 接口 老 20 / 覆盖 8 / 缺失 12 · 跳转 老 16 / 覆盖 14 / 缺失 2

{cols: 17% 15% 7% 24% 7% 18% auto}

| 老页面 | 新页面 | 接口 覆盖/总数 | 缺失接口 | 跳转 覆盖/总数 | 缺失跳转 | 状态 |
|---|---|---|---|---|---|---|
| `subpages/activitys/activitys-detail/index` | `subpages/activitys/activitys-detail/index` | 3/5 | `GET MC:/activities/{} → 已在 connect/connect-detail 等 5 页` · `GET SC:/catalogs → 已在 tag/tag-list 等 40 页` | 4/5 | `pages/subpackage/secondMenu/index` | 待核 |
| `subpages/activitys/activitys-info/index` | `subpages/activitys/activitys-info/index` | 0/7 | `POST SC:/vinci_shop_level4_rpt_fb_customer_stat/statistics → 已在 shop/shop-detail 等 2 页` · `POST SC:/rpt_daily_shop_data_stat/statistics → 已在 shop/shop-detail 等 2 页` · `POST SC:/rpt_shop_contact_data_stat/statistics → 已在 shop/shop-detail 等 2 页` · `POST SC:/vinci_shop_rpt_fb_customer_stat/statistics → 已在 poi/detail 等 4 页` · `POST SC:/rpt_shop_group_relate_stat/statistics → 已在 components/tab-data` · 等 7 条 | 0/0 | — | 待核 |
| `subpages/activitys/activitys-list-two/index` | `subpages/activitys/activitys-list-two/index` | 4/4 | — | 2/2 | — | 待核 |
| `subpages/activitys/activitys-list/index` | `subpages/activitys/activitys-list-two/index` | 0/1 | `GET SC2:/activities → 已在 customer/user-detail 等 6 页` | 2/2 | — | 待核 |
| `subpages/activitys/index` | `subpages/activitys/index` | 1/3 | `GET SC2:/activities → 已在 customer/user-detail 等 6 页` · `GET SC:/shops → 已在 business-center/shop-seatlist 等 10 页` | 6/7 | `pages/subpackage/secondMenu/index` | 待核 |

## 二十四 · 公共选择页与组件

页面 12 · 接口 老 18 / 覆盖 18 / 缺失 0 · 跳转 老 10 / 覆盖 10 / 缺失 0

{cols: 17% 15% 7% 24% 7% 18% auto}

| 老页面 | 新页面 | 接口 覆盖/总数 | 缺失接口 | 跳转 覆盖/总数 | 缺失跳转 | 状态 |
|---|---|---|---|---|---|---|
| `compon/add/template-preview/index` | `compon/type-form/index` | 1/1 | — | 1/1 | — | 已对齐 |
| `compon/add/template-tool/index` | `compon/type-form/index` | 4/4 | — | 1/1 | — | 已对齐 |
| `compon/list/catalog-list/index` | `compon/catalog-list/index` | 4/4 | — | 0/0 | — | 已对齐 |
| `compon/list/select-type-list/index` | `compon/type-list/index` | 0/0 | — | 0/0 | — | 已对齐 |
| `compon/list/template-list/index` | `compon/type-list/index` | 2/2 | — | 3/3 | — | 已对齐 |
| `compon/list/trends-list/index` | `compon/trends-list/index` | 0/0 | — | 0/0 | — | 已对齐 |
| `compon/staff-select/index` | `compon/staff-picker/index` | 2/2 | — | 2/2 | — | 已对齐 |
| `compon/staff-selectTwo/index` | `compon/staff-picker/index` | 2/2 | — | 3/3 | — | 已对齐 |
| `compon/tag-select/index` | `compon/tag-picker/index` | 0/0 | — | 0/0 | — | 已对齐 |
| `compon/tag/tag-select-list/index` | `compon/tag-picker/index` | 1/1 | — | 0/0 | — | 已对齐 |
| `pages/subpackage/tag/tag-select-list/index` | `compon/tag-picker/index` | 1/1 | — | 0/0 | — | 已对齐 |
| `subpages/source/source-content-select/index` | `compon/tag-picker/index` | 1/1 | — | 0/0 | — | 已对齐 |

## 二十五 · 不在范围的老页面

page-map-all 标为不重构 / 待定 / 规划 / 暂不做的页面，只列接口与跳转数供参考，不比对。

{cols: 44% 30% 10% auto}

| 老页面 | 页面表标注 | 接口 | 跳转 |
|---|---|---|---|
| `compon/list/type-base-list/index` | 公共选择页与组件 · 不重构 | 3 | 2 |
| `compon/shop-new-select/index` | 公共选择页与组件 · 不重构 | 0 | 0 |
| `main/two/index` | 应用壳 · 不重构 | 0 | 0 |
| `native/page/workspace/productUnit/productUnitEdit` | 管理 › 商品 · 不重构 | 0 | 0 |
| `native/page/workspace/takeaway/productAdd_ta/productAdd_ta` | 管理 › 商品 · 不重构 | 9 | 0 |
| `pages/me/index` | 应用壳 · 不重构 | 0 | 2 |
| `pages/subpackage/account/expire-list/index` | 不重构 | 4 | 0 |
| `pages/subpackage/activity/question-reward/index` | 不重构 | 10 | 0 |
| `pages/subpackage/business-center/shopAll/index` | 管理 › 商务中心 · 不重构 | 0 | 0 |
| `pages/subpackage/calendar/action-detail/index` | 管理 › 任务 · 不重构 | 1 | 1 |
| `pages/subpackage/calendar/action-list/index` | 不重构（不可达） | 1 | 2 |
| `pages/subpackage/calendar/action-record/index` | 管理 › 任务 · 不重构 | 1 | 1 |
| `pages/subpackage/calendar/calendar-detail/index` | 不重构（不可达） | 1 | 3 |
| `pages/subpackage/calendar/crowd-detail/index` | 不重构（不可达） | 1 | 2 |
| `pages/subpackage/calendar/crowd-dynamic/index` | 不重构（不可达） | 1 | 1 |
| `pages/subpackage/calendar/crowd-edit-list/index` | 不重构（不可达） | 2 | 2 |
| `pages/subpackage/calendar/crowd-edit/index` | 不重构（不可达） | 1 | 0 |
| `pages/subpackage/calendar/crowd-list/index` | 不重构（不可达） | 1 | 2 |
| `pages/subpackage/catalog/catalog-edit/index` | 不重构 | 4 | 0 |
| `pages/subpackage/catalog/catalog-list/index` | 不重构 | 1 | 1 |
| `pages/subpackage/complaint-form/complaint-form-info/index` | 不重构 | 1 | 1 |
| `pages/subpackage/complaint-form/complaint-form-list/index` | 不重构 | 2 | 2 |
| `pages/subpackage/complaint-form/complaint-form-statis/index` | 不重构 | 1 | 1 |
| `pages/subpackage/coupons/coupons-dynamic/index` | 不重构（不可达） | 1 | 1 |
| `pages/subpackage/coupons/coupons-rule-edit/index` | 管理 › 卡券 · 不重构 | 0 | 0 |
| `pages/subpackage/coupons/coupons-rule/index` | 管理 › 卡券 · 不重构 | 0 | 1 |
| `pages/subpackage/coupons/coupons-template-edit/index` | 管理 › 卡券 · 暂不做（A6） | 0 | 0 |
| `pages/subpackage/coupons/coupons-template-list/index` | 管理 › 卡券 · 不重构 | 1 | 1 |
| `pages/subpackage/data/data-edit/index` | 不重构 | 5 | 0 |
| `pages/subpackage/data/data-rule-edit/index` | 不重构 | 0 | 0 |
| `pages/subpackage/data/data-rule/index` | 不重构 | 0 | 1 |
| `pages/subpackage/data/index` | 不重构 | 0 | 2 |
| `pages/subpackage/groupchat/fission-list/index` | 管理 › 客户 · 不重构 | 4 | 0 |
| `pages/subpackage/groupchat/groupchat-edit/index` | 管理 › 客户 · 不重构 | 2 | 1 |
| `pages/subpackage/groupchat/groupStaff-select-list/index` | 管理 › 客户 · 不重构 | 2 | 0 |
| `pages/subpackage/manage/corp-secret/index` | 不重构 | 2 | 0 |
| `pages/subpackage/market/market-list/index` | 应用壳 · 待定（A1） | 3 | 1 |
| `pages/subpackage/market/market-pay/index` | 应用壳 · 待定（A1） | 3 | 1 |
| `pages/subpackage/place/place-edit/index` | 管理 › 门店 · 不重构 | 9 | 2 |
| `pages/subpackage/place/place-list/index` | 管理 › 门店 · 不重构 | 3 | 3 |
| `pages/subpackage/poster/poster-info/index` | 不重构 | 2 | 0 |
| `pages/subpackage/sidebar/bind-desk/add-item/index` | 应用壳 · 不重构 | 0 | 0 |
| `pages/subpackage/sidebar/bind-desk/add/index` | 应用壳 · 不重构 | 9 | 2 |
| `pages/subpackage/sidebar/bind-desk/batch-add/index` | 应用壳 · 待定（A17） | 1 | 0 |
| `pages/subpackage/sidebar/bind-desk/list/index` | 应用壳 · 不重构 | 3 | 2 |
| `pages/subpackage/sidebar/bind-desk/poster/index` | 应用壳 · 待定（A17） | 4 | 0 |
| `pages/subpackage/sidebar/index/index` | 应用壳 · 不重构 | 5 | 1 |
| `pages/subpackage/sidebar/newPoster/catalogList/index` | 应用壳 · 不重构 | 2 | 1 |
| `pages/subpackage/sidebar/newPoster/list/index` | 应用壳 · 不重构 | 4 | 0 |
| `pages/subpackage/sidebar/poster/poster-add/index` | 应用壳 · 不重构 | 2 | 2 |
| `pages/subpackage/sidebar/poster/poster-info/index` | 应用壳 · 不重构 | 2 | 0 |
| `pages/subpackage/sidebar/poster/poster-list/index` | 应用壳 · 不重构 | 2 | 2 |
| `pages/subpackage/sidebar/poster/setting/index` | 应用壳 · 不重构 | 0 | 0 |
| `pages/subpackage/sidebar/table/table-info/index` | 应用壳 · 不重构 | 1 | 0 |
| `pages/subpackage/sidebar/table/table-list/index` | 应用壳 · 不重构 | 1 | 1 |
| `pages/subpackage/tag/tag-add/index` | 管理 › 标签中心 · 不重构 | 1 | 1 |
| `pages/subpackage/tag/tag-detail/index` | 管理 › 标签中心 · 不重构 | 3 | 1 |
| `pages/subpackage/tag/tag-edit/index` | 管理 › 标签中心 · 不重构 | 8 | 0 |
| `pages/subpackage/tag/tag-rule-edit/index` | 管理 › 标签中心 · 不重构 | 0 | 0 |
| `pages/subpackage/transaction/list/index` | 不重构（不可达） | 2 | 2 |
| `pages/subpackage/transaction/transaction-edit/index` | 不重构（不可达） | 0 | 0 |
| `pages/subpackage/transaction/transaction-itemList/index` | 不重构（不可达） | 2 | 2 |
| `pages/subpackage/transaction/transaction-list/index` | 不重构（不可达） | 1 | 1 |
| `pages/subpackage/transaction/transaction-refund-Details/index` | 不重构（不可达） | 0 | 0 |
| `pages/subpackage/transaction/transaction-refund-request/index` | 管理 › 交易 · 规划（A5） | 1 | 1 |
| `pages/subpackage/transaction/transaction-refund/index` | 管理 › 交易 · 规划（A5） | 1 | 1 |
| `pages/subpackage/transaction/transaction-rule-edit/index` | 管理 › 交易 · 不重构 | 0 | 0 |
| `pages/subpackage/transaction/transaction-rule/index` | 管理 › 交易 · 不重构 | 0 | 1 |
| `star-maps/pages/task/detail/index` | 管理 › 任务 · 不重构 | 5 | 0 |
| `subpacket/task/task-form/registration-form-setting/index` | 管理 › 任务 · 不重构 | 0 | 0 |
| `subpacket/task/task-form/shop-address/index` | 管理 › 任务 · 不重构 | 0 | 0 |
| `subpages/activitys/activitys-dynamic/index` | 不重构（不可达） | 1 | 1 |
| `subpages/activitys/activitys-edit-new/index` | 不重构（不可达） | 5 | 3 |
| `subpages/activitys/activitys-list-new/index` | 管理 › 接龙 · 不重构 | 1 | 2 |
| `subpages/activitys/activitys-manage-list/index` | 管理 › 接龙 · 不重构 | 1 | 1 |
| `subpages/activitys/activitys-rule-edit/index` | 管理 › 接龙 · 不重构 | 0 | 0 |
| `subpages/activitys/activitys-rule/index` | 管理 › 接龙 · 不重构 | 0 | 1 |
| `subpages/activitys/activitys-tag-list/index` | 不重构（不可达） | 1 | 0 |
| `subpages/activitys/activitys-template-edit/index` | 管理 › 接龙 · 不重构 | 4 | 2 |
| `subpages/activitys/activitys-turnplate-edit/index` | 管理 › 接龙 · 不重构 | 5 | 1 |
| `subpages/channel/channel-detail/index` | 管理 › 素材 · 不重构 | 0 | 0 |
| `subpages/channel/channel-list/index` | 管理 › 素材 · 不重构 | 0 | 1 |
| `subpages/connect/connect-clue/index` | 互联 Tab · 不重构 | 2 | 1 |
| `subpages/connect/connect-content/index` | 互联 Tab · 不重构 | 6 | 0 |
| `subpages/connect/connect-development/index` | 互联 Tab · 不重构 | 1 | 1 |
| `subpages/connect/connect-growth-manage/index` | 互联 Tab · 不重构 | 0 | 0 |
| `subpages/connect/connect-list/index` | 互联 Tab · 不重构 | 3 | 2 |
| `subpages/connect/connect-permission-manage/index` | 互联 Tab · 不重构 | 0 | 0 |
| `subpages/content/content-files-edit/index` | 管理 › 素材 · 不重构 | 4 | 0 |
| `subpages/content/content-files-list/index` | 管理 › 素材 · 不重构 | 2 | 0 |
| `subpages/content/content-group-list/index` | 管理 › 素材 · 不重构 | 8 | 3 |
| `subpages/content/content-select-listsp/index` | 管理 › 素材 · 不重构 | 3 | 2 |
| `subpages/content/notice-detail/index` | 管理 › 素材 · 不重构 | 1 | 2 |
| `subpages/customer/customer-dynamic/index` | 客户 Tab · 不重构 | 1 | 1 |
| `subpages/customer/customer-moment/index` | 客户 Tab · 不重构 | 1 | 1 |
| `subpages/customer/groupchat-dynamic/index` | 管理 › 客户 · 不重构 | 1 | 1 |
| `subpages/customer/inspection-template-edit/index` | 管理 › 客户 · 不重构 | 4 | 9 |
| `subpages/customer/tag-group-list/index` | 管理 › 客户 · 不重构 | 1 | 0 |
| `subpages/customer/template-inspection-info/index` | 管理 › 客户 · 不重构 | 1 | 0 |
| `subpages/equipment/equipment-template-edit/index` | 管理 › 设备 · 不重构 | 3 | 0 |
| `subpages/equipment/equipment-template-list/index` | 管理 › 设备 · 不重构 | 1 | 1 |
| `subpages/files/files-edit/index` | 不重构 | 4 | 0 |
| `subpages/files/files-list/index` | 不重构 | 2 | 1 |
| `subpages/ip/ip-event-list/index` | 管理 › 门店号 · 不重构 | 0 | 0 |
| `subpages/ip/ip-history/index` | 管理 › 门店号 · 不重构 | 1 | 0 |
| `subpages/ip/ip-info/index` | 管理 › 门店号 · 不重构 | 1 | 1 |
| `subpages/ip/ip-module-edit/index` | 管理 › 门店号 · 不重构 | 0 | 0 |
| `subpages/ip/ip-tableTemplate-edit/index` | 管理 › 门店号 · 不重构 | 1 | 3 |
| `subpages/ip/ip-tableTemplate-list/index` | 管理 › 门店号 · 不重构 | 1 | 1 |
| `subpages/mission/task-addAndEdit/enclosure-setting/index` | 管理 › 任务 · 不重构 | 0 | 0 |
| `subpages/poi/cert-from/index` | 管理 › 铺位 · 不重构 | 5 | 1 |
| `subpages/poster/poster-files-edit/index` | 不重构 | 4 | 3 |
| `subpages/poster/poster-files-list/index` | 不重构 | 0 | 0 |
| `subpages/product/product-dynamic/index` | 不重构（不可达） | 1 | 1 |
| `subpages/product/product-template-edit/index` | 管理 › 商品 · 不重构 | 4 | 0 |
| `subpages/product/product-template-list-new/index` | 管理 › 商品 · 不重构 | 2 | 1 |
| `subpages/product/product-template-list/index` | 不重构（不可达） | 1 | 1 |
| `subpages/shop/defined-couponCode-list/index` | 管理 › 门店 · 不重构 | 7 | 1 |
| `subpages/shop/defined-shopTag-list/index` | 管理 › 门店 · 不重构 | 7 | 1 |
| `subpages/shop/definedtag-info/index` | 管理 › 门店 · 不重构 | 5 | 2 |
| `subpages/shop/group-tag-edit/index` | 管理 › 门店 · 不重构 | 4 | 2 |
| `subpages/shop/group-tag-info/index` | 管理 › 门店 · 不重构 | 3 | 1 |
| `subpages/shop/group-tag-list/index` | 管理 › 铺位 · 待定（A7） | 1 | 1 |
| `subpages/shop/shop-event-list/index` | 管理 › 门店 · 不重构 | 1 | 1 |
| `subpages/shop/shop-group-list/index` | 管理 › 门店 · 不重构 | 7 | 2 |
| `subpages/shop/shop-ip/index` | 管理 › 门店 · 不重构 | 2 | 0 |
| `subpages/shop/shop-ranking/index` | 管理 › 门店 · 不重构 | 8 | 2 |
| `subpages/shop/shop-rule-edit/index` | 管理 › 门店 · 不重构 | 0 | 0 |
| `subpages/shop/shop-rule/index` | 管理 › 门店 · 不重构 | 1 | 1 |
| `subpages/shop/shop-select-option/index` | 管理 › 门店 · 不重构 | 1 | 0 |
| `subpages/shop/shop-task-ranking/index` | 管理 › 门店 · 不重构 | 6 | 2 |
| `subpages/shop/shop-template-edit/index` | 管理 › 门店 · 不重构 | 4 | 0 |
| `subpages/shop/tag-detail/index` | 管理 › 铺位 · 待定（A7） | 3 | 3 |
| `subpages/source/source-detail/index` | 管理 › 素材 · 不重构 | 2 | 0 |
| `subpages/source/source-dynamic/index` | 管理 › 素材 · 不重构 | 1 | 1 |
| `subpages/source/source-rule-edit/index` | 管理 › 素材 · 不重构 | 0 | 0 |
| `subpages/source/source-rule/index` | 管理 › 素材 · 不重构 | 0 | 1 |
| `subpages/source/source-tag-edit/index` | 管理 › 素材 · 不重构 | 8 | 0 |
| `subpages/source/source-tag-info/index` | 管理 › 素材 · 不重构 | 4 | 2 |
| `subpages/source/source-tag-list/index` | 管理 › 素材 · 不重构 | 2 | 2 |
| `subpages/source/source-template-edit/index` | 管理 › 素材 · 不重构 | 4 | 0 |
| `subpages/source/source-template-list/index` | 管理 › 素材 · 不重构 | 1 | 2 |
| `subpages/stream/merchant-select-list/index` | 管理 › 上下游 · 不重构 | 2 | 0 |
| `subpages/stream/seller-add/index` | 管理 › 上下游 · 不重构 | 0 | 0 |
| `subpages/stream/seller-type/index` | 管理 › 上下游 · 不重构 | 0 | 1 |
| `subpages/stream/staff-select-list/index` | 管理 › 上下游 · 不重构 | 4 | 0 |
| `subpages/stream/stream-select-list/index` | 管理 › 上下游 · 不重构 | 1 | 0 |
| `subpages/stream/stream-staff-list/index` | 管理 › 上下游 · 不重构 | 5 | 0 |
| `subpages/stream/stream-type/index` | 管理 › 上下游 · 不重构 | 0 | 1 |
| `subpages/stream/template-group-list/index` | 管理 › 上下游 · 不重构 | 10 | 4 |
| `subpages/task/inspection/shop-address/index` | 管理 › 任务 · 不重构 | 0 | 0 |
| `subpages/task/plan-add/index` | 管理 › 任务 · 不重构 | 6 | 0 |
| `subpages/task/plan-edit/index` | 管理 › 任务 · 不重构 | 6 | 2 |
| `subpages/task/plan-form-item/index` | 管理 › 任务 · 不重构 | 0 | 0 |
| `subpages/task/plan-group-list/index` | 管理 › 任务 · 不重构 | 5 | 4 |
| `subpages/task/plan-template-edit/index` | 管理 › 任务 · 不重构 | 5 | 2 |
| `subpages/task/planInfo-detail/index` | 管理 › 任务 · 不重构 | 2 | 0 |
| `subpages/task/staff-select-list/index` | 管理 › 任务 · 不重构 | 4 | 0 |
| `subpages/task/task-addAndChiEdit/index` | 管理 › 任务 · 不重构 | 0 | 1 |
| `subpages/task/task-choose-list/index` | 管理 › 任务 · 不重构 | 1 | 0 |
| `subpages/task/task-data-detail/index` | 管理 › 任务 · 不重构 | 4 | 1 |
| `subpages/task/task-day-monents/index` | 管理 › 任务 · 不重构 | 12 | 13 |
| `subpages/task/task-dependent/index` | 管理 › 任务 · 不重构 | 8 | 3 |
| `subpages/task/task-edit/index` | 管理 › 任务 · 不重构 | 3 | 0 |
| `subpages/task/task-group-detail/index` | 管理 › 任务 · 不重构 | 0 | 4 |
| `subpages/task/task-group-list/index` | 管理 › 任务 · 不重构 | 6 | 1 |
| `subpages/task/task-group/index` | 管理 › 任务 · 不重构 | 0 | 0 |
| `subpages/task/task-groups/index` | 管理 › 任务 · 不重构 | 2 | 2 |
| `subpages/task/task-package-context/index` | 管理 › 任务 · 不重构 | 0 | 0 |
| `subpages/task/task-package-detail/index` | 管理 › 任务 · 不重构 | 0 | 1 |
| `subpages/task/task-package-edit/index` | 管理 › 任务 · 不重构 | 5 | 1 |
| `subpages/task/task-secondMenu/index` | 管理 › 任务 · 不重构 | 0 | 1 |
| `subpages/task/task-sub-list/index` | 管理 › 任务 · 不重构 | 1 | 2 |
| `subpages/task/task-sub/index` | 管理 › 任务 · 不重构 | 0 | 0 |
| `subpages/task/task-sudiAddAndEdit/index` | 管理 › 任务 · 不重构 | 0 | 1 |
| `subpages/task/task-template-edit/index` | 管理 › 任务 · 不重构 | 5 | 0 |
| `subpages/task/task-template-list/index` | 管理 › 任务 · 不重构 | 0 | 1 |
| `subpages/task/task-user-delete/index` | 管理 › 任务 · 不重构 | 1 | 0 |
| `subpages/team/index` | 管理 › 企业管理 · 不重构 | 7 | 14 |
| `subpages/team/manageTeam-detail/index` | 管理 › 企业管理 · 不重构 | 4 | 4 |
| `subpages/team/shopTeam-detail/index` | 管理 › 企业管理 · 不重构 | 3 | 9 |
| `subpages/team/shopTeam-list/index` | 管理 › 企业管理 · 不重构 | 3 | 1 |
| `subpages/team/team-data-statistics/index` | 管理 › 企业管理 · 不重构 | 7 | 0 |
| `subpages/team/team-dynamic/index` | 管理 › 企业管理 · 不重构 | 1 | 1 |
| `subpages/team/team-edit/index` | 管理 › 企业管理 · 不重构 | 4 | 2 |
| `subpages/team/team-list/index` | 管理 › 企业管理 · 不重构 | 1 | 2 |
| `subpages/team/team-manage-list/index` | 管理 › 企业管理 · 不重构 | 8 | 3 |
| `subpages/team/team-manage-staff-list/index` | 管理 › 企业管理 · 不重构 | 2 | 0 |
| `subpages/team/team-rule-edit/index` | 管理 › 企业管理 · 不重构 | 0 | 0 |
| `subpages/team/team-rule/index` | 管理 › 企业管理 · 不重构 | 0 | 1 |
| `subpages/team/team-select-list/index` | 管理 › 企业管理 · 不重构 | 3 | 0 |
| `subpages/team/team-shop-list/index` | 管理 › 企业管理 · 不重构 | 1 | 1 |
| `subpages/team/team-staff-edit/index` | 管理 › 企业管理 · 不重构 | 1 | 2 |
| `subpages/team/team-tag-edit/index` | 管理 › 企业管理 · 不重构 | 8 | 0 |
| `subpages/team/team-tag-info/index` | 管理 › 企业管理 · 不重构 | 4 | 2 |
| `subpages/team/team-tag-list/index` | 管理 › 企业管理 · 不重构 | 2 | 2 |
| `subpages/team/team-template-edit/index` | 管理 › 企业管理 · 不重构 | 4 | 0 |
| `subpages/team/team-template-list/index` | 管理 › 企业管理 · 不重构 | 0 | 2 |
| `subpages/team/teamer-detail/index` | 管理 › 企业管理 · 不重构 | 1 | 6 |
| `subpages/team/teamer-dynamic/index` | 管理 › 企业管理 · 不重构 | 1 | 1 |
| `subpages/team/teamer-list/index` | 管理 › 企业管理 · 不重构 | 2 | 2 |

## 二十六 · 没有老页面承接的新页面

无

## 二十七 · 已知误差与用法

{cols: 22% auto}

| 项 | 说明 |
|---|---|
| 重跑 | `node tools/parity/scan.mjs`；全量数据在 `tools/parity/out/inventory.json`（每条接口的来源调用与文件、未解析片段、操作文案差异、新增接口、服务函数索引） |
| 状态保存 | 本页「状态」列或 `tools/parity/manual.json`（`{ "<老路由>": { "status", "note", "newRoute" } }`）；两处都改时以台账为准；`newRoute` 可手工纠正映射 |
| 映射来源 | manual.json → 各节点架构「原生路由」「原页面去向」表 → 同路径；五个 Tab 组件固定对应。同路径的旧路由重定向壳只用于跳转比对 |
| 老版范围 | 页面入口 + 同分包内真正用到的本地组件（≤3 层）+ `taro-base/pages/**`；不跟随 `taro-base/components`（选人、标签等公共浮层的接口不计入）。服务 / store / utils 等函数模块只经调用计入 |
| 新版范围 | 页面 + `usingComponents`（≤2 层）。服务函数在 vm 沙箱里探测执行（拦截请求层，不发网络），实参取调用点字面量，否则取同文件 `键: 字面量` 候选或任意值 |
| 基础设施接口 | 登录、企业 / 员工信息等 `utils/` 发起的请求两边都不计入比对（老版列在 inventory 的 infra） |
| 假阳性（老版多算） | 老页面里没被调用的死函数、拷贝来的模板代码（如 manage-rule 里的任务 / 计划接口）照样计入；老版本（oldVersion）分支与新版本分支不区分；与服务同名的局部变量调用到同名方法时会误计 |
| 假阴性（新版少算） | 新版服务函数按参数分支选 URL 时只记走到的分支（分派表 `KIND[kind]` 已逐键代入）；动态拼出的跳转（变量 URL、组件属性传入）只认能求值的；接口 / 跳转在全局组件以外的深层模块里也可能漏 |
| 未解析 | 老版调用了服务里不存在的方法（`shop.getWithSellerId`、`poi.shopsCount`，运行时即报错）记为未解析；`{}` 表示路径参数，`≈` 只是路径形状相近 |
| 操作文案 | 只做参考（inventory.json `labels`）：老版取带 onClick 元素与 ActionSheet 文字，新版取全部 WXML 文本与字符串字面量 |
