import { get, load, el, date, time } from './feed.js?v=432ebcd235';
import { find } from './names.js?v=432ebcd235';
import { clean } from './year.js?v=432ebcd235';
import { recorder, film } from './recorder.js?v=432ebcd235';
import { tune as cut } from './music.js?v=432ebcd235';

const $ = s => document.querySelector(s), c = $('#tape'), g = c.getContext('2d', { alpha: false }), bar = $('#at'), play = $('#play'), sound = $('#sound'), msg = $('#msg'), still = matchMedia('(prefers-reduced-motion: reduce)');
let year, names, rec, t = 0, on = false, before = 0, asked = 0, busy = false, ctx, src, began = 0, mute = false;

function paint() { const w = Math.round(c.clientWidth * Math.min(2, devicePixelRatio || 1)); if (!w || !rec) return; if (c.width !== w) { c.width = w; c.height = Math.round(w * 16 / 9); } g.setTransform(w / rec.W, 0, 0, w / rec.W, 0, 0); rec.draw(g, t); bar.value = t; }
/** The music follows the paper. Browsers only allow sound after a click, so it waits for one. */
const tune = r => r.tune ??= cut(r.strip);
function label() { const loud = !!ctx && !mute; sound.classList.toggle('loud', loud); sound.querySelector('span').textContent = loud ? 'Mute' : 'Unmute'; }
function wake() { try { ctx ??= new AudioContext(); ctx.resume(); } catch { /* no sound here */ } label(); }
function quiet() { if (src) { src.stop(); src = null; } }
async function hear() {
  quiet(); if (!on || !ctx || mute) return; const r = rec, b = await tune(r).catch(() => null); if (!b || r !== rec || !on || mute || src || ctx.state !== 'running') return;
  src = ctx.createBufferSource(); src.buffer = b; src.connect(ctx.destination); began = ctx.currentTime - t; src.start(0, t);
}
function step(now) { if (!on) return; t = Math.min(rec.length, src && ctx.state === 'running' ? Math.max(t, ctx.currentTime - began) : t + Math.min(.1, (now - before) / 1000)); before = now; paint(); if (t >= rec.length) set(false); else requestAnimationFrame(step); }
function set(v) { on = v; play.textContent = on ? 'Pause' : rec && t >= rec.length ? 'Play again' : 'Play'; if (on) { before = performance.now(); requestAnimationFrame(step); hear(); } else quiet(); }
function toggle() { if (!rec) return; wake(); if (!on && t >= rec.length) t = 0; set(!on); }

/** The same story in words: for screen readers, and for whoever would rather read. */
function words(s) {
  const l = $('#words'), line = (a, b) => { const d = el('div'); d.append(el('dt', a), el('dd', b)); l.append(d); }; l.replaceChildren();
  line('Hours in the air', time(s.total)); for (const q of s.seasons) line(`Season ${q.n}`, time(q.s)); if (s.rank) line('Compared', s.rank); for (const o of s.notes) line(o.big, o.small); for (const o of s.cargo) line(`${o.big} ${o.small}`, o.more || '\u00a0'); if (s.job) line(`Known on board as ${s.job[0]}`, s.job[1]);
}
async function open(p, start) {
  const me = ++asked, r = await recorder(p, year, names); if (me !== asked) return; set(false); rec = r; t = 0; bar.max = r.length; words(r.story);
  $('#whose').textContent = p.crew ? 'The whole server, 2026' : `${p.name}'s 2026`; c.setAttribute('aria-label', `${p.crew ? 'The whole server' : p.name}: the year drawn by a pen on a strip of paper. The same facts are in the list on this page.`); document.querySelectorAll('.year .acts button').forEach(b => { b.disabled = busy; }); play.disabled = sound.disabled = false;
  if (still.matches || !start) t = r.length; paint(); if (still.matches || !start) return;
  if (ctx && !mute) { await Promise.race([tune(r).catch(() => null), new Promise(ok => setTimeout(ok, 3000))]); if (r !== rec || on || t) return; } set(true);
}
/** On a phone the paper is below the form. */
function view(p) { open(p, true); if (innerWidth < 821) c.scrollIntoView({ block: 'center' }); }
function show(q) {
  const p = find(year.pilots, q); msg.textContent = '';
  if (!p) { msg.textContent = q.trim() ? `Nothing on record for "${q.trim()}". The recorder starts after an hour on the server, and it leaves out anyone who switched their card off.` : 'Type a player name first.'; return; }
  history.replaceState(null, '', '?p=' + encodeURIComponent(p.name)); $('#who').value = p.name; view(p);
}
function save(file) { const a = el('a'); a.href = URL.createObjectURL(file); a.download = file.name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); }
const name = () => rec.story.crew ? 'coffees-aero-smp' : rec.story.name;

$('#video').addEventListener('click', async e => {
  if (busy) return; busy = true; const b = e.currentTarget, was = b.textContent, mine = rec, n = name(); set(false); b.disabled = true; msg.textContent = `Recording your video. It takes ${Math.round(mine.length)} seconds, keep this page open.`;
  const f = await film(mine, n, k => { b.textContent = Math.round(k * 100) + '%'; }, await tune(mine).catch(() => null)).catch(() => null); b.textContent = was; b.disabled = busy = false;
  if (f) { save(f); msg.textContent = `Saved as ${f.name}.`; } else msg.textContent = document.hidden || typeof MediaRecorder !== 'undefined' ? "That didn't work. Keep this page open and in front while it records, then try again." : "This browser can't record video. Save the picture instead.";
});
$('#picture').addEventListener('click', () => { const o = document.createElement('canvas'); o.width = rec.W; o.height = rec.H; rec.draw(o.getContext('2d'), rec.length); o.toBlob(b => { if (b) save(new File([b], name() + '-2026.png', { type: 'image/png' })); }); });
$('#link').addEventListener('click', async () => { const u = 'https://ccasmp.com/year.html' + (rec.story.crew ? '' : '?p=' + encodeURIComponent(rec.story.name)); msg.textContent = await navigator.clipboard.writeText(u).then(() => 'Link copied.', () => u); });
play.addEventListener('click', toggle); sound.addEventListener('click', () => { mute = !!ctx && !mute; wake(); if (mute) quiet(); else hear(); }); c.addEventListener('click', toggle); bar.addEventListener('input', () => { if (!rec) return; set(false); t = +bar.value; paint(); set(false); });
$('#find').addEventListener('submit', e => { e.preventDefault(); wake(); if (year) show($('#who').value); }); $('#all').addEventListener('click', () => { if (!year) return; wake(); history.replaceState(null, '', location.pathname); $('#who').value = ''; msg.textContent = ''; open(year.crew, true); });
addEventListener('resize', paint); document.addEventListener('visibilitychange', () => { if (document.hidden && on) set(false); });

// year.json is made by hand, the pilots' list every hour: whoever switched their card off since then is left out here too
Promise.all([get('data/year.json'), get('data/names.json').catch(() => ({})), load()]).then(([f, n, now]) => {
  const here = new Set(now.pilots.map(p => p.name)); year = clean(f); year.pilots = year.pilots.filter(p => here.has(p.name)); names = n; $('#names').append(...year.pilots.map(p => { const o = el('option'); o.value = p.name; return o; })); const d = new Date(year.at * 1000).toISOString().slice(0, 10);
  $('#stamp').textContent = d < '2026-12-31' ? `The recorder runs until 31 December. This is what it had on ${date(d, { day: 'numeric', month: 'long' })}.` : 'The recorder stopped at the end of 2026.';
  const q = new URLSearchParams(location.search).get('p'), p = q && find(year.pilots, q.slice(0, 16)); if (p) { $('#who').value = p.name; view(p); } else { open(year.crew, true); if (q) show(q.slice(0, 16)); }
}).catch(() => { msg.textContent = "The recorder can't be read right now. Try again in a few minutes."; });
