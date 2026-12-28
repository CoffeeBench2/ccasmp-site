// Counts this browser once a day at count.ccasmp.com. The browser remembers the day itself; the counter only keeps a total per day.
const COUNTER = 'https://count.ccasmp.com/';

/** What to tell the counter: 'new' for a browser it never counted, 'back' for its first page today, nothing after that. */
export const knock = (seen, today) => seen === today ? null : seen ? 'back' : 'new';

/** Shows the total once it says something: a counter that just started stays hidden. */
export async function visits(show) {
  try { const { people, since } = await (await fetch(COUNTER)).json(); if (people >= 100) show(people, since); } catch { /* no counter, no line */ }
}

if (typeof location !== 'undefined' && location.hostname === 'ccasmp.com') try {
  const today = new Date().toISOString().slice(0, 10), body = knock(localStorage.getItem('seen'), today);
  if (body) fetch(COUNTER, { method: 'POST', body, keepalive: true }).then(r => { if (r.ok) localStorage.setItem('seen', today); }).catch(() => {});
} catch { /* a browser that keeps nothing isn't counted */ }
