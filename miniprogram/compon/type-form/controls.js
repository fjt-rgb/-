/** 类型图标与控件库（原 src/compon/add/template-tool/let.ts；控件只开放文本、图片） */
const QW = 'https://dldir1.qq.com/foxmail/icon/oa/';
const ICONS = ['10040_1', '10040_2', '10040_100000001', '10040_100000003', '10040_100000004', '10040_100000002', '10040_100000005',
  '10040_100000006', '10040_100000008', '10040_100000009', '10040_100000011', '10040_100000012', '10040_1000101', '10040_02', '10040_03',
  '10040_05', '10040_06', '10040_07', '10040_08', '10040_09', '10040_11', '10040_12', '10040_13', '10040_14', '10040_15', '10040_17',
  '10040_18', '10040_19', '10040_20', '10040_21', '10040_23', '10040_24', '10040_25', '10040_1000104', '10040_29', '10040_27', '10040_28']
  .map((n) => `${QW}${n}_in.svg`);

const WW = 'https://wwcdn.weixin.qq.com/node/wwmng/wwmng/style/images/icons/';
const c = (type, name, icon, desc, disabled = true, extra = {}) => ({ type, name, icon, placeholder: '', required: true, desc, attribute: name, disabled, ...extra });
const CONTROLS = [
  c('text', '文本', `${WW}ApprovalText$0ce7542a.svg`, '待填写者输入', false),
  c('image', '图片', 'https://fbbc.cdn.bcebos.com/20240614/6ce7f1dc049a4009b3abba38d924a011.png?x-oss-process=image/resize,l_144', '待填写者上传', false),
  c('multiline', '多行文本', `${WW}ApprovalTextarea$340d81a2.svg`, '待填写者输入'),
  c('number', '数字', `${WW}ApprovalNumber$d25c450e.svg`, '待填写者输入'),
  c('digit', '金额', `${WW}ApprovalPirce$ba23fcce.svg`, '待填写者输入'),
  c('formula', '公式', `${WW}ApprovalFormula$db0a73a7.svg`, '待填写者输入'),
  c('date', '日期', `${WW}ApprovalDate$97344c6e.svg`, '待填写者选择'),
  c('dateTime', '日期+时间', `${WW}ApprovalDatehour$c30c9a34.svg`, '待填写者选择'),
  c('duration', '时长', `${WW}approvalduration$0f7bc3a6.svg`, '待填写者选择'),
  c('radio', '单选', `${WW}ApprovalSelect$f4eca9a7.svg`, '待填写者选择'),
  c('checkbox', '多选', `${WW}ApprovalCheckbox$aaab668c.svg`, '待填写者选择'),
  c('staff', '成员', `${WW}ApprovalPerson$501e6a33.svg`, '待填写者选择'),
  c('department', '部门', `${WW}ApprovalDepartment$545925a8.svg`, '待填写者选择', true, { way: 1 }),
  c('position', '位置', `${WW}ApprovalLocation$c78f0ffa.svg`, '待填写者选择'),
  c('annex', '附件', `${WW}ApprovalFile$9d80ab2b.svg`, ''),
  c('application_form', '关联申请单', `${WW}ApprovalRelated$21a1d664.svg`, ''),
  c('detail', '明细', `${WW}ApprovalList$487801fb.svg`, ''),
  c('caption', '说明文字', `${WW}ApprovalDesc$63f1cde8.svg`, '待填写者选择'),
  c('phone', '手机号', 'https://wwcdn.weixin.qq.com/node/wework/images/approvalPhone.094f3a2924.svg', '待填写者输入'),
  c('receiving_account', '收款账户', 'https://wwcdn.weixin.qq.com/node/wework/images/account_bank_9b37e70b.svg', '待填写者选择'),
];

/** 新建类型的默认值（原 template-tool 初始 formData） */
function newForm(type) {
  const first = { ...CONTROLS[0] };
  delete first.disabled;
  return {
    type,
    catalogs: [{ id: 'default', name: '未分类', metadata: {} }],
    bodyFormat: 'TEXT',
    status: 'PUBLISHED',
    title: '',
    body: { logo: `${QW}10040_100000005_in.svg`, control_list: [{ ...first, name: '' }] },
    metadata: {},
  };
}

module.exports = { ICONS, CONTROLS, newForm };
