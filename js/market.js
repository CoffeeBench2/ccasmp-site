import { get, GIST, el } from './feed.js?v=889e250285';
import { face } from './skin.js?v=889e250285';
import { clean, pick, rows, spurs } from './goods.js?v=889e250285';

const $ = s => document.querySelector(s), out = $('#shops'), q = $('#what'), all = $('#all'); let shops = [];

const cells = i => [el('span', i.amount.toLocaleString('en'), 'get'), el('span', spurs(i.price), 'cost'), el('span', i.left ? `${i.left.toLocaleString('en')} left` : 'Sold out', 'left')];
function line(i) {
  const li = el('li', null, i.left ? '' : 'out'), what = el('span', null, 'what'); what.append(el('b', i.item));
  if (i.extra) what.append(el('small', i.extra));
  if (!i.kinds) { li.append(what, ...cells(i)); return li; }
  const d = el('details'), s = el('summary'), ul = el('ul'); what.append(el('small', `${i.kinds.length} kinds, show them`)); s.append(what, ...cells(i));
  ul.append(...i.kinds.map(k => el('li', k.left ? `${k.item} (${k.left} left)` : `${k.item} (sold out)`))); d.append(s, ul); li.append(d); return li;
}
function sheet(s) {
  const a = el('article', null, 'sheet'), h = el('header'), c = el('canvas'), ul = el('ul', null, 'goods'), n = s.items.filter(i => i.left).length;
  c.setAttribute('aria-hidden', 'true'); face(c, s.skin); h.append(c, el('h2', s.seller), el('span', n ? `${n} in stock` : 'Sold out'));
  ul.append(...(q.value.trim() ? s.items : rows(s.items)).map(line)); a.append(h, ul); return a;
}
function draw() {
  const list = pick(shops, q.value, all.checked); out.replaceChildren(...list.map(sheet)); const n = list.reduce((t, s) => t + s.items.length, 0);
  $('#msg').textContent = n ? `${n} ${n === 1 ? 'offer' : 'offers'} from ${list.length} ${list.length === 1 ? 'player' : 'players'}.`
    : all.checked ? 'Nobody sells that right now.' : 'Nobody has that in stock right now. Tick the box to see what is sold out.';
}

get(GIST + 'market.json').catch(() => get('data/market.json')).then(f => {
  const m = clean(f); shops = m.shops; $('#stamp').textContent = 'Stock as of ' + new Date(m.at * 1000).toLocaleDateString('en-GB', { day: 'numeric', month: 'long' }) + '.';
  q.value = (new URLSearchParams(location.search).get('q') || '').slice(0, 40); draw();
  q.addEventListener('input', () => { history.replaceState(null, '', q.value.trim() ? '?q=' + encodeURIComponent(q.value.trim()) : location.pathname); draw(); }); all.addEventListener('change', draw);
  $('#look').addEventListener('submit', e => e.preventDefault());
}).catch(() => { $('#msg').textContent = "The list can't be read right now. Try again in a few minutes."; });
