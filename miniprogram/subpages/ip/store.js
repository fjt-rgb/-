/**
 * 门店号分包单例 store（替代 redux IpDesign）：设计器 {currentPage, friendConfig, strangerConfig}
 * 模板编辑页 init / 读；设计器页改；页面 onLoad subscribe、onUnload 退订
 */
const blank = () => ({ hotAreas: [], backgroundImage: '', backgroundImageWidth: '', backgroundImageHeight: '', backgroundColor: '' });
let state = { currentPage: 'strangerConfig', friendConfig: blank(), strangerConfig: blank() };
const subs = new Set();
const emit = () => subs.forEach((fn) => { try { fn(state); } catch (e) { /* 订阅方自理 */ } });

module.exports = {
  get: () => state,
  /** 用模板 YipDesignConfig 初始化；无则清空 */
  init(cfg) {
    const c = cfg || {};
    state = {
      currentPage: 'strangerConfig',
      friendConfig: { ...blank(), ...(c.friendConfig || {}) },
      strangerConfig: { ...blank(), ...(c.strangerConfig || {}) },
    };
    state.friendConfig.hotAreas = (state.friendConfig.hotAreas || []).slice();
    state.strangerConfig.hotAreas = (state.strangerConfig.hotAreas || []).slice();
    emit();
  },
  setPage(page) { state = { ...state, currentPage: page }; emit(); },
  /** 合并某页配置 */
  patch(page, data) { state = { ...state, [page]: { ...state[page], ...data } }; emit(); },
  subscribe(fn) { subs.add(fn); return () => subs.delete(fn); },
  clear() { this.init(null); },
};
