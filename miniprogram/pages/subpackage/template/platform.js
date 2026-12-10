/**
 * 平台模板常量（原 pages/subpackage/template/template-list 的 platformTemplateMap.templateList）
 * 重构：去掉重复分组（TEAM_TEMPLATE「管理团队」、STAFF_TEMPLATE 三组「权限模板」）；未列出的 type 显示空状态
 * typeList 在原页面已注释不展示，不迁移
 */
const IF = 'https://feibingassets.cdn.bcebos.com/iconfont/';
const IC = 'https://feibingassets.cdn.bcebos.com/icon/';
const H = `${IF}H.svg`;
const QR = `${IC}%E4%BA%8C%E7%BB%B4%E7%A0%81.svg`;
const t = (name, icon, extra = {}) => ({ name, icon, type: '', ...extra });

module.exports = {
  SHOP_TYPE_MANAGE: [
    { catalogName: 'DTC门店', children: [t('POI主门店', H), t('POS门店', `${IF}%E6%9F%A5%E7%9C%8B.svg`), t('小程序门店', `${IF}%E6%9F%A5%E7%9C%8B-2.svg`), t('采购门店', H), t('商城门店', H)] },
    { catalogName: '电商门店', children: [t('淘宝店铺', `${IF}%E6%9F%A5%E7%9C%8B%E4%B9%A6%E7%B1%8D.svg`), t('京东店铺', `${IF}%E4%BC%A0%E9%80%81.svg`), t('拼多多店铺', `${IF}%E5%BE%85%E5%8A%9E.svg`)] },
    { catalogName: 'O2O门店', children: [t('大众点评门店', `${IF}%E5%88%97%E8%A1%A8-2.svg`), t('抖音门店', `${IF}%E5%B7%A5%E5%85%B7.svg`), t('快手门店', `${IF}%E5%85%B3%E7%B3%BB.svg`), t('美团外卖门店', `${IF}%E5%88%86%E7%B1%BB.svg`), t('饿了么门店', `${IF}%E5%88%86%E8%BE%A8%E7%8E%87.svg`), t('小红书门店', H), t('高德门店', H)] },
  ],
  POI_TEMPLATE: [
    { catalogName: '主点位', children: [t('POI点位', H, { type: 'POI_MAIN' })] },
    { catalogName: 'DTC点位', children: [t('小程序点位', H, { type: 'POI_MINIPROGRAM' }), t('POS点位', `${IF}%E6%9F%A5%E7%9C%8B.svg`, { type: 'POI_POS' }), t('电商点位', `${IF}%E6%9F%A5%E7%9C%8B-2.svg`, { type: 'POI_ECOMMERCE' })] },
    { catalogName: 'O2O点位', children: [t('美团外卖点位', `${IF}%E6%9F%A5%E7%9C%8B%E4%B9%A6%E7%B1%8D.svg`, { type: 'POI_MEITUAN' }), t('小红书点位', `${IF}%E4%BC%A0%E9%80%81.svg`, { type: 'POI_REDBOOK' })] },
    { catalogName: '电商点位', children: [t('京东点位', `${IF}%E5%88%97%E8%A1%A8-2.svg`, { type: 'POI_JD' }), t('抖音点位', `${IF}%E5%B7%A5%E5%85%B7.svg`, { type: 'POI_DY' }), t('快手点位', `${IF}%E5%85%B3%E7%B3%BB.svg`, { type: 'POI_KS' }), t('淘宝点位', `${IF}%E5%88%86%E8%BE%A8%E7%8E%87.svg`, { type: 'POI_TAOBAO' })] },
  ],
  POB_TEMPLATE: [
    { catalogName: '全部类型', children: [t('商业体', H, { type: 'POB_MAIN' })] },
  ],
  IP_TEMPLATE: [
    { catalogName: '平台模板', children: [t('美团扫码点餐模板', `${IF}%E5%9B%9E%E8%BD%AC.svg`, { id: '64edc6d2e34421ef1754176b' }), t('企脉小程序点餐模板', `${IF}%E5%88%97%E8%A1%A8.svg`)] },
    { catalogName: '城市主题模板', children: [t('成都主题模板', `${IF}%E6%8C%87%E5%AE%9A%E7%9B%AE%E6%A0%87.svg`)] },
    { catalogName: '活动主题模板', children: [t('七夕节主题模板', `${IF}%E6%B7%BB%E5%8A%A0.svg`)] },
  ],
  TEAM_TEMPLATE: [
    { catalogName: '门店团队', children: [t('主门店', QR), t('POS门店', QR), t('小程序门店', QR)] },
    { catalogName: '管理团队', children: [t('京津冀战区', QR), t('陕甘战区', QR), t('珠港澳战区', QR)] },
  ],
  STAFF_TEMPLATE: [
    { catalogName: '权限模板', children: [t('管理员', H), t('督导', `${IF}%E6%9F%A5%E7%9C%8B.svg`), t('店长', `${IF}%E6%9F%A5%E7%9C%8B-2.svg`), t('服务员', `${IF}%E6%9F%A5%E7%9C%8B%E4%B9%A6%E7%B1%8D.svg`)] },
  ],
  // TASK_TEMPLATE / PLAN_TEMPLATE / TASK_PACKAGE / PRODUCT_TEMPLATE / EQUIPMENT_TEMPLATE 原 templateList 为空 → 空状态
};
