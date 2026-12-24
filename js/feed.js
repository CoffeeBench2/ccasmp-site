// The server's own numbers. They come from players' names among others, so they only ever reach the page as text.
export const GIST = 'https://gist.githubusercontent.com/CoffeeBench2/f28a3571c35d9db76e1d2ae96103e9ab/raw/';
export const get = async url => { const r = await fetch(url, { cache: 'no-cache' }); if (!r.ok) throw new Error(url + ' ' + r.status); return r.json(); };

/** The feed the server publishes, or the copy that ships with the site while there is none. */
export const load = async () => clean(await get(GIST + 'site.json').catch(() => get('data/site.json')));

/** How many are online, or null when the server hasn't said so in the past 15 minutes (it may be down). */
export const online = async () => current(await get(GIST + 'site-now.json').catch(() => ({})), Date.now() / 1000);
export const current = (n, now) => Number.isInteger(n.online) && n.online >= 0 && now - n.at < 900 ? n.online : null;

const num = v => Number.isFinite(v) && v >= 0 ? v : 0;
const NAME = /^\w{3,16}$/, SKIN = /^[0-9a-f]{40,64}$/, DAY = /^\d{4}-\d\d-\d\d$/;

export function clean(f) {
  const pilots = (Array.isArray(f.pilots) ? f.pilots : []).filter(p => p && NAME.test(p.n)).map(p => ({
    name: p.n, skin: SKIN.test(p.k) ? p.k : null, slim: p.m === 1, total: num(p.t), season: num(p.s), week: num(p.w), longest: num(p.l),
    first: DAY.test(p.f) ? p.f : null, last: DAY.test(p.e) ? p.e : null, place: num(p.p), ranked: p.r === 1 }));
  return {
    at: num(f.at), signed: num(f.signed),
    season: num(f.season && f.season.n), hours: num(f.season && f.season.hours),
    days: (Array.isArray(f.days) ? f.days : []).filter(d => Array.isArray(d) && DAY.test(d[0])).map(d => ({ day: d[0], pilots: num(d[1]), fresh: num(d[2]) })),
    clock: Array.isArray(f.hours) && f.hours.length === 24 ? f.hours.map(num) : null, pilots };
}

export const time = s => { const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60); return h >= 1000 ? h.toLocaleString('en') + 'h' : h ? `${h}h ${String(m).padStart(2, '0')}m` : `${m}m`; };
export const date = (d, o = { day: 'numeric', month: 'short', year: 'numeric' }) => new Date(d + 'T12:00:00Z').toLocaleDateString('en-GB', { ...o, timeZone: 'UTC' });
/** The local clock time of an hour in UTC. */
export const local = h => new Date(Date.UTC(2026, 0, 1, h) - 0 + shift()).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
// today's distance to UTC, not January's: summer time counts
const shift = () => (new Date(2026, 0, 1).getTimezoneOffset() - new Date().getTimezoneOffset()) * 60000;

export function el(tag, text, cls) { const e = document.createElement(tag); if (text != null) e.textContent = text; if (cls) e.className = cls; return e; }
export function entry(list, label, value) { const d = el('div'); d.append(el('dt', label), el('dd', value)); list.append(d); }
