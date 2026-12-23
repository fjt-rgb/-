/**
 * 门店号 / 设备「分组、加入分组、行选择」的数据源配置（docs/design/50-tab-manage/3-offline/09-ip/ip-architecture.md 第一节）
 * kind=place 门店号（sc places + catalogs TABLE）· device 设备（cc device + catalogs EQUIPMENT_GROU_MANAGE）
 * 组件只认归一化卡片：{id, image, round, title, badge{text,color}, lines[], userLabel, openid, date}
 */
const ip = require('../../services/ip');
const equip = require('../../services/equip');
const { formatDate } = require('../../utils/util');

const DEFAULT_COVER = 'https://web-scrm-test.feibing.tech/xcx-static/images/default_banner.jpeg';
const GROUP_ICON = 'https://feibingassets.cdn.bcebos.com/images/connect/%E5%86%85%E5%AE%B9%E5%88%86%E7%BB%84.png';

const json = (s, d) => { if (s && typeof s === 'object') return s; try { return JSON.parse(s) || d; } catch (e) { return d; } };

/** 设备固定类型（原 constants/typeList.ts EQUIPMENT_OPTIONS 及创建页 fixedTypeList） */
const FIXED_DEVICE_TYPES = [
  { id: 'EQUIPMENT_TEA_MAKER', title: '茶饮机', icon: 'https://fbbc.cdn.bcebos.com/20250616/37bffc7766094a948e00884e16e00715.png' },
  { id: 'EQUIPMENT_ICE_MAKER', title: '制冰机', icon: 'https://fbbc.cdn.bcebos.com/20250616/eed6aaacd6e14509bb01f5c0a3cdbcd6.png' },
  { id: 'EQUIPMENT_COFFEE_MACHINE', title: '咖啡机', icon: 'https://fbbc.cdn.bcebos.com/20250616/cd848ec55b9e415f82760070ccdc0982.png' },
  { id: 'EQUIPMENT_POS_MACHINE', title: 'POS机' },
  { id: 'EQUIPMENT_RECEIPT_PRINTER', title: '小票机' },
  { id: 'EQUIPMENT_TV', title: '电视机' },
  { id: 'EQUIPMENT_KT_BOARD', title: 'KT板' },
];

const KINDS = {
  place: {
    label: '门店号',
    catalogType: 'TABLE',
    rootTitle: '门店号分组',
    groupUrl: '/subpages/ip/catalog-list/index?kind=place',
    pickerUrl: '/subpages/ip/member-picker/index?kind=place',
    detailUrl: (it) => `/subpages/ip/ip-detail/index?id=${it.id}&code=${it.type === 'CHANNEL' ? 'qrCode' : 'preQrCode'}`,
    catalogs: () => ip.catalogs.all('TABLE'),
    // 同原版：组内列表按 catalogId 取全部类型；选择页（无 catalogId）只列门店号 DESK,SINGLE
    members: ({ catalogId, keyword, pageNum, pageSize }) => ip.places.list({
      ...(catalogId ? { catalogId } : { types: ip.PLACE_TYPES.preQrCode }), keyword, pageNum, pageSize,
    }, { silent: true }),
    inGroup: (it, catalogId) => !!(it.catalog && it.catalog.id === catalogId),
    join: (it, c) => ip.places.update({ ...it, catalog: { id: c.id, name: c.name } }, { silent: true }),
    leave: (it) => ip.places.update({ ...it, catalog: { id: 'default', name: '默认分组' } }, { silent: true }),
    card: (it) => {
      const m = it.metadata || {};
      return {
        id: it.id,
        image: m.preQrCode || '',
        round: true,
        title: `${it.name || ''}（${m.contact_id || ''}）`,
        badge: it.status === 'IDLE' ? { text: '正常', color: '#52c41a' } : { text: '关闭', color: '#999' },
        lines: [`门店：${(it.shop && it.shop.name) || '未绑定门店'}`, `code：${m.contact_id || ''}`],
        userLabel: '客服：',
        openid: m.staffWxUserid || '',
        date: formatDate(it.createdTime),
      };
    },
  },
  device: {
    label: '设备',
    catalogType: equip.GROUP_TYPE,
    rootTitle: '设备分组',
    groupUrl: '/subpages/equipment/catalog-list/index?kind=device',
    pickerUrl: '/subpages/equipment/member-picker/index?kind=device',
    detailUrl: (it) => `/subpages/equipment/equipment-info/index?id=${it.id}`,
    catalogs: () => equip.catalogs.all(),
    members: ({ catalogId, keyword, pageNum, pageSize }) => equip.devices.list({ catalogId, name: keyword || '', pageNum, pageSize }, { silent: true }),
    inGroup: (it, catalogId) => !!((it.catalogs || []).find((c) => c && c.id === catalogId)),
    join: (it, c) => equip.devices.update({ ...it, catalogs: [{ id: c.id, name: c.name }] }, { silent: true }),
    leave: (it) => equip.devices.update({ ...it, catalogs: [{ name: '默认分组', id: 'default' }] }, { silent: true }),
    card: (it) => {
      const m = it.metadata || {};
      const type = json(m.type, {});
      const shop = json(m.shopInfoTemplate, {});
      const bad = it.status === 'abnormity';
      return {
        id: it.id,
        image: m.cover || DEFAULT_COVER,
        round: false,
        title: it.name || '',
        tag: type.name || type.title || '',
        badge: bad ? { text: '异常', color: '#ff4d4f' } : { text: '正常', color: '#69c26c' },
        lines: [`门店：${shop.name || '-'}`],
        userLabel: '管理员：',
        openid: (it.creator && it.creator.name) || '',
        date: formatDate(it.createdTime),
      };
    },
  },
};

/** 行选择数据源（pick-list）：返回 [{id, name, icon?}] */
const PICKS = {
  pushApp: {
    title: '小程序卡片推送',
    rows: async () => [{ id: 0, name: '推送链接' }, { id: 1, name: '推送小程序' }, { id: 2, name: '不推送' }],
  },
  placeGroup: {
    title: '选择分组',
    rows: async () => {
      const { data } = await ip.catalogs.all('TABLE');
      return (data || []).map((c) => ({ id: c.id, name: c.name, icon: GROUP_ICON })).concat([{ id: 'default', name: '不选择', clear: true }]);
    },
  },
  templateGroup: {
    title: '模板分组',
    rows: async () => {
      const { data } = await ip.catalogs.all('SHOP_PAGE');
      return (data || []).map((c) => ({ id: c.id, name: c.name, icon: GROUP_ICON })).concat([{ id: '', name: '不选择分组', clear: true }]); // 原版末行「不选择分组」回传空串（老版缺陷）→ clear，由模板编辑页落到默认分组「其他」
    },
  },
  deviceType: {
    title: '选择设备类型',
    // 类型必填，不提供清空项
    rows: async () => {
      const { data } = await equip.allTypes();
      const custom = (data || []).map((c) => ({ id: c.id, name: c.title, icon: json(c.body, {}).logo || '', raw: c }));
      return FIXED_DEVICE_TYPES.map((t) => ({ id: t.id, name: t.title, icon: t.icon || '', raw: t })).concat(custom);
    },
  },
  deviceGroup: {
    title: '选择设备分组',
    rows: async () => {
      const { data } = await equip.catalogs.all();
      return (data || []).map((c) => ({ id: c.id, name: c.name, icon: GROUP_ICON })).concat([{ id: 'default', name: '不选择分组', clear: true }]);
    },
  },
};

module.exports = { KINDS, PICKS, GROUP_ICON, FIXED_DEVICE_TYPES, DEFAULT_COVER, json };
