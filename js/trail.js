// The curve through the days: flat at every high and low, so it never shows more players than there were.
export function points(values, w, h) {
  const max = Math.max(...values, 1), min = Math.min(...values);
  return values.map((v, i) => [w * i / (values.length - 1), h * (1 - (v - min) / Math.max(1, max - min))]);
}

export function path(p) {
  const n = p.length, slope = p.map((q, i) => {
    if (i === 0 || i === n - 1) return 0;
    const a = (q[1] - p[i - 1][1]) / (q[0] - p[i - 1][0]), b = (p[i + 1][1] - q[1]) / (p[i + 1][0] - q[0]);
    return a * b <= 0 ? 0 : 2 * a * b / (a + b);
  });
  let d = `M${r(p[0][0])} ${r(p[0][1])}`;
  for (let i = 1; i < n; i++) {
    const s = (p[i][0] - p[i - 1][0]) / 3;
    d += `C${r(p[i - 1][0] + s)} ${r(p[i - 1][1] + s * slope[i - 1])} ${r(p[i][0] - s)} ${r(p[i][1] - s * slope[i])} ${r(p[i][0])} ${r(p[i][1])}`;
  }
  return d;
}
const r = v => Math.round(v * 10) / 10;
