/** 铺位分包内共用：权限、类型选择 extraGroups、日期边界 */
const { getStaffPosition } = require('../../utils/seller');

/** 仅管理员（架构硬约束：页内再判，非管理员显示无权限态） */
async function isAdmin() { return (await getStaffPosition().catch(() => '')) === 'ADMIN'; }

/** 内置类型 → type-list 的 extraGroups（data_list: {id: type, title, body.logo}） */
function extraGroups(options, disabled) {
  return options.map((g) => ({
    id: g.id, name: g.name, sys: true,
    data_list: g.children.map((c) => ({ id: c.type, title: c.name, status: 'PUBLISHED', body: JSON.stringify({ logo: c.icon }), disabled: !!disabled })),
  }));
}

/** 本月 1 日 / 今年 1 月 1 日 0 点时间戳（原 createdTimeGte 取法） */
function monthStart() { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), 1).getTime(); }
function yearStart() { return new Date(new Date().getFullYear(), 0, 1).getTime(); }

/** 标签 → 写回对象的精简结构（原 {id,name,code,icon,metadata:{code}}） */
function slimTag(t, code) {
  return { id: t.id, name: t.name, code: t.code, icon: t.icon, metadata: { ...(t.metadata || {}), code } };
}

/** 只替换本类标签（metadata.code === code），架构 / 群标签等其他标签保留 */
function replaceTags(obj, tags, code) {
  const others = (obj.tags || []).filter((t) => !t.metadata || t.metadata.code !== code);
  return { ...obj, tags: others.concat(tags.map((t) => slimTag(t, code))) };
}

module.exports = { isAdmin, extraGroups, monthStart, yearStart, slimTag, replaceTags };
