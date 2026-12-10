/** 客户节点常量（源 customer-list/index.tsx 等） */
const { ADD_WAY } = require('../../../services/customer');

/** 管理版客户列表「添加渠道」宫格 */
const ADD_WAY_GRID = [
  { label: '未知来源', value: '0' }, { label: '扫描二维码', value: '1' }, { label: '搜索手机号', value: '2' },
  { label: '名片分享', value: '3' }, { label: '群聊', value: '4' }, { label: '手机通讯录', value: '5' },
  { label: '微信联系人', value: '6' }, { label: '微信添加申请', value: '7' }, { label: '安装应用添加', value: '8' },
  { label: '搜索邮箱', value: '9' }, { label: '内部成员共享', value: '201' }, { label: '负责人分配', value: '202' },
];
/** 渠道下拉（含「全部渠道」） */
const CHANNELS = [{ value: '', name: '全部渠道' }].concat(
  ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '202', '201'].map((v) => ({ value: v, name: ADD_WAY[v] })),
);
const LOGO = 'https://fbbc.cdn.bcebos.com/20240218/dc3200e8a26e484ab01ea890adc362f1.png';
/** 内置客户类型 */
const BUILTIN_TYPES = [
  { label: '团餐客户', value: 'MEMBER_TYPE_GROUPON', logo: LOGO },
  { label: '加盟商客户', value: 'MEMBER_TYPE_FRANCHISEE', logo: LOGO },
  { label: '星图达人', value: 'MEMBER_TYPE_CHANNEL', logo: LOGO },
];
const AVATAR_NONE = 'https://feibingassets.oss-cn-beijing.aliyuncs.com/icon/%E6%88%91%E7%9A%84%283%29.svg';
const ICON = {
  sort: 'https://feibingassets.oss-cn-beijing.aliyuncs.com/icon/%E6%8E%92%E5%BA%8F.svg',
  filter: 'https://feibingassets.oss-cn-beijing.aliyuncs.com/icon/%E7%AD%9B%E9%80%89.svg',
  multi: 'https://feibingassets.oss-cn-beijing.aliyuncs.com/icon/%E5%A4%9A%E9%80%89%E9%A1%B9.svg',
  lost: 'https://feibingassets.oss-cn-beijing.aliyuncs.com/icon/%E5%88%A0%E9%99%A4%E5%A5%BD%E5%8F%8B.svg',
  lostOn: 'https://feibingassets.oss-cn-beijing.aliyuncs.com/icon/%E5%88%A0%E9%99%A4%E5%A5%BD%E5%8F%8B%202.svg',
  checked: 'https://feibingassets.oss-cn-beijing.aliyuncs.com/icon/%E5%A4%9A%E9%80%89%E5%B7%B2%E9%80%89%E4%B8%AD.svg',
  unchecked: 'https://feibingassets.oss-cn-beijing.aliyuncs.com/icon/%E5%A4%9A%E9%80%89%E6%9C%AA%E9%80%89%E4%B8%AD.svg',
  wechat: 'https://feibingassets.oss-cn-beijing.aliyuncs.com/icon/wechat.png',
  qywechat: 'https://feibingassets.oss-cn-beijing.aliyuncs.com/icon/qy-wechat.png',
  qrcode: 'https://feibingassets.cdn.bcebos.com/icon/%E7%99%BD%E8%89%B2%E4%BA%8C%E7%BB%B4%E7%A0%81.png',
  upload: 'https://feibingassets.oss-cn-beijing.aliyuncs.com/icon/%E4%B8%8A%E4%BC%A0.svg',
  groupIcon: 'https://feibingassets.cdn.bcebos.com/images/connect/%E8%AE%A1%E5%88%92%E5%88%86%E7%BB%84.png',
  typeDefault: 'https://feibingassets.cdn.bcebos.com/iconfont/%E6%A0%87%E7%AD%BE.svg',
  admin: 'https://feibingassets.cdn.bcebos.com/icon/ADMIN.png',
  champion: 'https://feibingassets.oss-cn-beijing.aliyuncs.com/icon/champion.png',
};

module.exports = { ADD_WAY, ADD_WAY_GRID, CHANNELS, BUILTIN_TYPES, AVATAR_NONE, ICON };
