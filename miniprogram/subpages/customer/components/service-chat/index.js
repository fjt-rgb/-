/**
 * 服务群（原 user-detail / user-detail-new 的 gotoGroupChat + 建群浮层）
 * 已绑定 → 打开群；群不存在（errCode -100）→ 询问移除绑定
 * 未绑定 → 询问创建 → 浮层：群聊名称、预设模板（含「自定义」）、自定义客服 → openEnterpriseChat 新建 → 回写字段 serviceChatId
 * 用法：selectComponent('#serviceChat').start()
 */
const svc = require('../../../../services/customer');
const { getMe } = require('../../lib/me');
const { openChat, selectUsers } = require('../../lib/qy');

Component({
  properties: {
    externalUserId: String,
    unionId: String,
    /** 选中客服是否是自己（是好友才能操作） */
    isFriend: Boolean,
    /** 快速回访：群名「客户回访@企业」并选第 2 个模板 */
    quick: Boolean,
  },
  data: { show: false, groupName: '', templates: [], tplNames: [], tplIndex: 0, custom: [], creating: false },
  methods: {
    async fields() {
      const { externalUserId, unionId } = this.data;
      const { data } = await svc.scrm('/customer/field/c/getInfo', { externalUserId, unionId }, []);
      return (Array.isArray(data) ? data : []).find((f) => f && f.name === 'serviceChatId');
    },
    async start() {
      if (!this.data.isFriend) {
        wx.showModal({ content: '该客户还不是您的好友，不能执行当前操作', showCancel: false });
        return;
      }
      wx.showLoading({ title: '加载中', mask: true });
      let field = null;
      try { field = await this.fields(); } catch (e) { wx.hideLoading(); return; }
      wx.hideLoading();
      if (field && field.value) {
        const res = await openChat({ chatId: field.value }).catch(() => null);
        if (res && Number(res.errCode) === -100) {
          const { confirm } = await wx.showModal({ content: '客户已退出群聊或群聊已不存在，是否需要移除群聊绑定？' });
          if (!confirm) return;
          const { externalUserId, unionId } = this.data;
          await svc.scrm('/customer/field/c/delete', { externalUserId, unionId, ids: [field.id] });
          wx.showToast({ title: '已移除群聊', icon: 'success' });
        }
        return;
      }
      const { confirm } = await wx.showModal({ content: '该客户还没有服务群，是否需要创建？' });
      if (confirm) this.openCreate();
    },
    async openCreate() {
      const me = await getMe();
      this.me = me;
      const name = me.sellerName || '';
      this.setData({ show: true, groupName: this.data.quick ? `客户回访@${name}` : `@${name}`, custom: [], tplIndex: 0 });
      const params = {};
      if (!me.isAdmin) { params.metadataKey = 'ownerIds'; params.metadataValue = me.openId; }
      try {
        const res = await svc.listTemplates(params);
        const templates = [{ id: 'custom', key: '自定义', staffs: [] }].concat((res.data || []).map((t) => ({
          id: t.id, key: t.key, staffs: svc.parse(t.value, []),
        })));
        const tplIndex = this.data.quick && templates.length > 1 ? 1 : 0;
        this.setData({ templates, tplNames: templates.map((t) => t.key), tplIndex });
      } catch (e) {
        this.setData({ templates: [{ id: 'custom', key: '自定义', staffs: [] }], tplNames: ['自定义'] });
      }
    },
    onClose() { this.setData({ show: false }); },
    onName(e) { this.setData({ groupName: e.detail.value }); },
    onTpl(e) { this.setData({ tplIndex: Number(e.detail.value) }); },
    async onAddStaff() {
      const ids = await selectUsers(this.data.custom.map((s) => s.nickName)).catch(() => null);
      if (!ids || !ids.length) return;
      const list = await svc.staffsByWxIds(ids.join(',')).catch(() => []);
      this.setData({ custom: list });
    },
    onDelStaff(e) {
      const custom = this.data.custom.slice();
      custom.splice(e.currentTarget.dataset.i, 1);
      this.setData({ custom });
    },
    async onCreate() {
      if (this.data.creating) return;
      const { templates, tplIndex, custom, externalUserId, unionId } = this.data;
      const groupName = (this.data.groupName || '').trim();
      const tpl = templates[tplIndex] || templates[0];
      const isCustom = !tpl || tpl.id === 'custom';
      const staffs = isCustom ? custom : tpl.staffs;
      if (isCustom && staffs.length < 2) { wx.showToast({ title: '客服人员不能少于两人', icon: 'none' }); return; }
      if (!groupName) { wx.showToast({ title: '请输入服务群昵称', icon: 'none' }); return; }
      this.setData({ creating: true });
      try {
        const res = await openChat({ groupName, externalUserIds: externalUserId, userIds: staffs.map((s) => s.nickName).join(';') });
        if (res && Number(res.errCode) === 0 && res.chatId) {
          await svc.scrm('/customer/field/c/add_or_update', { externalUserId, unionId, fields: [{ name: 'serviceChatId', value: res.chatId }] });
          this.setData({ show: false });
        }
      } catch (e) { /* 已提示 */ } finally { this.setData({ creating: false }); }
    },
  },
});
