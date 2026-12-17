/**
 * 商家详情（原 subpages/stream/stream-seller-detail，分区：商家 / 设置）
 * 管理员（企微单选）、商机阶段 n/3、商家标签（metadata.tags）、门店、关联对象子 Tab。
 * 重构：关联项只读（原跳未注册页面）；跟进记录隐藏（B1）；门店无权查看改为行内说明；二维码无码提示保留。
 * 外壳用公共 info-shell（theme=brand 青色头 + 底部图片页签，商家图标按原 tabList）；头卡码图标用 info-shell qr-custom，点按走本页 onQr。
 */
const svc = require('../../../services/stream');
const { pickStaffs, parse, isAdmin } = require('../utils');
const { toast, formatDate } = require('../../../utils/util');
const { openPage } = require('../../../utils/nav');
const { getSellerId } = require('../../../utils/seller');

const A = 'https://feibingassets.cdn.bcebos.com';
const GENDER = { MALE: '男', FEMALE: '女', UNKNOWN: '未知' };
const STAGE_LABEL = { INTERNDED_MERCHANTS: '意向商户', FORMAL_SIGNING: '正式签约', OPENED_STORE: '已开店' };
const TAG_CODE = 'MERCHANT_TAG';

Page({
  data: {
    denied: false,
    id: '', state: 'loading', section: 0, info: {}, owner: '', corpid: '', stages: svc.STAGES, stageIdx: -1,
    tags: [], basic: [], subTabs: ['基础信息', '关联商机', '关联客户', '关联线索', '关联上下游'], subIdx: 0, related: [[], [], [], [], []], relatedLoaded: false,
    sections: [
      { title: '商家', icon: 'https://fbbc.cdn.bcebos.com/20240321/c9fe6ff5a0ce466e9c9a3bf08dafa487.png', selectedIcon: 'https://fbbc.cdn.bcebos.com/20240321/7fb8d34ced8f4f1794c8fc041af9ce0e.png' },
      { title: '设置', icon: 'https://fbbc.cdn.bcebos.com/20240219/05668abea31142059e3b0d86fcb4960e.png', selectedIcon: 'https://fbbc.cdn.bcebos.com/20240219/3dbf55597cb4425cb7b0f609cfe6008b.png' },
    ],
    defaultLogo: 'https://feibingassets.oss-cn-beijing.aliyuncs.com/iconfont/%E4%B8%89%E4%BA%BA.svg',
    
    empties: ['', '暂无关联商机', '暂无关联客户', '暂无关联线索', '暂无关联上下游'],
  },

  async onLoad(q) {
    this.setData({ id: q.id });
    if (!(await isAdmin())) { this.setData({ denied: true }); return; }
    this.load();
    this.loadRelated();
  },
  onPullDownRefresh() { if (this.data.denied) { wx.stopPullDownRefresh(); return; } Promise.all([this.load(), this.loadRelated()]).finally(() => wx.stopPullDownRefresh()); },

  async load() {
    const request = this.detailRequest = {};
    try {
      const res = await svc.getSeller(this.data.id);
      if (request !== this.detailRequest) return;
      const s = res.data || {};
      const md = s.metadata || {};
      const owner = parse(md.owner, null);
      const ownerObj = Array.isArray(owner) ? owner[0] : owner;
      let m = {};
      if (md.members_id) m = ((await svc.getMember(md.members_id).catch(() => null)) || {}).data || {};
      const mmd = m.metadata || {};
      const corpid = (await getSellerId().catch(() => '')) || s.sellerId || '';
      if (request !== this.detailRequest) return;
      this.raw = s;
      this.setData({
        state: 'ready',
        info: { name: s.name || '', logo: s.logo || md.logo || '', date: s.createdTime ? formatDate(s.createdTime, 'YYYY-MM-DD') : '-', qrcode: md.qrcode || md.qrCode || '' },
        // 原版 owner 存企微选人后的员工记录，展示取 .name 作 openid；新写入带 login=userid（同 streamView 的 login || name）
        owner: (ownerObj && (ownerObj.login || ownerObj.name || ownerObj.id)) || '',
        corpid,
        stageIdx: svc.STAGES.findIndex((x) => x.value === md.stage),
        tags: (parse(md.tags, []) || []).map((t) => t.name).filter(Boolean),
        basic: [
          ['商户名称', m.realName], ['手机号', '-'], ['邮箱', m.email], ['性别', GENDER[m.gender]], ['生日', m.birthday],
          ['年龄', mmd.age], ['微博', '-'], ['抖音昵称', '-'], ['头条昵称', '-'], ['所在城市', mmd.city], ['详细地址', mmd.address],
        ].map(([k, v]) => ({ k, v: v || '-' })),
      });
    } catch (e) {
      if (request === this.detailRequest && this.data.state === 'loading') this.setData({ state: 'error' });
    }
  },

  async loadRelated() {
    const id = this.data.id;
    const [op, mem, cl, sp] = await Promise.all([
      svc.listOpportunityOf(id).catch(() => ({ data: [] })),
      svc.listMembersOf(id).catch(() => ({ data: [] })),
      svc.listCluesOf(id).catch(() => ({ data: [] })),
      svc.listSpacesOf(id).catch(() => ({ data: [] })),
    ]);
    const t = (v) => (v ? formatDate(v, 'YYYY-MM-DD') : '-');
    this.setData({
      relatedLoaded: true,
      related: [
        [],
        (op.data || []).map((x) => ({ id: x.id, title: x.name || '-', a: STAGE_LABEL[x.stage] || x.stage || '-', b: x.money ? `商机金额：${x.money}元` : '商机金额：-', time: t(x.createdTime) })),
        (mem.data || []).map((x) => ({ id: x.id, title: x.realName || x.nickName || '-', a: STAGE_LABEL[(x.metadata || {}).stage] || '', b: '', time: t(x.createdTime) })),
        (cl.data || []).map((x) => ({ id: x.id, title: x.realName || x.name || '-', a: STAGE_LABEL[x.stage] || x.stage || '', b: '', time: t(x.createdTime) })),
        (sp.data || []).map((x) => ({ id: x.id, title: x.name || '-', a: x.brief || '', b: '', time: t(x.createdTime) })),
      ],
    });
  },

  put(patchMd, msg) {
    const save = async () => {
      const next = { ...this.raw, id: this.data.id, metadata: { ...(this.raw.metadata || {}), ...patchMd } };
      await svc.updateSeller(next);
      this.detailRequest = null;
      this.raw = next;
      toast(msg || '操作成功', 'success');
      this.load();
    };
    this.pendingSave = (this.pendingSave || Promise.resolve()).then(save).catch(() => {});
    return this.pendingSave;
  },

  onSection(e) { this.setData({ section: e.detail.index }); wx.pageScrollTo({ scrollTop: 0, duration: 0 }); },
  onSub(e) { this.setData({ subIdx: Number(e.currentTarget.dataset.i) }); },
  onQr() {
    if (!this.data.info.qrcode) { toast('暂未查询到商户二维码'); return; }
    wx.previewImage({ urls: [this.data.info.qrcode] });
  },
  async onOwner() {
    try {
      const picked = await pickStaffs(this.data.owner ? [this.data.owner] : [], 'single');
      if (!picked.length) return;
      const u = picked[picked.length - 1]; // 单选：取最后一位
      this.put({ owner: JSON.stringify({ id: u.id, login: u.id, name: u.name }) }, '切换成功');
    } catch (e) { /* 取消 */ }
  },
  onStage(e) {
    const s = svc.STAGES[Number(e.detail.value)];
    if (s) this.put({ stage: s.value }, '修改成功');
  },
  onTags() {
    const old = parse((this.raw.metadata || {}).tags, []) || [];
    openPage(`/compon/tag-picker/index?mode=flat&categoryCode=${TAG_CODE}&title=选择商家标签`, { selected: old, searchParams: { categoryCode: TAG_CODE } })
      .then((p) => {
        const tags = ((p && p.list) || []).map((t) => ({ id: t.id, name: t.name, metadata: { code: TAG_CODE } }));
        this.put({ tags: JSON.stringify(tags) });
      }).catch(() => {});
  },
  onRetry() { this.setData({ state: 'loading' }); this.load(); },
});
