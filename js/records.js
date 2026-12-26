import { get, GIST, load as site, el } from './feed.js?v=3f1a506970';
import { face } from './skin.js?v=3f1a506970';
import { picture } from './goods.js?v=3f1a506970';
import { clean, search, holders, easy, lead, KINDS } from './ledger.js?v=3f1a506970';

const $ = s => document.querySelector(s), q = $('#what'), PAGE = 40; let records = [], skins = new Map(), kind = '', shown = PAGE;

function icon(id) { const m = el('img', null, 'pic'), p = picture(id); m.alt = ''; m.width = m.height = 24; m.loading = 'lazy'; m.addEventListener('error', () => m.classList.add('none')); if (p) m.src = p; else m.classList.add('none'); return m; }
function head(name) { const c = el('canvas'); c.setAttribute('aria-hidden', 'true'); face(c, skins.get(name) || null); return c; }
function line(r, tag) {
  const li = el('li'), what = el('div', null, 'what'), who = el('div', null, 'who'), t = el('span');
  what.append(el('b', r.what)); if (tag) what.append(el('small', KINDS[r.kind]));
  t.append(el('span', r.top[0].name, 'name'), el('small', lead(r))); who.append(head(r.top[0].name), t);
  li.append(icon(r.pic), what, who, el('b', r.say(r.top[0].value), 'val')); return li;
}
function draw() {
  const word = q.value.trim(), all = word || kind; $('#front').hidden = !!all; $('#found').hidden = !all; if (!all) { $('#msg').textContent = ''; return; }
  const l = search(records, word, kind); $('#list').replaceChildren(...l.slice(0, shown).map(r => line(r, !kind))); $('#found .log-book').hidden = !l.length; $('#more').hidden = l.length <= shown;
  $('#msg').textContent = l.length ? `${l.length.toLocaleString('en')} ${l.length === 1 ? 'record' : 'records'}.` : 'No record like that. Three players have to try something before it counts.';
}
function tab(k) { kind = k; shown = PAGE; document.querySelectorAll('.pick button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.kind === k))); draw(); }
function look(s) { q.value = s; tab(''); history.replaceState(null, '', '?q=' + encodeURIComponent(s)); $('#look').scrollIntoView({ block: 'start' }); }

Promise.all([get(GIST + 'records.json').catch(() => get('data/records.json')), get('data/names.json').catch(() => ({})), site().catch(() => ({ pilots: [] }))]).then(([f, names, s]) => {
  const c = clean(f, names); records = c.records; skins = new Map(s.pilots.map(p => [p.name, p.skin])); if (!records.length) throw new Error('empty');
  $('#feats').append(...records.filter(r => r.kind === 'feat').map(r => line(r)));
  $('#easy').append(...easy(records, Math.floor(Date.now() / 864e5)).map(r => line(r)));
  $('#holders').append(...holders(records).slice(0, 10).map((p, i) => { const li = el('li'), b = el('button'); b.type = 'button'; b.append(el('span', i + 1, 'no'), head(p.name), el('span', p.name), el('b', p.count)); b.addEventListener('click', () => look(p.name)); li.append(b); return li; }));
  $('#stamp').textContent = `${records.length.toLocaleString('en')} records. Last updated ${new Date(c.at * 1000).toLocaleString('en-GB', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })}.`;
  document.querySelectorAll('.pick button').forEach(b => b.addEventListener('click', () => tab(b.dataset.kind))); $('#more').addEventListener('click', () => { shown += PAGE; draw(); });
  q.value = (new URLSearchParams(location.search).get('q') || '').slice(0, 40); draw();
  q.addEventListener('input', () => { shown = PAGE; const w = q.value.trim(); history.replaceState(null, '', w ? '?q=' + encodeURIComponent(w) : location.pathname); draw(); });
}).catch(() => { $('#msg').textContent = "The record book can't be read right now. Try again in a few minutes."; $('#front').hidden = true; });
$('#look').addEventListener('submit', e => e.preventDefault());
