/**
 * 配置标签使用规则（原 tag-rule）：contents type=CONTENTS_TYPE_TAG_RULE，body 为 JSON 串 {isClues, clue_type, tagList}
 * 按线索类型保留未保存的标签选择；提交失败留页。
 * 选标签用公共 tag-picker（mode=flat），按线索类型带 searchParams。
 */
const tag = require('../../../../services/tag');
const { guardAdmin } = require('../../../../services/ent');
const { openPage } = require('../../../../utils/nav');
const { toast } = require('../../../../utils/util');

const CLUE_TYPES = [
  { label: '企微标签', value: 'CLUE_TYPE_QY_TAG', searchParams: { status: 'ON', source: 'third' } },
  { label: '团餐', value: 'GROUPMEAL_CLUE', searchParams: { categoryCode: 'GROUPMEAL_CLUE' } },
  { label: '招商加盟', value: 'CUSTOME_CLUE', searchParams: { categoryCode: 'CUSTOME_CLUE' } },
];

Page({
  data: {
    state: 'loading', clueLabels: CLUE_TYPES.map((c) => c.label), clueIndex: 0,
    isClues: true, tagList: [], ruleId: '', saving: false,
  },
  async onLoad() {
    if (!(await guardAdmin())) return;
    this.load();
  },
  async load() {
    this.setData({ state: 'loading' });
    try {
      const rule = await tag.getRule();
      let body = {};
      if (rule) {
        try { body = typeof rule.body === 'string' ? JSON.parse(rule.body || '{}') : (rule.body || {}); } catch (e) { body = {}; }
      }
      this.rule = rule;
      const idx = CLUE_TYPES.findIndex((c) => c.value === body.clue_type);
      this.tagsByClue = {};
      this.setData({
        state: 'ready',
        ruleId: (rule && rule.id) || '',
        isClues: body.isClues !== false,
        clueIndex: idx < 0 ? 0 : idx,
        tagList: body.tagList || [],
      });
    } catch (e) {
      this.setData({ state: 'error' });
    }
  },
  onClue(e) {
    const clueIndex = Number(e.detail.value);
    if (clueIndex === this.data.clueIndex) return;
    if (!CLUE_TYPES[clueIndex]) return;
    this.tagsByClue[this.data.clueIndex] = this.data.tagList;
    this.setData({ clueIndex, tagList: this.tagsByClue[clueIndex] || [] });
  },
  async onPickTags() {
    const clueIndex = this.data.clueIndex;
    const clue = CLUE_TYPES[clueIndex];
    const qs = clue.searchParams.categoryCode ? `&categoryCode=${clue.searchParams.categoryCode}` : '&source=third';
    try {
      const picked = await openPage(`/compon/tag-picker/index?mode=flat&title=${encodeURIComponent('选择标签')}${qs}`, {
        selected: this.data.tagList, searchParams: clue.searchParams,
      });
      if (picked && clueIndex === this.data.clueIndex) this.setData({ tagList: picked.list || [] });
    } catch (e) { /* 页面打不开时不处理 */ }
  },
  onCancel() { wx.navigateBack(); },
  async onSubmit() {
    if (this.data.saving) return;
    if (!this.data.tagList.length) { toast('请选择标签'); return; }
    const clue = CLUE_TYPES[this.data.clueIndex];
    const base = this.rule || {
      type: tag.RULE_TYPE,
      catalogs: [{ id: 'default', name: '未分类', metadata: {} }],
      bodyFormat: 'TEXT',
      status: 'PUBLISHED',
    };
    const data = {
      ...base,
      body: JSON.stringify({ isClues: this.data.isClues, clue_type: clue.value, tagList: this.data.tagList }),
    };
    this.setData({ saving: true });
    try {
      await tag.saveRule(data);
      wx.showToast({ title: '保存成功', icon: 'success' });
      setTimeout(() => wx.navigateBack(), 800);
    } catch (error) {
      this.setData({ saving: false });
    }
  },
});
