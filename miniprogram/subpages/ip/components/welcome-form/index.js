/**
 * 欢迎语表单（原 ip-edit / ip-template-edit 共用 welcomeModel）：
 * 内容 + 插入昵称、主卡片（标题 / 摘要 / 有效期 / 封面 / 提醒 / 类型 / 链接或小程序）、支付宝链接、附件列表（增删改、上下移）
 * value 为整个 welcomeModel；每次改动 change {value}；errors 为需要标红的字段名映射
 */
const { TABLE_TYPES, ICONS } = require('../../utils');
const { upload } = require('../../../../utils/upload');
const { toast } = require('../../../../utils/util');

const ATT_TYPES = [{ value: 'image', label: '图片' }, { value: 'link', label: '链接' }, { value: 'miniprogram', label: '小程序' }];
const pic = (a) => (a.type === 'image' ? a.imageUrl : a.type === 'miniprogram' ? (a.miniprogram || {}).picUrl : (a.linkTrackConfig || {}).urlPic);
const label = (t) => (ATT_TYPES.find((x) => x.value === t) || ATT_TYPES[1]).label;
const blankAtt = (type) => ({ type, noticeType: 0, imageUrl: '', link: '', linkExpire: 15, linkTrackConfig: { advance: true, urlTitle: '', urlDesc: '', urlPic: '' }, originalId: '', miniprogram: { title: '', appId: '', page: '', picUrl: '' } });

Component({
  properties: { value: { type: Object, value: {} }, errors: { type: Object, value: {} } },
  data: { tableTypes: TABLE_TYPES, typeIdx: 0, covers: [], atts: [], attTypes: ATT_TYPES, edit: null, editIdx: -1, defaultCover: ICONS.feibing },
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
    onAttAdd() {
      wx.showActionSheet({ itemList: ATT_TYPES.map((t) => t.label), success: ({ tapIndex }) => this.setData({ edit: blankAtt(ATT_TYPES[tapIndex].value), editIdx: -1 }) });
    },
    onAttEdit(e) {
      const a = this.list()[e.currentTarget.dataset.i];
      const b = blankAtt(a.type === 'platformWeapp' ? 'link' : a.type);
      this.setData({ edit: { ...b, ...a, type: b.type, linkTrackConfig: { ...b.linkTrackConfig, ...(a.linkTrackConfig || {}) }, miniprogram: { ...b.miniprogram, ...(a.miniprogram || {}) } }, editIdx: e.currentTarget.dataset.i });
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
    onEditInput(e) { this.setData({ [`edit.${e.currentTarget.dataset.k}`]: e.detail.value }); },
    async onEditPic(e) {
      const k = e.currentTarget.dataset.k;
      const r = await wx.chooseMedia({ count: 1, mediaType: ['image'], sizeType: ['compressed'] }).catch(() => null);
      if (!r) return;
      wx.showLoading({ title: '上传中', mask: true });
      try { this.setData({ [`edit.${k}`]: await upload(r.tempFiles[0].tempFilePath) }); } catch (err) { toast('上传失败'); }
      wx.hideLoading();
    },
    onEditClose() { this.setData({ edit: null }); },
    onEditOk() {
      const a = this.data.edit;
      const need = a.type === 'image' ? [[a.imageUrl, '请上传图片']]
        : a.type === 'link' ? [[a.linkTrackConfig.urlTitle, '请输入标题'], [a.link, '请输入链接地址']]
          : [[a.miniprogram.title, '请输入小程序标题'], [a.miniprogram.appId, '请输入小程序ID'], [a.originalId, '请输入小程序原始ID'], [a.miniprogram.page, '请输入小程序路径'], [a.miniprogram.picUrl, '请上传小程序封面']];
      const miss = need.find((n) => !n[0]);
      if (miss) { toast(miss[1]); return; }
      const l = this.list();
      if (this.data.editIdx < 0) l.push(a); else l[this.data.editIdx] = a;
      this.setData({ edit: null });
      this.emit({ welcomeMsgAttachments: l });
    },
    noop() {},
  },
});
