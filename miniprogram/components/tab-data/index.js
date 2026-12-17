/**
 * 数据 Tab（原 src/pages/data/index → taro-base pages/data/index）
 * 看板：飞冰平台（平台企业管理员）/ 企业 / 战区 / 个人 / 门店，按职位可见与默认落点
 * 看板头：与胶囊同一行（灰底 #f7f7f7），看板名 ⇄、二级选择（战区 / 门店）⇄；下方补企业名与「数据截至 昨日」；职位未到显示骨架
 * 互联数据看板接口确定前隐藏（B1）；访问过的看板保留，不重复请求
 * 宿主转发：show / refresh / loadMore
 */
const data = require('../../services/data');
const { getMe } = require('./me');

const NAMES = { platform: '飞冰平台数据', corp: '企业数据', area: '战区数据', owner: '个人数据', shop: '门店数据' };

Component({
  data: {
    ready: false, boards: [], board: '', seen: {}, NAMES,
    sellerId: '', sellerName: '',
    areas: [], areaIndex: 0, area: null, shops: [], shopIndex: 0,
    areasLoaded: false, shopsLoaded: false,
    areasError: false, shopsError: false,
    showBoards: false, showSecond: false,
  },
  lifetimes: {
    attached() { this.init(); },
    detached() { this.disposed = true; },
  },
  methods: {
    async init() {
      try {
        const me = await getMe();
        if (this.disposed) return;
        const sid = me.sellerId;
        let boards;
        if (me.position === 'ADMIN') boards = (data.inList('platform', sid) ? ['platform'] : []).concat(['corp', 'area', 'owner', 'shop']);
        else if (me.position === 'AREA_MANAGER') boards = ['area', 'owner'];
        else boards = ['owner', 'shop'];
        const def = me.position === 'ADMIN' ? 'corp' : (me.position === 'AREA_MANAGER' ? 'area' : 'owner');
        this.me = me;
        this.setData({ ready: true, boards, board: def, [`seen.${def}`]: true, sellerId: sid, sellerName: me.sellerName });
        this.loadBoardOptions(def);
        if (sid && !me.sellerName) this.loadSellerName(sid);
      } catch (e) {
        if (this.disposed) return;
        this.setData({ ready: true, boards: ['owner'], board: 'owner', 'seen.owner': true, areasLoaded: true, shopsLoaded: true });
      }
    },
    async loadSellerName(sid) {
      const seller = await data.getSeller(sid).catch(() => null);
      if (!this.disposed && this.data.sellerId === sid && seller && seller.name) this.setData({ sellerName: seller.name });
    },
    loadBoardOptions(board) {
      if (board === 'area') return this.loadAreas();
      if (board === 'shop') return this.loadShops();
    },
    async loadAreas() {
      if (!this.me || this.areasLoading || this.data.areasLoaded) return;
      this.areasLoading = true;
      this.setData({ areasError: false });
      try {
        const tags = await data.myAreaTags(this.me.openId);
        if (this.disposed) return;
        const areas = tags.map((t) => ({ id: t.id, name: t.name, grade: (t.metadata && t.metadata.grade) || 1 }));
        this.setData({ areas, areaIndex: 0, area: areas[0] || null, areasLoaded: true });
      } catch (error) {
        if (!this.disposed) this.setData({ areasError: true });
      } finally { this.areasLoading = false; }
    },
    async loadShops() {
      if (!this.me || this.shopsLoading || this.data.shopsLoaded) return;
      this.shopsLoading = true;
      this.setData({ shopsError: false });
      try {
        const shops = await data.myShops(this.me.openId);
        if (!this.disposed) this.setData({ shops: shops.map((s) => ({ id: s.id, name: s.name || '未命名门店' })), shopIndex: 0, shopsLoaded: true });
      } catch (error) {
        if (!this.disposed) this.setData({ shopsError: true });
      } finally { this.shopsLoading = false; }
    },
    onBoards() { if (this.data.boards.length > 1) this.setData({ showBoards: true }); },
    onBoardsClose() { this.setData({ showBoards: false }); },
    onBoard(e) {
      const b = e.currentTarget.dataset.b;
      if (!this.data.boards.includes(b)) return;
      this.setData({ board: b, [`seen.${b}`]: true, showBoards: false });
      this.loadBoardOptions(b);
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
      return c && c.refresh ? c.refresh() : this.loadBoardOptions(this.data.board);
    },
    loadMore() { const c = this.cur(); return c && c.loadMore ? c.loadMore() : null; },
  },
});
