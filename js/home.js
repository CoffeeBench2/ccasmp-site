import { load, online, el, entry, date, local } from './feed.js?v=dab2588084';
import { points, path } from './trail.js?v=dab2588084';

const $ = s => document.querySelector(s), hero = $('.hero'), svg = $('.trail'), ship = $('.ship'), tip = $('.tip'), peg = $('.peg');

$('#copy').addEventListener('click', async e => {
  const b = e.currentTarget;
  try { await navigator.clipboard.writeText('play.ccasmp.com'); b.textContent = 'Copied'; }
  catch { getSelection().selectAllChildren($('#addr')); b.textContent = 'Press Ctrl+C'; }
  setTimeout(() => { b.textContent = 'Copy address'; }, 2200);
});

// The same file the shop reads. Without it the text simply stands alone.
fetch('https://gist.githubusercontent.com/CoffeeBench2/f28a3571c35d9db76e1d2ae96103e9ab/raw/server-bill.json').then(r => r.json()).then(b => {
  const have = Number(b.current), goal = Number(b.target); if (!(have >= 0 && goal > 0)) return;
  const usd = v => '$' + v.toFixed(2).replace(/\.00$/, ''), month = new Date(b.month + '-15').toLocaleDateString('en-GB', { month: 'long' });
  $('#bill span').textContent = have >= goal ? `${month}'s bill is paid: ${usd(have)} of ${usd(goal)}. Thank you!` : `${month}'s bill so far: ${usd(have)} of ${usd(goal)}`;
  $('#bill i').style.setProperty('--full', Math.min(100, 100 * have / goal) + '%'); $('#bill').hidden = false;
}).catch(() => {});

let at = [], days = [];
function draw() {
  const W = hero.clientWidth, H = hero.clientHeight, s = ship.offsetWidth, end = W - s * 1.02 - Math.max(8, (W - 1240) / 2);
  const top = $('.say').offsetTop + $('.say').offsetHeight + s * (W < 700 ? .84 : .42), low = H - 150;   // under the text (beside it on a wide screen) and above the ticket
  at = points(days.map(d => d.pilots), end + 20, Math.max(60, low - Math.min(top, low - 60))).map(([x, y]) => [x - 20, y + Math.min(top, low - 60)]);
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  svg.querySelectorAll('path').forEach(p => p.setAttribute('d', path(at)));
  place(at[at.length - 1]);
}
const place = ([x, y]) => { ship.style.transform = `translate(${x - ship.offsetWidth * .04}px, ${y - ship.offsetWidth * .72}px)`; };

function fly() {
  const p = svg.querySelector('.core'), len = p.getTotalLength(), both = svg.querySelectorAll('path'), start = performance.now(), T = 2600;
  both.forEach(q => { q.style.strokeDasharray = len; });
  const step = now => {
    const t = Math.min(1, (now - start) / T), e = 1 - (1 - t) ** 3, q = p.getPointAtLength(len * e);
    both.forEach(k => { k.style.strokeDashoffset = len * (1 - e); }); place([q.x, q.y]);
    if (t < 1) requestAnimationFrame(step); else { both.forEach(k => { k.style.strokeDasharray = k.style.strokeDashoffset = ''; }); draw(); }
  };
  requestAnimationFrame(step);
}

function point(e) {
  const box = hero.getBoundingClientRect(), x = e.clientX - box.left; let i = 0;
  at.forEach((p, k) => { if (Math.abs(p[0] - x) < Math.abs(at[i][0] - x)) i = k; });
  if (!at.length || x > at[at.length - 1][0] + 30 || e.clientY - box.top < at[i][1] - 170) return away();
  const [px, py] = at[i], d = days[i]; peg.removeAttribute('hidden'); peg.setAttribute('cx', px); peg.setAttribute('cy', py);
  tip.textContent = `${date(d.day, { weekday: 'short', day: 'numeric', month: 'short' })}: ${d.pilots} pilots`; tip.classList.add('on');
  tip.style.transform = `translate(${Math.max(8, Math.min(box.width - tip.offsetWidth - 8, px - tip.offsetWidth / 2))}px, ${py - 56}px)`;
}
function away() { peg.setAttribute('hidden', ''); tip.classList.remove('on'); }

Promise.all([load(), online()]).then(([f, live]) => {
  days = f.days.slice(0, -1);                                                              // today isn't over yet
  const best = days.reduce((a, b) => b.pilots > a.pilots ? b : a), avg = Math.round(days.slice(-7).reduce((a, d) => a + d.pilots, 0) / 7);
  ship.hidden = false; $('.legend').hidden = false;
  $('.legend').textContent = `The trail is real: pilots per day over the past ${days.length} days.`;
  svg.setAttribute('aria-label', `Pilots per day over the past ${days.length} days. The best day was ${date(best.day)} with ${best.pilots} pilots.`);
  draw(); if (!matchMedia('(prefers-reduced-motion: reduce)').matches) fly();
  new ResizeObserver(draw).observe(hero); document.fonts.ready.then(draw);
  hero.addEventListener('pointermove', point); hero.addEventListener('pointerdown', point); hero.addEventListener('pointerleave', away);

  // an empty server is shown by its usual day instead
  $('#stub-lab').textContent = live ? 'On board right now' : 'Past 7 days'; $('#stub-num').textContent = live || avg; $('#stub-sub').textContent = live ? (live === 1 ? 'pilot' : 'pilots') : 'pilots a day';
  const log = $('#log'); entry(log, 'Pilots signed in so far', f.signed.toLocaleString('en')); entry(log, `Hours flown in season ${f.season}`, f.hours.toLocaleString('en'));
  entry(log, `Best day of the past ${days.length}`, `${best.pilots} pilots`);
  if (f.clock) entry(log, 'Busiest around, your time', local(f.clock.indexOf(Math.max(...f.clock))));
}).catch(() => { document.querySelector('.stub').remove(); document.querySelector('.pass').style.gridTemplateColumns = '1fr'; $('#log').replaceWith(el('p', "The server log can't be read right now. Try again in a few minutes.", 'lead')); });
