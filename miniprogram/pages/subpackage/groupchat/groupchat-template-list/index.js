/** 客户群模板列表（原 src/pages/subpackage/groupchat/groupchat-template-list）：configs GROUP_CHAT_TEMPLATE，编辑 / 删除 / 新增 */
const pagedList = require('../../../../behaviors/paged-list');
const cnet = require('../../../../services/cnet');
const { go } = require('../../../../utils/nav');

Page({
  behaviors: [pagedList],
  onLoad() { this.pageSize = 20; },
  onShow() { this.reload(); },
  onPullDownRefresh() { this.reload(); },
  onReachBottom() { this.loadMore(); },
  fetchPage({ pageNum, pageSize }) { return cnet.listTemplates({ pageNum, pageSize, sort: 'createdTime,desc' }); },
  onEdit(e) { go(`/pages/subpackage/groupchat/groupchat-template-edit/index?id=${e.currentTarget.dataset.id}`); },
  onAdd() { go('/pages/subpackage/groupchat/groupchat-template-edit/index'); },
  async onDelete(e) {
    const item = this.data.list[e.currentTarget.dataset.i];
    const { confirm } = await wx.showModal({ content: `确认要删除「${item.key}」模板？`, confirmColor: '#ff4d4f' });
    if (!confirm) return;
    try { await cnet.deleteTemplate(item.id); wx.showToast({ title: '删除成功', icon: 'success' }); this.reload(); } catch (err) { /* 已提示 */ }
  },
});
