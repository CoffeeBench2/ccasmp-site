import { load, get, GIST, el, entry, time, date, local } from './feed.js?v=d6c3b50633';
import { face, bust } from './skin.js?v=d6c3b50633';
import { find, passport } from './names.js?v=d6c3b50633';
import { clean as book, holders } from './ledger.js?v=d6c3b50633';

const $ = s => document.querySelector(s), card = $('#licence'), msg = $('#msg'); let pilots = [], held = new Map();

function show(q, move) {
  const p = find(pilots, q); msg.textContent = '';
  if (!p) { card.hidden = true; msg.textContent = q.trim() ? `No licence for "${q.trim()}". You get one after an hour on the server, unless you switched your card off.` : 'Type a player name first.'; return; }
  card.hidden = false; card.querySelector('h2').textContent = p.name;
  card.querySelector('.lab').textContent = p.place ? `No. ${p.place} by hours this season` : p.ranked ? 'No hours this season yet' : 'Server staff';
  const dl = card.querySelector('dl'); dl.replaceChildren();
  entry(dl, 'Hours flown', time(p.total)); entry(dl, 'This season', time(p.season)); entry(dl, 'Past 7 days', time(p.week)); entry(dl, 'Longest flight', p.longest ? time(p.longest) : '-');
  entry(dl, 'First flight', p.first ? date(p.first) : '-'); entry(dl, 'Last landing', p.last ? date(p.last) : '-');
  const n = held.get(p.name); if (n) { const d = el('div'), v = el('dd'), l = el('a', `${n}, see them`); l.href = 'records.html?q=' + encodeURIComponent(p.name); v.append(l); d.append(el('dt', 'Records held'), v); dl.append(d); }
  card.querySelector('.mrz').replaceChildren(...[...passport(p.name, p.place)].map(c => el('span', c)));
  const c = card.querySelector('canvas'); c.setAttribute('aria-label', `${p.name}'s skin`); bust(c, p.skin, p.slim);
  history.replaceState(null, '', '?p=' + encodeURIComponent(p.name));
  if (move) card.scrollIntoView({ block: 'nearest' });
}

function board(id, key) {
  const list = pilots.filter(p => p.ranked && p[key] > 0).sort((a, b) => b[key] - a[key]).slice(0, 10);
  $(id).replaceChildren(...list.map((p, i) => {
    const li = el('li'), b = el('button'), c = el('canvas'); b.type = 'button'; c.setAttribute('aria-hidden', 'true'); face(c, p.skin);
    b.append(el('span', i + 1, 'no'), c, el('span', p.name), el('b', time(p[key]))); b.addEventListener('click', () => { $('#who').value = p.name; show(p.name); card.scrollIntoView({ block: 'center' }); }); li.append(b); return li;
  }));
}

function clock(v) {
  const off = Math.round(-new Date().getTimezoneOffset() / 60), first = ((24 - off) % 24 + 24) % 24, order = v.map((_, i) => (first + i) % 24), max = Math.max(...v), now = new Date().getUTCHours();
  $('#clock').replaceChildren(...order.map(h => { const i = el('i'); i.style.height = 100 * v[h] / max + '%'; i.title = `${local(h)}: ${v[h]} pilots`; if (h === now) i.className = 'now'; return i; }));
  $('#ticks').replaceChildren(...[0, 6, 12, 18, 23].map(i => el('span', local(order[i]))));
  const top = v.indexOf(max), low = v.indexOf(Math.min(...v)), t = `Most pilots are on around ${local(top)} your time, the fewest around ${local(low)}. The red bar is now.`;
  $('#clock-text').textContent = t; $('#clock').setAttribute('aria-label', t);
}

// no record book is no reason to have no licence
const records = get(GIST + 'records.json').catch(() => get('data/records.json')).then(f => { held = new Map(holders(book(f).records).map(h => [h.name, h.count])); }).catch(() => {});
Promise.all([load(), records]).then(([f]) => {
  pilots = f.pilots; $('#names').append(...pilots.map(p => { const o = el('option'); o.value = p.name; return o; }));
  board('#season', 'season'); board('#week', 'week'); if (f.clock) clock(f.clock); else $('#clock').closest('section').remove();
  $('#stamp').textContent = 'Last updated ' + new Date(f.at * 1000).toLocaleString('en-GB', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }) + '.';
  $('#find').addEventListener('submit', e => { e.preventDefault(); show($('#who').value, true); });
  const q = new URLSearchParams(location.search).get('p'); if (q) { $('#who').value = q.slice(0, 16); show(q.slice(0, 16)); }
}).catch(() => { msg.textContent = "The server log can't be read right now. Try again in a few minutes."; document.querySelectorAll('.part').forEach(e => e.remove()); });
