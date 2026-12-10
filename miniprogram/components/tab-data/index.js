/**
 * 数据 Tab（原 src/pages/data/index → taro-base pages/data/index）
 * 看板：飞冰平台（平台企业管理员）/ 企业 / 战区 / 个人 / 门店，按职位可见与默认落点
 * 看板头：与胶囊同一行（灰底 #f7f7f7），看板名 ⇄、二级选择（战区 / 门店）⇄；下方补企业名与「数据截至 昨日」；职位未到显示骨架
 * 互联数据看板接口确定前隐藏（B1）；访问过的看板保留，不重复请求
 * 宿主转发：show / refresh / loadMore
 */
const data = require('../../services/data');
const { getMe } = require('./me');
const { getSellerInfo } = require('../../utils/seller');

const NAMES = { platform: '飞冰平台数据', corp: '企业数据', area: '战区数据', owner: '个人数据', shop: '门店数据' };

Component({
  data: {
    ready: false, boards: [], board: '', seen: {}, NAMES,
    sellerId: '', sellerName: '',
    areas: [], areaIndex: 0, area: null, shops: [], shopIndex: 0,
    areasLoaded: false, shopsLoaded: false,
    showBoards: false, showSecond: false,
  },
  lifetimes: { attached() { this.init(); } },
  methods: {
    async init() {
      try {
        const [me, seller] = await Promise.all([getMe(), getSellerInfo().catch(() => null)]);
        const sid = me.sellerId || (seller && seller.id) || '';
        let boards;
        if (me.position === 'ADMIN') boards = (data.inList('platform', sid) ? ['platform'] : []).concat(['corp', 'area', 'owner', 'shop']);
        else if (me.position === 'AREA_MANAGER') boards = ['area', 'owner'];
        else boards = ['owner', 'shop'];
        const def = me.position === 'ADMIN' ? 'corp' : (me.position === 'AREA_MANAGER' ? 'area' : 'owner');
        this.me = me;
        this.setData({ ready: true, boards, board: def, [`seen.${def}`]: true, sellerId: sid, sellerName: (seller && seller.name) || me.sellerName || '' });
        if (boards.includes('area')) this.loadAreas();
        if (boards.includes('shop')) this.loadShops();
      } catch (e) {
        this.setData({ ready: true, boards: ['owner'], board: 'owner', 'seen.owner': true, areasLoaded: true, shopsLoaded: true });
      }
    },
    async loadAreas() {
      const tags = await data.myAreaTags(this.me.openId).catch(() => []);
      const areas = tags.map((t) => ({ id: t.id, name: t.name, grade: (t.metadata && t.metadata.grade) || 1 }));
      this.setData({ areas, areaIndex: 0, area: areas[0] || null, areasLoaded: true });
    },
    async loadShops() {
      const shops = await data.myShops(this.me.openId).catch(() => []);
      this.setData({ shops: shops.map((s) => ({ id: s.id, name: s.name || '未命名门店' })), shopIndex: 0, shopsLoaded: true });
    },
    onBoards() { if (this.data.boards.length > 1) this.setData({ showBoards: true }); },
    onBoardsClose() { this.setData({ showBoards: false }); },
    onBoard(e) {
      const b = e.currentTarget.dataset.b;
      this.setData({ board: b, [`seen.${b}`]: true, showBoards: false });
      wx.pageScrollTo({ scrollTop: 0, duration: 0 });
    },
    onSecond() {
      const n = this.data.board === 'area' ? this.data.areas.length : this.data.shops.length;
      if (n > 1) this.setData({ showSecond: true });
    },
    onSecondClose() { this.setData({ showSecond: false }); },
    onPickSecond(e) {
      const i = e.currentTarget.dataset.i;
      if (this.data.board === 'area') this.setData({ areaIndex: i, area: this.data.areas[i], showSecond: false });
      else this.setData({ shopIndex: i, showSecond: false });
    },
    gotoOwner() { this.onBoard({ currentTarget: { dataset: { b: 'owner' } } }); },
    cur() { return this.selectComponent(`#b-${this.data.board}`); },
    show() {},
    refresh() {
      if (!this.data.ready) return this.init();
      const c = this.cur();
      return c && c.refresh ? c.refresh() : null;
    },
    loadMore() { const c = this.cur(); return c && c.loadMore ? c.loadMore() : null; },
  },
});
