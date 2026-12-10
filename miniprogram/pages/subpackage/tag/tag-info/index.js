/**
 * 标签详情（原 tag-info?id=；也是标签码扫码落点，unlimit 码参数在 scene 里）
 * 界面同老版：主色详情头（theme=brand）、标签覆盖数大数字卡、基本信息、使用信息。
 * 重构：原写死的覆盖数 / 比率 / 使用次数改显示「—」（B1）；标签数据页暂不上线，覆盖数标题不带箭头；
 * 基本信息：类型、分组（无则「未分组」；原「标签类目」写死「类目」）、创建人（await 后显示）、创建时间；去掉空白的「管理」页签。
 * 只读页，不做管理员校验（扫码进入的员工也可查看）。
 */
const tag = require('../../../../services/tag');
const { typeName } = require('../tag-types');
const { formatDate } = require('../../../../utils/util');

function parseId(q) {
  if (q.id) return q.id;
  const scene = decodeURIComponent(q.scene || '');
  const m = scene.match(/(?:^|&)id=([^&]+)/);
  return m ? m[1] : scene;
}

Page({
  data: { id: '', info: null, state: 'loading', propsShow: false,
    usage: ['覆盖数', '覆盖比率', '总使用次数', '透视次数', '筛选次数'] },
  onLoad(q) {
    this.setData({ id: parseId(q) });
    this.load();
  },
  async load() {
    if (!this.data.id) { this.setData({ state: 'missing' }); return; }
    this.setData({ state: 'loading' });
    try {
      const res = await tag.getTag(this.data.id);
      const t = res.data || {};
      const type = t.type || (t.category && t.category.code) || '';
      this.setData({
        state: 'ready',
        info: {
          name: t.name || '',
          typeName: typeName(type) || '其他标签',
          group: (t.catalogs && t.catalogs[0] && t.catalogs[0].name) || '未分组',
          created: formatDate(t.createdTime, 'YYYY-MM-DD HH:mm') || '—',
          creator: '',
        },
      });
      if (t.createdBy) {
        const u = await tag.getUser(t.createdBy).catch(() => null);
        const d = (u && u.data) || {};
        this.setData({ 'info.creator': d.nickName || d.name || d.username || '—' });
      } else {
        this.setData({ 'info.creator': '—' });
      }
    } catch (e) {
      this.setData({ state: 'error' });
    }
  },
  openProps() { this.setData({ propsShow: true }); },
  closeProps() { this.setData({ propsShow: false }); },
});
