import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { clean, current, time, date } from '../js/feed.js';
import { points, path } from '../js/trail.js';
import { find, passport } from '../js/names.js';
import { clean as goods, pick, picture, rows, spurs } from '../js/goods.js';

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
