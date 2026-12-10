/**
 * 群卡片（原 clientele / clientele-select-list / clientele-group-list 卡片）
 * 群名（人数）、公告（无则「暂无群公告」）、关联门店、群主、建群时间；右下操作位（action 文本）或勾选位（checkable）
 * 事件：open、action、check
 */
const { formatDate } = require('../../../../utils/util');
const { ICON } = require('../../lib/consts');

Component({
  options: { addGlobalClass: true },
  properties: {
    item: { type: Object, value: {} },
    sellerId: String,
    action: String,
    checkable: Boolean,
    checked: Boolean,
  },
  data: { v: {}, ICON },
  observers: {
    item(g) {
      if (!g) return;
      this.setData({
        v: {
          name: g.name || '未命名群聊',
          num: g.realNum != null ? g.realNum : (g.actors || []).length,
          brief: g.brief || '',
          shops: (g.shops || []).map((s) => s && s.name).filter(Boolean).join('、'),
          owner: (g.owner && (g.owner.nickName || g.owner.id)) || '',
          time: formatDate(g.startTime || g.createdTime, 'YYYY-MM-DD HH:mm') || '—',
        },
      });
    },
  },
  methods: {
    onTap() { this.triggerEvent(this.data.checkable ? 'check' : 'open', { item: this.data.item }); },
    onAction() { this.triggerEvent('action', { item: this.data.item }); },
  },
});
