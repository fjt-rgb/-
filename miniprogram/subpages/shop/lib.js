/** 门店分包内共用：权限、门店卡展示字段、类型 extraGroups、选人、批量结果汇总 */
const svc = require('../../services/shop');
const { getStaffPosition } = require('../../utils/seller');
const { formatDate, toast } = require('../../utils/util');
const { qy } = require('../../utils/wx');

const P = '/subpages/shop';
const R = {
  index: `${P}/index`,
  list: `${P}/shop-list/index`,
  detail: `${P}/shop-detail/index`,
  edit: `${P}/shop-edit/index`,
  staff: `${P}/shop-staff-list/index`,
  money: `${P}/shop-money-list/index`,
  classify: `${P}/classify`,
  picker: `${P}/picker`,
  city: `${P}/shop-city-list/index`,
  joinWays: `${P}/shop-group-configuration/index`,
  joinWayForm: `${P}/shop-group-setup/index`,
  tagInfo: `${P}/shop-tag-info/index`,
};

async function isAdmin() { return (await getStaffPosition().catch(() => '')) === 'ADMIN'; }

/** 内置门店类型 → type-list extraGroups */
function extraGroups(disabled) {
  return svc.SHOP_TYPE_GROUPS.map((g) => ({
    id: g.id, name: g.name, sys: true,
    data_list: g.children.map((c) => ({ id: c.type, title: c.name, status: 'PUBLISHED', body: JSON.stringify({ logo: c.icon }), disabled: !!disabled })),
  }));
}

/** 门店卡展示字段 */
function decorate(shop, types) {
  const r = svc.classify.read(shop);
  const loc = shop.location || {};
  const nm = (v) => (v && typeof v === 'object' ? v.name : v) || '';
  return {
    ...shop,
    _typeName: svc.typeName(types, shop.type),
    _on: shop.status === 'PUBLISHED',
    _tags: r.shopTags.map((t) => t.name),
    _addr: loc.address || shop.address || '',
    _city: [nm(loc.province) || shop.province, nm(loc.city) || shop.city, nm(loc.area) || shop.area].filter(Boolean).join('-'),
    _org: r.orgNodes.map((t) => t.name).join('/'),
    _admins: (shop.wxStaffs || []).map((s) => s.name || s.id).slice(0, 3),
    _corp: (shop.seller && (shop.seller.eid || shop.seller.id)) || '',
    _time: formatDate(shop.createdTime, 'YYYY-MM-DD HH:mm'),
    _cover: ((shop.media || []).find((m) => m.layout === 'COVER') || {}).url || '',
  };
}

/** 企微选人：返回 [{id, name}]；传入已选 id 数组（原传对象数组） */
async function pickStaffs(selectedIds, multiple = true) {
  try {
    const res = await qy.selectEnterpriseContact({ fromDepartmentId: 0, mode: multiple ? 'multi' : 'single', type: ['user'], selectedUserIds: selectedIds || [] });
    return ((res.result && res.result.userList) || []).map((u) => ({ id: u.id, name: u.name || u.id }));
  } catch (e) {
    if (!/cancel/.test((e && e.errMsg) || '')) toast('请在企业微信中选择成员');
    return null;
  }
}

/** 批量结果汇总提示 */
function summary(results, okText) {
  const fail = results.filter((r) => !r).length;
  if (!fail) toast(okText, 'success');
  else toast(`${results.length - fail} 项成功，${fail} 项失败`);
  return fail;
}

/** 并发写，返回每项是否成功 */
function each(items, fn) { return Promise.all(items.map((x) => Promise.resolve().then(() => fn(x)).then(() => true, () => false))); }

module.exports = { R, isAdmin, extraGroups, decorate, pickStaffs, summary, each };
