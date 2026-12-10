/**
 * 第三方平台绑定（原 src/subpages/shop/shop-money-list）?id=&name=&fixSellerId=
 * 数据：metadata.thirdBinding JSON 串 [{code, name, background, avatar, thirdCode}]
 * 重构：已绑平台不再出现在「你还可以绑定」、可改 Code / 解绑；去掉无动作入口；只回传 thirdBinding（emit saved）
 */
const svc = require('../../../services/shop');
const { toast } = require('../../../utils/util');
const { onInit } = require('../../../utils/nav');
const { isAdmin } = require('../lib');

function prompt(title, value) {
  return new Promise((resolve) => wx.showModal({
    title, editable: true, placeholderText: '请输入三方Code', content: value || '',
    success: (r) => resolve(r.confirm ? (r.content || '').trim() : null), fail: () => resolve(null),
  }));
}

Page({
  data: { denied: false, state: 'loading', name: '', bound: [], rest: [], saving: false },

  async onLoad(q) {
    this.id = q.id || '';
    this.fixSellerId = q.fixSellerId && q.fixSellerId !== 'undefined' ? q.fixSellerId : '';
    this.setData({ name: q.name ? decodeURIComponent(q.name) : '' });
    // 新建门店（无 id）：本地模式，收 init.thirdBinding，变更只经 saved 回传（原 finishTripartitePlatformSelectList）
    if (!this.id) this.apply([]);
    onInit(this, (init = {}) => { if (!this.id) this.apply(svc.parseJSON(init.thirdBinding, []) || []); });
    if (!(await isAdmin())) { this.setData({ denied: true }); return; }
    if (!this.id) { this.setData({ state: 'ready' }); return; }
    this.load();
  },

  async load() {
    this.setData({ state: 'loading' });
    try {
      const { data: shop } = await svc.get(this.id, this.fixSellerId, { silent: true });
      this.apply(svc.parseJSON(shop.metadata && shop.metadata.thirdBinding, []) || []);
      this.setData({ name: shop.name || this.data.name, state: 'ready' });
    } catch (e) { this.setData({ state: 'error' }); }
  },
  apply(list) {
    const bound = list.map((b) => ({ ...(svc.PLATFORMS.find((p) => p.code === String(b.code)) || {}), ...b, code: String(b.code) }));
    const codes = bound.map((b) => b.code);
    this.setData({ bound, rest: svc.PLATFORMS.filter((p) => !codes.includes(p.code)) });
  },

  async write(list, okText) {
    if (this.data.saving) return;
    this.setData({ saving: true });
    wx.showLoading({ title: '保存中', mask: true });
    const thirdBinding = JSON.stringify(list.map(({ code, name, background, avatar, thirdCode }) => ({ code, name, background, avatar, thirdCode })));
    try {
      if (this.id) await svc.save(this.id, (shop) => ({ ...shop, metadata: { ...(shop.metadata || {}), thirdBinding } }), this.fixSellerId);
      wx.hideLoading();
      toast(okText, 'success');
      this.apply(svc.parseJSON(thirdBinding, []));
      const ch = this.getOpenerEventChannel && this.getOpenerEventChannel();
      if (ch && ch.emit) ch.emit('saved', thirdBinding);
    } catch (e) { wx.hideLoading(); } finally { this.setData({ saving: false }); }
  },

  async onBind(e) {
    const p = this.data.rest[e.currentTarget.dataset.i];
    const code = await prompt('添加三方门店');
    if (code === null) return;
    if (!code) { toast('请输入三方Code'); return; }
    this.write(this.data.bound.concat([{ ...p, thirdCode: code }]), '绑定成功');
  },
  async onEditCode(e) {
    const i = e.currentTarget.dataset.i;
    const b = this.data.bound[i];
    const code = await prompt(`修改${b.name}Code`, b.thirdCode);
    if (code === null) return;
    if (!code) { toast('请输入三方Code'); return; }
    const list = this.data.bound.slice();
    list[i] = { ...b, thirdCode: code };
    this.write(list, '修改成功');
  },
  onUnbind(e) {
    const i = e.currentTarget.dataset.i;
    const b = this.data.bound[i];
    wx.showModal({
      title: '提示', content: `确定解绑${b.name}吗？`, confirmColor: '#ff4d4f',
      success: (r) => { if (r.confirm) this.write(this.data.bound.filter((_, k) => k !== i), '解绑成功'); },
    });
  },
});
