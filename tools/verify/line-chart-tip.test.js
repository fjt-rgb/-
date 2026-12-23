const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const code = fs.readFileSync(path.resolve(__dirname, '../../miniprogram/components/line-chart/index.js'), 'utf8');
let definition;
new Function('Component', 'wx', 'setTimeout', code)((value) => { definition = value; }, {}, () => {});

/** 组装一个可用的组件实例：矩形由 rect 决定，setData 合并到 data */
function mount({ x = [], series = [], rect = { left: 0, top: 0, right: 300, bottom: 200, width: 300, height: 200 } } = {}) {
  const instance = {
    data: { x, series, isEmpty: false, tip: null, height: 400 },
    setData(patch, cb) { Object.assign(this.data, patch); if (cb) cb(); },
    createSelectorQuery() {
      return {
        select() { return this; },
        boundingClientRect(cb) { this.cb = cb; return this; },
        exec() { if (this.cb) this.cb(rect); },
      };
    },
  };
  Object.keys(definition.methods).forEach((name) => { instance[name] = definition.methods[name]; });
  return instance;
}

const tap = (x, y) => ({ changedTouches: [{ clientX: x, clientY: y }] });

test('点击图表取最近数据点并显示数值', () => {
  const chart = mount({ x: ['12-01', '12-02', '12-03'], series: [{ name: '新增门店', data: [1, 5, 2] }] });
  chart.onPlotTap(tap(150, 100));
  const tip = chart.data.tip;
  assert.ok(tip, '应显示数值浮层');
  assert.equal(tip.label, '12-02');
  assert.equal(tip.lines.length, 1);
  assert.equal(tip.lines[0].value, 5);
  assert.equal(tip.lines[0].name, '新增门店');
});

test('再次点击同一点收起浮层', () => {
  const chart = mount({ x: ['12-01', '12-02'], series: [{ name: '新增', data: [3, 7] }] });
  chart.onPlotTap(tap(150, 100));
  const index = chart.data.tip.index;
  chart.onPlotTap(tap(150, 100));
  assert.equal(chart.data.tip, null, '同一点再次点击应收起');
  assert.ok(index >= 0);
});

test('点击图例区域（绘图区外）不弹数值', () => {
  const chart = mount({ x: ['12-01', '12-02'], series: [{ name: '新增', data: [3, 7] }] });
  chart.onPlotTap(tap(150, 260));
  assert.equal(chart.data.tip, null);
});

test('无数据时不响应点击', () => {
  const chart = mount({ x: [], series: [] });
  chart.data.isEmpty = true;
  chart.onPlotTap(tap(150, 100));
  assert.equal(chart.data.tip, null);
});

test('多序列时同时显示各序列数值', () => {
  const chart = mount({ x: ['12-01', '12-02'], series: [{ name: '新增门店', data: [2, 4] }, { name: '门店总数', data: [10, 20] }] });
  chart.onPlotTap(tap(280, 100)); // 靠近第二个点（px≈288）
  const tip = chart.data.tip;
  assert.equal(tip.lines.length, 2);
  assert.deepEqual(tip.lines.map((line) => line.value).sort((a, b) => a - b), [4, 20]);
});
