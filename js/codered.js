import { get, GIST, load as site, el } from './feed.js?v=e711dc86f5';
import { face } from './skin.js?v=e711dc86f5';

const NAME = /^\w{3,16}$/, whole = v => Number.isInteger(v) && v >= 0 ? v : 0, day = at => new Date(at * 1000).toLocaleDateString('en-GB', { day: 'numeric', month: 'long' });
const rows = l => (Array.isArray(l) ? l : []).filter(r => Array.isArray(r) && NAME.test(r[0]) && whole(r[1])).map(r => ({ name: r[0], score: r[1], number: whole(r[2]), finals: Number.isFinite(r[3]) && r[3] > 0 ? r[3] : 0, breaks: whole(r[4]) }));

/** codered.json: the title's holder, the total of the last fights and the last fight on its own. */
export const clean = f => ({ holder: NAME.test(f.holder) ? f.holder : null, board: rows(f.board), last: f.last && whole(f.last.at) ? { at: f.last.at, best: rows(f.last.best) } : null });
/** What somebody did besides damage, or nothing. */
export const deeds = r => [r.finals ? `${r.finals} final ${r.finals === 1 ? 'hit' : 'hits'}` : '', r.breaks ? `${r.breaks} ${r.breaks === 1 ? 'charge' : 'charges'} broken` : ''].filter(Boolean).join(', ');

function line(r, i, note, skins, holder) {
  const li = el('li'), what = el('div', null, 'what'), who = el('div', null, 'who'), c = el('canvas'), t = el('span'); c.setAttribute('aria-hidden', 'true'); face(c, skins.get(r.name) || null);
  t.append(el('span', r.name, 'name')); if (r.name === holder) t.append(el('small', 'Warbreaker')); who.append(c, t); what.append(el('b', note), el('small', deeds(r)));
  li.append(el('span', i + 1), who, what, el('b', r.score.toLocaleString('en'), 'val')); return li;
}
const box = typeof document === 'undefined' ? null : document.querySelector('#codered');
if (box) Promise.all([get(GIST + 'codered.json'), site().catch(() => ({ pilots: [] }))]).then(([f, s]) => {
  const c = clean(f), skins = new Map(s.pilots.map(p => [p.name, p.skin])), $ = q => box.querySelector(q); if (!c.board.length) return;
  $('#fighters').append(...c.board.slice(0, 10).map((r, i) => line(r, i, `${r.number} ${r.number === 1 ? 'fight' : 'fights'}`, skins, c.holder)));
  if (c.last && c.last.best.length) { $('#fought').textContent = `The fight on ${day(c.last.at)}`; $('#fight').append(...c.last.best.map((r, i) => line(r, i, `${r.number}% of the damage`, skins))); } else $('#fought').hidden = $('#fight').hidden = true;
  box.hidden = false; if (location.hash === '#codered') box.scrollIntoView();
}).catch(() => {});
