/**
 * 桌贴模板预览（原 subpages/ip/ip-tableStickers-preview?id=）：头部模板名、创建人；模板 Tab 叠层预览；规则 Tab 只读；「...」删除；底部编辑
 */
const ip = require('../../../services/ip');
const { go } = require('../../../utils/nav');
const { toast } = require('../../../utils/util');
const { isQy } = require('../../../utils/env');
const { getSellerIdSync } = require('../../../utils/login');
const U = require('../utils');

Page({
  data: { state: 'loading', tab: 0, v: null, vo: {}, w: 300, qy: isQy(), corpid: '' },
  onLoad(q) {
    this.id = q.id;
    const win = wx.getWindowInfo ? wx.getWindowInfo() : wx.getSystemInfoSync();
    this.setData({ corpid: getSellerIdSync() || '', w: win.windowWidth - (96 * win.windowWidth) / 750 });
    this.load();
  },
  onShow() { if (this.dirty) { this.dirty = false; this.load(); } },
  async load() {
    try {
      const { data } = await ip.contents.get(this.id, { silent: true });
      if (!data || !data.id) { this.setData({ state: 'missing' }); return; }
      const m = data.metadata || {};
      this.setData({
        state: 'ready',
        vo: U.json(data.body, {}) || {},
        v: {
          title: data.title || '', icon: m.iconUrl || U.iconUrl(m.icon) || U.ICONS.template,
          creator: (data.creator && data.creator.nickName) || '', catalog: ((data.catalogs || [])[0] || {}).name || '未分组',
        },
      });
    } catch (e) { this.setData({ state: this.data.v ? 'ready' : 'error' }); }
  },
  onTab(e) { this.setData({ tab: Number(e.currentTarget.dataset.i) }); },
  onMore() {
    wx.showActionSheet({
      itemList: ['删除'],
      success: () => wx.showModal({
        title: '提示', content: '请确认是否删除', confirmText: '确认删除', confirmColor: '#ff7875',
        success: async (r) => {
          if (!r.confirm) return;
          try {
            await ip.contents.remove(this.id, { silent: true });
            toast('操作成功');
            setTimeout(() => wx.navigateBack(), 600);
          } catch (e) { toast('删除失败'); }
        },
      }),
    });
  },
  onEdit() { this.dirty = true; go(`/subpages/ip/table-sticker-edit/index?id=${this.id}`); },
  onCancel() { wx.navigateBack(); },
});
