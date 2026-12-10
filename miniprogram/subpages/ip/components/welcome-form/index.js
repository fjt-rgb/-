/**
 * 欢迎语表单（原 ip-edit / ip-template-edit 共用 welcomeModel）：
 * 内容 + 插入昵称、主卡片（标题 / 摘要 / 有效期 / 封面 / 提醒 / 类型 / 链接或小程序）、支付宝链接、附件列表（增删改、上下移；增改走 attachment-edit 页，同原版）
 * value 为整个 welcomeModel；每次改动 change {value}；errors 为需要标红的字段名映射
 */
const { TABLE_TYPES } = require('../../utils');
const { toast } = require('../../../../utils/util');
const { openPage } = require('../../../../utils/nav');

const ATT_PAGE = '/pages/subpackage/attachment/attachment-edit/index';

const ATT_TYPES = [{ value: 'image', label: '图片' }, { value: 'link', label: '链接' }, { value: 'miniprogram', label: '小程序' }];
const pic = (a) => (a.type === 'image' ? a.imageUrl : a.type === 'miniprogram' ? (a.miniprogram || {}).picUrl : (a.linkTrackConfig || {}).urlPic);
const label = (t) => (ATT_TYPES.find((x) => x.value === t) || ATT_TYPES[1]).label;

Component({
  properties: { value: { type: Object, value: {} }, errors: { type: Object, value: {} } },
  data: { tableTypes: TABLE_TYPES, typeIdx: 0, covers: [], atts: [] },
  observers: {
    value(v) {
      const w = v || {};
      this.setData({
        typeIdx: Math.max(0, TABLE_TYPES.findIndex((t) => t.value === w.tableType)),
        covers: (w.COVER || []).map((c) => c.url).filter(Boolean),
        atts: (w.welcomeMsgAttachments || []).map((a, i) => ({ k: i, pic: pic(a), label: label(a.type), title: a.type === 'image' ? '' : (a.type === 'miniprogram' ? (a.miniprogram || {}).title : (a.linkTrackConfig || {}).urlTitle) })),
      });
    },
  },
  methods: {
    emit(patch) { this.triggerEvent('change', { value: { ...this.data.value, ...patch } }); },
    onInput(e) { this.emit({ [e.currentTarget.dataset.k]: e.detail.value }); },
    onNick() { this.emit({ welcomeMsgContent: `${this.data.value.welcomeMsgContent || ''}#用户昵称#` }); },
    onCover(e) { this.emit({ COVER: e.detail.value.slice(-1).map((url) => ({ layout: 'COVER', order: 0, text: '', title: '', type: 'IMAGE', url })) }); },
    onNotice(e) { this.emit({ noticeType: e.detail.value ? 0 : 1 }); },
    onType(e) { this.emit({ tableType: TABLE_TYPES[+e.detail.value].value }); },

    /* 附件 */
    list() { return (this.data.value.welcomeMsgAttachments || []).slice(); },
    /** 新增 / 编辑附件：同原版走公共「添加附件」页（attachment-edit，回传 addItem） */
    async onAttAdd() {
      const a = await openPage(ATT_PAGE, undefined, 'addItem').catch(() => null);
      if (a) this.emit({ welcomeMsgAttachments: this.list().concat([a]) });
    },
    async onAttEdit(e) {
      const i = e.currentTarget.dataset.i;
      const old = this.list()[i];
      const a = await openPage(ATT_PAGE, { ...old, type: old.type === 'platformWeapp' ? 'link' : old.type }, 'addItem').catch(() => null);
      if (!a) return;
      const l = this.list(); l[i] = a;
      this.emit({ welcomeMsgAttachments: l });
    },
    async onAttDel(e) {
      const ok = await new Promise((r) => wx.showModal({ title: '提示', content: '确定删除该附件吗？', success: (m) => r(m.confirm) }));
      if (!ok) return;
      const l = this.list(); l.splice(e.currentTarget.dataset.i, 1);
      this.emit({ welcomeMsgAttachments: l });
    },
    onAttMove(e) {
      const { i, d } = e.currentTarget.dataset;
      const l = this.list();
      const j = i + Number(d);
      if (j < 0) { toast('已经处于置顶，无法上移'); return; }
      if (j >= l.length) { toast('已经处于置底，无法下移'); return; }
      [l[i], l[j]] = [l[j], l[i]];
      this.emit({ welcomeMsgAttachments: l });
    },
    noop() {},
  },
});
