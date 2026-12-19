import { aggregationFor, defaultView, groupName } from './analysis.mjs';
import { format } from './format.mjs';

const methods = {sum:'求和', average:'算术平均值', count:'有效记录数', min:'最小值', max:'最大值'};
const periods = {year:'按年', month:'按月', day:'按日'};
const operators = {eq:'等于', in:'属于', contains:'包含', gte:'≥', lte:'≤'};
const field = key => key === 'name' ? '分类' : key;
const number = new Intl.NumberFormat('zh-CN',{maximumFractionDigits:6});
function ratio(sum, n, value) {
  if (!n) return '没有有效值，无法计算平均值';
  const rounded = Number(format(value).replaceAll(',', '')) !== value || Number(number.format(sum).replaceAll(',', '')) !== sum;
  return number.format(sum) + ' ÷ ' + format(n) + (rounded ? ' ≈ ' : ' = ') + format(value);
}

// Use the live filtered rows and chart summary, never the downsampled plot.
export function metricEvidence({dataset, filtered, view, metric, stats, headline}, kind) {
  const scope = view || defaultView(dataset);
  const key = metric.key;
  const col = dataset.sourceColumns?.find(c => c.key === key);
  const sourceMetric = dataset.metrics.find(m => m.key === key);
  const method = aggregationFor(sourceMetric, scope.aggregation || 'auto');
  const grouped = Boolean(scope.groupBy);
  const group = grouped ? [field(scope.groupBy), periods[scope.granularity]].filter(Boolean).join(' · ') : '';
  const byGroup = grouped && kind !== 'headline';
  const groupMethod = '按' + field(scope.groupBy) + '分组' + (periods[scope.granularity] ? '（' + periods[scope.granularity] + '）' : '') + '，每组计算' + methods[method];
  const operation = kind === 'peak' ? 'max' : kind === 'mean' ? 'average' : method;
  const value = kind === 'peak' ? stats.max : kind === 'mean' ? stats.average : headline.value;
  const title = kind === 'peak' ? '最高值' : kind === 'mean' ? (grouped ? '每组结果平均' : '每条记录平均') : headline.label;
  const unit = kind === 'headline' ? (headline.unit || sourceMetric.unit) : metric.unit;
  let count = 0, total = 0, zeros = 0;
  for (const row of filtered.rows) {
    if (row[key] === null) continue;
    count++;
    total += row[key];
    if (row[key] === 0) zeros++;
  }
  const missing = filtered.rows.length - count;
  const calc = byGroup ? groupMethod + (kind === 'peak' ? '，取最高值' : '，各组等权平均') :
    (operation === 'average' ? '按有效原始记录计算算术平均值' : methods[operation]);
  let formula;
  if (operation === 'average') formula = byGroup ? ratio(stats.total, stats.count, value) : ratio(total, count, value);
  else if (operation === 'count') formula = format(filtered.rows.length) + ' − ' + format(missing) + ' = ' + format(count);
  else if (value === null) formula = '没有可用于计算的数值';
  else if (operation === 'sum') formula = format(count) + ' 个有效值相加，合计 ' + format(value);
  else formula = '从 ' + format(byGroup ? stats.count : count) + (byGroup ? ' 个分组结果' : ' 个有效值') + '中取' + methods[operation] + ' ' + format(value);

  const leaders = kind === 'peak' ? new Set(stats.leaders) : null;
  const rows = !leaders || value === null ? filtered.rows : filtered.rows.filter(row =>
    grouped ? leaders.has(groupName(row,scope)) : row[key] === value);
  const filters = (scope.filters || []).map(f => [field(f.field), operators[f.op],
    Array.isArray(f.value) ? f.value.join('、') : String(f.value).replace(/T23:59:59(?:\.999)?Z$/, '')].join(' '));
  return {
    title, value, unit, key, calc, formula, filters, group, count, missing, zeros,
    column: col ? '第 ' + (col.index + 1) + ' 列 · ' + col.header : key,
    groups: byGroup ? stats.count : null, excluded: byGroup ? stats.missing : null,
    leaders: leaders ? [...leaders] : [], rows,
    scopeLabel: leaders && value !== null ? (grouped ? '最高组原始记录' : '最高值原始记录') : '当前范围原始记录',
    handling: byGroup && method === 'count' ? '缺失值不计数，全缺失的组按 0 条计算。' :
      '缺失值不参与计算，零值正常计入。' + (byGroup && stats.missing ? '全缺失的组已排除。' : ''),
  };
}
