/**
 * 巡检模板编辑（原 subpages/equipment/inspection-template-edit）：名称 + 巡检项（删除、上移 / 下移、新增）
 * 重构：上移 / 下移实现排序（原为死图标）；新建 / 编辑分标题
 */
const equip = require('../../../services/equip');
const { toast, confirm } = require('../../../utils/util');

let seq = 0;
const row = (name = '') => ({ k: `r${(seq += 1)}`, name });

Page({
  data: { state: 'ready', title: '', items: [row()], saving: false },
  onLoad(q) {
    this.id = q.id || '';
    wx.setNavigationBarTitle({ title: this.id ? '编辑巡检模板' : '添加巡检模板' });
    if (this.id) this.load();
  },
  async load() {
    this.setData({ state: 'loading' });
    try {
      const { data } = await equip.contents.get(this.id, { silent: true });
      this.raw = data;
      let items = [];
      try { items = JSON.parse((data.metadata && data.metadata.inspectionList) || '[]') || []; } catch (e) { items = []; }
      this.setData({ state: 'ready', title: data.title || '', items: items.length ? items.map((i) => ({ ...i, ...row(i.name) })) : [row()] });
    } catch (e) { this.setData({ state: 'error' }); }
  },
  onTitle(e) { this.setData({ title: e.detail.value }); },
  onItem(e) { this.setData({ [`items[${e.currentTarget.dataset.i}].name`]: e.detail.value }); },
  onAdd() { this.setData({ items: this.data.items.concat([row()]) }); },
  onOp(e) {
    const { i, op } = e.currentTarget.dataset;
    const n = Number(i);
    const items = this.data.items.slice();
    if (op === 'del') items.splice(n, 1);
    else if (op === 'up') { if (n === 0) { toast('已经处于置顶，无法上移'); return; } [items[n - 1], items[n]] = [items[n], items[n - 1]]; }
    else if (op === 'down') { if (n === items.length - 1) { toast('已经处于置底，无法下移'); return; } [items[n + 1], items[n]] = [items[n], items[n + 1]]; }
    this.setData({ items });
  },
  async onSave() {
    if (this.data.saving) return;
    const title = this.data.title.trim();
    if (!title) { toast('请输入模板名称'); return; }
    const items = this.data.items.map(({ k, ...i }) => ({ ...i, name: (i.name || '').trim() })).filter((i) => i.name);
    if (!items.length) { toast('至少需要一个巡检项'); return; }
    this.setData({ saving: true });
    const body = {
      ...(this.raw || {}),
      title, type: 'INSPECTION_TEMPLATE', body: '-', bodyFormat: 'TEXT', status: 'PUBLISHED',
      metadata: { ...((this.raw && this.raw.metadata) || {}), inspectionList: JSON.stringify(items) },
    };
    try {
      if (this.id) await equip.contents.update({ ...body, id: this.id });
      else await equip.contents.create(body);
      toast('操作成功');
      setTimeout(() => wx.navigateBack(), 800);
    } catch (e) { this.setData({ saving: false }); }
  },
  async onCancel() {
    if (this.data.title || this.data.items.some((i) => i.name)) {
      if (!(await confirm('内容尚未保存，确定离开吗？'))) return;
    }
    wx.navigateBack();
  },
});
