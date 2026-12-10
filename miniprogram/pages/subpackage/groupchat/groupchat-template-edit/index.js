/**
 * 编辑客户群模板（原 src/pages/subpackage/groupchat/groupchat-template-edit）
 * key 模板名称*；value 指定客服 JSON*；metadata.ownerList（JSON）/ ownerIds（nickName 逗号串）模板所属人
 */
const cnet = require('../../../../services/cnet');
const svc = require('../../../../services/customer');
const { getSellerId } = require('../../../../utils/seller');
const { selectUsers } = require('../lib/qy');

const slim = (s) => ({ id: s.id, name: s.name, nickName: s.nickName, avatar: s.avatar || '' });

Page({
  data: { id: '', key: '', staffList: [], ownerList: [], sellerId: '', saving: false, state: 'ready' },
  async onLoad(q) {
    this.setData({ id: q.id || '', sellerId: await getSellerId().catch(() => '') });
    wx.setNavigationBarTitle({ title: q.id ? '编辑模板' : '新增模板' });
    if (q.id) this.load();
  },
  async load() {
    this.setData({ state: 'loading' });
    try {
      const t = (await cnet.getTemplate(this.data.id)).data || {};
      this.tpl = t;
      this.setData({ state: 'ready', key: t.key || '', staffList: cnet.parse(t.value, []) || [], ownerList: cnet.parse(t.metadata && t.metadata.ownerList, []) || [] });
    } catch (e) { this.setData({ state: 'error' }); }
  },
  onKey(e) { this.setData({ key: e.detail.value }); },
  async onChoose(e) {
    const k = e.currentTarget.dataset.k;
    const ids = await selectUsers(this.data[k].map((s) => s.nickName)).catch(() => null);
    if (!ids) return;
    const list = ids.length ? await svc.staffsByWxIds(ids.join(',')).catch(() => null) : [];
    if (list) this.setData({ [k]: list.map(slim) });
  },
  onRemove(e) {
    const { k, i } = e.currentTarget.dataset;
    const list = this.data[k].slice(); list.splice(i, 1);
    this.setData({ [k]: list });
  },
  async onSave() {
    const { id, staffList, ownerList } = this.data;
    const key = (this.data.key || '').trim();
    if (!key) { wx.showToast({ title: '模板名称不能为空', icon: 'none' }); return; }
    if (!staffList.length) { wx.showToast({ title: '客服人员不能为空', icon: 'none' }); return; }
    const data = { ...(this.tpl || {}), key, type: 'GROUP_CHAT_TEMPLATE', value: JSON.stringify(staffList) };
    const md = { ...((this.tpl && this.tpl.metadata) || {}) };
    md.ownerList = JSON.stringify(ownerList);
    md.ownerIds = ownerList.map((s) => s.nickName).join(',');
    data.metadata = md;
    if (id) data.id = id;
    this.setData({ saving: true });
    try {
      await cnet.saveTemplate(data);
      wx.showToast({ title: id ? '编辑成功' : '新建成功', icon: 'success' });
      setTimeout(() => wx.navigateBack(), 500);
    } catch (e) { this.setData({ saving: false }); }
  },
});
