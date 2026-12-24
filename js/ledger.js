// The record book. Player names and item ids come from the server, so they only ever reach the page as text.
const NAME = /^\w{3,16}$/, ID = /^[a-z0-9_-][a-z0-9_.-]*:[a-z0-9_-]+(?:\/[a-z0-9_-]+)*$/, MOST = 2 ** 31 - 1;
const n = v => v.toLocaleString('en'), km = v => v < 1e5 ? Math.max(1, Math.round(v / 100)) + ' m' : (v < 1e6 ? (v / 1e5).toFixed(1) : n(Math.round(v / 1e5))) + ' km';
const many = (one, more) => v => `${n(v)} ${v === 1 ? one : more}`, times = many('time', 'times');

/** What the game counts besides items and mobs, in our words. The rest of its counters stay off the page. */
const FEATS = [
  ['minecraft:aviate_one_cm', 'Farthest on wings', km, 'minecraft:elytra'],
  ['simulated:interact_with_steering_wheel', "Most turns at a ship's wheel", times, 'simulated:throttle_lever'],
  ['minecraft:walk_one_cm', 'Farthest on foot', km, 'minecraft:leather_boots'],
  ['minecraft:boat_one_cm', 'Farthest by boat', km, 'minecraft:oak_boat'],
  ['minecraft:horse_one_cm', 'Farthest on a horse', km, 'minecraft:saddle'],
  ['minecraft:swim_one_cm', 'Farthest swim', km, 'minecraft:cod'],
  ['minecraft:climb_one_cm', 'Farthest up and down ladders', km, 'minecraft:ladder'],
  ['minecraft:strider_one_cm', 'Farthest across lava on a strider', km, 'minecraft:warped_fungus_on_a_stick'],
  ['minecraft:deaths', 'Most deaths', many('death', 'deaths'), 'minecraft:bone'],
  ['minecraft:mob_kills', 'Most mobs killed', many('mob', 'mobs'), 'minecraft:iron_sword'],
  ['minecraft:player_kills', 'Most fights won against players', many('win', 'wins'), 'minecraft:netherite_sword'],
  ['minecraft:raid_win', 'Most raids won', many('raid', 'raids'), 'minecraft:emerald'],
  ['minecraft:jump', 'Most jumps', many('jump', 'jumps'), 'minecraft:rabbit_foot'],
  ['lootr:looted_stat', 'Most loot chests opened', many('chest', 'chests'), 'minecraft:barrel'],
  ['minecraft:traded_with_villager', 'Most trades with villagers', many('trade', 'trades'), 'minecraft:emerald_block'],
  ['minecraft:animals_bred', 'Most animals bred', many('animal', 'animals'), 'minecraft:wheat'],
  ['minecraft:fish_caught', 'Most fish caught', many('fish', 'fish'), 'minecraft:fishing_rod'],
  ['someassemblyrequired:sandwiches_eaten', 'Most sandwiches eaten', many('sandwich', 'sandwiches'), 'minecraft:bread'],
  ['minecraft:eat_cake_slice', 'Most cake eaten', many('slice', 'slices'), 'minecraft:cake'],
  ['minecraft:enchant_item', 'Most items enchanted', many('item', 'items'), 'minecraft:enchanting_table'],
  ['simulated:portable_engines_fed', 'Most portable engines fed', times, 'minecraft:coal'],
  ['simulated:typewriter_key_presses', 'Most keys hit on a linked typewriter', many('key', 'keys'), 'simulated:linked_typewriter'],
  ['minecraft:tune_noteblock', 'Most note blocks tuned', times, 'minecraft:note_block'],
  ['minecraft:bell_ring', 'Most bells rung', times, 'minecraft:bell'],
  ['minecraft:sleep_in_bed', 'Most nights in bed', many('night', 'nights'), 'minecraft:clock'],
  ['minecraft:target_hit', 'Most targets hit', times, 'minecraft:target'],
];
export const KINDS = { feat: 'Feats', mined: 'Mined', crafted: 'Crafted', killed: 'Killed' };
export const pretty = id => id.split(':')[1].split('/').pop().split('_').filter(Boolean).map((w, i) => i && /^(of|the|and|on|a|in|with)$/.test(w) ? w : w[0].toUpperCase() + w.slice(1)).join(' ');

/** `names`: what the game calls an item when its id says something else. Every record has its first three, best first. */
export function clean(f, names = {}) {
  const who = Array.isArray(f.names) ? f.names : [], best = f.best || {}, out = [], feats = new Map(FEATS.map(x => [x[0], x]));
  const top = v => { const t = []; if (Array.isArray(v)) for (let i = 0; i + 1 < v.length && t.length < 3; i += 2) if (NAME.test(who[v[i]]) && Number.isInteger(v[i + 1]) && v[i + 1] > 0 && v[i + 1] < MOST) t.push({ name: who[v[i]], value: v[i + 1] }); return t; };
  const add = (kind, id, what, pic, say, v) => { const t = top(v); if (t.length > 1) out.push({ kind, id, what, pic, say, top: t }); };
  for (const [id, x] of feats) if (Object.hasOwn(best.custom || {}, id)) add('feat', id, x[1], x[3], x[2], best.custom[id]);
  for (const k of ['mined', 'crafted', 'killed']) for (const [id, v] of Object.entries(best[k] || {}))
    if (ID.test(id)) add(k, id, typeof names[id] === 'string' ? names[id].slice(0, 80) : pretty(id), id, n, v);
  return { at: Number.isInteger(f.at) ? f.at : 0, records: out.filter(r => r.what) };
}
/** A record two players share is nobody's yet. */
export const held = r => r.top[0].value > r.top[1].value;
/** How far the first is ahead, or that nobody is. */
export const lead = r => held(r) ? `${r.say(r.top[0].value - r.top[1].value)} ahead of ${r.top[1].name}` : `Shared with ${r.top[1].name}`;

/** Every word typed is in the item or in the name of who holds it alone. The biggest numbers first. */
export function search(records, q, kind) {
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  return records.filter(r => (!kind || r.kind === kind) && words.every(w => `${r.what} ${held(r) ? r.top[0].name : ''}`.toLowerCase().includes(w))).sort((a, b) => (b.kind === 'feat') - (a.kind === 'feat') || (a.kind === 'feat' ? 0 : b.top[0].value - a.top[0].value));
}
export function holders(records) {
  const by = new Map(); for (const r of records) if (held(r)) by.set(r.top[0].name, (by.get(r.top[0].name) || 0) + 1);
  return [...by].map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count);
}
/** Things to craft with a small record, other ones every day. */
export function easy(records, day, count = 6) {
  const l = records.filter(r => r.kind === 'crafted' && held(r) && r.top[0].value <= 24), step = Math.max(1, Math.floor(l.length / count));
  return l.length ? [...new Set(Array.from({ length: count }, (_, i) => l[(day * 7 + i * step) % l.length]))] : [];
}
