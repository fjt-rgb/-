/**
 * 创建 / 编辑门店裂变群链接（原 src/subpages/shop/shop-group-setup）?id=
 * 选择已有群 → 关联门店自动带出（不可改，取群活动的 shop）；群聊名称、群序号、备注
 * 校验顺序：请选择已有群 → 群聊未关联门店 → 请输入群聊名称 → 请输入群序号
 * 重构：标题修正（原系统标题误为「创建门店」）；提交全程 loading；编辑按 id 自取配置（原经 eventChannel 传整条）
 */
const svc = require('../../../services/shop');
const { openPage } = require('../../../utils/nav');
const { toast } = require('../../../utils/util');
const { isAdmin } = require('../lib');

Page({
  data: { denied: false, id: '', state: 'ready', form: { chatIdList: [], shopId: '', roomBaseName: '', roomBaseId: '', remark: '' }, groupName: '', shopName: '', error: '', saving: false },

  async onLoad(q) {
    this.id = q.id || '';
    this.setData({ id: this.id });
    if (!(await isAdmin())) { this.setData({ denied: true }); return; }
    if (this.id) this.load();
  },
  async load() {
    this.setData({ state: 'loading' });
    try {
      const { data } = await svc.getJoinWay(this.id);
      const jw = svc.parseJoinWay(data || {});
      this.configId = jw.configId;
      this.setData({ form: { chatIdList: jw.chatIdList, shopId: jw.shopId, roomBaseName: jw.roomBaseName === '-' ? '' : jw.roomBaseName, roomBaseId: jw.roomBaseId, remark: jw.remark }, state: 'ready' });
      if (jw.chatId) svc.getActivity(jw.chatId).then((r) => this.setData({ groupName: (r.data && (r.data.name || r.data.title)) || '' })).catch(() => {});
      if (jw.shopId) svc.get(jw.shopId, '', { silent: true }).then((r) => this.setData({ shopName: r.data.name })).catch(() => {});
    } catch (e) { this.setData({ state: 'error' }); }
  },

  async onGroup() {
    const res = await openPage(`/subpages/customer/clientele/index?mode=pick&single=1${this.data.form.shopId && this.id ? `&shopId=${this.data.form.shopId}` : ''}`, {
      selectedIds: this.data.form.chatIdList, single: true,
    }).catch(() => null);
    const g = res && ((res.list || res)[0]);
    if (!g) return;
    this.setData({ 'form.chatIdList': [g.id], groupName: g.name || '', error: '' });
    try {
      const { data } = await svc.getActivity(g.id);
      const shop = data && data.shop;
      this.setData({ 'form.shopId': (shop && shop.id) || '', shopName: (shop && shop.name) || '', groupName: g.name || (data && data.name) || '' });
    } catch (e) { this.setData({ 'form.shopId': '', shopName: '' }); }
  },
  onInput(e) { const { k } = e.currentTarget.dataset; this.setData({ [`form.${k}`]: e.detail.value, error: this.data.error === k ? '' : this.data.error }); },

  async onSubmit() {
    if (this.data.saving) return;
    const f = this.data.form;
    let err = null;
    if (!f.chatIdList.length) err = ['chat', '请选择已有群'];
    else if (!f.shopId) err = ['chat', '群聊未关联门店'];
    else if (!f.roomBaseName) err = ['roomBaseName', '请输入群聊名称'];
    else if (!f.roomBaseId) err = ['roomBaseId', '请输入群序号'];
    if (err) { this.setData({ error: err[0] }); toast(err[1]); return; }
    this.setData({ saving: true });
    const body = { autoCreateRoom: 1, chatIdList: f.chatIdList, remark: f.remark || '', roomBaseId: f.roomBaseId, roomBaseName: f.roomBaseName, scene: 2, shopId: f.shopId };
    try {
      if (this.id) await svc.updateJoinWay(this.id, { ...body, configId: this.configId });
      else await svc.createJoinWay(body);
      toast('操作成功', 'success');
      setTimeout(() => wx.navigateBack(), 600);
    } catch (e) { this.setData({ saving: false }); }
  },
  onCancel() { wx.navigateBack(); },
});
