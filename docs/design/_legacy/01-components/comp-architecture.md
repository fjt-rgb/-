---
title: 公共组件与基础库 · 架构
subtitle: 组件目录 · props/事件/内部状态/依赖接口 · 页面间回传机制 · 工具函数全表 · 服务层概览
audience: internal
state: 草案
updated: 2026-12-09
sources: [src/app.config.ts, src/compon/list/*/index.tsx, src/compon/add/template-tool/*.tsx, src/compon/add/template-tool/let.ts, src/compon/add/template-preview/index.tsx, src/compon/tag/tag-select-list/index.tsx, src/compon/staff-select/index.tsx, src/compon/staff-select-list/index.tsx, src/compon/*/index.config.ts, src/components/*/index.tsx, src/config/*.ts, src/constants/*.ts, src/utils/index.ts, taro-base/compon/shop-select/index.tsx, taro-base/compon/tag-select/index.tsx, taro-base/compon/list/trends-list/index.tsx, taro-base/compon/list/select-type-list/index.tsx, taro-base/components/*/index.tsx, taro-base/hooks/regions.ts, taro-base/hooks/user.ts, taro-base/utils/*.ts, taro-base/config/methods.ts, taro-base/config/high-order-function.ts, taro-base/config/api.ts, taro-base/services/request.ts, taro-base/services/request-base.ts, taro-base/services/upload.ts, taro-base/nativeComponents/*/*, taro-base/plugins/index.js]
---

> **一分钟读懂**
> **① 是什么** —— 基础层的合同：每个组件的输入输出、每个选择页的入参与回传、每个工具函数的用途。
> **② 由什么组成** —— taro-base 组件 50 个 · src 组件 38 个 · compon 选择页 12 个（+1 不可达）· utils/hooks 约 130 个导出 · 原生组件 6 个（taro-base）+ 31 个（src/native，新版仅用 4 个）。
> **③ 怎么运转** —— 原：业务页 `navigateTo` 选择页 →（eventChannel emit 初值 / setBackInfo 写全局）→ 用户选择 →（eventChannel emit 结果 / setBackInfo 写全局 + navigateBack）→ 业务页在事件回调或 `onShow` 里读结果。重构后：初值与结果都走 eventChannel（`init` / `picked` / `saved`），不再在 onShow 里读全局。
> **④ 边界** —— 不写业务字段含义；`taro-base/services` 只列目录与基类方法；整页组件（`taro-base/pages/**`）归业务模块。
> **⑤ 重构口径** —— 原 `main_form` 是 JS 模块级单例，回传键名（`TagSelectList`、`selectShopList`、`CopySelectShopList`、`sellerDefinedTagList`、`groupTagList`、`reload`、`typeDetail`、`BasicTypeForm`）是需求里的"数据内容"，不是要保留的机制：重构后这些数据作为 eventChannel 事件的载荷传递，`main_form` 不迁移。12 个选择页合并为 6 个（见 3.1 后的合并表）。

## 一 · 定义与边界

{cols: 18% auto}

| 项 | 定义 |
|---|---|
| **组件** | 无路由、被 import 的 React 组件，位于 `taro-base/components`、`src/components` |
| **选择页** | 在 `compon` 分包注册的整页，被多个业务模块 `navigateTo`，用于选择后回传或管理"类型" |
| **基础库** | `taro-base/utils`、`taro-base/hooks`、`taro-base/config/{methods,high-order-function,api}`、`src/config`、`src/constants`、`src/utils` |
| **原生组件** | `taro-base/nativeComponents/*`（构建时由 `taro-base/plugins/index.js` 复制到 `dist/taro-base/`，页面以 `/taro-base/xxx/index` 引用）；`src/native/component/*`（旧原生页专用） |
| **不负责** | 各业务接口的字段含义、业务表单最终提交、TabBar 与启动流程（00 模块） |

## 二 · 全景图

```mermaid
flowchart TD
  A[业务页] -->|navigateTo + emit StaffSelectConfig| SS[compon/staff-select]
  A -->|navigateTo + emit StaffSelectConfig| SS2[compon/staff-selectTwo]
  SS -->|setBackInfo TagSelectList| TS[compon/tag-select]
  TS -->|level+1 parentId| TS
  SS -->|setBackInfo CopySelectShopList| SH[compon/shop-select]
  SH -->|level+1 changeTreeList| SH
  SS2 -->|navigateTo| SC[subpages/search-city 归 00]
  SS2 --> TS
  A -->|emit openTagSelectList| TSL[compon/tag/tag-select-list]
  A -->|setBackInfo BasicTypeForm| STL[compon/list/select-type-list]
  STL -->|navigateTo gotoUrl&type=| B[业务创建页]
  A -->|type=*_TYPE_MANAGE| TL[compon/list/template-list]
  TL -->|emit catalogList| CL[compon/list/catalog-list]
  TL -->|emit BaseData| TP[compon/add/template-preview]
  TL -->|emit catalogList| TT[compon/add/template-tool]
  TP -->|?id=| TT
  TT -->|setBackInfo reload + back| TL
  TP -->|删除 setBackInfo reload + back| TL
  A -->|targetType&id| TRL[compon/list/trends-list]
  TRL -->|点条目| PD[subpages/task/plan-detail 归 50]
  TBL[compon/list/type-base-list 仅注释入口] -.-> TP
```

## 三 · 组成

### 3.1 页面表（compon 分包）

{cols: 22% 9% 20% 22% auto}

| 路由 | 标题 | 职责 | 入参（query / eventChannel） | 主要组件 |
|---|---|---|---|---|
| `compon/list/catalog-list/index` | 分类列表 | 某 type 下的分类增删改 | query `type`；ec on `catalogList`（预置只读分类数组） | DocHeader、AtList/AtListItem、AtSwipeAction、AtModal、Empty、BottomBtnGroup |
| `compon/list/template-list/index` | 类型列表（标题动态 `X类型列表`） | 按分类分组展示 PUBLISHED 类型，入口到分类管理/新增/预览 | query `type`；全局 `OtherTypeList{list}`（附加分组）、`reload` | Empty、BottomBtnGroup |
| `compon/list/type-base-list/index` | 类型列表 | 表格式类型列表 + 批量删除 | query `type`；ec on `catalogOptions` | EchartsOptions、CustomGridChecked、Filter、Table、ContactPlugin、Empty |
| `compon/list/trends-list/index` | 所有动态 | 某对象的操作日志时间线 | query `targetType`、`id` | Trends |
| `compon/list/select-type-list/index` | 选择类型（或 `headTitle`） | 选类型后跳创建页 | query `type`、`headTitle`；全局 `BasicTypeForm{gotoUrl,data}`、`reload` | Empty |
| `compon/add/template-tool/index` | 添加类型 | 新增/编辑类型（基本信息 + 控件配置） | query `id`（编辑）、`type`（新增）；ec on `catalogList`（发送方 emit，本页未监听） | AtTabs、AtFloatLayout、Picker、BottomBtnGroup |
| `compon/add/template-preview/index` | 预览（自绘导航） | 只读预览类型，"..."删除，"编辑"跳 template-tool | query `from`；ec on `BaseData`（content 对象） | AtTabs/AtTabsPane、AtActionSheet、ImageUpload、AtTextarea、AtTag、Empty、BottomBtnGroup |
| `compon/tag/tag-select-list/index` | 标签列表（自绘导航，标题取 query） | 按分类平铺标签多选 | query `title`；ec on `openTagSelectList{searchParams,selectedTagList}` | 无 taro-ui（纯 View） |
| `compon/tag-select/index` | 选择标签（或 `title`） | 树形战区标签逐级/分组标签多选 | query `categoryCode`(默认 SELLER_DEFINED)、`parentId`、`level`(默认1)、`title`；全局 `TagSelectList` | Filter、Empty |
| `compon/staff-select/index` | 选择员工 | 任务执行人员/门店配置 | ec on `StaffSelectConfig{value,range?}` | DrawSelect、AtDrawer、LookBtn、Empty、contactPlugin、BottomBtnGroup |
| `compon/staff-selectTwo/index` | 选择员工 | 门店+是否企业内派发+人员或报名配置 | query `shopId`、`shopName`；ec on `StaffSelectConfig`；全局 `shop_info2` | Picker、Input、AtDrawer、LookBtn、Empty、contactPlugin |
| `compon/shop-select/index` | 选择门店（或 `title`） | 按城市/战区层级筛选门店并多选 | query `id`、`level`、`type`(0城市/1战区)、`toolType`、`title`、`select`、`backInfo`；全局 `CopySelectShopList`；ec on `changeTreeList`（level>1） | EchartsOptions、CustomGrid、Filter、AtSwitch、Empty |
| `compon/shop-new-select/index` | 选择门店 | 转发 `@/subpages/source/shop-select` | — | 不可达，见台账排除项 |

**重构后页面（6）与合并关系**

{cols: 28% 34% auto}

| 重构后页面 | 承接的原页面 | 参数 / 事件 |
|---|---|---|
| `compon/staff-picker/index` | staff-select、staff-selectTwo | `variant=exec|dispatch`（dispatch 即原门店派发版：门店 + 是否派发 + 报名配置）；ec `init{value, range?}` → `picked(formData)` |
| `compon/tag-picker/index` | tag-select（树形逐级）、tag/tag-select-list（平铺分组）、40 `pages/subpackage/tag/tag-select-list` | `mode=tree|flat` · `categoryCode` · `title`；树形改页内下钻 + 面包屑（不再递归开页）；ec `init{selected, searchParams}` → `picked(list)` |
| `compon/type-list/index` | list/template-list（管理）、list/select-type-list（选类型去创建）、list/type-base-list（入口已注释，不单独做） | `mode=manage|pick` · `type` · `headTitle`；ec `init{extraGroups, gotoUrl}`；pick 模式点类型带 `type=<id>` 跳创建页并 emit 类型详情给创建页 |
| `compon/type-form/index` | add/template-preview（只读）、add/template-tool（新增/编辑） | `mode=view|edit` · `id` · `type`；保存/删除后 emit `saved` 给 type-list |
| `compon/catalog-list/index` | list/catalog-list | 保留；`type`；ec `init{readonly}` |
| `compon/trends-list/index` | list/trends-list | 保留；`targetType` · `id` |
| （不在 01）60 `subpages/shop/picker` | shop-select（及 00 search-city、原生 assistantShopList） | `kind=shop&mode=multi|single`；城市/战区页内下钻；区域经理限定本人战区 |

源码位置：`staff-select`、`staff-selectTwo`(=`src/compon/staff-select-list`)、`tag/tag-select-list`、`list/catalog-list`、`list/template-list`、`list/type-base-list`、`add/*` 在 **src**；`shop-select`、`tag-select`、`list/trends-list`、`list/select-type-list` 是 src 1 行转发到 **taro-base/compon** 同名文件。

### 3.2 组件表 · taro-base/components（新版用到的，按引用数排序）

引用数 = `^import` 语句计数（src / taro-base，含 taro-base/pages）。

{cols: 14% 28% 16% 18% 12% auto}

| 组件 | Props | 事件/回调 | 内部状态 | 依赖 | 引用 src/tb |
|---|---|---|---|---|---|
| **Empty** | `explain?`（默认"暂无数据"） | — | — | 远程 svg 插画 | 212/65 |
| **ContactPlugin** | `openid`、`sellerId`、`type?`(`userName`/`userAlias`/`userAliasOrName`默认/`departmentName`) | — | — | 原生 `contactPlugin` → 插件 `ww-open-data` | 122/11 |
| **Filter** | `searchFiledName`（回车写入的键）、`filterConfig`、`setFilterConfig`、`filterSortOptions[{value,label}]`、`defaultSort`("字段,desc")、`placeholder`、`extraFilterIcon[]` | `setFilterConfig({...,[key]:输入值})`；排序 `{sort:"字段,asc/desc"}` | `asc`、`filterVisible` | AtActionSheet | 73/25 |
| **InfoPage** | `tabList[{key,title,image,selectedImage,headTitle,isData,showHeader,qrcode,showQrcode,backColor,icon,navigationBarTitle,description,functionTitle,functionPath(url/对象/{click}),functionIcon,person,headerRightConfig{show,click,node}}]`、`pageCurrent`、`hideFooterTab`、`children[]`（按 tab 索引） | 内部 navigateTo/navigateBack | `current`、`qrcodeVisible`、`qrcode` | `POST xc miniapps.qrCodesUnlimit`；AtTabBar、AtFloatLayout；`saveImageToPhotosAlbum` | 60/7 |
| **EchartsOptions** | `title`、`hideTitle`、`type`(`tags`/`options`)、`valueEnum[]`、`current`、`setCurrent` | `setCurrent(index)` | — | AtTag(circle) / Picker | 59/55 |
| **ImageUpload** | `value[]`、`onChange(urls)`、`title`(默认"图片附件")、`count`(9)、`type`(`list`/`cover`/`grid`)、`extra`、`rightButton`、`disabled` | `onChange` 在内部列表变化时触发 | `imageList` | `wx.chooseImage` → `upload()` → `POST /sc/v1/sellers/{sellerId}/files`；`previewImage` | 55/10 |
| **DocHeader** | `title`(默认"标题")、`icon`、`explain` | — | — | — | 43/6 |
| **SubmitButton**（旧） | `submit`、`loading`、`loadingIcon/Size`、`subText`(默认"创建")、`close`、`closeText`("取消")、`hideClose`、`hideSubmit`、`sub/closeBgColor`、`sub/closeTextColor` | `submit()`；取消默认 `navigateBack` | — | AtIcon | 33/13 |
| **CustomEcharts** | `chart`、`outChart(chart)`、`customOption`、`changeOption`、`customWidth/Height`；导出 `lineStyle[]`（5 色渐变折线 + 环形饼） | `outChart` 交出实例；`changeOption` 变化即 `setOption` | — | `ec-canvas` + echarts.js(590KB) | 31/47 |
| **Trends** | `list`（footprints 数组） | 点条目 → `/subpages/task/plan-detail/index?id=target.id` | `data`（年→月→日分组） | ContactPlugin | 29/3 |
| **Table** | `data[{id,data,template(节点),checked?}]`、`config{toolTitle,setCheckedList,footerCheckedList[],customCardStyle}`、`FooterOptions[{title,iconType,image,url?,value?,click?}]`、`tools(row)→[{img,icon,color,label,click}]` | 底栏：`click(checkedList)`/`url`跳转/`value:'all_edit'`切换勾选模式；其它 toast"努力开发中~TvT~" | `showChecked`、`list`、`checkedList`、`footerOption` | AtTabBar | 29/4 |
| **Card** | `title`、`extra`、`marginTop`、`children` | — | — | — | 28/54 |
| **CustomGridChecked** | `data[{label,value}]`、`columnNum`(3)、`setGardValue` | 单选可取消：`setGardValue({...item,checked:true})`/`{}` | `gridGroupOption` | lodash/chunk | 19/2 |
| **CustomGrid** | `data[ReactNode]`、`columnNum`(3)、`clickUrl` | 有 `clickUrl` 时跳 `url?info=JSON` | — | lodash/chunk | 18/6 |
| **lookBtn** | `click`、`text`(默认"查看全部") | `click()` | — | — | 14/2 |
| **StaffSelector**（浮层版） | `title`、`value`、`visible`、`onClose`、`onChange`、`range[all,departments,definedTag,groupTag]` | 原：内部只 `setFormData`，**未调用 `onChange`**，引用页拿不到结果 → 重构后：不做浮层版，引用处改为打开 `compon/staff-picker` 页并收 `picked` | `formData`、`current`(0全部/1架构/2战区/3分组) | `selectEnterpriseContact`、`GET staffs`、`GET tags(SELLER_DEFINED/GROUP_TAG)`、tagTreeP | 8/5 |
| **CheckBox** | `options[{checked,item,data}]`、`borderBottom`、`click(data)`、`checkedTextColor`、`flex`、`justifyContent`、`disabled` | `click(item.data)` | — | — | 7/5 |
| **DrawSelect** | `isOpened`、`onClose`、`confirm`、`list[{label,value}]`、`value`、`showHeader` | `confirm(item)`；再点已选项 `confirm({value:-1})` | `v` | AtActionSheet | 6/2 |
| **CatalogFormList** | `type`、`request(params)`、`onRef`、`title`、`personal`、`secondLevel`、`addItemPath`、`calalogListPath`、`operation[{type:primary/delete,text,onClick}]`、`onClickBody`、`defaultcCatalog` | `onRef.refresh()`；底部"分类管理""添加X" | `current`、`calalogList`、`formList` | `GET catalogs`（`scopeType=VINCI_UC_USER` 个人）；`catalogTree` | 6/0 |
| **TagSelector** + **TagList** | `isOpened`、`setIsOpened`、`onFinish(list)`、`fullFiled`、`tagSearchParams`；TagList：`source`(inner/third)、`value`、`onChange` | `onFinish(选中标签)` | `filterConfig`、`tagList`(按分类分组)、`activeTagList` | `GET tags`；AtFloatLayout、AtTag | 5/2 |
| **List** | `load({pageIndex,pageSize})→Promise<T[]>`、`renderList(list)`、`pageSize`(10)、`onShowRefresh`、`height`、`top`、`bottom`、`noData*`、`noMoreNode`、`loadMore`、`refresherEnabled`、`hideNoData`、`onRef{loadData,reset}` | ScrollView 下拉刷新/触底 | `list`、`loading`、`noMore`、`error`、`triggered` | widget/Loading、Nodata、LoadFailed | 5/4 |
| **AtTab** | `options[{label,value}]`、`current`、`setCurrent({...item,index})` | 同左 | — | AtTag(primary) | 5/7 |
| **TypeList** | `title`、`explain`、`typeList[{customRole,title,type,icon,path,todo}]` | 点项 `navigateTo(path?type=)`；`todo` 弹"功能开发中" | `sourcebar` | `getCustomList`（storage `appletCustom`） | 4/0 |
| **AtCardX** | `title`、`icon`(chevron-right)、`node`、`note`、`clickCardX`、`clickCardXTitle`、`customerStyleCardX/Title` | 点击回调 | — | — | 4/1 |
| **Poster** | `movalbleData`、`showTemplate`、`type`、`onChange`、`backEdit`、`isLogo`、`text`、`fontSize`(27) | `onChange(新数据)`（拖拽防抖 500ms） | `movableHeight` | MovableArea/MovableView、getImageInfo、AtTag、AtButton | 3/1 |
| **GardTypeList** | `options[{label,children[{label,value,url,icon,tips}]}]` | 无 url 时 toast `tips` | — | — | 2/0 |
| **tagTreeP** | `isOpened`、`values`、`tagList`(树)、`openedChange`、`onChang(选中)`、`type`(radio/checkbox) | 确定 `onChang(selectTag)` | `selectTag` | AtFloatLayout | 1/2 |
| **TagTree** | `data`、`value`、`onChange`、`type` | `onChange` | — | AtIcon | 1/1 |
| **TaskSelector** = **TaskTagSelector**（同文件） | `radio`、`rowData`、`isOpened`、`setIsOpened`、`onChange` | 保存 `onChange(activeTagList)` | 同上 | `GET tags(categoryCode=etV3cNDAAAsjCYeVcYAiO9XMOieq4M1w)` | 1/3 |
| **Stage** | `options[{select}]`、`change({...i,index})`、`disabled` | `change` | `list`（选中及之前标记 isChecked） | — | 1/0 |
| **CitySelector** | `visible`、`onClose`、`value[]`、`onChange(省市区数组)`、`required` | `onChange` | `cityOptions`、`current`、`tabList`、`code` | `GET /pc/v1/categories/regions?scope=PROVINCE_CITY_AREA` | 1/5 |
| **RegionsPicker** / **RegionsPickerDate** | `node`、`value`、`change`；Date 版 `mode`(年月/年月日) | `change` | `treeList`、`tradeClums` | regions 接口 / `generateCalendarData` | 1/1 |
| **ConnectStatis**、**WriteoffStatis**、**DataRanking**、**DataRanking_1**、**PosterCatalog**、**PosterCatalogTwo**、**AtDate**、**Access**、**SideBar**、**FormList**、**FormItem**、**CustomFormList**、**TipsDraw**、**ImgUpLoad**、**widget/** | 见 3.4 低频组件表 | | | | ≤2 |

### 3.3 组件表 · src/components（新版仍在用的）

{cols: 16% 34% 22% auto}

| 组件 | Props / 行为 | 依赖 | 引用 |
|---|---|---|---|
| **BottomBtnGroup** | `submit`(可返回 Promise)、`loading`(受控；不传则内部防重)、`subText`("保存")、`close`、`closeText`("取消")、`hideClose`、`subBgColor`("#4ed1d1")、`subTextColor`("#fff")、`preview`(左侧眼睛图标"预览")、`secondaryText`/`secondarySubmit`(左侧第二主按钮)；submit 抛错 toast"提交失败" | AtButton、AtIcon | 49 |
| **Upload** | `title`、`length`、`showAddBtn`、`operator`、`required`；选图即上传 | AtImagePicker、`services/upload` | 13 |
| **IconSelector** | `title`("模板图标")、`selectedIcon`、`visible`、`setVisible`、`onChange(url)`；图标源 `@/constants/icons.icons` | AtFloatLayout | 10 |
| **card**（被以 `@/components/Card` 引用） | `title`、`url`（右上角图标跳转）、`children` | — | 10 |
| **RuleLayout** | `visible`、`setVisible`、`ruleList`、`value`、`onChange` | AtFloatLayout、AtListItem | 8 |
| **Describe** | 图文混排描述编辑（文字/图片/视频/位置） | Upload、VideoUpload、`chooseLocation` | 7 |
| **TagSelect** | `visible`、`onClose`、`selectedList`、`onEnded`、`onSubmit`、`backItem` | `GET tags`；AtFloatLayout/AtTag | 3 |
| **Ranking** | `rankingList`(默认 mock)、`hidePodium`；前三名领奖台 + 列表 | AtAvatar | 3 |
| **ProductList / ProductTabs / Hr / TaskList** | 商品列表（`navigateToMiniProgram`）、商品 Tabs、分割线、任务列表 | AtInputNumber/AtTabs/AtAvatar | 2~3 |
| **TagSelector / ShopSelector / FormList / TabBar** | src 内复制版：浮层标签选择、浮层门店选择（`GET shops` + AtSearchBar + AtSwitch 全选）、列表、旧 AtTabBar | — | 2 |
| **attachment** | 附件（图片/视频/文本），`navigateTo addItemPath` 并 emit `update` | AtFloatLayout、chooseImageFn | 6（`<Attachment`） |
| 其余 18 个（Empty、EmptyV3、Filter、GridImages、Header、IconTextLR/RL、ImageUpload、InfoPage、Poster、RegionsPicker、SideBar、TaskCard、Textarea、VideoUpload、ConnectList、ContactPlugin、DefinedTagSelector、CheckBox） | taro-base 同名组件的旧副本或单点使用 | — | 0~1 |

### 3.4 低频 taro-base 组件

{cols: 18% auto}

| 组件 | 说明 |
|---|---|
| FormList | 卡片 + AtListItem 列表，可开关勾选（`isChoice/selectAll/ids`）、按钮组 `btnList`、`eventData(item,btnId,index)` |
| FormItem | `type: input/textarea`、`title`、`value`、`onChange`、`required`（显示"必填"） |
| CustomFormList | 问卷表单：`formList[{name,type:input/number/phone/radio/checkbox,items}]`、`outputResume(answers)` |
| TipsDraw | 自绘居中弹窗：`showTool`、`template`、`config{title,content,submit_text,close_text,hideSubmit,hideClose,...}`、`submit`、`close`（点确认后 1s 自动关闭） |
| SideBar | 左侧竖向分类栏：`options[{label,value,image}]`、`current`、`setCurrent` |
| Access | 按 `useGetStaffInfo().position` ∈ `accessible` 渲染 children |
| AtDate | 日/周/月切换 + AtCalendar + RegionsPickerDate，`change(range)` |
| DataRanking / DataRanking_1 | 门店排行：`seller.getStatistics(sid, 'vinci_shop_level4_rpt_fb_customer_stat' 等)` + 城市/战区筛选 |
| PosterCatalog / PosterCatalogTwo | 海报分类 + SideBar + 海报网格（复制/修改），归 90 内容模块细写 |
| ConnectStatis / WriteoffStatis | 互联统计四 Tab、核销统计（AtSegmentedControl、AtCalendar），归对应业务模块 |
| ImgUpLoad | AtImagePicker 包装；src 以 `taro-base/components/imgUpLoad`（小写）再导出 |
| widget/Loading · Nodata · LoadFailed | List 的三态；Nodata 可 `goBack` |

### 3.5 原生组件

{cols: 18% 30% 20% auto}

| 组件 | properties | 事件 | 说明 |
|---|---|---|---|
| `taro-base/echarts/ec-canvas` | `ec{onInit}`、`canvasId` | — | echarts-for-weixin，原生可直接复用 |
| `taro-base/contactPlugin/index` | `list[{type,openid,corpid,avatar?}]`、`operation[]`(图标url)、`isdelect`、`isList`、`showAvatar` | `delect`、`operation`（`data-d-index`/`data-o-index`） | 内部 `ww-open-data`（插件 `contactPlugin`）显示企业微信姓名 |
| `taro-base/uploader/uploader` | `componentType`、`explain`、`imgList[]`、`tooltip`、`isSingle`、`canDeleteImg` | `change` | 图片/视频选择上传（含腾讯视频 `upLoadType`） |
| `taro-base/showWxErCode/showWxErCode` | `erCode`、`isShowErCode`、`activityId` | `hide` | 二维码弹层 |
| `taro-base/describe/describe` (+`addFans`) | `value[]`、`contactScrm`、`hide[]` | `change`、`dtoChange` | 图文描述编辑（文字/图片/视频/位置/加粉） |
| `taro-base/previewDescribe/previewDescribe` | `describeData[]`、`activityId` | — | 描述预览（openLocation、previewImage） |
| `src/native/component/*`（31 个） | — | — | 只服务 `native/` 分包旧原生页；新版可达的 8 个原生页只用 `uploader`、`describe`、`productList`、`pickDialog`、`select`、`coupon` |

### 3.6 工具函数全表

**taro-base/utils/index.ts**

{cols: 26% auto}

| 函数 | 用途 |
|---|---|
| `isQy()` | 是否企业微信（`wx.qy` 存在，缓存在 storage `environment`）；抖音端恒 true |
| `isTt()` | 是否抖音端（`TARO_ENV==='tt'`） |
| `generateTempId()` / `generateRandomString(n)` / `generateRandomInteger(min,max)` | 临时 id / 随机串 / 随机整数 |
| `firstInitApp()` / `setFirstInitApp()` | 读写商户 `metadata.initApp`，判断本 appId 是否首次初始化 |
| `toast(text)` / `showErrerText(title)` | `showToast icon:none` |
| `getOpenerEventChannel()` | 当前页 `getOpenerEventChannel()` |
| `vaildateData(rule,data)` / `verificationFn(data,verification)` | 正则规则表校验，失败 toast `msg` |
| `subMetaDataFormat` / `getMetaDataFormat` | metadata 值 JSON 序列化/反序列化 |
| `subMediaDataFormat` / `getMediaDataFormatByLayout` / `addMediaList` / `getMedialist` | media 数组（`layout: COVER/...`）与 url 列表互转 |
| `subDescribeDataFormat` / `getDescribeDataFormat` / `getDescribeEnclosure` / `setDescribeEnclosure` | 图文描述与附件结构互转 |
| `getQrcodeWithAvatar(url,avatar)` | 带头像二维码 url |
| `dateStringToNumber` / `dateFormat(fmt,date)` / `getOffsetDate` / `getOffSetDateTime` / `getTimeInterval` / `getDateChangeInfo(type)` | 日期格式化与偏移（`YYYY-mm-dd HH:MM:SS` 格式串） |
| `blobToFormData` / `getVideoPosterBase64` | H5 用 |
| `debounce(fn,wait,immediate)` / `promiseAll(list)` | 防抖 / `Promise.all` 后取 `.data` |
| `subPriceFormat` / `getPriceFormat` / `moneyFormat` | 元↔分、金额格式 |
| `checkSellerSecret()` | 企微内若商户无 `external_contact_secret` → `redirectTo /pages/manager/corp-secret/index?init=true` |
| `getAccountInfo()` | storage `account`，无则登录 |
| `getCustomList(list)` | 按 storage `appletCustom.conectCheck` 过滤菜单（定制版）；未定制时返回登录 Promise |
| `catalogTree(list)` | 扁平 `{id,parentId}` → 树 |
| `copyData` | JSON 深拷贝 |
| `colorRgbToHex` / `colorHexToRgb` | 颜色转换 |
| `arrUniqueSet` | 数组去重 |
| `getLocationCode(res)` | 位置结果 → 省市区 code |
| `uploadFileAll({count,type,extension,formData})` | 选消息文件并上传 |
| `configJsontoHtml(...)` | H5 页面配置 → HTML 串 |
| `copyText(text)` | 剪贴板 |

**taro-base/utils 其它文件**

{cols: 26% auto}

| 函数 | 用途 |
|---|---|
| `wx.ts`：`getWxCode`、`getQyCode`、`getQyCodeUrl`、`qyCheckSession` | 登录 code、企微 session 检查（失效则登录） |
| `selectEnterpriseContact(mode,selectedUserIds,type,selectedDepartmentIds)` / `checkSessionSelectEnterpriseContact` | 调 `wx.qy.selectEnterpriseContact`；single 模式再查 staffs 返回员工，multi 返回 `{userList,departmentList}` |
| `chooseLocation`、`chooseVideo`、`chooseImageFn`、`chooseVideoFn`、`getAvatar`、`scanCode` | 设备能力 Promise 化 |
| `getImageInfo`、`saveImageToPhotosAlbum`、`openPhotoSave` | 保存图片到相册（含授权引导） |
| `checkUpdate` | 小程序更新检查 |
| `getCurExternalChat`、`getCurExternalContact`、`openEnterpriseChat`、`sendChatMessage`、`shareToExternalMoments(Fn)`、`shareToExternalContact`、`shareToExternalChat`、`getContext`、`RelationBox` | 企微 JSSDK：会话、群发、朋友圈 |
| `getEventChannel(page?)` | 取倒数第 page 个页面的 openerEventChannel |
| `getGroupEnterInfo` | 群入口信息（缓存 storage `groupEnterInfo`，用于请求头） |
| `useGetStatusBarHeight()` | 状态栏高度（自绘导航用） |
| `showToast`、`copyText`、`config`、`getUrlParams` | 杂项 / H5 |
| `seller.ts`：`getSellerId()`、`getSellerInfo()`、`getStaffInfo()`、`getStaffPosition()` | 企微：storage `account.seller.id`；员工：`GET staffs?wxUserids=openId&status=ON&wxCpStatus=1`；三个特定 appId 写死 sellerId（本 appid 不在其内，重构后不迁移该分支） |
| `user.ts`：`getLoginUserInfo`、`getUserInfo`、`getStaffInfo`(按 nickName)、`getAccountInfo` | 当前登录用户 |
| `shop.ts`：`getShopInfo(params,isP)` | 当前门店（storage `currentShopInfo`/`lastShop`） |
| `task.ts`：`formatExecutors(item)` | 执行人状态映射 |
| `upload.ts`(default) / `newUpload.ts`(default) | 上传文件；`newUpload` = 选 1 图 + 取宽高 + 上传 |
| `pictureFn.ts`：`oldTemplate`、`handlesData`、`bgImg` | 海报模板数据处理 |
| `activity.ts`：订阅模板 id 常量、`checkIsCustomer`、`getShopOfficer`、`showQrcode`、`gotoUseCoupon`、`validCountdown` | 活动相关 |

**taro-base/config/methods.ts · high-order-function.ts**

{cols: 26% auto}

| 函数 | 用途 |
|---|---|
| `getVersionStorage()` | 读 `manager-version`，无则写 `oldVersion`；重构后不迁移（新工程无版本开关） |
| `getMainForm` / `getBackInfo(key)` / `setBackInfo(key,v)` / `releaseMemory(key)` | 原：模块级对象 `main_form` 读写（页面回传主通道）；重构后不迁移，改 eventChannel |
| `getCustomerId()` / `filterLeadingZeros` | 30 位随机串 / 去前导 0 |
| `generateCalendarData`、`parseDate`、`adjustDate`、`formatMonthDay`、`generateDateRanges`、`getFirstAndLastDay`、`formatTimestamp`、`formatTimeErSi`、`calculateTimeDifference` | 日期工具 |
| `initSellerList(sellerId)` | 商户列表初始化 |
| `sceneCodeParams(str)` | `a=1&b=2` → 对象（扫码 scene） |
| `codeShare(path)` | 生成小程序码并 `previewImage` |
| `getRequements(item)` | 达人任务要求文案 |
| `browforChunk(data,handler,scheduler)` + `scheduler/scheduler500/scheduler100/scheduler0` | 分片执行（setTimeout 1000/500/100/0ms）；小程序无 `requestIdleCallback` 必须传 scheduler |

**taro-base/hooks**：`useGetRegions()`（省市区三级 options）、`useGetUserInfo()`、`useGetStaffInfo()`。

**src 基础库**

{cols: 26% auto}

| 文件 | 内容 |
|---|---|
| `src/config/node.tsx` | `getNodeCardItem(option)` → `AtCardX`；**不是**表单配置驱动 |
| `src/config/validateRule.ts` | 3 组正则规则（桌台/支付码/渠道活码名称与客服必填），配合 `vaildateData` |
| `src/config/index.ts` | `followupStatus`、`gender` 枚举、`planCase` 示例数据 |
| `src/config/let.ts`（1224 行） | 业务枚举：`ShopTempleteOptions`、`PoiTempleteOptions`、`SELLER_TYPE`、`LET{GENDER,EDUCATION,CLUE_*,OPPORTUNITY_STAGE,CUSTOM_STAGE,POI_*,...}`、`customer_task_form`、`task_list`、`task_type_options`、`versionChangeSeller`（白名单商户） |
| `src/config/api.ts` / `color.ts` / `media.ts` / `contact.ts` | API 前缀副本 / 白黑红 / 媒体类型 / 欢迎语附件类型（图片/链接/小程序） |
| `src/config/ai.config.js` | Coze 接口地址、bot_id 与硬编码 Authorization；重构后不进前端，改调后端代理 |
| `src/constants/typeList.ts`（53 处引用） | 各模块默认类型树：`shopTypeListDefault`、`taskTypeListDefault`、`planTypeListDefault`、`POI_OPTIONS`、`STREAM_OPTIONS`、`EQUIPMENT_OPTIONS`、`couponTypeList`、`crowdTypeList` 等 |
| `src/constants/icons.ts` | `icons`（模板图标）、`QwSvgLogo`（企微风格图标） |
| `src/constants/{catalog,counter,mock,icons.list,config,index}.ts` | 用户信息分类 id、redux 常量、排行榜 mock、H5 默认配置 |
| `src/utils/index.ts` | `logInfo`（dev 打印路由+store）、`safeDecodeURIComponent`、`safeJsonParse` |
| `src/libs/amap-wx.130.js` | 高德微信 SDK（`AMapWX`），1 处引用 |

## 四 · 运转

### 4.1 回传机制总表

{cols: 18% 16% 30% auto}

| 选择页 | 机制 | 打开方传入 | 返回方式 |
|---|---|---|---|
| staff-select / staff-selectTwo | eventChannel | `success: res.eventChannel.emit('StaffSelectConfig',{value:formData, range?})` | 保存：`getOpenerEventChannel().emit('formData', formData)` + `navigateBack()`；打开方 `events.formData(data)` |
| tag-select | `main_form` | 打开前 `setBackInfo('TagSelectList', 已选)`；query `categoryCode` | 确定：SELLER_DEFINED 或有 parentId → `setBackInfo('sellerDefinedTagList',list)`+`releaseMemory('groupTagList')`；否则 `groupTagList`；`navigateBack({delta:level})`；打开方在 `onShow` 读取 |
| shop-select（`backInfo=true`） | `main_form` | 打开前 `setBackInfo('CopySelectShopList', 已选)` | 确定：`setBackInfo('selectShopList', checkedList)` + `navigateBack({delta:level})`；打开方 `onShow` 读取后 `releaseMemory` |
| shop-select（无 backInfo，批量工具） | query 跳转 | `toolType`、`title` | 跳 `/pages/subpackage/shop/shop-batch/...?shopCodeList=JSON` |
| tag/tag-select-list | eventChannel | `emit('openTagSelectList',{searchParams:{categoryCode,source?,...},selectedTagList})` | 完成：`emit('finishTagSelectList', selectedTagList)` + `navigateBack()` |
| list/select-type-list | `main_form` | `setBackInfo('BasicTypeForm',{gotoUrl, data:[{name,data_list[{title,id,body,url?,disabled?}]}]})` | 点类型：`setBackInfo('typeDetail', ele)` + `navigateTo(ele.url||gotoUrl + '&type=' + ele.id)`（不返回） |
| list/template-list | `main_form` + eventChannel | `setBackInfo('OtherTypeList',{list})`（可选） | 子页保存后 `setBackInfo('reload',true)`，本页 `onShow` 刷新 |
| list/catalog-list | eventChannel | `emit('catalogList', 只读分类[])` | 无回传；本页增删改后自刷新 |
| add/template-preview | eventChannel | `emit('BaseData', content)` | 删除后 `setBackInfo('reload',true)` + back |
| add/template-tool | query | `?type=`（新建）/`?id=`（编辑） | 保存后 1s `setBackInfo('reload',true)` + back |
| list/trends-list | query | `targetType`、`id` | 无 |

**重构后回传约定**：上表所有"`main_form`"与"onShow 读取"一律改为 eventChannel——打开方 `wx.navigateTo({url, events:{picked, saved}, success(r){ r.eventChannel.emit('init', 初值) }})`；被打开页 `onLoad` 里 `getOpenerEventChannel().on('init')`，确定时 `emit('picked', 结果)` 后 `navigateBack()`（单级返回）；列表刷新用 `saved` 事件代替 `reload` 标志。递归页（tag-select、shop-select）改为页内下钻，不再 `navigateBack({delta: level})`。批量工具模式（`toolType` → `/pages/subpackage/shop/shop-batch/*`）目标页在 app.config 中已全部注释，属死链，重构后不做。

### 4.2 员工选择（staff-select）流程

{cols: 8% 30% auto}

| 步 | 动作 | 结果 |
|---|---|---|
| 1 | 打开 | on `StaffSelectConfig`：合并 `value` 到 `formData`（`staffList/groupTagList/departments/execStaffs/sellerDefinedTagList/shops`） |
| 2 | 点"任务执行方式" | DrawSelect：人员执行方式(STAFF) / 门店执行方式(SHOP)；切换即清空 formData |
| 3a | 通讯录 | 非企微（无 `wx.qy`）时原代码直接抛错 → 重构后该行置灰并提示"请在企业微信中使用"；企微内 `wx.qy.selectEnterpriseContact(multi,[user,department])` → 按 userIds `GET staffs?wxUserids=&pageSize=500&wxCpStatus=1&status=ON`、按部门逐个 `GET staffs?departmentWxId=` → 按 nickName 去重写 `staffList` |
| 3b | 战区标签 / 分组标签 | `setBackInfo('TagSelectList')` → 打开 `tag-select`（分组带 `categoryCode=GROUP_TAG`） |
| 3c | 全部人员 | `staffs.getAll({status:ON,wxCpStatus:1,sort:createdTime,desc})` → `staffList=execStaffs=全部` |
| 3d | 门店执行 → 配置的门店列表 | `setBackInfo('CopySelectShopList')` → `shop-select?select=checkbox&backInfo=true` |
| 4 | onShow | 依次判断全局 `selectShopList` → `sellerDefinedTagList` → `groupTagList`，命中者覆盖并清空其它口径；都无且来自标签页则清空 |
| 5 | formData 变化 | `POST /mc/v2/tasks_user_stat`（body 带 `metadata.shopQo` JSON：`ids`、`wxTagIds`、`execStaffs`、`execQuery`）→ `userLength`。原代码另塞假字段 `name:"ok"`、`owner:{id:"XuYaBing"}`、`startTime/endTime:1` 凑校验 → 重构后：`owner` 用当前登录员工、`name/startTime/endTime` 取任务表单实际值（未填则不传），联调确认后端必填项；人数统计防抖 300ms |
| 6 | 点最终人员/门店头像 | 确认后移除；超过 5 个显示"查看更多"→ 右侧全屏 AtDrawer 列表 |
| 7 | 保存 | `staffList` 非空则 `execStaffs=staffList`；写 `targetType`；emit `formData`；back |

### 4.3 类型管理流程

{cols: 8% 30% auto}

| 步 | 动作 | 结果 |
|---|---|---|
| 1 | template-list 加载 | `catalogs.getAll({type})` + 追加"未分类(id=default)" → 分片逐分类 `contents.getAll({type,catalogId,status:PUBLISHED})`；`OtherTypeList` 同理 |
| 2 | 新增分类 | → catalog-list：`catalogs.getList` 分页；新增 `POST catalogs{type,name}`、改名 `PUT`、左滑回收 `DELETE`；`disabled` 项 toast"无权限" |
| 3 | 点类型 | → template-preview（emit `BaseData`）：显示图标/名称/启用状态 + "类型/规则" Tabs |
| 4 | 编辑 / 新增类型 | → template-tool：`contents.get({id})` 或默认表单（1 个"文本"控件）；保存 `PUT`/`POST contents`（`body` 序列化为字符串） |
| 5 | 删除 | preview 右上"..." → `PUT contents{...,status:TRASHED}` |

## 五 · 数据与归属

### 5.1 接口表（本模块组件/选择页直接调用）

服务前缀 `DOMAIN=https://vinci-api.feibing.tech`；`{sellerId}` 由拦截器替换。

{cols: 7% 30% 7% 20% 16% auto}

| 方法 | 路径 | 前缀 | 入参 | 关键返回 | 调用方 |
|---|---|---|---|---|---|
| GET | `/sc/v1/sellers/{sellerId}/catalogs` | sc | `type`、`pageNum`、`pageSize`、`scopeType?`、`scopeId?` | `data[{id,name,parentId?,disabled?}]`、`total` | catalog-list、template-list、type-base-list、select-type-list、template-tool、CatalogFormList、PosterCatalog |
| POST/PUT/DELETE | `/sc/v1/sellers/{sellerId}/catalogs[/{id}]` | sc | `{type,name}` / `{id,name}` | — | catalog-list |
| GET | `/sc/v1/sellers/{sellerId}/contents` | sc | `type`、`catalogId`、`status=PUBLISHED`、`titleLike`、`sort`、分页 | `data[{id,title,body(JSON串:logo,control_list),catalogs,status,creator,createdTime,disabled?,url?}]` | template-list、type-base-list、select-type-list |
| GET/POST/PUT/DELETE | `/sc/v1/sellers/{sellerId}/contents[/{id}]` | sc | content 对象（`body` 为字符串，`bodyFormat:TEXT`） | — | template-tool、template-preview(TRASHED)、type-base-list(删除) |
| GET | `/sc/v1/sellers/{sellerId}/tags` | sc | `categoryCode`、`onlyTop`、`parentId`、`nameLike`、`staffUserId`、分页；原 tag-select-list 把 `categoryCode` 改名为 `type` 传 → 重构后统一传 `categoryCode`（联调确认后端过滤字段） | `data[{id,name,catalogs[{id,name}],category{code,name},metadata{parentId,code}}]` | tag-select、tag-select-list、TagSelector、StaffSelector、shop-select(区域经理) |
| GET | `/sc/v1/sellers/{sellerId}/staffs` | sc | `wxUserids`、`departmentWxId`、`status=ON`、`wxCpStatus=1`、`pageSize=500` | `data[{id,nickName,name,avatar,position,seller{id}}]` | staff-select(×2)、StaffSelector、shop-select、getStaffInfo |
| GET | `/sc/v1/sellers/{sellerId}/shops` | sc | `pageNum`、`pageSize=20`、`nameLike`、`provinceCode`、`cityCode`、`areaCode`、`wxTagIds`、`wxStaffId` | `data[{id,name,media[{layout:COVER,url}]}]`、`total` | shop-select、ShopSelector、DataRanking |
| GET | `/sc/v1/sellers/{sellerId}/shops/count` | sc | `type`(0城市/1战区)、`provinceCode`、`cityCode`、`wxTagId` | `data[{id,name,metadata{count}}]` | shop-select |
| GET | `/sc/v1/sellers/{sellerId}/footprints` | sc | `type=LOG`、`targetType`、`targetId`、分页 | `data[{createdTime,user{login,nickName},sellerId,target{id,name,metadata{target_dto,params,result}}}]` | trends-list |
| POST | `/mc/v2/tasks_user_stat` | mc | 任务 formData + `metadata.shopQo` | `data`(人数) | staff-select、staff-selectTwo(仅 DISTRIBUTE) |
| GET | `/pc/v1/categories/regions` | pc | `scope=PROVINCE_CITY_AREA` | 省市区树 `[{code,name,childs}]` | CitySelector、RegionsPicker、useGetRegions |
| POST(upload) | `/sc/v1/sellers/{sellerId}/files` | sc | multipart 文件 | `url` | ImageUpload、Upload、ImgUpLoad、newUpload |
| POST | xc `miniapps.qrCodesUnlimit` | xc | `page`、`query`、`thirdAppId` | `data.url` | InfoPage、codeShare |
| GET | `seller.getStatistics(sid, 报表名)` | sc | 报表参数 | 字段由 10 模块架构页定义（DataRanking 归 10） | DataRanking |

### 5.2 数据对象

{cols: 18% 46% auto}

| 对象 | 关键字段 | 枚举 |
|---|---|---|
| StaffSelectForm | `staffList[]`、`execStaffs[]`、`departments[{eid}]`、`sellerDefinedTagList[]`、`groupTagList[]`、`shops[]`、`targetType`；Two 版另有 `task_mode`、`storeSize`、`pricingType`、`priceSd`、`metadata.shopListItem` | `targetType`: STAFF/SHOP；`task_mode`: DISTRIBUTE(是)/APPLICATION(否)；`pricingType`: EXPERIENCE 体验价/DISCOUNTED 优惠价/GROUPPURCHASE 团购价/REGULAR 常规价 |
| 类型 Content | `type`、`title`(≤6字)、`catalogs[{id,name}]`、`bodyFormat:TEXT`、`status`、`body{logo,control_list[{type,name,icon,placeholder,required,desc,attribute}]}`、`metadata{inspectionTemplate(JSON串)}`、`basic_form`、`rule_form` | `status`: PUBLISHED/TRASHED；控件 `type`：text、image 可用，其余 16 种（multiline、number、digit、formula、date、dateTime、duration、radio、checkbox、staff、department、position、annex、application_form、detail、caption、phone、receiving_account）`disabled` |
| 类型 `type` 取值 | — | IP_TYPE_MANAGE 门店号、SHOP_TYPE_MANAGE 门店、CUSTOMET_TYPE_PATTERN 客户、EQUIPMENT_TEMPLATE_TYPE 设备(需巡检模板)、GOODS_TYPE_MANAGE 商品、CONTENT_TYPE_MANAGE 内容库、STREAM_TYPE_MANAGE 上下游、STREAM_SELLER_TYPE_MANAGE 商家、TASK_TYPE_MANAGE 任务、PLAN_TYPE_MANAGE 计划、FILE_TYPE_MANAGE/FILE_TYPETWO_MANAGE 素材、POI_TYPE_MANAGE 点位、POB_TYPE_MANAGE 商业体、COUPONS_TYPE_MANAGE 卡券、ACTIVITYS_TYPE_MANAGE 接龙 |
| 标签 categoryCode | — | SELLER_DEFINED 战区、GROUP_TAG 分组、SHOP_TAG、TASK_TAG、TEAM_TAG、PRODUCT_TAG、POB_TAG、CONTENT_TAG、ACTIVITY_TAG、STREAM_TAG、POI_TAG、PLAN_TAG、MATERIALG_TAG、IP_TAG、EQUIPMENT_TAG、GROUPCHAT_TAG、CUSTOMER_TAG、TRANSACTION_TAG、MERCHANT_TAG、FILE_TAG |
| 动态 targetType | — | task_v2、sellerMember、VINCI_SC_SPACE、plan、VINCI_TC_ORDER、VINCI_SC_SHOP、VINCI_SC_SELLER、VINCI_SC_PRODUCT、VINCI_SC_POI、VINCI_SC_POB、VINCI_SC_PLACE、VINCI_SC_CERT、VINCI_SC_ACTIVITY、VINCI_CC_SPACE、VINCI_CC_DEVICE、selllerGroupChat、sellerShop、INSPECTION |

### 5.3 本地存储 / 全局状态

{cols: 22% 14% auto}

| 键 | 位置 | 含义 / 读写方 |
|---|---|---|
| `TagSelectList` | main_form | tag-select 已选（打开方写初值，本页勾选时同步）→ 重构后为 tag-picker `init.selected` |
| `sellerDefinedTagList` / `groupTagList` | main_form | tag-select 结果；staff-select onShow 读 → 重构后为 tag-picker `picked` 载荷 |
| `CopySelectShopList` | main_form | shop-select 已选（19 处写入）→ 重构后为 60 picker `selected` |
| `selectShopList` | main_form | shop-select 结果（11 处读后 `releaseMemory`）→ 重构后为 60 picker `picked` |
| `BasicTypeForm` | main_form | select-type-list 入参 `{gotoUrl,data}`（38 处写入）→ 重构后为 type-list `init` |
| `typeDetail` | main_form | select-type-list 选中的类型，创建页读（6 处）→ 重构后 type-list 跳创建页时经 eventChannel 交给创建页 |
| `OtherTypeList` | main_form | template-list 附加分组 → 重构后为 type-list `init.extraGroups` |
| `reload` | main_form | 子页保存后通知列表刷新 → 重构后为 `saved` 事件 |
| `shop_info2` | main_form | staff-selectTwo 选中的门店（由 `subpages/search-city` 写）→ 重构后 staff-picker 打开 60 picker 收 `picked` |
| `manager-version` | storage | 新老版本；重构后不使用 |
| `account` / `user` / `qw-accessToken` / `wx-accessToken` | storage | 登录态（请求头 `bearer`），归 00 |
| `environment` / `groupEnterInfo` / `appletCustom` / `currentShopInfo` / `lastShop` / `sellerId` | storage | 环境、群信息、定制菜单、门店缓存，归 00 |

> 重构后 `main_form` 整体不存在；上表 main_form 行只说明数据去向。

## 六 · 继承与接缝

{cols: 20% auto}

| 项 | 说明 |
|---|---|
| 请求层 | `taro-base/services/request.ts`：`Taro.addInterceptor` 注入 `Authorization: bearer <qw/wx-accessToken>`、`X-Group-Encrypted/Iv`、替换 `{sellerId}`；2xx 且 `code∈{0,undefined,200}` 视为成功并返回 `res.data`；401 清 token 重登录重试；1023 → `/pages/install/index`；timeout 重试；其它弹 `showModal` 后吞错返回 undefined。重构后由 00 `utils/request.js` 提供：失败一律 reject、封装层统一提示（00 架构 4.3） |
| 服务基类 | `request-base.ts`：`get/post/put/delete/trash/getList/getAll`；`getAll` 先取首页（pageSize 默认 100）再并发拉其余页合并 |
| 服务目录 | sc 53 文件（sellers/{sellerId}/…：shops、staffs、tags、catalogs、contents、footprints、files、activity、coupon、clues…）· uc 4（login、users、account、team）· bc 4（tag、tools、catalogs、configs）· tc 4（orders、carts…）· cc 8（devices、spaces、footprints、contents…）· mc 12（tasks、task_v2、plan、activity、checkins…；`/mc/v1`、`/mc/v2`）· pc 1（categories）· xc 5（miniapps、cps、mps…）；另 `upload.ts`、`wxUpload.ts` |
| 跨模块入口 | 88 个页面 → tag-select-list；30 → trends-list；23 → select-type-list；10 业务首页 → template-list；任务编辑 → staff-select / staffSelectTwo |
| 跨模块出口 | 原：staff-selectTwo → `subpages/search-city`（00）；trends-list → `subpages/task/plan-detail`（50）；template-tool → `subpages/equipment/inspection-template-list?choose=true`（70，事件 `chooseOver`）；shop-select 批量工具 → `shop-batch/*`（已注释，死链）。重构后：staff-picker → 60 `subpages/shop/picker`；trends-list 按 `targetType` 跳对应详情（见台账 3.1）；type-form → 70 巡检模板选择（事件统一 `picked`）；批量工具不做 |
| 构建接缝 | `taro-base/nativeComponents` → `dist/taro-base/`；原生重构需手工放到同路径或改 `usingComponents` |

## 七 · 硬约束

{cols: 22% auto}

| 约束 | 说明 |
|---|---|
| 角色 | shop-select 中 `AREA_MANAGER`：隐藏城市/战区筛选与计数行，门店查询强制带其本人的第一个战区标签 `wxTagIds`；`role` 来自 `GET staffs?wxUserids=openId` 的 `position` |
| isQy | 通讯录选择、`ww-open-data` 姓名只在企业微信内可用；`selectEnterpriseContact` 前需 `qyCheckSession` |
| 企业白名单 | DataRanking：`sellerId === 'wpV3cNDAAA7_b3ws0LuYGv3xQ6eT7nBg'` 时隐藏门店类型筛选（归 10）；`getSellerId` 对 3 个 appId 写死 sellerId（本 appid 不涉及）；`versionChangeSeller` 重构后不用 |
| 平台限制 | eventChannel 只在 `navigateTo` 打开的页有效（`redirectTo` 无），所以选择页一律 `navigateTo` 打开；原 tag-select、shop-select 逐级开页（最多 3 层）靠 `navigateBack({delta:level})`，重构后改页内下钻，页面栈只占 1 层 |
| 大小写 | 源码混用 `taro-base/components/empty`/`Empty`、`filter`/`Filter`、`@/components/Card`→目录 `card`、`imgUpLoad`→`ImgUpLoad`，仅在大小写不敏感的 macOS 上能编译；原生重构统一小写 kebab-case |
| 安全 | 原 `ai.config.js` 前端硬编码 Coze token → 重构后前端不放任何密钥/令牌与仓库凭据，AI 调用走后端代理 |

## 八 · 待确认与规划

本页无产品口径待确认。原列在此的技术问题已按重构原则定案（明细见 [台账 3.1](comp-implementation.md)）：StaffSelector 浮层不做、改开 staff-picker；shop-select `eventChannerl` 未定义与对象/id 混比较随 60 picker 重写消失；tag-picker 统一传 `categoryCode`、无 `catalogs[0]` 的标签归"未分组"；人数统计不再伪造 `owner`；`getStatistics` 字段归 10。

- [[规划: 原生侧不实现 `main_form`；在 01 提供 `utils/nav.js`：`openPicker(url, init) → Promise<picked>`，封装 navigateTo + events，所有模块统一调用]]
