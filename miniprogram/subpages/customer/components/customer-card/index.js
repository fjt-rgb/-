/**
 * 客户卡片（原 taro-base user-list 好友行 + src customer-list UserItemContent）
 * 头像、姓名、@微信 / @企业、添加人（由我添加 / 某某添加）、标签、添加渠道、添加日期、聊天 / 写跟进
 * scope=manage 复刻原 customer-list 白卡（无头像、所在群列表 / 添加渠道灰框、聊天 / 跟进计划灰按钮）；tab 为好友行
 * 事件：open（点卡片）、check（多选态点卡片）
 */
const { ADD_WAY, AVATAR_NONE, ICON } = require('../../lib/consts');
const { formatDate } = require('../../../../utils/util');
const { openChat } = require('../../lib/qy');
const { go } = require('../../../../utils/nav');

Component({
  options: { addGlobalClass: true },
  properties: {
    item: { type: Object, value: {} },
    me: String,
    sellerId: String,
    scope: { type: String, value: 'tab' },
    selectable: Boolean,
    checked: Boolean,
  },
  data: { v: {}, ICON },
  observers: {
    item(m) {
      if (!m || !m.id) return;
      const c = m.wxCpCustomer || {};
      const f = m.wxCpCustomerFollower || {};
      const tags = (m.tags || []).map((t) => t.name).filter(Boolean)
        .concat((f.tags || []).map((t) => t.tag_name).filter(Boolean));
      this.setData({
        v: {
          avatar: c.avatar || (m.user && m.user.avater) || '',
          name: m.realName || c.name || '未命名',
          corp: c.type == 2 ? `@${c.corpName || '企业'}` : '@微信',
          isCorp: c.type == 2,
          addWay: ADD_WAY[f.addWay] || '未知来源',
          follower: f.userId || '',
          mine: !!this.data.me && f.userId === this.data.me,
          tags: Array.from(new Set(tags)),
          groups: (m.definedTagList || []).map((t) => t && t.name).filter(Boolean).join('/'),
          date: formatDate(m.createdTime, 'YYYY/MM/DD'),
        },
      });
    },
  },
  methods: {
    onTap() { this.triggerEvent(this.data.selectable ? 'check' : 'open', { item: this.data.item }); },
    /** 聊天：微信客户（type=1）不能单聊，沿用原提示 */
    onChat() {
      const c = this.data.item.wxCpCustomer || {};
      if (c.type == 1) { wx.showToast({ title: '无法与外部联系人聊天', icon: 'none' }); return; }
      if (!c.externalUserId) { wx.showToast({ title: '缺少客户企微标识，无法聊天', icon: 'none' }); return; }
      openChat({ externalUserIds: c.externalUserId }).catch(() => {});
    },
    /** tab：写跟进（记录 type=0）；manage：跟进计划（type=1，修原传 0） */
    onFollow() {
      const m = this.data.item;
      const c = m.wxCpCustomer || {};
      go(`/subpages/customer/customer-followup/index?unionId=${m.thirdUnionId || c.unionId || ''}&externalUserId=${c.externalUserId || (m.metadata && m.metadata.new_eid) || ''}&type=${this.data.scope === 'manage' ? 1 : 0}`);
    },
  },
});
