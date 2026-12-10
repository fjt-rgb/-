/**
 * 菜单分组（企业管理 / 安全中心 / 商务中心共用；原各页 CardComponent / managerItem 行）
 * items: [{ title, icon?, desc?, hint?, extra?, url?, modal? }]
 *   有 url → 跳转；否则有 modal → 统一提示弹窗；两者都没有 → 只抛 tap 事件由页面处理
 * variant: list（一张白卡多行，分组标题在卡内）| cards（每项一张卡，分组标题在卡外）
 */
const { go } = require('../../utils/nav');

Component({
  properties: {
    title: String,
    items: { type: Array, value: [] },
    variant: { type: String, value: 'list' },
  },
  methods: {
    onTap(e) {
      const index = Number(e.currentTarget.dataset.i);
      const item = this.data.items[index];
      if (!item) return;
      this.triggerEvent('tap', { item, index });
      if (item.url) go(item.url);
      else if (item.modal) wx.showModal({ title: '提示', content: item.modal, showCancel: false, confirmText: '知道了' });
    },
  },
});
