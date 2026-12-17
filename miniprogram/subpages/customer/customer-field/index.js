/**
 * 客户详情（原 src/subpages/customer/customer-field）
 * 展示态：基础信息（头像、名称、性别、来源、渠道）+ 企业自定义字段（无值「未填写」）
 * 编辑态：同页切换（原竖向 AtTabs 模拟），保存 add_or_update 后回展示并重拉
 */
const svc = require('../../../services/customer');
const { ADD_WAY, AVATAR_NONE } = require('../lib/consts');

Page({
  data: { state: 'loading', info: {}, fields: [], editing: null, value: '', saving: false, AVATAR_NONE },
  onLoad(q) {
    this.q = { unionId: q.unionId || '', externalUserId: q.externalUserId || '' };
    this.load();
  },
  onPullDownRefresh() { this.load().finally(() => wx.stopPullDownRefresh()); },
  async load() {
    // 缺客户标识（直开 / 外链参数丢失）不发请求：接口对空标识回 451
    if (!this.q.unionId && !this.q.externalUserId) { this.setData({ state: 'missing' }); return; }
    if (!this.data.fields.length) this.setData({ state: 'loading' });
    try {
      const [info, names, values] = await Promise.all([
        svc.scrm('/customer/c/info', { externalUserId: this.q.externalUserId }, {}, { silent: true }),
        svc.scrm('/customer/field/c/get_temp_config', {}, [], { silent: true }),
        svc.scrm('/customer/field/c/getInfo', this.q, [], { silent: true }),
      ]);
      const i = info.data || {};
      const vals = Array.isArray(values.data) ? values.data : [];
      const tpl = Array.isArray(names.data) ? names.data : [];
      const fields = tpl.map((n) => (typeof n === 'string' ? n : (n && n.name))).filter((n) => n && n !== 'serviceChatId').map((name) => {
        const v = vals.find((x) => x.name === name);
        return { name, value: v && v.value != null ? String(v.value) : '', id: v && v.id };
      });
      this.setData({
        state: 'ready', fields,
        info: {
          avatar: i.avatar || '', name: i.name || '-', gender: i.gender == 1 ? '男' : '女',
          addWay: ADD_WAY[i.addWay] || '未知来源', state: i.state || '暂无渠道',
        },
      });
      wx.setNavigationBarTitle({ title: '客户详情' });
    } catch (e) { this.setData({ state: 'error' }); }
  },
  onEdit(e) {
    const f = this.data.fields[e.currentTarget.dataset.i];
    this.setData({ editing: f, value: f.value });
    wx.setNavigationBarTitle({ title: `编辑 ${f.name}` });
  },
  onInput(e) { this.setData({ value: e.detail.value }); },
  onCancel() { this.setData({ editing: null }); wx.setNavigationBarTitle({ title: '客户详情' }); },
  async onSave() {
    if (this.data.saving) return;
    const f = this.data.editing;
    const field = { name: f.name, value: (this.data.value || '').trim() };
    if (f.id) field.id = f.id;
    this.setData({ saving: true });
    try {
      await svc.scrm('/customer/field/c/add_or_update', { ...this.q, fields: [field] });
      wx.showToast({ title: '保存成功', icon: 'success' });
      this.onCancel();
      this.load();
    } catch (e) { /* 请求层已提示 */ } finally { this.setData({ saving: false }); }
  },
});
