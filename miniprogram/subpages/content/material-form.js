/**
 * 素材表单（合并 src/subpages/source/source-qw2-create · source-create · source-product-update）
 * form=attach 附件型（文案 / AI / 门店号码 / 渠道码 / 文件 / 模板）· block 内容块型（专题 / 知识 / 公告 / 话术 / 点评码 / 自定义）· product 选品（仅编辑）
 * 重构：门店写 metadata.shopId/shopName；分组按 id 回显；失败提示原因；新建「创建」编辑「保存」；保存后回传 saved
 */
const svc = require('../../services/content');
const C = require('./utils/const');
const H = require('./utils/helper');
const { emitBack, openPage } = require('../../utils/nav');
const { toast } = require('../../utils/util');

const MEDIA_DEFAULT = 'https://feibingassets.oss-cn-beijing.aliyuncs.com/fbscrm/logo-fb.svg';
const MEDIA_TYPE = { BIG_IMG: 'IMAGE', BIG_IMAGE: 'IMAGE', MIN_IMAGE: 'IMAGE', VIDEO: 'VIDEO', DOCUMENT: 'DOCUMENT', ADDRESS: 'OTHER', ADD_FANS: 'OTHER' };
/** 内容块 → C 端媒体格式（原 taro-base utils addMediaList，C 端按块名读取） */
const toMedia = (blocks) => (blocks || []).map((b) => ({
  ...b,
  url: (Array.isArray(b.url) ? b.url.join() : b.url) || MEDIA_DEFAULT,
  text: `${typeof b.text === 'string' ? (b.text || '') : JSON.stringify(b.text)}-${b.type}`,
  type: MEDIA_TYPE[b.type] || b.type,
  layout: 'INTRODUCTION',
}));

/** 新建时的类型目录项（原 handleCatalogChange 的 catalogs[0]） */
function typeCatalogOf(code) {
  const t = C.SYS_TYPE_MAP[code];
  if (!t || !t.group) return null;
  return { id: t.group.id, type: t.group.type, name: t.group.name, metadata: { name: t.name, id: t.id, type: t.type, icon: t.icon } };
}

Page({
  data: {
    navTitle: '创建素材', navH: 0, denied: false,
    form: 'attach', id: '', loading: true, error: '', submitting: false,
    tab: 0, tabs: ['素材', '设置'],
    title: '', description: '', cover: [], logo: '', shopName: '', shopId: '', groupName: '', tags: [],
    hideShopGroup: false, special: false, classifyIndex: -1, classifyPick: 0, classifyName: '', classify: H.PRODUCT_CLASSIFY, createName: '', goodsTitle: '',
    attachInit: [], blockList: [], iconShow: false,
  },

  /** nav-header 高度：吸顶 tabs 落在自定义导航下 */
  onNavH(e) { this.setData({ navH: e.detail.height }); },
  async onLoad(query) {
    const form = query.form || 'attach';
    const id = query.id || '';
    this.typeCode = query.typeId || '';
    this.raw = null;
    this.attachments = [{ msgtype: 'text', text: { content: '' } }];
    this.blocks = [[]];
    this.catalogs = [];
    this.group = null;
    this.goods = null;
    this.setData({ navTitle: id ? '编辑素材' : '创建素材' });
    if (!(await H.isAdmin())) { this.setData({ denied: true }); return; }
    this.setData({ form, id, hideShopGroup: this.typeCode === 'AI_TSC' });
    const sellerId = await H.sellerId();
    this.setData({ special: form === 'attach' && H.MATERIAL_PRODUCT_SELLERS.includes(sellerId) });
    if (id) await this.load(); else this.setData({ loading: false, attachInit: this.attachments, blockList: [{ title: '', blocks: [] }] });
  },

  async load() {
    this.setData({ loading: true, error: '' });
    try {
      const { data } = await svc.getContent(this.data.id);
      const md = data.metadata || {};
      this.raw = data;
      this.catalogs = data.catalogs || [];
      this.group = this.catalogs.find((c) => c && c.type === 'FILE_GROUP_MANAGE')
        || (this.catalogs[0] && this.catalogs[0].metadata && this.catalogs[0].metadata.type ? this.catalogs[1] : null) || null;
      const attachments = C.safeParse(md.attachments, null);
      if (Array.isArray(attachments) && attachments.length) this.attachments = attachments;
      const blockList = C.safeParse(md.blockList, null);
      const list = Array.isArray(blockList) && blockList.length ? blockList : [{ title: '', blocks: [] }];
      this.blocks = list.map((b) => b.blocks || []);
      this.goods = C.safeParse(md.product, null) || null;
      const classifyIndex = H.PRODUCT_CLASSIFY.findIndex((c) => String(c.value) === String(md.classify || ''));
      this.setData({
        loading: false,
        title: data.title || '', description: data.description || '', cover: md.cover ? [md.cover] : [], logo: md.logo || '',
        shopId: md.shopId || '', shopName: md.shopName || '', groupName: (this.group && this.group.name) || '', tags: data.tags || [],
        hideShopGroup: md.scType === 'AI_TSC', classifyIndex, classifyPick: Math.max(0, classifyIndex), classifyName: classifyIndex > -1 ? H.PRODUCT_CLASSIFY[classifyIndex].name : '', createName: md.createName || '',
        goodsTitle: this.goodsTitle(this.goods),
        attachInit: this.attachments, blockList: list.map((b) => ({ title: b.title || '', blocks: b.blocks || [] })),
      });
    } catch (e) {
      this.setData({ loading: false, error: '加载失败' });
    }
  },

  goodsTitle(g) {
    if (!g) return '';
    const p = g.product && g.product.productInfo;
    return (p && p.title) || g.title || '';
  },

  onTab(e) { this.setData({ tab: e.detail.index }); },
  onInput(e) { this.setData({ [e.currentTarget.dataset.k]: e.detail.value }); },
  onCover(e) { this.setData({ cover: e.detail.value }); },
  onAttach(e) { this.attachments = e.detail.value; },

  /* —— 图标 —— */
  openIcon() { this.setData({ iconShow: true }); },
  closeIcon() { this.setData({ iconShow: false }); },
  onIcon(e) { this.setData({ logo: e.detail.value, iconShow: false }); },

  /* —— 关联门店 / 分组 / 标签 —— */
  async onShop() {
    const shop = await H.pickShop(this.data.shopId);
    if (shop) this.setData({ shopId: shop.id, shopName: shop.name || shop.title || '' });
  },
  async onGroup() {
    const picked = await H.openPicker('kind=group&catalogType=FILE_GROUP_MANAGE&mode=single', { selected: this.group ? [this.group.id] : [] });
    const g = picked && picked.items && picked.items[0];
    if (!g) return;
    const old = this.group;
    const typeCat = this.catalogs.find((c) => c && c.metadata && c.metadata.type) || typeCatalogOf(this.typeCode);
    const rest = this.catalogs.filter((c) => c && c !== typeCat && (!old || c.id !== old.id));
    this.group = { id: g.id, name: g.name, type: 'FILE_GROUP_MANAGE' };
    this.catalogs = [typeCat, this.group].filter(Boolean).concat(rest);
    this.setData({ groupName: g.name });
  },
  async onTags() {
    const tags = await H.pickTags('MATERIALG_TAG', this.data.tags, '选择素材标签');
    this.setData({ tags });
  },

  /* —— 指定企业字段（C3）—— */
  async onGoods() {
    const productId = this.goods && this.goods.productId;
    const picked = await openPage(`${H.ROUTES.productPicker}?mode=bind`, { selected: productId ? [productId] : [] });
    if (!picked) return;
    if (picked.removed && picked.removed.length) this.goods = null;
    if (picked.items && picked.items[0]) this.goods = picked.items[0];
    this.setData({ goodsTitle: this.goodsTitle(this.goods) });
  },
  onClassify(e) {
    const i = Number(e.detail.value);
    this.setData({ classifyIndex: i, classifyPick: i, classifyName: H.PRODUCT_CLASSIFY[i].name });
  },

  /* —— 内容块 —— */
  onBlocks(e) { this.blocks[e.currentTarget.dataset.i] = e.detail.value; },
  onBlockTitle(e) {
    const i = e.currentTarget.dataset.i;
    wx.showModal({
      title: '内容块名称', editable: true, placeholderText: '请输入内容块名称', content: this.data.blockList[i].title,
      success: (r) => { if (r.confirm) this.setData({ [`blockList[${i}].title`]: (r.content || '').trim() }); },
    });
  },
  onAddBlock() {
    const blockList = this.data.blockList.map((b, k) => ({ ...b, blocks: this.blocks[k] }));
    this.blocks.push([]);
    this.setData({ blockList: blockList.concat({ title: '', blocks: [] }) });
  },
  onDelBlock(e) {
    const i = e.currentTarget.dataset.i;
    wx.showModal({
      title: '提示', content: '确定删除该内容块？',
      success: (r) => {
        if (!r.confirm) return;
        const blockList = this.data.blockList.map((b, k) => ({ ...b, blocks: this.blocks[k] }));
        blockList.splice(i, 1);
        this.blocks.splice(i, 1);
        this.setData({ blockList });
      },
    });
  },

  /* —— 提交 —— */
  buildPayload() {
    const { form, title, description, cover, logo, shopId, shopName, tags, special, classifyIndex, createName } = this.data;
    const raw = this.raw || {};
    const md = { ...(raw.metadata || {}) };
    const base = {
      ...raw, type: svc.MATERIAL, title, description, body: raw.body || 'string', bodyFormat: 'TEXT',
      catalogs: this.catalogs, tags: H.toTagPayload(tags),
    };
    md.cover = cover.join('');
    if (form !== 'product') { md.shopId = shopId || ''; md.shopName = shopName || ''; }
    if (form === 'attach') {
      md.attachments = JSON.stringify(this.attachments.map((it) => {
        if (it.msgtype === 'video' && it.video) { const { mediaid, ...video } = it.video; return { ...it, video }; }
        return it;
      }));
      if (special) {
        md.product = JSON.stringify(this.goods || '');
        md.createName = createName;
        if (classifyIndex > -1) md.classify = H.PRODUCT_CLASSIFY[classifyIndex].value;
      }
      if (!this.data.id) md.scType = this.typeCode;
    } else if (form === 'block') {
      const blockList = this.data.blockList.map((block, index) => ({ title: (block.title || '').trim(), blocks: this.blocks[index] || [] }));
      const reserved = new Set(['blockList', 'shopId', 'shopName', 'cover', 'logo', 'typee', 'attachments', 'product', 'createName', 'classify', 'scType', 'undefined']);
      const original = C.safeParse(md.blockList, []);
      if (Array.isArray(original)) original.forEach((block) => {
        if (block && block.title && !reserved.has(block.title)) delete md[block.title];
      });
      for (const block of blockList) {
        if (!block.title) continue;
        if (reserved.has(block.title) || block.title in md) throw new Error('内容块名称重复或与系统字段冲突，请改名');
        md[block.title] = JSON.stringify(toMedia(block.blocks));
      }
      md.blockList = JSON.stringify(blockList);
      md.logo = logo || '';
      if (!this.data.id) md.typee = this.typeCode;
    } else {
      md.product = JSON.stringify(this.goods || null);
    }
    base.metadata = md;
    return base;
  },

  async onSubmit(e) {
    if (this.data.submitting) return;
    const preview = e && e.currentTarget && e.currentTarget.dataset.preview;
    const { form, title, id } = this.data;
    if (!title.trim()) { toast(form === 'block' ? '请输入素材名称' : '请输入文案标题'); return; }
    this.setData({ submitting: true });
    try {
      const payload = this.buildPayload();
      const res = id ? await svc.updateContent({ ...payload, id }) : await svc.createContent(payload);
      wx.showToast({ title: id ? '保存成功' : '创建成功' });
      const saved = (res && res.data) || payload;
      setTimeout(() => {
        if (preview) {
          const ch = this.getOpenerEventChannel && this.getOpenerEventChannel();
          if (ch && ch.emit) ch.emit('saved', saved);
          wx.redirectTo({ url: `${H.ROUTES.materialDetail}?id=${saved.id || id}&view=${C.routeForContent(saved).view}` });
          return;
        }
        emitBack(this, saved, 'saved');
      }, 800);
    } catch (err) {
      this.setData({ submitting: false });
      if (err && err.message && err.message.startsWith('内容块名称')) toast(err.message);
    }
  },
  onCancel() { wx.navigateBack(); },
});
