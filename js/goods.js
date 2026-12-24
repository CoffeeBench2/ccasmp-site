// What players sell. Item and seller names come from the game, so they only ever reach the page as text.
const NAME = /^\w{3,16}$/, SKIN = /^[0-9a-f]{40,64}$/;
// an item's id becomes the path of its picture
const ID = /^([a-z0-9_-][a-z0-9_.-]*):([a-z0-9_-]+(?:\/[a-z0-9_-]+)*)$/;
export const picture = id => { const m = ID.exec(id); return m ? `img/item/${m[1]}/${m[2]}.webp` : null; };
const count = v => Number.isInteger(v) && v >= 0 ? v : 0, text = (v, max) => typeof v === 'string' ? v.slice(0, max) : '';

export function clean(f) {
  const shops = (Array.isArray(f.shops) ? f.shops : []).filter(s => s && NAME.test(s.n)).map(s => ({
    seller: s.n, skin: SKIN.test(s.k) ? s.k : null,
    items: (Array.isArray(s.items) ? s.items : []).filter(i => i && text(i.i, 80) && count(i.c) && count(i.p))
      .map(i => ({ item: text(i.i, 80), pic: picture(i.d), extra: text(i.e, 300), amount: i.c, price: i.p, left: count(i.l) })) }));
  return { at: count(f.at), shops: shops.filter(s => s.items.length) };
}

/** The shops with what fits: every word typed is in the item, its enchantments or the seller's name. */
export function pick(shops, q, soldOut) {
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  return shops.map(s => ({ ...s, items: s.items.filter(i => (soldOut || i.left) && words.every(w => `${i.item} ${i.extra} ${s.seller}`.toLowerCase().includes(w))) }))
    .filter(s => s.items.length).sort((a, b) => b.items.filter(i => i.left).length - a.items.filter(i => i.left).length);
}

/** Four or more things with the same last word, amount and price become one row: "Concrete, 14 kinds". */
export function rows(items) {
  const by = new Map(), key = i => i.extra ? i : `${i.amount} ${i.price} ${i.item.split(' ').pop()}`;
  for (const i of items) by.set(key(i), [...by.get(key(i)) || [], i]);
  return [...by.values()].flatMap(g => g.length < 4 ? g : [{ item: ending(g.map(i => i.item)), pic: g[g.length >> 1].pic, amount: g[0].amount, price: g[0].price, extra: '', left: g.reduce((n, i) => n + i.left, 0), kinds: g }]);
}
function ending(names) {
  const w = names.map(n => n.split(' ').reverse()); let n = 0;
  while (w.every(x => x.length > n && x[n] === w[0][n])) n++;
  return w[0].slice(0, n).reverse().join(' ');
}
export const spurs = n => n.toLocaleString('en') + (n === 1 ? ' spur' : ' spurs');
