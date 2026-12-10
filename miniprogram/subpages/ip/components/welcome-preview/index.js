/**
 * 欢迎语聊天气泡预览（原 ip-detail/Components/Welcome）：文本 + 附件（图片 / 链接 / 小程序）
 * 重构：#用户昵称# 用示例昵称替换，#桌台# 用门店号名称替换
 */
const fill = (s, nick, table) => String(s || '').replace(/#用户昵称#/g, nick).replace(/#桌台#/g, table);

Component({
  properties: {
    content: String,
    attachments: { type: Array, value: [] },
    nickname: { type: String, value: '小冰' },
    table: { type: String, value: '' },
  },
  data: { text: '', items: [] },
  observers: {
    'content, attachments, nickname, table': function (content, atts, nick, table) {
      const items = (atts || []).map((a, i) => {
        const c = a.linkTrackConfig || {};
        const p = a.miniprogram || {};
        if (a.type === 'image') return { k: i, type: 'image', pic: a.imageUrl };
        if (a.type === 'miniprogram') return { k: i, type: 'mp', title: p.title, pic: p.picUrl };
        return { k: i, type: 'link', title: fill(c.urlTitle, nick, table), desc: fill(c.urlDesc, nick, table), pic: c.urlPic };
      });
      this.setData({ text: fill(content, nick, table), items });
    },
  },
});
