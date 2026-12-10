/**
 * 联盟卡（原 pages/space/Components/Alliance）
 * 类型徽标改读顶层 type / metadata.typeName（原读 metadata.type 从不显示）；
 * 无封面显示浅色底 + 该类型图标（原用测试域名默认图）；创建时间无效时显示「-」
 */
const { formatDate } = require('../../../utils/util');
const { ALLIANCE_TYPES } = require('../../../services/connect');

function parse(v) { try { return typeof v === 'string' ? JSON.parse(v) : v; } catch (e) { return null; } }

Component({
  options: { addGlobalClass: true },
  properties: { item: { type: Object, value: null } },
  data: { view: null, typeIcon: '' },
  observers: {
    item(it) {
      if (!it) return;
      const md = it.metadata || {};
      const staff = parse(md.staffItem) || {};
      const t = ALLIANCE_TYPES.find((x) => x.type === it.type);
      this.setData({
        typeIcon: (t && t.icon) || '',
        view: {
          cover: md.logo || '',
          typeName: md.typeName || (t && t.name) || '',
          name: it.name || '',
          brief: it.brief || '暂无招募要求',
          time: formatDate(it.createdTime, 'YYYY-MM-DD HH:mm') || '-',
          creator: staff.name || staff.nickName || '',
          corpid: (it.seller && it.seller.id) || it.sellerId || md.sellerId || '',
          tags: (it.tags || []).map((g) => g.name).filter(Boolean),
          count: (it.actors || []).length,
        },
      });
    },
  },
});
