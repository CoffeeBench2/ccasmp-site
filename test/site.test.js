import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { clean, current, time, date } from '../js/feed.js';
import { points, path } from '../js/trail.js';
import { mul, turn, look, apply } from '../js/mat.js';
import { gunzipSync } from 'node:zlib';
import { find, passport } from '../js/names.js';
import { clean as book, search, holders, easy, lead, held } from '../js/ledger.js';
import { clean as photos, picture as jpg, step } from '../js/photos.js';
import { clean as goods, pick, picture, rows, spurs } from '../js/goods.js';

import { downloads, higher } from '../js/counts.js';
import { knock, visits } from '../js/visits.js';
import { from } from '../js/music.js';
import { clean as red, deeds } from '../js/codered.js';
import { drawing } from '../js/yearend.js';
import { clean as year, story, strip, curve } from '../js/year.js';

test('the snapshot fits the pages', () => {
  const f = clean(JSON.parse(readFileSync(new URL('../data/site.json', import.meta.url))));
  assert.equal(f.days.length, 31); assert.equal(f.clock.length, 24); assert.ok(f.pilots.length > 100); assert.ok(f.signed >= f.pilots.length);
  const places = f.pilots.filter(p => p.place).map(p => p.place).sort((a, b) => a - b);
  assert.deepEqual(places, places.map((_, i) => i + 1));
  assert.ok(f.pilots.every(p => p.ranked || !p.place), 'server staff has no place');
});
test('bad entries never reach a page', () => {
  const f = clean({ pilots: [{ n: '<img src=x>' }, null, { n: 'Good_One', k: 'https://evil.example/x', t: -5, f: 'yesterday' }], days: ['x', ['2026-12-01', 'NaN', 1]], hours: [1] });
  assert.deepEqual(f.pilots.map(p => [p.name, p.skin, p.total, p.first]), [['Good_One', null, 0, null]]); assert.equal(f.days[0].pilots, 0); assert.equal(f.clock, null); assert.equal(f.signed, 0);
});
test('the online number is only shown while it is fresh', () => {
  assert.equal(current({ at: 1000, online: 4 }, 1500), 4); assert.equal(current({ at: 1000, online: 4 }, 2000), null); assert.equal(current({}, 1), null); assert.equal(current({ at: 1000, online: '4' }, 1001), null);
});
test('times and dates', () => { assert.equal(time(59), '0m'); assert.equal(time(3660), '1h 01m'); assert.equal(time(3600 * 1234), '1,234h'); assert.equal(date('2026-12-24'), '24 Dec 2026'); });
test('the trail stays between its highest and lowest day', () => {
  const p = points([3, 9, 9, 1], 90, 60); assert.deepEqual(p, [[0, 45], [30, 0], [60, 0], [90, 60]]);
  const y = path(p).match(/-?[\d.]+ -?[\d.]+/g).map(q => +q.split(' ')[1]); assert.ok(Math.min(...y) >= 0 && Math.max(...y) <= 60);
  assert.ok(!path(points([5, 5, 5], 10, 10)).includes('NaN'));
});
test('finding a pilot', () => {
  const l = ['Dragon36man', 'Dragon', 'OREANT'].map(name => ({ name }));
  assert.equal(find(l, 'dragon').name, 'Dragon'); assert.equal(find(l, ' DRAGON3 ').name, 'Dragon36man'); assert.equal(find(l, 'ant').name, 'OREANT'); assert.equal(find(l, 'an'), null); assert.equal(find(l, ''), null);
});
test('the line under the licence is always 36 long', () => { for (const [n, p] of [['abc', 0], ['A_Name_Of_16_Chr', 1234], ['x_1', 7]]) assert.equal(passport(n, p).length, 36); });

test('item pictures', () => {
  assert.equal(picture('create:track'), 'img/item/create/track.webp'); assert.equal(picture('a:b/c'), 'img/item/a/b/c.webp');
  for (const no of [undefined, 'track', '../x:y', 'a:../../js/x', 'a:/b', 'a:b?c', 'javascript:alert(1)']) assert.equal(picture(no), null, String(no));
});

test('the market', () => {
  const m = goods(JSON.parse(readFileSync(new URL('../data/market.json', import.meta.url)))); assert.ok(m.shops.length > 5);
  assert.ok(!/"[xyz]"|"o"|region/.test(readFileSync(new URL('../data/market.json', import.meta.url), 'utf8')), 'no places, no account ids');
  const bad = goods({ shops: [{ n: '<b>', items: [{ i: 'A', c: 1, p: 1 }] }, { n: 'Good_One', k: 'x', items: [null, { i: 'Free', c: 1, p: 0 }, { i: 'Wine', c: 2, p: 5, l: -3 }] }] });
  assert.deepEqual(bad.shops, [{ seller: 'Good_One', skin: null, items: [{ item: 'Wine', extra: '', pic: null, amount: 2, price: 5, left: 0 }] }]);
  assert.equal(pick(bad.shops, '', false).length, 0); assert.equal(pick(bad.shops, 'WINE good', true).length, 1); assert.equal(pick(bad.shops, 'wine x', true).length, 0);
  const i = (item, price = 2) => ({ item, extra: '', amount: 64, price, left: 1 }), r = rows([i('Red Concrete'), i('Blue Concrete'), i('Light Blue Concrete'), i('Pink Concrete'), i('Green Concrete', 3), i('Glass')]);
  assert.deepEqual(r.map(x => [x.item, x.left, x.kinds?.length]), [['Concrete', 4, 4], ['Green Concrete', 1, undefined], ['Glass', 1, undefined]]);
  assert.equal(spurs(1), '1 spur'); assert.equal(spurs(4096), '4,096 spurs');
});

test('the gallery shows only what is really a photo', () => {
  const ok = { id: 7, g: 'a'.repeat(32), w: 1600, h: 900, c: ' At dusk ', n: 'Ann_1', d: '2026-12-24' };
  assert.deepEqual(photos({ photos: [ok, { ...ok, id: 8, n: undefined, c: '' }] }).map(p => [p.key, p.caption, p.by]), [['p7', 'At dusk', 'Ann_1'], ['p8', 'A photo from the server', null]]);
  for (const bad of [null, {}, { ...ok, g: '../../evil' }, { ...ok, w: 0 }, { ...ok, d: 'today' }, { ...ok, id: '7"' }]) assert.equal(photos({ photos: [bad] }).length, 0, JSON.stringify(bad));
  assert.equal(photos(null).length, 0); assert.equal(photos({ photos: [{ ...ok, file: 'https://evil.example/x.webp' }] }, true).length, 0);
  assert.equal(jpg('/9j/4AA=\n'), 'data:image/jpeg;base64,/9j/4AA='); assert.equal(jpg('<svg onload=x>'), null); assert.equal(jpg(''), null);
  assert.equal(step(0, -1, 3), 2); assert.equal(step(2, 1, 3), 0);
  const own = photos(JSON.parse(readFileSync(new URL('../data/gallery.json', import.meta.url))), true); assert.ok(own.length > 0); for (const p of own) readFileSync(new URL('../' + p.file, import.meta.url));
});

test('the record book', () => {
  const read = f => JSON.parse(readFileSync(new URL('../data/' + f, import.meta.url))), b = book(read('records.json'), read('names.json')).records;
  assert.ok(b.length > 2000); assert.ok(b.filter(r => r.kind === 'feat').length > 20); assert.ok(b.every(r => r.top.every((t, i) => !i || t.value <= r.top[i - 1].value)));
  const v = book({ names: ['Ann_1', 'Bob_2', '<b>x</b>', 'Cat_3'], best: { mined: { 'minecraft:deepslate_coal_ore': [0, 1500, 1, 500, 3, 2], 'minecraft:dirt': [1, 5, 0, 5, 3, 1], 'x:evil': [2, 9, 0, 8], '../y': [0, 2, 1, 1] }, crafted: { 'a:b/red_cog': [0, 3, 1, 2, 3, 1] }, custom: { 'minecraft:deaths': [1, 2147483647, 0, 2, 3, 1], 'minecraft:play_time': [0, 9, 1, 8] } } }, { 'a:b/red_cog': 'Crimson Cog' }).records;
  assert.deepEqual(v.map(r => [r.what, r.top[0].name, r.say(r.top[0].value), lead(r)]), [['Most deaths', 'Ann_1', '2 deaths', '1 death ahead of Cat_3'], ['Deepslate Coal Ore', 'Ann_1', '1,500', '1,000 ahead of Bob_2'], ['Dirt', 'Bob_2', '5', 'Shared with Ann_1'], ['Crimson Cog', 'Ann_1', '3', '1 ahead of Bob_2']]);
  assert.deepEqual(holders(v), [{ name: 'Ann_1', count: 3 }]); assert.equal(search(v, 'COAL ann', '').length, 1); assert.equal(search(v, '', 'crafted').length, 1); assert.equal(search(v, 'bob', '').length, 0); assert.equal(search(v, 'ann', '').length, holders(v)[0].count);
  const e = easy(b, 20446); assert.equal(e.length, 6); assert.ok(e.every(held)); assert.notDeepEqual(e, easy(b, 20447)); assert.equal(easy(v, 5).length, 1); assert.equal(easy([], 5).length, 0);
});

test('the ship turns around its own points and stays in the picture', () => {
  const at = [11.5, -5.5, .5], near = (a, b) => a.forEach((v, i) => assert.ok(Math.abs(v - b[i]) < 1e-9, `${a} is not ${b}`));
  near(apply(turn([1, 0, 0], 1.3, at), at), at); near(apply(turn([0, 1, 0], Math.PI / 2), [1, 0, 0]), [0, 0, -1]);
  near(apply(mul(turn([0, 1, 0], .4), turn([0, 1, 0], -.4)), [3, 4, 5]), [3, 4, 5]);
  for (const aspect of [.6, 1, 2]) for (const p of [[20, 0, 0], [0, -20, 0], [0, 0, 20], [0, 0, -20]]) assert.ok(apply(look(20, aspect), p).every(v => Math.abs(v) <= 1), `${p} at ${aspect}`);
  const ship = JSON.parse(readFileSync(new URL('../ship/zeppelin.json', import.meta.url))), bin = gunzipSync(readFileSync(new URL('../ship/zeppelin.bin.gz', import.meta.url)));
  assert.equal(bin.length % 64, 0); assert.ok(bin.length / 16 < 65536); assert.ok(ship.parts.length < 8);
  let most = 0; for (let i = 14; i < bin.length; i += 16) most = Math.max(most, bin[i]);
  assert.equal(most, ship.parts.length);
});

test('every pilot has a strip that runs forward and ends on the right hours', () => {
  const y = year(JSON.parse(readFileSync(new URL('../data/year.json', import.meta.url)))), names = JSON.parse(readFileSync(new URL('../data/names.json', import.meta.url))); assert.ok(y.pilots.length > 100);
  for (const p of [y.crew, ...y.pilots]) {
    const s = story(p, y, names), l = strip(s); assert.ok(l.length > 6 && l.length < 45, `${p.name} ${l.length}`); let a = -1, h = -1;
    for (let t = 0; t <= l.length; t += .05) { const q = l.pos(t), x = l.pen(q), v = l.hours(q); assert.ok(q >= a - 1e-6 && v >= h - 1e-6 && x >= 149 && x <= 951, `${p.name} ${t} ${q} ${x} ${v} ${h}`); a = q; h = v; }
    assert.ok(Math.abs(l.hours(l.pos(l.length)) - p.total / 3600) < .01, p.name); assert.ok(!JSON.stringify(s).includes('NaN') && !JSON.stringify(s).includes('undefined'), p.name);
  }
});
test('bad entries never reach the recorder', () => { const y = year({ days: 3, start: 'x', pilots: [{ n: '<b>' }, null, { n: 'Good_One', w: [99, 5, 1, 60], mined: 'x', j: ['constructor', 1] }] }); assert.equal(y.pilots.length, 1); assert.deepEqual(y.pilots[0].w, [0, 60, 0]); assert.equal(y.pilots[0].job, null); assert.equal(y.start, '2026-10-07'); });
test('the curve goes through its points', () => { const f = curve([[0, 0], [2, 5], [3, 5], [9, 1]]); for (const [x, v] of [[0, 0], [2, 5], [3, 5], [9, 1], [-1, 0], [10, 1]]) assert.equal(f(x), v); });
test('the pen in the menu stops after 31 December', () => { assert.ok(drawing(new Date(2026, 11, 25))); assert.ok(drawing(new Date(2026, 11, 31, 23, 59, 59))); assert.ok(!drawing(new Date(2027, 0, 1))); });
test('the beat drops with the pen, and the song is long enough for everybody', () => {
  const y = year(JSON.parse(readFileSync(new URL('../data/year.json', import.meta.url))));
  for (const p of [y.crew, ...y.pilots]) { const l = strip(story(p, y)), a = from(l), tr = l.items.find(i => i.kind === 'trace'); assert.ok(a > 0 && a + l.length < 40, `${p.name} ${a} ${l.length}`); if (tr) assert.ok(Math.abs(l.pos(6 - a) - tr.top) < 1, p.name); }
});

test('modpack downloads: both sites added up, and a site that is down keeps the shipped number', async t => {
  assert.equal(higher(5, 9), 9); assert.equal(higher(5, '9'), 5); assert.equal(higher(undefined, -1), 0);
  const seen = [], real = globalThis.fetch; t.after(() => { globalThis.fetch = real; });
  const answer = { 'data/downloads.json': { modrinth: 10, curseforge: 5 }, 'https://api.modrinth.com/v2/project/itRevGSz': { downloads: 12 } };
  globalThis.fetch = async url => ({ ok: url in answer, status: 503, json: async () => answer[url] });
  await downloads(n => seen.push(n.all)); assert.deepEqual(seen, [15, 17]);
});

test('visitor counter: once a day per browser, and hidden until it says something', async t => {
  assert.equal(knock(null, '2026-12-28'), 'new'); assert.equal(knock('2026-12-27', '2026-12-28'), 'back'); assert.equal(knock('2026-12-28', '2026-12-28'), null);
  const seen = [], tell = people => t.mock.method(globalThis, 'fetch', async () => ({ json: async () => ({ people, since: '2026-12-28' }) }));
  tell(99); await visits(n => seen.push(n)); tell(100); await visits(n => seen.push(n)); assert.deepEqual(seen, [100]);
});

test('every page may reach the visitor counter it loads', async () => {
  const { readdirSync, readFileSync } = await import('node:fs'), root = new URL('../', import.meta.url);
  const pages = readdirSync(root).filter(f => f.endsWith('.html')); assert.ok(pages.length >= 9);
  for (const f of pages) { const s = readFileSync(new URL(f, root), 'utf8'); assert.match(s, /js\/visits\.js/, f); assert.match(s, /connect-src[^;]*https:\/\/count\.ccasmp\.com/, f); }
});

import { returned, valid } from '../js/gift.js';
import { PRIZES, TIERS } from '../js/prizes.js';
test('gift: only an answer to our own login counts', () => {
  const kept = { proof: 'P', state: 'S' };
  assert.deepEqual(returned('?code=C&state=S', kept), { code: 'C', verifier: 'P' }); assert.deepEqual(returned('?error=access_denied&state=S', kept), { no: true });
  assert.equal(returned('?code=C&state=X', kept), null); assert.equal(returned('?code=C&state=S', null), null); assert.equal(returned('', kept), null);
});
test('gift: four known prizes, every prize has a picture to draw', () => {
  assert.ok(valid([0, 20, 3, 17])); for (const bad of [null, [1, 2, 3], [0, 1, 2, 99], ['0', 1, 2, 3]]) assert.ok(!valid(bad));
  assert.equal(PRIZES.length, 21); assert.ok(PRIZES.every(p => TIERS[p[3]])); assert.equal(TIERS.reduce((a, t) => a + t[1], 0), 100);
});

test('Code Red scores', () => {
  const c = red({ holder: 'Good_One', board: [['Good_One', 312, 3, 1.5, 2], ['<img>', 900, 1, 0, 0], ['No_Score', 0, 1, 0, 0], 'x'], last: { at: 1767360000, best: [['Good_One', 120, 31, 'x', -4]] } });
  assert.deepEqual(c.board, [{ name: 'Good_One', score: 312, number: 3, finals: 1.5, breaks: 2 }]); assert.equal(c.holder, 'Good_One');
  assert.deepEqual(c.last.best, [{ name: 'Good_One', score: 120, number: 31, finals: 0, breaks: 0 }]);
  assert.deepEqual(red({ holder: '<b>', board: 4 }), { holder: null, board: [], last: null });
  assert.equal(deeds(c.board[0]), '1.5 final hits, 2 charges broken'); assert.equal(deeds({ finals: 1, breaks: 1 }), '1 final hit, 1 charge broken'); assert.equal(deeds({ finals: 0, breaks: 0 }), '');
});

test('map: the block under the pointer stays there, places are read, links open', async () => {
  const m = await import('../js/map.js'), v = { x: -1035, z: -1799, zoom: .06 }, n = m.zoomAt(v, 100, 200, 800, 600, .3);
  assert.ok(Math.abs((n.x + (100 - 400) / n.zoom) - (v.x + (100 - 400) / v.zoom)) < 1e-6);
  assert.deepEqual(m.parsePlace('x -1035, z -1799'), { x: -1035, z: -1799 }); assert.deepEqual(m.parsePlace('-1035 72 -1799'), { x: -1035, z: -1799 }); assert.equal(m.parsePlace('spawn'), null);
  assert.deepEqual(m.readHash('#100,-200,0.5'), { x: 100, z: -200, zoom: .5 }); assert.equal(m.readHash('#<b>'), null); assert.equal(m.readHash('#99999,0,1').x, m.BORDER);
  const info = JSON.parse(readFileSync(new URL('../map/map.json', import.meta.url)));
  assert.equal(m.level(info.levels, 1), 0); assert.equal(m.level(info.levels, .02), 3);
  info.levels.forEach((s, l) => { for (let y = 0; y < s.rows; y++) for (let x = 0; x < s.cols; x++) assert.equal(existsSync(new URL(`../map/${l}_${x}_${y}.webp`, import.meta.url)), !s.none.includes(`${x}_${y}`)); });
});
