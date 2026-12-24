// 4x4 matrices the way WebGL wants them: sixteen numbers, column by column.
export function mul(a, b) {
  const o = new Array(16);
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
  return o;
}
export const apply = (m, [x, y, z]) => { const w = m[3] * x + m[7] * y + m[11] * z + m[15]; return [0, 1, 2].map(r => (m[r] * x + m[4 + r] * y + m[8 + r] * z + m[12 + r]) / w); };

/** A turn of `a` radians around a unit axis through the point `at`. */
export function turn([x, y, z], a, at = [0, 0, 0]) {
  const c = Math.cos(a), s = Math.sin(a), k = 1 - c;
  const m = [x * x * k + c, y * x * k + z * s, x * z * k - y * s, 0, x * y * k - z * s, y * y * k + c, y * z * k + x * s, 0, x * z * k + y * s, y * z * k - x * s, z * z * k + c, 0, 0, 0, 0, 1];
  const q = apply(m, at); for (let i = 0; i < 3; i++) m[12 + i] = at[i] - q[i];
  return m;
}

/** A camera in front of the origin, far enough away that a ball of radius `reach` fills the picture. */
export function look(reach, aspect, fov = .5) {
  const f = 1 / Math.tan(fov / 2), d = reach / Math.sin(fov / 2), near = d - reach * 1.1, far = d + reach * 1.1, k = 1 / (near - far);
  return mul([f / Math.max(1, aspect), 0, 0, 0, 0, f * Math.min(1, aspect), 0, 0, 0, 0, (far + near) * k, -1, 0, 0, 2 * far * near * k, 0], [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, -d, 1]);
}
