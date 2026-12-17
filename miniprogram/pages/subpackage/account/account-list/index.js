const { licenseAccounts } = require('../../../../services/ip');
const { getSellerId, getStaffPosition } = require('../../../../utils/seller');

const accountTypes = { 1: '普通账户', 2: '互通账户' };

Page({
  data: { state: 'loading', sellerId: '', list: [] },

  onLoad() { return this.load(); },
  onPullDownRefresh() { return this.load().finally(() => wx.stopPullDownRefresh()); },

  load() {
    if (!this.pending) this.pending = this.fetchAccounts().finally(() => { this.pending = null; });
    return this.pending;
  },

  async fetchAccounts() {
    this.setData({ state: 'loading', list: [], sellerId: '' });
    try {
      if (await getStaffPosition() !== 'ADMIN') {
        this.setData({ state: 'denied' });
        return;
      }
      const sellerId = await getSellerId();
      if (!sellerId) throw new Error('未获取到企业信息');
      const { data } = await licenseAccounts(sellerId);
      if (!Array.isArray(data && data.account_list)) throw new Error('账户列表格式无效');
      const list = data.account_list.filter((account) => account && account.userid).map(({ userid, type }) => ({
        userid, typeLabel: accountTypes[type] || '—',
      }));
      this.setData({ sellerId, list, state: list.length ? 'ready' : 'empty' });
    } catch (error) {
      this.setData({ state: 'error' });
    }
  },
});
