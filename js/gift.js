// The New Year gift: 100 spurs and four random things for everyone. Log in with Discord, have it linked to your player, then
// draw, once (gift.ccasmp.com checks, draws and remembers).
// Comes up by itself once per browser, after that a small button stays until the gift is open or the days are over.
import { el } from './feed.js?v=faf93e0af6';
import { PRIZES, TIERS, SPURS } from './prizes.js?v=faf93e0af6';

const DESK = 'https://gift.ccasmp.com', APP = '1517632316690661448', UNTIL = Date.UTC(2027, 0, 4);      // the end of 3 January, UTC
const LOCAL = typeof location !== 'undefined' && location.hostname === 'localhost', TRY = LOCAL && new URLSearchParams(location.search).get('gift');
const store = (k, v) => { try { return v === undefined ? localStorage.getItem(k) : localStorage.setItem(k, v); } catch { return null; } };
const COIN = PRIZES.length;

const b64 = a => btoa(String.fromCharCode(...new Uint8Array(a))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
/** Off to Discord. The secret half of the login stays in this tab. */
async function login() {
  const proof = b64(crypto.getRandomValues(new Uint8Array(48))), state = b64(crypto.getRandomValues(new Uint8Array(18)));
  sessionStorage.setItem('gift', JSON.stringify({ proof, state }));
  const challenge = b64(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(proof)));
  location.href = 'https://discord.com/oauth2/authorize?' + new URLSearchParams({ client_id: APP, response_type: 'code', redirect_uri: 'https://ccasmp.com/', scope: 'identify', state, code_challenge: challenge, code_challenge_method: 'S256' });
}
/** What Discord sent back with, if this page was opened by it. Cleans the address. */
export function returned(search, kept) {
  const q = new URLSearchParams(search), state = q.get('state'); if (!state || !kept) return null;
  if (state !== kept.state) return null;
  return q.get('code') ? { code: q.get('code'), verifier: kept.proof } : { no: true };
}
export const valid = p => Array.isArray(p) && p.length === 4 && p.every(i => Number.isInteger(i) && PRIZES[i]);

const SAY = {
  login: ['That login didn\'t work', 'Discord didn\'t accept it. Please try again.', 'login'], no: ['No problem', 'You didn\'t log in, so the crate is still shut. It waits for you until 3 January, midnight.', 'login'],
  young: ['Your Discord account is too new', 'It has to be at least two weeks old, so nobody makes ten accounts for ten crates.'],
  none: ['This player already had a crate', 'It\'s one crate per player and two per home. Thanks for playing here, and a happy 2027!'],
  over: ['The gift is over', 'The last crates went out on 3 January. Happy New Year anyway!'],
  wait: ['The server is having a break', 'We can only open a crate while the survival server is on. This page looks again by itself.', 'look'],
  down: ['We can\'t reach the crate', 'Something on our side or Discord\'s isn\'t answering. Your gift isn\'t lost, try again in a few minutes.', 'look'],
};

function picture(i) { const p = el('span', null, 'thing'); p.style.setProperty('--x', i % 8); p.style.setProperty('--y', Math.floor(i / 8)); return p; }

let box, scene, stage, timer = 0, state = '';
function build() {
  box = el('dialog', null, 'gift'); box.setAttribute('aria-labelledby', 'gift-h');
  box.innerHTML = '<div class="sky"><canvas aria-hidden="true"></canvas><button type="button" class="shut" aria-label="Close">\u00d7</button></div><div class="note"><div class="talk"><h2 id="gift-h" tabindex="-1"></h2><p class="text"></p><div class="do"></div></div><ol class="got" hidden></ol></div>';
  box.querySelector('.shut').addEventListener('click', () => box.close());
  box.addEventListener('click', e => { if (e.target === box) box.close(); });
  box.addEventListener('close', () => { clearTimeout(timer); scene?.stop(); scene = null; box.remove(); box = null; tag(); });
  document.body.append(box);
}
const $ = s => box.querySelector(s);
function talk(title, text, ...act) { $('h2').textContent = title; $('.text').replaceChildren(...[].concat(text)); $('.do').replaceChildren(...act); }
const button = (text, run, cls) => { const b = el('button', text, cls); b.type = 'button'; b.addEventListener('click', run); return b; };
const link = (text, href, cls) => { const a = el('a', text, cls); a.href = href; return a; };

function chances() {
  const d = el('details'), list = el('dl'); d.append(el('summary', 'What can be in it?'), list);
  TIERS.forEach(([name, pct], t) => { const dt = el('dt', name); dt.append(el('small', pct + '%')); list.append(dt, el('dd', PRIZES.filter(p => p[3] === t).map(p => `${p[1]} ${p[2]}`).join(', '))); });
  return d;
}
const ask = () => talk('We have a gift for you', `A New Year crate for everyone who plays here: ${SPURS} spurs and four random things from our supply crates.`,
  button('Log in with Discord', TRY ? () => { pretend = Date.now(); look(); } : login), el('small', 'For players with at least five hours on the server. One crate each, until 3 January, midnight (UTC).'), chances());

// ---- where this visitor stands. The gift desk answers with one word: link, play, none, ready, open, over or wait
let pretend = 0;
const played = TRY && TRY !== 'try' ? TRY.split(',').map(Number) : [6, 3, 17, 13];
async function desk(path, body) {
  if (TRY) return path === '/open' ? { state: 'open', prizes: played, fresh: true } : { state: Date.now() - pretend < 5000 ? 'link' : 'ready' };
  const r = await fetch(DESK + path, { method: 'POST', body: JSON.stringify(body) }); return r.json();
}
async function look() {
  clearTimeout(timer); let a; try { a = await desk('/status', { ticket: store('gift-ticket') }); } catch { a = { error: 'down' }; }
  if (box) hear(a);
}
/** Shows what the desk said, and keeps asking while something can still change. */
function hear(a) {
  const word = a.state ?? (SAY[a.error] ? a.error : 'down'); clearTimeout(timer);
  if (word === 'open' && valid(a.prizes)) return open(a.prizes, !a.fresh);
  if (['link', 'play', 'wait', 'down'].includes(word)) timer = setTimeout(() => document.hidden ? hear(a) : look(), TRY ? 1000 : word === 'link' ? 8000 : 30000);
  if (word === state) return; const was = state; state = word;             // the same answer again: leave the page alone
  if (word === 'login') store('gift-ticket', '');
  const code = t => el('code', t);
  if (word === 'ready') return talk(was === 'link' ? 'You\'re linked!' : 'Your crate is here', 'Now it\'s yours to open.', button('Open my crate', draw), chances());
  if (word === 'play') return talk('Almost there', 'Your Discord is linked. You need five hours on the survival server. Keep playing, and your crate opens here. You have until 3 January, midnight (UTC).', link('How to join', 'join.html', 'btn'));
  if (word === 'link') {
    const ol = el('ol', null, 'todo'), step = (...c) => { const li = el('li'); li.append(...c); ol.append(li); };
    step('In the game, type ', code('/discord link'), '. You get a code that works for 5 minutes.'); step('In our Discord, type ', code('/link'), ' and the code.'); step('Come back here. Your crate opens up within a minute.');
    return talk('First, link your player', 'The gift goes to your player, so we have to know who you are in the game.', ol, link('Open our Discord', 'https://discord.gg/AnFUh5vTz6', 'btn'), el('span', 'Waiting for your link', 'waiting'));
  }
  const [t, x, more] = SAY[word] ?? SAY.down; talk(t, x, ...(more === 'login' ? [button('Log in with Discord', login)] : more === 'look' ? [button('Look again', () => { state = ''; look(); })] : []));
}
async function draw(e) {
  e.currentTarget.disabled = true; let a; try { a = await desk('/open', { ticket: store('gift-ticket') }); } catch { a = { error: 'down' }; }
  if (box) hear(a);
}

async function show() {
  if (box) return; build(); box.showModal(); store('gift-seen', '1'); tag();
  const mine = TRY ? null : (() => { try { return JSON.parse(store('gift-mine')); } catch { return null; } })();
  state = ''; valid(mine) ? open(mine, true) : store('gift-ticket') && !TRY ? (talk('One moment', 'We are looking for your crate.'), look()) : ask();
  try { const { gift3d } = await import('./gift3d.js?v=faf93e0af6'); const c = $('canvas'); if (c) { const s = await gift3d(c); if (!box) return s.stop(); scene = s; if (stage) stage(); } }
  catch { box?.classList.add('still'); scene = null; if (stage) stage(); stage = null; }
}

/** Opens the crate: the machine deals five things, each one lands on the list. */
function open(prizes, again) {
  const list = $('.got'), all = [[COIN, SPURS, 'Spurs', 'Everyone gets these'], ...prizes.map(i => [i, PRIZES[i][1], PRIZES[i][2], TIERS[PRIZES[i][3]][0]])]; if (!TRY) store('gift-mine', JSON.stringify(prizes));
  list.replaceChildren(...all.map(() => el('li'))); list.hidden = false; box.classList.add('deal');
  const land = i => { const [pic, n, name, tier] = all[i], li = list.children[i]; if (li.childElementCount) return; li.append(picture(pic), el('strong', `${n} ${name}`), el('span', tier, 'tier')); li.classList.add('in'); if (i && PRIZES[prizes[i - 1]][3] === 3) li.classList.add('king'); if (i === 4) setTimeout(done, again ? 0 : 500); };
  const done = () => { if (!box) return; stage = null; box.classList.remove('deal'); box.classList.add('end');
    talk(again ? 'This was in your crate' : 'Happy New Year!', 'It\'s on its way to your /mail on the survival server. Give it a few minutes.', button('Close', () => box.close())); $('h2').focus({ preventScroll: true }); };
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (again || still) { all.forEach((_, i) => land(i)); return; }
  talk('Let\'s see what you got', 'The arm takes five things off the belt. They are all yours.', button('Skip to the end', () => scene ? scene.finish() : all.forEach((_, i) => land(i)), 'plain'));
  stage = () => { stage = null; scene ? scene.deal(prizes, land) : all.forEach((_, i) => setTimeout(() => land(i), 500 * i)); };
  if (scene || box.classList.contains('still')) stage();
}

async function redeem(back) {
  await show(); if (!box) return; if (back.no) return hear({ error: 'no' });
  talk('One moment', 'We are looking for your crate.');
  let a; try { a = await desk('/login', back); } catch { a = { error: 'down' }; }
  if (a.ticket) store('gift-ticket', a.ticket); if (box) hear(a);
}

/** The little button in the corner, for everyone who closed the crate without opening it. */
function tag() {
  document.querySelector('.gift-tag')?.remove(); if (box || store('gift-mine') || Date.now() >= UNTIL) return;
  const b = button('', show, 'gift-tag'); b.append(picture(9), 'Your gift'); document.body.append(b);
}

if (typeof document !== 'undefined') {
  let kept = null; try { kept = JSON.parse(sessionStorage.getItem('gift')); } catch { /* no login under way */ }
  const back = returned(location.search, kept);
  document.addEventListener('visibilitychange', () => { if (!document.hidden && box && state === 'link') look(); });       // back from the game or Discord
  if (back) { sessionStorage.removeItem('gift'); history.replaceState(null, '', location.pathname); redeem(back); }
  else if (TRY || (LOCAL ? false : Date.now() < UNTIL)) { if (!TRY && (store('gift-seen') || store('gift-mine'))) tag(); else setTimeout(show, TRY ? 0 : 1400); }
}
