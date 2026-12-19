import {test} from 'node:test';
import assert from 'node:assert/strict';
import {buildView,filterSource} from '../src/analysis.mjs';
import {summarize} from '../src/data.mjs';
import {metricHeadline} from '../src/metricHeadline.mjs';
import {metricEvidence} from '../src/metricEvidence.mjs';

const dataset = {
  title:'测试', metrics:[{key:'评分',unit:'分'}],
  dimensions:[{key:'日期',type:'date'}],
  sourceColumns:[{index:3,key:'评分',header:'评分（分）'}],
  rows:[['01-01',0],['01-02',100],['01-03',null],['02-01',80],['03-01',80],['04-01',null],['05-01',99]]
    .map(([date,value])=>({name:'相同名称', 日期:'2026-'+date,评分:value})),
};
function trace(kind, options = {}) {
  const view = {groupBy:'日期', granularity:'month', filters:[{field:'日期',op:'lte',value:'2026-04-30'}],
    aggregation:'average',...options};
  const filtered = filterSource(dataset,view);
  const analyzed = buildView(dataset,view);
  const stats = summarize(analyzed,'评分');
  const headline = metricHeadline(dataset,view,'评分',stats);
  return metricEvidence({dataset,filtered,view,stats,headline,metric:analyzed.metrics[0]},kind);
}

test('主指标按原始有效值加权，组均值按有效组数计算',()=>{
  const main = trace('headline'), mean = trace('mean');
  assert.equal(main.formula,'260 ÷ 4 = 65');
  assert.equal(main.column,'第 4 列 · 评分（分）');
  assert.equal(main.count,4);
  assert.equal(main.zeros,1);
  assert.equal(main.missing,2);
  assert.equal(mean.formula,'210 ÷ 3 = 70');
  assert.equal(mean.groups,3);
  assert.equal(mean.excluded,1);
  assert.equal(main.rows.length,6);
});
test('最高分组匹配日期粒度、并列组和筛选范围，保留原记录顺序',()=>{
  const max = trace('peak');
  assert.deepEqual(max.leaders,['2026-02','2026-03']);
  assert.deepEqual(max.rows,dataset.rows.slice(3,5));
  const sum = trace('peak',{aggregation:'sum'});
  assert.deepEqual(sum.rows,dataset.rows.slice(0,3));
  assert.equal(sum.value,100);
});
test('未分组时最高值用真实数字定位，不因名称相同混入其他行',()=>{
  const peak = trace('peak',{groupBy:'',granularity:'none'});
  assert.deepEqual(peak.rows,[dataset.rows[1]]);
});
test('分组计数纳入零记录组，保留条数单位',()=>{
  const mean = trace('mean',{aggregation:'count'});
  assert.equal(mean.formula,'4 ÷ 4 = 1');
  assert.equal(mean.unit,'条');
  assert.equal(trace('headline',{aggregation:'count'}).formula,'6 − 2 = 4');
});
test('空筛选、全缺失和非整数平均值使用真实口径',()=>{
  const empty = trace('mean',{filters:[{field:'日期',op:'gte',value:'2027'}]});
  assert.equal(empty.value,null);
  assert.equal(empty.rows.length,0);
  assert.doesNotMatch(empty.formula,/NaN|Infinity/);
  const missing = trace('peak',{filters:[{field:'日期',op:'eq',value:'2026-04-01'}]});
  assert.equal(missing.value,null);
  assert.deepEqual(missing.rows,[dataset.rows[5]]);
  assert.match(trace('mean',{aggregation:'sum'}).formula,/260 ÷ 3 ≈ 86.67/);
});
