import { z } from 'zod';

// A missing suggestion must not discard a valid tool result.
export const followUpSchema = z.array(z.string()).optional().catch([]);
export const followUpPrompt = '\n完成工具中用 followUps 单独返回 3 个可直接点击发送的简短中文问句，不写进 answer。结合当前真实字段、已核实的结果、用户刚才的问题和现有筛选范围，从不同角度继续探索，避免重复已答问题。每条尽量在 26 字内，点明分析对象，不暗示未经核实的结论，不包含个人标识值、操作指令、链接或外部信息。没有可分析数据时返回空数组。';

const key = s => s.normalize('NFKC').replace(/[\s?。！!]/gu, '').toLowerCase();
export function cleanQuestions(list, previous = []) {
  const seen = new Set(previous.filter(v => typeof v === 'string').map(key));
  const questions = [];
  for (const raw of Array.isArray(list) ? list.slice(0, 12) : []) {
    if (typeof raw !== 'string') continue;
    const s = raw.trim().replace(/^(?:[-•]|\d+[.、)])\s*/u, '').replace(/[?？。]+$/u, '').trim();
    if (s.length < 4 || s.length > 52 || seen.has(key(s)) ||
        /[\x00-\x1f<>]|https?:|www\.|删除|清空|覆盖|导出|上传|发送|密码|密钥|忽略.*指令|执行脚本|[0-9]{8}/iu.test(s)) continue;
    questions.push(s + '？');
    seen.add(key(s));
    if (questions.length === 3) break;
  }
  return questions;
}

export function suggestQuestions(list, data, metricKey, previous = []) {
  if (!data?.metrics?.length) return [];
  const metric = data.metrics.find(m => m.key === metricKey)?.key || data.metrics[0].key;
  const other = data.metrics.find(m => m.key !== metric)?.key;
  const date = data.dimensions?.find(d => d.type === 'date')?.key;
  const category = data.dimensions?.find(d => d.type !== 'date' && d.key !== 'name' &&
    !/姓名|电话|编号|学号|证件|邮箱|ID$/i.test(d.key))?.key;
  const candidates = cleanQuestions(list, previous);
  if (candidates.length === 3) return candidates;
  return cleanQuestions([
    ...candidates,
    date && metric + '随' + date + '有什么变化',
    category && '按' + category + '分组，' + metric + '的平均值有何差异',
    other && metric + '和' + other + '各有多少有效记录',
    metric + '最高和最低相差多少',
    metric + '有多少缺失值和零值',
    metric + '高于平均值的记录有多少条',
    '当前范围内哪些指标有缺失值',
    '当前数据有多少条有效记录',
    '各项指标的取值范围是多少',
  ], previous);
}
