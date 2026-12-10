/** 跟进团队（原 src/subpages/customer/follower-list）：跟进客服（无名称时企业微信 open-data 显示）、好友状态、添加渠道与时间、会话存档；补下拉刷新 */
const svc = require('../../../services/customer');
const { ADD_WAY, AVATAR_NONE } = require('../lib/consts');
const { formatDate } = require('../../../utils/util');
const { getSellerId } = require('../../../utils/seller');

Page({
  data: { state: 'loading', list: [], AVATAR_NONE, sellerId: '' },
  onLoad(q) {
    this.q = { unionId: q.unionId || '', externalUserId: q.externalUserId || '' };
    getSellerId().then((sellerId) => this.setData({ sellerId: sellerId || '' })).catch(() => {});
    this.load();
  },
  onPullDownRefresh() { this.load().finally(() => wx.stopPullDownRefresh()); },
  async load() {
    if (!this.q.unionId && !this.q.externalUserId) { this.setData({ state: 'empty' }); return; }
    if (!this.data.list.length) this.setData({ state: 'loading' });
    try {
      const { data } = await svc.scrm('/customer/c/get_follower_list', this.q, [], { silent: true });
      const list = (Array.isArray(data) ? data : []).map((x) => ({
        id: x.followerUserId, name: x.name || '', avatar: x.avatar, lost: !!x.lost,
        way: ADD_WAY[x.addWay] || '未知来源', time: formatDate(x.createTime, 'YYYY-MM-DD HH:mm') || '—', archive: !!x.chatArchivesOpen,
      }));
      this.setData({ list, state: list.length ? 'ready' : 'empty' });
    } catch (e) { this.setData({ state: 'error' }); }
  },
});
