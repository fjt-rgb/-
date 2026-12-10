---
title: 客户 Tab 架构
subtitle: 原生路由 · 组件组成 · 接口 · 数据对象与枚举 · 存储 · 硬约束 · 原页面去向
audience: internal
state: 草案
updated: 2026-12-09
sources: [src/pages/page-tabBar/index.tsx, taro-base/pages/customer/customer-list/index.tsx, taro-base/pages/customer/user-detail/index.tsx, src/subpages/customer/user-detail-new/index.tsx, src/subpages/customer/user-detail-new/manage-list/index.tsx, src/subpages/customer/customer-field/index.tsx, src/subpages/customer/follower-list/index.tsx, src/subpages/customer/customer-followup/index.tsx, taro-base/pages/customer/seller-detail/index.tsx, taro-base/services/sc/member.ts, taro-base/services/sc/seller.ts, taro-base/utils/wx.ts, taro-base/config/api.ts, docs/design/_legacy/30-customer/cus-architecture.md, docs/design/_legacy/30-customer/cus-implementation.md]
---

> **一分钟读懂**
> **① 组成** —— Tab 壳内组件 `tab-customer` + `subpages/customer` 分包 6 个页面；`customer-list` 组件与管理 › 客户共用。
> **② 接口** —— 客户 `members`、SCRM 代理 `fb/data`（返回 JSON 字符串）、商户 `sellers`、统计、活动 / 卡券 / 订单、上传、小程序码。
> **③ 约束** —— 只在企业微信内；商户与全企业客户仅管理员；改标签与服务群要求当前客服是自己；企微 JSSDK 只能真机验证。

## 一 · 原生路由与组件

{cols: 38% 14% auto}

| 原生页 / 组件 | 包 | 原页面 |
|---|---|---|
| `components/tab-customer`（Tab 壳内） | 主包 | `pages/customer/customer-list` → `taro-base/pages/customer/customer-list` |
| `subpages/customer/user-detail/index` | 客户分包 | `subpages/customer/user-detail`（旧画像）+ `subpages/customer/user-detail-new` |
| `subpages/customer/customer-field/index` | 客户分包 | 同名 |
| `subpages/customer/follower-list/index` | 客户分包 | 同名 |
| `subpages/customer/customer-followup/index` | 客户分包 | 同名 |
| `subpages/customer/record-list/index` | 客户分包 | `user-detail-event-list` + `user-detail-activity-list` + 旧画像四类记录浮层 |
| `subpages/customer/seller-detail/index` | 客户分包 | 同名（re-export taro-base） |

{cols: 26% auto}

| 组件 | 职责 |
|---|---|
| `customer-list`（客户分包，Tab 通过占位组件按需注入） | 好友列表：搜索、排序、筛选、分页、卡片、多选；`scope=tab｜manage` 决定显示哪些筛选与底栏 |
| `customer-card` | 客户卡片：头像、`@微信/@企业`、添加人、标签、渠道、聊天 / 写跟进 |
| `seller-list` | 服务商 / 普通商户列表与排序 |
| `service-chat` | 服务群状态机 + 建群浮层；画像与侧边栏共用 |
| `date-range-sheet`（公共） | 区间日历，≥1 天 |
| `ec-chart`（公共，分包内） | 商户详情折线 |
| 企微插件 `contactPlugin`（`wx5917c8c26f85c588`） | 员工姓名显示（企微隐私限制，不能直接拿名字） |

宿主页 `onPullDownRefresh` / `onReachBottom` 经 `selectComponent` 转调 `tab-customer.refresh()` / `loadMore()`；分页状态放组件实例，不用模块级变量。

## 二 · 接口

服务前缀：`SC=/sc/v1`、`SC2=/sc/v2`、`TC=/tc/v1`、`XC=/xc/v1`；全部经统一请求层（原订单直连 `vinci-api` 改走请求层）。SCRM 代理统一封装 `scrm.call(api, data)`：`POST /sc/v1/sellers/{sellerId}/fb/data`，body `{api, ...data}`，内置 `JSON.parse(data)` 与 try/catch。

{cols: 7% 40% auto}

| 方法 | 路径 | 用途 |
|---|---|---|
| GET | `/sc/v1/sellers/{sellerId}/members?pageNum&pageSize=20&sort&realNameLike&tagIds&lost&staffWxUserid&createdTimeGte&createdTimeLte&externalUserId&thirdUnionId&metadataKey&metadataValue` | 好友列表；画像按 eid / uid 查 |
| GET · PUT · DELETE | `/sc/v1/sellers/{sellerId}/members/{id}` | 画像读取；改跟进人标签；删除客户 |
| POST | `fb/data` api=`/customer/c/info` | 客户基础信息（头像、备注、性别、来源、渠道） |
| POST | `fb/data` api=`/customer/c/get_follower_list` | 跟进客服（`followerUserId name avatar lost addWay createTime chatArchivesOpen`） |
| POST | `fb/data` api=`/customer/c/get_tag`（`tagType=1`） | 选中客服给的标签 |
| POST | `fb/data` api=`/customer/event/c/listV2` · `/customer/event/c/addEvent` | 跟进记录读取 / 新增 |
| POST | `fb/data` api=`/customer/field/c/get_temp_config` · `getInfo` · `add_or_update` · `delete` | 字段模板、字段值、保存、解绑服务群 |
| POST | `fb/data` api=`/customer/c/detailV2` · `/statistic/h5visitRecord` | 填表记录、扫码 / 行为记录（字段待后端，D6） |
| GET | `/sc/v2/sellers/{sellerId}/activities?type=GROUP_CHAT&actorId=` | 客户所在群 |
| GET | `/sc/v1/sellers/{sellerId}/participants?append=ACTIVITY&thirdUnionIds=` | 参与活动 |
| GET | `/sc/v1/sellers/{sellerId}/coupons?append=COUPON_MOLD_DETAIL&thirdUnionIds=` | 卡券 |
| GET | `/tc/v1/orders?bizCode=701,501&source=206&sellerId&createdTimeGe&<客户过滤>` | 近 30 天订单金额；成交信息 |
| GET | `/sc/v1/sellers/{sellerId}/configs?type=GROUP_CHAT_TEMPLATE[&metadataKey=ownerIds&metadataValue=]` | 建群预设模板 |
| GET | `/sc/v1/sellers/{sellerId}/staffs?wxUserids&status=ON&wxCpStatus=1` | 企微选人后换员工 |
| UPLOAD | `/sc/v1/sellers/{sellerId}/files`（`type=IMAGE, catalogId=customer`） | 跟进图片 |
| POST | `/xc/v1/miniapps/{appId}/qr-codes/unlimit` | 客户码、商户码 |
| GET | `/sc/v1/sellers?wxMiniAppFbContactInstalled=true&type&facilitatorId&nameLike&sort&append` | 服务商 / 普通商户列表 |
| GET | `/sc/v1/sellers/{id}?append=wx_cp_statistics` | 商户信息与客户统计 |
| POST | `/sc/v1/sellers/{id}/vinci_seller_shop_count_stat/statistics` | 商户门店折线（区间参数待后端确认） |
| GET | `/sc/v1/sellers/{sellerId}/shops` · `staffs` | 商户门店数、员工数 |

## 三 · 数据对象与枚举

{cols: 20% auto}

| 对象 | 关键字段 / 枚举 |
|---|---|
| Member（客户） | `id realName createdTime tags[] definedTagList[] thirdUnionId metadata.new_eid user{id,avater} wxCpCustomer{avatar,name,type,corpName,externalUserId,unionId} wxCpCustomerFollower{userId,addWay,remark,tags[{tag_id,tag_name}]}` |
| `wxCpCustomer.type` | 1 微信用户（`@微信`，不能单聊）· 2 企业微信用户（`@corpName`） |
| addWay 添加渠道 | 0 未知 · 1 扫描二维码 · 2 搜索手机号 · 3 名片分享 · 4 群聊 · 5 手机通讯录 · 6 微信联系人 · 7 微信好友申请 · 8 第三方应用自动添加 · 9 搜索邮箱 · 201 内部成员共享 · 202 管理员 / 负责人分配 |
| 跟进事件 content | JSON 字符串 `{value:{date,explain,imgList[]},type,typeName}`；type：`ADD_FOLLOW` 记录、`ADD_PLAN` 计划 |
| 客户字段 | `[{id,name,value}]`；其中 `serviceChatId` 为服务群 |
| Seller.type | `DEFAULT` 普通商户 · `SUPPLIER` 供应商 · `FACILITATOR` 服务商 · `INDIVIDUAL` 个人商户 |
| 选中客服 | 自己在跟进人中 → 自己；否则主跟进人 `wxCpCustomerFollower.userId` |

## 四 · 存储

本节点不新增本地存储；`account`（`openId`、`seller.id`）、token、职位由应用壳维护。列表与画像之间的刷新通知用 `eventChannel`，不用全局变量。

## 五 · 硬约束

{cols: 26% auto}

| 约束 | 内容 |
|---|---|
| 企业微信 | `openEnterpriseChat`（单聊 / 打开群 / 新建群，`userIds` 用 `;` 分隔，含微信用户时总人数 ≤40）、`selectEnterpriseContact`、`getCurExternalContact/Chat` 都先经 `qyCheckSession`；非企微直接提示 |
| 职位 | 商户段与商户详情仅 `ADMIN` 且本企业非 `DEFAULT`；非管理员好友列表强制 `staffWxUserid=自己`；建群模板非管理员按 `ownerIds` 过滤 |
| 写操作 | 改标签、服务群要求选中客服是自己 |
| 写死常量 | 飞冰企业 ID（服务商列表去掉 `facilitatorId` 的特例）集中到 `config`，不散落页面 |
| 包体 | `customer-list`、`ec-chart` 放客户分包；Tab 组件用占位组件 + 分包异步化引入 |

## 六 · 原页面去向

{cols: 40% 14% auto}

| 原页面 | 状态 | 去向 |
|---|---|---|
| Tab 内嵌 `taro-base/pages/customer/customer-list`（SellerList / UserList） | 重构 | `components/tab-customer` + `seller-list` + `customer-list(scope=tab)` |
| `subpages/customer/user-detail`（旧画像） | 合并 | `subpages/customer/user-detail` |
| `subpages/customer/user-detail-new` | 合并 | `subpages/customer/user-detail`（以本页为底）；调用方（管理 › 客户列表、门店号详情）改路由，过渡期旧路由 `redirectTo` |
| `subpages/customer/customer-field` · `follower-list` · `customer-followup` | 重构 | 同名 |
| `subpages/customer/user-detail-event-list` · `user-detail-activity-list` | 合并 | `subpages/customer/record-list?kind=` |
| `subpages/customer/seller-detail` | 重构 | 同名；「设置」页签不做 |
| `pages/customer/*`（根目录未注册）、`subpages/customer/seller-base-detail`（注册已注释）、`customer-dynamic` / `customer-moment`（孤儿） | 不重构 | — |
