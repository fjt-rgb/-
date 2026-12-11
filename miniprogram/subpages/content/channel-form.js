/**
 * 频道表单（原 src/subpages/channel/channel-create）：名称 *、简介、封面、频道ID
 * 重构：编辑走 PUT 且保留原字段；系统频道不可进入编辑；保存后回传 saved
 */
const svc = require('../../services/content');
const C = require('./utils/const');
const H = require('./utils/helper');
const { emitBack } = require('../../utils/nav');
const { getStaffInfo } = require('../../utils/seller');
const { toast } = require('../../utils/util');

Page({
  data: { denied: false, navTitle: '创建频道', id: '', loading: false, error: '', submitting: false, name: '', description: '', cover: [], pdId: '' },

  async onLoad(query) {
    const id = query.id || '';
    this.setData({ navTitle: id ? '编辑频道' : '创建频道' });
    if (!(await H.isAdmin())) { this.setData({ denied: true }); return; }
    this.setData({ id });
    if (id) this.load();
  },

  async load() {
    this.setData({ loading: true, error: '' });
    try {
      const { data } = await svc.getCatalog(this.data.id);
      if (C.isSystemChannel(data)) { toast('系统频道不可修改'); setTimeout(() => wx.navigateBack(), 1000); return; }
      const md = data.metadata || {};
      this.raw = data;
      this.setData({ loading: false, name: data.name || '', description: data.description || '', cover: md.cover ? [md.cover] : [], pdId: md.pdId || '' });
    } catch (e) {
      this.setData({ loading: false, error: '加载失败' });
    }
  },

  onInput(e) { this.setData({ [e.currentTarget.dataset.k]: e.detail.value }); },
  onCover(e) { this.setData({ cover: e.detail.value }); },

  async onSubmit() {
    if (this.data.submitting) return;
    const { id, name, description, cover, pdId } = this.data;
    if (!name.trim()) { toast('请输入频道标题'); return; }
    this.setData({ submitting: true });
    try {
      let res;
      if (id) {
        const raw = this.raw;
        res = await svc.updateCatalog({ ...raw, name: name.trim(), description, metadata: { ...(raw.metadata || {}), cover: cover.join(''), pdId: pdId.trim() } });
      } else {
        const staff = await getStaffInfo().catch(() => null);
        res = await svc.createCatalog({
          name: name.trim(), description, type: 'CONTENT_CHANNEL_MANAGE', level: 1,
          metadata: { cover: cover.join(''), pdId: pdId.trim(), creator: JSON.stringify(staff || {}) },
        });
      }
      wx.showToast({ title: id ? '保存成功' : '创建成功' });
      setTimeout(() => emitBack(this, (res && res.data) || {}, 'saved'), 800);
    } catch (e) {
      this.setData({ submitting: false });
    }
  },
  onCancel() { wx.navigateBack(); },
});
