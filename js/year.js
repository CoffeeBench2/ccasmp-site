// A pilot's 2026 as a paper strip: what is on it, where, and where the pen is. No drawing here.
import { time, date } from './feed.js?v=7a15c3d2b8';
import { pretty } from './ledger.js?v=7a15c3d2b8';
import { picture } from './goods.js?v=7a15c3d2b8';

const NAME = /^\w{3,16}$/, SKIN = /^[0-9a-f]{40,64}$/, DAY = /^\d{4}-\d\d-\d\d$/, ID = /^[a-z0-9_.-]+:[a-z0-9_./-]+$/;
const num = v => Number.isFinite(v) && v >= 0 ? v : 0, n = v => v.toLocaleString('en'), many = (v, one, more) => `${n(v)} ${v === 1 ? one : more}`;
const km = v => v < 1e6 ? (v / 1e5).toFixed(1) : n(Math.round(v / 1e5));
const count = v => Array.isArray(v) ? { all: num(v[0]), id: Array.isArray(v[1]) && ID.test(v[1][0]) ? v[1][0] : null, most: Array.isArray(v[1]) ? num(v[1][1]) : 0 } : { all: 0, id: null, most: 0 };

export function clean(f) {
  const days = Math.min(400, num(f.days)), start = DAY.test(f.start) ? f.start : '2026-10-07';
  const one = p => {
    const w = new Array(days).fill(0); if (Array.isArray(p.w)) for (let i = 0; i + 1 < p.w.length; i += 2) if (p.w[i] in w) w[p.w[i]] = num(p.w[i + 1]);
    return { total: num(p.t), before: [num(p.s1), num(p.s2)], w, mined: count(p.mined), crafted: count(p.crafted), killed: count(p.killed), deaths: count(p.deaths), fly: num(p.fly), walk: num(p.walk), eat: num(p.eat) };
  };
  return { at: num(f.at), start, days,
    crew: { ...one(f.crew || {}), crew: true, name: 'The whole server', signed: num(f.crew && f.crew.signed), most: f.crew && Array.isArray(f.crew.most) && DAY.test(f.crew.most[1]) ? { pilots: num(f.crew.most[0]), day: f.crew.most[1] } : null, wheel: num(f.crew && f.crew.wheel), sleep: num(f.crew && f.crew.sleep) },
    pilots: (Array.isArray(f.pilots) ? f.pilots : []).filter(p => p && NAME.test(p.n)).map(p => ({ ...one(p), name: p.n, skin: SKIN.test(p.k) ? p.k : null, slim: p.m === 1, first: DAY.test(p.f) ? p.f : null, last: DAY.test(p.e) ? p.e : null,
      ahead: Number.isInteger(p.c) ? p.c : 0, longest: Array.isArray(p.l) && DAY.test(p.l[1]) ? { s: num(p.l[0]), day: p.l[1] } : null, job: Array.isArray(p.j) && Object.hasOwn(JOBS, p.j[0]) ? [p.j[0], num(p.j[1])] : null })) };
}

/** What a pilot did far more of than the others. */
const JOBS = {
  quarry: ['Miner', v => `${n(v)} blocks dug out`], engineer: ['Engineer', v => `${n(v)} things crafted`], gunner: ['Gunner', v => `${many(v, 'mob', 'mobs')} brought down`],
  helm: ['Captain', v => `${many(v, 'time', 'times')} at a ship's wheel`], wings: ['Flyer', v => `${km(v)} km on wings`], scout: ['Scout', v => `${km(v)} km on foot`],
  trader: ['Merchant', v => `${many(v, 'deal', 'deals')} with villagers`], looter: ['Treasure hunter', v => `${many(v, 'loot chest', 'loot chests')} opened`],
  farmer: ['Farmer', v => `${many(v, 'animal', 'animals')} bred`], stoker: ['Stoker', v => `${many(v, 'engine', 'engines')} fed by hand`],
};
const add = (day, i) => new Date(Date.parse(day + 'T12:00:00Z') + i * 864e5).toISOString().slice(0, 10), gap = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);
export const long = d => date(d, { weekday: 'long', day: 'numeric', month: 'long' }), short = d => date(d, { day: 'numeric', month: 'long' });

/** Everything the strip says about somebody, in the order it is printed. */
export function story(p, y, names = {}) {
  const say = id => typeof names[id] === 'string' ? names[id].slice(0, 60) : pretty(id), flown = p.w.map((v, i) => v ? i : -1).filter(i => i >= 0), notes = [], cargo = [];
  const from = flown.length ? Math.max(0, flown[0] - 1) : 0, to = flown.length ? Math.min(y.days - 1, flown.at(-1) + 2) : -1;
  if (flown.length) {
    const best = p.w.indexOf(Math.max(...p.w));
    notes.push(p.crew ? { i: best, big: `${n(Math.round(p.w[best] / 60))} hours`, small: `flown on ${long(add(y.start, best))}, our busiest day` } : { i: best, big: time(p.w[best] * 60), small: `on ${long(add(y.start, best))}, your busiest day` });
    if (p.crew && p.most) notes.push({ i: gap(y.start, p.most.day), big: `${p.most.pilots} pilots`, small: `on ${long(p.most.day)}, more than on any other day` });
    if (p.longest && p.longest.s >= 5400 && Math.abs(gap(y.start, p.longest.day) - best) > 1) notes.push({ i: gap(y.start, p.longest.day), big: time(p.longest.s), small: `without landing, on ${short(p.longest.day)}` });
    let off = [0, 0]; flown.forEach((v, k) => { const g = k ? v - flown[k - 1] - 1 : 0; if (g > off[0]) off = [g, flown[k - 1]]; });
    if (!p.crew && off[0] >= 5) notes.push({ i: off[1] + Math.ceil(off[0] / 2), big: `${off[0]} days`, small: 'on the ground. Then you came back' });
    if (!p.crew && y.days - 1 - flown.at(-1) >= 14) notes.push({ i: flown.at(-1), big: short(add(y.start, flown.at(-1))), small: 'your last landing so far' });
  }
  const mostly = c => c.id ? `mostly ${say(c.id)} (${n(c.most)})` : '';
  if (p.mined.all) cargo.push({ pic: p.mined.id && picture(p.mined.id), big: n(p.mined.all), small: p.mined.all === 1 ? 'block mined' : 'blocks mined', more: mostly(p.mined) });
  if (p.crafted.all) cargo.push({ pic: p.crafted.id && picture(p.crafted.id), big: n(p.crafted.all), small: p.crafted.all === 1 ? 'thing crafted' : 'things crafted', more: mostly(p.crafted) });
  if (p.killed.all) cargo.push({ pic: picture('minecraft:iron_sword'), big: n(p.killed.all), small: p.killed.all === 1 ? 'mob killed' : 'mobs killed', more: mostly(p.killed) });
  if (p.fly >= 1e5) cargo.push({ pic: picture('minecraft:elytra'), big: km(p.fly) + ' km', small: 'on wings', more: p.walk >= 1e5 ? `and ${km(p.walk)} km on foot` : '' });
  else if (p.walk >= 1e5) cargo.push({ pic: picture('minecraft:leather_boots'), big: km(p.walk) + ' km', small: 'on foot', more: '' });
  if (p.deaths.all) cargo.push({ pic: picture('minecraft:bone'), big: n(p.deaths.all), small: p.deaths.all === 1 ? 'death' : 'deaths', more: p.deaths.id && p.deaths.id !== 'minecraft:player' && p.deaths.most > 1 ? `${n(p.deaths.most)} of them by a ${say(p.deaths.id)}` : '' });
  if (p.crew && p.wheel) cargo.push({ pic: picture('simulated:throttle_lever'), big: n(p.wheel), small: "turns at a ship's wheel", more: p.eat ? `and ${n(p.eat)} sandwiches eaten` : '' });
  const seasons = [...p.before, Math.max(0, p.total - p.before[0] - p.before[1])].map((s, i) => ({ n: i + 1, s })).filter(s => s.s >= 600);
  return { name: p.name, crew: !!p.crew, skin: p.skin, slim: p.slim, start: y.start, w: p.w, from, to, notes: notes.sort((a, b) => a.i - b.i), cargo, seasons, total: p.total,
    first: p.crew ? `${n(p.signed)} players signed on` : p.first ? `First flight ${date(p.first, { day: 'numeric', month: 'long' })}` : '', job: p.job && [JOBS[p.job[0]][0], JOBS[p.job[0]][1](p.job[1])],
    rank: p.ahead >= 50 ? `More than ${Math.min(99, p.ahead)}% of our pilots` : '' };
}

/** A curve through points that never overshoots them. `p` goes up in its first number. */
export function curve(p) {
  const m = p.map((q, i) => { if (!i || i === p.length - 1) return 0; const a = (q[1] - p[i - 1][1]) / (q[0] - p[i - 1][0]), b = (p[i + 1][1] - q[1]) / (p[i + 1][0] - q[0]); return a * b <= 0 ? 0 : 2 * a * b / (a + b); });
  return x => {
    if (x <= p[0][0]) return p[0][1]; let lo = 0, hi = p.length - 1; if (x >= p[hi][0]) return p[hi][1];
    while (hi - lo > 1) { const c = lo + hi >> 1; if (p[c][0] <= x) lo = c; else hi = c; }
    const [x0, y0] = p[lo], [x1, y1] = p[hi], h = x1 - x0, t = (x - x0) / h, u = 1 - t;
    return y0 * u * u * (1 + 2 * t) + m[lo] * h * t * u * u + y1 * t * t * (3 - 2 * t) - m[hi] * h * t * t * u;
  };
}

export const ZERO = 215, FULL = 610, STEP = 40, VIEW = 1330;   // where 0 hours and the busiest day are, a day's length, what is seen above the pen
/** Where everything is on the strip (in pixels from its start), the pen, the hours counted so far, and the time table of the film. */
export function strip(s) {
  const items = [], pen = [[0, 150]], hours = [[0, 0]], go = [[0, 900]]; let y = 1040, t = 1.6, sum = 0;
  const run = (to, speed) => { t += Math.max(.01, (to - go.at(-1)[1]) / speed); go.push([t, to]); };
  items.push({ kind: 'head', y: 0 }); pen.push([y - 60, 150]); go.push([1.6, y]);
  const early = s.seasons.filter(q => q.n < 3); early.forEach((q, i) => { items.push({ kind: 'season', y: y + 60, n: q.n, s: q.s }); hours.push([y + 60, sum]); sum += q.s / 3600; hours.push([y + 260, sum]); y += 300; });
  if (early.length) run(y, 260);
  if (s.to >= s.from) {
    const top = y + 330, max = Math.max(...s.w), share = ((s.seasons.find(q => q.n === 3) || { s: 0 }).s / 3600) / s.w.reduce((a, b) => a + b), at = i => top + (i - s.from) * STEP; items.push({ kind: 'trace', y: y + 40, top, from: s.from, to: s.to, max }); pen.push([top - 60, ZERO]); hours.push([top, sum]);
    let free = top - 40; for (const o of s.notes) { const q = Math.max(at(o.i) - 34, free); items.push({ kind: 'note', y: q, at: at(o.i), x: ZERO + (FULL - ZERO) * s.w[o.i] / max, ...o }); free = q + 250; }
    for (let i = s.from; i <= s.to; i++) { pen.push([at(i), ZERO + (FULL - ZERO) * s.w[i] / max]); sum += s.w[i] * share; hours.push([at(i), sum]); }
    run(top, 330); y = Math.max(at(s.to), free) + 60; run(y, Math.max(330, Math.min(430, (y - top) / 7)));
  } else if (!s.seasons.some(q => q.n === 3)) { items.push({ kind: 'none', y: y + 60 }); y += 330; run(y, 170); }
  if (s.cargo.length) {
    items.push({ kind: 'title', y: y + 40 }); y += 210; let left = true; pen.push([y - 90, 150]);
    for (const c of s.cargo) { items.push({ kind: 'cargo', y, ...c }); pen.push([y + 215, left ? 150 : 950], [y + 285, left ? 950 : 150]); left = !left; y += 300; }
    run(y, 285); if (!left) { pen.push([y + 20, 950]); }
  }
  hours.push([y + 10, sum]); y += 40; pen.push([y + 90, 150]);
  items.push({ kind: 'end', y }); hours.push([y + 500, s.total / 3600]); y += VIEW; pen.push([y, 150]); run(y, 520); const land = t; t += 3; go.push([t, y]);
  const line = q => { let i = hours.findIndex(h => h[0] >= q); if (i < 0) return hours.at(-1)[1]; if (!i) return hours[0][1]; const [a, u] = hours[i - 1], [b, v] = hours[i]; return b === a ? v : u + (v - u) * (q - a) / (b - a); };
  return { items, pen: curve(pen), hours: q => Math.min(s.total / 3600, line(q)), pos: curve(go), length: t, land, end: y };
}
