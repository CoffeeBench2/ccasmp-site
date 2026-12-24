import { get, GIST, el } from './feed.js?v=d6c3b50633';
import { face } from './skin.js?v=d6c3b50633';
import { clean, pick, rows, spurs } from './goods.js?v=d6c3b50633';

const $ = s => document.querySelector(s), out = $('#shops'), q = $('#what'), all = $('#all'); let shops = [];

// no picture (the game draws some items with code of its own): the space stays, so the names line up
function icon(i) { const m = el('img', null, 'pic'); m.alt = ''; m.width = m.height = 24; m.loading = 'lazy'; m.addEventListener('error', () => m.classList.add('none')); if (i.pic) m.src = i.pic; else m.classList.add('none'); return m; }
const cells = i => [el('span', i.amount.toLocaleString('en'), 'get'), el('span', spurs(i.price), 'cost'), el('span', i.left ? `${i.left.toLocaleString('en')} left` : 'Sold out', 'left')];
function line(i) {
  const li = el('li', null, i.left ? '' : 'out'), what = el('span', null, 'what'), name = el('span'); what.append(icon(i), name); name.append(el('b', i.item));
  if (i.extra) name.append(el('small', i.extra));
  if (!i.kinds) { li.append(what, ...cells(i)); return li; }
  const d = el('details'), s = el('summary'), ul = el('ul'); name.append(el('small', `${i.kinds.length} kinds, show them`)); d.dataset.key = i.item + i.amount + ' ' + i.price; s.append(what, ...cells(i));
  ul.append(...i.kinds.map(k => { const x = el('li'); x.append(icon(k), el('span', k.left ? `${k.item} (${k.left} left)` : `${k.item} (sold out)`)); return x; })); d.append(s, ul); li.append(d); return li;
}
function sheet(s) {
  const a = el('article', null, 'sheet'), h = el('header'), c = el('canvas'), ul = el('ul', null, 'goods'), n = s.items.filter(i => i.left).length;
  c.setAttribute('aria-hidden', 'true'); face(c, s.skin); h.append(c, el('h2', s.seller), el('span', n ? `${n} in stock` : 'Sold out'));
  ul.append(...(q.value.trim() ? s.items : rows(s.items)).map(line)); a.append(h, ul); return a;
}
const id = d => d.closest('.sheet').querySelector('h2').textContent + d.dataset.key;
function draw() {
  const list = pick(shops, q.value, all.checked), open = new Set([...out.querySelectorAll('details[open]')].map(id)); out.replaceChildren(...list.map(sheet));
  out.querySelectorAll('details').forEach(d => { d.open = open.has(id(d)); }); const n = list.reduce((t, s) => t + s.items.length, 0);
  $('#msg').textContent = n ? `${n} ${n === 1 ? 'offer' : 'offers'} from ${list.length} ${list.length === 1 ? 'player' : 'players'}.`
    : all.checked ? 'Nobody sells that right now.' : 'Nobody has that in stock right now. Tick the box to see what is sold out.';
}

// The server writes its list every five minutes. While there is none, the copy that ships with the site is shown.
let at = 0;
async function load() {
  const m = clean(await get(GIST + 'market.json').catch(() => get('data/market.json'))); if (m.at <= at) return;
  at = m.at; shops = m.shops; const d = new Date(at * 1000), today = d.toDateString() === new Date().toDateString();
  $('#stamp').textContent = 'Stock as of ' + (today ? d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long' })) + '.'; draw();
}
q.value = (new URLSearchParams(location.search).get('q') || '').slice(0, 40);
$('#look').addEventListener('submit', e => e.preventDefault());
load().then(() => {
  q.addEventListener('input', () => { history.replaceState(null, '', q.value.trim() ? '?q=' + encodeURIComponent(q.value.trim()) : location.pathname); draw(); }); all.addEventListener('change', draw);
  setInterval(() => { if (!document.hidden) load().catch(() => {}); }, 150000);
}).catch(() => { $('#msg').textContent = "The list can't be read right now. Try again in a few minutes."; });
