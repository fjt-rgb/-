/**
 * 管理 Tab（原 pages/tool，新版宫格）
 * 分组与入口只按职位（root）过滤（原新版宫格不读职位配置）。
 */
const MENU = require('./menu');
const { getStaffPosition } = require('../../utils/seller');
const { go } = require('../../utils/nav');

Component({
  data: { groups: [], loading: true },
  lifetimes: {
    attached() { this.refresh(); },
  },
  methods: {
    async refresh() {
      const position = await getStaffPosition().catch(() => '');
      const ok = (it) => !it.root || it.root.includes(position);
      const groups = MENU.filter(ok).map((g) => ({ ...g, children: g.children.filter(ok) })).filter((g) => g.children.length);
      this.setData({ groups, loading: false });
    },
    onItem(e) {
      const { url } = e.currentTarget.dataset;
      go(url);
    },
  },
});
