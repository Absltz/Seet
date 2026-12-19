const number = new Intl.NumberFormat('zh-CN', { maximumFractionDigits: 2 });
export const format = value => value === null ? '—' : number.format(value);
