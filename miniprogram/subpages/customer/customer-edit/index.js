/**
 * 设置群发（原 src/subpages/customer/customer-edit）
 * 群发名称*、群发描述、群发门店群*（客户群选择）、欢迎语内容*、欢迎语附件
 * 按表单顺序校验；发布与附件本期提示「功能开发中」（A13）
 */
const cnet = require('../../../services/cnet');
const { canManage } = require('../lib/me');

Page({
  data: { denied: false, navTitle: '设置群发', chatName: '', name: '', description: '', chats: [], chatIndex: -1, content: '#用户昵称#，🔥欢迎光临本店🔥', loading: true },
  async onLoad() {
    if (!(await canManage())) { this.setData({ denied: true }); return; }
    try {
      const res = await cnet.listGroupChats({ pageNum: 1, pageSize: 100, sort: 'createdTime,desc' }, { silent: true });
      this.setData({ chats: (res.data || []).map((g) => ({ id: g.id, name: g.name || '未命名群聊' })) });
    } catch (e) { /* 选择器为空 */ } finally { this.setData({ loading: false }); }
  },
  onInput(e) { this.setData({ [e.currentTarget.dataset.k]: e.detail.value }); },
  onChat(e) { const i = Number(e.detail.value); this.setData({ chatIndex: i, chatName: (this.data.chats[i] || {}).name || '' }); },
  onAttach() { wx.showToast({ title: '功能开发中', icon: 'none' }); },
  onPublish() {
    const d = this.data;
    if (!d.name.trim()) { wx.showToast({ title: '请输入群发名称', icon: 'none' }); return; }
    if (d.chatIndex < 0) { wx.showToast({ title: '请选择转发门店群', icon: 'none' }); return; }
    if (!d.content.trim()) { wx.showToast({ title: '请输入欢迎语内容', icon: 'none' }); return; }
    // A13：群发接口未接入
    wx.showToast({ title: '功能开发中', icon: 'none' });
  },
});
