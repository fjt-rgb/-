const MARKET_URL = '/pages/subpackage/market/market-list/index';
const ME_URL = '/pages/me/index';

const PUBLIC_TABS = [
  {
    key: 'market', title: '首页',
    icon: 'https://fbbc.cdn.bcebos.com/20240321/c9fe6ff5a0ce466e9c9a3bf08dafa487.png',
    selectedIcon: 'https://fbbc.cdn.bcebos.com/20240321/7fb8d34ced8f4f1794c8fc041af9ce0e.png',
  },
  {
    key: 'me', title: '我的',
    icon: 'https://fbbc.cdn.bcebos.com/20240320/81b21a95687d40a29c2fce1872e967a3.png',
    selectedIcon: 'https://fbbc.cdn.bcebos.com/20240320/5ee8145119994fe5b159597dd46a1f0c.png',
  },
];

module.exports = { MARKET_URL, ME_URL, PUBLIC_TABS };
