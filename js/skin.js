// Draws a player from their skin, the front as the game shows it. Skins come from Mojang's own picture server.
const cache = new Map();
export function skin(hash) {
  if (!hash) return Promise.resolve(null);
  if (!cache.has(hash)) cache.set(hash, new Promise(done => { const i = new Image(); i.crossOrigin = 'anonymous'; i.onload = () => done(i.width === 64 && (i.height === 64 || i.height === 32) ? i : null); i.onerror = () => done(null); i.src = 'https://textures.minecraft.net/texture/' + hash; }));
  return cache.get(hash);
}

function ctx(c) { const g = c.getContext('2d'); g.clearRect(0, 0, c.width, c.height); g.imageSmoothingEnabled = false; return g; }

export async function face(c, hash) {
  const s = await skin(hash); c.width = c.height = 8; const g = ctx(c);
  if (!s) { g.fillStyle = '#7a5233'; g.fillRect(0, 0, 8, 8); return; }
  g.drawImage(s, 8, 8, 8, 8, 0, 0, 8, 8); g.drawImage(s, 40, 8, 8, 8, 0, 0, 8, 8);
}

/** Head, chest and arms, cut off at the lower edge like a passport photo. */
export async function bust(c, hash, slim) {
  const s = await skin(hash), g = ctx(c); if (!s) return false;
  const z = 11, x = c.width / 2, y = c.height - 19 * z, old = s.height === 32, a = slim ? 3 : 4;
  const part = (sx, sy, w, h, dx, dy, grow = 0) => g.drawImage(s, sx, sy, w, h, x + dx * z - grow, y + dy * z - grow, w * z + 2 * grow, h * z + 2 * grow);
  part(44, 20, a, 12, -4 - a, 8);
  if (old) { g.save(); g.translate(2 * x, 0); g.scale(-1, 1); part(44, 20, a, 12, -4 - a, 8); g.restore(); } else part(36, 52, a, 12, 4, 8);
  part(20, 20, 8, 12, -4, 8);
  if (!old) { part(44, 36, a, 12, -4 - a, 8, 2); part(52, 52, a, 12, 4, 8, 2); part(20, 36, 8, 12, -4, 8, 2); }
  g.fillStyle = 'rgb(20 10 5 / .28)'; g.fillRect(x - 4 * z, y + 8 * z, 8 * z, 7);           // the head's shadow
  part(8, 8, 8, 8, -4, 0); part(40, 8, 8, 8, -4, 0, 4);
  return true;
}
