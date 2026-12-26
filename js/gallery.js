import { get, GIST, el, date } from './feed.js?v=974366c042';
import { clean, picture, step } from './photos.js?v=974366c042';

const $ = s => document.querySelector(s), wall = $('#wall'), big = $('#big'), RAW = 'https://gist.githubusercontent.com/CoffeeBench2/'; let photos = [], at = 0;

const kept = new Map();
async function source(p, size) {
  if (p.file) return p.file;
  const url = `${RAW}${p.gist}/raw/${size}.txt`;
  if (!kept.has(url)) kept.set(url, fetch(url).then(async r => { const s = r.ok && picture(await r.text()); if (!s) throw new Error(url); return s; }).catch(e => { kept.delete(url); throw e; }));
  return kept.get(url);
}
const stamp = p => { const s = el('span', null, 'mark'); s.setAttribute('aria-hidden', 'true'); s.append(el('b', date(p.day, { day: 'numeric' })), el('i', date(p.day, { month: 'short', year: 'numeric' }))); return s; };
const credit = p => `${p.by ? 'Photo by ' + p.by : 'Photo by one of our pilots'}, ${date(p.day, { day: 'numeric', month: 'long', year: 'numeric' })}`;

const near = new IntersectionObserver(es => es.filter(e => e.isIntersecting).forEach(({ target: li }) => {
  near.unobserve(li); const p = photos.find(q => q.key === li.dataset.key), img = li.querySelector('img');
  source(p, li.matches(':first-child') ? 'photo' : 'small').then(s => { img.src = s; }).catch(() => { li.classList.add('lost'); });
}), { rootMargin: '500px' });

function card(p, i) {
  const li = el('li'), b = el('button'), img = el('img'), foot = el('span', null, 'say'); li.dataset.key = p.key; b.type = 'button';
  img.width = p.w; img.height = p.h; img.alt = ''; foot.append(el('b', p.caption), el('span', p.by ? 'by ' + p.by : 'by one of our pilots'));
  b.append(img, stamp(p), foot); b.addEventListener('click', () => open(i)); li.append(b); near.observe(li); return li;
}

function open(i) {
  at = i; const p = photos[i], img = big.querySelector('img'); img.removeAttribute('src'); img.width = p.w; img.height = p.h; img.alt = p.caption; big.style.setProperty('--shape', p.w / p.h);
  $('#big-say').textContent = p.caption; $('#big-by').textContent = credit(p); history.replaceState(null, '', '#' + p.key);
  source(p, 'photo').then(s => { if (at === i) img.src = s; }).catch(() => { if (at === i) $('#big-by').textContent = "This photo can't be loaded right now."; });
  if (!big.open) big.showModal();
}
const go = by => open(step(at, by, photos.length));
$('#prev').addEventListener('click', () => go(-1)); $('#next').addEventListener('click', () => go(1)); $('#shut').addEventListener('click', () => big.close());
big.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') go(-1); if (e.key === 'ArrowRight') go(1); });
big.addEventListener('click', e => { if (e.target === big) big.close(); });
big.addEventListener('close', () => { history.replaceState(null, '', location.pathname); wall.children[at].querySelector('button').focus(); });

const [sent, own] = await Promise.all([get(GIST + 'gallery.json').catch(() => null), get('data/gallery.json').catch(() => null)]);
photos = [...clean(sent), ...clean(own, true)]; wall.replaceChildren(...photos.map(card));
$('#msg').textContent = photos.length ? '' : "The photos can't be loaded right now. Try again in a few minutes.";
const asked = photos.findIndex(p => '#' + p.key === location.hash); if (asked >= 0) open(asked);
