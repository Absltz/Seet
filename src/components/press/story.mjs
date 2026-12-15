export const values = [120, 150, 90, 180, 210, 280, 230];
export const weekdays = [
  "周一",
  "周二",
  "周三",
  "周四",
  "周五",
  "周六",
  "周日",
];
export const peak = Math.max(...values);
export const peakDay = weekdays[values.indexOf(peak)];
export const total = values.reduce((a, b) => a + b, 0);
export const stops = [0, 0.468, 1];
export const clamp = (t) => Math.min(1, Math.max(0, t));
export const mix = (a, b, t) => a + (b - a) * t;
export function ease(a, b, p) {
  const t = clamp((p - a) / (b - a));
  return t * t * (3 - 2 * t);
}

// One reversible playhead for the copy, machinery, paper and chapter navigation.
export function frame(p, extra = 0) {
  const input = ease(0.09, 0.316, p);
  const output = ease(0.565, 0.843, p);
  const feed = output;
  const release = ease(0.839, 0.98, p);
  return {
    p,
    input,
    output,
    feed,
    release,
    pitch: (0.24 - 0.115 * ease(0.19, 0.44, p)) * (1 - ease(0.465, 0.565, p)),
    chapter: p < 0.205 ? 0 : p < 0.695 ? 1 : 2,
    lift: ease(0.032, 0.338, p),
    extra,
    open: ease(0.26, 0.455, p) * (1 - ease(0.515, 0.671, p)),
    pressY:
      -(8.7 + extra) * (1 - ease(0.05, 0.37, p)) +
      feed * 5.95 +
      release * (2.3 + extra),
    printLength: feed * 5.95,
  };
}
export function rowFlight(p, i) {
  const index = values.length - 1 - i;
  return ease(0.025 + index * 0.023, 0.308 + index * 0.024, p);
}
