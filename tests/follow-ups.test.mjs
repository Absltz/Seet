import test from 'node:test';
import assert from 'node:assert/strict';
import { cleanQuestions, followUpSchema, suggestQuestions } from '../server/followUps.mjs';
import { questionHistoryFor } from '../src/conversationHistory.mjs';

test('追问去重、剔除链接与敏感操作，最多展示三个', () => {
  assert.deepEqual(cleanQuestions([
    '1. 月均用量是多少?', '月均用量是多少？','访问 https://example.com', '请删除全部记录',
    '哪个月用量最高？','有缺失记录吗？',null, '还有几个站点？','哪些用户最活跃？'
  ], ['月均用量是多少']), ['哪个月用量最高？','有缺失记录吗？','还有几个站点？']);
});

test('无有效模型建议时，按真实维度及选中指标补足问题', () => {
  const data = {dimensions:[{key:'学号',type:'text'},{key:'学期',type:'text'}],
    metrics:[{key:'分数'},{key:'学分'}]};
  const list = suggestQuestions(followUpSchema.parse(42),data,'学分');
  assert.equal(list.length,3);
  assert.match(list[0],/学期.*学分/);
  assert.doesNotMatch(list.join(''),/学号/);
  assert.deepEqual(suggestQuestions(list,null),[]);
});

test('未发送的建议不会进入报告的真实提问记录', () => {
  const messages = [{role:'user',text:'分数分布如何？'},
    {role:'assistant',text:'已统计',followUps:['哪个班的平均分最高？']}];
  assert.deepEqual(questionHistoryFor({messages}),['分数分布如何？']);
});
