---
title: 客户 · 架构
subtitle: 页面 · 组件 · 接口 · 数据 · 权限合同 · 只写 newVersion 可达部分
audience: internal
state: 草案
updated: 2026-12-09
sources: [src/app.config.ts, src/pages/page-tabBar/index.tsx, src/pages/tool/index.tsx, src/main/index/index.tsx, src/subpages/customer/index.tsx, src/subpages/customer/customer-list/index.tsx, src/subpages/customer/user-detail-new/index.tsx, src/subpages/customer/user-detail-new/manage-list/index.tsx, src/subpages/customer/customer-followup/index.tsx, src/subpages/customer/user-detail-event-list/index.tsx, src/subpages/customer/user-detail-activity-list/index.tsx, src/subpages/customer/clientele/index.tsx, src/subpages/customer/clientele-group-list/index.tsx, src/subpages/customer/clientele-select-list/index.tsx, src/subpages/customer/groupchat-detail/index.tsx, src/subpages/customer/customer-base/index.tsx, src/subpages/customer/customer-limit/index.tsx, src/subpages/customer/inspection-template-list/index.tsx, src/subpages/customer/customer-edit/index.tsx, src/pages/subpackage/groupchat/groupchat-list/index.tsx, src/pages/subpackage/groupchat/groupchat-template-list/index.tsx, src/pages/subpackage/groupchat/groupchat-template-edit/index.tsx, src/pages/subpackage/employee/employee-list/index.tsx, src/pages/subpackage/order/order-list/index.tsx, src/pages/subpackage/coupon/coupon-list/index.tsx, src/pages/subpackage/market/market-list/index.tsx, src/pages/subpackage/market/market-pay/index.tsx, taro-base/config/api.ts, taro-base/services/request.ts, taro-base/services/request-base.ts, taro-base/services/sc/seller.ts, taro-base/services/sc/member.ts, taro-base/services/sc/order-me-sc.ts, taro-base/services/sc/configs.ts, taro-base/services/mc/tasks.ts, taro-base/services/mc/activity.ts, taro-base/services/xc/cps.ts, taro-base/services/xc/miniapps.ts, taro-base/services/upload.ts, taro-base/utils/wx.ts, taro-base/utils/seller.ts, taro-base/utils/index.ts, taro-base/pages/customer/customer-list/index.tsx, taro-base/pages/customer/customer-list/components/user-list/index.tsx, taro-base/pages/customer/customer-list/components/seller-list/index.tsx, taro-base/pages/customer/user-detail/index.tsx, taro-base/pages/customer/user-detail/components/*, taro-base/pages/customer/customer-field/index.tsx, taro-base/pages/customer/follower-list/index.tsx, taro-base/pages/customer/seller-detail/index.tsx, taro-base/pages/groupchat/groupchat-detail/index.tsx, taro-base/components/InfoPage/index.tsx, taro-base/components/Table/index.tsx, taro-base/components/filter/index.tsx, taro-base/components/CustomGridChecked/index.tsx, taro-base/components/ContactPlugin/index.tsx]
---

> **一分钟读懂**
> **① 边界** —— `subpages/customer` 分包（新版可达 16 页）+ `pages/subpackage` 下 groupchat/employee/order/coupon/market 的 9 页 + 客户 tab 内嵌组件；不含标签中心、门店、任务、数据模块的页面。
> **② 页面怎么连** —— 两条主链：tab 链（`taro-base` CustomerList → `user-detail`/`seller-detail`）与管理链（`subpages/customer/index` → 列表 → `user-detail-new` → 跟进/字段/群）。页间传参靠 query 与 `eventChannel`。
> **③ 数据从哪来** —— 主要是 `sc/v1`：`members`（客户）、`sellers/{id}/fb/data`（SCRM 代理，返回 JSON 字符串）、`sellers/{id}/{api}/statistics`（报表）、`sc/v2 activities`（客户群）；少量 `mc/v1`、`xc/v1`、`tc/v1`、`uc/v1`。
> **④ 硬约束** —— 企微 JSSDK（`wx.qy.*`）只在企微内可用；ADMIN 才见商户与全量客户；多处写死企业 ID / 门店 ID。
> **⑤ 实现者最该注意** —— `getCustomerData` 代理的 `data` 是字符串，需 `JSON.parse`；客户群在 sc v2 与 mc v1 两套接口间切换；若干接口/统计口径有缺陷，重构直接修正（见原型第六节"原行为 → 重构后行为"）；重构后合并为 22 个原生页（见台账一节）。

## 一 · 定义与边界

{cols: 20% auto}

| 项 | 内容 |
|---|---|
| **包含** | 客户 tab 内嵌组件；`subpages/customer/*` 新版可达页；`pages/subpackage/groupchat/{groupchat-list,groupchat-detail,groupchat-template-list,groupchat-template-edit}`；`employee/employee-list`；`order/order-list`；`coupon/coupon-list`；`market/{market-list,market-pay}` |
| **不含（出口）** | 标签中心 `pages/subpackage/tag/*`、`compon/*`（公共选择页）、门店 `subpages/shop/*`、任务 `subpages/task/*`、数据 `taro-base/pages/data/*`、原生卡券 `native/page/workspace/couponActivity/*`、`pages/subpackage/success` |
| **只写新版** | 「管理」页 `newList` 中「线上客户网络 › 客户」是唯一新版入口；老版 `moduleList` 里的群聊列表/创群模板/裂变群模板/好友上限/批量加好友入口列入排除 |
| **共享页** | `groupchat-list`、`groupchat/groupchat-detail`、`employee-list`、`customer-limit` 主要由其他模块调用，归本模块重构 |

## 二 · 全景图

```mermaid
flowchart LR
  TB[page-tabBar 客户tab<br/>taro-base CustomerList] -->|SellerList| SD[seller-detail]
  TB -->|UserList| UD[user-detail 旧画像]
  UD -. 死链 .-> X1[/pages/subpackage/customer/*/]
  UD -->|side 有群| GD2[groupchat/groupchat-detail 群画像]
  TOOL[管理 newList 客户] --> HUB[subpages/customer/index]
  HUB --> CL[customer-list]
  HUB --> CLT[clientele]
  HUB --> ITL[inspection-template-list]
  HUB --> GTL[groupchat-template-list]
  HUB --> CGL[clientele-group-list]
  HUB --> EXT1[tag-group-list / template-list / trends-list 跨模块]
  CL --> UDN[user-detail-new]
  CL --> CF[customer-followup]
  UDN --> FLD[customer-field]
  UDN --> FL[follower-list]
  UDN --> CF
  UDN --> EVL[user-detail-event-list]
  UDN --> ACL[user-detail-activity-list]
  UDN --> CLT
  UDN --> NCP[native couponList 跨模块]
  CLT --> GD[groupchat-detail 客户群详情]
  CGL --> GD
  GD --> CB[customer-base]
  CGL -->|level2| CGL2[clientele-group-list 二级]
  CGL2 --> CSL[clientele-select-list]
  ITL --> CE[customer-edit]
  GTL --> GTE[groupchat-template-edit]
  SHOP[shop/poi/ip 模块] --> GCL[groupchat-list 门店群配置]
  GCL --> CSL
  GCL --> GD
  SHOP --> EMP[employee-list]
  SHOP --> GD2
  IP[ip/index] --> LIM[customer-limit]
  MAIN[main/index 非企微] --> MKT[market-list]
  MKT <-->|TabBar redirectTo| ME[pages/me]
  ME --> OL[order-list]
  ME --> CPL[coupon-list]
  PD[product-detail 60模块] --> PAY[market-pay]
  PAY --> SUC[success]
```

## 三 · 组成

### 3.1 页面表

{cols: 26% 12% 26% 18% auto}

| 路由 | 标题 | 职责 | 入参 | 主要组件 |
|---|---|---|---|---|
| （tab 内嵌）`pages/customer/customer-list` → `taro-base/pages/customer/customer-list` | 无导航标题 | 服务商/普通商户/企微好友三段 tab | 无 | AtTabs、SellerList、UserList |
| `subpages/customer/user-detail/index` | 客户详情（自绘"客户画像"） | 旧画像：客服切换、标签、7 类记录浮层、管理菜单、客户码 | `id` / `uid` / `eid` / `side` / `quick` | AtTabBar、AtFloatLayout、ManageList(taro-base)、7 个记录组件 |
| `subpages/customer/seller-detail/index` | 商户详情（自绘） | 商户 4 页签：商家、门店排行、数据、设置（版本开关） | `id`、`role`、`hide`、`firstIndex/secondIndex/thirdIndex` | InfoPage(pageCurrent=2)、EchartsOptions、CustomEcharts、ShopRankings、TabCorpStatis、AtSwitch |
| `subpages/customer/index` | 客户（自绘） | 枢纽：客户页、客户群页、管理页 | 无 | InfoPage、CustomEcharts、EchartsOptions、Trends、LookBtn、AtCalendar |
| `subpages/customer/customer-list/index` | 客户列表 | 新版客户列表：类型/渠道/标签筛选、批量编辑标签 | `shopId`、`type`（客户类型 id） | EchartsOptions、CustomGridChecked、Filter、Picker、Table、ContactPlugin |
| `subpages/customer/user-detail-new/index` | 客户画像（自绘） | 新画像：信息卡 + 群/活动/卡券/跟进摘要；设置页菜单 | `id`、`userId`、`externalUserId`、`unionId`、`uid`、`eid`、`side`、`quick` | InfoPage、ManageList(本地)、AtActionSheet、AtFloatLayout |
| `subpages/customer/customer-field/index` | 客户详情 | 客户基础信息 + 自定义字段展示/编辑 | `unionId`、`externalUserId` | AtTabs(vertical)、AtList、AtInput |
| `subpages/customer/follower-list/index` | 跟进团队 | 客户的全部跟进客服 | `unionId`、`externalUserId` | AtAvatar、Empty |
| `subpages/customer/customer-followup/index` | 添加跟进记录 / 添加跟进计划 | 写跟进事件 | `unionId`、`externalUserId`、`type`(0 记录/1 计划) | AtTextarea、Picker(date)、BottomBtnGroup |
| `subpages/customer/user-detail-event-list/index` | 跟进记录 | 跟进事件全量列表 | `unionId`、`externalUserId` | Empty |
| `subpages/customer/user-detail-activity-list/index` | 活动列表 | 客户参与的活动 | `thirdUnionId` | — |
| `subpages/customer/clientele/index` | 群聊列表 | 客户群列表、分组筛选、关联门店 | `shopId`、`select`、`type`(默认 GROUP_CHAT)、`actorId` | CustomGridChecked、Filter、Table、AtCheckbox |
| `subpages/customer/groupchat-detail/index` | 客户群详情（自绘） | 群成员、群公告、最新动态；关联门店 | `id`、`fixSellerId` | InfoPage(showQrcode)、Trends、AtActionSheet |
| `subpages/customer/customer-base/index` | 群人数列表 | 全部群成员 | `id` | AtAvatar |
| `subpages/customer/inspection-template-list/index` | 客户群群发 | 群发任务列表 + 新增 | `choose` | Filter、ContactPlugin、AtButton |
| `subpages/customer/customer-edit/index` | 设置群发（自绘） | 群发表单（发布不调接口） | 无 | Input、AtTextarea、Picker |
| `subpages/customer/clientele-group-list/index` | 客户群分组 / 分组名 | 一级：分组列表；二级：分组内客户群与管理 | `type`、`pid`、`level`、`select`、`selectedIds`、`name` | AtModal、AtActionSheet、DocHeader、ContactPlugin |
| `subpages/customer/clientele-select-list/index` | 选择客户群（自绘） | 搜索并选择/移除客户群 | `isBack`、`shopId`；eventChannel `openShopSelectList` | AtSearchBar、AtActionSheet |
| `subpages/customer/customer-limit/index` | 好友上限列表 | 好友达上限的员工及关联门店 | 无 | DocHeader、contactPlugin |
| `pages/subpackage/groupchat/groupchat-list/index` | 团队内部群（实为"门店群配置"） | 门店裂变群链接 + 门店关联社群 | `id`(门店)、`name`、`type`、`level` | Picker、BottomBtnGroup |
| `pages/subpackage/groupchat/groupchat-detail/index` | 群画像 | 群基本信息、今日入/退群、成员列表 | `id`、`fixSellerId`、`masterId` | AtTabs、AtTag、AtAvatar |
| `pages/subpackage/groupchat/groupchat-template-list/index` | 客户群模板 | 建群客服模板列表、删除 | 无 | AtButton |
| `pages/subpackage/groupchat/groupchat-template-edit/index` | 编辑模板 | 模板名、客服、所属人 | `id` | Card、AtInput、contactPlugin |
| `pages/subpackage/employee/employee-list/index` | 企业员工列表 | 员工单选/多选器 | `type`(radio/checked)、`search`、`searchValue`；eventChannel `staffList` | Filter、AtSwitch |
| `pages/subpackage/order/order-list/index` | 订单中心 | 我的/企业订单 | `type=corp` | AtCard、AtListItem |
| `pages/subpackage/coupon/coupon-list/index` | 兑换券中心 | 未使用/已使用兑换券 | 无 | AtTabs、Card |
| `pages/subpackage/market/market-list/index` | 应用商城（自绘） | 品牌信息 + 内容卡片 + 详情抽屉 | 无 | Header、Banner、AtDrawer、previewDescribe、TabBar |
| `pages/subpackage/market/market-pay/index` | 购买 / 购买{产品名} | 确认购买、填信息、支付 | eventChannel `acceptDataFromOpenerPage {appInfo, shareInfo}` | Card、ProductList、AtInput |

本表为原路由合同；重构后合并为 22 个原生页（两套画像 → `user-detail`，两套群详情 + 群人数 → `groupchat-detail`，群列表与选择页 → `clientele?mode=pick`，两个记录列表 → `record-list?kind=`），清单见台账一节。

### 3.2 组件表

{cols: 22% 34% auto}

| 组件 | 来源 | 用途 |
|---|---|---|
| InfoPage | `taro-base/components/InfoPage` | 自绘头 + 彩色信息头 + 底部 AtTabBar 多页签容器；可选二维码浮层（`xc miniapps qr-codes/unlimit`） |
| Filter | `taro-base/components/filter` | 搜索框（confirm 写入 `filterConfig[searchFiledName]`）+ 排序 ActionSheet（`sort=字段,asc|desc`） |
| Table | `taro-base/components/Table` | 渲染 `{id,data,template}` 卡片列表 + 底部"批量操作"切换多选 |
| CustomGridChecked | `taro-base/components/CustomGridChecked` | 三列网格单选，再点取消 |
| EchartsOptions | `taro-base/components/EchartsOptions` | 标签组 / Picker 单选 |
| CustomEcharts | `taro-base/components/CustomEcharts` + `ec-canvas` | 折线图 |
| Trends | `taro-base/components/Trends` | footprints 动态时间线 |
| ContactPlugin / `contactPlugin` | 企微通讯录展示插件 `wx5917c8c26f85c588@2.2.5` | 用 openid+corpid 显示员工姓名（企微隐私限制，不能直接拿名字） |
| TagSelector | `taro-base/components/TagSelector` | tab 列表筛选标签浮层 |
| LookBtn、Empty、DocHeader、Card | taro-base | "查看全部"、空态、说明头、卡片 |
| BottomBtnGroup、TabBar、ProductList、Hr | `src/components` | 底部按钮组、非企微底栏、商品条目、间距 |
| ManageList | `subpages/customer/user-detail-new/manage-list`（新）/ `taro-base/pages/customer/user-detail/components/manage-list`（旧） | 画像"设置/管理"菜单 + 建服务群浮层 |
| SellerList / UserList | `taro-base/pages/customer/customer-list/components/*` | tab 内两种列表 |
| ShopRankings、TabCorpStatis(PageCorp) | `taro-base/pages/shop/shop-list_1`、`taro-base/pages/data/components/page-corp` | 商户详情第 2/3 页签（跨模块） |

## 四 · 运转

{cols: 22% auto}

| 流程 | 步骤 |
|---|---|
| **请求层** | 统一拦截器：带 `Authorization: bearer {qw-accessToken|wx-accessToken}`（URL 含 `pay`/`order` 时强制用 `wx-accessToken`）、`X-Group-Encrypted/Iv`；URL 中 `{sellerId}` 用 `data.sellerId` 或当前企业替换；成功判据 `2xx 且 code∈{0,200,空}` |
| **SCRM 代理** | `seller.getCustomerData(api, data)` = `POST /sc/v1/sellers/{sellerId}/fb/data`，body `{api, ...data}`；响应 `data` 为 JSON 字符串，页面 `JSON.parse` |
| **客户画像加载**（新） | `getAccountInfo` → `member.get(id)`（有 `thirdUnionId` 时拉活动、卡券前 3 条）→ 若 `type==1&&thirdUnionId` 或有 `new_eid`/`eid`：`/customer/c/info`、`/customer/c/get_group_chat_list`、`/customer/c/get_follower_list` → 选中客服（自己是跟进人则自己，否则主跟进人）→ `/customer/c/get_tag`；并行 `/customer/event/c/listV2`、订单、`/customer/field/c/getInfo`、群列表 `activity.getList(actorId=userId)` |
| **侧边栏打开画像** | `side` 存在 → `wx.qy.getCurExternalContact` → `member.getList(externalUserId)`；同时 `wx.qy.getCurExternalChat` 有群 → `redirectTo groupchat/groupchat-detail?id={chatId}` |
| **服务群** | 是否好友（跟进人含自己）→ 有 `serviceChatId` 字段：`openEnterpriseChat(chatId)`，`errCode==-100` 提示并可 `/customer/field/c/delete`；无：弹建群浮层 → 模板（`configs type=GROUP_CHAT_TEMPLATE`，非 ADMIN 按 `ownerIds`）或自定义客服 ≥2 → `openEnterpriseChat(groupName, externalUserId, userIds)` → `errCode==0` 写 `/customer/field/c/add_or_update {serviceChatId: chatId}` |
| **改客户标签（新版画像）** | 仅当前客服=自己 → `compon/tag/tag-select-list`（`categoryCode=CUSTOMER_TAG`）→ 保留最高等级标签与非 CUSTOMER_TAG 标签 + 新选 → `member.put({...customerInfo, wxCpCustomerFollower.tags})`（原代码另写 `realName:"murphy"`，重构不写） |
| **批量改标签（新列表）** | 底部"批量操作"→ 勾选 → "编辑标签"→ 确认 → 打开标签选择页 → 完成后对所有选中 `member.put({...data, tags})`（原代码对每个选中项各开一次标签页，重构只开一次） |
| **客户群加入分组** | 二级分组页"添加客户群"→ `clientele-select-list`（emit `openShopSelectList {selectedIds, catalog}`）→ 点"加客户群"emit `finishShopSelectList` → 分组页逐个 `mc activity.put({...chat, catalogs:[catalog]})`；"已添加"点开 → 移除 → emit `handleRemove` → `put catalogs:[{id:'default'}]` |
| **跟进** | `customer-followup` 校验 explain/date → 上传图片 `uploadFile /sc/v1/sellers/{id}/files` → `/customer/event/c/addEvent {content: JSON{value:{date,explain,imgList},type:ADD_FOLLOW|ADD_PLAN}, eventType:CUSTOM_EVENT, userId:openId}` → 返回 |
| **商城支付** | `requestSubscribeMessage` → `POST me/orders`（bizCode 803, source 207）→ `POST me/orders/{id}/pay {sellerId:CORPID, payType:30, hf:{wxMiniAppId:APPID}}` → `requestPayment(res.data.wx)` → `redirectTo success?type=pay` |

## 五 · 数据与归属

### 5.1 接口表

服务前缀：`SC=/sc/v1`、`SC2=/sc/v2`、`MC=/mc/v1`、`TC=/tc/v1`、`UC=/uc/v1`、`XC=/xc/v1`，经统一请求层（域名 `DOMAIN` 由构建配置注入）；"直连"表示页面自己用 `wx.request` 打 `https://vinci-api.feibing.tech`，不经拦截器。

{cols: 7% 28% 8% 21% 20% auto}

| 方法 | 路径 | 前缀 | 入参 | 关键返回字段 | 调用页面 |
|---|---|---|---|---|---|
| GET | `/sellers/{sellerId}/members` | SC | `pageNum,pageSize,sort,realNameLike,tagIds,addWay,memberType,status=ON,staffWxUserid,shopIds,lost,createdTimeGte/Lte,thirdUnionId,externalUserId,metadataKey/Value` | `data[]:{id,realName,createdTime,tags[],definedTagList[],thirdUnionId,metadata.new_eid,user{id,avater},wxCpCustomer{avatar,name,type,corpName,externalUserId,unionId},wxCpCustomerFollower{userId,addWay,remark,tags[{tag_id,tag_name,group_name}]}}`、`total` | tab UserList、customer-list、user-detail(-new) |
| GET | `/sellers/{sellerId}/members/{id}` | SC | `id` | 同上单条 | user-detail(-new) |
| PUT | `/sellers/{sellerId}/members/{id}` | SC | 整条 member + `tags` 或 `wxCpCustomerFollower.tags` | — | customer-list 批量标签、user-detail-new 标签 |
| DELETE | `/sellers/{sellerId}/members/{id}` | SC | `id` | — | user-detail-new 删除 |
| POST | `/sellers/{sellerId}/fb/data` api=`/customer/c/info` | SC | `externalUserId,userId` | `avatar,remark,name,gender,addWay,state,stageId,stageName`（完整字段需后端提供，见台账三节） | user-detail(-new)、customer-field |
| 〃 | api=`/customer/c/get_follower_list` | SC | `unionId,externalUserId` | `[{followerUserId,name,avatar,lost,addWay,createTime,chatArchivesOpen}]` | user-detail(-new)、follower-list |
| 〃 | api=`/customer/c/get_group_chat_list` | SC | `unionId,externalUserId` | 数组，字段需后端提供（新画像只用长度，且已注释显示） | user-detail(-new) |
| 〃 | api=`/customer/c/get_tag` | SC | `unionId,externalUserId,userId,tagType=1` | `[{tags:[{tagId,tagName}]}]` | user-detail(-new) |
| 〃 | api=`/customer/c/edit_tag` | SC | `unionId,externalUserId,userId,tagIdList` | `message=="成功"` | 仅旧代码路径（新画像未接 UI） |
| 〃 | api=`/customer_stage/c/list`、`/customer_stage/c/user/update` | SC | `beforeStageId,afterStageId…` | 阶段列表 | 加载但 UI 已注释 |
| 〃 | api=`/customer/event/c/listV2` | SC | `page,pageSize,eventType=CUSTOM_EVENT,unionId,externalUserId,(eqType)` | `{list:[{content(JSON 字符串: value{explain,date,imgList}),createTime,name,eventType,eventTypeName}],total}` | user-detail-new、event-list、旧画像行为轨迹/跟进记录 |
| 〃 | api=`/customer/event/c/addEvent` | SC | `externalUserId,unionId,userId,content,eventType=CUSTOM_EVENT` | — | customer-followup |
| 〃 | api=`/customer/field/c/get_temp_config` | SC | — | 字段名字符串数组 | customer-field |
| 〃 | api=`/customer/field/c/getInfo` | SC | `unionId,externalUserId` | `[{id,name,value}]`（含 `serviceChatId`） | customer-field、ManageList |
| 〃 | api=`/customer/field/c/add_or_update` | SC | `unionId,externalUserId,fields[{id?,name,value}]` | — | customer-field、ManageList 建群 |
| 〃 | api=`/customer/field/c/delete` | SC | `unionId,externalUserId,ids[]` | — | ManageList |
| 〃 | api=`/customer/c/detailV2`、`/statistic/h5visitRecord` | SC | `page,pageSize,unionId,externalUserId,(isGroupByDay,startDate,endDate)` | 字段需后端提供 | 旧画像 填表/扫码记录 |
| POST | `/sellers/{sellerId}/fb/data` api=`/crowd/c/list`（`fb.post`） | SC | `page,pageSize=3,userId=openId` | `{list}`（取回未渲染） | subpages/customer/index |
| GET | `/sellers/{id}` | SC | `append=wx_cp_statistics` | `name,description,logo,type,statusName,metadata{corp_industry,corp_sub_industry,qyVersion},corpStatisticsVo{customerCount,todayIncreaseCustomerCount,yesterdayIncreaseCustomerCount,weekIncreaseCustomerCount,lxCustomerCount}` | 枢纽页、seller-detail、getSellerInfo |
| GET | `/sellers` | SC | `pageNum,pageSize,wxMiniAppFbContactInstalled=true,sort,append,facilitatorId,type,nameLike` | `name,description,logo,type,facilitatorSellerCount,defaultSellerCount,shopCount,createdTime,corpStatisticsVo` | tab SellerList、seller-detail(员工数) |
| PUT | `/sellers/{id}/metadata/qyVersion` | SC | body=true/false | — | seller-detail 设置 |
| POST | `/sellers/{id}/{api}/statistics` | SC | api=`common_seller_stat`/`vinci_rpt_custome_login_stat`/`vinci_seller_group_data_stat`/`vinci_shop_rpt_fb_customer_stat`/`vinci_seller_shop_count_stat`/`rpt_employee_customer_limit_stat` + 日期等 | `data` 为 JSON 字符串；字段见 5.2 | 枢纽页、seller-detail、customer-limit |
| GET | `/sellers/{sellerId}/footprints` | SC | `type=LOG,targetType=sellerMember|task_v2,targetId,pageNum,pageSize` | 动态列表（字段归 01 Trends 统一写） | 枢纽页、groupchat-detail |
| GET | `/sellers/{sellerId}/contents` | SC | `type=CUSTOMET_TYPE_PATTERN,status=PUBLISHED`；商城 `catalogId=676143a9…` | `id,title,body(JSON 含 logo/control_list),metadata{attributeList,cover,blockList},description,creator,modifiedTime` | 枢纽页、customer-list、market-list |
| GET | `/sellers/wwa0eca081a49d28e9/contents/{id}` | SC | `sellerId` 写死 | 同上 | market-list 详情 |
| GET/PUT | `/sc/v2/sellers/{sellerId}/activities[/{id}]` | SC2 | `type=GROUP_CHAT,pageNum,pageSize,createdTimeGte,actorId,shopId,catalogId,nameLike,sort` | `id,name,realNum,brief,shops[],owner{id,login,nickName},sellerId,createdTime,startTime,actors[{id,metadata{name,type,joinTime,exitTime,userId}}],tags,metadata.tagList` | 枢纽页、clientele、groupchat-detail ×2、customer-base、customer-edit、user-detail-new |
| GET/PUT | `/mc/v1/activities` | MC | `type=GROUP_CHAT,catalogId,nameLike,shopId,sellerId` / 整条 + `catalogs` | 同上 | clientele-group-list、clientele-select-list |
| GET/POST/PUT/DELETE | `/sellers/{sellerId}/catalogs[/{id}]` | SC | `type=GROUP_CHAT,sort` / `{name,order,icon,type}` | `id,name` | clientele、clientele-group-list |
| PUT | `/sellers/{sellerId}/shops/{id}` | SC | `id,name,wxGroupChatIds,wxGroupChats` 或 `metadata.groupLink` | 门店 | clientele、groupchat-detail、groupchat-list |
| GET | `/mc/v1/tasks` | MC | `pageNum,pageSize=10,type=GROUP,sellerId,nameLike,sort` | `id,name,owner.nickName,seller.id,createdTime` | inspection-template-list |
| GET/POST/PUT/DELETE | `/sellers/{sellerId}/configs[/{id}]` | SC | `type=GROUP_CHAT_TEMPLATE,(metadataKey=ownerIds,metadataValue)`；`type=GROUP_CHAT_JOIN_WAY`（getAll） | `id,key,value(JSON 员工数组),metadata{ownerList,ownerIds,configRes(JSON join_way{config_id,room_base_name}),shopId,configId}` | 模板页、ManageList、groupchat-list |
| GET | `/sellers/{sellerId}/staffs` | SC | `wxUserids,status=ON,wxCpStatus=1,nameLike,sort,pageNum,pageSize` | `id,nickName,name,avatar,position,positionName,seller.id` | 全局身份、模板编辑、ManageList、employee-list |
| POST | `/xc/v1/cps/token/contact/search` | XC | `queryWord,sellerId` | `data.user.userid[]` | employee-list 搜索 |
| GET | `/sellers/{sellerId}/participants` | SC | `append=ACTIVITY,thirdUnionIds,pageNum,pageSize` | `activity{name,media[0].url},createdTime` | user-detail-new、activity-list、旧画像 |
| GET | `/sellers/{sellerId}/coupons` | SC | `append=COUPON_MOLD_DETAIL,thirdUnionIds` / `status=NORMAL|CONSUMED,moldId=-,userId` | `mold.name,createdTime,endTime,code,status,statusName,metadata.permissionDetail` | user-detail-new、coupon-list、旧画像 |
| GET | `/tc/v1/orders`（直连） | TC | `bizCode=701,501,source=206,sellerId,createdTimeGe` / `bizCode=803,status=21,append=…,sellerId` | `data[{id,totalFee,items[{productName,unitPrice,quantity,goodsPic}],address,createdTime}],total` | user-detail-new、order-list(type=corp) |
| GET | `/tc/v1/me/orders`（直连） | TC | `bizCode=803,status=21,shopId=60a3ae12…,sellerId=CORPID` | 同上 | order-list |
| GET | `/tc/v1/orders` | TC | `buyerId,page,pageSize` | 同上订单结构（需后端确认） | 旧画像成交信息 |
| GET | `/sc/v1/products` | SC | `type=VIRTUAL_PRODUCT,status=ON,sort=order,desc,shopId,sellerId,pageSize=500` | 取回但未渲染 | market-list |
| POST | `/sellers/{sellerId}/me/orders`、`/me/orders/{id}/pay` | SC | 见四节 | `data.id`；`data.wx{timestamp,nonceStr,package,signType,paySign}` | market-pay |
| POST | `/uc/v1/account/wx/miniapp/bind-phone` | UC | `encryptedData,iv` | `data.contactNumber` | market-pay |
| POST | `/xc/v1/miniapps/{appId}/qr-codes/unlimit` | XC | `page,query,thirdAppId` | `data.url` | InfoPage 二维码、user-detail-new |
| GET | `/sellers/{sellerId}/tags` | SC | `ids` / `categoryCode=GROUP_TAG,status` | `id,name`、`total` | 旧画像、seller-detail |
| UPLOAD | `/sellers/{sellerId}/files` | SC | `part`，`type=IMAGE,catalogId=customer` | `{id,url,name}` | customer-followup |

### 5.2 数据对象表

{cols: 18% 42% auto}

| 对象 | 关键字段 | 枚举含义 |
|---|---|---|
| member（客户） | 见 5.1 | `wxCpCustomer.type`：1=微信用户（显示 @微信，绿色；新列表/画像的"聊天"对其提示"无法与外部联系人聊天"），2=企业微信用户（@corpName，橙色） |
| addWay（添加渠道） | `wxCpCustomerFollower.addWay` | 0 未知来源、1 扫描二维码、2 搜索手机号、3 名片分享、4 群聊、5 手机通讯录、6 微信联系人、7 来自微信的添加好友申请、8 安装第三方应用时自动添加的客服人员、9 搜索邮箱、201 内部成员共享、202 管理员/负责人分配 |
| memberType（客户类型） | 内容 `CUSTOMET_TYPE_PATTERN` 的 `id` + 内置 | `MEMBER_TYPE_GROUPON` 团餐客户、`MEMBER_TYPE_FRANCHISEE` 加盟商客户、`MEMBER_TYPE_CHANNEL` 星图达人 |
| seller.type | `type` | `DEFAULT` 普通商户、`SUPPLIER` 供应商、`FACILITATOR` 服务商、`INDIVIDUAL` 个人商户 |
| 客户群 actor | `metadata.type` | `'1'` @企业微信、`'2'` @微信（群画像点击可跳客户）；`exitTime` 有值=流失 |
| 客户群动态 changeType | `metadata.changeType/updateDetail` | create 创建群聊、delete 解散群聊、update+change_name/change_notice/change_owner/del_member/add_member（枢纽页定义了映射函数但未使用） |
| 跟进事件 content | JSON：`{value:{date,explain,imgList[]},type,typeName}` | `ADD_FOLLOW` 添加跟进信息、`ADD_PLAN` 添加计划 |
| 统计 `common_seller_stat` | `stat_date,add_nums,lost_nums,seller_add_nums,seller_lost_nums,add_nums_last_day,add_nums_7_day,add_nums_30_day,add_nums_fb,add_nums_fb7,add_nums_fb30` | 客户新增/流失 |
| 统计 `vinci_seller_group_data_stat` | `date,group_customers_news,group_users_news_all,group_customers_retain,group_customers_lost,group_customers_retain_all,group_customers_lost_all` | 入参 `dateType=10, corpId` |
| 统计 `rpt_employee_customer_limit_stat` | `employee_id,shops` | 好友达上限员工 |
| coupon.status | `status` | `NORMAL` 未使用（绿）、`CONSUMED` 已使用（红） |
| 职位 position | staffs.position | `ADMIN`、`AREA_MANAGER`、`MANAGER`、其他 |

### 5.3 本地存储 / 全局状态表

{cols: 24% 36% auto}

| 键 | 内容 | 本模块用途 |
|---|---|---|
| `manager-version` | `newVersion` / `oldVersion` | 只决定「管理」页入口；`market-list/Header` 里有写回 `oldVersion` 的 `backOldVersion`，但调用处已注释 |
| `environment` | `wxwork` 或空 | `isQy()` 判定 |
| `account` | `{openId, user{id,wx.openId}, seller{id,name}}` | 当前员工、"由我添加"、跟进 userId |
| `user` | `{id, sellerId}` | 非企微 coupon-list 的 `userId`、分享人 |
| `qw-accessToken` / `wx-accessToken` | token | 请求头；直连 `wx.request` 也手工拼 |
| `appletCustom` | `{custom, conectCheck[]}` | `getCustomList` 自定义 TabBar |
| 模块级变量 | 各页 `pageConfig{pageNum,isComplete,isRequest}` | 分页锁；原生用 Page data 或闭包，注意页面多实例共享问题 |

## 六 · 继承与接缝

{cols: 26% auto}

| 接缝 | 说明 |
|---|---|
| **taro-base 能力** | `utils/wx`（qyCheckSession、openEnterpriseChat、selectEnterpriseContact、getCurExternalContact/Chat、saveImageToPhotosAlbum、getEventChannel）；`utils/seller`（getSellerId、getSellerInfo、getStaffInfo、getStaffPosition）；`utils`（isQy、getAccountInfo、dateFormat、getOffsetDate、vaildateData、copyData、toast、getCustomList） |
| **入口（进入本模块）** | TabBar 客户；管理 newList「客户」；`shop-detail/shop-edit/shop-grid-detail/poi-*` → `groupchat-list`、`employee-list`、`customer-list?shopId=`；`ip/index` → `customer-limit`；`ip-detail` → `groupchat/groupchat-detail`、`employee-list?searchValue=`、`user-detail-new`；`connect-*` → `seller-detail`、`user-detail`；`task-data-detail`、日历、客诉 → `user-detail`；`pages/me`、`pages/index/me` → `order-list`、`coupon-list`；`product-detail` → `market-pay` |
| **出口（离开本模块）** | `/pages/subpackage/tag/tag-group-list?type=CUSTOMER_TAG|GROUPCHAT_TAG`；`/compon/tag/tag-select-list`（eventChannel `openTagSelectList` / `finishTagSelectList`）；`/compon/list/template-list?type=CUSTOMET_TYPE_PATTERN`（先 `setBackInfo('OtherTypeList', …)`）；`/compon/list/trends-list?targetType=…`；`/subpages/shop/shop-select-list?isBack=true`（`openShopSelectList`/`finishShopSelectList`）；`/subpages/shop/shop-select-configuration`；`/native/page/workspace/couponActivity/couponList/couponList?thirdUnionId=`；`/pages/subpackage/success?type=pay`；商户详情内 `/subpages/shop/shop-ranking|shop-info|definedtag-info|shop-task-ranking` |
| **eventChannel 合同** | `customer-list` 打开时收 `BaseData`/`defaultCatalog`（发送方发了，接收方未监听）；`clientele` 收 `openChatList`、发 `finishChatSelectList`；`clientele-select-list` 收 `openShopSelectList{selectedIds,catalog}`，发 `finishShopSelectList{selectedIdList,selectedShopList}`、`handleRemove{selectRemoveItem,selectRemoveList}`；`employee-list` 收/发 `staffList`；`market-pay` 收 `acceptDataFromOpenerPage` |

### 6.1 企业微信 JSSDK 调用点

{cols: 22% 30% auto}

| 能力 | 调用点 | 前置条件 / 失败行为 |
|---|---|---|
| `wx.qy.checkSession` / `wx.qy.login` | 所有下列调用前经 `qyCheckSession()` | session 失效走 `login.login()`；非企微 `wx.qy` 不存在会报错 |
| `wx.qy.openEnterpriseChat`（单聊） | customer-list 卡片「聊天」；user-detail-new/旧画像 管理›前往聊天 | 需 `externalUserId`；`wxCpCustomer.type==1` 在列表/画像拦截提示；ManageList 版本无拦截，无 id 提示"无客户externalUserId" |
| `wx.qy.openEnterpriseChat`（打开已有群） | ManageList 服务群聊 | `chatId=serviceChatId`；需当前员工是该客户跟进人；回调 `errCode==-100` 视为群失效 |
| `wx.qy.openEnterpriseChat`（新建群） | ManageList 建群浮层「创建」；`quick=true` 进入自动打开浮层并选第 2 项模板、群名`客户回访@企业名` | `userIds` 用 `;` 分隔；外部联系人含微信用户时总数≤40；成功回调 `chatId` |
| `wx.qy.selectEnterpriseContact` | ManageList「增加指定客服」；groupchat-template-edit「增加指定客服/指定模板所属人」 | `mode=multi, type=['user'], fromDepartmentId=0`；返回 userList 再用 `staffs.getList(wxUserids)` 换员工 |
| `wx.qy.getCurExternalContact` / `getCurExternalChat` | user-detail / user-detail-new 带 `side` 参数 | 只在聊天工具栏（侧边栏）打开时有值；源码无调用方，侧边栏 URL 在企微后台配置（是否在用见八节） |
| `contactPlugin` 插件 | 各页员工姓名 | 插件版本 2.2.5；页面 `usingComponents` 需声明 |
| `sendChatMessage` / `shareToExternal*` | 本模块未使用 | — |
| 微信能力（非 qy） | `Button open-type=share`（客户码）、`requestPayment`、`requestSubscribeMessage`、`getPhoneNumber`、`chooseLocation`、`chooseImage`、`saveImageToPhotosAlbum` | market-pay 订阅模板 `c0muHPb50MWBUe13_kPJYovDmfh85Icdyzy3acdQmgc`；`chooseLocation` 已在 `requiredPrivateInfos` 声明 |

## 七 · 硬约束

{cols: 24% auto}

| 约束 | 规则 |
|---|---|
| **职位** | 管理›线上客户网络 卡片组 `root: ADMIN/AREA_MANAGER/MANAGER`；tab 内服务商/普通商户段仅 `ADMIN` 且本企业 `type!=DEFAULT`；`seller-detail` 非 ADMIN 调 `switchTab('/pages/index/index')`（该路由不在 tabBar，调用会失败，页面停留但不加载数据）；客户列表非 ADMIN 强制 `staffWxUserid=自己`；模板列表（建群用）非 ADMIN 按 `ownerIds`；coupon-list 企微非 ADMIN 按 `userId` |
| **isQy 区分** | `main/index` 分流；`market-list` 顶部 tab、查询参数随 isQy 变化；`market-pay` 非企微才显示并校验收货表单；`coupon-list` 非企微用 `storage.user.id`；TabBar 企微 `switchTab`、非企微 `redirectTo` |
| **企业白名单 / 写死** | `CORPID=wwa0eca081a49d28e9`（飞冰）：SellerList 去掉 `facilitatorId`、商城查询、支付 `sellerId`；`getSellerInfo` 按 appId 写死 3 个企业；商城门店 `60a3ae128e59250469234987`、`61235074c3242c018e140bbc`；内容目录 `676143a9b9fa2b089ef39470`；`APPID=wx457323d79650a0cb` |
| **平台限制** | 自绘导航（`navigationStyle: custom`）页需自行处理状态栏；`ec-canvas` 图表；企微隐私使姓名只能经 `contactPlugin` 渲染，无法排序/搜索员工姓名 |
| **分包** | `subpages/customer`、`pages/subpackage` 为两个分包；`pages/customer/*` 根目录**未注册**，其中只有 `customer-list` 作为组件被引用 |

## 八 · 待确认与规划

只列产品/业务口径；接口字段、sc/mc 同源、订单过滤参数等需后端确认的项见台账三节，缺陷处理见原型第六节。

- [[待确认: `seller-detail`「飞冰星图版本总开关」写 `metadata.qyVersion`，全仓无读取方，是否保留。建议默认：不做，隐藏设置页签。]]
- [[待确认: 侧边栏入口 `side` 是否仍在企微后台配置使用。建议默认：保留 `side` 解析，后台 URL 改指合并画像。]]
- [[待确认: 占位统计（活跃客户群数、今日新增（飞冰）、共有群客户、tab 联系人总览、画像活跃天数）接哪个统计接口。建议默认：接口确定前隐藏。]]
- [[规划: 原生版统一一个 `scrm.call(api, data)` 封装，内置 `JSON.parse(data)` 与 try/catch。]]
