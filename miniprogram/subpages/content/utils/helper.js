/**
 * 素材节点页面辅助：指定企业名单、跳转与选择页封装、企业微信选人
 * 指定企业名单（C3：保持只对名单内企业开放）优先读 config/whitelist.js 的同名键；未登记时用原页面里的值兜底。
 */
const whitelist = require('../../../config/whitelist');
const { openPage, go } = require('../../../utils/nav');
const { getSellerId, getStaffPosition } = require('../../../utils/seller');
const { qy } = require('../../../utils/wx');
const C = require('./const');

/** 页内权限（同门店 lib.isAdmin）：素材只许企业管理员，规则见 components/tab-manage/menu.js 素材 root */
async function isAdmin() { return (await getStaffPosition().catch(() => '')) === 'ADMIN'; }

/** 素材表单多出「绑定商品 / 商品分类 / 创建人昵称」的企业（原 source-qw2-create SPECIAL_SELLER_ID） */
const MATERIAL_PRODUCT_SELLERS = whitelist.materialProductSellers || ['wpV3cNDAAAa5pLikCaI4KbhtYUxy9whw'];
/** 选择商品多出「小店选品」的企业（原 content-select-list*\/consts.ts） */
const SHOP_PRODUCT_SELLERS = whitelist.shopProductSellers || ['wpV3cNDAAAom_b__MC0feu5vw67JNbrA'];
/** 企业 → 推广 / 联盟选品 appid（原 APP_ID_MAP） */
const PROMOTE_APPID = whitelist.promoteAppid || { wpV3cNDAAAa5pLikCaI4KbhtYUxy9whw: 'wxb13ed60563429af0', default: 'wx07af89e138a0a424' };
/** 小店选品 appid */
const SHOP_APPID = whitelist.shopProductAppid || 'wx80ff0324af4db82e';

/** 商品分类（指定企业） */
const PRODUCT_CLASSIFY = ['经典', '纯生', '奥古特', '白啤', '无醇', '果啤', '精酿', '高端生鲜', '礼盒'].map((name, i) => ({ name, value: i + 1 }));

const ROUTES = {
  materialForm: '/subpages/content/material-form',
  materialDetail: '/subpages/content/material-detail',
  picker: '/subpages/content/picker',
  productPicker: '/subpages/content/product-picker',
  typeList: '/compon/type-list/index',
  tagPicker: '/compon/tag-picker/index',
  trends: '/compon/trends-list/index',
  shopPicker: '/subpages/shop/picker',
  tagManage: '/pages/subpackage/tag/tag-list/index',
};

/** 打开素材详情（统一分流） */
function openMaterialDetail(item) {
  const { view } = C.routeForContent(item);
  go(`${ROUTES.materialDetail}?id=${item.id}&view=${view}`);
}

/** 打开素材表单（统一分流）；返回 Promise，表单保存后 resolve */
function openMaterialForm(item) {
  const { form } = C.routeForContent(item);
  if (!form) { openMaterialDetail(item); return Promise.resolve(null); }
  return openPage(`${ROUTES.materialForm}?id=${item.id}&form=${form}`, undefined, 'saved');
}

/** 选类型（公共 type-list pick 模式）→ { code, title } */
async function pickType(kind) {
  const isSpace = kind === 'space';
  const type = isSpace ? 'CONTENT_TYPE_MANAGE' : 'FILE_TYPETWO_MANAGE';
  const picked = await openPage(`${ROUTES.typeList}?mode=pick&type=${type}&headTitle=选择类型`, {
    extraGroups: C.extraGroupsOf(isSpace ? C.SPACE_TYPES : C.SOURCE_TYPES),
  });
  if (!picked) return null;
  const code = picked.type && C.SYS_TYPE_MAP[picked.type] ? picked.type : (picked.id || picked.type);
  return { code, title: picked.title || picked.name || '' };
}

/** 新建素材：选类型 → 对应表单 */
async function createMaterial() {
  const t = await pickType('material');
  if (!t || !t.code) return null;
  if (t.code === 'VIDEO_WX_TYPE') return null; // A12：视频号素材只读，不加创建入口
  return openPage(`${ROUTES.materialForm}?form=${C.formForType(t.code)}&typeId=${t.code}`, undefined, 'saved');
}

/** 新建内容库：选类型 → 内容库表单 */
async function createSpace() {
  const t = await pickType('space');
  if (!t || !t.code) return null;
  return openPage(`/subpages/content/space-form?typeId=${t.code}&typeTitle=${encodeURIComponent(t.title)}`, undefined, 'saved');
}

/** 标签选择（公共 tag-picker）→ 标签数组 */
async function pickTags(categoryCode, selected, title) {
  const picked = await openPage(`${ROUTES.tagPicker}?mode=flat&categoryCode=${categoryCode}&title=${encodeURIComponent(title)}`, {
    selected: selected || [], searchParams: { categoryCode },
  });
  const list = Array.isArray(picked) ? picked : (picked && picked.list) || [];
  return list.map((t) => ({ ...t, metadata: { ...(t.metadata || {}), code: categoryCode } }));
}

/** 写回接口的标签格式 */
const toTagPayload = (tags) => (tags || []).map((t) => ({ ...t, eid: t.eid || t.id }));

/** 选门店（门店节点 picker 返回对象数组，单选）→ {id, name} | null */
async function pickShop(selectedId) {
  const picked = await openPage(`${ROUTES.shopPicker}?kind=shop&mode=single`, { selected: selectedId ? [selectedId] : [] });
  return (picked || [])[0] || null;
}

/** 本节点 picker → picked{added, removed, items} */
function openPicker(query, init) {
  return openPage(`${ROUTES.picker}?${query}`, init);
}

/** 企业微信选成员（多选，预选已有成员）→ [{id, name, avatar}] */
async function selectContacts(selectedUserIds) {
  if (!wx.qy) { wx.showToast({ title: '请在企业微信中使用', icon: 'none' }); return null; }
  await qy.checkSession().catch(() => qy.login().catch(() => null));
  const res = await qy.selectEnterpriseContact({ fromDepartmentId: 0, mode: 'multi', type: ['user'], selectedUserIds: selectedUserIds || [] }).catch(() => null);
  const result = res && (res.result || res);
  return result && result.userList ? result.userList.map((u) => ({ id: u.id, name: u.name || u.id, avatar: u.avatar || '' })) : null;
}

/** 企业 ID（ww-open-data corpid） */
const sellerId = () => getSellerId().catch(() => '');

module.exports = {
  isAdmin,
  MATERIAL_PRODUCT_SELLERS, SHOP_PRODUCT_SELLERS, PROMOTE_APPID, SHOP_APPID, PRODUCT_CLASSIFY, ROUTES,
  openMaterialDetail, openMaterialForm, pickType, createMaterial, createSpace, pickTags, toTagPayload, pickShop, openPicker, selectContacts, sellerId,
};
