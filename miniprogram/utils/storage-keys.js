/** 存储键常量（见 docs/design/00-app/app-architecture.md 第五节） */
module.exports = {
  QW_TOKEN: 'qw-accessToken',
  WX_TOKEN: 'wx-accessToken',
  ACCOUNT: 'account',
  USER: 'user',
  SELLER_INFO: 'sellerInfo',
  APPLET_CUSTOM: 'appletCustom',
  ENVIRONMENT: 'environment',
  GROUP_ENTER_INFO: 'groupEnterInfo',
  MANAGER_VERSION: 'manager-version',
  CURRENT_SHOP: 'currentShopInfo',
  LAST_SHOP: 'lastShop',
  FIRST_INIT: 'firstInitApp',
  /** 启动时清除，不跨会话复用 */
  CLEAR_ON_LAUNCH: ['wx-accessToken', 'qw-accessToken', 'groupEnterInfo', 'appletCustom', 'environment'],
};
